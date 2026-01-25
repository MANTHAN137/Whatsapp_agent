/**
 * AI Service
 * Handles all Gemini AI interactions for Manthan's personal bot
 */

const config = require('../utils/config-loader');
const conversationService = require('./conversation-service');

class AIService {
    constructor() {
        // Support multiple keys separated by comma or space
        const keys = (process.env.GEMINI_API_KEY || '').split(/[, ]+/).filter(k => k);
        this.apiKeys = keys.length > 0 ? keys : [''];
        this.currentKeyIndex = 0;
        this.model = 'gemini-2.0-flash';
    }

    // Get current API key
    get apiKey() {
        return this.apiKeys[this.currentKeyIndex];
    }

    // Rotate to next API key
    rotateKey() {
        this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
        console.log(`🔄 Switching to API Key #${this.currentKeyIndex + 1}`);
    }

    // Generate AI response with conversation context
    async generateResponse(customerId, userMessage, isGroup = false) {
        // Check for quick responses first
        const intents = conversationService.analyzeIntent(userMessage);
        const quickResponse = conversationService.getQuickResponse(intents, userMessage);

        if (quickResponse) {
            conversationService.addMessage(customerId, 'user', userMessage);
            conversationService.addMessage(customerId, 'assistant', quickResponse);
            return {
                response: quickResponse,
                isQuickResponse: true,
                intents
            };
        }

        // Add user message to history
        conversationService.addMessage(customerId, 'user', userMessage);

        // Get conversation history
        const history = conversationService.getFormattedHistory(customerId);

        // Build system prompt
        const systemPrompt = config.generateSystemPrompt();

        // Context modifications
        let contextNote = '';
        if (isGroup) {
            contextNote = 'NOTE: You are in a GROUP CHAT. Keep replies extremely short (1 sentence). Be witty.';
        } else {
            const isNew = conversationService.isNewCustomer(customerId);
            if (isNew) contextNote = 'This is a NEW person reaching out - be extra welcoming and friendly!';
        }

        const fullSystemPrompt = `${systemPrompt}\n\n${contextNote}`;

        // Prepare request
        const requestBody = {
            contents: history,
            systemInstruction: {
                parts: [{ text: fullSystemPrompt }]
            },
            generationConfig: {
                temperature: 0.8,
                maxOutputTokens: 256,
                topP: 0.9
            },
            safetySettings: [
                {
                    category: "HARM_CATEGORY_HARASSMENT",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                },
                {
                    category: "HARM_CATEGORY_HATE_SPEECH",
                    threshold: "BLOCK_MEDIUM_AND_ABOVE"
                }
            ]
        };

        // Models to try in order (Flash for speed/quota, Pro for quality)
        const models = [
            'gemini-2.0-flash',
            'gemini-1.5-flash',
            'gemini-1.5-flash-8b',
            'gemini-1.5-pro'
        ];
        let modelIndex = 0;
        let success = false;
        let aiResponse = '';

        // Try each model
        while (modelIndex < models.length && !success) {
            this.model = models[modelIndex];

            // For each model, try all keys
            let attempt = 0;
            this.currentKeyIndex = 0; // Reset key index for each new model
            const maxAttempts = this.apiKeys.length;

            while (attempt < maxAttempts) {
                try {
                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
                    const response = await fetch(`${apiUrl}?key=${this.apiKey}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(requestBody)
                    });

                    const data = await response.json();

                    if (data.error) {
                        // If quota exceeded or rate limit, throw error to trigger rotation
                        if (data.error.code === 429 || data.error.message.includes('quota') || data.error.message.includes('limit')) {
                            throw new Error('QUOTA_EXCEEDED');
                        }
                        throw new Error(data.error.message);
                    }

                    aiResponse = data.candidates[0].content.parts[0].text;
                    success = true;
                    break; // Success!

                } catch (error) {
                    console.error(`❌ [${this.model}] Key Attempt ${attempt + 1} Failed:`, error.message);

                    if (error.message === 'QUOTA_EXCEEDED' || error.message.includes('quota')) {
                        console.log(`⚠️ Quota exceeded on key #${this.currentKeyIndex + 1}. Rotating key...`);
                        this.rotateKey();
                        attempt++;
                    } else {
                        // Non-quota error, move to next model directly if possible or break
                        break;
                    }
                }
            }

            if (success) break;

            // If all keys failed for this model, switch to next model
            console.log(`⚠️ All keys failed for model ${this.model}. Switching model...`);
            modelIndex++;
        }

        if (success) {
            // Store AI response in history
            conversationService.addMessage(customerId, 'assistant', aiResponse);

            return {
                response: aiResponse,
                isQuickResponse: false,
                intents
            };
        }

        // If all models and keys fail, return fallback
        console.error('❌ All Models & API keys failed or exhausted.');

        // Try offline knowledge base as last resort
        const offlineMatch = conversationService.findMatchingKnowledge(userMessage);
        if (offlineMatch) {
            conversationService.addMessage(customerId, 'assistant', offlineMatch);
            return {
                response: offlineMatch,
                isQuickResponse: true,
                isError: true, // Marked as error so we know AI failed
                error: 'AI failed, used offline matches'
            };
        }

        const fallback = this.getFallbackResponse(intents);
        conversationService.addMessage(customerId, 'assistant', fallback);

        return {
            response: fallback,
            isQuickResponse: false,
            isError: true,
            error: 'All API keys and models exhausted'
        };
    }

    // Generate fallback response based on intent
    getFallbackResponse(intents) {
        const p = config.profile;
        const botP = config.botPersonality;

        if (intents.aboutInquiry) {
            return `Hey! I'm ${p.name}'s bot. He's a Software Engineer & Researcher based in Mumbai, passionate about AI, building products, and continuous growth. Want me to connect you with him?`;
        }

        if (intents.workInquiry) {
            return `Manthan works as a Software Engineer in the data domain at a global bank. He works with big-data technologies like Hadoop, Spark, and Hive. For specific work discussions, I can connect you with him directly!`;
        }

        if (intents.humanRequest) {
            return `Got it! I'll let Manthan know you want to chat. He'll reach out when he's free! 📱`;
        }

        if (intents.collaboration) {
            return `Thanks for reaching out about collaboration! I've noted your message. Manthan will review and get back to you soon. 🙏`;
        }

        // Default fallback
        return botP.fallbackMessage || `Thanks for reaching out! Manthan will get back to you soon. 📱`;
    }

    // Generate welcome message for new contacts
    generateWelcomeMessage() {
        const greeting = config.getGreeting();
        const p = config.profile;

        return `${greeting}\n\nI can tell you about Manthan, his work, interests, or connect you with him directly. What would you like to know?`;
    }
}

module.exports = new AIService();

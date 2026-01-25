/**
 * AI Service
 * Handles all Gemini AI interactions for Manthan's personal bot
 */

const config = require('../utils/config-loader');
const conversationService = require('./conversation-service');

class AIService {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        this.model = 'gemini-2.0-flash';
        this.apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
    }

    // Generate AI response with conversation context
    async generateResponse(customerId, userMessage) {
        // Check for quick responses first
        const intents = conversationService.analyzeIntent(userMessage);
        const quickResponse = conversationService.getQuickResponse(intents);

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

        // Check if new contact
        const isNew = conversationService.isNewCustomer(customerId);
        const newContactPrompt = isNew
            ? 'This is a NEW person reaching out - be extra welcoming and friendly!'
            : '';

        const fullSystemPrompt = `${systemPrompt}\n\n${newContactPrompt}`;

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

        try {
            const response = await fetch(`${this.apiUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.message);
            }

            const aiResponse = data.candidates[0].content.parts[0].text;

            // Store AI response in history
            conversationService.addMessage(customerId, 'assistant', aiResponse);

            return {
                response: aiResponse,
                isQuickResponse: false,
                intents
            };

        } catch (error) {
            console.error('❌ AI Service Error:', error.message);

            // Return fallback response
            const fallback = this.getFallbackResponse(intents);
            conversationService.addMessage(customerId, 'assistant', fallback);

            return {
                response: fallback,
                isQuickResponse: false,
                isError: true,
                error: error.message
            };
        }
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

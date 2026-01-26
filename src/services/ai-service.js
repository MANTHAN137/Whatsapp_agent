/**
 * AI Service
 * Handles all Gemini AI interactions for Manthan's personal bot
 */

const config = require('../utils/config-loader');
const conversationService = require('./conversation-service');
const nlpService = require('./nlp-service');

class AIService {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        this.model = 'gemini-2.5-flash';
    }

    // Generate AI response with conversation context
    async generateResponse(customerId, userMessage, isGroup = false) {
        // Add user message to history immediately
        conversationService.addMessage(customerId, 'user', userMessage);

        const intents = conversationService.analyzeIntent(userMessage);

        // --- LAYER 1: CLOUD INTELLIGENCE (Gemini AI) - FIRST PREFERENCE ---
        try {
            // Get conversation history (now includes the latest message)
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

            // Models to try in order
            const models = [
                'gemini-2.5-flash',
                'gemini-flash-latest',
                'gemini-2.0-flash'
            ];

            let modelIndex = 0;
            let success = false;
            let aiResponse = '';

            // Try models sequentially
            while (modelIndex < models.length && !success) {
                this.model = models[modelIndex];

                try {
                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
                    const response = await fetch(`${apiUrl}?key=${this.apiKey}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(requestBody)
                    });

                    const data = await response.json();

                    if (data.error) {
                        // Check for quota exceeded or other specific errors if needed
                        throw new Error(data.error.message);
                    }

                    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
                        aiResponse = data.candidates[0].content.parts[0].text;
                        success = true;
                    } else {
                        throw new Error('Invalid response structure');
                    }

                } catch (error) {
                    console.error(`❌ [${this.model}] AI Request Failed:`, error.message);
                    modelIndex++; // Try next model
                }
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

            // If we loop through all models and fail, throw to trigger fallback
            throw new Error('All AI models failed');

        } catch (apiError) {
            console.error('⚠️ API Logic Failed, switching to Local Fallbacks:', apiError.message);

            // --- LAYER 2: LOCAL FALLBACKS (Regex -> KB -> NLP) ---

            // 1. Check Offline Knowledge Base
            const offlineMatch = conversationService.findMatchingKnowledge(userMessage);
            if (offlineMatch) {
                conversationService.addMessage(customerId, 'assistant', offlineMatch);
                return {
                    response: offlineMatch,
                    isQuickResponse: true,
                    intents
                };
            }

            // 2. Check Quick Responses
            const quickResponse = conversationService.getQuickResponse(intents, userMessage);
            if (quickResponse) {
                conversationService.addMessage(customerId, 'assistant', quickResponse);
                return {
                    response: quickResponse,
                    isQuickResponse: true,
                    intents
                };
            }

            // 3. Check NLP Service (The "NLP thing")
            const nlpResponse = await nlpService.process(userMessage);
            if (nlpResponse) {
                conversationService.addMessage(customerId, 'assistant', nlpResponse);
                return {
                    response: nlpResponse,
                    isQuickResponse: true,
                    source: 'NLP',
                    intents
                };
            }

            // 4. Ultimate Fallback
            const fallback = this.getFallbackResponse(intents, userMessage);
            conversationService.addMessage(customerId, 'assistant', fallback);

            return {
                response: fallback,
                isQuickResponse: false,
                isError: true,
                error: 'AI unavailable, used intelligent fallback'
            };
        }
    }

    // Generate smart fallback response based on intent or keywords
    getFallbackResponse(intents, userMessage) {
        const p = config.profile;
        const botP = config.botPersonality;
        const msg = userMessage.toLowerCase();

        // 1. Specific Intent Matching (High confidence)
        if (intents.aboutInquiry || msg.includes('who are you') || msg.includes('intro')) {
            return `I'm having trouble connecting to my brain right now 🧠, but I can tell you this: I'm ${p.name}'s virtual assistant. He's a Software Engineer & Researcher. Need his contact info?`;
        }

        if (intents.workInquiry || msg.includes('job') || msg.includes('work') || msg.includes('company')) {
            return `My AI brain is a bit fuzzy atm, but I know Manthan works as a Software Engineer in Big Data at a global bank. 🏦 He handles heavy tech logic that I'm currently failing at! 😂`;
        }

        if (intents.contactInquiry || msg.includes('contact') || msg.includes('email') || msg.includes('number')) {
            return `You can text Manthan right here! Or check his Insta: ${p.contact.instagram}. He'll reply when he's free.`;
        }

        if (intents.humanRequest || msg.includes('human') || msg.includes('person') || msg.includes('talk to manthan')) {
            return `Got it! I've flagged this for Manthan. He'll text you back personally as soon as he sees this. 📱`;
        }

        if (intents.collaboration || msg.includes('collab') || msg.includes('project')) {
            return `I'm noting this down! Manthan usually replies to collaboration requests within 24 hours. Thanks for the interest! 🙏`;
        }

        // 2. Casual Conversation Fallbacks
        if (msg.includes('hi') || msg.includes('hello') || msg.includes('hey')) {
            return `Hey there! 👋 My AI connection is a bit weak right now, but I'm still here. How can I help?`;
        }

        if (msg.includes('thanks') || msg.includes('thank you')) {
            return `No problem! 🙌`;
        }

        // 3. Special Event Fallbacks
        if (intents.birthday) {
            return `Thanks a lot for the wishes! 🎂 Means a lot!`;
        }

        if (intents.festival) {
            return `Same to you! ✨ Hope you have a great one!`;
        }

        // 4. Generic "Smart" Failure Message
        // Instead of "I don't know", imply technical difficulty but willingness to help
        return `My AI servers are having a moment (classic tech, right?). 😅\n\nI've sent your message to Manthan directly—he'll see it soon!`;
    }

    // Generate welcome message for new contacts
    generateWelcomeMessage() {
        const greeting = config.getGreeting();

        return `${greeting}\n\nI can tell you about Manthan, his work, interests, or connect you with him directly. What would you like to know?`;
    }
}

module.exports = new AIService();

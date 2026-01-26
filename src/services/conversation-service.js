/**
 * Conversation Service
 * Manages conversation history and context for Manthan's personal bot
 */

const config = require('../utils/config-loader');

class ConversationService {
    constructor() {
        // Store conversations in memory
        this.conversations = new Map();
        this.contactInfo = new Map();
        this.ownerTakeover = new Map();
        this.MAX_HISTORY = 15; // Keep last 15 messages per conversation
        this.CONVERSATION_TIMEOUT = 60 * 60 * 1000; // 1 hour
    }

    // Get owner takeover timeout from config (in milliseconds)
    getOwnerTakeoverTimeout() {
        const configSeconds = config.config?.ownerTakeover?.pauseDurationSeconds;
        if (configSeconds) {
            return configSeconds * 1000;
        }
        return 300 * 1000; // Default: 5 minutes
    }

    // Check if owner takeover feature is enabled
    isOwnerTakeoverEnabled() {
        return config.config?.ownerTakeover?.enabled !== false;
    }

    // Mark that owner has taken over a conversation
    setOwnerTakeover(contactId) {
        this.ownerTakeover.set(contactId, {
            startedAt: new Date(),
            lastOwnerMessage: new Date()
        });
        console.log(`👤 Manthan is handling: Bot paused for this chat`);
    }

    // Update owner's last message time
    updateOwnerActivity(contactId) {
        if (this.ownerTakeover.has(contactId)) {
            this.ownerTakeover.get(contactId).lastOwnerMessage = new Date();
        } else {
            this.setOwnerTakeover(contactId);
        }
    }

    // Check if owner is currently handling this conversation
    isOwnerHandling(contactId) {
        if (!this.isOwnerTakeoverEnabled()) {
            return false;
        }

        if (!this.ownerTakeover.has(contactId)) {
            return false;
        }

        const takeover = this.ownerTakeover.get(contactId);
        const timeSinceOwnerMessage = Date.now() - takeover.lastOwnerMessage.getTime();
        const timeout = this.getOwnerTakeoverTimeout();

        if (timeSinceOwnerMessage > timeout) {
            this.ownerTakeover.delete(contactId);
            console.log(`🤖 Bot resumed (Manthan timeout)`);
            return false;
        }

        return true;
    }

    // Release owner takeover manually
    releaseOwnerTakeover(contactId) {
        if (this.ownerTakeover.has(contactId)) {
            this.ownerTakeover.delete(contactId);
            console.log(`🤖 Manthan released control, bot resumed`);
        }
    }

    // Get remaining time before bot resumes
    getOwnerTakeoverTimeRemaining(contactId) {
        if (!this.ownerTakeover.has(contactId)) {
            return 0;
        }
        const takeover = this.ownerTakeover.get(contactId);
        const elapsed = Date.now() - takeover.lastOwnerMessage.getTime();
        return Math.max(0, this.getOwnerTakeoverTimeout() - elapsed);
    }

    // Get or create conversation for a contact
    getConversation(contactId) {
        if (!this.conversations.has(contactId)) {
            this.conversations.set(contactId, {
                history: [],
                startedAt: new Date(),
                lastMessageAt: new Date(),
                isNewCustomer: true,
                messageCount: 0
            });
        }

        const conv = this.conversations.get(contactId);

        // Check if conversation is stale
        const timeSinceLastMessage = Date.now() - conv.lastMessageAt.getTime();
        if (timeSinceLastMessage > this.CONVERSATION_TIMEOUT) {
            conv.history = [];
            conv.startedAt = new Date();
            conv.isNewCustomer = false;
        }

        return conv;
    }

    // Add message to conversation history
    addMessage(contactId, role, content) {
        const conv = this.getConversation(contactId);

        conv.history.push({
            role,
            content,
            timestamp: new Date()
        });

        conv.lastMessageAt = new Date();
        conv.messageCount++;

        // Keep only last N messages
        if (conv.history.length > this.MAX_HISTORY) {
            conv.history = conv.history.slice(-this.MAX_HISTORY);
        }

        // Mark as not new after first exchange
        if (conv.messageCount > 1) {
            conv.isNewCustomer = false;
        }
    }

    // Get conversation history formatted for API
    getFormattedHistory(contactId) {
        const conv = this.getConversation(contactId);

        return conv.history.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }]
        }));
    }

    // Check if contact is new
    isNewCustomer(contactId) {
        const conv = this.getConversation(contactId);
        return conv.isNewCustomer;
    }

    // Store contact information
    setContactInfo(contactId, info) {
        const existing = this.contactInfo.get(contactId) || {};
        this.contactInfo.set(contactId, { ...existing, ...info });
    }

    getContactInfo(contactId) {
        return this.contactInfo.get(contactId) || {};
    }

    // Analyze message intent (personal bot context)
    analyzeIntent(message) {
        const lowerMessage = message.toLowerCase();

        const intents = {
            greeting: false,
            aboutInquiry: false,
            workInquiry: false,
            interestsInquiry: false,
            contactInquiry: false,
            collaboration: false,
            humanRequest: false,
            humanRequest: false,
            thanks: false,
            birthday: false,
            festival: false
        };

        // Greeting patterns
        if (/^(hi|hello|hey|namaste|good morning|good afternoon|good evening|hii+|yo|sup)/i.test(lowerMessage)) {
            intents.greeting = true;
        }

        // About Manthan inquiry
        if (/(who is|who's|about|tell me about|introduce|manthan kon|kaun)/.test(lowerMessage)) {
            intents.aboutInquiry = true;
        }

        // Work inquiry
        if (/(work|job|company|career|profession|kya karte|kaam|developer|engineer|coding)/.test(lowerMessage)) {
            intents.workInquiry = true;
        }

        // Interests inquiry
        if (/(interest|hobby|hobbies|like|passion|enjoy|free time|bike|chess|music|youtube|content)/.test(lowerMessage)) {
            intents.interestsInquiry = true;
        }

        // Contact inquiry
        if (/(contact|email|phone|reach|social|youtube|instagram|twitter|linkedin)/.test(lowerMessage)) {
            intents.contactInquiry = true;
        }

        // Collaboration request
        if (/(collaborate|collab|project|work together|partner|opportunity|hire|freelance|job offer)/.test(lowerMessage)) {
            intents.collaboration = true;
        }

        // Want to speak to Manthan directly
        if (/(speak|talk|call|chat with manthan|connect me|reach manthan|manthan se baat)/.test(lowerMessage)) {
            intents.humanRequest = true;
        }

        // Thanks
        if (/(thank|thanks|dhanyawad|shukriya|appreciate|awesome|great|nice)/.test(lowerMessage)) {
            intents.thanks = true;
        }

        // Birthday Wishes
        if (/(happy birthday|hbd|many many happy returns|janam din|birthday)/.test(lowerMessage)) {
            intents.birthday = true;
        }

        // Festival Wishes
        if (/(happy|shubhechha|mubarak).*(diwali|holi|eid|christmas|new year|navratri|festival|sankranti|ganesh|dussehra)/.test(lowerMessage)) {
            intents.festival = true;
        }

        return intents;
    }

    // Find best match from knowledge base (Offline Brain)
    findMatchingKnowledge(message) {
        const lowerMessage = message.toLowerCase();
        const kb = config.knowledgeBase;

        // Find best match based on keyword overlap
        let bestMatch = null;
        let maxScore = 0;

        for (const entry of kb) {
            let score = 0;
            for (const pattern of entry.patterns) {
                if (lowerMessage.includes(pattern.toLowerCase())) {
                    score++;
                }
            }

            // Bonus for exact matches or high overlap
            if (score > maxScore) {
                maxScore = score;
                bestMatch = entry;
            }
        }

        // Return match only if confidence is sufficient
        if (bestMatch && maxScore > 0) {
            return bestMatch.answer;
        }

        return null;
    }

    // Get quick reply based on intent or knowledge base
    getQuickResponse(intents, message) {
        // 1. Check Offline Knowledge Base first (Smart Fallback)
        if (message) {
            const kbMatch = this.findMatchingKnowledge(message);
            if (kbMatch) return kbMatch;
        }

        // 2. Check hardcoded intents
        const p = config.profile;
        const quick = config.quickResponses;

        if (intents.contactInquiry) {
            let response = `📱 *Manthan's Contact*\n`;
            if (p.contact?.youtube) {
                response += `🎬 YouTube: ${p.contact.youtube}\n`;
            }
            if (p.contact?.instagram) {
                response += `📸 Instagram: ${p.contact.instagram}\n`;
            }
            response += `\nOr just drop a message here and he'll get back to you! 👍`;
            return response;
        }

        if (intents.humanRequest) {
            return quick.humanRequest || `Got it! I'll let Manthan know you want to chat. He'll reach out when he's free! 📱`;
        }

        if (intents.thanks) {
            return quick.thanks || `You're welcome! Happy to help. 😊`;
        }

        return null; // No quick response, use AI
    }

    // Clear old conversations (cleanup)
    cleanup() {
        const now = Date.now();
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours

        for (const [contactId, conv] of this.conversations) {
            if (now - conv.lastMessageAt.getTime() > maxAge) {
                this.conversations.delete(contactId);
            }
        }
    }

    // Get conversation stats
    getStats() {
        return {
            activeConversations: this.conversations.size,
            totalContacts: this.contactInfo.size
        };
    }
}

module.exports = new ConversationService();

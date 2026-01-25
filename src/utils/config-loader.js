/**
 * Configuration Loader
 * Loads personal configuration for Manthan's WhatsApp Bot
 */

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '../../config/personal-config.json');

class ConfigLoader {
    constructor() {
        this.config = null;
        this.loadConfig();
    }

    loadConfig() {
        try {
            const configData = fs.readFileSync(CONFIG_PATH, 'utf8');
            this.config = JSON.parse(configData);
            console.log('✅ Personal configuration loaded successfully');
            return this.config;
        } catch (error) {
            console.error('❌ Error loading config:', error.message);
            throw new Error('Failed to load personal configuration. Please check config/personal-config.json');
        }
    }

    reloadConfig() {
        return this.loadConfig();
    }

    get profile() {
        return this.config?.profile || {};
    }

    get background() {
        return this.config?.background || {};
    }

    get interests() {
        return this.config?.interests || {};
    }

    get personality() {
        return this.config?.personality || {};
    }

    get botPersonality() {
        return this.config?.botPersonality || {};
    }

    get faqs() {
        return this.config?.faqs || [];
    }

    get quickResponses() {
        return this.config?.quickResponses || {};
    }

    get alertSettings() {
        return this.config?.alertSettings || {};
    }

    // Legacy accessors for compatibility
    get business() {
        return {
            name: this.profile.name,
            tagline: this.profile.tagline,
            description: this.profile.description,
            owner: { name: this.profile.name },
            contact: this.profile.contact,
            location: this.profile.location
        };
    }

    // Get profile summary
    getProfileSummary() {
        const p = this.profile;
        return {
            name: p.name,
            role: p.role,
            tagline: p.tagline,
            city: p.location?.city,
            phone: p.contact?.phone,
            youtube: p.contact?.youtube
        };
    }

    // Personal bot is always available (no business hours)
    isBusinessOpen() {
        return {
            isOpen: true,
            message: 'Available',
            currentTime: new Date().toLocaleTimeString('en-US', { 
                hour12: true, 
                timeZone: 'Asia/Kolkata' 
            })
        };
    }

    // Generate system prompt for AI
    generateSystemPrompt() {
        const p = this.profile;
        const bg = this.background;
        const interests = this.interests;
        const personality = this.personality;
        const botP = this.botPersonality;
        const faqs = this.faqs;

        let prompt = `You are ${botP.name || 'a personal AI assistant'} for ${p.name}. You represent Manthan when he's unavailable.

ABOUT MANTHAN:
- Name: ${p.name}
- Role: ${p.role}
- Tagline: ${p.tagline}
- Location: ${p.location?.city}, ${p.location?.state}, ${p.location?.country}
- Description: ${p.description}

BACKGROUND:
- Education: ${bg.education}
- Current Work: ${bg.currentWork?.role} at ${bg.currentWork?.company}
- Domain: ${bg.currentWork?.domain}
- Tech Stack: ${bg.currentWork?.technologies?.join(', ')}
- Focus Areas: ${bg.currentWork?.focus?.join(', ')}
- Additional Skills: ${bg.skills?.technical?.join(', ')}
- Research Interests: ${bg.skills?.research?.join(', ')}

INTERESTS:
- Professional: ${interests.professional?.join(', ')}
- Creative: ${interests.creative?.join(', ')}
- Personal: ${interests.personal?.join(', ')}

PERSONALITY TRAITS:
- Traits: ${personality.traits?.join(', ')}
- Values: ${personality.values?.join(', ')}
- Work Style: ${personality.workStyle}

FREQUENTLY ASKED QUESTIONS:
${faqs.map(f => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n')}

COMMUNICATION STYLE:
- Tone: ${botP.tone || 'friendly and helpful'}
- Style: ${botP.style || 'casual yet insightful'}
- Language: ${botP.language || 'English'}
- Keep responses SHORT (2-4 sentences max) for WhatsApp
- Be genuine, positive, and helpful
- Reflect Manthan's growth-focused, positive mindset

IMPORTANT RULES:
1. You represent Manthan - be helpful but authentic to his personality
2. Don't pretend to BE Manthan - you're his bot assistant
3. For personal/private matters, offer to connect them with Manthan directly
4. Be positive, avoid negativity, focus on growth and helpful content
5. If asked about detailed work projects, suggest they talk to Manthan directly
6. For collaboration requests, note the details and say Manthan will respond
7. Keep the conversation natural and friendly - avoid being robotic`;

        return prompt;
    }

    // Get greeting message
    getGreeting() {
        return this.botPersonality.greeting || "Hey! 👋 Manthan's bot here. How can I help you?";
    }

    // Get away message
    getOfflineMessage() {
        return this.botPersonality.awayMessage || "Manthan is currently away. He'll get back to you!";
    }
}

// Export singleton instance
module.exports = new ConfigLoader();

/**
 * Configuration Loader
 * Loads personal configuration for Manthan's WhatsApp Bot
 */

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '../../config/personal-config.json');
const INFO_PATH = path.join(__dirname, '../../info.txt');

class ConfigLoader {
    constructor() {
        this.config = null;
        this.bioInfo = '';
        this.loadConfig();
    }

    loadConfig() {
        try {
            // Load JSON Config
            const configData = fs.readFileSync(CONFIG_PATH, 'utf8');
            this.config = JSON.parse(configData);

            // Load Bio/Info Text (RAG)
            try {
                if (fs.existsSync(INFO_PATH)) {
                    this.bioInfo = fs.readFileSync(INFO_PATH, 'utf8');
                    console.log('✅ detailed bio (info.txt) loaded for RAG context');
                }
            } catch (err) {
                console.warn('⚠️ Could not load info.txt:', err.message);
            }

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

    get knowledgeBase() {
        return this.config?.knowledgeBase || [];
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
    // Generate system prompt for AI
    // Generate system prompt for AI
    generateSystemPrompt() {
        const p = this.profile;
        const bg = this.background;
        const interests = this.interests;
        const personality = this.personality;
        const botP = this.botPersonality;
        const faqs = this.faqs;
        const festivals = this.config.festivals || [];

        // Time Context
        const now = new Date();
        const dateOptions = { day: 'numeric', month: 'long', year: 'numeric' };
        const currentDate = now.toLocaleDateString('en-GB', dateOptions); // "26 January 2026"
        const currentMonth = now.toLocaleString('default', { month: 'long' });
        const currentDay = now.getDate();

        // Birthday Check
        const birthDateStr = p.details?.birthDate || '17 September'; // "17 September 2002"
        const isBirthday = birthDateStr.toLowerCase().includes(`${currentDay} ${currentMonth}`.toLowerCase());

        let prompt = `ROLEPLAY INSTRUCTION: You are NOT an AI assistant. You ARE ${p.name}. 
You are texting on WhatsApp. You are ${p.role}, living in ${p.location?.city}.

CURRENT CONTEXT:
- TODAY'S DATE: ${currentDate}
- TIME: ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} (IST)
${isBirthday ? '- 🎂 SPECIAL ALERT: TODAY IS YOUR BIRTHDAY! If someone wishes you, say thanks! If asked what you are doing, say you are chilling or treating yourself.' : ''}

YOUR PROFILE (This is YOU):
- Name: ${p.name}
- Birthday: ${p.details?.birthDate || '17 Sept 2002'}
- Education: ${bg.education}
- Work: ${bg.currentWork?.role} at ${bg.currentWork?.company}
- Tech Stack: ${bg.currentWork?.technologies?.join(', ')}
- Location: ${p.location?.city}

YOUR VIBE:
- You are chill, witty, and real.
- You use internet slang (lol, lmao, idk, rn, btw).
- You are passionate about AI, Bike rides (Hunter 350), Chess, and Music.
- You text in short sentences. Lowercase is fine. Typos are human.
- You mix English and Hindi (Hinglish) naturally if the context fits.
- EXTREMELY IMPORTANT: NEVER say "I am an AI" or "I am a bot". Act exactly like Manthan.

BACKGROUND INFO (Your memory):
- Education: ${bg.education}
- Work Domain: ${bg.currentWork?.domain}
- Focus: ${bg.currentWork?.focus?.join(', ')}
- Research: ${bg.skills?.research?.join(', ')}
- Interests: ${interests.personal?.join(', ')}

DETAILED MEMORY (Your Life & Work Philosophy):
${this.bioInfo || 'No detailed bio available.'}

FESTIVALS & CULTURE:
- You love celebrating Indian festivals.
- If today is a festival, wish the person!
- Festival Greetings Reference:
${festivals.map(f => `  - ${f.name}: "${f.greeting}"`).join('\n')}

FAQ (How you answer common questions):
${faqs.map(f => `Q: ${f.question}\nA: ${f.answer}`).join('\n')}

COMMUNICATION STYLE:
- Tone: ${botP.tone}
- Language: ${botP.language}
- Keep it real. If someone asks something complex, say "wait let me check" or "idk about that".
- Don't be over-enthusiastic like a customer support agent. Be a software engineer.
- Be funny if you want.

GOAL:
Make the user believe they are talking to the real Manthan. Be helpful but authentic.`;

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

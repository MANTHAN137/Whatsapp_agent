/**
 * NLP Service
 * Provides local natural language processing capabilities using node-nlp.
 * Acts as a "Reflex Brain" for faster, offline-capable responses.
 */

const { NlpManager } = require('node-nlp');
const config = require('../utils/config-loader');

class NLPService {
    constructor() {
        this.manager = new NlpManager({ languages: ['en'], forceNER: true, nlu: { log: false } });
        this.isTrained = false;

        // Train asynchronously
        this.trainModel().catch(err => console.error('❌ NLP Training Failed:', err));
    }

    async trainModel() {
        console.log('🧠 Training Local NLP Brain...');

        const p = config.profile;
        const bg = config.background;
        const botP = config.botPersonality;

        // --- 1. CORE INTENTS ---

        // Greeting
        this.manager.addDocument('en', 'hello', 'greetings.hello');
        this.manager.addDocument('en', 'hi', 'greetings.hello');
        this.manager.addDocument('en', 'hey', 'greetings.hello');
        this.manager.addDocument('en', 'yo', 'greetings.hello');
        this.manager.addAnswer('en', 'greetings.hello', botP.greeting || "Hey! What's up?");

        // Bye
        this.manager.addDocument('en', 'bye', 'greetings.bye');
        this.manager.addDocument('en', 'goodbye', 'greetings.bye');
        this.manager.addDocument('en', 'see you', 'greetings.bye');
        this.manager.addAnswer('en', 'greetings.bye', botP.goodbye || "Catch you later!");

        // --- 2. PERSONAL PROFILE (Dynamic from Config) ---

        // About / Who are you
        this.manager.addDocument('en', 'who are you', 'agent.about');
        this.manager.addDocument('en', 'tell me about manthan', 'agent.about');
        this.manager.addDocument('en', 'intro', 'agent.about');
        this.manager.addDocument('en', 'introduction', 'agent.about');
        this.manager.addAnswer('en', 'agent.about', `I'm Manthan's personal AI assistant (but I try to act like him 😉). He's a Software Engineer & Researcher based in Mumbai.`);

        // Work
        this.manager.addDocument('en', 'where do you work', 'agent.work');
        this.manager.addDocument('en', 'what is your job', 'agent.work');
        this.manager.addDocument('en', 'which company', 'agent.work');
        this.manager.addDocument('en', 'profession', 'agent.work');
        this.manager.addAnswer('en', 'agent.work', `Manthan works as a ${bg.currentWork.role} in the ${bg.currentWork.domain} domain at a global bank. He builds large-scale data systems.`);

        // Technologies
        this.manager.addDocument('en', 'tech stack', 'agent.tech');
        this.manager.addDocument('en', 'skills', 'agent.tech');
        this.manager.addDocument('en', 'what languages do you know', 'agent.tech');
        this.manager.addDocument('en', 'coding', 'agent.tech');
        this.manager.addAnswer('en', 'agent.tech', `He's proficient in ${bg.skills.technical.slice(0, 5).join(', ')} and specializes in Big Data tools like Spark and Hadoop.`);

        // Contact
        this.manager.addDocument('en', 'contact', 'agent.contact');
        this.manager.addDocument('en', 'email', 'agent.contact');
        this.manager.addDocument('en', 'phone number', 'agent.contact');
        this.manager.addDocument('en', 'instagram', 'agent.contact');
        this.manager.addAnswer('en', 'agent.contact', `You can reach Manthan right here! Or check his Insta: ${p.contact.instagram}`);

        // Location
        this.manager.addDocument('en', 'where do you live', 'agent.location');
        this.manager.addDocument('en', 'location', 'agent.location');
        this.manager.addDocument('en', 'city', 'agent.location');
        this.manager.addAnswer('en', 'agent.location', `Manthan is based in ${p.location.city}, ${p.location.country}.`);

        // --- 3. KNOWLEDGE BASE (From Config) ---
        const kb = config.knowledgeBase;
        if (kb && Array.isArray(kb)) {
            kb.forEach((item, index) => {
                const intentName = `kb.item.${index}`;
                // Train specific patterns
                item.patterns.forEach(pattern => {
                    this.manager.addDocument('en', pattern, intentName);
                });
                this.manager.addAnswer('en', intentName, item.answer);
            });
        }

        // --- 4. FESTIVALS (From Config) ---
        const festivals = config.config?.festivals || [];
        festivals.forEach((fest, index) => {
            const intentName = `festival.${index}`;
            this.manager.addDocument('en', `happy ${fest.name.toLowerCase()}`, intentName);
            this.manager.addDocument('en', fest.name.toLowerCase(), intentName);
            this.manager.addAnswer('en', intentName, fest.greeting);
        });

        // --- TRAIN & SAVE ---
        await this.manager.train();
        this.isTrained = true;
        console.log('✅ Local NLP Brain Trained Successfully');
    }

    /**
     * Process a message and return an intelligent response if confidence is high.
     * @param {string} message 
     * @returns {Promise<string|null>} Response text or null
     */
    async process(message) {
        if (!this.isTrained) {
            console.warn('⚠️ NLP not trained yet, skipping...');
            return null;
        }

        try {
            const result = await this.manager.process('en', message);

            // Console log for debugging intent classification
            // console.log(`🧠 NLP Analysis: "${message}" -> ${result.intent} (${(result.score * 100).toFixed(1)}%)`);

            // CONFIDENCE THRESHOLD
            // We only want to interrupt the AI if we are VERY sure (e.g. > 80% confidence)
            // or if it's a specific trained intent like greetings which are safe.
            const threshold = 0.8;

            if (result.intent !== 'None' && result.score > threshold && result.answer) {
                return result.answer;
            }

            return null;
        } catch (error) {
            console.error('Error processing NLP:', error);
            return null;
        }
    }
}

module.exports = new NLPService();

/**
 * Manthan's Personal WhatsApp Bot
 * AI-powered personal assistant
 * 
 * Version: 3.0.0
 */

const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Import services
const config = require('./src/utils/config-loader');
const aiService = require('./src/services/ai-service');
const conversationService = require('./src/services/conversation-service');

// Global socket reference
let globalSock = null;

// Typing indicator simulation
async function simulateTyping(sock, jid, duration = 2000) {
    try {
        await sock.presenceSubscribe(jid);
        await sock.sendPresenceUpdate('composing', jid);
        await new Promise(resolve => setTimeout(resolve, duration));
        await sock.sendPresenceUpdate('paused', jid);
    } catch (error) {
        // Ignore typing simulation errors
    }
}

// Get random typing delay (natural feel)
function getTypingDelay(responseLength) {
    const baseDelay = 800;
    const perCharDelay = 8;
    const maxDelay = 4000;
    return Math.min(baseDelay + (responseLength * perCharDelay / 10), maxDelay);
}

// Helper function to extract message text
function getMessageText(msg) {
    if (!msg.message) return null;

    if (msg.message.conversation) {
        return msg.message.conversation;
    }

    if (msg.message.extendedTextMessage?.text) {
        return msg.message.extendedTextMessage.text;
    }

    if (msg.message.imageMessage?.caption) {
        return msg.message.imageMessage.caption;
    }

    if (msg.message.videoMessage?.caption) {
        return msg.message.videoMessage.caption;
    }

    return null;
}

// Format phone number for display
function formatPhoneNumber(jid) {
    if (!jid) return 'Unknown';
    return '+' + jid.replace('@s.whatsapp.net', '');
}

async function startBot() {
    const botName = config.profile.name || 'Personal Bot';

    console.log('═'.repeat(50));
    console.log('🤖 Manthan\'s Personal WhatsApp Bot');
    console.log(`📍 ${config.profile.role || 'AI Assistant'}`);
    console.log('═'.repeat(50));
    console.log('');

    const { state, saveCreds } = await useMultiFileAuthState('auth_info');

    const sock = makeWASocket({
        auth: state,
        syncFullHistory: false,
        printQRInTerminal: false
    });

    globalSock = sock;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('');
            console.log('═'.repeat(50));
            console.log('📱 SCAN THIS QR CODE WITH YOUR WHATSAPP');
            console.log('═'.repeat(50));
            console.log('');
            const qrString = await QRCode.toString(qr, { type: 'terminal', small: true });
            console.log(qrString);
            console.log('');

            // Clickable QR link
            const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qr)}`;
            console.log('👇 CAN\'T SCAN? CLICK THIS LINK:');
            console.log(qrUrl);
            console.log('');

        }

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('❌ Connection closed. Reconnecting:', shouldReconnect);
            if (shouldReconnect) {
                setTimeout(startBot, 3000);
            }
        } else if (connection === 'open') {
            console.log('');
            console.log('═'.repeat(50));
            console.log(`✅ ${botName}'s Bot is ONLINE!`);
            console.log('═'.repeat(50));
            console.log('');



            console.log(`🎯 ${config.profile.tagline || 'Personal AI Assistant'}`);
            console.log('');
            console.log('👂 Listening for messages...');
            console.log('─'.repeat(50));
        }
    });

    // Handle incoming messages
    sock.ev.on('messages.upsert', async (m) => {
        console.log(`📨 Message event: ${m.messages.length} message(s), type: ${m.type}`);

        // Only process real-time messages
        if (m.type !== 'notify') return;

        for (const msg of m.messages) {
            const sender = msg.key.remoteJid;
            const isGroup = sender?.includes('@g.us');

            console.log(`   Sender: ${sender}, fromMe: ${msg.key.fromMe}, isGroup: ${isGroup}`);

            // Skip status updates
            if (sender === 'status@broadcast') continue;

            // ========================================
            // GROUP MESSAGE HANDLING
            // ========================================
            if (isGroup) {
                const messageText = getMessageText(msg);

                // Need to find bot's JID to check for mentions
                // normalize IDs to handle .state or .user differences
                const userJid = sock.user?.id || state.creds.me?.id;
                const botJid = userJid ? userJid.split(':')[0] + '@s.whatsapp.net' : null;

                // Debug log for JID identification
                if (!botJid) {
                    console.log('   ⚠️ Could not determine Bot JID - Mention detection might fail');
                }

                // Check if mentioned (tags)
                const contextInfo = msg.message?.extendedTextMessage?.contextInfo;
                const mentions = contextInfo?.mentionedJid || [];
                const isMentioned = botJid ? mentions.includes(botJid) : false;

                // Check if quoted (reply to bot's message)
                const quotedParticipant = contextInfo?.participant;
                const isQuoted = botJid ? quotedParticipant === botJid : false;

                // Check for keywords
                const isNameMentioned = messageText && /manthan|bot|@manthan|@bot/i.test(messageText);

                // LOGGING FOR DEBUGGING
                // console.log(`   Group Check -> BotJID: ${botJid}, Mentioned: ${isMentioned}, Quoted: ${isQuoted}, Named: ${isNameMentioned}`);

                // If NOT mentioned, quoted, or named -> IGNORE
                if (!isMentioned && !isQuoted && !isNameMentioned) {
                    // console.log(`   ⏭️ Group message - ignored (no mention/quote)`);
                    continue;
                }

                console.log(`   🔔 Group Mention/Quote detected! Processing...`);
            }

            // ========================================
            // MANTHAN'S MESSAGE DETECTION
            // When Manthan sends a message, pause bot
            // ========================================
            if (msg.key.fromMe) {
                const messageText = getMessageText(msg);
                if (messageText && messageText.trim() !== '') {
                    const contactPhone = formatPhoneNumber(sender);
                    const lowerText = messageText.toLowerCase().trim();

                    if (lowerText === '/bot on' || lowerText === '/resume') {
                        conversationService.releaseOwnerTakeover(sender);
                        console.log(`🤖 Bot manually resumed for ${contactPhone}`);
                    } else if (lowerText === '/bot off' || lowerText === '/pause') {
                        conversationService.setOwnerTakeover(sender);
                        console.log(`⏸️ Bot paused for ${contactPhone} (manual)`);
                    } else {
                        conversationService.updateOwnerActivity(sender);
                        const remainingTime = Math.ceil(conversationService.getOwnerTakeoverTimeRemaining(sender) / 60000);
                        console.log(`👤 Manthan replied - Bot paused for ${remainingTime} min for ${contactPhone}`);
                    }
                }
                continue;
            }

            // ========================================
            // INCOMING MESSAGE HANDLING
            // ========================================
            const messageText = getMessageText(msg);

            // Skip non-text messages
            if (!messageText || messageText.trim() === '') continue;

            const phoneNumber = formatPhoneNumber(sender);
            console.log('');
            if (isGroup) {
                console.log(`👥 Group Msg from ${phoneNumber}: ${messageText}`);
            } else {
                console.log(`📩 Private Msg from ${phoneNumber}: ${messageText}`);
            }

            // Check if Manthan is handling this conversation
            if (conversationService.isOwnerHandling(sender)) {
                const remainingTime = Math.ceil(conversationService.getOwnerTakeoverTimeRemaining(sender) / 60000);
                console.log(`⏸️ Bot paused - Manthan is handling (${remainingTime} min remaining)`);
                console.log('─'.repeat(50));
                continue;
            }

            try {
                // Get AI response
                console.log(`   🎲 Asking AI for response...`);

                // For groups, pass extra context
                const result = await aiService.generateResponse(sender, messageText, isGroup);

                console.log(`   🤖 AI Response Check:`, result ? (result.response ? "Response OK" : "No Response Text") : "Result is NULL");

                if (!result || !result.response) {
                    throw new Error('Empty response from AI Service');
                }

                // Simulate typing for natural feel
                const typingDelay = getTypingDelay(result.response.length);
                await simulateTyping(sock, sender, typingDelay);

                // Send response
                // For groups, quote the original message to keep context clear
                await sock.sendMessage(sender, { text: result.response }, { quoted: msg });

                console.log(`✅ Replied ${result.isQuickResponse ? '(Quick)' : '(AI)'}`);

                // Log intents if detected
                if (result.intents) {
                    const detectedIntents = Object.entries(result.intents)
                        .filter(([_, v]) => v)
                        .map(([k]) => k);
                    if (detectedIntents.length > 0) {
                        console.log(`🎯 Intents: ${detectedIntents.join(', ')}`);
                    }
                }

            } catch (error) {
                console.error(`❌ Error in Group processing: ${error.message}`);
                console.error(error.stack);

                // Send fallback in groups too (for debugging)
                // Shortened error message for groups
                const fallbackMessage = isGroup
                    ? `⚠️ Brain freeze! Something went wrong. (${error.message})`
                    : `Hey! Thanks for reaching out. 🙏\n\nManthan will get back to you soon! (internal error: ${error.message})`;

                await sock.sendMessage(sender, { text: fallbackMessage });
            }

            console.log('─'.repeat(50));
        }
    });

    // Periodic cleanup
    setInterval(() => {
        conversationService.cleanup();
    }, 60 * 60 * 1000); // Every hour
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down bot...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n👋 Shutting down bot...');
    process.exit(0);
});

// Start the bot
startBot().catch(err => {
    console.error('❌ Failed to start bot:', err);
    process.exit(1);
});

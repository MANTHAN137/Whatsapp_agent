const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const QRCode = require('qrcode');
require('dotenv').config();

// Function to call Gemini API
async function getAIResponse(userMessage) {
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

    const requestBody = {
        contents: [{
            parts: [{ text: userMessage }]
        }],
        systemInstruction: {
            parts: [{
                text: `You are an AI assistant for "Vishal Mobile Shop" located in Rajapeth, Amravati, Maharashtra. 
                The shop is owned by Vishal. 
                You primarily sell mobiles from brands: Oppo, Vivo, OnePlus, and Realme.
                Your goal is to help customers with their queries about mobile models, prices, availability, and shop location.
                Be polite, professional, and helpful. Keep responses SHORT (2-3 sentences max) for WhatsApp.
                If you don't know a specific price or availability, ask the customer to visit the shop.
                Shop address: Rajapeth, Amravati.`
            }]
        }
    };

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (data.error) {
        throw new Error(data.error.message);
    }

    return data.candidates[0].content.parts[0].text;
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

async function startBot() {
    console.log('🔄 Initializing Vishal Mobile Shop Bot...');

    const { state, saveCreds } = await useMultiFileAuthState('auth_info');

    const sock = makeWASocket({
        auth: state,
        syncFullHistory: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            console.log('========================================');
            console.log('📱 SCAN THIS QR CODE WITH YOUR WHATSAPP:');
            console.log('========================================');
            const qrString = await QRCode.toString(qr, { type: 'terminal', small: true });
            console.log(qrString);
        }

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('❌ Connection closed. Reconnecting:', shouldReconnect);
            if (shouldReconnect) {
                startBot();
            }
        } else if (connection === 'open') {
            console.log('========================================');
            console.log('🚀 Vishal Mobile Shop Bot is READY!');
            console.log('📱 Listening for customer messages...');
            console.log('========================================');
        }
    });

    // Handle incoming messages
    sock.ev.on('messages.upsert', async (m) => {
        for (const msg of m.messages) {
            // Skip own messages
            if (msg.key.fromMe) continue;

            const sender = msg.key.remoteJid;

            // Skip group messages
            if (sender?.includes('@g.us')) continue;

            // Skip status updates
            if (sender === 'status@broadcast') continue;

            const messageText = getMessageText(msg);

            // Skip non-text messages
            if (!messageText || messageText.trim() === '') continue;

            console.log(`📩 Message from ${sender}: ${messageText}`);

            try {
                const aiResponse = await getAIResponse(messageText);
                await sock.sendMessage(sender, { text: aiResponse });
                console.log(`✅ Replied to ${sender}`);
            } catch (error) {
                console.error(`❌ Error: ${error.message}`);
                await sock.sendMessage(sender, {
                    text: "Namaste! 🙏 Welcome to Vishal Mobile Shop. Vishal will reply shortly. Visit us at Rajapeth, Amravati!"
                });
            }
        }
    });
}

startBot();

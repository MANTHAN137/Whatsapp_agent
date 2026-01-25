require('dotenv').config();

async function testGemini() {
    const API_KEY = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

    const testMessages = [
        "Hi, do you have OnePlus phones?",
        "What's your shop address?",
        "Do you sell Realme 13 Pro?"
    ];

    console.log('🧪 Testing Gemini AI responses for Vishal Mobile Shop Bot\n');

    for (const msg of testMessages) {
        console.log(`📩 Customer: "${msg}"`);

        const requestBody = {
            contents: [{
                parts: [{ text: msg }]
            }],
            systemInstruction: {
                parts: [{
                    text: `You are an AI assistant for "Vishal Mobile Shop" located in Rajapeth, Amravati, Maharashtra. 
                    The shop is owned by Vishal. 
                    You primarily sell mobiles from brands: Oppo, Vivo, OnePlus, and Realme.
                    Keep responses SHORT (2-3 sentences max) for WhatsApp.
                    Shop address: Rajapeth, Amravati.`
                }]
            }
        };

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (data.error) {
                console.log(`❌ Error: ${data.error.message}`);
            } else {
                const reply = data.candidates[0].content.parts[0].text;
                console.log(`🤖 Bot: "${reply}"\n`);
            }
        } catch (error) {
            console.log(`❌ Error: ${error.message}\n`);
        }
    }

    console.log('✅ AI test complete!');
}

testGemini();

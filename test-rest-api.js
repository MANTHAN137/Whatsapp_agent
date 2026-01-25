require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

const body = {
    contents: [
        {
            parts: [{ text: "Say hello briefly" }]
        }
    ]
};

console.log('Testing Gemini API with gemini-2.5-flash...');
console.log('API Key:', API_KEY.substring(0, 10) + '...');

fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
})
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            console.log('ERROR:', data.error.message);
        } else {
            console.log('SUCCESS! Response:', data.candidates[0].content.parts[0].text);
        }
    })
    .catch(err => console.log('FETCH ERROR:', err.message));

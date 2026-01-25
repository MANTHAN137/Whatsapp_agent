require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

console.log('Listing available models for your API key...');
console.log('API Key:', API_KEY.substring(0, 10) + '...');

fetch(url)
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            console.log('ERROR:', data.error.message);
            console.log('Full error:', JSON.stringify(data.error, null, 2));
        } else if (data.models) {
            console.log('\n=== Available Models ===');
            data.models.forEach(m => {
                console.log(`- ${m.name} (${m.displayName})`);
                if (m.supportedGenerationMethods) {
                    console.log(`  Methods: ${m.supportedGenerationMethods.join(', ')}`);
                }
            });
        } else {
            console.log('Response:', JSON.stringify(data, null, 2));
        }
    })
    .catch(err => console.log('FETCH ERROR:', err.message));

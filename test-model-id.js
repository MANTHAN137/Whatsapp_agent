require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        // The SDK doesn't have a direct listModels on genAI in the same way as the REST API often does in older versions, 
        // but let's try to see if we can get it or just search for the right IDs.
        // Actually, let's use the REST API approach via node-fetch if needed, or just try 'gemini-1.5-flash-latest'
        console.log('Testing with gemini-1.5-flash-latest...');
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });
        const result = await model.generateContent('Say hello');
        console.log('SUCCESS! Response:', result.response.text());
    } catch (error) {
        console.log('ERROR:', error.message);
    }
}

listModels();

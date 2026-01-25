require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

async function testAPI() {
    console.log('Testing Gemini API with key:', process.env.GEMINI_API_KEY.substring(0, 10) + '...');
    try {
        const result = await model.generateContent('Say hello');
        console.log('SUCCESS! Response:', result.response.text());
    } catch (error) {
        console.log('ERROR:', error.message);
        if (error.errorDetails) {
            console.log('Details:', JSON.stringify(error.errorDetails, null, 2));
        }
    }
}

testAPI();

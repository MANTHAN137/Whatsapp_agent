require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const modelsToTry = [
    'gemini-1.5-flash',
    'gemini-1.5-flash-latest',
    'gemini-1.5-pro',
    'gemini-pro'
];

async function testModels() {
    console.log('Testing Gemini API key...');
    for (const modelId of modelsToTry) {
        console.log(`--- Trying model: ${modelId} ---`);
        try {
            const model = genAI.getGenerativeModel({ model: modelId });
            const result = await model.generateContent('Say "OK"');
            const response = await result.response;
            console.log(`SUCCESS with ${modelId}:`, response.text());
            return; // Stop if one works
        } catch (error) {
            console.log(`FAILED with ${modelId}:`, error.message);
        }
    }
    console.log('All models failed. Please check if your API key is correct and has access to Gemini models.');
}

testModels();

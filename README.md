# Manthan's Personal WhatsApp Bot 🤖

AI-powered personal WhatsApp assistant using Gemini 2.0 Flash.

## Features
- 🤖 AI responses reflecting your personality
- 👤 Auto-pause when you reply personally
- 💬 Conversation memory (15 messages)
- ⌨️ Typing indicators for natural feel

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add your Gemini API key:**
   Create `.env` file:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```

3. **Run the bot:**
   ```bash
   npm start
   ```

4. **Scan QR code** with WhatsApp to connect

## Commands
Send these in any chat to control the bot:
- `/bot off` - Pause bot for that chat
- `/bot on` - Resume bot for that chat

## Files
```
├── bot.js                 # Main bot logic
├── config/
│   └── personal-config.json   # Your profile & personality
├── src/
│   ├── services/
│   │   ├── ai-service.js      # Gemini AI integration
│   │   └── conversation-service.js
│   └── utils/
│       └── config-loader.js
└── .env                   # API keys (not committed)
```

## Customize
Edit `config/personal-config.json` to update your profile, interests, and bot personality.

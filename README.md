# 🤖 WhatsApp Business Bot

Professional AI-powered customer service solution for businesses. Let your WhatsApp handle customer queries automatically, 24/7!

## ✨ Features

- **🧠 AI-Powered Responses** - Uses Google Gemini AI to intelligently answer customer queries
- **📋 Easy Configuration** - Single config file to set up your entire business
- **🔔 Smart Alerts** - Get notified for important matters (complaints, urgent requests)
- **💬 Conversation Memory** - Remembers context within conversations
- **⏰ Business Hours Aware** - Different behavior during open/closed hours
- **👤 Owner Takeover** - Bot pauses automatically when you reply to a customer
- **🎛️ Admin Dashboard** - Web interface to manage settings and view alerts
- **📧 Email Notifications** - Optional email alerts for urgent matters
- **📱 WhatsApp Alerts** - Receive alerts directly on owner's WhatsApp

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Your Business

Edit `config/business-config.json` with your business details:

```json
{
  "business": {
    "name": "Your Business Name",
    "owner": {
      "name": "Owner Name",
      "phone": "+91XXXXXXXXXX",
      "email": "owner@email.com"
    },
    "location": {
      "address": "Your Address",
      "city": "City",
      "state": "State"
    }
    // ... more settings
  }
}
```

### 3. Set Up Environment

Make sure your `.env` file has:

```
GEMINI_API_KEY=your_api_key_here
```

### 4. Start the Bot

```bash
npm start
```

Scan the QR code with WhatsApp to connect!

## 🎛️ Admin Dashboard

Start the admin dashboard to manage settings via web interface:

```bash
npm run admin
```

Then open http://localhost:3000 in your browser.

## 📁 Project Structure

```
whatsapp-business-bot/
├── bot.js                 # Main bot entry point
├── admin-server.js        # Admin dashboard server
├── config/
│   └── business-config.json   # ⭐ YOUR BUSINESS CONFIG HERE
├── src/
│   ├── services/
│   │   ├── ai-service.js      # Gemini AI integration
│   │   ├── alert-service.js   # Notifications & alerts
│   │   └── conversation-service.js  # Chat memory
│   └── utils/
│       └── config-loader.js   # Configuration loader
├── admin/
│   ├── index.html         # Dashboard UI
│   ├── styles.css         # Dashboard styles
│   └── script.js          # Dashboard logic
└── logs/
    └── alerts.json        # Alert history
```

## 🔧 Configuration Guide

### Business Config (`config/business-config.json`)

| Section | Description |
|---------|-------------|
| `business` | Basic info, owner details, location, hours |
| `products` | Categories, brands, price range |
| `services` | List of services you offer |
| `faqs` | Frequently asked questions |
| `policies` | Return, warranty, delivery policies |
| `botPersonality` | Bot name, tone, greeting messages |
| `ownerTakeover` | Settings for smart pause when owner chats |
| `alertSettings` | When to notify the owner |

### Alert Triggers

The bot can alert you when customers:
- 🔴 Make complaints
- ⚡ Have urgent requests
- 📅 Want to book/visit
- 🌙 Message after hours

## 👤 Owner Takeover (Smart Pause)

When you (the owner) reply to a customer directly on WhatsApp, the bot will **automatically pause** for that customer. This prevents the bot from interrupting your personal conversation.

### How It Works:
1. Customer sends a message → Bot replies
2. You (owner) open chat and reply to customer → **Bot pauses for 10 minutes**
3. Customer sends another message → Bot stays silent (you handle it)
4. After 10 minutes of your inactivity → Bot resumes automatically

### Owner Commands:
| Command | Description |
|---------|-------------|
| `/bot on` or `/resume` | Manually resume bot for this customer |
| `/bot off` or `/pause` | Keep bot paused (extend timeout) |

### Configuration:
```json
"ownerTakeover": {
    "enabled": true,
    "pauseDurationMinutes": 10
}
```

Set `enabled` to `false` if you want the bot to always reply, even when you're chatting.

## 📧 Email Alerts Setup

To receive email alerts, configure SMTP in the admin dashboard or config file:

```json
"integrations": {
  "email": {
    "host": "smtp.gmail.com",
    "port": 587,
    "user": "your@gmail.com",
    "password": "your-app-password"
  }
}
```

**For Gmail:** Use an [App Password](https://support.google.com/accounts/answer/185833), not your regular password.

## 🎯 How It Works

1. **Customer sends message** → Bot receives it
2. **Intent Analysis** → Understands what customer wants
3. **Quick Response Check** → For common queries (location, hours)
4. **AI Response** → Uses Gemini AI for complex queries
5. **Alert Check** → Notifies owner if important
6. **Send Reply** → Customer gets response

## 📱 Commands

| Command | Description |
|---------|-------------|
| `npm start` | Start the WhatsApp bot |
| `npm run admin` | Start admin dashboard |

## 🛡️ Best Practices

1. **Keep API Key Safe** - Never share your `.env` file
2. **Test First** - Send test messages before going live
3. **Update FAQs** - Add common questions to improve responses
4. **Monitor Alerts** - Check the admin dashboard regularly
5. **Business Hours** - Set accurate hours for proper responses

## 🆘 Troubleshooting

### QR Code Not Appearing?
- Delete `auth_info` folder and restart

### Bot Not Responding?
- Check if Gemini API key is valid
- Look for errors in console

### Emails Not Sending?
- Verify SMTP credentials
- For Gmail, use App Password

## 📄 License

ISC License

---

Made with ❤️ for businesses everywhere!

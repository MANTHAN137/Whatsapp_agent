#!/bin/bash

# ═══════════════════════════════════════════════════════════════
# WhatsApp Bot - Oracle Cloud Setup Script
# Run this after uploading your project to the server
# ═══════════════════════════════════════════════════════════════

echo "═══════════════════════════════════════════════════════════"
echo "🚀 WhatsApp Bot - Oracle Cloud Setup"
echo "═══════════════════════════════════════════════════════════"

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    echo "⚠️  Please don't run as root. Run as ubuntu user."
    exit 1
fi

# Update system
echo ""
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js
echo ""
echo "📦 Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify Node.js installation
echo ""
echo "✅ Node.js version: $(node -v)"
echo "✅ NPM version: $(npm -v)"

# Install PM2 globally
echo ""
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Open firewall ports
echo ""
echo "🔓 Configuring firewall..."
sudo iptables -I INPUT -p tcp --dport 3000 -j ACCEPT
sudo iptables -I INPUT -p tcp --dport 22 -j ACCEPT
sudo apt install -y iptables-persistent
sudo netfilter-persistent save

# Install dependencies
echo ""
echo "📦 Installing bot dependencies..."
npm install

# Create logs directory if not exists
mkdir -p logs

# Check if .env exists
if [ ! -f ".env" ]; then
    echo ""
    echo "⚠️  No .env file found. Creating from template..."
    cp .env.example .env
    echo ""
    echo "📝 Please edit .env file with your settings:"
    echo "   nano .env"
    echo ""
fi

# Setup PM2
echo ""
echo "🚀 Starting services with PM2..."
pm2 start bot.js --name "whatsapp-bot"
pm2 start admin-server.js --name "admin-panel"

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
echo ""
echo "⚙️  Setting up auto-start on boot..."
pm2 startup | tail -1 | bash

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "✅ Setup Complete!"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "📱 Next Steps:"
echo "   1. Check bot logs for QR code: pm2 logs whatsapp-bot"
echo "   2. Scan QR code with WhatsApp"
echo "   3. Access admin panel at: http://$(curl -s ifconfig.me):3000"
echo ""
echo "🔑 Default Admin Login:"
echo "   Username: admin"
echo "   Password: vishal123"
echo ""
echo "🔧 Useful Commands:"
echo "   pm2 status       - Check status"
echo "   pm2 logs         - View all logs"
echo "   pm2 restart all  - Restart services"
echo ""

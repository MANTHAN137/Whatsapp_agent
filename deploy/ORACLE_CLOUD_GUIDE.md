# 🚀 Oracle Cloud Free Tier Deployment Guide

## WhatsApp Business Bot - 24/7 Free Hosting

This guide will help you deploy the WhatsApp bot on Oracle Cloud's **Always Free** tier.

---

## 📋 Prerequisites

1. Oracle Cloud account (free signup at [cloud.oracle.com](https://cloud.oracle.com))
2. Credit/Debit card for verification (you won't be charged)
3. Your project files zipped or on GitHub

---

## Step 1: Create Oracle Cloud Account

1. Go to [cloud.oracle.com](https://cloud.oracle.com)
2. Click **"Start for Free"**
3. Fill in your details and verify with card
4. Wait for account activation (few minutes)

---

## Step 2: Create a Virtual Machine (VM)

### 2.1 Navigate to Compute
1. Login to Oracle Cloud Console
2. Click the hamburger menu (☰) → **Compute** → **Instances**
3. Click **"Create Instance"**

### 2.2 Configure the Instance

| Setting | Value |
|---------|-------|
| **Name** | `whatsapp-bot` |
| **Image** | Ubuntu 22.04 (Canonical) |
| **Shape** | VM.Standard.A1.Flex (ARM - Always Free) |
| **OCPUs** | 1 (can use up to 4 free) |
| **Memory** | 6 GB (can use up to 24 GB free) |
| **Boot Volume** | 50 GB (default) |

### 2.3 Add SSH Key
1. Click **"Save Private Key"** - Download and save this file!
2. This is your `ssh-key.pem` file

### 2.4 Create Instance
1. Click **"Create"**
2. Wait for status to become **"Running"** (2-3 minutes)
3. Note down the **Public IP Address**

---

## Step 3: Connect to Your Server

### On Windows (PowerShell):
```powershell
# Navigate to where you saved the key
cd Downloads

# Set correct permissions (important!)
icacls ssh-key.key /inheritance:r /grant:r "$($env:USERNAME):R"

# Connect to server
ssh -i ssh-key.key ubuntu@YOUR_PUBLIC_IP
```

### On Mac/Linux:
```bash
chmod 400 ssh-key.key
ssh -i ssh-key.key ubuntu@YOUR_PUBLIC_IP
```

---

## Step 4: Set Up the Server

Run these commands on your Oracle VM:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install Git
sudo apt install -y git

# Verify installations
node -v    # Should show v20.x.x
npm -v     # Should show 10.x.x
pm2 -v     # Should show 5.x.x
```

---

## Step 5: Upload Your Bot

### Option A: Using Git (Recommended)
```bash
# Clone your repository
git clone https://github.com/YOUR_USERNAME/whatsapp-bot.git
cd whatsapp-bot
```

### Option B: Using SCP (From your local PC)
```powershell
# Run this on your local PC (PowerShell)
scp -i ssh-key.key -r "C:\Paid_Projects\What'sapp_bot\*" ubuntu@YOUR_PUBLIC_IP:/home/ubuntu/whatsapp-bot/
```

---

## Step 6: Configure the Bot

```bash
# Navigate to project folder
cd whatsapp-bot

# Install dependencies
npm install

# Create environment file
nano .env
```

Add these lines to `.env`:
```
GEMINI_API_KEY=AIzaSyAXZGdXdEKuxVt6V5C9dn6u2mWXwk7jCyA
ADMIN_USER=admin
ADMIN_PASS=YourSecurePassword123
```

Save: Press `Ctrl+X`, then `Y`, then `Enter`

---

## Step 7: Open Firewall Ports

### 7.1 In Oracle Cloud Console:
1. Go to your instance → **Virtual Cloud Network**
2. Click on your **Subnet** → **Security Lists**
3. Click on the security list → **Add Ingress Rules**

Add these rules:

| Type | Source CIDR | Port |
|------|-------------|------|
| TCP | 0.0.0.0/0 | 3000 |
| TCP | 0.0.0.0/0 | 22 |

### 7.2 On the Ubuntu Server:
```bash
# Open firewall ports
sudo iptables -I INPUT -p tcp --dport 3000 -j ACCEPT
sudo iptables -I INPUT -p tcp --dport 22 -j ACCEPT

# Save firewall rules
sudo netfilter-persistent save
```

---

## Step 8: Start the Bot

```bash
# Start WhatsApp Bot
pm2 start bot.js --name "whatsapp-bot"

# Start Admin Dashboard
pm2 start admin-server.js --name "admin-panel"

# Save PM2 process list
pm2 save

# Setup auto-start on reboot
pm2 startup
# Copy and run the command it shows
```

---

## Step 9: Scan QR Code

```bash
# View bot logs to see QR code
pm2 logs whatsapp-bot
```

Look for the QR code in the terminal and scan it with WhatsApp!

**Or use Admin Dashboard:**
Open `http://YOUR_PUBLIC_IP:3000` in browser and click "Show QR Code"

---

## Step 10: Verify Everything Works

### Check Status:
```bash
pm2 status
```

You should see:
```
┌─────┬─────────────────┬─────────┬─────────┬──────────┐
│ id  │ name            │ status  │ cpu     │ memory   │
├─────┼─────────────────┼─────────┼─────────┼──────────┤
│ 0   │ whatsapp-bot    │ online  │ 0%      │ 50mb     │
│ 1   │ admin-panel     │ online  │ 0%      │ 30mb     │
└─────┴─────────────────┴─────────┴─────────┴──────────┘
```

### Access Admin Panel:
```
http://YOUR_PUBLIC_IP:3000
Username: admin
Password: YourSecurePassword123
```

---

## 🔧 Useful Commands

| Command | Description |
|---------|-------------|
| `pm2 logs` | View all logs |
| `pm2 logs whatsapp-bot` | View bot logs only |
| `pm2 restart all` | Restart all services |
| `pm2 stop all` | Stop all services |
| `pm2 monit` | Real-time monitoring |

---

## 🔐 Security Tips

1. **Change default admin password** in `.env`
2. **Keep your SSH key safe** - never share it
3. **Regularly update** with `sudo apt update && sudo apt upgrade`

---

## 💰 Oracle Free Tier Limits

Your WhatsApp bot will easily fit within free limits:

| Resource | Free Allowance | Bot Usage |
|----------|----------------|-----------|
| ARM vCPUs | 4 | 1 |
| RAM | 24 GB | 6 GB |
| Storage | 200 GB | 50 GB |
| Outbound Data | 10 TB/month | ~1 GB |

**Your bot will run 24/7 FREE forever!** 🎉

---

## ❓ Troubleshooting

### Bot not responding?
```bash
pm2 logs whatsapp-bot --lines 100
```

### Port 3000 not accessible?
- Check Oracle Security List rules
- Run: `sudo iptables -L` to verify firewall

### WhatsApp disconnected?
```bash
# Delete old session and restart
rm -rf auth_info
pm2 restart whatsapp-bot
pm2 logs whatsapp-bot  # Scan new QR
```

---

## 🎉 Done!

Your WhatsApp bot is now running 24/7 on Oracle Cloud for FREE!

**Access URLs:**
- Admin Panel: `http://YOUR_PUBLIC_IP:3000`
- Bot Status: Check via PM2 or Admin Dashboard

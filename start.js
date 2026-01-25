/**
 * Combined Bot + Admin Server for Railway
 * Admin panel runs on main PORT, bot runs in background
 */

const { fork } = require('child_process');
const path = require('path');

console.log('═'.repeat(50));
console.log('🚀 Starting WhatsApp Bot System');
console.log('═'.repeat(50));
console.log('');

// Start the WhatsApp bot as a separate process
console.log('📱 Starting WhatsApp Bot...');
const bot = fork(path.join(__dirname, 'bot.js'), [], {
    stdio: 'inherit'
});

bot.on('error', (err) => {
    console.error('❌ Bot error:', err);
});

bot.on('exit', (code) => {
    console.log(`Bot process exited with code ${code}`);
});

// Start the admin panel on the main PORT (required for Railway)
console.log('🎛️ Starting Admin Panel...');
console.log('');

// Import and run admin server directly (it will use process.env.PORT)
require('./admin-server.js');

// Handle shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down...');
    bot.kill();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n👋 Shutting down...');
    bot.kill();
    process.exit(0);
});

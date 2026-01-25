/**
 * Admin Dashboard Server
 * Web interface to manage business configuration
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const CONFIG_PATH = path.join(__dirname, 'config', 'business-config.json');
const LOGS_PATH = path.join(__dirname, 'logs', 'alerts.json');
// Railway uses PORT env variable - this is required!
// Default to 8080 as that's what Railway often expects
const PORT = process.env.PORT || process.env.ADMIN_PORT || 8080;

// Admin credentials (change these!)
const ADMIN_USERNAME = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASS || 'vishal123';

// CORS headers
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

// Basic Auth check
function checkAuth(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
        return false;
    }
    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString('ascii');
    const [username, password] = credentials.split(':');
    return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
}

// Request authentication
function requestAuth(res) {
    res.writeHead(401, {
        'WWW-Authenticate': 'Basic realm="Admin Dashboard"',
        ...corsHeaders
    });
    res.end('Authentication required');
}

// Serve static files
function serveStatic(res, filePath, contentType) {
    try {
        const content = fs.readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': contentType, ...corsHeaders });
        res.end(content);
    } catch (error) {
        res.writeHead(404, corsHeaders);
        res.end('File not found');
    }
}

// API handlers
const apiHandlers = {
    // Get current config
    'GET /api/config': (req, res) => {
        try {
            const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
            res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
            res.end(JSON.stringify(config));
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    },

    // Save config
    'POST /api/config': (req, res, body) => {
        try {
            const config = JSON.parse(body);
            fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
            res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
            res.end(JSON.stringify({ success: true, message: 'Configuration saved!' }));
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    },

    // Get alerts
    'GET /api/alerts': (req, res) => {
        try {
            if (fs.existsSync(LOGS_PATH)) {
                const alerts = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf8'));
                res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
                res.end(JSON.stringify(alerts));
            } else {
                res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
                res.end(JSON.stringify([]));
            }
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    },

    // Acknowledge alert
    'POST /api/alerts/acknowledge': (req, res, body) => {
        try {
            const { index } = JSON.parse(body);
            if (fs.existsSync(LOGS_PATH)) {
                const alerts = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf8'));
                if (alerts[index]) {
                    alerts[index].acknowledged = true;
                    fs.writeFileSync(LOGS_PATH, JSON.stringify(alerts, null, 2));
                }
            }
            res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
            res.end(JSON.stringify({ success: true }));
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    },

    // Clear all alerts
    'DELETE /api/alerts': (req, res) => {
        try {
            if (fs.existsSync(LOGS_PATH)) {
                fs.writeFileSync(LOGS_PATH, JSON.stringify([]));
            }
            res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
            res.end(JSON.stringify({ success: true }));
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    },

    // Get QR code status (for remote connection)
    'GET /api/qr-status': (req, res) => {
        try {
            const qrStatusPath = path.join(__dirname, 'logs', 'qr-status.json');
            if (fs.existsSync(qrStatusPath)) {
                const qrStatus = JSON.parse(fs.readFileSync(qrStatusPath, 'utf8'));
                res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
                res.end(JSON.stringify(qrStatus));
            } else {
                res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders });
                res.end(JSON.stringify({ status: 'connected', message: 'WhatsApp is already connected' }));
            }
        } catch (error) {
            res.writeHead(500, corsHeaders);
            res.end(JSON.stringify({ error: error.message }));
        }
    }
};

// Create server
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;
    const method = req.method;

    // Handle CORS preflight
    if (method === 'OPTIONS') {
        res.writeHead(204, corsHeaders);
        res.end();
        return;
    }

    // Check authentication for all requests
    if (!checkAuth(req)) {
        return requestAuth(res);
    }

    // API routes
    const apiKey = `${method} ${pathname}`;
    if (apiHandlers[apiKey]) {
        if (method === 'POST' || method === 'PUT') {
            let body = '';
            req.on('data', chunk => body += chunk);
            req.on('end', () => apiHandlers[apiKey](req, res, body));
        } else {
            apiHandlers[apiKey](req, res);
        }
        return;
    }

    // Serve dashboard
    if (pathname === '/' || pathname === '/index.html') {
        serveStatic(res, path.join(__dirname, 'admin', 'index.html'), 'text/html');
    } else if (pathname.endsWith('.css')) {
        serveStatic(res, path.join(__dirname, 'admin', pathname), 'text/css');
    } else if (pathname.endsWith('.js')) {
        serveStatic(res, path.join(__dirname, 'admin', pathname), 'application/javascript');
    } else {
        res.writeHead(404, corsHeaders);
        res.end('Not found');
    }
});

// Bind to 0.0.0.0 for Railway/cloud hosting (required!)
server.listen(PORT, '0.0.0.0', () => {
    console.log('═'.repeat(50));
    console.log('🎛️  Admin Dashboard Server');
    console.log('═'.repeat(50));
    console.log(`📍 Running on port ${PORT}`);
    console.log(`📍 Bound to 0.0.0.0 (all interfaces)`);
    console.log('');
    console.log('Available endpoints:');
    console.log('  GET  /api/config       - Get configuration');
    console.log('  POST /api/config       - Save configuration');
    console.log('  GET  /api/alerts       - Get alerts');
    console.log('  GET  /api/qr-status    - Get QR code');
    console.log('═'.repeat(50));
});

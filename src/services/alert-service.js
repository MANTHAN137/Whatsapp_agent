/**
 * Alert Service
 * Handles notifications to business owner for important matters
 */

const nodemailer = require('nodemailer');
const config = require('../utils/config-loader');

class AlertService {
    constructor() {
        this.transporter = null;
        this.pendingAlerts = [];
        this.setupEmailTransporter();
    }

    setupEmailTransporter() {
        const emailConfig = config.config?.integrations?.email;

        if (emailConfig && emailConfig.user && emailConfig.password) {
            this.transporter = nodemailer.createTransport({
                host: emailConfig.host || 'smtp.gmail.com',
                port: emailConfig.port || 587,
                secure: false,
                auth: {
                    user: emailConfig.user,
                    pass: emailConfig.password
                }
            });
            console.log('📧 Email alert service configured');
        } else {
            console.log('⚠️ Email alerts not configured - add SMTP details in config');
        }
    }

    // Analyze message to check if it needs owner attention
    analyzeMessage(message, customerPhone) {
        const alertSettings = config.alertSettings;
        if (!alertSettings?.enabled) return { needsAlert: false };

        const lowerMessage = message.toLowerCase();
        const urgentKeywords = alertSettings.urgentKeywords || [];

        const triggers = {
            isComplaint: false,
            isUrgent: false,
            isBookingRequest: false,
            isAfterHours: false,
            matchedKeywords: []
        };

        // Check for urgent keywords
        urgentKeywords.forEach(keyword => {
            if (lowerMessage.includes(keyword.toLowerCase())) {
                triggers.isUrgent = true;
                triggers.matchedKeywords.push(keyword);
            }
        });

        // Check for complaints
        const complaintPatterns = ['complaint', 'not working', 'broken', 'defective', 'refund', 'disappointed', 'angry', 'worst', 'bad service', 'fraud'];
        complaintPatterns.forEach(pattern => {
            if (lowerMessage.includes(pattern)) {
                triggers.isComplaint = true;
            }
        });

        // Check for booking/appointment requests
        const bookingPatterns = ['book', 'appointment', 'reserve', 'schedule', 'visit', 'come to shop', 'meet'];
        bookingPatterns.forEach(pattern => {
            if (lowerMessage.includes(pattern)) {
                triggers.isBookingRequest = true;
            }
        });

        // Check if after hours
        const businessStatus = config.isBusinessOpen();
        triggers.isAfterHours = !businessStatus.isOpen;

        // Determine if alert is needed
        const needsAlert = (
            (triggers.isComplaint && alertSettings.alertTriggers?.complaints) ||
            (triggers.isUrgent && alertSettings.alertTriggers?.urgentRequests) ||
            (triggers.isBookingRequest && alertSettings.alertTriggers?.bookingRequests) ||
            (triggers.isAfterHours && alertSettings.alertTriggers?.afterHoursMessages)
        );

        return {
            needsAlert,
            triggers,
            priority: triggers.isComplaint ? 'HIGH' : (triggers.isUrgent ? 'MEDIUM' : 'LOW'),
            customerPhone
        };
    }

    // Send email alert to owner
    async sendEmailAlert(alertData) {
        if (!this.transporter) {
            console.log('📧 Email not configured, logging alert instead');
            this.logAlert(alertData);
            return false;
        }

        const ownerEmail = config.business.owner?.email;
        if (!ownerEmail) {
            console.log('⚠️ Owner email not configured');
            return false;
        }

        const { customerPhone, message, triggers, priority } = alertData;

        const priorityEmoji = priority === 'HIGH' ? '🔴' : (priority === 'MEDIUM' ? '🟡' : '🟢');

        const mailOptions = {
            from: `"${config.business.name} Bot" <${config.config.integrations.email.user}>`,
            to: ownerEmail,
            subject: `${priorityEmoji} [${priority}] WhatsApp Alert - ${config.business.name}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px 10px 0 0;">
                        <h2 style="margin: 0;">🔔 Customer Alert</h2>
                        <p style="margin: 5px 0 0 0; opacity: 0.9;">${config.business.name}</p>
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 20px; border: 1px solid #e9ecef;">
                        <p style="margin: 0 0 10px 0;"><strong>Priority:</strong> 
                            <span style="background: ${priority === 'HIGH' ? '#dc3545' : (priority === 'MEDIUM' ? '#ffc107' : '#28a745')}; 
                                color: ${priority === 'MEDIUM' ? 'black' : 'white'}; 
                                padding: 3px 10px; border-radius: 15px; font-size: 12px;">
                                ${priority}
                            </span>
                        </p>
                        <p style="margin: 0 0 10px 0;"><strong>📱 Customer Phone:</strong> ${customerPhone}</p>
                        <p style="margin: 0 0 10px 0;"><strong>⏰ Time:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
                        
                        ${triggers.isComplaint ? '<p style="color: #dc3545; margin: 5px 0;">⚠️ Complaint Detected</p>' : ''}
                        ${triggers.isUrgent ? '<p style="color: #ffc107; margin: 5px 0;">⚡ Urgent Request</p>' : ''}
                        ${triggers.isBookingRequest ? '<p style="color: #17a2b8; margin: 5px 0;">📅 Booking Request</p>' : ''}
                        ${triggers.isAfterHours ? '<p style="color: #6c757d; margin: 5px 0;">🌙 After Hours Message</p>' : ''}
                    </div>
                    
                    <div style="background: white; padding: 20px; border: 1px solid #e9ecef; border-top: none;">
                        <h3 style="margin: 0 0 10px 0; color: #333;">💬 Customer Message:</h3>
                        <div style="background: #e9ecef; padding: 15px; border-radius: 10px; font-style: italic;">
                            "${message}"
                        </div>
                    </div>
                    
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 0 0 10px 10px; border: 1px solid #e9ecef; border-top: none;">
                        <p style="margin: 0; font-size: 12px; color: #666;">
                            Reply directly on WhatsApp: <a href="https://wa.me/${customerPhone.replace('+', '')}">Click here</a>
                        </p>
                    </div>
                </div>
            `
        };

        try {
            await this.transporter.sendMail(mailOptions);
            console.log(`📧 Alert email sent to ${ownerEmail}`);
            return true;
        } catch (error) {
            console.error('❌ Failed to send email alert:', error.message);
            this.logAlert(alertData);
            return false;
        }
    }

    // Log alert to file (fallback when email not available)
    logAlert(alertData) {
        const fs = require('fs');
        const path = require('path');
        const alertsDir = path.join(__dirname, '../../logs');
        const alertsFile = path.join(alertsDir, 'alerts.json');

        try {
            if (!fs.existsSync(alertsDir)) {
                fs.mkdirSync(alertsDir, { recursive: true });
            }

            let alerts = [];
            if (fs.existsSync(alertsFile)) {
                alerts = JSON.parse(fs.readFileSync(alertsFile, 'utf8'));
            }

            alerts.push({
                ...alertData,
                timestamp: new Date().toISOString(),
                acknowledged: false
            });

            fs.writeFileSync(alertsFile, JSON.stringify(alerts, null, 2));
            console.log('📝 Alert logged to file');
        } catch (error) {
            console.error('❌ Failed to log alert:', error.message);
        }
    }

    // Send WhatsApp alert to owner
    async sendWhatsAppAlert(sock, alertData) {
        const alertSettings = config.alertSettings;
        if (!alertSettings?.ownerWhatsAppAlerts) return false;

        const ownerPhone = config.business.owner?.phone;
        if (!ownerPhone) {
            console.log('⚠️ Owner phone not configured');
            return false;
        }

        const { customerPhone, message, triggers, priority } = alertData;

        const priorityEmoji = priority === 'HIGH' ? '🔴' : (priority === 'MEDIUM' ? '🟡' : '🟢');

        const alertMessage = `${priorityEmoji} *CUSTOMER ALERT*

📱 *From:* ${customerPhone}
⏰ *Time:* ${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}
🔔 *Priority:* ${priority}

${triggers.isComplaint ? '⚠️ Complaint Detected\n' : ''}${triggers.isUrgent ? '⚡ Urgent Request\n' : ''}${triggers.isBookingRequest ? '📅 Booking Request\n' : ''}${triggers.isAfterHours ? '🌙 After Hours\n' : ''}
💬 *Message:*
"${message}"

_Reply directly to customer: wa.me/${customerPhone.replace('+', '').replace('@s.whatsapp.net', '')}_`;

        try {
            const ownerJid = ownerPhone.replace('+', '') + '@s.whatsapp.net';
            await sock.sendMessage(ownerJid, { text: alertMessage });
            console.log(`📱 WhatsApp alert sent to owner`);
            return true;
        } catch (error) {
            console.error('❌ Failed to send WhatsApp alert:', error.message);
            return false;
        }
    }

    // Main alert handler
    async handleAlert(sock, customerPhone, message) {
        const analysis = this.analyzeMessage(message, customerPhone);

        if (!analysis.needsAlert) {
            return { alerted: false };
        }

        const alertData = {
            customerPhone,
            message,
            triggers: analysis.triggers,
            priority: analysis.priority
        };

        console.log(`🚨 Alert triggered! Priority: ${analysis.priority}`);

        // Send alerts
        const emailSent = await this.sendEmailAlert(alertData);
        const whatsappSent = await this.sendWhatsAppAlert(sock, alertData);

        return {
            alerted: true,
            emailSent,
            whatsappSent,
            priority: analysis.priority
        };
    }
}

module.exports = new AlertService();

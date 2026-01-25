/**
 * Admin Dashboard JavaScript
 */

const API_BASE = window.location.origin;
let config = {};
let categories = [];
let brands = [];
let services = [];
let faqs = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async () => {
    await loadConfig();
    loadAlerts();
    checkQrStatus(); // Check if QR code needs to be shown
    setupNavigation();
    setupTagInputs();
});

// Check QR code status for remote connection
async function checkQrStatus() {
    try {
        const response = await fetch(`${API_BASE}/api/qr-status`);
        const qrStatus = await response.json();

        const botStatusEl = document.getElementById('botStatus');
        const showQrBtn = document.getElementById('showQrBtn');

        if (qrStatus.status === 'waiting_for_scan' && qrStatus.qrCode) {
            // Show QR button and update status
            botStatusEl.textContent = '⚠️ Waiting for WhatsApp';
            botStatusEl.classList.remove('online');
            botStatusEl.classList.add('offline');
            showQrBtn.style.display = 'inline-block';

            // Store QR code for modal
            document.getElementById('qrCodeImage').src = qrStatus.qrCode;
            document.getElementById('qrTimestamp').textContent =
                'Generated: ' + new Date(qrStatus.timestamp).toLocaleString('en-IN');
        } else {
            // WhatsApp is connected
            botStatusEl.textContent = '● Bot Online';
            botStatusEl.classList.add('online');
            botStatusEl.classList.remove('offline');
            showQrBtn.style.display = 'none';
        }
    } catch (error) {
        console.error('Failed to check QR status:', error);
    }
}

// QR Modal functions
function showQrModal() {
    document.getElementById('qrModal').style.display = 'flex';
    // Refresh QR status
    checkQrStatus();
}

function closeQrModal() {
    document.getElementById('qrModal').style.display = 'none';
}

// Check QR status every 5 seconds
setInterval(checkQrStatus, 5000);

// Navigation
function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.dataset.section;

            // Update active nav
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            // Update section
            document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
            document.getElementById(`section-${section}`).classList.add('active');

            // Update title
            const titles = {
                business: 'Business Information',
                products: 'Products & Services',
                bot: 'Bot Settings',
                alerts: 'Customer Alerts',
                faqs: 'Frequently Asked Questions'
            };
            document.getElementById('sectionTitle').textContent = titles[section] || section;
        });
    });
}

// Load configuration
async function loadConfig() {
    try {
        const response = await fetch(`${API_BASE}/api/config`);
        config = await response.json();
        populateForm();
        showToast('Configuration loaded', 'success');
    } catch (error) {
        console.error('Failed to load config:', error);
        showToast('Failed to load configuration', 'error');
    }
}

// Populate form with config data
function populateForm() {
    // Business Info
    setValue('businessName', config.business?.name);
    setValue('businessTagline', config.business?.tagline);
    setValue('businessDescription', config.business?.description);

    // Owner
    setValue('ownerName', config.business?.owner?.name);
    setValue('ownerPhone', config.business?.owner?.phone);
    setValue('ownerEmail', config.business?.owner?.email);

    // Location
    setValue('locationAddress', config.business?.location?.address);
    setValue('locationCity', config.business?.location?.city);
    setValue('locationState', config.business?.location?.state);
    setValue('locationPincode', config.business?.location?.pincode);
    setValue('locationMaps', config.business?.location?.googleMapsLink);

    // Contact
    setValue('contactPhone', config.business?.contact?.phone);
    setValue('contactAltPhone', config.business?.contact?.alternatePhone);
    setValue('contactEmail', config.business?.contact?.email);
    setValue('contactWebsite', config.business?.contact?.website);

    // Business Hours
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    days.forEach(day => {
        const hours = config.business?.businessHours?.[day];
        if (hours) {
            const isClosed = hours.open === 'closed';
            document.getElementById(`hours-${day}-open`).value = isClosed ? '09:00' : hours.open;
            document.getElementById(`hours-${day}-close`).value = isClosed ? '21:00' : hours.close;
            document.getElementById(`hours-${day}-closed`).checked = isClosed;
        }
    });

    // Products
    categories = config.products?.categories || [];
    brands = config.products?.brands || [];
    renderTags('categoryTags', categories);
    renderTags('brandTags', brands);

    setValue('priceCurrency', config.products?.priceRange?.currency);
    setValue('priceMin', config.products?.priceRange?.min);
    setValue('priceMax', config.products?.priceRange?.max);

    // Services
    services = config.services || [];
    renderServices();

    // Policies
    setValue('policyReturn', config.policies?.return);
    setValue('policyWarranty', config.policies?.warranty);
    setValue('policyDelivery', config.policies?.delivery);

    // Bot Personality
    setValue('botName', config.botPersonality?.name);
    setValue('botTone', config.botPersonality?.tone);
    setValue('botLanguage', config.botPersonality?.language);
    setValue('botGreeting', config.botPersonality?.greeting);
    setValue('botOffline', config.botPersonality?.offlineMessage);
    setValue('botFallback', config.botPersonality?.fallbackMessage);

    // Alert Settings
    setChecked('alertsEnabled', config.alertSettings?.enabled);
    setChecked('alertsEmail', config.alertSettings?.emailAlerts);
    setChecked('alertsWhatsApp', config.alertSettings?.ownerWhatsAppAlerts);

    setChecked('triggerComplaints', config.alertSettings?.alertTriggers?.complaints);
    setChecked('triggerUrgent', config.alertSettings?.alertTriggers?.urgentRequests);
    setChecked('triggerBooking', config.alertSettings?.alertTriggers?.bookingRequests);
    setChecked('triggerNewCustomer', config.alertSettings?.alertTriggers?.newCustomer);
    setChecked('triggerAfterHours', config.alertSettings?.alertTriggers?.afterHoursMessages);

    // Email Config
    setValue('smtpHost', config.integrations?.email?.host);
    setValue('smtpPort', config.integrations?.email?.port);
    setValue('smtpUser', config.integrations?.email?.user);
    setValue('smtpPassword', config.integrations?.email?.password);

    // FAQs
    faqs = config.faqs || [];
    renderFaqs();
}

// Helper functions
function setValue(id, value) {
    const el = document.getElementById(id);
    if (el && value !== undefined && value !== null) {
        el.value = value;
    }
}

function getValue(id) {
    const el = document.getElementById(id);
    return el ? el.value : '';
}

function setChecked(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.checked = value ?? false;
    }
}

function getChecked(id) {
    const el = document.getElementById(id);
    return el ? el.checked : false;
}

// Tags handling
function setupTagInputs() {
    document.getElementById('categoryInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const value = e.target.value.trim();
            if (value && !categories.includes(value)) {
                categories.push(value);
                renderTags('categoryTags', categories);
                e.target.value = '';
            }
        }
    });

    document.getElementById('brandInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const value = e.target.value.trim();
            if (value && !brands.includes(value)) {
                brands.push(value);
                renderTags('brandTags', brands);
                e.target.value = '';
            }
        }
    });
}

function renderTags(containerId, tags) {
    const container = document.getElementById(containerId);
    container.innerHTML = tags.map((tag, i) => `
        <span class="tag">
            ${tag}
            <span class="remove" onclick="removeTag('${containerId}', ${i})">×</span>
        </span>
    `).join('');
}

function removeTag(containerId, index) {
    if (containerId === 'categoryTags') {
        categories.splice(index, 1);
        renderTags('categoryTags', categories);
    } else if (containerId === 'brandTags') {
        brands.splice(index, 1);
        renderTags('brandTags', brands);
    }
}

// Services
function renderServices() {
    const container = document.getElementById('servicesList');
    container.innerHTML = services.map((service, i) => `
        <div class="item-card">
            <button class="remove-btn" onclick="removeService(${i})">×</button>
            <div class="form-group">
                <label>Service Name</label>
                <input type="text" value="${service.name || ''}" onchange="updateService(${i}, 'name', this.value)">
            </div>
            <div class="form-group">
                <label>Description</label>
                <input type="text" value="${service.description || ''}" onchange="updateService(${i}, 'description', this.value)">
            </div>
            <div class="form-group">
                <label>Price</label>
                <input type="text" value="${service.price || ''}" onchange="updateService(${i}, 'price', this.value)" placeholder="Starting from ₹XXX">
            </div>
        </div>
    `).join('');
}

function addService() {
    services.push({ name: '', description: '', price: '' });
    renderServices();
}

function removeService(index) {
    services.splice(index, 1);
    renderServices();
}

function updateService(index, field, value) {
    services[index][field] = value;
}

// FAQs
function renderFaqs() {
    const container = document.getElementById('faqsList');
    container.innerHTML = faqs.map((faq, i) => `
        <div class="item-card">
            <button class="remove-btn" onclick="removeFaq(${i})">×</button>
            <div class="form-group">
                <label>Question</label>
                <input type="text" value="${faq.question || ''}" onchange="updateFaq(${i}, 'question', this.value)">
            </div>
            <div class="form-group">
                <label>Answer</label>
                <textarea onchange="updateFaq(${i}, 'answer', this.value)">${faq.answer || ''}</textarea>
            </div>
        </div>
    `).join('');
}

function addFaq() {
    faqs.push({ question: '', answer: '' });
    renderFaqs();
}

function removeFaq(index) {
    faqs.splice(index, 1);
    renderFaqs();
}

function updateFaq(index, field, value) {
    faqs[index][field] = value;
}

// Save configuration
async function saveConfig() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const businessHours = {};
    days.forEach(day => {
        const isClosed = getChecked(`hours-${day}-closed`);
        businessHours[day] = {
            open: isClosed ? 'closed' : getValue(`hours-${day}-open`),
            close: isClosed ? 'closed' : getValue(`hours-${day}-close`)
        };
    });

    const updatedConfig = {
        business: {
            name: getValue('businessName'),
            tagline: getValue('businessTagline'),
            description: getValue('businessDescription'),
            owner: {
                name: getValue('ownerName'),
                phone: getValue('ownerPhone'),
                email: getValue('ownerEmail')
            },
            location: {
                address: getValue('locationAddress'),
                city: getValue('locationCity'),
                state: getValue('locationState'),
                pincode: getValue('locationPincode'),
                googleMapsLink: getValue('locationMaps')
            },
            contact: {
                phone: getValue('contactPhone'),
                alternatePhone: getValue('contactAltPhone'),
                email: getValue('contactEmail'),
                website: getValue('contactWebsite')
            },
            businessHours,
            timezone: 'Asia/Kolkata'
        },
        products: {
            categories,
            brands,
            priceRange: {
                min: parseInt(getValue('priceMin')) || 0,
                max: parseInt(getValue('priceMax')) || 0,
                currency: getValue('priceCurrency') || 'INR'
            },
            featuredProducts: config.products?.featuredProducts || [],
            catalogLink: config.products?.catalogLink || ''
        },
        services,
        faqs,
        policies: {
            return: getValue('policyReturn'),
            warranty: getValue('policyWarranty'),
            delivery: getValue('policyDelivery')
        },
        botPersonality: {
            name: getValue('botName'),
            tone: getValue('botTone'),
            language: getValue('botLanguage'),
            greeting: getValue('botGreeting'),
            offlineMessage: getValue('botOffline'),
            fallbackMessage: getValue('botFallback')
        },
        alertSettings: {
            enabled: getChecked('alertsEnabled'),
            emailAlerts: getChecked('alertsEmail'),
            ownerWhatsAppAlerts: getChecked('alertsWhatsApp'),
            alertTriggers: {
                complaints: getChecked('triggerComplaints'),
                urgentRequests: getChecked('triggerUrgent'),
                priceInquiry: false,
                bookingRequests: getChecked('triggerBooking'),
                newCustomer: getChecked('triggerNewCustomer'),
                afterHoursMessages: getChecked('triggerAfterHours')
            },
            urgentKeywords: config.alertSettings?.urgentKeywords || [
                'urgent', 'emergency', 'complaint', 'problem', 'issue',
                'refund', 'disappointed', 'manager', 'owner', 'speak to someone'
            ]
        },
        autoResponses: config.autoResponses || {
            welcomeNewCustomer: true,
            sendCatalogOnRequest: true,
            collectCustomerInfo: true
        },
        integrations: {
            email: {
                service: 'smtp',
                host: getValue('smtpHost') || 'smtp.gmail.com',
                port: parseInt(getValue('smtpPort')) || 587,
                user: getValue('smtpUser'),
                password: getValue('smtpPassword')
            }
        }
    };

    try {
        const response = await fetch(`${API_BASE}/api/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedConfig)
        });

        const result = await response.json();
        if (result.success) {
            showToast('✅ Configuration saved successfully!', 'success');
            config = updatedConfig;
        } else {
            showToast('❌ Failed to save: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('Save error:', error);
        showToast('❌ Failed to save configuration', 'error');
    }
}

// Alerts
async function loadAlerts() {
    try {
        const response = await fetch(`${API_BASE}/api/alerts`);
        const alerts = await response.json();
        renderAlerts(alerts);

        // Update badge
        const unread = alerts.filter(a => !a.acknowledged).length;
        const badge = document.getElementById('alertBadge');
        badge.textContent = unread;
        badge.classList.toggle('show', unread > 0);
    } catch (error) {
        console.error('Failed to load alerts:', error);
    }
}

function renderAlerts(alerts) {
    const container = document.getElementById('alertsList');

    if (alerts.length === 0) {
        container.innerHTML = '<p class="empty-state">No alerts yet. Important customer messages will appear here.</p>';
        return;
    }

    container.innerHTML = alerts.map((alert, i) => {
        const priorityIcon = alert.priority === 'HIGH' ? '🔴' : (alert.priority === 'MEDIUM' ? '🟡' : '🟢');
        const time = new Date(alert.timestamp).toLocaleString('en-IN');

        return `
            <div class="alert-item ${alert.priority.toLowerCase()} ${alert.acknowledged ? 'acknowledged' : ''}">
                <span class="alert-priority">${priorityIcon}</span>
                <div class="alert-content">
                    <div class="alert-header">
                        <span class="alert-phone">${alert.customerPhone}</span>
                        <span class="alert-time">${time}</span>
                    </div>
                    <div class="alert-message">"${alert.message}"</div>
                    <div class="alert-tags">
                        ${alert.triggers?.isComplaint ? '<span class="alert-tag">Complaint</span>' : ''}
                        ${alert.triggers?.isUrgent ? '<span class="alert-tag">Urgent</span>' : ''}
                        ${alert.triggers?.isBookingRequest ? '<span class="alert-tag">Booking</span>' : ''}
                        ${alert.triggers?.isAfterHours ? '<span class="alert-tag">After Hours</span>' : ''}
                    </div>
                </div>
                <div class="alert-actions">
                    ${!alert.acknowledged ? `<button class="btn btn-small btn-secondary" onclick="acknowledgeAlert(${i})">✓ Mark Read</button>` : ''}
                    <a href="https://wa.me/${alert.customerPhone.replace('+', '')}" target="_blank" class="btn btn-small btn-primary">Reply</a>
                </div>
            </div>
        `;
    }).join('');
}

async function acknowledgeAlert(index) {
    try {
        await fetch(`${API_BASE}/api/alerts/acknowledge`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ index })
        });
        loadAlerts();
    } catch (error) {
        console.error('Failed to acknowledge alert:', error);
    }
}

async function clearAlerts() {
    if (!confirm('Are you sure you want to clear all alerts?')) return;

    try {
        await fetch(`${API_BASE}/api/alerts`, { method: 'DELETE' });
        loadAlerts();
        showToast('Alerts cleared', 'success');
    } catch (error) {
        console.error('Failed to clear alerts:', error);
    }
}

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Auto-refresh alerts every 30 seconds
setInterval(loadAlerts, 30000);

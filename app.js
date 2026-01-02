/**
 * App Manager - JavaScript
 * Manages app collection with localStorage persistence
 * and live site previews
 */

// =====================================================
// STATE & STORAGE
// =====================================================

const STORAGE_KEY = 'appManager_apps';

// App state
let apps = [];
let currentView = 'grid'; // 'grid' or 'list'

// DOM Elements
const addAppForm = document.getElementById('addAppForm');
const appUrlInput = document.getElementById('appUrl');
const appNameInput = document.getElementById('appName');
const appsGrid = document.getElementById('appsGrid');
const emptyState = document.getElementById('emptyState');
const appCountEl = document.getElementById('appCount');
const gridViewBtn = document.getElementById('gridViewBtn');
const listViewBtn = document.getElementById('listViewBtn');
const toastContainer = document.getElementById('toastContainer');
const appCardTemplate = document.getElementById('appCardTemplate');

// =====================================================
// INITIALIZATION
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
    loadApps();
    renderApps();
    setupEventListeners();
});

function setupEventListeners() {
    // Form submission
    addAppForm.addEventListener('submit', handleAddApp);

    // View toggle
    gridViewBtn.addEventListener('click', () => setView('grid'));
    listViewBtn.addEventListener('click', () => setView('list'));
}

// =====================================================
// STORAGE FUNCTIONS
// =====================================================

function loadApps() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        apps = stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('Error loading apps:', error);
        apps = [];
    }
}

function saveApps() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
    } catch (error) {
        console.error('Error saving apps:', error);
        showToast('Failed to save apps', 'error');
    }
}

// =====================================================
// APP MANAGEMENT
// =====================================================

function handleAddApp(e) {
    e.preventDefault();

    const url = appUrlInput.value.trim();
    const name = appNameInput.value.trim();

    if (!isValidUrl(url)) {
        showToast('Please enter a valid URL', 'error');
        return;
    }

    // Check for duplicates
    if (apps.some(app => app.url === url)) {
        showToast('This app is already in your collection', 'error');
        return;
    }

    const app = {
        id: generateId(),
        url: normalizeUrl(url),
        name: name || extractDomainName(url),
        addedAt: new Date().toISOString(),
        favicon: getFaviconUrl(url)
    };

    apps.unshift(app);
    saveApps();
    renderApps();
    
    // Reset form
    addAppForm.reset();
    appUrlInput.focus();

    showToast(`${app.name} added to your collection!`, 'success');
}

function deleteApp(id) {
    const app = apps.find(a => a.id === id);
    if (!app) return;

    apps = apps.filter(a => a.id !== id);
    saveApps();
    renderApps();

    showToast(`${app.name} removed from your collection`, 'info');
}

function copyAppUrl(url) {
    navigator.clipboard.writeText(url)
        .then(() => showToast('URL copied to clipboard!', 'success'))
        .catch(() => showToast('Failed to copy URL', 'error'));
}

// =====================================================
// RENDERING
// =====================================================

function renderApps() {
    // Update count
    appCountEl.textContent = apps.length;

    // Toggle empty state
    if (apps.length === 0) {
        emptyState.classList.remove('hidden');
        appsGrid.innerHTML = '';
        return;
    }

    emptyState.classList.add('hidden');

    // Clear and render apps
    appsGrid.innerHTML = '';
    
    apps.forEach((app, index) => {
        const card = createAppCard(app, index);
        appsGrid.appendChild(card);
    });
}

function createAppCard(app, index) {
    const template = appCardTemplate.content.cloneNode(true);
    const card = template.querySelector('.app-card');

    // Set animation delay
    card.style.animationDelay = `${index * 0.1}s`;

    // Preview
    const iframe = card.querySelector('.preview-iframe');
    const loading = card.querySelector('.preview-loading');
    
    // Set up iframe preview
    iframe.addEventListener('load', () => {
        loading.classList.add('hidden');
    });
    
    iframe.addEventListener('error', () => {
        loading.classList.add('hidden');
    });

    // Use a timeout to hide loading even if iframe doesn't load
    setTimeout(() => {
        loading.classList.add('hidden');
    }, 5000);

    // Set iframe src
    iframe.src = app.url;

    // Preview link
    const previewLink = card.querySelector('.preview-link');
    previewLink.href = app.url;

    // Favicon
    const favicon = card.querySelector('.app-favicon');
    const faviconImg = document.createElement('img');
    faviconImg.src = app.favicon;
    faviconImg.alt = '';
    faviconImg.onerror = () => {
        // Fallback to first letter
        faviconImg.remove();
        favicon.textContent = app.name.charAt(0).toUpperCase();
        favicon.style.color = 'var(--accent-primary)';
        favicon.style.fontWeight = '600';
        favicon.style.fontSize = '1.25rem';
    };
    favicon.appendChild(faviconImg);

    // App info
    card.querySelector('.app-title').textContent = app.name;
    card.querySelector('.app-url').textContent = new URL(app.url).hostname;

    // Added date
    card.querySelector('.app-added-date').textContent = `Added ${formatDate(app.addedAt)}`;

    // Action buttons
    card.querySelector('.copy-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        copyAppUrl(app.url);
    });

    card.querySelector('.delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteApp(app.id);
    });

    return card;
}

function setView(view) {
    currentView = view;
    
    if (view === 'grid') {
        appsGrid.classList.remove('list-view');
        gridViewBtn.classList.add('active');
        listViewBtn.classList.remove('active');
    } else {
        appsGrid.classList.add('list-view');
        listViewBtn.classList.add('active');
        gridViewBtn.classList.remove('active');
    }
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function generateId() {
    return `app_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function isValidUrl(string) {
    try {
        const url = new URL(string.startsWith('http') ? string : `https://${string}`);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}

function normalizeUrl(url) {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        return `https://${url}`;
    }
    return url;
}

function extractDomainName(url) {
    try {
        const normalized = normalizeUrl(url);
        const hostname = new URL(normalized).hostname;
        // Remove www. and extract main domain name
        const parts = hostname.replace('www.', '').split('.');
        // Capitalize first letter of each part
        return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    } catch {
        return 'My App';
    }
}

function getFaviconUrl(url) {
    try {
        const normalized = normalizeUrl(url);
        const hostname = new URL(normalized).hostname;
        // Use Google's favicon service
        return `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
    } catch {
        return '';
    }
}

function formatDate(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diff = now - date;

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

// =====================================================
// TOAST NOTIFICATIONS
// =====================================================

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M22 4L12 14.01l-3-3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        error: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
            <path d="M15 9l-6 6M9 9l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        info: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
            <path d="M12 16v-4M12 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>`
    };

    toast.innerHTML = `
        <div class="toast-icon">${icons[type]}</div>
        <span class="toast-message">${message}</span>
    `;

    toastContainer.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// =====================================================
// KEYBOARD SHORTCUTS
// =====================================================

document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Shift + A to focus add input
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        appUrlInput.focus();
    }
});

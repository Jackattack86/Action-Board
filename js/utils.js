// ========================================
// Utility Functions
// ========================================

/**
 * Generate a unique ID
 * @returns {string} A unique identifier
 */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Get current timestamp
 * @returns {number} Current timestamp in milliseconds
 */
function getCurrentTimestamp() {
    return Date.now();
}

/**
 * Format date for display
 * @param {number} timestamp - Timestamp in milliseconds
 * @returns {string} Formatted date string
 */
function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Sanitize HTML to prevent XSS attacks
 * @param {string} html - HTML string to sanitize
 * @returns {string} Sanitized HTML
 */
function sanitizeHTML(html) {
    const temp = document.createElement('div');
    temp.textContent = html;
    return temp.innerHTML;
}

/**
 * Debounce function to limit function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Check if an element is a descendant of another element
 * @param {HTMLElement} child - Child element
 * @param {HTMLElement} parent - Parent element
 * @returns {boolean} True if child is descendant of parent
 */
function isDescendant(child, parent) {
    let node = child;
    while (node !== null) {
        if (node === parent) {
            return true;
        }
        node = node.parentNode;
    }
    return false;
}

/**
 * Get element position relative to a container
 * @param {HTMLElement} element - Element to get position for
 * @param {HTMLElement} container - Container element
 * @returns {Object} Position object with x and y coordinates
 */
function getRelativePosition(element, container) {
    const elementRect = element.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    
    return {
        x: elementRect.left - containerRect.left,
        y: elementRect.top - containerRect.top
    };
}

/**
 * Clamp a value between min and max
 * @param {number} value - Value to clamp
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Clamped value
 */
function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

/**
 * Escape special characters for use in regex
 * @param {string} string - String to escape
 * @returns {string} Escaped string
 */
function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Deep clone an object
 * @param {Object} obj - Object to clone
 * @returns {Object} Cloned object
 */
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if two objects are equal (deep comparison)
 * @param {Object} obj1 - First object
 * @param {Object} obj2 - Second object
 * @returns {boolean} True if objects are equal
 */
function deepEqual(obj1, obj2) {
    return JSON.stringify(obj1) === JSON.stringify(obj2);
}

/**
 * Download a file
 * @param {string} content - File content
 * @param {string} filename - File name
 * @param {string} mimeType - MIME type
 */
function downloadFile(content, filename, mimeType = 'application/json') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Read a file as text
 * @param {File} file - File to read
 * @returns {Promise<string>} File content as text
 */
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsText(file);
    });
}

/**
 * Show a toast notification
 * @param {string} message - Message to display
 * @param {string} type - Notification type (success, error, info)
 */
function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    // Add styles if not already present
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .toast {
                position: fixed;
                bottom: 20px;
                right: 20px;
                padding: 12px 24px;
                background-color: #333;
                color: white;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                z-index: 10000;
                animation: toastIn 0.3s ease;
                font-size: 0.875rem;
            }
            .toast-success {
                background-color: #16a34a;
            }
            .toast-error {
                background-color: #dc2626;
            }
            .toast-info {
                background-color: #2563eb;
            }
            @keyframes toastIn {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            @keyframes toastOut {
                from {
                    opacity: 1;
                    transform: translateY(0);
                }
                to {
                    opacity: 0;
                    transform: translateY(20px);
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Add to DOM
    document.body.appendChild(toast);
    
    // Remove after delay
    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

/**
 * Validate profile data
 * @param {Object} profile - Profile object to validate
 * @returns {boolean} True if valid
 */
function validateProfile(profile) {
    return (
        profile &&
        typeof profile.id === 'string' &&
        typeof profile.name === 'string' &&
        profile.name.trim().length > 0 &&
        typeof profile.createdAt === 'number' &&
        typeof profile.lastModified === 'number'
    );
}

/**
 * Validate task data
 * @param {Object} task - Task object to validate
 * @returns {boolean} True if valid
 */
function validateTask(task) {
    return (
        task &&
        typeof task.id === 'string' &&
        typeof task.profileId === 'string' &&
        typeof task.title === 'string' &&
        typeof task.content === 'string' &&
        (typeof task.status === 'string' || typeof task.status === 'undefined') &&
        typeof task.x === 'number' &&
        typeof task.y === 'number' &&
        typeof task.width === 'number' &&
        typeof task.height === 'number' &&
        typeof task.color === 'string' &&
        typeof task.createdAt === 'number' &&
        typeof task.lastModified === 'number'
    );
}

/**
 * Get default task box dimensions
 * @returns {Object} Default width and height
 */
function getDefaultTaskDimensions() {
    return {
        width: 250,
        height: 180
    };
}

/**
 * Get default task box position
 * @param {HTMLElement} container - Container element
 * @returns {Object} Default x and y coordinates
 */
function getDefaultTaskPosition(container) {
    const containerRect = container.getBoundingClientRect();
    return {
        x: 20,
        y: 20
    };
}

/**
 * Get available colors for task boxes
 * @returns {Array} Array of color values
 */
function getAvailableColors() {
    return [
        '#ffffff',
        '#fff9c4',
        '#c8e6c9',
        '#bbdefb',
        '#f8bbd0',
        '#e1bee7',
        '#ffccbc'
    ];
}

/**
 * Get a random color from available colors
 * @returns {string} Random color
 */
function getRandomColor() {
    const colors = getAvailableColors();
    return colors[Math.floor(Math.random() * colors.length)];
}

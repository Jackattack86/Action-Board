// ========================================
// Main Application
// ========================================

/**
 * Application Manager class
 */
class Application {
    constructor() {
        this.init();
    }

    /**
     * Initialize application
     */
    init() {
        this.bindEvents();
        this.showWelcomeIfNeeded();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Help button
        document.getElementById('helpBtn').addEventListener('click', () => {
            this.openHelpModal();
        });

        // Close help modal
        document.getElementById('closeHelpModal').addEventListener('click', () => {
            this.closeHelpModal();
        });

        // Help modal overlay click
        document.querySelector('#helpModal .modal-overlay').addEventListener('click', () => {
            this.closeHelpModal();
        });

        // Close confirm modal
        document.getElementById('closeConfirmModal').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        // Confirm modal overlay click
        document.querySelector('#confirmModal .modal-overlay').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        // Confirm cancel button
        document.getElementById('confirmCancel').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape to close modals
            if (e.key === 'Escape') {
                this.closeAllModals();
            }

            // Ctrl/Cmd + N to create new task
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                if (profileManager.hasCurrentProfile()) {
                    taskManager.createTask();
                }
            }
        });
    }

    /**
     * Show welcome message if no profiles exist
     */
    showWelcomeIfNeeded() {
        const profiles = storage.getProfiles();
        if (profiles.length === 0) {
            setTimeout(() => {
                profileManager.openProfileModal();
                showToast('Welcome! Create a profile to get started.', 'info');
            }, 500);
        }
    }

    /**
     * Open help modal
     */
    openHelpModal() {
        document.getElementById('helpModal').classList.remove('hidden');
    }

    /**
     * Close help modal
     */
    closeHelpModal() {
        document.getElementById('helpModal').classList.add('hidden');
    }

    /**
     * Close confirm modal
     */
    closeConfirmModal() {
        document.getElementById('confirmModal').classList.add('hidden');
        this.confirmCallback = null;
    }

    /**
     * Close all modals
     */
    closeAllModals() {
        profileManager.closeProfileModal();
        this.closeHelpModal();
        this.closeConfirmModal();
    }
}

// Global confirm callback
let confirmCallback = null;

/**
 * Show confirmation dialog
 * @param {string} title - Dialog title
 * @param {string} message - Dialog message
 * @param {Function} callback - Callback function on confirm
 */
function showConfirm(title, message, callback) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    document.getElementById('confirmModal').classList.remove('hidden');
    
    // Remove old event listener
    const okBtn = document.getElementById('confirmOk');
    const newOkBtn = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOkBtn, okBtn);
    
    // Add new event listener
    newOkBtn.addEventListener('click', () => {
        if (callback) {
            callback();
        }
        document.getElementById('confirmModal').classList.add('hidden');
    });
}

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new Application();
});

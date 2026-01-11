// ========================================
// Rich Text Editor
// ========================================

/**
 * Editor Manager class for handling rich text formatting
 */
class EditorManager {
    constructor() {
        this.toolbar = document.getElementById('formatToolbar');
        this.isToolbarVisible = false;
        this.init();
    }

    /**
     * Initialize editor manager
     */
    init() {
        this.bindEvents();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Format buttons
        document.querySelectorAll('.format-btn').forEach(btn => {
            // Use mousedown to execute command before focus is lost
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                const command = btn.dataset.command;
                this.executeCommand(command);
            });
            
            // Also handle click as fallback for accessibility
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const command = btn.dataset.command;
                this.executeCommand(command);
            });
        });

        // Heading select - use mousedown to prevent focus loss
        const headingSelect = document.getElementById('headingSelect');
        headingSelect.addEventListener('mousedown', (e) => {
            e.preventDefault();
            // Store current selection
            const selection = window.getSelection();
            const range = selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
            
            // Allow the dropdown to open
            setTimeout(() => {
                headingSelect.focus();
            }, 0);
        });
        
        headingSelect.addEventListener('change', (e) => {
            this.executeHeading(e.target.value);
            // Refocus the active contentEditable element
            const activeElement = document.querySelector('.task-box-content:focus');
            if (activeElement) {
                activeElement.focus();
            }
        });

        // Text color input - use mousedown to prevent focus loss
        const textColorInput = document.getElementById('textColor');
        textColorInput.addEventListener('mousedown', (e) => {
            e.preventDefault();
            // Store current selection before opening color picker
        });
        
        textColorInput.addEventListener('input', (e) => {
            this.executeColor(e.target.value);
        });
        
        textColorInput.addEventListener('change', (e) => {
            // Refocus the active contentEditable element after color selection
            const activeElement = document.querySelector('.task-box-content:focus');
            if (activeElement) {
                activeElement.focus();
            }
        });

        // Update button states on selection change
        document.addEventListener('selectionchange', () => {
            this.updateButtonStates();
        });
    }

    /**
     * Show the formatting toolbar
     */
    showToolbar() {
        this.toolbar.classList.remove('hidden');
        this.isToolbarVisible = true;
        this.updateButtonStates();
    }

    /**
     * Hide the formatting toolbar
     */
    hideToolbar() {
        this.toolbar.classList.add('hidden');
        this.isToolbarVisible = false;
    }

    /**
     * Save current selection range
     * @returns {Range|null} Saved range or null
     */
    saveSelection() {
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            return selection.getRangeAt(0).cloneRange();
        }
        return null;
    }

    /**
     * Restore saved selection range
     * @param {Range} range - Range to restore
     */
    restoreSelection(range) {
        if (!range) return;
        
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    }

    /**
     * Execute a formatting command
     * @param {string} command - Command to execute
     */
    executeCommand(command) {
        // Save the current selection before focus is lost
        const savedRange = this.saveSelection();
        
        // Get the currently focused contentEditable element
        const activeElement = document.activeElement;
        
        // Execute the formatting command
        document.execCommand(command, false, null);
        
        // Restore the selection
        this.restoreSelection(savedRange);
        
        // Refocus the contentEditable element
        if (activeElement && activeElement.isContentEditable) {
            activeElement.focus();
        }
        
        this.updateButtonStates();
    }

    /**
     * Execute heading command
     * @param {string} tag - Heading tag (h1, h2, h3, p)
     */
    executeHeading(tag) {
        document.execCommand('formatBlock', false, tag);
        this.updateButtonStates();
    }

    /**
     * Execute color command
     * @param {string} color - Color value
     */
    executeColor(color) {
        document.execCommand('foreColor', false, color);
    }

    /**
     * Update button states based on current selection
     */
    updateButtonStates() {
        // Update format button states
        document.querySelectorAll('.format-btn').forEach(btn => {
            const command = btn.dataset.command;
            const isActive = document.queryCommandState(command);
            btn.classList.toggle('active', isActive);
        });

        // Update heading select
        const blockElements = ['H1', 'H2', 'H3', 'P'];
        const selection = window.getSelection();
        let currentBlock = 'p';

        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            let container = range.commonAncestorContainer;

            // If selection is a text node, get its parent
            if (container.nodeType === Node.TEXT_NODE) {
                container = container.parentElement;
            }

            // Find the closest block element
            while (container && !blockElements.includes(container.tagName)) {
                container = container.parentElement;
            }

            if (container && blockElements.includes(container.tagName)) {
                currentBlock = container.tagName.toLowerCase();
            }
        }

        document.getElementById('headingSelect').value = currentBlock;
    }

    /**
     * Get current selection HTML
     * @returns {string} HTML of current selection
     */
    getSelectionHTML() {
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const div = document.createElement('div');
            div.appendChild(range.cloneContents());
            return div.innerHTML;
        }
        return '';
    }

    /**
     * Insert HTML at cursor position
     * @param {string} html - HTML to insert
     */
    insertHTML(html) {
        document.execCommand('insertHTML', false, html);
    }

    /**
     * Insert text at cursor position
     * @param {string} text - Text to insert
     */
    insertText(text) {
        document.execCommand('insertText', false, text);
    }
}

// Create global editor manager instance immediately
// The initialization will be handled by the DOMContentLoaded event
window.editor = new EditorManager();

// Initialize editor after DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Any additional initialization that requires DOM to be ready
    if (window.editor) {
        window.editor.init();
    }
});

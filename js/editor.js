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
        this.savedSelection = null;
        this.savedActiveElement = null;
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

        // Heading select - save selection before dropdown opens
        const headingSelect = document.getElementById('headingSelect');
        if (headingSelect) {
            headingSelect.addEventListener('mousedown', (e) => {
                // Save current selection before opening dropdown
                this.savedSelection = this.saveSelection();
                // Save the currently focused contentEditable element
                this.savedActiveElement = document.activeElement;
            });
        }
        
        headingSelect.addEventListener('change', (e) => {
            // Restore selection before applying heading
            if (this.savedSelection) {
                this.restoreSelection(this.savedSelection);
            }
            
            this.executeHeading(e.target.value);
            
            // Refocus previously active contentEditable element
            if (this.savedActiveElement) {
                this.savedActiveElement.focus();
                // Restore selection again after refocusing
                if (this.savedSelection) {
                    this.restoreSelection(this.savedSelection);
                }
            }
            
            // Clear saved values
            this.savedSelection = null;
            this.savedActiveElement = null;
        });

        // Font select - save selection before dropdown opens
        const fontSelect = document.getElementById('fontSelect');
        if (fontSelect) {
            // Save selection on mousedown (before dropdown opens)
            // Don't prevent default - allow the dropdown to open normally
            fontSelect.addEventListener('mousedown', (e) => {
                // Save current selection before opening dropdown
                this.savedSelection = this.saveSelection();
                // Save the currently focused contentEditable element
                this.savedActiveElement = document.activeElement;
            });

            fontSelect.addEventListener('change', (e) => {
                const selectedFont = e.target.value;
                
                // Restore selection before applying font
                if (this.savedSelection) {
                    this.restoreSelection(this.savedSelection);
                }
                
                // Apply the font
                this.executeFont(selectedFont);
                
                // Refocus the previously active contentEditable element
                if (this.savedActiveElement) {
                    this.savedActiveElement.focus();
                    // Restore selection again after refocusing
                    if (this.savedSelection) {
                        this.restoreSelection(this.savedSelection);
                    }
                }
                
                // Clear saved values
                this.savedSelection = null;
                this.savedActiveElement = null;
            });
        }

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
        
        // Special handling for list commands
        if (command === 'insertUnorderedList' || command === 'insertOrderedList') {
            this.executeListCommand(command, savedRange, activeElement);
        } else {
            // Standard command execution for other formatting
            document.execCommand(command, false, null);
        }
        
        // Restore the selection
        this.restoreSelection(savedRange);
        
        // Refocus the contentEditable element
        if (activeElement && activeElement.isContentEditable) {
            activeElement.focus();
        }
        
        this.updateButtonStates();
    }

    /**
     * Execute list command with fallback
     * @param {string} command - List command (insertUnorderedList or insertOrderedList)
     * @param {Range} savedRange - Saved selection range
     * @param {HTMLElement} activeElement - Currently focused element
     */
    executeListCommand(command, savedRange, activeElement) {
        // Try standard execCommand first
        const result = document.execCommand(command, false, null);
        
        if (!result) {
            // Fallback: manually insert list HTML
            const listTag = command === 'insertUnorderedList' ? 'ul' : 'ol';
            const listHTML = `<${listTag}><li></li></${listTag}>`;
            document.execCommand('insertHTML', false, listHTML);
        }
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
     * Execute font command
     * @param {string} fontFamily - Font family value
     */
    executeFont(fontFamily) {
        // Try standard execCommand first
        const result = document.execCommand('fontName', false, fontFamily);
        
        if (!result) {
            // Fallback: Apply font using insertHTML
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                const selectedText = range.toString();
                
                if (selectedText) {
                    // Apply font to selected text
                    const span = document.createElement('span');
                    span.style.fontFamily = fontFamily;
                    span.textContent = selectedText;
                    
                    document.execCommand('insertHTML', false, span.outerHTML);
                } else {
                    // For empty selection, insert a span with the font
                    const span = document.createElement('span');
                    span.style.fontFamily = fontFamily;
                    span.innerHTML = '&nbsp;';
                    
                    document.execCommand('insertHTML', false, span.outerHTML);
                }
            }
        }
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
        
        // Update font select to show current font
        const fontSelect = document.getElementById('fontSelect');
        if (fontSelect && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            let container = range.commonAncestorContainer;
            
            // If selection is a text node, get its parent
            if (container.nodeType === Node.TEXT_NODE) {
                container = container.parentElement;
            }
            
            // Get the computed font family
            const computedStyle = window.getComputedStyle(container);
            const currentFont = computedStyle.fontFamily;
            
            // Try to match with one of the font options
            const fontOptions = Array.from(fontSelect.options);
            const matchingOption = fontOptions.find(option => {
                const optionFont = option.value.toLowerCase().replace(/['"]/g, '');
                const currentFontLower = currentFont.toLowerCase().replace(/['"]/g, '');
                // Check if the current font contains the option font or vice versa
                return currentFontLower.includes(optionFont) ||
                       optionFont.includes(currentFontLower.split(',')[0].trim());
            });
            
            if (matchingOption) {
                fontSelect.value = matchingOption.value;
            }
        }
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

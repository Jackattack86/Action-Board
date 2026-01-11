# Font Dropdown Fix Plan

## Problem Analysis

### Current Issue
The font drop-down menu does not work. The user should be able to select a font from the drop-down menu which will allow them to type in the selected font.

### Current Implementation

The font dropdown exists in [`index.html`](../index.html:101-110):
```html
<select id="fontSelect" class="font-select" aria-label="Font">
    <option value="sans-serif">Sans Serif</option>
    <option value="serif">Serif</option>
    <option value="monospace">Monospace</option>
    <option value="Arial, sans-serif">Arial</option>
    <option value="'Times New Roman', serif">Times New Roman</option>
    <option value="'Courier New', monospace">Courier New</option>
    <option value="Georgia, serif">Georgia</option>
    <option value="Verdana, sans-serif">Verdana</option>
</select>
```

The CSS styling exists in [`css/styles.css`](../css/styles.css:254-268):
```css
.font-select {
    padding: 0.25rem 0.5rem;
    border: none;
    border-radius: 4px;
    background-color: rgba(255, 255, 255, 0.2);
    color: white;
    cursor: pointer;
    font-size: 0.875rem;
    min-width: 120px;
}

.font-select option {
    background-color: var(--surface);
    color: var(--text-primary);
}
```

The JavaScript implementation exists in [`js/editor.js`](../js/editor.js:66-87):
```javascript
// Font select - use mousedown to prevent focus loss
const fontSelect = document.getElementById('fontSelect');
if (fontSelect) {
    fontSelect.addEventListener('mousedown', (e) => {
        e.preventDefault();
        // Store current selection before opening dropdown
        this.savedSelection = this.saveSelection();
    });

    fontSelect.addEventListener('change', (e) => {
        this.executeFont(e.target.value);
        // Refocus the active contentEditable element after font selection
        const activeElement = document.querySelector('.task-box-content:focus');
        if (activeElement) {
            activeElement.focus();
            // Restore selection if saved
            if (this.savedSelection) {
                this.restoreSelection(this.savedSelection);
            }
        }
    });
}
```

The `executeFont()` method exists in [`js/editor.js`](../js/editor.js:224-226):
```javascript
executeFont(fontFamily) {
    document.execCommand('fontName', false, fontFamily);
}
```

### Root Cause Analysis

After analyzing the code, the font dropdown implementation appears to be correct. However, there are several potential issues that could prevent it from working:

1. **Selection Loss Issue**: When the user clicks on the font dropdown, the selection in the contentEditable element is lost. Even though `e.preventDefault()` is called on `mousedown`, the browser may still lose the selection context.

2. **Focus Management Problem**: The code attempts to restore selection after font change, but the selection restoration may not work correctly if the contentEditable element has lost focus completely.

3. **`document.execCommand('fontName')` Limitations**: The `fontName` command has known limitations and may not work consistently across all browsers or in all contexts.

4. **Saved Selection Scope**: The `savedSelection` is stored as an instance property, but it may not be properly maintained across the interaction flow.

## Solution Approach

### 1. Improve Selection Preservation

The key issue is that the selection is lost when the user interacts with the dropdown. We need to:

1. Save the selection **before** the dropdown opens (on `mousedown`)
2. Restore the selection **after** the font is applied (on `change`)
3. Ensure the contentEditable element retains focus throughout the process

### 2. Enhance Focus Management

We need to ensure that:
- The contentEditable element maintains focus when the user interacts with the dropdown
- The selection is properly restored after the font change
- The cursor position is preserved

### 3. Add Fallback for Font Application

If `document.execCommand('fontName')` doesn't work, we should:
- Try to apply the font using inline styles
- Use `document.execCommand('insertHTML')` as a fallback

### 4. Improve User Feedback

We should:
- Update the font dropdown to show the currently selected font
- Provide visual feedback when a font is applied

## Implementation Plan

### Step 1: Modify [`js/editor.js`](../js/editor.js:66-87) - Improve Font Selection Handler

Update the font select event handlers to better preserve selection and focus:

```javascript
// Font select - use mousedown to prevent focus loss
const fontSelect = document.getElementById('fontSelect');
if (fontSelect) {
    fontSelect.addEventListener('mousedown', (e) => {
        e.preventDefault();
        // Store current selection before opening dropdown
        this.savedSelection = this.saveSelection();
        this.savedActiveElement = document.activeElement;
    });

    fontSelect.addEventListener('focus', (e) => {
        // Save selection when dropdown receives focus
        this.savedSelection = this.saveSelection();
        this.savedActiveElement = document.querySelector('.task-box-content:focus');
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
        
        // Clear saved selection
        this.savedSelection = null;
        this.savedActiveElement = null;
    });
}
```

### Step 2: Modify [`js/editor.js`](../js/editor.js:224-226) - Enhance `executeFont()` Method

Improve the font application method with fallback:

```javascript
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
```

### Step 3: Add Font State Tracking to [`js/editor.js`](../js/editor.js:231-264)

Update the `updateButtonStates()` method to track the current font:

```javascript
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
            const optionFont = option.value.toLowerCase();
            // Check if the current font contains the option font or vice versa
            return currentFont.toLowerCase().includes(optionFont.replace(/['"]/g, '')) ||
                   optionFont.includes(currentFont.toLowerCase());
        });
        
        if (matchingOption) {
            fontSelect.value = matchingOption.value;
        }
    }
}
```

### Step 4: Add Instance Properties to [`js/editor.js`](../js/editor.js:8-13)

Add properties to store the saved selection and active element:

```javascript
class EditorManager {
    constructor() {
        this.toolbar = document.getElementById('formatToolbar');
        this.isToolbarVisible = false;
        this.savedSelection = null;
        this.savedActiveElement = null;
        this.init();
    }
```

## Testing Checklist

- [ ] Font dropdown appears in the toolbar
- [ ] Clicking on font dropdown opens the dropdown menu
- [ ] Selecting a font changes the font of selected text
- [ ] Selecting a font changes the font for new text at cursor position
- [ ] Font dropdown shows the currently selected font
- [ ] Selection is preserved after selecting a font
- [ ] Focus returns to content after selecting a font
- [ ] Typing after font selection uses the selected font
- [ ] Font works with multiple selections
- [ ] Font works with empty content (typing new text)

## Technical Notes

### `document.execCommand('fontName')` Behavior

- **fontName**: Changes the font family of the selected text or at the cursor position
- **Browser Support**: Supported in all modern browsers, but behavior may vary
- **Limitations**: 
  - Some browsers may not support all font names
  - The command may fail in certain contexts (e.g., inside certain elements)
  - The font name format may need to match exactly what the browser expects

### Selection Preservation

The selection must be saved and restored because:
1. Clicking the dropdown moves focus away from the contentEditable element
2. `execCommand` needs the selection context to apply formatting
3. The user's cursor position must be maintained for continued typing

### Focus Management

Focus management is critical because:
1. The contentEditable element must have focus for typing to continue
2. The selection can only be restored if the element has focus
3. The user experience should be seamless when switching between toolbar and content

## Files to Modify

1. [`js/editor.js`](../js/editor.js:1) - Improve font selection handling, add fallback, track font state
2. No changes needed to [`index.html`](../index.html:1) - HTML is already correct
3. No changes needed to [`css/styles.css`](../css/styles.css:1) - CSS is already correct

## Mermaid Diagram

```mermaid
flowchart TD
    A[User clicks font dropdown] --> B[mousedown event]
    B --> C[Save current selection]
    C --> D[Save active element]
    D --> E[Dropdown opens]
    E --> F[User selects font]
    F --> G[change event]
    G --> H{Has saved selection?}
    H -->|Yes| I[Restore selection]
    H -->|No| J[Skip restoration]
    I --> K[Execute font command]
    J --> K
    K --> L{Command successful?}
    L -->|Yes| M[Font applied]
    L -->|No| N[Use insertHTML fallback]
    N --> M
    M --> O{Has saved active element?}
    O -->|Yes| P[Refocus element]
    O -->|No| Q[Skip refocus]
    P --> R[Restore selection again]
    Q --> S[Clear saved values]
    R --> S
    S --> T[Update font dropdown state]
```

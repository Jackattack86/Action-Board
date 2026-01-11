# List Buttons and Font Selection Fix Plan

## Problem Analysis

### Current Issues

1. **Bullet list button** (`insertUnorderedList`) - Clicking does nothing
2. **Numbered list button** (`insertOrderedList`) - Clicking does nothing  
3. **Font selection dropdown** - Not present in the toolbar

### Current Implementation

The format toolbar in [`index.html`](../index.html:70-103) contains:
- Bold, Italic, Underline, Strikethrough buttons (working)
- Bullet list button with `data-command="insertUnorderedList"` (line 84)
- Numbered list button with `data-command="insertOrderedList"` (line 89)
- Heading dropdown (working)
- Text color picker (working)

The [`editor.js`](../js/editor.js:1) file has:
- `executeCommand()` method that uses `document.execCommand()` (lines 136-155)
- Selection preservation with `saveSelection()` and `restoreSelection()` (lines 112-130)
- Event handlers using `mousedown` with `e.preventDefault()` (lines 27-41)

### Root Cause Analysis

The list buttons are not working because:

1. **Selection Context Issue**: `document.execCommand('insertUnorderedList')` and `document.execCommand('insertOrderedList')` require proper selection context. When no text is selected, they should create a new list at the cursor position, but this may not be working correctly.

2. **Focus/Selection Timing**: Even with `mousedown` and `e.preventDefault()`, the selection might be lost before the command executes, especially for list commands which have different behavior than text formatting commands.

3. **Missing Font Dropdown**: There is no font selection dropdown in the HTML, so users cannot change fonts.

## Solution Approach

### 1. Fix Bullet List and Numbered List Buttons

#### Enhanced Command Execution for Lists

The key insight is that list commands work differently from text formatting commands. We need to:

1. **Ensure proper selection context** before executing list commands
2. **Handle empty content case** - when there's no text, create a new list
3. **Use `insertHTML` as fallback** if `execCommand` doesn't work

#### Implementation Strategy

Modify the `executeCommand()` method in [`editor.js`](../js/editor.js:136) to handle list commands specially:

```javascript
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
```

Add a new method `executeListCommand()`:

```javascript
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
```

### 2. Add Font Selection Dropdown

#### HTML Changes

Add a font dropdown to the format toolbar in [`index.html`](../index.html:94-100), after the heading select:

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

#### CSS Changes

Add styling for the font dropdown in [`css/styles.css`](../css/styles.css:239-252):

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

#### JavaScript Changes

Add event handler for font selection in [`editor.js`](../js/editor.js:43-84):

```javascript
// Font select - use mousedown to prevent focus loss
const fontSelect = document.getElementById('fontSelect');
fontSelect.addEventListener('mousedown', (e) => {
    e.preventDefault();
    // Store current selection before opening dropdown
});

fontSelect.addEventListener('change', (e) => {
    this.executeFont(e.target.value);
    // Refocus the active contentEditable element after font selection
    const activeElement = document.querySelector('.task-box-content:focus');
    if (activeElement) {
        activeElement.focus();
    }
});
```

Add a new method `executeFont()`:

```javascript
executeFont(fontFamily) {
    document.execCommand('fontName', false, fontFamily);
}
```

### 3. Update Button State Tracking

Add list command state tracking to `updateButtonStates()` method:

```javascript
updateButtonStates() {
    // Update format button states
    document.querySelectorAll('.format-btn').forEach(btn => {
        const command = btn.dataset.command;
        const isActive = document.queryCommandState(command);
        btn.classList.toggle('active', isActive);
    });

    // ... rest of the method
}
```

## Implementation Steps

1. **Modify [`js/editor.js`](../js/editor.js:1)**:
   - Add `executeListCommand()` method
   - Update `executeCommand()` to handle list commands specially
   - Add `executeFont()` method
   - Add font dropdown event handlers

2. **Modify [`index.html`](../index.html:1)**:
   - Add font selection dropdown to the format toolbar

3. **Modify [`css/styles.css`](../css/styles.css:1)**:
   - Add `.font-select` styling

## Testing Checklist

### List Buttons
- [ ] Bullet list button creates a bulleted list at cursor position
- [ ] Numbered list button creates a numbered list at cursor position
- [ ] Selected text is converted to a list
- [ ] List buttons toggle (clicking again removes the list)
- [ ] Nested lists work (list inside a list)
- [ ] Selection is preserved after clicking list buttons

### Font Selection
- [ ] Font dropdown appears in the toolbar
- [ ] Selecting a font changes the font of selected text
- [ ] Selecting a font changes the font for new text at cursor
- [ ] Font dropdown shows available fonts
- [ ] Focus returns to content after selecting a font

### General
- [ ] All format buttons work together
- [ ] Toolbar button states update correctly
- [ ] No console errors when using format features

## Technical Notes

### `document.execCommand()` Behavior

- **insertUnorderedList**: Creates `<ul>` with `<li>` items
- **insertOrderedList**: Creates `<ol>` with `<li>` items
- **fontName**: Changes font family using `font-family` CSS property

### Selection Preservation

The selection must be saved and restored because:
1. Clicking a button moves focus away from the contentEditable element
2. `execCommand` needs the selection context to apply formatting
3. The user's cursor position must be maintained

### Browser Compatibility

All commands used are widely supported:
- `document.execCommand('insertUnorderedList')` - All modern browsers
- `document.execCommand('insertOrderedList')` - All modern browsers
- `document.execCommand('fontName')` - All modern browsers

## Files to Modify

1. [`js/editor.js`](../js/editor.js:1) - Add list command handling and font selection
2. [`index.html`](../index.html:1) - Add font dropdown
3. [`css/styles.css`](../css/styles.css:1) - Add font dropdown styling

## Mermaid Diagram

```mermaid
flowchart TD
    A[User clicks list button] --> B{Command type?}
    B -->|insertUnorderedList| C[Execute List Command]
    B -->|insertOrderedList| C
    B -->|Other| D[Execute Standard Command]
    
    C --> E[Try execCommand]
    E --> F{Success?}
    F -->|Yes| G[Restore Selection]
    F -->|No| H[Use insertHTML Fallback]
    H --> G
    
    D --> G
    G --> I[Refocus ContentEditable]
    I --> J[Update Button States]
    
    K[User selects font] --> L[Execute Font Command]
    L --> M[Apply fontFamily]
    M --> N[Refocus ContentEditable]
```

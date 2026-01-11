# Drag and Drop Implementation Plan

## Overview
Implement full drag and drop functionality for task boxes in the Kanban board, allowing users to:
1. Drag tasks between columns (To Do → Doing → Done)
2. Reorder tasks within each column

## Current State Analysis

### Existing Code
- [`DragManager`](js/drag.js:8) class exists with basic structure
- Drag initiated from [`task.js`](js/task.js:247) on task box mousedown
- CSS has `.dragging` and `.drag-over` classes but no visual drag feedback

### Issues Identified
1. **No visual drag feedback** - Element doesn't follow cursor during drag
2. **No drop indicator** - Users can't see where task will be placed
3. **No reordering logic** - Tasks can't change position within columns
4. **Missing order field** - Tasks lack `order` property to track position
5. **Incomplete drag handler** - Only updates status, not position

## Architecture Design

### Data Model Changes
Add `order` field to task objects:
```javascript
{
    id: string,
    profileId: string,
    title: string,
    content: string,
    status: 'todo' | 'doing' | 'done',
    order: number,  // NEW: Position within column
    x: number,      // Deprecated (kept for backward compatibility)
    y: number,      // Deprecated (kept for backward compatibility)
    width: number,  // Deprecated (kept for backward compatibility)
    height: number, // Deprecated (kept for backward compatibility)
    color: string,
    createdAt: string,
    lastModified: string
}
```

### Drag and Drop Flow

```mermaid
flowchart TD
    A[User clicks task box] --> B{Click target?}
    B -->|Content/Title/Actions| C[No drag - normal interaction]
    B -->|Box/Header| D[Start drag]
    D --> E[Create drag clone]
    E --> F[Add dragging class]
    F --> G[Track mouse movement]
    G --> H[Detect drop target]
    H --> I{Dropped on column?}
    I -->|Yes| J[Calculate insert position]
    I -->|No| K[Cancel drag]
    J --> L[Update task status and order]
    L --> M[Reorder other tasks]
    M --> N[Save to storage]
    N --> O[Re-render column]
    O --> P[Clean up drag state]
```

## Implementation Steps

### Step 1: Add Order Field to Task Data Model
**File:** [`js/task.js`](js/task.js:115)

Modify `createTask()` to include `order` field:
```javascript
const task = {
    id: generateId(),
    profileId: profileId,
    title: 'Task',
    content: '',
    status: 'todo',
    order: Date.now(),  // Use timestamp for initial order
    // ... other fields
};
```

### Step 2: Update Storage Layer for Ordering
**File:** [`js/storage.js`](js/storage.js:1)

Add helper method to get next order value:
```javascript
getNextOrder(profileId, status) {
    const tasks = this.getTasksByProfile(profileId)
        .filter(t => t.status === status);
    const maxOrder = tasks.reduce((max, t) => Math.max(max, t.order || 0), 0);
    return maxOrder + 1;
}
```

### Step 3: Implement Visual Drag Feedback
**File:** [`js/drag.js`](js/drag.js:29)

Modify `startDrag()` to create a drag clone:
```javascript
startDrag(e, element, task) {
    // ... existing validation code ...
    
    e.preventDefault();
    this.isDragging = true;
    this.draggedElement = element;
    this.draggedTask = task;

    // Create drag clone that follows cursor
    this.dragClone = element.cloneNode(true);
    this.dragClone.classList.add('drag-clone');
    this.dragClone.style.position = 'fixed';
    this.dragClone.style.width = `${element.offsetWidth}px`;
    this.dragClone.style.height = `${element.offsetHeight}px`;
    this.dragClone.style.pointerEvents = 'none';
    document.body.appendChild(this.dragClone);

    // Calculate initial position
    this.updateDragClonePosition(e);
    
    // Hide original element
    element.classList.add('dragging', 'dragging-original');
    
    // Add event listeners
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('mouseup', this.handleMouseUp);
}
```

### Step 4: Implement Drop Indicator
**File:** [`js/drag.js`](js/drag.js:59)

Add drop indicator creation and positioning:
```javascript
createDropIndicator() {
    if (this.dropIndicator) return;
    
    this.dropIndicator = document.createElement('div');
    this.dropIndicator.className = 'drop-indicator';
    document.body.appendChild(this.dropIndicator);
}

updateDropIndicator(targetElement, position) {
    const rect = targetElement.getBoundingClientRect();
    
    if (position === 'before') {
        this.dropIndicator.style.top = `${rect.top}px`;
        this.dropIndicator.style.left = `${rect.left}px`;
        this.dropIndicator.style.width = `${rect.width}px`;
    } else {
        this.dropIndicator.style.top = `${rect.bottom}px`;
        this.dropIndicator.style.left = `${rect.left}px`;
        this.dropIndicator.style.width = `${rect.width}px`;
    }
    
    this.dropIndicator.classList.remove('hidden');
}
```

### Step 5: Implement Reordering Logic
**File:** [`js/drag.js`](js/drag.js:86)

Add method to calculate insert position:
```javascript
getInsertPosition(column, yPosition) {
    const tasks = Array.from(column.querySelectorAll('.task-box:not(.dragging-original)'));
    
    for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        const rect = task.getBoundingClientRect();
        const middle = rect.top + rect.height / 2;
        
        if (yPosition < middle) {
            return { element: task, position: 'before', index: i };
        }
    }
    
    return { element: null, position: 'after', index: tasks.length };
}
```

### Step 6: Implement Task Reordering
**File:** [`js/task.js`](js/task.js:425)

Add method to reorder tasks:
```javascript
reorderTasks(taskId, newStatus, newIndex) {
    const task = this.getTaskById(taskId);
    if (!task) return;

    const oldStatus = task.status;
    const oldIndex = this.tasks
        .filter(t => t.status === oldStatus)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .findIndex(t => t.id === taskId);

    // Update task status and order
    task.status = newStatus;
    
    // Get all tasks in new status, sorted by order
    const newStatusTasks = this.tasks
        .filter(t => t.status === newStatus && t.id !== taskId)
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    
    // Insert task at new position
    newStatusTasks.splice(newIndex, 0, task);
    
    // Update order values
    newStatusTasks.forEach((t, index) => {
        t.order = index * 1000;  // Use 1000 increments for easy insertion
        t.lastModified = getCurrentTimestamp();
        storage.updateTask(t);
    });

    // Update old status tasks if status changed
    if (oldStatus !== newStatus) {
        const oldStatusTasks = this.tasks
            .filter(t => t.status === oldStatus)
            .sort((a, b) => (a.order || 0) - (b.order || 0));
        
        oldStatusTasks.forEach((t, index) => {
            t.order = index * 1000;
            t.lastModified = getCurrentTimestamp();
            storage.updateTask(t);
        });
    }
    
    profileManager.updateLastModified();
}
```

### Step 7: Update Task Rendering to Respect Order
**File:** [`js/task.js`](js/task.js:74)

Modify `loadTasks()` to sort by order:
```javascript
loadTasks() {
    this.clearTasks();
    
    if (profileManager.hasCurrentProfile()) {
        const profileId = profileManager.getCurrentProfile().id;
        this.tasks = storage.getTasksByProfile(profileId);
        
        // Migration: Set default status and order for existing tasks
        this.tasks.forEach((task, index) => {
            if (!task.status) {
                task.status = 'todo';
            }
            if (task.order === undefined) {
                task.order = index * 1000;
                storage.updateTask(task);
            }
            this.renderTask(task);
        });
        
        // Sort tasks in each column by order
        Object.values(this.columns).forEach(column => {
            const tasks = Array.from(column.querySelectorAll('.task-box'));
            tasks.sort((a, b) => {
                const taskA = this.getTaskById(a.dataset.taskId);
                const taskB = this.getTaskById(b.dataset.taskId);
                return (taskA?.order || 0) - (taskB?.order || 0);
            });
            tasks.forEach(task => column.appendChild(task));
        });
        
        this.updateTaskCounts();
    }
}
```

### Step 8: Update CSS for Drag and Drop Visual Feedback
**File:** [`css/styles.css`](css/styles.css:375)

Add drag and drop styles:
```css
/* Drag clone - follows cursor */
.task-box.drag-clone {
    position: fixed;
    z-index: 9999;
    opacity: 0.9;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
    transform: rotate(2deg);
    pointer-events: none;
}

/* Original element while dragging */
.task-box.dragging-original {
    opacity: 0.3;
}

/* Drop indicator */
.drop-indicator {
    position: fixed;
    height: 3px;
    background-color: var(--primary-color);
    border-radius: 2px;
    z-index: 9998;
    pointer-events: none;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.3);
    transition: all 0.1s ease;
}

.drop-indicator.hidden {
    display: none;
}

/* Column drag over state */
.column-tasks.drag-over {
    background-color: rgba(37, 99, 235, 0.08);
    border: 2px dashed var(--primary-color);
}

/* Task being hovered during drag */
.task-box.drag-over {
    transform: scale(1.02);
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.2);
}
```

### Step 9: Complete Drag Handler
**File:** [`js/drag.js`](js/drag.js:59)

Update `handleMouseMove()`:
```javascript
handleMouseMove = (e) => {
    if (!this.isDragging || !this.dragClone) return;
    
    e.preventDefault();
    
    // Update drag clone position
    this.updateDragClonePosition(e);
    
    // Hide drag clone temporarily to detect element below
    this.dragClone.style.display = 'none';
    const elementBelow = document.elementFromPoint(e.clientX, e.clientY);
    this.dragClone.style.display = '';
    
    // Find which column we're over
    const columnBelow = elementBelow?.closest('.column-tasks');
    
    // Remove drag-over class from all columns and tasks
    Object.values(this.columns).forEach(col => {
        col.classList.remove('drag-over');
        col.querySelectorAll('.task-box').forEach(box => {
            box.classList.remove('drag-over');
        });
    });
    
    if (columnBelow) {
        columnBelow.classList.add('drag-over');
        
        // Get insert position
        const insertPos = this.getInsertPosition(columnBelow, e.clientY);
        
        // Show drop indicator
        if (insertPos.element) {
            this.updateDropIndicator(insertPos.element, insertPos.position);
            insertPos.element.classList.add('drag-over');
        } else {
            // Insert at end of column
            const lastTask = columnBelow.querySelector('.task-box:last-of-type');
            if (lastTask) {
                this.updateDropIndicator(lastTask, 'after');
            } else {
                // Empty column
                const rect = columnBelow.getBoundingClientRect();
                this.dropIndicator.style.top = `${rect.top + 10}px`;
                this.dropIndicator.style.left = `${rect.left + 10}px`;
                this.dropIndicator.style.width = `${rect.width - 20}px`;
                this.dropIndicator.classList.remove('hidden');
            }
        }
    } else {
        // Not over a column
        if (this.dropIndicator) {
            this.dropIndicator.classList.add('hidden');
        }
    }
}
```

Update `handleMouseUp()`:
```javascript
handleMouseUp = (e) => {
    if (!this.isDragging) return;
    
    // Hide drag clone to detect element below
    this.dragClone.style.display = 'none';
    const elementBelow = document.elementFromPoint(e.clientX, e.clientY);
    this.dragClone.style.display = '';
    
    const columnBelow = elementBelow?.closest('.column-tasks');
    
    if (columnBelow && this.draggedTask) {
        // Get new status
        const newStatus = columnBelow.id.replace('Tasks', '');
        
        // Get insert position
        const insertPos = this.getInsertPosition(columnBelow, e.clientY);
        
        // Update task status and order
        taskManager.reorderTasks(this.draggedTask.id, newStatus, insertPos.index);
    }
    
    // Clean up
    this.cleanup();
}
```

Add cleanup method:
```javascript
cleanup() {
    // Remove drag clone
    if (this.dragClone) {
        this.dragClone.remove();
        this.dragClone = null;
    }
    
    // Remove drop indicator
    if (this.dropIndicator) {
        this.dropIndicator.remove();
        this.dropIndicator = null;
    }
    
    // Remove dragging classes
    if (this.draggedElement) {
        this.draggedElement.classList.remove('dragging', 'dragging-original');
    }
    
    // Remove drag-over classes
    Object.values(this.columns).forEach(col => {
        col.classList.remove('drag-over');
        col.querySelectorAll('.task-box').forEach(box => {
            box.classList.remove('drag-over');
        });
    });
    
    // Reset state
    this.isDragging = false;
    this.draggedElement = null;
    this.draggedTask = null;
    
    // Remove event listeners
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
}
```

## Testing Checklist

- [ ] Create multiple tasks in different columns
- [ ] Drag task from To Do to Doing
- [ ] Drag task from Doing to Done
- [ ] Drag task from Done back to To Do
- [ ] Reorder tasks within the same column
- [ ] Drag task to different positions in different columns
- [ ] Drop task on empty column
- [ ] Verify task order persists after page refresh
- [ ] Verify task order persists after switching profiles
- [ ] Test with many tasks in a single column
- [ ] Test dragging task to top of column
- [ ] Test dragging task to bottom of column
- [ ] Verify visual feedback during drag (clone follows cursor)
- [ ] Verify drop indicator shows correct position
- [ ] Test that clicking on content/title doesn't trigger drag
- [ ] Test that clicking on delete button doesn't trigger drag

## Migration Strategy

For existing tasks without `order` field:
1. On load, check if task has `order` property
2. If not, assign order based on current DOM position or timestamp
3. Save updated task to storage
4. This ensures backward compatibility

## Edge Cases to Handle

1. **Empty columns** - Allow dropping on empty columns
2. **Single task** - Handle reordering when only one task exists
3. **Large number of tasks** - Ensure performance doesn't degrade
4. **Rapid dragging** - Prevent event listener buildup
5. **Escape key** - Cancel drag operation
6. **Window resize during drag** - Handle coordinate recalculation

## Files to Modify

1. [`js/drag.js`](js/drag.js:1) - Complete drag and drop implementation
2. [`js/task.js`](js/task.js:1) - Add order field, reordering logic, update rendering
3. [`css/styles.css`](css/styles.css:1) - Add drag and drop visual styles
4. [`js/storage.js`](js/storage.js:1) - Add order helper methods (optional)

## Summary

This plan implements a complete drag and drop solution that:
- Provides clear visual feedback during drag operations
- Shows drop indicators for precise positioning
- Handles both column changes and reordering within columns
- Persists task order in storage
- Maintains backward compatibility with existing data

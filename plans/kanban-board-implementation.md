# Kanban Board Implementation Plan

## Overview
Transform the existing Action Board from a free-form canvas layout to a Kanban-style board with three list categories: "To Do", "Doing", and "Done".

## Current Architecture Analysis

### Current Task Data Structure
```javascript
{
    id: string,
    profileId: string,
    title: string,
    content: string,
    x: number,           // Absolute X position
    y: number,           // Absolute Y position
    width: number,
    height: number,
    color: string,
    createdAt: timestamp,
    lastModified: timestamp
}
```

### Current UI Structure
- Single `.task-board` container with absolute positioning
- Task boxes positioned using `left` and `top` CSS properties
- Free-form drag and drop anywhere on the canvas

## Proposed Changes

### 1. HTML Structure Changes

**Current:**
```html
<main class="task-board" id="taskBoard">
    <!-- Task boxes dynamically added here -->
</main>
```

**New:**
```html
<main class="task-board" id="taskBoard">
    <div class="kanban-column" data-status="todo">
        <div class="column-header">
            <h2 class="column-title">To Do</h2>
            <span class="task-count">0</span>
        </div>
        <div class="column-tasks" id="todoTasks">
            <!-- Tasks with status="todo" go here -->
        </div>
    </div>
    <div class="kanban-column" data-status="doing">
        <div class="column-header">
            <h2 class="column-title">Doing</h2>
            <span class="task-count">0</span>
        </div>
        <div class="column-tasks" id="doingTasks">
            <!-- Tasks with status="doing" go here -->
        </div>
    </div>
    <div class="kanban-column" data-status="done">
        <div class="column-header">
            <h2 class="column-title">Done</h2>
            <span class="task-count">0</span>
        </div>
        <div class="column-tasks" id="doneTasks">
            <!-- Tasks with status="done" go here -->
        </div>
    </div>
</main>
```

### 2. Task Data Structure Changes

**Add new property:**
```javascript
{
    // ... existing properties
    status: 'todo' | 'doing' | 'done',  // New property
    // x, y, width, height will be deprecated but kept for backward compatibility
}
```

### 3. CSS Changes

**Key Changes:**
- `.task-board`: Use flexbox layout for 3 columns side-by-side
- `.kanban-column`: Fixed width or flex-basis, with scrollable task area
- `.task-box`: Remove absolute positioning, use relative positioning with auto margins
- Add column-specific styling (optional colors for headers)
- Add drag-over indicators for columns

**New CSS Classes:**
```css
.kanban-column {
    flex: 1;
    min-width: 280px;
    max-width: 400px;
    display: flex;
    flex-direction: column;
    background-color: var(--surface);
    border-radius: var(--radius);
    border: 1px solid var(--border);
    margin: 0 0.5rem;
}

.column-header {
    padding: 1rem;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.column-title {
    font-size: 1rem;
    font-weight: 600;
}

.task-count {
    background-color: var(--background);
    padding: 0.25rem 0.5rem;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 600;
}

.column-tasks {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-height: 200px;
}

.task-box {
    position: relative;  /* Changed from absolute */
    left: auto;
    top: auto;
    width: 100%;  /* Changed from fixed width */
    min-height: 120px;
}

.column-tasks.drag-over {
    background-color: rgba(37, 99, 235, 0.05);
}
```

### 4. JavaScript Changes

#### 4.1 task.js Changes

**New/Modified Methods:**

```javascript
class TaskManager {
    // ... existing properties
    constructor() {
        this.tasks = [];
        this.currentTask = null;
        this.selectedColor = '#ffffff';
        this.taskBoard = document.getElementById('taskBoard');
        this.columns = {
            todo: document.getElementById('todoTasks'),
            doing: document.getElementById('doingTasks'),
            done: document.getElementById('doneTasks')
        };
        this.zIndexCounter = 100;
        this.init();
    }

    // Modify createTask() to add status
    createTask() {
        // ... existing validation
        const task = {
            id: generateId(),
            profileId: profileId,
            title: 'Task',
            content: '',
            status: 'todo',  // NEW: Default to To Do
            x: 0,  // Deprecated but kept
            y: 0,  // Deprecated but kept
            width: 0,  // Deprecated but kept
            height: 0,  // Deprecated but kept
            color: this.selectedColor,
            createdAt: getCurrentTimestamp(),
            lastModified: getCurrentTimestamp()
        };
        // ... rest of method
    }

    // Modify loadTasks() to handle migration
    loadTasks() {
        this.clearTasks();
        
        if (profileManager.hasCurrentProfile()) {
            const profileId = profileManager.getCurrentProfile().id;
            this.tasks = storage.getTasksByProfile(profileId);
            
            // Migration: Set default status for existing tasks without status
            this.tasks.forEach(task => {
                if (!task.status) {
                    task.status = 'todo';
                    storage.updateTask(task);
                }
                this.renderTask(task);
            });
            
            this.updateTaskCounts();
        }
    }

    // Modify renderTask() to place in correct column
    renderTask(task) {
        const box = document.createElement('div');
        box.className = 'task-box';
        box.dataset.taskId = task.id;
        box.dataset.status = task.status;
        // Remove position styles, use flexbox layout
        box.style.backgroundColor = task.color;
        box.style.zIndex = this.zIndexCounter++;
        
        // ... rest of box creation (header, content, etc.)
        
        // Append to correct column
        const column = this.columns[task.status];
        if (column) {
            column.appendChild(box);
        }
    }

    // NEW: Update task status
    updateTaskStatus(taskId, newStatus) {
        const task = this.getTaskById(taskId);
        if (task && ['todo', 'doing', 'done'].includes(newStatus)) {
            task.status = newStatus;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
            profileManager.updateLastModified();
            
            // Move task to new column
            const box = document.querySelector(`.task-box[data-task-id="${taskId}"]`);
            if (box) {
                const newColumn = this.columns[newStatus];
                if (newColumn) {
                    newColumn.appendChild(box);
                    box.dataset.status = newStatus;
                    this.updateTaskCounts();
                }
            }
        }
    }

    // NEW: Update task counts in column headers
    updateTaskCounts() {
        const counts = {
            todo: this.tasks.filter(t => t.status === 'todo').length,
            doing: this.tasks.filter(t => t.status === 'doing').length,
            done: this.tasks.filter(t => t.status === 'done').length
        };
        
        Object.keys(counts).forEach(status => {
            const countEl = document.querySelector(`.kanban-column[data-status="${status}"] .task-count`);
            if (countEl) {
                countEl.textContent = counts[status];
            }
        });
    }

    // Modify clearTasks() to clear all columns
    clearTasks() {
        Object.values(this.columns).forEach(column => {
            column.innerHTML = '';
        });
        this.tasks = [];
    }
}
```

#### 4.2 drag.js Changes

**Modified Drag Logic:**

```javascript
class DragManager {
    constructor() {
        this.isDragging = false;
        this.draggedElement = null;
        this.draggedTask = null;
        this.offsetX = 0;
        this.offsetY = 0;
        this.taskBoard = document.getElementById('taskBoard');
        this.columns = {
            todo: document.getElementById('todoTasks'),
            doing: document.getElementById('doingTasks'),
            done: document.getElementById('doneTasks')
        };
    }

    // Modify handleMouseMove to detect column
    handleMouseMove = (e) => {
        if (!this.isDragging || !this.draggedElement) return;

        e.preventDefault();

        // Hide dragged element temporarily to detect what's underneath
        this.draggedElement.style.display = 'none';
        const elementBelow = document.elementFromPoint(e.clientX, e.clientY);
        this.draggedElement.style.display = '';

        // Find which column we're over
        const columnBelow = elementBelow?.closest('.column-tasks');
        
        // Remove drag-over class from all columns
        Object.values(this.columns).forEach(col => {
            col.classList.remove('drag-over');
        });
        
        // Add drag-over class to current column
        if (columnBelow) {
            columnBelow.classList.add('drag-over');
        }
    }

    // Modify handleMouseUp to update status
    handleMouseUp = () => {
        if (!this.isDragging) return;

        // Remove dragging class
        if (this.draggedElement) {
            this.draggedElement.classList.remove('dragging');
            
            // Find which column the task was dropped in
            const rect = this.draggedElement.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            
            // Temporarily hide to detect element below
            this.draggedElement.style.display = 'none';
            const elementBelow = document.elementFromPoint(centerX, centerY);
            this.draggedElement.style.display = '';
            
            const columnBelow = elementBelow?.closest('.column-tasks');
            
            // Update task status if moved to different column
            if (columnBelow && this.draggedTask) {
                const newStatus = columnBelow.id.replace('Tasks', ''); // 'todo', 'doing', or 'done'
                
                if (newStatus !== this.draggedTask.status) {
                    taskManager.updateTaskStatus(this.draggedTask.id, newStatus);
                }
            }
        }

        // Clean up
        Object.values(this.columns).forEach(col => {
            col.classList.remove('drag-over');
        });

        this.isDragging = false;
        this.draggedElement = null;
        this.draggedTask = null;

        document.removeEventListener('mousemove', this.handleMouseMove);
        document.removeEventListener('mouseup', this.handleMouseUp);
    }
}
```

### 5. Help Documentation Updates

Update the help modal to reflect the new Kanban-style interface:

```html
<h4>Managing Tasks</h4>
<ul>
    <li>Click "Add Task" to create a new task in the "To Do" list</li>
    <li>Drag tasks between columns to change their status (To Do → Doing → Done)</li>
    <li>Click on a task to edit its content</li>
    <li>Use the formatting toolbar to style your text</li>
    <li>Click the color buttons to change task box colors</li>
    <li>Click the delete button (×) on any task to remove it</li>
</ul>

<h4>Task Status</h4>
<ul>
    <li><strong>To Do:</strong> Tasks that need to be completed</li>
    <li><strong>Doing:</strong> Tasks currently in progress</li>
    <li><strong>Done:</strong> Completed tasks</li>
</ul>
```

## Implementation Order

1. **HTML Structure** - Replace single task-board with 3 columns
2. **CSS Styling** - Style columns, remove absolute positioning from task boxes
3. **Data Migration** - Add status property, default existing tasks to "todo"
4. **Task Rendering** - Update renderTask() to place tasks in correct columns
5. **Drag & Drop** - Modify drag logic to support column-based dropping
6. **Task Counts** - Add task count display in column headers
7. **Testing** - Verify all functionality works correctly
8. **Documentation** - Update help modal

## Edge Cases to Handle

1. **Existing tasks without status:** Default to "todo" on load
2. **Invalid status values:** Validate before updating, default to "todo"
3. **Dragging outside columns:** Keep task in original column
4. **Empty columns:** Show visual feedback when dragging over
5. **Mobile responsiveness:** Stack columns vertically on small screens

## Backward Compatibility

- Keep `x`, `y`, `width`, `height` properties in task objects for potential future use
- Export/import will include the new `status` property
- Old exported data without `status` will be migrated on import

## Testing Checklist

- [ ] New tasks appear in "To Do" column by default
- [ ] Tasks can be dragged between all three columns
- [ ] Task status updates correctly when moved
- [ ] Task counts update in column headers
- [ ] Existing tasks migrate to "To Do" on first load
- [ ] Tasks persist correctly after page refresh
- [ ] Color selection still works
- [ ] Text editing still works
- [ ] Delete functionality still works
- [ ] Export/import includes status property
- [ ] Mobile view stacks columns correctly

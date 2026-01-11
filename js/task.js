// ========================================
// Task Management
// ========================================

/**
 * Task Manager class for handling task boxes
 */
class TaskManager {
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

    /**
     * Initialize task manager
     */
    init() {
        this.bindEvents();
        this.loadTasks();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Add task button
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.createTask();
        });

        // Color picker buttons
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectColor(e.target.dataset.color);
            });
        });

        // Export button
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        // Import button
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        // Import file input
        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
            e.target.value = ''; // Reset input
        });

        // Task board click (deselect task)
        this.taskBoard.addEventListener('click', (e) => {
            if (e.target === this.taskBoard) {
                this.deselectTask();
            }
        });
    }

    /**
     * Load tasks for current profile
     */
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
                if (task.order === undefined || task.order === null) {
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

    /**
     * Clear all tasks from the board
     */
    clearTasks() {
        Object.values(this.columns).forEach(column => {
            column.innerHTML = '';
        });
        this.tasks = [];
    }

    /**
     * Create a new task
     */
    createTask() {
        if (!profileManager.hasCurrentProfile()) {
            showToast('Please select a profile first', 'error');
            return;
        }

        const profileId = profileManager.getCurrentProfile().id;

        // Get next order value for the column
        const nextOrder = storage.getNextOrder(profileId, 'todo');
        
        const task = {
            id: generateId(),
            profileId: profileId,
            title: 'Task',
            content: '',
            status: 'todo',  // Default to To Do
            order: nextOrder,  // Position within column
            x: 0,  // Deprecated but kept for backward compatibility
            y: 0,  // Deprecated but kept for backward compatibility
            width: 0,  // Deprecated but kept for backward compatibility
            height: 0,  // Deprecated but kept for backward compatibility
            color: this.selectedColor,
            createdAt: getCurrentTimestamp(),
            lastModified: getCurrentTimestamp()
        };

        if (storage.addTask(task)) {
            this.tasks.push(task);
            this.renderTask(task);
            this.updateTaskCounts();
            profileManager.updateLastModified();
            showToast('Task created', 'success');
        } else {
            showToast('Failed to create task', 'error');
        }
    }

    /**
     * Render a task box
     * @param {Object} task - Task object
     */
    renderTask(task) {
        const box = document.createElement('div');
        box.className = 'task-box';
        box.dataset.taskId = task.id;
        box.dataset.status = task.status;
        // Use flexbox layout instead of absolute positioning
        box.style.backgroundColor = task.color;
        box.style.zIndex = this.zIndexCounter++;

        // Header
        const header = document.createElement('div');
        header.className = 'task-box-header';

        const title = document.createElement('span');
        title.className = 'task-box-title';
        title.contentEditable = true;
        title.textContent = task.title;
        title.dataset.taskId = task.id;

        // Title editing events
        title.addEventListener('focus', () => {
            this.selectTask(task.id);
        });

        title.addEventListener('blur', () => {
            this.updateTaskTitle(task.id, title.textContent);
        });

        title.addEventListener('input', debounce(() => {
            this.updateTaskTitle(task.id, title.textContent);
        }, 500));

        title.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                title.blur();
            }
        });

        title.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        const actions = document.createElement('div');
        actions.className = 'task-box-actions';

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'task-box-action-btn';
        deleteBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                <path d="M7 5.5L11.5 1 13 2.5 8.5 7 13 11.5 11.5 13 7 8.5 2.5 13 1 11.5 5.5 7 1 2.5 2.5 1 7 5.5z"/>
            </svg>
        `;
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteTask(task.id);
        });

        actions.appendChild(deleteBtn);
        header.appendChild(title);
        header.appendChild(actions);

        // Content
        const content = document.createElement('div');
        content.className = 'task-box-content';
        content.contentEditable = true;
        content.innerHTML = task.content;

        // Content events
        content.addEventListener('focus', () => {
            this.selectTask(task.id);
            // Show toolbar with retry mechanism in case editor is not yet initialized
            this.showToolbarWithRetry();
        });

        content.addEventListener('blur', (e) => {
            // Don't hide if focus is moving to the format toolbar
            if (e.relatedTarget && e.relatedTarget.closest('#formatToolbar')) {
                return;
            }
            
            if (window.editor) {
                window.editor.hideToolbar();
            }
            this.updateTaskContent(task.id, content.innerHTML);
        });

        content.addEventListener('input', debounce(() => {
            this.updateTaskContent(task.id, content.innerHTML);
        }, 500));

        content.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectTask(task.id);
        });

        // Resize handle
        const resizeHandle = document.createElement('div');
        resizeHandle.className = 'task-box-resize';

        // Box click event
        box.addEventListener('mousedown', (e) => {
            if (e.target === box || e.target === header) {
                this.selectTask(task.id);
                dragManager.startDrag(e, box, task);
            }
        });

        // Resize functionality
        let isResizing = false;
        let startX, startY, startWidth, startHeight;

        resizeHandle.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = box.offsetWidth;
            startHeight = box.offsetHeight;
            box.classList.add('selected');
        });

        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;

            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;

            const newWidth = Math.max(150, startWidth + deltaX);
            const newHeight = Math.max(100, startHeight + deltaY);

            box.style.width = `${newWidth}px`;
            box.style.minHeight = `${newHeight}px`;
        });

        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                this.updateTaskSize(task.id, box.offsetWidth, box.offsetHeight);
            }
        });

        box.appendChild(header);
        box.appendChild(content);
        box.appendChild(resizeHandle);

        // Append to correct column based on task status
        const column = this.columns[task.status] || this.columns.todo;
        if (column) {
            column.appendChild(box);
        }
    }

    /**
     * Select a task
     * @param {string} taskId - Task ID to select
     */
    selectTask(taskId) {
        // Deselect all tasks
        document.querySelectorAll('.task-box').forEach(box => {
            box.classList.remove('selected');
        });

        // Select the task
        const box = document.querySelector(`.task-box[data-task-id="${taskId}"]`);
        if (box) {
            box.classList.add('selected');
            box.style.zIndex = this.zIndexCounter++;
            this.currentTask = this.getTaskById(taskId);
        }
    }

    /**
     * Deselect current task
     */
    deselectTask() {
        document.querySelectorAll('.task-box').forEach(box => {
            box.classList.remove('selected');
        });
        this.currentTask = null;
    }

    /**
     * Update task content
     * @param {string} taskId - Task ID
     * @param {string} content - New content
     */
    updateTaskContent(taskId, content) {
        const task = this.getTaskById(taskId);
        if (task) {
            task.content = content;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
            profileManager.updateLastModified();
        }
    }

    /**
     * Update task position
     * @param {string} taskId - Task ID
     * @param {number} x - New X position
     * @param {number} y - New Y position
     */
    updateTaskPosition(taskId, x, y) {
        const task = this.getTaskById(taskId);
        if (task) {
            task.x = x;
            task.y = y;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
        }
    }

    /**
     * Update task size
     * @param {string} taskId - Task ID
     * @param {number} width - New width
     * @param {number} height - New height
     */
    updateTaskSize(taskId, width, height) {
        const task = this.getTaskById(taskId);
        if (task) {
            task.width = width;
            task.height = height;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
            profileManager.updateLastModified();
        }
    }

    /**
     * Update task title
     * @param {string} taskId - Task ID
     * @param {string} title - New title
     */
    updateTaskTitle(taskId, title) {
        const task = this.getTaskById(taskId);
        if (task) {
            // Trim and use default title if empty
            const newTitle = title.trim() || 'Task';
            task.title = newTitle;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
            profileManager.updateLastModified();

            // Update UI if needed (already updated via contentEditable)
            const titleElement = document.querySelector(`.task-box-title[data-task-id="${taskId}"]`);
            if (titleElement && titleElement.textContent !== newTitle) {
                titleElement.textContent = newTitle;
            }
        }
    }

    /**
     * Update task color
     * @param {string} taskId - Task ID
     * @param {string} color - New color
     */
    updateTaskColor(taskId, color) {
        const task = this.getTaskById(taskId);
        if (task) {
            task.color = color;
            task.lastModified = getCurrentTimestamp();
            storage.updateTask(task);
            profileManager.updateLastModified();

            // Update UI
            const box = document.querySelector(`.task-box[data-task-id="${taskId}"]`);
            if (box) {
                box.style.backgroundColor = color;
            }
        }
    }

    /**
     * Update task status
     * @param {string} taskId - Task ID
     * @param {string} newStatus - New status ('todo', 'doing', or 'done')
     */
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

    /**
     * Reorder tasks - move task to new status and position
     * @param {string} taskId - Task ID to reorder
     * @param {string} newStatus - New status ('todo', 'doing', or 'done')
     * @param {number} newIndex - New index position within column
     */
    reorderTasks(taskId, newStatus, newIndex) {
        const task = this.getTaskById(taskId);
        if (!task) return;

        const oldStatus = task.status;
        
        // Update task status
        task.status = newStatus;
        task.lastModified = getCurrentTimestamp();
        
        // Get all tasks in new status, sorted by order (excluding the moved task)
        const newStatusTasks = this.tasks
            .filter(t => t.status === newStatus && t.id !== taskId)
            .sort((a, b) => (a.order || 0) - (b.order || 0));
        
        // Insert task at new position
        newStatusTasks.splice(newIndex, 0, task);
        
        // Update order values for new status tasks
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
        
        // Re-render the affected columns
        this.reRenderColumn(oldStatus);
        this.reRenderColumn(newStatus);
        this.updateTaskCounts();
    }

    /**
     * Re-render a specific column
     * @param {string} status - Status of column to re-render
     */
    reRenderColumn(status) {
        const column = this.columns[status];
        if (!column) return;

        // Get tasks for this column, sorted by order
        const columnTasks = this.tasks
            .filter(t => t.status === status)
            .sort((a, b) => (a.order || 0) - (b.order || 0));

        // Clear column
        column.innerHTML = '';

        // Re-render tasks in order
        columnTasks.forEach(task => {
            this.renderTask(task);
        });
    }

    /**
     * Update task counts in column headers
     */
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

    /**
     * Delete a task
     * @param {string} taskId - Task ID to delete
     */
    deleteTask(taskId) {
        const task = this.getTaskById(taskId);
        if (!task) return;

        showConfirm(
            'Delete Task',
            'Are you sure you want to delete this task?',
            () => {
                if (storage.deleteTask(taskId)) {
                    this.tasks = this.tasks.filter(t => t.id !== taskId);
                    
                    const box = document.querySelector(`.task-box[data-task-id="${taskId}"]`);
                    if (box) {
                        box.remove();
                    }
                    
                    if (this.currentTask && this.currentTask.id === taskId) {
                        this.currentTask = null;
                    }
                    
                    this.updateTaskCounts();
                    profileManager.updateLastModified();
                    showToast('Task deleted', 'success');
                } else {
                    showToast('Failed to delete task', 'error');
                }
            }
        );
    }

    /**
     * Select a color for new tasks
     * @param {string} color - Color to select
     */
    selectColor(color) {
        this.selectedColor = color;

        // Update UI
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.color === color) {
                btn.classList.add('active');
            }
        });

        // Update current task color if selected
        if (this.currentTask) {
            this.updateTaskColor(this.currentTask.id, color);
        }
    }

    /**
     * Show toolbar with retry mechanism
     * Handles the case where editor might not be initialized yet
     */
    showToolbarWithRetry() {
        if (window.editor) {
            window.editor.showToolbar();
        } else {
            // Retry a few times with increasing delay
            let retries = 0;
            const maxRetries = 5;
            const retryDelay = 50; // milliseconds
            
            const retry = () => {
                if (window.editor) {
                    window.editor.showToolbar();
                } else if (retries < maxRetries) {
                    retries++;
                    setTimeout(retry, retryDelay * retries);
                }
            };
            
            retry();
        }
    }

    /**
     * Get a task by ID
     * @param {string} taskId - Task ID
     * @returns {Object|null} Task object or null
     */
    getTaskById(taskId) {
        return this.tasks.find(t => t.id === taskId) || null;
    }

    /**
     * Export all data
     */
    exportData() {
        const data = storage.exportData();
        const filename = `actionboard-export-${new Date().toISOString().slice(0, 10)}.json`;
        downloadFile(JSON.stringify(data, null, 2), filename);
        showToast('Data exported successfully', 'success');
    }

    /**
     * Import data from file
     * @param {File} file - File to import
     */
    importData(file) {
        if (!file) return;

        readFileAsText(file)
            .then(content => {
                try {
                    const data = JSON.parse(content);
                    
                    if (storage.importData(data)) {
                        // Reload data
                        profileManager.loadProfiles();
                        profileManager.loadCurrentProfile();
                        profileManager.updateUI();
                        this.loadTasks();
                        
                        showToast('Data imported successfully', 'success');
                    } else {
                        showToast('Failed to import data', 'error');
                    }
                } catch (error) {
                    showToast('Invalid file format', 'error');
                }
            })
            .catch(error => {
                showToast('Failed to read file', 'error');
            });
    }
}

// Create global task manager instance
const taskManager = new TaskManager();

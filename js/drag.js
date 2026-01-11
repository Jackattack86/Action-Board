// ========================================
// Drag and Drop Functionality
// ========================================

/**
 * Drag Manager class for handling drag and drop operations
 */
class DragManager {
    constructor() {
        this.isDragging = false;
        this.draggedElement = null;
        this.draggedTask = null;
        this.dragClone = null;
        this.dropIndicator = null;
        this.offsetX = 0;
        this.offsetY = 0;
        this.taskBoard = document.getElementById('taskBoard');
        this.columns = {
            todo: document.getElementById('todoTasks'),
            doing: document.getElementById('doingTasks'),
            done: document.getElementById('doneTasks')
        };
    }

    /**
     * Start dragging a task box
     * @param {MouseEvent} e - Mouse event
     * @param {HTMLElement} element - Element being dragged
     * @param {Object} task - Task object
     */
    startDrag(e, element, task) {
        // Don't start drag if clicking on content, buttons, or editing title
        if (e.target.classList.contains('task-box-content') ||
            e.target.classList.contains('task-box-action-btn') ||
            e.target.classList.contains('task-box-title') ||
            e.target.classList.contains('task-box-resize')) {
            return;
        }

        e.preventDefault();
        this.isDragging = true;
        this.draggedElement = element;
        this.draggedTask = task;

        // Calculate offset from element's top-left corner
        const rect = element.getBoundingClientRect();
        this.offsetX = e.clientX - rect.left;
        this.offsetY = e.clientY - rect.top;

        // Create drag clone that follows cursor
        this.createDragClone(element);

        // Hide original element
        element.classList.add('dragging', 'dragging-original');

        // Create drop indicator
        this.createDropIndicator();

        // Add event listeners
        document.addEventListener('mousemove', this.handleMouseMove);
        document.addEventListener('mouseup', this.handleMouseUp);
    }

    /**
     * Create drag clone element
     * @param {HTMLElement} element - Original element to clone
     */
    createDragClone(element) {
        this.dragClone = element.cloneNode(true);
        this.dragClone.classList.add('drag-clone');
        this.dragClone.style.position = 'fixed';
        this.dragClone.style.width = `${element.offsetWidth}px`;
        this.dragClone.style.height = `${element.offsetHeight}px`;
        this.dragClone.style.pointerEvents = 'none';
        document.body.appendChild(this.dragClone);

        // Initial position
        this.updateDragClonePosition({ clientX: 0, clientY: 0 });
    }

    /**
     * Update drag clone position
     * @param {MouseEvent} e - Mouse event
     */
    updateDragClonePosition(e) {
        if (!this.dragClone) return;

        const x = e.clientX - this.offsetX;
        const y = e.clientY - this.offsetY;

        this.dragClone.style.left = `${x}px`;
        this.dragClone.style.top = `${y}px`;
    }

    /**
     * Create drop indicator element
     */
    createDropIndicator() {
        if (this.dropIndicator) return;

        this.dropIndicator = document.createElement('div');
        this.dropIndicator.className = 'drop-indicator hidden';
        document.body.appendChild(this.dropIndicator);
    }

    /**
     * Update drop indicator position
     * @param {HTMLElement} targetElement - Target element
     * @param {string} position - 'before' or 'after'
     */
    updateDropIndicator(targetElement, position) {
        if (!this.dropIndicator) return;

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

    /**
     * Get insert position for dropped task
     * @param {HTMLElement} column - Column element
     * @param {number} yPosition - Y position of cursor
     * @returns {Object} Insert position info
     */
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

    /**
     * Handle mouse move during drag
     * @param {MouseEvent} e - Mouse event
     */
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

        // Hide drop indicator
        if (this.dropIndicator) {
            this.dropIndicator.classList.add('hidden');
        }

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
        }
    }

    /**
     * Handle mouse up to end drag
     * @param {MouseEvent} e - Mouse event
     */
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

    /**
     * Clean up drag state
     */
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

    /**
     * Cancel current drag operation
     */
    cancelDrag() {
        if (this.isDragging) {
            this.cleanup();
        }
    }
}

// Create global drag manager instance
const dragManager = new DragManager();

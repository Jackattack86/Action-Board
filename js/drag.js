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
            e.target.classList.contains('task-box-title')) {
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

        // Add dragging class
        element.classList.add('dragging');

        // Add event listeners
        document.addEventListener('mousemove', this.handleMouseMove);
        document.addEventListener('mouseup', this.handleMouseUp);
    }

    /**
     * Handle mouse move during drag
     * @param {MouseEvent} e - Mouse event
     */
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

    /**
     * Handle mouse up to end drag
     */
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
            this.handleMouseUp();
        }
    }
}

// Create global drag manager instance
const dragManager = new DragManager();

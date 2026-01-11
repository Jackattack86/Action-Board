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

        // Get task board bounds
        const boardRect = this.taskBoard.getBoundingClientRect();
        
        // Calculate new position relative to task board
        let newX = e.clientX - boardRect.left - this.offsetX;
        let newY = e.clientY - boardRect.top - this.offsetY;

        // Constrain to task board bounds
        const elementWidth = this.draggedElement.offsetWidth;
        const elementHeight = this.draggedElement.offsetHeight;
        const boardWidth = this.taskBoard.scrollWidth;
        const boardHeight = this.taskBoard.scrollHeight;

        // Allow some overflow for better UX
        const overflow = 20;

        newX = clamp(newX, -overflow, boardWidth - elementWidth + overflow);
        newY = clamp(newY, -overflow, boardHeight - elementHeight + overflow);

        // Update element position
        this.draggedElement.style.left = `${newX}px`;
        this.draggedElement.style.top = `${newY}px`;
    }

    /**
     * Handle mouse up to end drag
     */
    handleMouseUp = () => {
        if (!this.isDragging) return;

        // Remove dragging class
        if (this.draggedElement) {
            this.draggedElement.classList.remove('dragging');
            
            // Get final position
            const x = parseInt(this.draggedElement.style.left, 10) || 0;
            const y = parseInt(this.draggedElement.style.top, 10) || 0;
            
            // Update task position in storage
            if (this.draggedTask) {
                taskManager.updateTaskPosition(this.draggedTask.id, x, y);
            }
        }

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

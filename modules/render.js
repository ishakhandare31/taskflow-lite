/**
 * Render Module
 * DOM manipulation, rendering, and UI updates
 */

import { escapeHTML } from './validation.js';

/**
 * Render complete task list
 * @param {HTMLElement} taskListElement - Container element
 * @param {Array} tasks - Tasks to render
 */
export function renderTaskList(taskListElement, tasks) {
    if (!taskListElement) {
        console.error('✗ Task list element not found');
        return;
    }

    // Clear existing content
    taskListElement.innerHTML = '';

    // Show empty state
    if (tasks.length === 0) {
        const emptyState = createEmptyState();
        taskListElement.appendChild(emptyState);
        return;
    }

    // Render each task
    tasks.forEach((task) => {
        const taskElement = createTaskElement(task);
        taskListElement.appendChild(taskElement);
    });
}

/**
 * Create empty state element
 * @returns {HTMLElement} - Empty state element
 */
function createEmptyState() {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.role = 'status';
    li.setAttribute('aria-live', 'polite');
    li.innerHTML = `
        <div style="font-size: 3rem; margin-bottom: 1rem;">📝</div>
        <p><strong>No tasks yet!</strong></p>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 0.5rem;">
            Add your first task to get started
        </p>
    `;
    return li;
}

/**
 * Create a task element
 * @param {Object} task - Task object
 * @returns {HTMLElement} - Task element
 */
export function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;
    li.role = 'listitem';

    // Label with checkbox and text
    const label = document.createElement('label');
    label.className = 'task-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${escapeHTML(task.text)}" as ${task.completed ? 'incomplete' : 'complete'}`);

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;
    span.title = task.text;

    label.appendChild(checkbox);
    label.appendChild(span);

    // Action buttons
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn btn-sm';
    editBtn.type = 'button';
    editBtn.setAttribute('aria-label', `Edit "${escapeHTML(task.text)}"`);
    editBtn.textContent = '✏️';
    editBtn.title = 'Edit task';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn btn-sm btn-danger';
    deleteBtn.type = 'button';
    deleteBtn.setAttribute('aria-label', `Delete "${escapeHTML(task.text)}"`);
    deleteBtn.textContent = '🗑️';
    deleteBtn.title = 'Delete task';

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(label);
    li.appendChild(actionsDiv);

    return li;
}

/**
 * Update task element
 * @param {HTMLElement} taskElement - Element to update
 * @param {Object} task - Updated task
 */
export function updateTaskElement(taskElement, task) {
    if (!taskElement) return;

    taskElement.classList.toggle('completed', task.completed);

    const checkbox = taskElement.querySelector('input[type="checkbox"]');
    if (checkbox) checkbox.checked = task.completed;

    const span = taskElement.querySelector('.task-text');
    if (span) {
        span.textContent = task.text;
        span.title = task.text;
    }
}

/**
 * Remove task element with animation
 * @param {HTMLElement} taskElement - Element to remove
 * @param {Function} callback - Callback function
 */
export function removeTaskElement(taskElement, callback) {
    if (!taskElement) return;

    taskElement.style.animation = 'slideUp 0.3s ease reverse';

    setTimeout(() => {
        taskElement.remove();
        if (typeof callback === 'function') callback();
    }, 300);
}

/**
 * Update statistics display
 * @param {number} total - Total tasks
 * @param {number} active - Active tasks
 * @param {number} completed - Completed tasks
 */
export function updateStats(total, active, completed) {
    const elements = {
        total: document.getElementById('total-count'),
        active: document.getElementById('active-count'),
        completed: document.getElementById('completed-count')
    };

    if (elements.total) {
        elements.total.textContent = total;
        animateElement(elements.total);
    }

    if (elements.active) {
        elements.active.textContent = active;
        animateElement(elements.active);
    }

    if (elements.completed) {
        elements.completed.textContent = completed;
        animateElement(elements.completed);
    }
}

/**
 * Show form feedback message
 * @param {string} message - Message to display
 * @param {string} type - Message type
 * @param {number} duration - Display duration
 */
export function showFormFeedback(message, type = 'error', duration = 3000) {
    const feedbackElement = document.getElementById('form-feedback');
    if (!feedbackElement) return;

    feedbackElement.textContent = message;
    feedbackElement.className = `form-feedback ${type}`;
    feedbackElement.setAttribute('role', 'alert');

    if (duration > 0) {
        setTimeout(() => {
            feedbackElement.textContent = '';
            feedbackElement.className = 'form-feedback';
        }, duration);
    }
}

/**
 * Clear form feedback
 */
export function clearFormFeedback() {
    const feedbackElement = document.getElementById('form-feedback');
    if (feedbackElement) {
        feedbackElement.textContent = '';
        feedbackElement.className = 'form-feedback';
    }
}

/**
 * Filter tasks by status
 * @param {Array} tasks - All tasks
 * @param {string} filterType - Filter type
 * @returns {Array} - Filtered tasks
 */
export function filterTasks(tasks, filterType = 'all') {
    switch (filterType) {
        case 'active':
            return tasks.filter(task => !task.completed);
        case 'completed':
            return tasks.filter(task => task.completed);
        case 'all':
        default:
            return tasks;
    }
}

/**
 * Update filter button states
 * @param {string} activeFilter - Active filter
 */
export function updateFilterButtons(activeFilter) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        const isActive = btn.dataset.filter === activeFilter;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive);
    });
}

/**
 * Show confirmation dialog
 * @param {string} message - Confirmation message
 * @returns {Promise<boolean>} - User choice
 */
export function showConfirmation(message) {
    return new Promise((resolve) => {
        const confirmed = window.confirm(message);
        resolve(confirmed);
    });
}

/**
 * Clear form input
 */
export function clearFormInput() {
    const input = document.getElementById('task-input');
    if (input) {
        input.value = '';
    }
}

/**
 * Toggle clear completed button
 * @param {boolean} show - Show/hide
 */
export function toggleClearCompletedButton(show) {
    const btn = document.getElementById('clear-completed');
    if (btn) {
        btn.style.display = show ? 'block' : 'none';
    }
}

/**
 * Focus task input
 */
export function focusTaskInput() {
    const input = document.getElementById('task-input');
    if (input) {
        input.focus();
    }
}

/**
 * Get task statistics
 * @param {Array} tasks - All tasks
 * @returns {Object} - Statistics
 */
export function getTaskStats(tasks) {
    return {
        total: tasks.length,
        active: tasks.filter(t => !t.completed).length,
        completed: tasks.filter(t => t.completed).length
    };
}

/**
 * Animate element
 * @param {HTMLElement} element - Element to animate
 */
function animateElement(element) {
    if (!element) return;
    element.style.animation = 'none';
    setTimeout(() => {
        element.style.animation = 'pulse 0.6s ease-in-out';
    }, 10);
    setTimeout(() => {
        element.style.animation = '';
    }, 650);
}

/**
 * Show notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 * @param {number} duration - Duration
 */
export function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        background: var(--primary-color);
        color: white;
        border-radius: 8px;
        z-index: 9999;
        animation: slideInRight 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

/**
 * Highlight task
 * @param {HTMLElement} taskElement - Task to highlight
 */
export function highlightTask(taskElement) {
    if (!taskElement) return;
    animateElement(taskElement);
}
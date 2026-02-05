/**
 * ╔════════════════════════════════════════════════════════════════════════════╗
 * ║                    TaskFlow Lite - Main Application                        ║
 * ║              Client-side Task Management Solution (Vanilla JS)             ║
 * ╚════════════════════════════════════════════════════════════════════════════╝
 * 
 * Description: Core application logic, event handling, and state management
 * Author: Your Name
 * Version: 1.0.0
 * License: MIT
 */

// ═══════════════════════════════════════════════════════════════════════════
// IMPORTS
// ═══════════════════════════════════════════════════════════════════════════

import { loadTasks, saveTasks, clearTasks, getStorageStats } from './modules/storage.js';
import {
    validateTaskInput,
    escapeHTML,
    isDuplicateTask,
    cleanTaskText,
    getValidationError
} from './modules/validation.js';
import {
    renderTaskList,
    updateStats,
    showFormFeedback,
    clearFormFeedback,
    filterTasks,
    updateFilterButtons,
    showConfirmation,
    clearFormInput,
    toggleClearCompletedButton,
    focusTaskInput,
    getTaskStats
} from './modules/render.js';

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════

const CONFIG = {
    MAX_HISTORY_SIZE: 50,
    FEEDBACK_DURATION: 3000,
    ANIMATION_DURATION: 300
};

// ═══════════════════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Application State
 * Centralized state management for the entire application
 */
const state = {
    tasks: [],
    currentFilter: 'all',
    history: [],
    isLoading: false,
    lastAction: null
};

// ═══════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Initialize application
 * Called when DOM is ready
 */
function initApp() {
    try {
        // Load saved tasks
        state.tasks = loadTasks();
        console.log('✓ Tasks loaded from localStorage', { count: state.tasks.length });

        // Setup event listeners
        setupEventListeners();
        setupThemeToggle();

        // Initial render
        render();

        // Focus on input
        focusTaskInput();

        // Log initialization
        console.log('✓ TaskFlow Lite initialized successfully');
        console.log('Available commands: TaskFlow.getTasks(), TaskFlow.addTask(), etc.');

    } catch (error) {
        console.error('✗ Initialization error:', error);
        showFormFeedback('Failed to initialize application', 'error', 0);
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// EVENT LISTENERS SETUP
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Form submission
    const taskForm = document.getElementById('task-form');
    if (taskForm) {
        taskForm.addEventListener('submit', handleFormSubmit);
    }

    // Task list click delegation
    const taskList = document.getElementById('task-list');
    if (taskList) {
        taskList.addEventListener('click', handleTaskListClick);
    }

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', handleFilterChange);
    });

    // Clear completed button
    const clearCompletedBtn = document.getElementById('clear-completed');
    if (clearCompletedBtn) {
        clearCompletedBtn.addEventListener('click', handleClearCompleted);
    }

    // Input validation on change
    const taskInput = document.getElementById('task-input');
    if (taskInput) {
        taskInput.addEventListener('input', handleInputChange);
        taskInput.addEventListener('keydown', handleInputKeydown);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Window events
    window.addEventListener('beforeunload', handleBeforeUnload);
}

/**
 * Setup theme toggle functionality
 */
function setupThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;

    // Load saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.textContent = '☀️';
    }

    // Theme toggle click handler
    themeToggle.addEventListener('click', () => {
        const isDarkMode = document.body.classList.toggle('dark-mode');
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        themeToggle.textContent = isDarkMode ? '☀️' : '🌙';
        
        // Announce to screen readers
        const announcement = isDarkMode ? 'Dark mode enabled' : 'Light mode enabled';
        showFormFeedback(announcement, 'success', 2000);
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// EVENT HANDLERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Handle form submission
 * @param {Event} e - Submit event
 */
function handleFormSubmit(e) {
    e.preventDefault();

    const input = document.getElementById('task-input');
    if (!input) return;

    const text = input.value;

    // Validate input
    const validation = getValidationError(text, state.tasks);
    if (validation.hasError) {
        showFormFeedback(validation.message, validation.type, CONFIG.FEEDBACK_DURATION);
        input.focus();
        return;
    }

    // Create and add task
    const cleanText = cleanTaskText(text);
    const newTask = createTask(cleanText);

    state.tasks.unshift(newTask);
    saveState();
    saveTasks(state.tasks);

    // Clear feedback and input
    clearFormFeedback();
    clearFormInput();

    // Render UI
    render();

    // Show success feedback
    showFormFeedback(`✓ Task added: "${escapeHTML(newTask.text)}"`, 'success', 2000);
    
    // Record action
    state.lastAction = 'add';
}

/**
 * Handle task list click events (delegation)
 * @param {Event} e - Click event
 */
function handleTaskListClick(e) {
    const taskElement = e.target.closest('.task');
    if (!taskElement) return;

    const taskId = Number(taskElement.dataset.id);
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;

    // Handle checkbox click
    if (e.target.type === 'checkbox') {
        handleToggleComplete(taskIndex, e.target.checked);
        return;
    }

    // Handle delete button click
    if (e.target.classList.contains('delete-btn')) {
        handleDeleteTask(taskIndex);
        return;
    }

    // Handle edit button click
    if (e.target.classList.contains('edit-btn')) {
        handleEditTask(taskIndex);
        return;
    }
}

/**
 * Handle task completion toggle
 * @param {number} taskIndex - Index of task
 * @param {boolean} completed - New completion state
 */
function handleToggleComplete(taskIndex, completed) {
    if (taskIndex < 0 || taskIndex >= state.tasks.length) return;

    state.tasks[taskIndex].completed = completed;
    saveState();
    saveTasks(state.tasks);

    render();
    
    const taskText = state.tasks[taskIndex].text;
    const message = completed ? `✓ Completed: "${escapeHTML(taskText)}"` : `⏳ Reactivated: "${escapeHTML(taskText)}"`;
    showFormFeedback(message, 'success', 2000);
    
    state.lastAction = 'toggle';
}

/**
 * Handle task deletion
 * @param {number} taskIndex - Index of task to delete
 */
async function handleDeleteTask(taskIndex) {
    if (taskIndex < 0 || taskIndex >= state.tasks.length) return;

    const task = state.tasks[taskIndex];
    const confirmed = await showConfirmation(
        `Delete "${escapeHTML(task.text)}"?\n\nThis action cannot be undone.`
    );

    if (confirmed) {
        state.tasks.splice(taskIndex, 1);
        saveState();
        saveTasks(state.tasks);
        render();
        showFormFeedback('✓ Task deleted', 'success', 2000);
        state.lastAction = 'delete';
    }
}

/**
 * Handle task editing
 * @param {number} taskIndex - Index of task to edit
 */
function handleEditTask(taskIndex) {
    if (taskIndex < 0 || taskIndex >= state.tasks.length) return;

    const task = state.tasks[taskIndex];
    const newText = prompt('Edit task:', task.text);

    if (newText === null) return; // Cancelled

    const validation = validateTaskInput(newText);
    if (!validation.isValid) {
        showFormFeedback(validation.message, 'error', CONFIG.FEEDBACK_DURATION);
        return;
    }

    const cleanText = cleanTaskText(newText);
    if (cleanText === task.text) {
        showFormFeedback('No changes made', 'warning', 2000);
        return;
    }

    task.text = cleanText;
    saveState();
    saveTasks(state.tasks);
    render();
    showFormFeedback(`✓ Task updated: "${escapeHTML(cleanText)}"`, 'success', 2000);
    state.lastAction = 'edit';
}

/**
 * Handle filter changes
 * @param {Event} e - Click event on filter button
 */
function handleFilterChange(e) {
    const filterType = e.target.closest('.filter-btn')?.dataset.filter;
    if (!filterType) return;

    state.currentFilter = filterType;
    updateFilterButtons(filterType);
    render();
}

/**
 * Handle clear completed tasks
 */
async function handleClearCompleted() {
    const completedCount = state.tasks.filter(t => t.completed).length;
    if (completedCount === 0) return;

    const message = `Delete ${completedCount} completed task${completedCount === 1 ? '' : 's'}?\n\nThis action cannot be undone.`;
    const confirmed = await showConfirmation(message);

    if (confirmed) {
        state.tasks = state.tasks.filter(t => !t.completed);
        saveState();
        saveTasks(state.tasks);
        render();
        const msg = `✓ ${completedCount} task${completedCount === 1 ? '' : 's'} deleted`;
        showFormFeedback(msg, 'success', 2000);
        state.lastAction = 'clear';
    }
}

/**
 * Handle input change validation
 * @param {Event} e - Input event
 */
function handleInputChange(e) {
    clearFormFeedback();

    if (e.target.value.length > 100) {
        e.target.value = e.target.value.substring(0, 100);
    }
}

/**
 * Handle input keydown events
 * @param {KeyboardEvent} e - Keyboard event
 */
function handleInputKeydown(e) {
    // Enter key submits form
    if (e.key === 'Enter') {
        document.getElementById('task-form')?.dispatchEvent(new Event('submit'));
    }
}

/**
 * Handle keyboard shortcuts
 * @param {KeyboardEvent} e - Keyboard event
 */
function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + K: Focus task input
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focusTaskInput();
    }

    // Ctrl/Cmd + Z: Undo
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
    }

    // Ctrl/Cmd + Shift + D: Delete all (with confirmation)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        clearAllTasks();
    }
}

/**
 * Handle before unload (save state)
 * @param {Event} e - Beforeunload event
 */
function handleBeforeUnload(e) {
    // Save state before leaving
    if (state.tasks.length > 0) {
        saveTasks(state.tasks);
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create a new task object
 * @param {string} text - Task text
 * @returns {Object} - New task object
 */
function createTask(text) {
    return {
        id: Date.now() + Math.random(),
        text: text.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
}

/**
 * Save application state to history (for undo)
 */
function saveState() {
    state.history.push(JSON.stringify(state.tasks));
    if (state.history.length > CONFIG.MAX_HISTORY_SIZE) {
        state.history.shift();
    }
}

/**
 * Undo last action
 */
function undo() {
    if (state.history.length < 2) {
        showFormFeedback('Nothing to undo', 'warning', 2000);
        return;
    }

    state.history.pop(); // Remove current state
    const previousState = state.history[state.history.length - 1];
    state.tasks = JSON.parse(previousState);
    saveTasks(state.tasks);
    render();
    showFormFeedback('✓ Undo successful', 'success', 2000);
}

/**
 * Clear all tasks with confirmation
 */
function clearAllTasks() {
    if (state.tasks.length === 0) {
        showFormFeedback('No tasks to clear', 'warning', 2000);
        return;
    }

    const confirmed = window.confirm('Delete ALL tasks? This cannot be undone.');
    if (confirmed) {
        state.tasks = [];
        state.history = [];
        clearTasks();
        render();
        showFormFeedback('✓ All tasks cleared', 'success', 2000);
    }
}

/**
 * Render application (update UI based on state)
 */
function render() {
    // Get filtered tasks
    const filteredTasks = filterTasks(state.tasks, state.currentFilter);

    // Render task list
    const taskList = document.getElementById('task-list');
    renderTaskList(taskList, filteredTasks);

    // Update stats
    const stats = getTaskStats(state.tasks);
    updateStats(stats.total, stats.active, stats.completed);

    // Update filter buttons
    updateFilterButtons(state.currentFilter);

    // Toggle clear completed button
    const hasCompleted = state.tasks.some(t => t.completed);
    toggleClearCompletedButton(hasCompleted);
}

/**
 * Get application statistics
 * @returns {Object} - Statistics object
 */
function getStats() {
    const stats = getTaskStats(state.tasks);
    const storage = getStorageStats();
    
    return {
        tasks: stats,
        storage: storage,
        history: state.history.length,
        currentFilter: state.currentFilter,
        lastAction: state.lastAction
    };
}

/**
 * Get performance metrics (for debugging)
 */
function getPerformanceMetrics() {
    console.time('Rendering Performance');
    render();
    console.timeEnd('Rendering Performance');

    const stats = getTaskStats(state.tasks);
    const storageInfo = getStorageStats();
    
    console.table({
        'Total Tasks': stats.total,
        'Active Tasks': stats.active,
        'Completed Tasks': stats.completed,
        'History Depth': state.history.length,
        'Storage Usage': `${storageInfo.sizeInKB}KB`,
        'Current Filter': state.currentFilter
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// PUBLIC API FOR TESTING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Expose TaskFlow API to window for testing and external use
 */
window.TaskFlow = {
    /**
     * Get all tasks
     */
    getTasks: () => state.tasks,

    /**
     * Get current filter
     */
    getFilter: () => state.currentFilter,

    /**
     * Add a task programmatically
     */
    addTask: (text) => {
        const validation = validateTaskInput(text);
        if (!validation.isValid) {
            console.warn(`✗ ${validation.message}`);
            return false;
        }

        const newTask = createTask(cleanTaskText(text));
        state.tasks.push(newTask);
        saveState();
        saveTasks(state.tasks);
        render();
        console.log(`✓ Task added: ${text}`);
        return true;
    },

    /**
     * Delete a task by ID
     */
    deleteTask: (id) => {
        const index = state.tasks.findIndex(t => t.id === id);
        if (index === -1) {
            console.warn('✗ Task not found');
            return false;
        }

        state.tasks.splice(index, 1);
        saveState();
        saveTasks(state.tasks);
        render();
        console.log('✓ Task deleted');
        return true;
    },

    /**
     * Toggle task completion
     */
    toggleTask: (id) => {
        const task = state.tasks.find(t => t.id === id);
        if (!task) {
            console.warn('✗ Task not found');
            return false;
        }

        task.completed = !task.completed;
        task.updatedAt = new Date().toISOString();
        saveState();
        saveTasks(state.tasks);
        render();
        console.log(`✓ Task toggled: ${task.completed ? 'completed' : 'active'}`);
        return true;
    },

    /**
     * Filter tasks by status
     */
    filterTasks: (filterType) => {
        state.currentFilter = filterType;
        updateFilterButtons(filterType);
        render();
        console.log(`✓ Filter changed to: ${filterType}`);
    },

    /**
     * Clear all tasks
     */
    clearAllTasks: () => {
        if (state.tasks.length === 0) {
            console.warn('✗ No tasks to clear');
            return false;
        }

        const count = state.tasks.length;
        state.tasks = [];
        state.history = [];
        clearTasks();
        render();
        console.log(`✓ ${count} tasks cleared`);
        return true;
    },

    /**
     * Export tasks as JSON
     */
    exportTasks: () => {
        const json = JSON.stringify(state.tasks, null, 2);
        console.log('✓ Tasks exported');
        return json;
    },

    /**
     * Get application statistics
     */
    getStats: () => {
        const stats = getStats();
        console.table(stats);
        return stats;
    },

    /**
     * Get performance metrics
     */
    getPerformanceMetrics: () => {
        getPerformanceMetrics();
    },

    /**
     * Undo last action
     */
    undo: () => {
        undo();
    },

    /**
     * Set filter
     */
    setFilter: (filter) => {
        if (['all', 'active', 'completed'].includes(filter)) {
            state.currentFilter = filter;
            updateFilterButtons(filter);
            render();
            console.log(`✓ Filter set to: ${filter}`);
        }
    }
};

// ═══════════════════════════════════════════════════════════════════════════
// APPLICATION INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Log to console
console.log('%c TaskFlow Lite v1.0.0', 'color: #6366f1; font-size: 16px; font-weight: bold;');
console.log('%c Type TaskFlow. to see available commands', 'color: #6b7280; font-size: 12px;');
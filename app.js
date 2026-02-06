/**
 * ╔════════════════════════════════════════════════════════════════════════════╗
 * ║                    TaskFlow Lite - Main Application                        ║
 * ║                         Updated to use Backend API                         ║
 * ║                         Version: 2.0.0 (API Connected)                     ║
 * ╚════════════════════════════════════════════════════════════════════════════╝
 */

import * as storage from './modules/storage.js';
import * as render from './modules/render.js';
import * as validation from './modules/validation.js';

// ═════════════════════════════════════════════════════════════════════════════
// APPLICATION STATE
// ═════════════════════════════════════════════════════════════════════════════

const state = {
    tasks: [],
    currentFilter: 'all',
    history: [],
    isLoading: false,
    lastAction: null
};

// ═════════════════════════════════════════════════════════════════════════════
// DOM ELEMENTS
// ═════════════════════════════════════════════════════════════════════════════

const taskForm = document.querySelector('.task-form');
const taskInput = document.querySelector('.task-input');
const addTaskBtn = document.querySelector('.btn-primary');
const taskList = document.querySelector('.task-list');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.querySelector('.theme-toggle');
const statsCards = document.querySelectorAll('.stat-card');
const clearCompletedBtn = document.querySelector('.clear-completed-btn');
const formFeedback = document.querySelector('.form-feedback');

// ═════════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═════════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', initializeApp);

async function initializeApp() {
    try {
        console.log('🚀 Initializing TaskFlow Lite v2.0...');
        console.log('🔌 Connecting to Backend API...');
        console.log('📡 API URL: http://localhost:5000/api/v1');

        // Load tasks from API
        state.tasks = await storage.loadTasks();
        console.log(`✅ Loaded ${state.tasks.length} tasks from API`);

        // Initialize event listeners
        setupEventListeners();

        // Load theme preference
        loadTheme();

        // Render UI
        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();

        console.log('✅ TaskFlow Lite initialized successfully!');
        console.log('💡 Open console to see API requests and responses');
        console.log('📋 Available commands: window.TaskFlow.*');

    } catch (error) {
        console.error('❌ Failed to initialize app:', error);
        render.showNotification('Failed to load tasks', 'error');
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// EVENT LISTENERS SETUP
// ═════════════════════════════════════════════════════════════════════════════

function setupEventListeners() {
    // Form submission - Add new task
    if (taskForm) {
        taskForm.addEventListener('submit', handleAddTask);
    }

    // Task list interactions (event delegation)
    if (taskList) {
        taskList.addEventListener('change', handleToggleTask);
        taskList.addEventListener('click', handleTaskActions);
    }

    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', handleFilterChange);
    });

    // Theme toggle
    if (themeToggle) {
        themeToggle.addEventListener('click', handleThemeToggle);
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);

    // Clear completed button
    if (clearCompletedBtn) {
        clearCompletedBtn.addEventListener('click', handleClearCompleted);
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// TASK HANDLERS - ADD TASK
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle adding a new task
 * Calls API to create task on server
 */
async function handleAddTask(e) {
    e.preventDefault();

    const text = taskInput.value.trim();

    // Validate input
    if (!text) {
        render.showFormFeedback('Task text cannot be empty', 'error');
        taskInput.focus();
        return;
    }

    if (text.length > 100) {
        render.showFormFeedback('Task cannot exceed 100 characters', 'error');
        taskInput.focus();
        return;
    }

    // Check for duplicates
    const isDuplicate = state.tasks.some(
        task => task.text.toLowerCase() === text.toLowerCase()
    );

    if (isDuplicate) {
        render.showFormFeedback('This task already exists', 'warning');
        taskInput.focus();
        return;
    }

    try {
        state.isLoading = true;
        console.log('📤 Adding task via API...');
        console.log('📤 Task text:', text);

        // Call API to create task
        const newTask = await storage.createTaskOnAPI(text);

        console.log('✅ Task created on API:', newTask);

        // Add to local state
        state.tasks.push(newTask);

        // Save to history for undo
        saveToHistory();

        // Clear input
        taskInput.value = '';
        taskInput.focus();

        // Update UI
        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();
        render.showFormFeedback('✅ Task added successfully!', 'success');

    } catch (error) {
        console.error('❌ Error adding task:', error);
        render.showFormFeedback('Failed to add task. Please try again.', 'error');
    } finally {
        state.isLoading = false;
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// TASK HANDLERS - TOGGLE COMPLETION
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle toggling task completion status
 * Updates task on API
 */
async function handleToggleTask(e) {
    if (e.target.type !== 'checkbox') return;

    const taskElement = e.target.closest('.task');
    if (!taskElement) return;

    const taskId = parseInt(taskElement.dataset.id);
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
        console.error('❌ Task not found:', taskId);
        return;
    }

    const task = state.tasks[taskIndex];
    const isCompleted = e.target.checked;

    try {
        console.log('✏️ Updating task completion via API...');
        console.log('Task ID:', taskId, 'Completed:', isCompleted);

        // Call API to update task
        const updatedTask = await storage.updateTaskOnAPI(taskId, {
            completed: isCompleted
        });

        console.log('✅ Task updated on API:', updatedTask);

        // Update local state
        state.tasks[taskIndex] = updatedTask;

        // Save to history
        saveToHistory();

        // Update UI
        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();

        const message = isCompleted ? '✅ Task completed!' : '⏳ Task marked incomplete';
        render.showFormFeedback(message, 'success');

    } catch (error) {
        console.error('❌ Error updating task:', error);
        e.target.checked = !isCompleted; // Revert checkbox
        render.showFormFeedback('Failed to update task', 'error');
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// TASK HANDLERS - EDIT/DELETE
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle task actions (edit/delete)
 */
async function handleTaskActions(e) {
    const taskElement = e.target.closest('.task');
    if (!taskElement) return;

    const taskId = parseInt(taskElement.dataset.id);

    // Edit task
    if (e.target.classList.contains('edit-btn')) {
        handleEditTask(taskId);
    }

    // Delete task
    if (e.target.classList.contains('delete-btn')) {
        await handleDeleteTask(taskId);
    }
}

/**
 * Handle editing a task
 */
function handleEditTask(taskId) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;

    const task = state.tasks[taskIndex];
    const newText = prompt('Edit task:', task.text);

    if (newText === null) return; // User cancelled

    const trimmedText = newText.trim();

    if (!trimmedText) {
        alert('Task text cannot be empty');
        return;
    }

    if (trimmedText.length > 100) {
        alert('Task cannot exceed 100 characters');
        return;
    }

    if (trimmedText === task.text) {
        return; // No changes
    }

    updateTaskText(taskId, trimmedText);
}

/**
 * Update task text on API
 */
async function updateTaskText(taskId, newText) {
    try {
        const taskIndex = state.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;

        console.log('✏️ Updating task text via API...');
        console.log('Task ID:', taskId, 'New text:', newText);

        // Call API
        const updatedTask = await storage.updateTaskOnAPI(taskId, {
            text: newText
        });

        console.log('✅ Task text updated on API:', updatedTask);

        // Update local state
        state.tasks[taskIndex] = updatedTask;

        // Save to history
        saveToHistory();

        // Update UI
        render.renderTaskList(state.tasks, state.currentFilter);
        render.showFormFeedback('✅ Task updated successfully!', 'success');

    } catch (error) {
        console.error('❌ Error updating task text:', error);
        render.showFormFeedback('Failed to update task', 'error');
    }
}

/**
 * Handle deleting a task
 */
async function handleDeleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
        console.log('🗑️ Deleting task via API...');
        console.log('Task ID:', taskId);

        // Call API to delete
        await storage.deleteTaskOnAPI(taskId);

        console.log('✅ Task deleted on API:', taskId);

        // Remove from local state
        state.tasks = state.tasks.filter(t => t.id !== taskId);

        // Save to history
        saveToHistory();

        // Update UI
        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();
        render.showFormFeedback('✅ Task deleted successfully!', 'success');

    } catch (error) {
        console.error('❌ Error deleting task:', error);
        render.showFormFeedback('Failed to delete task', 'error');
    }
}

/**
 * Handle clearing all completed tasks
 */
async function handleClearCompleted() {
    const completedCount = state.tasks.filter(t => t.completed).length;

    if (completedCount === 0) {
        render.showFormFeedback('No completed tasks to clear', 'info');
        return;
    }

    if (!confirm(`Delete ${completedCount} completed task(s)?`)) return;

    try {
        console.log('🗑️ Deleting all completed tasks via API...');

        // Get all completed task IDs
        const completedTasks = state.tasks.filter(t => t.completed);

        // Delete each one
        for (const task of completedTasks) {
            await storage.deleteTaskOnAPI(task.id);
            console.log(`✅ Deleted completed task: ${task.id}`);
        }

        console.log(`✅ Deleted ${completedCount} completed tasks total`);

        // Update local state
        state.tasks = state.tasks.filter(t => !t.completed);

        // Save to history
        saveToHistory();

        // Update UI
        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();
        render.showFormFeedback(`✅ ${completedCount} completed task(s) deleted!`, 'success');

    } catch (error) {
        console.error('❌ Error clearing completed tasks:', error);
        render.showFormFeedback('Failed to clear completed tasks', 'error');
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// FILTER HANDLERS
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle filter button clicks
 */
function handleFilterChange(e) {
    const filterType = e.target.dataset.filter;

    if (!filterType) return;

    // Update active button
    filterButtons.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    // Update filter state
    state.currentFilter = filterType;

    console.log(`🔍 Filter changed to: ${filterType}`);

    // Re-render list
    render.renderTaskList(state.tasks, state.currentFilter);
}

// ═════════════════════════════════════════════════════════════════════════════
// STATISTICS
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Update statistics display
 */
function updateStats() {
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.completed).length;
    const activeTasks = totalTasks - completedTasks;

    // Update stats in UI
    const statElements = {
        total: document.querySelector('[data-stat="total"]'),
        active: document.querySelector('[data-stat="active"]'),
        completed: document.querySelector('[data-stat="completed"]')
    };

    if (statElements.total) statElements.total.textContent = totalTasks;
    if (statElements.active) statElements.active.textContent = activeTasks;
    if (statElements.completed) statElements.completed.textContent = completedTasks;

    console.log(`📊 Stats Updated - Total: ${totalTasks}, Active: ${activeTasks}, Completed: ${completedTasks}`);
}

// ═════════════════════════════════════════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle keyboard shortcuts
 */
function handleKeyboardShortcuts(e) {
    // Ctrl+K / Cmd+K - Focus input
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        taskInput.focus();
        console.log('⌨️ Keyboard shortcut: Focus input (Ctrl+K)');
    }

    // Ctrl+Z / Cmd+Z - Undo
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undo();
    }

    // Ctrl+Shift+D / Cmd+Shift+D - Delete all
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        deleteAllTasks();
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// UNDO FUNCTIONALITY
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Save current state to history
 */
function saveToHistory() {
    if (state.history.length >= 50) {
        state.history.shift(); // Remove oldest
    }
    state.history.push(JSON.parse(JSON.stringify(state.tasks)));
    console.log('💾 State saved to history');
}

/**
 * Undo last action
 */
function undo() {
    if (state.history.length === 0) {
        render.showFormFeedback('Nothing to undo', 'info');
        return;
    }

    state.tasks = state.history.pop();
    render.renderTaskList(state.tasks, state.currentFilter);
    updateStats();
    render.showFormFeedback('↩️ Action undone', 'success');
    console.log('↩️ Undo executed');
}

/**
 * Delete all tasks
 */
async function deleteAllTasks() {
    if (state.tasks.length === 0) {
        render.showFormFeedback('No tasks to delete', 'info');
        return;
    }

    if (!confirm(`Delete all ${state.tasks.length} tasks?`)) return;

    try {
        console.log('🗑️ Deleting ALL tasks via API...');

        // Delete each task from API
        for (const task of state.tasks) {
            await storage.deleteTaskOnAPI(task.id);
            console.log(`✅ Deleted task: ${task.id}`);
        }

        console.log('✅ All tasks deleted');

        state.tasks = [];
        saveToHistory();

        render.renderTaskList(state.tasks, state.currentFilter);
        updateStats();
        render.showFormFeedback('All tasks deleted!', 'success');

    } catch (error) {
        console.error('❌ Error deleting all tasks:', error);
        render.showFormFeedback('Failed to delete all tasks', 'error');
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// THEME HANDLING
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Handle theme toggle
 */
function handleThemeToggle() {
    const htmlElement = document.documentElement;
    const isDark = htmlElement.classList.toggle('dark-mode');

    // Save preference
    localStorage.setItem('theme-preference', isDark ? 'dark' : 'light');

    console.log(`🌙 Theme toggled to: ${isDark ? 'dark' : 'light'} mode`);
}

/**
 * Load saved theme preference
 */
function loadTheme() {
    const saved = localStorage.getItem('theme-preference');
    const isDark = saved === 'dark';

    if (isDark) {
        document.documentElement.classList.add('dark-mode');
        console.log('🌙 Dark mode loaded from preferences');
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// PUBLIC API (Testing & Console Access)
// ═════════════════════════════════════════════════════════════════════════════

window.TaskFlow = {
    getTasks: () => {
        console.log('📋 All tasks:', state.tasks);
        return state.tasks;
    },

    getFilter: () => state.currentFilter,
    
    addTask: async (text) => {
        taskInput.value = text;
        await handleAddTask({ preventDefault: () => {} });
    },
    
    deleteTask: async (id) => {
        await handleDeleteTask(id);
    },
    
    toggleTask: async (id) => {
        const task = state.tasks.find(t => t.id === id);
        if (task) {
            await storage.updateTaskOnAPI(id, { completed: !task.completed });
            state.tasks = state.tasks.map(t => 
                t.id === id ? { ...t, completed: !t.completed } : t
            );
            render.renderTaskList(state.tasks, state.currentFilter);
            updateStats();
        }
    },
    
    filterTasks: (type) => {
        state.currentFilter = type;
        render.renderTaskList(state.tasks, state.currentFilter);
        console.log(`🔍 Filtered to: ${type}`);
    },
    
    clearAllTasks: () => deleteAllTasks(),
    
    exportTasks: () => {
        const json = JSON.stringify(state.tasks, null, 2);
        console.log('📤 Exported tasks:', json);
        return json;
    },
    
    getStats: () => {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.completed).length;
        const active = total - completed;
        const stats = { total, active, completed };
        console.log('📊 Statistics:', stats);
        return stats;
    },
    
    undo: () => undo(),
    
    getPerformanceMetrics: () => {
        const metrics = {
            tasksCount: state.tasks.length,
            filterActive: state.currentFilter,
            historySize: state.history.length,
            timestamp: new Date().toISOString()
        };
        console.log('⚡ Performance metrics:', metrics);
        return metrics;
    }
};

console.log('%c🚀 TaskFlow Lite v2.0 Ready!', 'color: #6366f1; font-size: 16px; font-weight: bold;');
console.log('%c✅ Backend API Connected!', 'color: #10b981; font-weight: bold;');
console.log('%cAvailable Commands:', 'color: #f59e0b; font-weight: bold;');
console.log('  🔵 TaskFlow.getTasks()');
console.log('  ➕ TaskFlow.addTask("text")');
console.log('  ❌ TaskFlow.deleteTask(id)');
console.log('  ✔️ TaskFlow.toggleTask(id)');
console.log('  📊 TaskFlow.getStats()');
console.log('  📤 TaskFlow.exportTasks()');
console.log('  ↩️ TaskFlow.undo()');
console.log('  🗑️ TaskFlow.clearAllTasks()');
console.log('  🔍 TaskFlow.filterTasks("all|active|completed")');
console.log('%c💡 Tip: Open the Console to see API requests and responses!', 'color: #3b82f6; font-style: italic;');

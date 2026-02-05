/**
 * Storage Module
 * Handles all localStorage operations for task persistence
 */

const STORAGE_KEY = 'taskflow_tasks';
const BACKUP_KEY = 'taskflow_backup';

/**
 * Save tasks to localStorage
 * @param {Array} tasks - Array of task objects
 * @returns {boolean} - Success status
 */
export const saveTasks = (tasks) => {
    try {
        // Create backup before saving
        const current = localStorage.getItem(STORAGE_KEY);
        if (current) {
            localStorage.setItem(BACKUP_KEY, current);
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        console.log(`✓ Saved ${tasks.length} tasks`);
        return true;
    } catch (error) {
        console.error('✗ Save error:', error);
        return false;
    }
};

/**
 * Load tasks from localStorage
 * @returns {Array} - Array of tasks or empty array
 */
export const loadTasks = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error('✗ Load error:', error);
        console.log('Attempting to restore from backup...');
        
        try {
            const backup = localStorage.getItem(BACKUP_KEY);
            return backup ? JSON.parse(backup) : [];
        } catch {
            return [];
        }
    }
};

/**
 * Clear all tasks
 * @returns {boolean} - Success status
 */
export const clearTasks = () => {
    try {
        localStorage.removeItem(STORAGE_KEY);
        console.log('✓ Tasks cleared');
        return true;
    } catch (error) {
        console.error('✗ Clear error:', error);
        return false;
    }
};

/**
 * Get storage statistics
 * @returns {Object} - Storage info
 */
export const getStorageStats = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const sizeInBytes = new Blob([stored || '']).size;
        const tasks = stored ? JSON.parse(stored) : [];

        return {
            taskCount: tasks.length,
            sizeInBytes,
            sizeInKB: (sizeInBytes / 1024).toFixed(2),
            percentUsed: ((sizeInBytes / (5 * 1024 * 1024)) * 100).toFixed(2)
        };
    } catch (error) {
        console.error('✗ Stats error:', error);
        return { taskCount: 0, sizeInBytes: 0, sizeInKB: 0, percentUsed: 0 };
    }
};

/**
 * Export tasks as JSON file
 * @param {Array} tasks - Tasks to export
 */
export const exportTasksAsJSON = (tasks) => {
    try {
        const json = JSON.stringify(tasks, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        console.log('✓ Tasks exported');
        return true;
    } catch (error) {
        console.error('✗ Export error:', error);
        return false;
    }
};

/**
 * Import tasks from JSON
 * @param {string} jsonString - JSON string to import
 * @returns {Array|null} - Parsed tasks or null
 */
export const importTasksFromJSON = (jsonString) => {
    try {
        const tasks = JSON.parse(jsonString);
        if (!Array.isArray(tasks)) {
            throw new Error('Invalid format: tasks must be an array');
        }

        // Validate structure
        const validTasks = tasks.filter(task =>
            typeof task === 'object' &&
            typeof task.id === 'number' &&
            typeof task.text === 'string' &&
            typeof task.completed === 'boolean'
        );

        console.log(`✓ Imported ${validTasks.length} valid tasks`);
        return validTasks;
    } catch (error) {
        console.error('✗ Import error:', error);
        return null;
    }
};

/**
 * Restore from backup
 * @returns {Array|null} - Restored tasks or null
 */
export const restoreFromBackup = () => {
    try {
        const backup = localStorage.getItem(BACKUP_KEY);
        if (!backup) {
            console.warn('✗ No backup available');
            return null;
        }

        const tasks = JSON.parse(backup);
        saveTasks(tasks);
        console.log(`✓ Restored ${tasks.length} tasks from backup`);
        return tasks;
    } catch (error) {
        console.error('✗ Restore error:', error);
        return null;
    }
};

/**
 * Clear all storage
 */
export const clearAllStorage = () => {
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(BACKUP_KEY);
        console.log('✓ All storage cleared');
        return true;
    } catch (error) {
        console.error('✗ Clear all error:', error);
        return false;
    }
};
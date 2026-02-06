/**
 * ╔════════════════════════════════════════════════════════════════════════════╗
 * ║                    TaskFlow Lite - Storage Module (v2.0)                   ║
 * ║                    Connected to Backend API                                ║
 * ╚════════════════════════════════════════════════════════════════════════════╝
 */

const API_URL = 'http://localhost:5000/api/v1';

console.log('🔌 Storage module loaded');
console.log(`📡 API URL: ${API_URL}`);

// ═════════════════════════════════════════════════════════════════════════════
// LOAD ALL TASKS FROM API
// ═════════════════════════════════════════════════════════════════════════════

export async function loadTasks() {
    try {
        console.log('📥 Loading tasks from API...');
        
        const response = await fetch(`${API_URL}/tasks`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log(`✅ Loaded ${data.count || data.data?.length || 0} tasks`);
        console.log('📋 Tasks:', data.data);
        
        return data.data || [];
    } catch (error) {
        console.error('❌ Error loading tasks:', error.message);
        return [];
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// CREATE NEW TASK ON API
// ═════════════════════════════════════════════════════════════════════════════

export async function createTaskOnAPI(text) {
    try {
        console.log('📤 Creating task:', text);
        
        const response = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                text: text.trim(),
                completed: false
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log('✅ Task created:', data.data);
        
        return data.data;
    } catch (error) {
        console.error('❌ Error creating task:', error.message);
        throw error;
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// UPDATE TASK ON API
// ═════════════════════════════════════════════════════════════════════════════

export async function updateTaskOnAPI(id, updates) {
    try {
        console.log('✏️ Updating task:', id, updates);
        
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updates)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log('✅ Task updated:', data.data);
        
        return data.data;
    } catch (error) {
        console.error('❌ Error updating task:', error.message);
        throw error;
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// DELETE TASK ON API
// ═════════════════════════════════════════════════════════════════════════════

export async function deleteTaskOnAPI(id) {
    try {
        console.log('🗑️ Deleting task:', id);
        
        const response = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP ${response.status}`);
        }

        console.log('✅ Task deleted:', id);
        return true;
    } catch (error) {
        console.error('❌ Error deleting task:', error.message);
        throw error;
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// PLACEHOLDER FUNCTIONS (for backward compatibility)
// ═════════════════════════════════════════════════════════════════════════════

export async function saveTasks(tasks) {
    // No longer needed - API saves automatically
    console.log('✅ Tasks synced with API');
    return true;
}

export async function clearTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks/all`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to clear');
        console.log('✅ All tasks cleared');
        return true;
    } catch (error) {
        console.error('❌ Error clearing tasks:', error.message);
        return false;
    }
}
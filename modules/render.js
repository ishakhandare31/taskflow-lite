/**
 * ╔════════════════════════════════════════════════════════════════════════════╗
 * ║                    TaskFlow Lite - Render Module                          ║
 * ║                         UI Rendering Functions                            ║
 * ╚════════════════════════════════════════════════════════════════════════════╝
 */

// ═════════════════════════════════════════════════════════════════════════════
// RENDER TASK LIST
// ═════════════════════════════════════════════════════════════════════════════

export function renderTaskList(tasks, filter = 'all') {
    const taskList = document.querySelector('.task-list');
    
    if (!taskList) {
        console.error('❌ Task list element not found');
        return;
    }

    // Ensure tasks is an array
    if (!Array.isArray(tasks)) {
        console.error('❌ Tasks is not an array:', tasks);
        taskList.innerHTML = '<div class="empty-state">Error loading tasks</div>';
        return;
    }

    // Clear previous tasks
    taskList.innerHTML = '';

    // Filter tasks
    let filteredTasks = tasks;
    if (filter === 'active') {
        filteredTasks = tasks.filter(task => !task.completed);
    } else if (filter === 'completed') {
        filteredTasks = tasks.filter(task => task.completed);
    }

    // If no tasks, show empty state
    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <p>✨ No tasks yet. Add one to get started!</p>
            </div>
        `;
        return;
    }

    // Render each task
    filteredTasks.forEach(task => {
        const taskElement = createTaskElement(task);
        taskList.appendChild(taskElement);
    });

    console.log(`✅ Rendered ${filteredTasks.length} tasks (filter: ${filter})`);
}

// ═════════════════════════════════════════════════════════════════════════════
// CREATE TASK ELEMENT
// ═════════════════════════════════════════════════════════════════════════════

function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
        <div class="task-content">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                aria-label="Toggle task completion"
            >
            <span class="task-text">${escapeHtml(task.text)}</span>
        </div>
        <div class="task-actions">
            <button class="edit-btn" title="Edit task" aria-label="Edit task">✏️</button>
            <button class="delete-btn" title="Delete task" aria-label="Delete task">🗑️</button>
        </div>
    `;

    return li;
}

// ═════════════════════════════════════════════════════════════════════════════
// ESCAPE HTML (Prevent XSS)
// ═════════════════════════════════════════════════════════════════════════════

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ═════════════════════════════════════════════════════════════════════════════
// SHOW FORM FEEDBACK
// ═════════════════════════════════════════════════════════════════════════════

export function showFormFeedback(message, type = 'info') {
    const feedback = document.querySelector('.form-feedback');
    
    if (!feedback) {
        console.warn('Form feedback element not found');
        return;
    }

    // Set message and type
    feedback.textContent = message;
    feedback.className = `form-feedback show ${type}`;

    // Log to console
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    console.log(`${icons[type]} ${message}`);

    // Auto-hide after 3 seconds
    setTimeout(() => {
        feedback.classList.remove('show');
    }, 3000);
}

// ═════════════════════════════════════════════════════════════════════════════
// SHOW NOTIFICATION (Alternative to feedback)
// ═════════════════════════════════════════════════════════════════════════════

export function showNotification(message, type = 'info') {
    showFormFeedback(message, type);
}

// ═════════════════════════════════════════════════════════════════════════════
// HIGHLIGHT TASK
// ═════════════════════════════════════════════════════════════════════════════

export function highlightTask(taskId) {
    const taskElement = document.querySelector(`[data-id="${taskId}"]`);
    
    if (taskElement) {
        taskElement.classList.add('highlight');
        setTimeout(() => {
            taskElement.classList.remove('highlight');
        }, 1000);
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// SCROLL TO TASK
// ═════════════════════════════════════════════════════════════════════════════

export function scrollToTask(taskId) {
    const taskElement = document.querySelector(`[data-id="${taskId}"]`);
    
    if (taskElement) {
        taskElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// DISABLE FORM
// ═════════════════════════════════════════════════════════════════════════════

export function disableForm(isDisabled = true) {
    const taskForm = document.querySelector('.task-form');
    const taskInput = document.querySelector('.task-input');
    const addTaskBtn = document.querySelector('.btn-primary');

    if (taskForm) taskForm.style.opacity = isDisabled ? 0.6 : 1;
    if (taskInput) taskInput.disabled = isDisabled;
    if (addTaskBtn) addTaskBtn.disabled = isDisabled;
}

// ═════════════════════════════════════════════════════════════════════════════
// SET LOADING STATE
// ═════════════════════════════════════════════════════════════════════════════

export function setLoadingState(isLoading = true) {
    const addTaskBtn = document.querySelector('.btn-primary');
    
    if (addTaskBtn) {
        if (isLoading) {
            addTaskBtn.textContent = '⏳ Adding...';
            addTaskBtn.disabled = true;
        } else {
            addTaskBtn.textContent = 'Add Task ➕';
            addTaskBtn.disabled = false;
        }
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// UPDATE STAT CARD
// ═════════════════════════════════════════════════════════════════════════════

export function updateStatCard(statName, value) {
    const statElement = document.querySelector(`[data-stat="${statName}"]`);
    
    if (statElement) {
        statElement.textContent = value;
        statElement.classList.add('pulse');
        setTimeout(() => {
            statElement.classList.remove('pulse');
        }, 300);
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// CLEAR TASK INPUT
// ═════════════════════════════════════════════════════════════════════════════

export function clearTaskInput() {
    const taskInput = document.querySelector('.task-input');
    if (taskInput) {
        taskInput.value = '';
        taskInput.focus();
    }
}

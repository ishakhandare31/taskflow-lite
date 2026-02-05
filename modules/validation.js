/**
 * Validation Module
 * Input validation, security, and data sanitization
 */

const VALIDATION_CONFIG = {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100,
    MAX_TITLE_LENGTH: 50
};

/**
 * Validate task input
 * @param {string} text - Task text
 * @returns {Object} - Validation result
 */
export const validateTaskInput = (text) => {
    if (!text || typeof text !== 'string') {
        return {
            isValid: false,
            message: 'Task cannot be empty'
        };
    }

    const trimmed = text.trim();

    if (trimmed.length < VALIDATION_CONFIG.MIN_LENGTH) {
        return {
            isValid: false,
            message: 'Task cannot be empty'
        };
    }

    if (trimmed.length > VALIDATION_CONFIG.MAX_LENGTH) {
        return {
            isValid: false,
            message: `Task must be ${VALIDATION_CONFIG.MAX_LENGTH} characters or less`
        };
    }

    return {
        isValid: true,
        message: ''
    };
};

/**
 * Validate single task object
 * @param {Object} task - Task object
 * @returns {boolean} - Valid status
 */
export const isValidTask = (task) => {
    if (!task || typeof task !== 'object') {
        return false;
    }

    return (
        typeof task.id === 'number' &&
        task.id > 0 &&
        typeof task.text === 'string' &&
        task.text.trim().length > 0 &&
        typeof task.completed === 'boolean'
    );
};

/**
 * Escape HTML to prevent XSS attacks
 * @param {string} str - String to escape
 * @returns {string} - Escaped string
 */
export const escapeHTML = (str) => {
    if (typeof str !== 'string') {
        return '';
    }

    const htmlEscapeMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '/': '&#x2F;',
        '`': '&#x60;',
        '=': '&#x3D;'
    };

    return str.replace(/[&<>"'`=/]/g, (char) => htmlEscapeMap[char] || char);
};

/**
 * Check for duplicate tasks
 * @param {string} text - Task text
 * @param {Array} tasks - Existing tasks
 * @returns {boolean} - Duplicate exists
 */
export const isDuplicateTask = (text, tasks) => {
    const normalized = text.trim().toLowerCase();
    return tasks.some(task =>
        task.text.trim().toLowerCase() === normalized
    );
};

/**
 * Validate task array
 * @param {Array} tasks - Array of tasks
 * @returns {boolean} - Valid array
 */
export const isValidTaskArray = (tasks) => {
    if (!Array.isArray(tasks)) {
        return false;
    }

    return tasks.every(task => isValidTask(task));
};

/**
 * Get validation error
 * @param {string} input - User input
 * @param {Array} existingTasks - Existing tasks
 * @returns {Object} - Validation result
 */
export const getValidationError = (input, existingTasks = []) => {
    const validation = validateTaskInput(input);

    if (!validation.isValid) {
        return {
            hasError: true,
            message: validation.message,
            type: 'error'
        };
    }

    if (isDuplicateTask(input, existingTasks)) {
        return {
            hasError: true,
            message: 'This task already exists',
            type: 'warning'
        };
    }

    return {
        hasError: false,
        message: '',
        type: ''
    };
};

/**
 * Clean and normalize task text
 * @param {string} text - Raw text
 * @returns {string} - Cleaned text
 */
export const cleanTaskText = (text) => {
    if (typeof text !== 'string') {
        return '';
    }

    return text
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[<>]/g, '')
        .substring(0, VALIDATION_CONFIG.MAX_LENGTH);
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - Valid email
 */
export const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

/**
 * Validate URL format
 * @param {string} url - URL to validate
 * @returns {boolean} - Valid URL
 */
export const isValidURL = (url) => {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
};

/**
 * Get validation limits
 * @returns {Object} - Validation config
 */
export const getValidationLimits = () => {
    return VALIDATION_CONFIG;
};

/**
 * Sanitize user input
 * @param {string} input - Raw input
 * @returns {string} - Sanitized input
 */
export const sanitizeInput = (input) => {
    return escapeHTML(cleanTaskText(input));
};

/**
 * Validate password strength (for future use)
 * @param {string} password - Password to validate
 * @returns {Object} - Strength analysis
 */
export const validatePasswordStrength = (password) => {
    const checks = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        numbers: /\d/.test(password),
        special: /[!@#$%^&*]/.test(password)
    };

    const strength = Object.values(checks).filter(Boolean).length;

    return {
        strength: strength,
        passed: checks,
        feedback: getPasswordFeedback(strength)
    };
};

/**
 * Get password feedback
 * @param {number} strength - Strength level
 * @returns {string} - Feedback message
 */
function getPasswordFeedback(strength) {
    const messages = {
        0: 'Very weak',
        1: 'Weak',
        2: 'Fair',
        3: 'Good',
        4: 'Strong',
        5: 'Very strong'
    };
    return messages[strength] || 'Unknown';
}
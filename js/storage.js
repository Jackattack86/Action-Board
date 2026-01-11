// ========================================
// Local Storage Utilities
// ========================================

// Storage keys
const STORAGE_KEYS = {
    PROFILES: 'actionboard_profiles',
    TASKS: 'actionboard_tasks',
    CURRENT_PROFILE: 'actionboard_currentProfile',
    SETTINGS: 'actionboard_settings'
};

/**
 * Storage Manager class for handling local storage operations
 */
class StorageManager {
    /**
     * Get data from local storage
     * @param {string} key - Storage key
     * @param {*} defaultValue - Default value if key doesn't exist
     * @returns {*} Stored data or default value
     */
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error(`Error getting ${key} from storage:`, error);
            return defaultValue;
        }
    }

    /**
     * Set data in local storage
     * @param {string} key - Storage key
     * @param {*} value - Value to store
     * @returns {boolean} True if successful
     */
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Error setting ${key} in storage:`, error);
            return false;
        }
    }

    /**
     * Remove data from local storage
     * @param {string} key - Storage key
     * @returns {boolean} True if successful
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error(`Error removing ${key} from storage:`, error);
            return false;
        }
    }

    /**
     * Clear all data from local storage
     * @returns {boolean} True if successful
     */
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Error clearing storage:', error);
            return false;
        }
    }

    /**
     * Get all profiles
     * @returns {Array} Array of profile objects
     */
    getProfiles() {
        return this.get(STORAGE_KEYS.PROFILES, []);
    }

    /**
     * Save profiles
     * @param {Array} profiles - Array of profile objects
     * @returns {boolean} True if successful
     */
    saveProfiles(profiles) {
        return this.set(STORAGE_KEYS.PROFILES, profiles);
    }

    /**
     * Get all tasks
     * @returns {Array} Array of task objects
     */
    getTasks() {
        return this.get(STORAGE_KEYS.TASKS, []);
    }

    /**
     * Save tasks
     * @param {Array} tasks - Array of task objects
     * @returns {boolean} True if successful
     */
    saveTasks(tasks) {
        return this.set(STORAGE_KEYS.TASKS, tasks);
    }

    /**
     * Get current profile ID
     * @returns {string|null} Current profile ID or null
     */
    getCurrentProfileId() {
        return this.get(STORAGE_KEYS.CURRENT_PROFILE, null);
    }

    /**
     * Set current profile ID
     * @param {string|null} profileId - Profile ID or null
     * @returns {boolean} True if successful
     */
    setCurrentProfileId(profileId) {
        return this.set(STORAGE_KEYS.CURRENT_PROFILE, profileId);
    }

    /**
     * Get application settings
     * @returns {Object} Settings object
     */
    getSettings() {
        return this.get(STORAGE_KEYS.SETTINGS, {});
    }

    /**
     * Save application settings
     * @param {Object} settings - Settings object
     * @returns {boolean} True if successful
     */
    saveSettings(settings) {
        return this.set(STORAGE_KEYS.SETTINGS, settings);
    }

    /**
     * Add a profile
     * @param {Object} profile - Profile object
     * @returns {boolean} True if successful
     */
    addProfile(profile) {
        const profiles = this.getProfiles();
        profiles.push(profile);
        return this.saveProfiles(profiles);
    }

    /**
     * Update a profile
     * @param {Object} profile - Updated profile object
     * @returns {boolean} True if successful
     */
    updateProfile(profile) {
        const profiles = this.getProfiles();
        const index = profiles.findIndex(p => p.id === profile.id);
        if (index !== -1) {
            profiles[index] = profile;
            return this.saveProfiles(profiles);
        }
        return false;
    }

    /**
     * Delete a profile
     * @param {string} profileId - Profile ID to delete
     * @returns {boolean} True if successful
     */
    deleteProfile(profileId) {
        const profiles = this.getProfiles();
        const filtered = profiles.filter(p => p.id !== profileId);
        
        // Also delete all tasks associated with this profile
        const tasks = this.getTasks();
        const filteredTasks = tasks.filter(t => t.profileId !== profileId);
        
        return this.saveProfiles(filtered) && this.saveTasks(filteredTasks);
    }

    /**
     * Get a profile by ID
     * @param {string} profileId - Profile ID
     * @returns {Object|null} Profile object or null
     */
    getProfileById(profileId) {
        const profiles = this.getProfiles();
        return profiles.find(p => p.id === profileId) || null;
    }

    /**
     * Add a task
     * @param {Object} task - Task object
     * @returns {boolean} True if successful
     */
    addTask(task) {
        const tasks = this.getTasks();
        tasks.push(task);
        return this.saveTasks(tasks);
    }

    /**
     * Update a task
     * @param {Object} task - Updated task object
     * @returns {boolean} True if successful
     */
    updateTask(task) {
        const tasks = this.getTasks();
        const index = tasks.findIndex(t => t.id === task.id);
        if (index !== -1) {
            tasks[index] = task;
            return this.saveTasks(tasks);
        }
        return false;
    }

    /**
     * Delete a task
     * @param {string} taskId - Task ID to delete
     * @returns {boolean} True if successful
     */
    deleteTask(taskId) {
        const tasks = this.getTasks();
        const filtered = tasks.filter(t => t.id !== taskId);
        return this.saveTasks(filtered);
    }

    /**
     * Get tasks for a specific profile
     * @param {string} profileId - Profile ID
     * @returns {Array} Array of task objects
     */
    getTasksByProfile(profileId) {
        const tasks = this.getTasks();
        return tasks.filter(t => t.profileId === profileId);
    }

    /**
     * Get a task by ID
     * @param {string} taskId - Task ID
     * @returns {Object|null} Task object or null
     */
    getTaskById(taskId) {
        const tasks = this.getTasks();
        return tasks.find(t => t.id === taskId) || null;
    }

    /**
     * Get next order value for a new task in a column
     * @param {string} profileId - Profile ID
     * @param {string} status - Task status ('todo', 'doing', or 'done')
     * @returns {number} Next order value
     */
    getNextOrder(profileId, status) {
        const tasks = this.getTasksByProfile(profileId)
            .filter(t => t.status === status);
        const maxOrder = tasks.reduce((max, t) => Math.max(max, t.order || 0), 0);
        return maxOrder + 1000;
    }

    /**
     * Export all data
     * @returns {Object} All application data
     */
    exportData() {
        return {
            profiles: this.getProfiles(),
            tasks: this.getTasks(),
            currentProfileId: this.getCurrentProfileId(),
            settings: this.getSettings(),
            exportedAt: getCurrentTimestamp(),
            version: '1.0'
        };
    }

    /**
     * Import data
     * @param {Object} data - Data to import
     * @returns {boolean} True if successful
     */
    importData(data) {
        try {
            if (data.profiles) {
                this.saveProfiles(data.profiles);
            }
            if (data.tasks) {
                this.saveTasks(data.tasks);
            }
            if (data.currentProfileId !== undefined) {
                this.setCurrentProfileId(data.currentProfileId);
            }
            if (data.settings) {
                this.saveSettings(data.settings);
            }
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    /**
     * Get storage usage
     * @returns {Object} Storage usage information
     */
    getStorageUsage() {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                total += localStorage[key].length;
            }
        }
        return {
            used: total,
            usedKB: (total / 1024).toFixed(2),
            usedMB: (total / (1024 * 1024)).toFixed(2)
        };
    }
}

// Create global storage manager instance
const storage = new StorageManager();

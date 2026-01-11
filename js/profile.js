// ========================================
// Profile Management
// ========================================

/**
 * Profile Manager class for handling user profiles
 */
class ProfileManager {
    constructor() {
        this.currentProfile = null;
        this.profiles = [];
        this.init();
    }

    /**
     * Initialize profile manager
     */
    init() {
        this.loadProfiles();
        this.loadCurrentProfile();
        this.bindEvents();
        this.updateUI();
    }

    /**
     * Load all profiles from storage
     */
    loadProfiles() {
        this.profiles = storage.getProfiles();
    }

    /**
     * Load current profile from storage
     */
    loadCurrentProfile() {
        const currentProfileId = storage.getCurrentProfileId();
        if (currentProfileId) {
            this.currentProfile = storage.getProfileById(currentProfileId);
        }
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Profile button
        document.getElementById('profileBtn').addEventListener('click', () => {
            this.openProfileModal();
        });

        // Create profile button
        document.getElementById('createProfileBtn').addEventListener('click', () => {
            this.createProfile();
        });

        // Profile name input (Enter key)
        document.getElementById('newProfileName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.createProfile();
            }
        });

        // Close profile modal
        document.getElementById('closeProfileModal').addEventListener('click', () => {
            this.closeProfileModal();
        });

        // Modal overlay click
        document.querySelector('#profileModal .modal-overlay').addEventListener('click', () => {
            this.closeProfileModal();
        });
    }

    /**
     * Update UI with current profile
     */
    updateUI() {
        const profileNameEl = document.getElementById('currentProfileName');
        if (this.currentProfile) {
            profileNameEl.textContent = this.currentProfile.name;
        } else {
            profileNameEl.textContent = 'No profile selected';
        }
    }

    /**
     * Open profile modal
     */
    openProfileModal() {
        const modal = document.getElementById('profileModal');
        modal.classList.remove('hidden');
        this.renderProfileList();
        document.getElementById('newProfileName').focus();
    }

    /**
     * Close profile modal
     */
    closeProfileModal() {
        const modal = document.getElementById('profileModal');
        modal.classList.add('hidden');
        document.getElementById('newProfileName').value = '';
    }

    /**
     * Create a new profile
     */
    createProfile() {
        const nameInput = document.getElementById('newProfileName');
        const name = nameInput.value.trim();

        if (!name) {
            showToast('Please enter a profile name', 'error');
            return;
        }

        // Check for duplicate names
        if (this.profiles.some(p => p.name.toLowerCase() === name.toLowerCase())) {
            showToast('A profile with this name already exists', 'error');
            return;
        }

        const profile = {
            id: generateId(),
            name: name,
            createdAt: getCurrentTimestamp(),
            lastModified: getCurrentTimestamp()
        };

        if (storage.addProfile(profile)) {
            this.profiles.push(profile);
            this.renderProfileList();
            nameInput.value = '';
            showToast('Profile created successfully', 'success');
        } else {
            showToast('Failed to create profile', 'error');
        }
    }

    /**
     * Select a profile as current
     * @param {string} profileId - Profile ID to select
     */
    selectProfile(profileId) {
        const profile = storage.getProfileById(profileId);
        if (profile) {
            this.currentProfile = profile;
            storage.setCurrentProfileId(profileId);
            this.updateUI();
            this.closeProfileModal();
            
            // Reload tasks for the new profile
            taskManager.loadTasks();
            showToast(`Switched to profile: ${profile.name}`, 'success');
        }
    }

    /**
     * Delete a profile
     * @param {string} profileId - Profile ID to delete
     */
    deleteProfile(profileId) {
        const profile = storage.getProfileById(profileId);
        if (!profile) return;

        // Show confirmation dialog
        showConfirm(
            'Delete Profile',
            `Are you sure you want to delete "${profile.name}"? This will also delete all tasks associated with this profile.`,
            () => {
                if (storage.deleteProfile(profileId)) {
                    this.profiles = this.profiles.filter(p => p.id !== profileId);
                    
                    // If deleting current profile, clear it
                    if (this.currentProfile && this.currentProfile.id === profileId) {
                        this.currentProfile = null;
                        storage.setCurrentProfileId(null);
                        this.updateUI();
                        taskManager.clearTasks();
                    }
                    
                    this.renderProfileList();
                    showToast('Profile deleted successfully', 'success');
                } else {
                    showToast('Failed to delete profile', 'error');
                }
            }
        );
    }

    /**
     * Render profile list in modal
     */
    renderProfileList() {
        const profileListEl = document.getElementById('profileList');
        profileListEl.innerHTML = '';

        if (this.profiles.length === 0) {
            profileListEl.innerHTML = `
                <div class="empty-state">
                    <p class="empty-state-text">No profiles yet</p>
                    <p class="empty-state-subtext">Create a profile to get started</p>
                </div>
            `;
            return;
        }

        this.profiles.forEach(profile => {
            const item = document.createElement('div');
            item.className = 'profile-item';
            if (this.currentProfile && this.currentProfile.id === profile.id) {
                item.classList.add('active');
            }

            const nameEl = document.createElement('span');
            nameEl.className = 'profile-item-name';
            nameEl.textContent = profile.name;

            const actionsEl = document.createElement('div');
            actionsEl.className = 'profile-item-actions';

            // Load button
            const loadBtn = document.createElement('button');
            loadBtn.className = 'btn btn-secondary';
            loadBtn.textContent = 'Load';
            loadBtn.addEventListener('click', () => {
                this.selectProfile(profile.id);
            });

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn btn-danger';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => {
                this.deleteProfile(profile.id);
            });

            actionsEl.appendChild(loadBtn);
            actionsEl.appendChild(deleteBtn);

            item.appendChild(nameEl);
            item.appendChild(actionsEl);

            profileListEl.appendChild(item);
        });
    }

    /**
     * Get current profile
     * @returns {Object|null} Current profile or null
     */
    getCurrentProfile() {
        return this.currentProfile;
    }

    /**
     * Check if a profile is selected
     * @returns {boolean} True if a profile is selected
     */
    hasCurrentProfile() {
        return this.currentProfile !== null;
    }

    /**
     * Update current profile's last modified timestamp
     */
    updateLastModified() {
        if (this.currentProfile) {
            this.currentProfile.lastModified = getCurrentTimestamp();
            storage.updateProfile(this.currentProfile);
        }
    }
}

// Create global profile manager instance
const profileManager = new ProfileManager();

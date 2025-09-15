document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('profile-form');
    const profileImage = document.getElementById('profile-image');
    const profileImageUpload = document.getElementById('profile-image-upload');
    const profileImageWrapper = document.querySelector('.profile-image-wrapper');
    const uploadPhotoBtn = document.getElementById('upload-photo-btn');
    const removePhotoBtn = document.getElementById('remove-photo-btn');
    const resetFormBtn = document.getElementById('reset-form');
    
    let newProfileImage = null;
    let originalFormData = {};

    // Load current user data from localStorage and populate form
    loadCurrentUserData();

    // Store original form data
    storeOriginalFormData();

    // Password strength validation
    const newPasswordInput = document.getElementById('new-password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    const passwordStrengthIndicator = document.getElementById('password-strength');
    const passwordRequirements = document.getElementById('password-requirements');
    const passwordMatchIndicator = document.getElementById('password-match');

    // Handle profile image upload
    uploadPhotoBtn.addEventListener('click', () => {
        profileImageUpload.click();
    });

    profileImageWrapper.addEventListener('click', () => {
        profileImageUpload.click();
    });

    profileImageUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                showMessage('Image size must be less than 5MB', 'error');
                return;
            }
            
            if (!file.type.startsWith('image/')) {
                showMessage('Please select a valid image file', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = function(e) {
                profileImage.src = e.target.result;
                newProfileImage = file;
                removePhotoBtn.style.display = 'inline-flex';
            };
            reader.readAsDataURL(file);
        }
    });

    // Handle drag and drop
    profileImageWrapper.addEventListener('dragover', (e) => {
        e.preventDefault();
        profileImageWrapper.classList.add('dragging');
    });

    profileImageWrapper.addEventListener('dragleave', () => {
        profileImageWrapper.classList.remove('dragging');
    });

    profileImageWrapper.addEventListener('drop', (e) => {
        e.preventDefault();
        profileImageWrapper.classList.remove('dragging');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                profileImageUpload.files = files;
                profileImageUpload.dispatchEvent(new Event('change'));
            } else {
                showMessage('Please drop a valid image file', 'error');
            }
        }
    });

    // Remove photo
    removePhotoBtn.addEventListener('click', () => {
        profileImage.src = '/static/img/default-avatar.svg';
        newProfileImage = 'remove';
        profileImageUpload.value = '';
        removePhotoBtn.style.display = 'none';
    });

    // Reset form
    resetFormBtn.addEventListener('click', () => {
        resetForm();
    });

    // Password strength validation
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function() {
            const password = this.value;
            if (password.length > 0) {
                showPasswordStrength(password);
                showPasswordRequirements(password);
                passwordStrengthIndicator.style.display = 'block';
                passwordRequirements.style.display = 'block';
            } else {
                passwordStrengthIndicator.style.display = 'none';
                passwordRequirements.style.display = 'none';
            }
            checkPasswordMatch();
        });
    }

    // Password confirmation validation
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', checkPasswordMatch);
    }

    // Password toggle functionality
    document.querySelectorAll('.password-toggle').forEach(toggle => {
        toggle.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            const targetInput = document.getElementById(targetId);
            const icon = this.querySelector('i');
            
            if (targetInput.type === 'password') {
                targetInput.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                targetInput.type = 'password';
                icon.className = 'fas fa-eye';
            }
        });
    });

    // Handle form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        const formData = new FormData();
        
        // Personal information
        const fullName = document.getElementById('full-name')?.value;
        if (fullName) formData.append('full_name', fullName);

        const phone = document.getElementById('phone')?.value;
        if (phone) formData.append('phone', phone);

        const address = document.getElementById('address')?.value;
        if (address) formData.append('address', address);


        
        // Only append username and email if user is not employee
        const usernameInput = document.getElementById('username');
        const emailInput = document.getElementById('email');
        
        if (usernameInput && !usernameInput.readOnly) {
            formData.append('username', usernameInput.value);
        }
        
        if (emailInput && !emailInput.readOnly) {
            formData.append('email', emailInput.value);
        }
        
        const currentPassword = document.getElementById('current-password')?.value;
        const newPassword = document.getElementById('new-password')?.value;
        const confirmPassword = document.getElementById('confirm-password')?.value;

        if (newPassword) {
            if (newPassword !== confirmPassword) {
                showMessage('New passwords do not match', 'error');
                return;
            }
            if (!currentPassword) {
                showMessage('Please enter your current password to change it', 'error');
                return;
            }
            formData.append('current_password', currentPassword);
            formData.append('new_password', newPassword);
        }

        if (newProfileImage) {
            if (newProfileImage === 'remove') {
                formData.append('remove_photo', 'true');
            } else {
                formData.append('profile_photo', newProfileImage);
            }
        }

        try {
            showLoading(true);
            
            // Use localStorage for demo
            if (window.demoStorage) {
                // Get current user (for demo, we'll use the admin user)
                const currentUser = window.demoStorage.getCurrentUser();
                if (!currentUser) {
                    throw new Error('No current user found');
                }
                
                // Build update data from form
                const updateData = {};
                
                console.log(formData);
                // Extract data from FormData
                for (let [key, value] of formData.entries()) {
                    if (key === 'profile_photo' || key === 'remove_photo') {
                        // Handle photo updates (simplified for demo)
                        if (key === 'remove_photo') {
                            updateData.profile_photo = null;
                        } else {
                            // For demo, store the actual image data as data URL
                            // This makes the demo more realistic
                            const currentImgSrc = document.getElementById('profile-image')?.src;
                            if (currentImgSrc && currentImgSrc.startsWith('data:')) {
                                // If it's already a data URL (from file upload), use it
                                updateData.profile_photo = currentImgSrc;
                            } else {
                                // Fallback to existing image or placeholder
                                updateData.profile_photo = currentImgSrc || `/static/uploads/profile_${currentUser.id}.jpg`;
                            }
                        }
                    } else if (key === 'current_password' || key === 'new_password') {
                        // Handle password updates (simplified for demo)
                        if (key === 'new_password') {
                            updateData.password_hash = '$2b$12$demo_hash_' + value;
                        }
                    } else {
                        updateData[key] = value;
                    }
                }
                
                // Update user in localStorage
                const result = window.demoStorage.updateUser(currentUser.id, updateData);
                
                if (!result) {
                    throw new Error('Failed to update profile');
                }
                
                console.log('Profile updated successfully:', result);
                
                // Reload current user data to show updated values
                loadCurrentUserData();
                
                // Update navbar profile image
                updateNavbarProfileImage();
                
                // Update stored original data after successful update
                storeOriginalFormData();
                
                showSuccessModal();
                
            } else {
                // Fallback to API
                const response = await fetch('/users/update_profile', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${getAuthToken()}`
                    },
                    body: formData
                });

                if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.detail || 'Failed to update profile');
                }

                const result = await response.json();
                
                // Reload current user data to show updated values
                loadCurrentUserData();
                
                // Update navbar profile image
                updateNavbarProfileImage();
                
                // Update stored original data after successful update
                storeOriginalFormData();
                
                showSuccessModal();
            }
            
            // Clear password fields
            if (document.getElementById('current-password')) document.getElementById('current-password').value = '';
            if (document.getElementById('new-password')) document.getElementById('new-password').value = '';
            if (document.getElementById('confirm-password')) document.getElementById('confirm-password').value = '';
            
            // Hide password indicators
            if (passwordStrengthIndicator) passwordStrengthIndicator.style.display = 'none';
            if (passwordRequirements) passwordRequirements.style.display = 'none';
            if (passwordMatchIndicator) passwordMatchIndicator.style.display = 'none';
            
            // Update stored data
            storeOriginalFormData();
            
        } catch (error) {
            console.error('Error updating profile:', error);
            showMessage(error.message || 'Failed to update profile', 'error');
        } finally {
            showLoading(false);
        }
    });

    // Success modal handlers
    document.getElementById('close-success-modal')?.addEventListener('click', closeSuccessModal);
    document.getElementById('close-success')?.addEventListener('click', closeSuccessModal);
    document.getElementById('success-modal')?.addEventListener('click', function(e) {
        if (e.target === this) closeSuccessModal();
    });

    function loadCurrentUserData() {
        // Load current user data from localStorage if available
        if (window.demoStorage) {
            const currentUser = window.demoStorage.getCurrentUser();
            if (currentUser) {
                console.log('Loading current user from localStorage:', currentUser);
                
                // Populate form fields with current user data
                const fullNameInput = document.getElementById('full-name');
                if (fullNameInput) fullNameInput.value = currentUser.full_name || '';
                
                const usernameInput = document.getElementById('username');
                if (usernameInput) usernameInput.value = currentUser.username || '';
                
                const emailInput = document.getElementById('email');
                if (emailInput) emailInput.value = currentUser.email || '';
                
                const phoneInput = document.getElementById('phone');
                if (phoneInput) phoneInput.value = currentUser.phone || '';
                
                const addressInput = document.getElementById('address');
                if (addressInput) addressInput.value = currentUser.address || '';
                
                // Update profile image
                const profileImg = document.getElementById('profile-image');
                if (profileImg) {
                    const imageUrl = currentUser.profile_photo || '/static/img/default-avatar.svg';
                    console.log('Setting profile image URL to:', imageUrl);
                    profileImg.src = imageUrl;
                    profileImg.alt = currentUser.username || 'Profile';
                    
                    // Add error handler to debug image loading issues
                    profileImg.onerror = function() {
                        console.error('Failed to load profile image:', imageUrl);
                        // Fallback to a basic data URL image if SVG fails
                        this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNTAiIGZpbGw9IiNlNWU3ZWIiLz48Y2lyY2xlIGN4PSI1MCIgY3k9IjM1IiByPSIxNSIgZmlsbD0iIzljYTNhZiIvPjxlbGxpcHNlIGN4PSI1MCIgY3k9Ijc1IiByeD0iMjAiIHJ5PSIxNSIgZmlsbD0iIzljYTNhZiIvPjwvc3ZnPg==';
                    };
                    
                    profileImg.onload = function() {
                        console.log('Profile image loaded successfully:', imageUrl);
                    };
                }
                
                // Show/hide remove photo button based on whether photo exists
                const removeBtn = document.getElementById('remove-photo-btn');
                if (removeBtn) {
                    removeBtn.style.display = currentUser.profile_photo ? 'inline-flex' : 'none';
                }
            }
        }
    }



    function storeOriginalFormData() {
        originalFormData = {
            fullName: document.getElementById('full-name')?.value || '',
            username: document.getElementById('username')?.value || '',
            email: document.getElementById('email')?.value || '',
            phone: document.getElementById('phone')?.value || '',
            address: document.getElementById('address')?.value || '',
            profileImageSrc: profileImage.src
        };
    }

    function resetForm() {
        // Reload current user data from localStorage to reset form
        loadCurrentUserData();
        
        // Reset password fields
        if (document.getElementById('current-password')) document.getElementById('current-password').value = '';
        if (document.getElementById('new-password')) document.getElementById('new-password').value = '';
        if (document.getElementById('confirm-password')) document.getElementById('confirm-password').value = '';
        
        // Reset file input and new profile image
        newProfileImage = null;
        profileImageUpload.value = '';
        
        // Hide indicators
        if (passwordStrengthIndicator) passwordStrengthIndicator.style.display = 'none';
        if (passwordRequirements) passwordRequirements.style.display = 'none';
        if (passwordMatchIndicator) passwordMatchIndicator.style.display = 'none';
        
        // Update stored original data
        storeOriginalFormData();
        
        showMessage('Form reset to current values', 'success');
    }

    function validateForm() {
        let isValid = true;
        const newPassword = document.getElementById('new-password')?.value;
        
        if (newPassword) {
            const strength = getPasswordStrength(newPassword);
            if (strength.score < 3) {
                showMessage('Password is too weak. Please choose a stronger password.', 'error');
                isValid = false;
            }
            
            const confirmPassword = document.getElementById('confirm-password')?.value;
            if (newPassword !== confirmPassword) {
                showMessage('Passwords do not match', 'error');
                isValid = false;
            }
        }
        
        return isValid;
    }

    function showPasswordStrength(password) {
        const strength = getPasswordStrength(password);
        const strengthFill = document.querySelector('.strength-fill');
        const strengthLevel = document.querySelector('.strength-level');
        
        strengthFill.className = `strength-fill ${strength.level}`;
        strengthLevel.textContent = strength.level.charAt(0).toUpperCase() + strength.level.slice(1);
        strengthLevel.className = `strength-level ${strength.level}`;
    }

    function showPasswordRequirements(password) {
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /\d/.test(password)
        };
        
        Object.keys(requirements).forEach(req => {
            const element = document.querySelector(`[data-requirement="${req}"]`);
            if (element) {
                if (requirements[req]) {
                    element.classList.add('met');
                } else {
                    element.classList.remove('met');
                }
            }
        });
    }

    function checkPasswordMatch() {
        const newPassword = document.getElementById('new-password')?.value;
        const confirmPassword = document.getElementById('confirm-password')?.value;
        
        if (confirmPassword.length > 0) {
            const matchText = passwordMatchIndicator.querySelector('.match-text');
            
            if (newPassword === confirmPassword) {
                passwordMatchIndicator.className = 'password-match-indicator match';
                matchText.innerHTML = '<i class="fas fa-check"></i> Passwords match';
            } else {
                passwordMatchIndicator.className = 'password-match-indicator no-match';
                matchText.innerHTML = '<i class="fas fa-times"></i> Passwords do not match';
            }
            passwordMatchIndicator.style.display = 'block';
        } else {
            passwordMatchIndicator.style.display = 'none';
        }
    }

    function getPasswordStrength(password) {
        let score = 0;
        
        if (password.length >= 8) score++;
        if (/[a-z]/.test(password)) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^a-zA-Z\d]/.test(password)) score++;
        
        const levels = ['weak', 'weak', 'fair', 'good', 'strong'];
        return {
            score: score,
            level: levels[Math.min(score, 4)]
        };
    }

    function showSuccessModal() {
        const modal = document.getElementById('success-modal');
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeSuccessModal() {
        const modal = document.getElementById('success-modal');
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    function showLoading(show) {
        const submitBtn = document.querySelector('button[type="submit"]');
        const resetBtn = document.getElementById('reset-form');
        
        if (show) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<div class="spinner"></div> Saving...';
            resetBtn.disabled = true;
            document.body.classList.add('profile-loading');
        } else {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
            resetBtn.disabled = false;
            document.body.classList.remove('profile-loading');
        }
    }
});

function getAuthToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'access_token') {
            return value;
        }
    }
    return null;
}

function showMessage(message, type) {
    // Create message element
    const alert = document.createElement('div');
    alert.className = `alert alert-${type === 'error' ? 'error' : 'success'}`;
    alert.innerHTML = `
        <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to message container
    const messageContainer = document.getElementById('message-container');
    if (messageContainer) {
        messageContainer.appendChild(alert);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }
} 
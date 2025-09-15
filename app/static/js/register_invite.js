document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registerForm');
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirm_password');
    
    // Password validation checks
    const checks = {
        length: str => str.length >= 8,
        letter: str => /[A-Za-z]/.test(str),
        number: str => /\d/.test(str),
        special: str => /[@$!%*#?&]/.test(str)
    };

    function updatePasswordStrength(password) {
        // Update each requirement check
        Object.keys(checks).forEach(check => {
            const element = document.getElementById(`${check}-check`);
            if (checks[check](password)) {
                element.classList.add('valid');
                element.classList.remove('invalid');
                element.querySelector('i').className = 'fas fa-check';
            } else {
                element.classList.add('invalid');
                element.classList.remove('valid');
                element.querySelector('i').className = 'fas fa-times';
            }
        });
    }

    // Real-time password validation
    password.addEventListener('input', function() {
        updatePasswordStrength(this.value);
        
        // Check confirm password match if it has a value
        if (confirmPassword.value) {
            validatePasswordMatch();
        }
    });

    function validatePasswordMatch() {
        if (password.value !== confirmPassword.value) {
            confirmPassword.classList.add('is-invalid');
            confirmPassword.classList.remove('is-valid');
            return false;
        } else {
            confirmPassword.classList.remove('is-invalid');
            confirmPassword.classList.add('is-valid');
            return true;
        }
    }

    // Confirm password validation
    confirmPassword.addEventListener('input', validatePasswordMatch);

    // Form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Validate password requirements
        const isPasswordValid = Object.values(checks).every(check => check(password.value));
        if (!isPasswordValid) {
            alert('Please meet all password requirements');
            return;
        }

        // Validate password match
        if (!validatePasswordMatch()) {
            alert('Passwords do not match');
            return;
        }

        try {
            const formData = {
                username: document.getElementById('username').value,
                password: document.getElementById('password').value,
                confirm_password: document.getElementById('confirm_password').value
            };

            const response = await fetch(window.location.href, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(error);
            }

            // If response is HTML (redirect script), execute it
            const result = await response.text();
            if (result.includes('<script>')) {
                const scriptContent = result.match(/<script>([\s\S]*?)<\/script>/)[1];
                eval(scriptContent);
            }
        } catch (error) {
            alert(error.message || 'Registration failed. Please try again.');
        }
    });

    // Initialize password strength indicator
    updatePasswordStrength(password.value);
}); 
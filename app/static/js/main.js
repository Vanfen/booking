// Demo Storage Integration
// This file handles API calls by intercepting them and using localStorage instead

// Global function to update navbar profile image and user info
function updateNavbarProfileImage() {
    if (window.demoStorage) {
        const currentUser = window.demoStorage.getCurrentUser();
        if (currentUser) {
            // Update profile image
            const navbarProfileImg = document.querySelector('.user-profile .profile-image-circle');
            if (navbarProfileImg) {
                const imageUrl = currentUser.profile_photo || '/static/img/default-avatar.svg';
                console.log('Updating navbar profile image to:', imageUrl);
                navbarProfileImg.src = imageUrl;
                navbarProfileImg.alt = currentUser.username || 'Profile';
                
                // Add error handler for navbar image
                navbarProfileImg.onerror = function() {
                    console.error('Failed to load navbar profile image:', imageUrl);
                    this.src = '/static/img/default-avatar.svg';
                };
            }
            
            // Update user info in navbar
            const usernameElement = document.querySelector('.user-info h3');
            if (usernameElement) {
                usernameElement.textContent = currentUser.username || 'User';
            }
            
            const emailElement = document.querySelector('.user-info p');
            if (emailElement) {
                emailElement.textContent = currentUser.email || '';
            }
        }
    }
}

// Update navbar profile image on page load
document.addEventListener('DOMContentLoaded', function() {
    updateNavbarProfileImage();
});

// Token management (simplified for demo)
function getToken() {
    return localStorage.getItem('demo_token') || 'demo_token';
}

function setToken(token) {
    localStorage.setItem('demo_token', token);
}

function removeToken() {
    localStorage.removeItem('demo_token');
}

function checkAuth() {
    // For demo, always authenticated
    return true;
}

// Enhanced API call function that uses localStorage
async function apiCall(endpoint, method = 'GET', body = null) {
    try {
        // Check if this is a localStorage-handled endpoint
        if (isLocalStorageEndpoint(endpoint)) {
            return await handleLocalStorageAPI(endpoint, method, body);
        }
        
        // For non-localStorage endpoints, make actual API calls
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${getToken()}`
        };

        const config = {
            method: method,
            headers: headers,
        };

        if (body && method !== 'GET') {
            config.body = JSON.stringify(body);
        }

        const response = await fetch(endpoint, config);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}

// Check if endpoint should be handled by localStorage
function isLocalStorageEndpoint(endpoint) {
    const localStorageEndpoints = [
        '/users',
        '/users/clients',
        '/users/employees',
        '/bookings',
        '/bookings/pending',
        '/calendar/events',
        '/calendar/availability'
    ];
    
    return localStorageEndpoints.some(lsEndpoint => endpoint.startsWith(lsEndpoint));
}

// Handle localStorage-based API calls
async function handleLocalStorageAPI(endpoint, method, body) {
    if (!window.demoStorage) {
        throw new Error('Demo storage not available');
    }

    const storage = window.demoStorage;

    // Handle different endpoints
    switch (true) {
        case endpoint === '/users':
            return storage.getUsers();
        
        case endpoint === '/users/clients':
            return storage.getUsersByRole('client');
        
        case endpoint === '/users/employees':
            return storage.getUsersByRole('employee');
        
        case endpoint === '/bookings':
            const bookings = storage.getBookings();
            // Add user names to bookings
            return bookings.map(booking => {
                const client = storage.getUserById(booking.client_id);
                const employee = storage.getUserById(booking.employee_id);
                return {
                    ...booking,
                    client_name: client ? client.full_name : 'Unknown Client',
                    employee_name: employee ? employee.full_name : 'Unknown Employee'
                };
            });
        
        case endpoint === '/bookings/pending':
            const pendingBookings = storage.getBookingsByStatus('pending');
            return pendingBookings.map(booking => {
                const client = storage.getUserById(booking.client_id);
                const employee = storage.getUserById(booking.employee_id);
                return {
                    ...booking,
                    client_name: client ? client.full_name : 'Unknown Client',
                    employee_name: employee ? employee.full_name : 'Unknown Employee'
                };
            });
        
        case endpoint === '/calendar/events':
            const events = storage.getBookings();
            // Convert bookings to calendar events
            return events.map(booking => {
                const client = storage.getUserById(booking.client_id);
                const employee = storage.getUserById(booking.employee_id);
                
                const startDateTime = new Date(`${booking.date}T${booking.time}`);
                const endDateTime = new Date(startDateTime.getTime() + (booking.duration * 60 * 60 * 1000));
                
                return {
                    id: booking.id,
                    title: `${client ? client.full_name : 'Unknown Client'} - ${employee ? employee.full_name : 'Unknown Employee'}`,
                    start: startDateTime.toISOString(),
                    end: endDateTime.toISOString(),
                    backgroundColor: getStatusColor(booking.status),
                    borderColor: getStatusColor(booking.status),
                    extendedProps: {
                        client_id: booking.client_id,
                        employee_id: booking.employee_id,
                        status: booking.status,
                        notes: booking.notes,
                        duration: booking.duration
                    }
                };
            });
        
        case endpoint.startsWith('/calendar/availability'):
            const urlParams = new URLSearchParams(endpoint.split('?')[1]);
            const date = urlParams.get('date');
            const employeeId = urlParams.get('employee_id');
            return storage.getAvailability(date, employeeId ? parseInt(employeeId) : null);
        
        default:
            throw new Error(`Endpoint ${endpoint} not handled by localStorage`);
    }
}

// Get status color for calendar events
function getStatusColor(status) {
    switch (status) {
        case 'pending':
            return '#ffc107';
        case 'confirmed':
            return '#28a745';
        case 'completed':
            return '#6c757d';
        case 'cancelled':
            return '#dc3545';
        default:
            return '#007bff';
    }
}

// Authentication (simplified for demo)
async function login(email, password) {
    try {
        // For demo, any login succeeds
        setToken('demo_token');
        window.location.href = '/dashboard';
    } catch (error) {
        showMessage('Login failed', 'error');
    }
}

// Booking management with localStorage
async function createBooking(bookingData) {
    try {
        if (window.demoStorage) {
            const booking = window.demoStorage.createBooking(bookingData);
            showMessage('Booking created successfully', 'success');
            return booking;
        } else {
            // Fallback to API
            const booking = await apiCall('/bookings/create_booking', 'POST', bookingData);
            showMessage('Booking created successfully', 'success');
            return booking;
        }
    } catch (error) {
        showMessage('Failed to create booking', 'error');
        throw error;
    }
}

async function updateBookingStatus(bookingId, status) {
    try {
        if (window.demoStorage) {
            const booking = window.demoStorage.updateBooking(bookingId, { status });
            showMessage('Booking status updated successfully', 'success');
            return booking;
        } else {
            // Fallback to API
            const booking = await apiCall(`/bookings/update_booking/${bookingId}`, 'PUT', { status });
            showMessage('Booking status updated successfully', 'success');
            return booking;
        }
    } catch (error) {
        showMessage('Failed to update booking status', 'error');
        throw error;
    }
}

async function getBookings() {
    try {
        return await apiCall('/bookings');
    } catch (error) {
        showMessage('Failed to fetch bookings', 'error');
        return [];
    }
}

async function getPendingBookings() {
    try {
        return await apiCall('/bookings/pending');
    } catch (error) {
        showMessage('Failed to fetch pending bookings', 'error');
        return [];
    }
}

// User management with localStorage
async function getUsers() {
    try {
        return await apiCall('/users');
    } catch (error) {
        showMessage('Failed to fetch users', 'error');
        return [];
    }
}

async function getEmployees() {
    try {
        return await apiCall('/users/employees');
    } catch (error) {
        showMessage('Failed to fetch employees', 'error');
        return [];
    }
}

async function getClients() {
    try {
        return await apiCall('/users/clients');
    } catch (error) {
        showMessage('Failed to fetch clients', 'error');
        return [];
    }
}

// UI helpers
function showMessage(message, type = 'success') {
    const messageContainer = document.getElementById('message-container');
    if (!messageContainer) {
        // Create message container if it doesn't exist
        const container = document.createElement('div');
        container.id = 'message-container';
        container.style.position = 'fixed';
        container.style.top = '20px';
        container.style.right = '20px';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
    }

    const messageElement = document.createElement('div');
    messageElement.className = `alert alert-${type === 'error' ? 'danger' : 'success'} alert-dismissible fade show`;
    messageElement.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    messageContainer.appendChild(messageElement);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageElement.parentNode) {
            messageElement.remove();
        }
    }, 5000);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleString();
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    
    // Check if we're on the public booking page
    if (path === "/") {
        // Skip authentication check for public page
        console.log('Public booking page - no auth required');
    } else {
        // For demo, all pages are accessible
        console.log('Demo mode - all pages accessible');
    }

    // Mobile menu functionality
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const sidebar = document.getElementById('sidebar');
    const mobileOverlay = document.getElementById('mobile-overlay');

    if (mobileMenuToggle && sidebar && mobileOverlay) {
        mobileMenuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('mobile-open');
            mobileOverlay.classList.toggle('active');
        });

        mobileOverlay.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
            mobileOverlay.classList.remove('active');
        });

        const navLinks = sidebar.querySelectorAll('.sidebar-nav a');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                if (window.innerWidth <= 768) {
                    setTimeout(() => {
                        sidebar.classList.remove('mobile-open');
                        mobileOverlay.classList.remove('active');
                    }, 100);
                }
            });
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.remove('mobile-open');
                mobileOverlay.classList.remove('active');
            }
        });
    }

    // Login form (simplified for demo)
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            await login(email, password);
        });
    }

    // Booking form
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm) {
        bookingForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const bookingData = {
                booking_date: document.getElementById('booking-date').value,
                notes: document.getElementById('booking-notes').value,
                employee_id: document.getElementById('employee-id').value
            };
            await createBooking(bookingData);
            window.location.reload();
        });
    }

    // Logout button
    const logoutButton = document.getElementById('logout-button');
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            removeToken();
            window.location.href = '/';
        });
    }

    // Demo mode indicator
    const demoIndicator = document.createElement('div');
    demoIndicator.innerHTML = `
        <div class="alert alert-info" style="margin: 10px; border-radius: 5px;">
            <i class="fas fa-info-circle"></i> <strong>Demo Mode:</strong> 
            This is a demonstration version. All data is stored in your browser's localStorage.
        </div>
    `;
    
    // Add demo indicator to the top of the page
    const existingContent = document.querySelector('.content, .main-content, body > .container, body > .container-fluid');
    if (existingContent) {
        existingContent.insertBefore(demoIndicator, existingContent.firstChild);
    }
}); 
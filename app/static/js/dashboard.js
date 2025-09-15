document.addEventListener('DOMContentLoaded', function() {
    // Load statistics
    loadStatistics();
    // Load latest bookings
    loadLatestBookings();
});

async function loadStatistics() {
    try {
        // Use localStorage for demo
        if (window.demoStorage) {
            const clients = window.demoStorage.getUsersByRole('client');
            const employees = window.demoStorage.getUsersByRole('employee');
            var bookings = window.demoStorage.getBookings();
            var bookings_count = 0;
            var revenue = 0;
            bookings.forEach(booking => {
                const bookingDate = new Date(booking.date);
                if (bookingDate.toISOString().split('T')[0] == new Date().toISOString().split('T')[0]) {
                    bookings_count++;
                }
                // Count revenue by booking.duration * booking.employee.hourly_rate
                const now = new Date();
                if (
                    bookingDate.getFullYear() === now.getFullYear() &&
                    bookingDate.getMonth() === now.getMonth()
                ) {
                    revenue += booking.duration * employees.find(employee => employee.id == booking.employee_id).hourly_rate;
                }
            });
            
            // Update counts
            document.getElementById('clients-count').textContent = clients.length;
            document.getElementById('employees-count').textContent = employees.length;
            document.getElementById('today-bookings').textContent = bookings_count;
            document.getElementById('monthly-revenue').textContent = "$" + revenue;
            
            // Update pending bookings count
            const pendingBookings = window.demoStorage.getBookingsByStatus('pending');
            const pendingElement = document.getElementById('pending-bookings-count');
            if (pendingElement) {
                pendingElement.textContent = pendingBookings.length;
            }
            
            return;
        }

        // Fallback to API calls
        const [clientsResponse, employeesResponse] = await Promise.all([
            fetch('/users/read_clients', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`
                }
            }),
            fetch('/users/read_employees', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`
                }
            })
        ]);

        if (!clientsResponse.ok || !employeesResponse.ok) {
            throw new Error('Failed to fetch data');
        }

        const clients = await clientsResponse.json();
        const employees = await employeesResponse.json();

        // Update counts
        document.getElementById('clients-count').textContent = clients.length;
        document.getElementById('employees-count').textContent = employees.length;
        
    } catch (error) {
        console.error('Error loading statistics:', error);
        alert('Failed to load statistics. Please try again.');
    }
}

async function loadLatestBookings() {
    try {
        let bookings = [];
        
        // Use localStorage for demo
        if (window.demoStorage) {
            bookings = window.demoStorage.getBookings();
            
            // Add user names to bookings
            bookings = bookings.map(booking => {
                const client = window.demoStorage.getUserById(booking.client_id);
                const employee = window.demoStorage.getUserById(booking.employee_id);
                return {
                    ...booking,
                    client_name: client ? client.full_name : 'Unknown Client',
                    employee_name: employee ? employee.full_name : 'Unknown Employee'
                };
            });
        } else {
            // Fallback to API
            const response = await fetch('/bookings/list_bookings', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`
                },
                method: 'GET',
            });

            console.log(response);
            if (!response.ok) {
                throw new Error('Failed to fetch bookings');
            }

            bookings = await response.json();
        }
        
        // Sort bookings by date and time, get latest 10
        const latestBookings = bookings
            .sort((a, b) => new Date(b.date + 'T' + b.time) - new Date(a.date + 'T' + a.time))
            .slice(0, 10);

        const bookingsContainer = document.getElementById('latest-bookings');
        bookingsContainer.innerHTML = '';

        if (latestBookings.length === 0) {
            bookingsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-plus"></i>
                    <h3>No Recent Bookings</h3>
                    <p>When you have bookings, they'll appear here.</p>
                    <a href="/bookings" class="btn btn-primary btn-sm">
                        <i class="fas fa-plus"></i>
                        Create First Booking
                    </a>
                </div>
            `;
            return;
        }

        latestBookings.forEach(booking => {
            const card = document.createElement('div');
            card.className = 'booking-card';
            var status = booking.status;
            var status_lower = status.toLowerCase();
            card.innerHTML = `
                <h3>Booking #${booking.id}</h3>
                <div class="booking-field">
                    <i class="fas fa-calendar-alt field-icon"></i>
                    <span class="field-label">Date:</span>
                    <span class="field-value">${booking.date}</span>
                </div>
                <div class="booking-field">
                    <i class="fas fa-clock field-icon"></i>
                    <span class="field-label">Time:</span>
                    <span class="field-value">${booking.time}</span>
                </div>
                <div class="booking-field">
                    <i class="fas fa-user field-icon"></i>
                    <span class="field-label">Client:</span>
                    <span class="field-value">${booking.client_name || 'Unknown Client'}</span>
                </div>
                <div class="booking-field">
                    <i class="fas fa-user-tie field-icon"></i>
                    <span class="field-label">Employee:</span>
                    <span class="field-value">${booking.employee_name || 'Unknown Employee'}</span>
                </div>
                <div class="booking-field">
                    <i class="fas fa-info-circle field-icon"></i>
                    <span class="field-label">Status:</span>
                    <span class="status-badge status-${status_lower}">${status}</span>
                </div>
                ${booking.notes ? `
                <div class="booking-field">
                    <i class="fas fa-sticky-note field-icon"></i>
                    <span class="field-label">Notes:</span>
                    <span class="field-value">${booking.notes}</span>
                </div>` : ''}
            `;
            bookingsContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading latest bookings:', error);
        alert('Failed to load bookings. Please try again.');
    }
}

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
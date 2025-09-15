let calendar;
let currentBookingId = null;
let isSaving = false;

// Function to get the authentication token from cookies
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

document.addEventListener('DOMContentLoaded', function() {
    // Initialize calendar
    const calendarEl = document.getElementById('calendar');
    calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: 'dayGridMonth',
        headerToolbar: {
            left: '',
            center: '',
            right: ''
        },
        events: function(fetchInfo, successCallback, failureCallback) {
            loadEvents(fetchInfo, successCallback, failureCallback);
        },
        eventClick: function(info) {
            openBookingModal(info.event);
        },
        dateClick: function(info) {
            openBookingModal(null, info.date);
        },
        eventDidMount: function(info) {
            const status = info.event.extendedProps.status || 'pending';
            info.el.classList.add(`status-${status}`);
        }
    });
    calendar.render();

    // Update calendar title
    updateCalendarTitle();

    // Initialize form validation
    const form = document.getElementById('booking-form');
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        if (!isSaving && validateForm()) {
            saveBooking();
        }
    });

    // Load clients and employees
    loadClients();
    loadEmployees();

    // Add click handlers for buttons
    document.getElementById('new-booking-btn').addEventListener('click', function(e) {
        e.preventDefault();
        openBookingModal();
    });

    document.getElementById('close-booking-modal').addEventListener('click', closeBookingModal);
    document.getElementById('cancel-booking').addEventListener('click', closeBookingModal);
    document.getElementById('save-booking').addEventListener('click', function(e) {
        e.preventDefault();
        if (!isSaving && validateForm()) {
            saveBooking();
        }
    });
    document.getElementById('delete-booking').addEventListener('click', function(e) {
        e.preventDefault();
        deleteBooking();
    });

    // Calendar navigation controls
    document.getElementById('calendar-prev').addEventListener('click', function() {
        calendar.prev();
        updateCalendarTitle();
    });
    
    document.getElementById('calendar-next').addEventListener('click', function() {
        calendar.next();
        updateCalendarTitle();
    });
    
    // Calendar view controls
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            calendar.changeView(this.dataset.view);
            updateCalendarTitle();
        });
    });

    // Status filter
    document.getElementById('status-filter').addEventListener('change', function() {
        calendar.refetchEvents();
    });

    // Initialize time picker and other components
    initializeTimePicker();
    initializeDurationSlider();

    // Modal event handlers
    document.getElementById('booking-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeBookingModal();
        }
    });
});

function loadEvents(fetchInfo, successCallback, failureCallback) {
    const statusFilter = document.getElementById('status-filter').value;
    
    // Use localStorage for demo
    if (window.demoStorage) {
        try {
            let bookings = window.demoStorage.getBookings();
            console.log('Loading events from localStorage:', bookings.length, 'bookings found');
            
            // Apply status filter if selected
            if (statusFilter) {
                bookings = bookings.filter(booking => booking.status === statusFilter);
            }
            
            // Convert bookings to calendar events
            const events = bookings.map(booking => {
                try {
                    // Validate booking data
                    if (!booking.date || !booking.time) {
                        console.warn('Invalid booking data - missing date or time:', booking);
                        return null;
                    }
                    
                    const client = window.demoStorage.getUserById(booking.client_id);
                    const employee = window.demoStorage.getUserById(booking.employee_id);
                    
                    // Create date string and validate
                    const dateTimeString = `${booking.date}T${booking.time}`;
                    const startDateTime = new Date(dateTimeString);
                    
                    // Check if date is valid
                    if (isNaN(startDateTime.getTime())) {
                        console.warn('Invalid date/time format:', dateTimeString, 'from booking:', booking);
                        return null;
                    }
                    
                    const duration = booking.duration || 1; // Default to 1 hour if not specified
                    const endDateTime = new Date(startDateTime.getTime() + (duration * 60 * 60 * 1000));
                    
                    const status = booking.status || 'pending';
                    
                    // Define colors based on status
                    const statusColors = {
                        'pending': '#f59e0b',    // warning/yellow
                        'confirmed': '#3b82f6',  // info/blue  
                        'completed': '#10b981',  // success/green
                        'cancelled': '#ef4444'   // error/red
                    };
                    
                    return {
                        id: booking.id,
                        title: `${client ? client.full_name : 'Unknown Client'} - ${employee ? employee.full_name : 'Unknown Employee'}`,
                        start: startDateTime.toISOString(),
                        end: endDateTime.toISOString(),
                        backgroundColor: statusColors[status],
                        borderColor: statusColors[status],
                        textColor: '#ffffff',
                        className: `fc-event status-${status}`,
                        extendedProps: {
                            client_id: booking.client_id,
                            employee_id: booking.employee_id,
                            status: booking.status,
                            notes: booking.notes,
                            duration: booking.duration
                        }
                    };
                } catch (error) {
                    console.error('Error processing booking:', booking, error);
                    return null;
                }
            }).filter(event => event !== null); // Remove null entries
            
            successCallback(events);
        } catch (error) {
            console.error('Error loading demo events:', error);
            failureCallback(error);
            showMessage('Failed to load calendar events. Please try again.', 'error');
        }
        return;
    }
    
    // Fallback to API
    let url = '/bookings/get_events';
    const params = new URLSearchParams();
    
    if (statusFilter) {
        params.append('status', statusFilter);
    }
    
    if (params.toString()) {
        url += `?${params.toString()}`;
    }
    
    fetch(url, {
        method: 'GET',
        headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to load events');
        }
        return response.json();
    })
    .then(events => {
        // Process events to ensure proper formatting and colors
        const processedEvents = events.map(event => {
            const status = event.extendedProps?.status || 'pending';
            
            // Define colors based on status
            const statusColors = {
                'pending': '#f59e0b',    // warning/yellow
                'confirmed': '#3b82f6',  // info/blue  
                'completed': '#10b981',  // success/green
                'cancelled': '#ef4444'   // error/red
            };
            
            return {
                ...event,
                backgroundColor: statusColors[status],
                borderColor: statusColors[status],
                textColor: '#ffffff',
                className: `fc-event status-${status}`
            };
        });
        successCallback(processedEvents);
    })
    .catch(error => {
        console.error('Error loading events:', error);
        failureCallback(error);
        showMessage('Failed to load calendar events. Please try again.', 'error');
    });
}

function updateCalendarTitle() {
    const titleElement = document.getElementById('calendar-title');
    if (titleElement && calendar) {
        titleElement.textContent = calendar.view.title;
    }
}

function initializeTimePicker() {
    const hoursSelect = document.getElementById('hours');
    const minutesSelect = document.getElementById('minutes');
    
    // Populate hours (00-23)
    for (let i = 0; i < 24; i++) {
        const value = i.toString().padStart(2, '0');
        const option = new Option(value, value);
        hoursSelect.add(option);
    }
    
    // Populate minutes (00-59, step by 15)
    for (let i = 0; i < 60; i += 15) {
        const value = i.toString().padStart(2, '0');
        const option = new Option(value, value);
        minutesSelect.add(option);
    }

    // Add event listeners to update hidden time input
    hoursSelect.addEventListener('change', updateTimeValue);
    minutesSelect.addEventListener('change', updateTimeValue);
}

function initializeDurationSlider() {
    const slider = document.getElementById('duration-slider');
    const input = document.getElementById('booking-duration');
    
    slider.addEventListener('input', function() {
        input.value = this.value;
    });
    
    input.addEventListener('input', function() {
        slider.value = this.value;
    });
}

function updateTimeValue() {
    const hours = document.getElementById('hours').value;
    const minutes = document.getElementById('minutes').value;
    if (hours && minutes) {
        // Ensure proper formatting with leading zeros
        const formattedHours = hours.padStart(2, '0');
        const formattedMinutes = minutes.padStart(2, '0');
        document.getElementById('booking-time').value = `${formattedHours}:${formattedMinutes}`;
    }
}

function setTimeValue(timeString) {
    if (!timeString) return;
    
    // Validate time format
    const timeRegex = /^\d{1,2}:\d{2}$/;
    if (!timeRegex.test(timeString)) {
        console.warn('Invalid time format:', timeString);
        return;
    }
    
    const [hours, minutes] = timeString.split(':');
    const formattedHours = hours.padStart(2, '0');
    const formattedMinutes = minutes.substring(0, 2);
    
    document.getElementById('hours').value = formattedHours;
    document.getElementById('minutes').value = formattedMinutes;
    updateTimeValue();
}

function validateForm() {
    const form = document.getElementById('booking-form');
    let isValid = true;

    // Clear previous errors
    document.querySelectorAll('.form-error').forEach(error => error.style.display = 'none');

    // Validate client selection
    const clientId = document.getElementById('client-id').value;
    if (!clientId) {
        showFieldError('client-error', 'Please select a client');
        isValid = false;
    }

    // Validate employee selection
    const employeeId = document.getElementById('employee-id').value;
    if (!employeeId) {
        showFieldError('employee-error', 'Please select an employee');
        isValid = false;
    }

    // Validate date
    const date = document.getElementById('booking-date').value;
    if (!date) {
        showFieldError('date-error', 'Please select a date');
        isValid = false;
    }

    // Validate time
    const time = document.getElementById('booking-time').value;
    if (!time) {
        showFieldError('time-error', 'Please select a time');
        isValid = false;
    }

    // Validate duration
    const duration = document.getElementById('booking-duration').value;
    if (!duration || duration < 1 || duration > 8) {
        showFieldError('duration-error', 'Duration must be between 1 and 8 hours');
        isValid = false;
    }

    return isValid;
}

function showFieldError(errorId, message) {
    const errorElement = document.getElementById(errorId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
}

async function saveBooking() {
    // Prevent double submission
    if (isSaving) {
        console.log('Save operation already in progress, ignoring duplicate call');
        return;
    }
    
    isSaving = true;
    
    try {
        const bookingData = {
            client_id: parseInt(document.getElementById('client-id').value),
            employee_id: parseInt(document.getElementById('employee-id').value),
            date: document.getElementById('booking-date').value,
            time: document.getElementById('booking-time').value,
            duration: parseInt(document.getElementById('booking-duration').value),
            status: document.getElementById('booking-status').value,
            notes: document.getElementById('booking-notes').value || null
        };

        // Validate date and time format
        if (!bookingData.date || !bookingData.time) {
            throw new Error('Date and time are required');
        }

        // Validate date format (YYYY-MM-DD)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(bookingData.date)) {
            throw new Error('Invalid date format. Please use YYYY-MM-DD format');
        }

        // Validate time format (HH:MM)
        const timeRegex = /^\d{2}:\d{2}$/;
        if (!timeRegex.test(bookingData.time)) {
            throw new Error('Invalid time format. Please use HH:MM format');
        }

        // Validate that the date/time combination is valid
        const testDateTime = new Date(`${bookingData.date}T${bookingData.time}`);
        if (isNaN(testDateTime.getTime())) {
            throw new Error('Invalid date/time combination');
        }

        const bookingId = document.getElementById('booking-id').value;

        // Use localStorage for demo
        if (window.demoStorage) {
            console.log('Saving booking data:', bookingData);
            
            let result;
            if (bookingId) {
                // Update existing booking
                result = window.demoStorage.updateBooking(parseInt(bookingId), bookingData);
                if (!result) {
                    throw new Error('Failed to update booking');
                }
            } else {
                // Create new booking
                result = window.demoStorage.createBooking(bookingData);
            }
            
            console.log('Demo booking saved:', result);
            closeBookingModal();
            showMessage('Booking saved successfully', 'success');
            calendar.refetchEvents();
            return;
        }

        // Fallback to API
        const url = bookingId ? `/bookings/update_booking/${bookingId}` : '/bookings/create_booking';
        const method = bookingId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': `Bearer ${getAuthToken()}`
            },
            body: JSON.stringify(bookingData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to save booking');
        }

        const result = await response.json();
        closeBookingModal();
        showMessage('Booking saved successfully', 'success');
        calendar.refetchEvents();
    } catch (error) {
        console.error('Error saving booking:', error);
        showModalError(error.message || 'Failed to save booking. Please try again.');
    } finally {
        isSaving = false;
    }
}

async function deleteBooking() {
    if (window.demoStorage) {
        const bookingId = document.getElementById('booking-id').value;
        window.demoStorage.deleteBooking(parseInt(bookingId));
        showMessage('Booking deleted successfully', 'success');
        calendar.refetchEvents();
        closeBookingModal();
    }
}

function showModalError(message) {
    const alertElement = document.getElementById('booking-modal-alert');
    const messageElement = document.getElementById('booking-modal-error-message');
    messageElement.textContent = message;
    alertElement.style.display = 'block';
    
    // Scroll to top of modal to ensure error is visible
    const modalBody = document.querySelector('.modal-body');
    modalBody.scrollTop = 0;
}

function clearModalError() {
    const alertElement = document.getElementById('booking-modal-alert');
    alertElement.style.display = 'none';
}

function openBookingModal(event = null, date = null) {
    clearModalError();
    const form = document.getElementById('booking-form');
    form.reset();
    document.getElementById('booking-id').value = '';
    document.getElementById('booking-duration').value = '3';
    document.getElementById('duration-slider').value = '3';


    // Update modal title
    const modalTitle = document.getElementById('booking-modal-title');
    const deleteButton = document.getElementById('delete-booking');

    if (event) {
        modalTitle.textContent = 'Edit Booking';
        deleteButton.style.display = 'inline-flex';
        currentBookingId = event.id;
        
        document.getElementById('booking-id').value = event.id;
        document.getElementById('client-id').value = event.extendedProps.client_id;
        document.getElementById('employee-id').value = event.extendedProps.employee_id;
        document.getElementById('booking-date').value = event.start.toISOString().split('T')[0];
        
        // Set time using the new time picker
        const hours = event.start.getHours().toString().padStart(2, '0');
        const minutes = event.start.getMinutes().toString().padStart(2, '0');
        setTimeValue(`${hours}:${minutes}`);
        
        const duration = event.extendedProps.duration || 3;
        document.getElementById('booking-duration').value = duration;
        document.getElementById('duration-slider').value = duration;
        document.getElementById('booking-status').value = event.extendedProps.status;
        document.getElementById('booking-notes').value = event.extendedProps.notes || '';
        

    } else {
        modalTitle.textContent = 'New Booking';
        deleteButton.style.display = 'none';
        currentBookingId = null;
        
        if (date) {
            const clickedDate = new Date(date);
            clickedDate.setMinutes(clickedDate.getMinutes() - clickedDate.getTimezoneOffset());
            document.getElementById('booking-date').value = clickedDate.toISOString().split('T')[0];
        }
        setTimeValue('09:00');
    }

    // Show modal
    const modal = document.getElementById('booking-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeBookingModal() {
    const modal = document.getElementById('booking-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
    clearModalError();
    currentBookingId = null;
}

async function loadClients() {
    try {
        let clients = [];
        
        // Use localStorage for demo
        if (window.demoStorage) {
            clients = window.demoStorage.getUsersByRole('client');
        } else {
            // Fallback to API
            const response = await fetch('/users/read_clients', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`
                }
            });
            clients = await response.json();
        }
        
        const clientSelect = document.getElementById('client-id');
        clientSelect.innerHTML = '<option value="">Select a client</option>';
        
        clients.forEach(client => {
            const option = document.createElement('option');
            option.value = client.id;
            option.textContent = client.full_name || client.username;
            clientSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading clients:', error);
        showMessage('Failed to load clients. Please try again.', 'error');
    }
}

async function loadEmployees() {
    try {
        let employees = [];
        
        // Use localStorage for demo
        if (window.demoStorage) {
            employees = window.demoStorage.getUsersByRole('employee');
        } else {
            // Fallback to API
            const response = await fetch('/users/read_employees', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${getAuthToken()}`
                }
            });
            employees = await response.json();
        }
        
        const employeeSelect = document.getElementById('employee-id');
        employeeSelect.innerHTML = '<option value="">Select an employee</option>';
        employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id;
            option.textContent = employee.full_name || employee.username;
            employeeSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading employees:', error);
        showMessage('Failed to load employees. Please try again.', 'error');
    }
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
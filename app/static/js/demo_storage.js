/**
 * Demo Storage System - Client-side localStorage management
 * This handles all localStorage operations for the demo application
 */

// Storage key for demo data
const DEMO_STORAGE_KEY = 'demo_app_data';

// Default demo data
const DEFAULT_DEMO_DATA = {
    users: [
        {
            id: 1,
            username: "admin",
            email: "admin@demo.com",
            password_hash: "$2b$12$example_hash",
            role: "admin",
            full_name: "Demo Admin",
            phone: "+1234567890",
            address: "123 Admin St",
            profile_photo: null,
            created_at: "2024-01-01T00:00:00"
        },
        {
            id: 2,
            username: "employee1",
            email: "employee1@demo.com",
            password_hash: "$2b$12$example_hash",
            role: "employee",
            full_name: "John Smith",
            phone: "+1234567891",
            address: "456 Employee Ave",
            profile_photo: null,
            created_at: "2024-01-01T00:00:00",
            hourly_rate: 20.00
        },
        {
            id: 3,
            username: "employee2",
            email: "employee2@demo.com",
            password_hash: "$2b$12$example_hash",
            role: "employee",
            full_name: "Jane Doe",
            phone: "+1234567892",
            address: "789 Employee Blvd",
            profile_photo: null,
            created_at: "2024-01-01T00:00:00",
            hourly_rate: 30.00
        },
        {
            id: 4,
            username: "client1",
            email: "client1@demo.com",
            password_hash: "$2b$12$example_hash",
            role: "client",
            full_name: "Bob Johnson",
            phone: "+1234567893",
            address: "321 Client Court",
            profile_photo: null,
            created_at: "2024-01-01T00:00:00"
        }
    ],
    bookings: [
    ],
    settings: {
        next_user_id: 5,
        next_booking_id: 3
    }
};

// Demo Storage Class
class DemoStorage {
    constructor() {
        this.storageKey = DEMO_STORAGE_KEY;
        this.initializeStorage();
    }

    // Initialize localStorage with default data if empty
    initializeStorage() {
        if (!localStorage.getItem(this.storageKey)) {
            this.saveData(DEFAULT_DEMO_DATA);
        }
    }

    // Get all data from localStorage
    getData() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : DEFAULT_DEMO_DATA;
        } catch (error) {
            console.error('Error getting data from localStorage:', error);
            return DEFAULT_DEMO_DATA;
        }
    }

    // Save data to localStorage
    saveData(data) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving data to localStorage:', error);
            return false;
        }
    }

    // Clear all demo data
    clearData() {
        localStorage.removeItem(this.storageKey);
        this.initializeStorage();
    }

    // Reset to default demo data
    resetToDefault() {
        this.saveData(DEFAULT_DEMO_DATA);
    }

    // User management methods
    getUsers() {
        const data = this.getData();
        return data.users || [];
    }

    getUserById(userId) {
        const users = this.getUsers();
        return users.find(user => user.id === userId) || null;
    }

    getUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email) || null;
    }

    getUsersByRole(role) {
        const users = this.getUsers();
        return users.filter(user => user.role === role);
    }

    createUser(userData) {
        const data = this.getData();
        const userId = data.settings.next_user_id;
        
        const newUser = {
            id: userId,
            created_at: new Date().toISOString(),
            ...userData
        };
        
        data.users.push(newUser);
        data.settings.next_user_id = userId + 1;
        this.saveData(data);
        
        return newUser;
    }

    updateUser(userId, userData) {
        const data = this.getData();
        const userIndex = data.users.findIndex(user => user.id === userId);
        
        if (userIndex !== -1) {
            data.users[userIndex] = { ...data.users[userIndex], ...userData };
            this.saveData(data);
            return data.users[userIndex];
        }
        
        return null;
    }

    deleteUser(userId) {
        const data = this.getData();
        const userIndex = data.users.findIndex(user => user.id === userId);
        
        if (userIndex !== -1) {
            data.users.splice(userIndex, 1);
            this.saveData(data);
            return true;
        }
        
        return false;
    }

    // Booking management methods
    getBookings() {
        const data = this.getData();
        return data.bookings || [];
    }

    getBookingById(bookingId) {
        const bookings = this.getBookings();
        return bookings.find(booking => booking.id === bookingId) || null;
    }

    getBookingsByClient(clientId) {
        const bookings = this.getBookings();
        return bookings.filter(booking => booking.client_id === clientId);
    }

    getBookingsByEmployee(employeeId) {
        const bookings = this.getBookings();
        return bookings.filter(booking => booking.employee_id === employeeId);
    }

    getBookingsByStatus(status) {
        const bookings = this.getBookings();
        return bookings.filter(booking => booking.status === status);
    }

    createBooking(bookingData) {
        const data = this.getData();
        const bookingId = data.settings.next_booking_id;
        
        const newBooking = {
            id: bookingId,
            created_at: new Date().toISOString(),
            ...bookingData
        };
        
        data.bookings.push(newBooking);
        data.settings.next_booking_id = bookingId + 1;
        this.saveData(data);
        
        // Send email notification asynchronously
        this.sendBookingNotification(newBooking);
        
        return newBooking;
    }

    updateBooking(bookingId, bookingData) {
        const data = this.getData();
        const bookingIndex = data.bookings.findIndex(booking => booking.id === bookingId);
        
        if (bookingIndex !== -1) {
            data.bookings[bookingIndex] = { ...data.bookings[bookingIndex], ...bookingData };
            this.saveData(data);
            
            // Send email notification asynchronously
            this.sendBookingNotification(data.bookings[bookingIndex]);
            
            return data.bookings[bookingIndex];
        }
        
        return null;
    }

    deleteBooking(bookingId) {
        const data = this.getData();
        const bookingIndex = data.bookings.findIndex(booking => booking.id === bookingId);
        
        if (bookingIndex !== -1) {
            data.bookings.splice(bookingIndex, 1);
            this.saveData(data);
            return true;
        }
        
        return false;
    }

    // Email notification helper
    async sendBookingNotification(bookingData) {
        try {
            const response = await fetch('/notifications/booking', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    client_id: bookingData.client_id,
                    employee_id: bookingData.employee_id,
                    booking_date: bookingData.date,
                    booking_time: bookingData.time,
                    booking_status: bookingData.status || 'pending',
                    notes: bookingData.notes
                })
            });
            
            if (response.ok) {
                console.log('Email notification sent successfully');
            } else {
                console.warn('Failed to send email notification');
            }
        } catch (error) {
            console.warn('Error sending email notification:', error);
        }
    }

    // Availability methods
    getAvailability(date, employeeId = null) {
        const bookings = this.getBookings();
        
        // Filter bookings for the specific date
        let dateBookings = bookings.filter(booking => booking.date === date);
        
        if (employeeId) {
            dateBookings = dateBookings.filter(booking => booking.employee_id === employeeId);
        }
        
        // Calculate availability (simplified - assumes 8 hour workday)
        const totalHours = 8;
        const bookedHours = dateBookings.reduce((total, booking) => total + (booking.duration || 0), 0);
        const availableHours = Math.max(0, totalHours - bookedHours);
        
        return {
            date: date,
            total_hours: totalHours,
            booked_hours: bookedHours,
            available_hours: availableHours,
            bookings: dateBookings
        };
    }

    // Utility methods
    getCurrentUser() {
        // For demo purposes, return admin user
        return this.getUserById(1);
    }

    authenticate(email, password) {
        // For demo purposes, allow any user to login
        const user = this.getUserByEmail(email);
        if (user) {
            // Set current user in sessionStorage
            sessionStorage.setItem('current_user', JSON.stringify(user));
            return user;
        }
        return null;
    }

    logout() {
        sessionStorage.removeItem('current_user');
    }

    getCurrentUserFromSession() {
        try {
            const userData = sessionStorage.getItem('current_user');
            return userData ? JSON.parse(userData) : null;
        } catch (error) {
            console.error('Error getting current user from session:', error);
            return null;
        }
    }
}

// Create global storage instance
const demoStorage = new DemoStorage();

// Export for use in other scripts
window.demoStorage = demoStorage;

// Initialize demo data on page load
document.addEventListener('DOMContentLoaded', function() {
    demoStorage.initializeStorage();
    
    const buttonsBlock = document.createElement('div');
    buttonsBlock.className = 'buttons-block';
    buttonsBlock.style.position = 'fixed';
    buttonsBlock.style.bottom = '10px';
    buttonsBlock.style.right = '10px';
    buttonsBlock.style.zIndex = '9999';
    buttonsBlock.style.display = 'flex';
    buttonsBlock.style.flexDirection = 'column';
    buttonsBlock.style.gap = '10px';

    // Add reset button to demo (for testing)
    const adminPanelBtn = document.createElement('button');
    if (window.location.href.includes('dashboard')) {
        adminPanelBtn.textContent = 'Public Booking';
    } else {
        adminPanelBtn.textContent = 'Admin Panel';
    }
    adminPanelBtn.className = 'btn btn-warning btn-sm';
    adminPanelBtn.onclick = function() {
        if (window.location.href.includes('dashboard')) {
            window.location.href = '/';
        } else {
            window.location.href = '/dashboard';
        }
    };
    buttonsBlock.appendChild(adminPanelBtn);

    // Add reset button to demo (for testing)
    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset Demo Data';
    resetBtn.className = 'btn btn-warning btn-sm';
    resetBtn.onclick = function() {
        if (confirm('Are you sure you want to reset all demo data?')) {
            demoStorage.resetToDefault();
            location.reload();
        }
    };
    buttonsBlock.appendChild(resetBtn);

    document.body.appendChild(buttonsBlock);
}); 
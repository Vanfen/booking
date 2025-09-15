async function getPublicBookings(startDate, endDate) {
    try {
        console.log(startDate, endDate);
        if (!startDate) {
            // Default to current month if not provided
            const now = new Date();
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        }
        
        // Use localStorage for demo
        if (window.demoStorage) {
            const bookings = window.demoStorage.getBookings();
            // Filter bookings within the date range
            const filteredBookings = bookings.filter(booking => {
                const bookingDate = new Date(booking.date);
                return bookingDate >= startDate && bookingDate <= endDate;
            });
            console.log('Demo bookings:', filteredBookings);
            return filteredBookings;
        }
        
        // Fallback to API if localStorage not available
        const bookingData = {
            start: formatDate(startDate),
            end: formatDate(endDate),
        };
        
        const bookings = await apiCall('/bookings/list_public_bookings', 'GET', bookingData);
        console.log(bookings);
        return bookings;
    } catch (error) {
        console.error('Error fetching bookings:', error);
        showMessage('Failed to load available booking slots', 'error');
        return [];
    }
}

// Initialize global variables
let currentStep = 1;
const totalSteps = 2;
let selectedTime = null;
let allBookings = [];
let loadingCalendar = true;

// Address autocomplete functionality
let addressTimeoutId;
let selectedAddressIndex = -1;

// Store the currently selected date for reference
let lastSelectedDate = null;

// Language translations
const translations = {
    en: {
        // Navigation
        "call_us": "Call Us",
        
        // Hero Section
        "hero_title": "Book Your Service",
        "hero_subtitle": "Transform your business with our professional services. Book in just 2 easy steps!",
        
        // Steps
        "step1_label": "Pick Date & Time",
        "step2_label": "Your Details",
        
        // Step 1
        "select_date_time": "Select Date & Time",
        "continue": "Continue",
        
        // Step 2
        "full_name": "Full Name",
        "email_address": "Email Address",
        "phone_number": "Phone Number",

        "address": "Address",
        "back": "Back",
        "complete_booking": "Complete Booking",
        
        // Success Message
        "booking_complete": "Booking Complete!",
        "thank_you": "Thank you for your booking. We've sent a confirmation email to",
        "booking_details": "Your booking details:",
        "date": "Date",
        "time": "Time",
        "duration": "Duration",
        "status": "Status",
        "status_pending": "Pending confirmation",
        "contact_shortly": "We will contact you shortly to confirm your booking.",
        
        // Time slots
        "morning": "10:00 - 12:00",
        "afternoon": "12:00 - 14:00",
        "late_afternoon": "14:00 - 16:00",
        "evening": "16:00 - 18:00",
        "no_slots": "No available time slots for this date.",
        
        // Footer
        "copyright": "All rights reserved.",
        
        // Validation messages
        "fill_required": "Please fill out all required fields",
        
        // Calendar Legend
        "fully_available": "Fully Available",
        "partially_booked": "Partially Booked",
        "fully_booked": "Fully Booked",
        "selected": "Selected",
        "hours": "hours",
    },
    
    ru: {
        // Navigation
        "call_us": "Позвоните нам",
        
        // Hero Section
        "hero_title": "Забронируйте услугу",
        "hero_subtitle": "Превратите свою компанию в шедевр с помощью наших профессиональных услуг. Бронирование всего за 2 простых шага!",
        
        // Steps
        "step1_label": "Выберите дату и время",
        "step2_label": "Ваши данные",
        
        // Step 1
        "select_date_time": "Выберите дату и время",
        "continue": "Продолжить",
        
        // Step 2
        "full_name": "Полное имя",
        "email_address": "Электронная почта",
        "phone_number": "Номер телефона",

        "address": "Адрес",
        "back": "Назад",
        "complete_booking": "Завершить бронирование",
        
        // Success Message
        "booking_complete": "Бронирование завершено!",
        "thank_you": "Благодарим за бронирование. Мы отправили подтверждение на email",
        "booking_details": "Детали бронирования:",
        "date": "Дата",
        "time": "Время",
        "duration": "Продолжительность",
        "status": "Статус",
        "status_pending": "Ожидает подтверждения",
        "contact_shortly": "Мы свяжемся с вами в ближайшее время для подтверждения бронирования.",
        
        // Time slots
        "morning": "10:00 - 12:00",
        "afternoon": "12:00 - 14:00",
        "late_afternoon": "14:00 - 16:00",
        "evening": "16:00 - 18:00",
        "no_slots": "Нет доступных временных интервалов на эту дату.",
        
        // Footer
        "copyright": "Все права защищены.",
        
        // Validation messages
        "fill_required": "Пожалуйста, заполните все обязательные поля",
        
        // Calendar Legend
        "fully_available": "Полностью доступно",
        "partially_booked": "Частично занято",
        "fully_booked": "Полностью занято",
        "selected": "Выбрано",
        "hours": "часа",
    },
    
    lv: {
        // Navigation
        "call_us": "Zvaniet mums",
        
        // Hero Section
        "hero_title": "Rezervējiet pakalpojumu",
        "hero_subtitle": "Pārvērtiet savu uzņēmumu par meistardarbu ar mūsu profesionālajiem pakalpojumiem. Rezervējiet tikai 2 vienkāršos soļos!",
        
        // Steps
        "step1_label": "Izvēlieties datumu un laiku",
        "step2_label": "Jūsu dati",
        
        // Step 1
        "select_date_time": "Izvēlieties datumu un laiku",
        "continue": "Turpināt",
        
        // Step 2
        "full_name": "Pilns vārds",
        "email_address": "E-pasta adrese",
        "phone_number": "Tālruņa numurs",

        "address": "Adrese",
        "back": "Atpakaļ",
        "complete_booking": "Pabeigt rezervāciju",
        
        // Success Message
        "booking_complete": "Rezervācija pabeigta!",
        "thank_you": "Paldies par jūsu rezervāciju. Mēs esam nosūtījuši apstiprinājuma e-pastu uz",
        "booking_details": "Jūsu rezervācijas dati:",
        "date": "Datums",
        "time": "Laiks",
        "duration": "Ilgums",
        "status": "Statuss",
        "status_pending": "Gaida apstiprinājumu",
        "contact_shortly": "Mēs ar jums sazināsimies tuvākajā laikā, lai apstiprinātu jūsu rezervāciju.",
        
        // Time slots
        "morning": "10:00 - 12:00",
        "afternoon": "12:00 - 14:00",
        "late_afternoon": "14:00 - 16:00",
        "evening": "16:00 - 18:00",
        "no_slots": "Šim datumam nav pieejamu laika nišu.",
        
        // Footer
        "copyright": "Visas tiesības aizsargātas.",
        
        // Validation messages
        "fill_required": "Lūdzu, aizpildiet visus obligātos laukus",
        
        // Calendar Legend
        "fully_available": "Pilnībā pieejams",
        "partially_booked": "Daļēji aizņemts",
        "fully_booked": "Pilnībā aizņemts",
        "selected": "Izvēlēts",
        "hours": "stundas",
    }
};

// Default language
let currentLanguage = 'en';

// Function to switch language
function switchLanguage(lang) {
    if (!translations[lang]) {
        console.error(`Language ${lang} is not supported`);
        return;
    }
    
    currentLanguage = lang;
    localStorage.setItem('preferredLanguage', lang);
    translatePage();
    
    // Update language switcher buttons
    document.querySelectorAll('.lang-switch').forEach(btn => {
        if (btn.dataset.lang === lang) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// Translate the page to the current language
function translatePage() {
    const langData = translations[currentLanguage];
    
    // Translate elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        if (langData[key]) {
            // For inputs with placeholder, set placeholder
            if (element.placeholder !== undefined) {
                element.placeholder = langData[key];
            }
            // Otherwise set content
            else {
                element.textContent = langData[key];
            }
        }
    });
    
    // Set text for option elements
    document.querySelectorAll('option[data-i18n]').forEach(option => {
        const key = option.getAttribute('data-i18n');
        if (langData[key]) {
            option.textContent = langData[key];
        }
    });
}

// Initialize language based on localStorage or browser setting
function initializeLanguage() {
    // Check if there's a language preference in localStorage
    const savedLang = localStorage.getItem('preferredLanguage');
    if (savedLang && translations[savedLang]) {
        currentLanguage = savedLang;
    } else {
        // Try to detect browser language
        const browserLang = navigator.language.split('-')[0];
        if (translations[browserLang]) {
            currentLanguage = browserLang;
        }
    }
    
    // Translate the page
    translatePage();
    
    // Set active class for current language button
    document.querySelectorAll('.lang-switch').forEach(btn => {
        if (btn.dataset.lang === currentLanguage) {
            btn.classList.add('active');
        }
    });
    
    // Add event listeners to language switcher buttons
    document.querySelectorAll('.lang-switch').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            switchLanguage(btn.dataset.lang);
        });
    });
}

// Get translated text
function getTranslation(key) {
    return translations[currentLanguage][key] || translations['en'][key] || key;
}

// Create loading spinner
function showLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'calendarLoading';
    loadingDiv.className = 'text-center my-5';
    loadingDiv.innerHTML = `
        <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
        <p class="mt-3">Loading available time slots...</p>
    `;
    
    const calendarWrapper = document.querySelector('.calendar-wrapper');
    if (calendarWrapper) {
        const existingCalendar = document.querySelector('.flatpickr-calendar');
        if (existingCalendar) {
            existingCalendar.style.display = 'none';
        }
        calendarWrapper.appendChild(loadingDiv);
    }
}

function hideLoading() {
    const loadingDiv = document.getElementById('calendarLoading');
    if (loadingDiv) {
        loadingDiv.remove();
    }
    
    const existingCalendar = document.querySelector('.flatpickr-calendar');
    if (existingCalendar) {
        existingCalendar.style.display = 'block';
    }
}

// Helper function to organize bookings by date
function organizeBookingsByDate(bookings) {
    const bookingsByDate = {};
    
    bookings.forEach(booking => {
        const dateStr = booking.date;
        if (!bookingsByDate[dateStr]) {
            bookingsByDate[dateStr] = [];
        }
        bookingsByDate[dateStr].push(booking);
    });
    
    return bookingsByDate;
}

// Find available time slots for a specific date
function getAvailableTimeSlots(date) {
    // Default time slots (24-hour format)
    const defaultTimeSlots = [
        { start: '10:00', end: '12:00', label: '10:00 - 12:00' },
        { start: '12:00', end: '14:00', label: '12:00 - 14:00' },
        { start: '14:00', end: '16:00', label: '14:00 - 16:00' },
        { start: '16:00', end: '18:00', label: '16:00 - 18:00' }
    ];
    
    // Check if date is today
    const today = new Date();
    const todayStr = formatDate(today);
    const isToday = (date === todayStr);
    
    console.log(`Checking slots for ${date}, isToday: ${isToday}`);
    
    // Filter slots based on bookings first
    let availableSlots = [...defaultTimeSlots];
    
    // If there are bookings for this date, filter out booked slots
    if (allBookingsByDate[date]) {
        const bookingsForDate = allBookingsByDate[date];
        
        availableSlots = availableSlots.filter(slot => {
            const isBooked = bookingsForDate.some(booking => {
                const bookingTime = booking.time.substring(0, 5); // '10:00:00' -> '10:00'
                return bookingTime === slot.start && booking.status !== 'cancelled';
            });
            
            return !isBooked;
        });
    }
    
    // If the date is today, filter out time slots that have already passed
    if (isToday) {
        const currentHour = today.getHours();
        const currentMinute = today.getMinutes();
        
        console.log(`Current time: ${currentHour}:${currentMinute}`);
        
        availableSlots = availableSlots.filter(slot => {
            const [slotHour, slotMinute] = slot.start.split(':').map(Number);
            
            // Calculate approximate booking start time with 1 hour buffer for preparation
            // This means a timeslot should be available only if current time + 1 hour buffer is before the slot start time
            const bufferHour = 1;
            
            // If current hour + buffer is less than slot hour, the slot is available
            if (currentHour + bufferHour < slotHour) {
                return true;
            }
            
            // If current hour + buffer equals slot hour, check minutes
            if (currentHour + bufferHour === slotHour && currentMinute < slotMinute) {
                return true;
            }
            
            // Otherwise, the slot has passed or is too close to current time
            return false;
        });
        
        console.log(`Available slots after time filtering: ${availableSlots.length}`);
    }
    
    return availableSlots;
}

// Modify showTimeSlots to fetch fresh data when needed
async function showTimeSlots(date) {
    const timeSlotsDiv = document.getElementById('timeSlots');
    timeSlotsDiv.innerHTML = ''; // Clear existing time slots
    
    console.log(`Showing time slots for date: ${date}`);
    
    // Check if we need to refresh the data for this date
    if (lastSelectedDate !== date) {
        console.log(`Date changed from ${lastSelectedDate} to ${date}, fetching fresh data`);
        
        // Check which month the date belongs to
        const selectedDateObj = new Date(date);
        const year = selectedDateObj.getFullYear();
        const month = selectedDateObj.getMonth();
        
        // Get the start and end dates for that month
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0);
        
        // Fetch fresh booking data for that month
        const updatedBookings = await getPublicBookings(startDate, endDate);
        
        // Update the global bookings data
        allBookingsByDate = organizeBookingsByDate(updatedBookings);
        console.log("Updated bookings by date:", allBookingsByDate);
    }
    
    // Save the current date as the last selected date
    lastSelectedDate = date;
    
    // Get available time slots based on fresh data
    const availableSlots = getAvailableTimeSlots(date);
    console.log(`Available slots: ${JSON.stringify(availableSlots)}`);
    
    // Clear the selected time when switching dates
    selectedTime = null;
    document.getElementById('continueBtn').disabled = true;
    
    if (availableSlots.length === 0) {
        timeSlotsDiv.innerHTML = `<p class="text-center">${getTranslation('no_slots')}</p>`;
        timeSlotsDiv.style.display = 'block';
        return;
    }
    
    // Create time slot elements
    availableSlots.forEach(slot => {
        const timeSlot = document.createElement('div');
        timeSlot.className = 'time-slot';
        timeSlot.dataset.time = slot.start;
        timeSlot.textContent = slot.label;
        
        timeSlot.onclick = function() {
            document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
            this.classList.add('selected');
            selectedTime = this.dataset.time;
            document.getElementById('continueBtn').disabled = false;
        };
        
        timeSlotsDiv.appendChild(timeSlot);
    });
    
    timeSlotsDiv.style.display = 'grid';
}

// Modify the flatpickr onChange callback in initializeCalendar to handle dates better
async function initializeCalendar() {
    showLoading();
    
    try {
        // Get the current month's start and end dates
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        // Fetch bookings for the current month
        allBookings = await getPublicBookings(startDate, endDate);
        console.log(allBookings);
        
        // Organize bookings by date for easier access
        window.allBookingsByDate = organizeBookingsByDate(allBookings);
        console.log("Bookings by date:", window.allBookingsByDate);
        
        // Create array of fully booked dates to disable
        const fullyBookedDates = [];
        
        // Check all dates in the current month
        const year = now.getFullYear();
        const month = now.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        for (let i = 1; i <= daysInMonth; i++) {
            const d = new Date(year, month, i);
            const dateStr = formatDate(d);
            const availableSlots = getAvailableTimeSlots(dateStr);
            
            if (availableSlots.length === 0) {
                fullyBookedDates.push(dateStr);
            }
        }
        
        console.log("Fully booked dates:", fullyBookedDates);
        
        // Get today's date at the beginning of the day for comparison
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr = formatDate(today);
        
        // Initialize flatpickr with availability status
        fp = flatpickr("#bookingDate", {
            inline: true,
            minDate: "today",
            dateFormat: "Y-m-d",
            disable: fullyBookedDates,
            showMonths: 1,
            static: true,
            disableMobile: "true", // Prevents the mobile-friendly UI from showing
            yearSelection: false, // Hide year selection
            onDayCreate: function(dObj, dStr, fp, dayElem) {
                // Format the date as YYYY-MM-DD to match the format from the API
                const year = dayElem.dateObj.getFullYear();
                const month = String(dayElem.dateObj.getMonth() + 1).padStart(2, '0');
                const day = String(dayElem.dateObj.getDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                
                // Check if this is a past date
                const currentDate = new Date(dayElem.dateObj);
                currentDate.setHours(0, 0, 0, 0);
                
                if (currentDate < today) {
                    dayElem.classList.add('past-date');
                    return; // Skip the rest of the processing for past dates
                }
                
                // Get available time slots for this day
                const availableSlots = getAvailableTimeSlots(dateStr);
                const totalSlots = 4; // Total available slots per day
                
                // Add debug information
                console.log(`Date: ${dateStr}, Available slots: ${availableSlots.length}`);
                
                if (availableSlots.length === 0) {
                    // Fully booked or all slots have passed (for today)
                    dayElem.classList.add('fully-booked');
                    console.log(`${dateStr} is fully booked or slots have passed`);
                } else if (availableSlots.length < totalSlots) {
                    // Partially booked - some slots available
                    const bookedSlotsCount = totalSlots - availableSlots.length;
                    
                    if (bookedSlotsCount === 1) {
                        dayElem.classList.add('booked-25');
                    } else if (bookedSlotsCount === 2) {
                        dayElem.classList.add('booked-50');
                    } else if (bookedSlotsCount === 3) {
                        dayElem.classList.add('booked-75');
                    }
                    console.log(`${dateStr} has ${bookedSlotsCount} booked/passed slots`);
                } else {
                    // Fully available - all slots open
                    dayElem.classList.add('available');
                }
            },
            onChange: async function(selectedDates, dateStr, instance) {
                if (selectedDates.length > 0) {
                    // Make sure the selected date is not in the past
                    const selectedDate = new Date(selectedDates[0]);
                    selectedDate.setHours(0, 0, 0, 0);
                    
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    
                    if (selectedDate >= today) {
                        // Show loading indicator while fetching data
                        const timeSlotsDiv = document.getElementById('timeSlots');
                        timeSlotsDiv.innerHTML = '<div class="text-center"><div class="spinner-border spinner-border-sm text-primary" role="status"></div> Loading available times...</div>';
                        timeSlotsDiv.style.display = 'block';
                        
                        // Call the showTimeSlots function which will fetch fresh data
                        await showTimeSlots(dateStr);
                    } else {
                        // Clear time slots if a past date is somehow selected
                        document.getElementById('timeSlots').style.display = 'none';
                    }
                }
            },
            onMonthChange: async function(selectedDates, dateStr, instance) {
                // When month changes, fetch bookings for the new month
                showLoading();
                
                // Reset last selected date to force refresh of data
                lastSelectedDate = null;
                
                const currentMonth = instance.currentMonth;
                const currentYear = instance.currentYear;
                
                const startDate = new Date(currentYear, currentMonth, 1);
                const endDate = new Date(currentYear, currentMonth + 1, 0);
                
                allBookings = await getPublicBookings(startDate, endDate);
                window.allBookingsByDate = organizeBookingsByDate(allBookings);
                console.log("Bookings by date after month change:", window.allBookingsByDate);
                
                // Create array of fully booked dates to disable
                const fullyBookedDates = [];
                
                // Check all dates in the current month
                const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
                
                // Get today's date for comparing past dates
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                for (let i = 1; i <= daysInMonth; i++) {
                    const d = new Date(currentYear, currentMonth, i);
                    
                    // Skip processing for past dates - they will be disabled by minDate
                    if (d < today) {
                        continue;
                    }
                    
                    const dateStr = formatDate(d);
                    
                    // Check available slots including time-based filtering for today
                    const availableSlots = getAvailableTimeSlots(dateStr);
                    
                    if (availableSlots.length === 0) {
                        fullyBookedDates.push(dateStr);
                        console.log(`Adding ${dateStr} to fully booked dates`);
                    }
                }
                
                console.log("Fully booked dates after month change:", fullyBookedDates);
                
                // Update the disabled dates
                instance.set("disable", fullyBookedDates);
                
                // Redraw calendar to update availability markers
                instance.redraw();
                
                hideLoading();
            }
        });
        
        hideLoading();
    } catch (error) {
        console.error('Error initializing calendar:', error);
        hideLoading();
    }
}

// Helper function to format date consistently
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function updateSteps() {
    // Update step indicators
    document.querySelectorAll('.step').forEach((step, index) => {
        if (index + 1 === currentStep) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    });

    // Show current section
    document.querySelectorAll('.form-section').forEach((section, index) => {
        if (index + 1 === currentStep) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });
}

function nextStep() {
    if (currentStep < totalSteps) {
        currentStep++;
        updateSteps();
    }
}

function previousStep() {
    if (currentStep > 1) {
        currentStep--;
        updateSteps();
    }
}

function submitBooking() {
    // Get all form values
    const fullName = document.querySelector('#step2 input[type="text"]').value;
    const email = document.querySelector('#step2 input[type="email"]').value;
    const phone = document.querySelector('#step2 input[type="tel"]').value;
    const address = document.querySelector('#step2 textarea').value;
    
    // Get selected date and time
    const selectedDate = document.getElementById('bookingDate').value;
    
    // Validate required fields
    if (!fullName || !email || !phone || !address || !selectedDate || !selectedTime) {
        alert(getTranslation('fill_required'));
        return;
    }
    
    // Show loading state
    const submitButton = document.querySelector('button[onclick="submitBooking()"]');
    const originalText = submitButton.innerHTML;
    submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
    submitButton.disabled = true;
    
    // Handle booking with localStorage for demo
    if (window.demoStorage) {
        try {
            // Create or find client
            let client = window.demoStorage.getUserByEmail(email);
            if (!client) {
                client = window.demoStorage.createUser({
                    username: email,
                    email: email,
                    role: 'client',
                    full_name: fullName,
                    phone: phone,
                    address: address
                });
            }
            
            // Get first available employee for the booking
            const employees = window.demoStorage.getUsersByRole('employee');
            const employee = employees[0] || { id: 2 }; // Default to first employee or id 2
            
            // Create booking data
            const bookingData = {
                client_id: client.id,
                employee_id: employee.id,
                date: selectedDate,
                time: selectedTime + ':00',
                duration: 2,
                status: 'pending',
                notes: 'Public booking via website'
            };
            
            // Create the booking
            const booking = window.demoStorage.createBooking(bookingData);
            console.log('Demo booking created:', booking);
            
            // Show success message with translated content
            const bookingSteps = document.querySelector('.booking-steps');
            bookingSteps.innerHTML = `
                <div class="booking-success">
                    <div class="icon-container">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <h2>${getTranslation('booking_complete')}</h2>
                    <p>${getTranslation('thank_you')} ${email}.</p>
                    <p>${getTranslation('booking_details')}</p>
                    <ul>
                        <li><strong>${getTranslation('date')}:</strong> ${selectedDate}</li>
                        <li><strong>${getTranslation('time')}:</strong> ${selectedTime}</li>
                        <li><strong>${getTranslation('duration')}:</strong> 2 ${getTranslation('hours')}</li>
                        <li><strong>${getTranslation('status')}:</strong> ${getTranslation('status_pending')}</li>
                    </ul>
                    <p>${getTranslation('contact_shortly')}</p>
                </div>
            `;

            
        } catch (error) {
            console.error('Error creating demo booking:', error);
            
            // Reset button state
            submitButton.innerHTML = originalText;
            submitButton.disabled = false;
            
            // Show error message
            alert('Failed to create booking: ' + error.message);
        }
    } else {
        // Fallback to API
        const bookingData = {
            client_email: email,
            client_full_name: fullName,
            client_phone_number: phone,
            client_address: address,
            date: selectedDate,
            time: selectedTime + ':00',
            duration: 2
        };
        
        apiCall('/bookings/create_public_booking', 'POST', bookingData)
            .then(response => {
                console.log('Booking created:', response);
                
                // Show success message with translated content
                const bookingSteps = document.querySelector('.booking-steps');
                bookingSteps.innerHTML = `
                    <div class="booking-success">
                        <div class="icon-container">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <h2>${getTranslation('booking_complete')}</h2>
                        <p>${getTranslation('thank_you')} ${email}.</p>
                        <p>${getTranslation('booking_details')}</p>
                        <ul>
                            <li><strong>${getTranslation('date')}:</strong> ${selectedDate}</li>
                            <li><strong>${getTranslation('time')}:</strong> ${selectedTime}</li>
                            <li><strong>${getTranslation('duration')}:</strong> 2 ${getTranslation('hours')}</li>
                            <li><strong>${getTranslation('status')}:</strong> ${getTranslation('status_pending')}</li>
                        </ul>
                        <p>${getTranslation('contact_shortly')}</p>
                    </div>
                `;
            })
            .catch(error => {
                const errorMessage = error.message || error.responseJSON?.detail.msg || error.statusText || 'An unexpected error occurred';
                console.log(error);
                console.error(`API ERROR: ${error}`);
                console.error('Error creating booking:', error);
                
                // Reset button state
                submitButton.innerHTML = originalText;
                submitButton.disabled = false;
                
                // Show error message
                alert(error);
            });
    }
}

// Address autocomplete functionality
function initAddressAutocomplete() {
    const addressField = document.getElementById('addressInput');
    if (!addressField) return;

    // Create suggestions container
    const addressContainer = addressField.parentElement;
    addressContainer.classList.add('address-autocomplete-container');
    
    // Create loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'address-loading';
    loadingIndicator.innerHTML = '<div class="spinner-border spinner-border-sm text-primary" role="status"><span class="visually-hidden">Loading...</span></div>';
    addressContainer.appendChild(loadingIndicator);
    
    // Create suggestions list
    const suggestionsList = document.createElement('div');
    suggestionsList.className = 'address-suggestions';
    suggestionsList.id = 'addressSuggestions';
    addressContainer.appendChild(suggestionsList);
    
    // Event listeners
    addressField.addEventListener('input', function() {
        // Clear previous timeout
        if (addressTimeoutId) {
            clearTimeout(addressTimeoutId);
        }
        
        const query = this.value.trim();
        selectedAddressIndex = -1;
        
        if (query.length < 3) {
            hideSuggestions();
            return;
        }
        
        // Show loading indicator
        loadingIndicator.classList.add('active');
        
        // Debounce the API call
        addressTimeoutId = setTimeout(() => {
            fetchAddressSuggestions(query);
        }, 300);
    });
    
    // Handle keyboard navigation
    addressField.addEventListener('keydown', function(e) {
        const suggestionsList = document.getElementById('addressSuggestions');
        const items = suggestionsList.querySelectorAll('.suggestion-item');
        
        if (!items.length) return;
        
        // Down arrow
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedAddressIndex = Math.min(selectedAddressIndex + 1, items.length - 1);
            highlightSuggestion(items);
        }
        // Up arrow
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedAddressIndex = Math.max(selectedAddressIndex - 1, 0);
            highlightSuggestion(items);
        }
        // Enter to select
        else if (e.key === 'Enter' && selectedAddressIndex >= 0) {
            e.preventDefault();
            items[selectedAddressIndex].click();
        }
        // Escape to close
        else if (e.key === 'Escape') {
            hideSuggestions();
        }
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!addressContainer.contains(e.target)) {
            hideSuggestions();
        }
    });
}

function highlightSuggestion(items) {
    // Remove previous selection
    items.forEach(item => item.classList.remove('selected'));
    
    // Add selection to current item
    if (selectedAddressIndex >= 0) {
        items[selectedAddressIndex].classList.add('selected');
        items[selectedAddressIndex].scrollIntoView({ block: 'nearest' });
    }
}

async function fetchAddressSuggestions(query) {
    try {
        const response = await fetch(`/bookings/address_suggestions?query=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        displayAddressSuggestions(data.suggestions);
    } catch (error) {
        console.error('Error fetching address suggestions:', error);
    } finally {
        // Hide loading indicator
        document.querySelector('.address-loading').classList.remove('active');
    }
}

function displayAddressSuggestions(suggestions) {
    const suggestionsList = document.getElementById('addressSuggestions');
    
    // Clear previous suggestions
    suggestionsList.innerHTML = '';
    
    if (suggestions.length === 0) {
        hideSuggestions();
        return;
    }
    
    // Create suggestion items
    suggestions.forEach((suggestion, index) => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.textContent = suggestion.address;
        
        item.addEventListener('click', function() {
            document.getElementById('addressInput').value = suggestion.address;
            hideSuggestions();
        });
        
        item.addEventListener('mouseover', function() {
            selectedAddressIndex = index;
            const items = suggestionsList.querySelectorAll('.suggestion-item');
            highlightSuggestion(items);
        });
        
        suggestionsList.appendChild(item);
    });
    
    // Show suggestions
    suggestionsList.classList.add('active');
}

function hideSuggestions() {
    const suggestionsList = document.getElementById('addressSuggestions');
    if (suggestionsList) {
        suggestionsList.classList.remove('active');
    }
    document.querySelector('.address-loading')?.classList.remove('active');
}

// Initialize calendar, address autocomplete, and language when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeCalendar();
    initAddressAutocomplete();
    initializeLanguage();
});
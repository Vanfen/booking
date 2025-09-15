let currentEmployees = [];
let filteredEmployees = [];
let currentPage = 1;
let itemsPerPage = 10;
let currentSort = { field: '', direction: 'asc' };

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

// API call helper function
async function apiCall(url, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${getAuthToken()}`
        }
    };

    if (data && method !== 'GET') {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'API call failed');
    }

    return await response.json();
}

document.addEventListener('DOMContentLoaded', function() {
    // Initialize the page
    loadEmployees();
    initializeEventHandlers();
});

function initializeEventHandlers() {
    // Search functionality
    const searchInput = document.getElementById('employee-search');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            handleSearch(e.target.value);
        });
    }

    // Pagination
    const prevPageBtn = document.getElementById('prev-page');
    const nextPageBtn = document.getElementById('next-page');
    
    if (prevPageBtn) prevPageBtn.addEventListener('click', () => changePage(currentPage - 1));
    if (nextPageBtn) nextPageBtn.addEventListener('click', () => changePage(currentPage + 1));

    // Sort functionality
    document.querySelectorAll('.th-content').forEach(header => {
        header.addEventListener('click', function() {
            const field = this.querySelector('span').textContent.toLowerCase().replace(' ', '_');
            handleSort(field);
        });
    });

    // Modal event handlers
    const addEmployeeBtn = document.getElementById('add-employee-btn');
    const employeeModal = document.getElementById('employee-modal');
    const closeEmployeeModal = document.getElementById('close-employee-modal');
    const cancelEmployee = document.getElementById('cancel-employee');
    const employeeForm = document.getElementById('employee-form');
    
    if (addEmployeeBtn) {
        addEmployeeBtn.addEventListener('click', openAddEmployeeModal);
    }
    
    if (closeEmployeeModal) {
        closeEmployeeModal.addEventListener('click', closeModal);
    }
    
    if (cancelEmployee) {
        cancelEmployee.addEventListener('click', closeModal);
    }
    
    if (employeeModal) {
        employeeModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal();
            }
        });
    }
    
    if (employeeForm) {
        employeeForm.addEventListener('submit', handleEmployeeSubmit);
    }
}

function handleSearch(searchTerm) {
    filteredEmployees = currentEmployees.filter(employee => {
        const searchLower = searchTerm.toLowerCase();
        return (
            employee.full_name?.toLowerCase().includes(searchLower) ||
            employee.username?.toLowerCase().includes(searchLower) ||
            employee.email?.toLowerCase().includes(searchLower) ||
            employee.phone_number?.toLowerCase().includes(searchLower) ||
            employee.bio?.toLowerCase().includes(searchLower)
        );
    });
    currentPage = 1;
    updateDisplay();
}

function handleSort(field) {
    if (currentSort.field === field) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.field = field;
        currentSort.direction = 'asc';
    }
    
    // Update sort icons
    document.querySelectorAll('.sort-icon').forEach(icon => {
        icon.className = 'fas fa-sort sort-icon';
    });
    
    const activeHeader = Array.from(document.querySelectorAll('.th-content span'))
        .find(span => span.textContent.toLowerCase().replace(' ', '_') === field);
    
    if (activeHeader) {
        const icon = activeHeader.parentElement.querySelector('.sort-icon');
        icon.className = `fas fa-sort-${currentSort.direction === 'asc' ? 'up' : 'down'} sort-icon active`;
    }
    
    applySort();
}

function applySort() {
    filteredEmployees.sort((a, b) => {
        let aValue = a[currentSort.field] || '';
        let bValue = b[currentSort.field] || '';
        
        if (typeof aValue === 'string') {
            aValue = aValue.toLowerCase();
            bValue = bValue.toLowerCase();
        }
        
        if (currentSort.direction === 'asc') {
            return aValue > bValue ? 1 : -1;
        } else {
            return aValue < bValue ? 1 : -1;
        }
    });
    
    updateDisplay();
}

function changePage(page) {
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        updateDisplay();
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
            employees = await apiCall('/users/read_employees');
        }
        
        currentEmployees = employees || [];
        filteredEmployees = [...currentEmployees];
        updateDisplay();
    } catch (error) {
        console.error('Error loading employees:', error);
        // Show empty state instead of loading forever
        currentEmployees = [];
        filteredEmployees = [];
        updateDisplay();
        showMessage('Failed to load employees', 'error');
    }
}

function updateDisplay() {
    updateEmployeesTable();
    updatePagination();
    updateTableInfo();
}

function updateEmployeesTable() {
    const tbody = document.querySelector('#employees-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const employeesToShow = filteredEmployees.slice(startIndex, endIndex);
    
    if (employeesToShow.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td colspan="6" class="text-center text-gray-500 py-8">
                <i class="fas fa-user-tie fa-2x mb-2"></i><br>
                No employees found
            </td>
        `;
        tbody.appendChild(tr);
        return;
    }
    
    employeesToShow.forEach(employee => {
        const tr = document.createElement('tr');
        // Fix photo path - if it contains full path, extract just the filename
        let photoSrc = '/static/img/default-avatar.svg';
        if (employee.profile_photo) {
            if (employee.profile_photo.includes('/')) {
                // Extract filename from full path
                photoSrc = `/static/uploads/${employee.profile_photo.split('/').pop()}`;
            } else {
                photoSrc = `/static/uploads/${employee.profile_photo}`;
            }
        }
        
        tr.innerHTML = `
            <td>
                <div class="employee-info">
                    <div class="employee-avatar">
                        <img src="${photoSrc}" 
                             alt="${employee.full_name || employee.username}" 
                             class="avatar"
                             onerror="this.src='/static/img/default-avatar.svg'">
                    </div>
                    <div class="employee-details">
                        <div class="employee-name">${employee.full_name || employee.username}</div>
                        <div class="employee-username">@${employee.username}</div>
                    </div>
                </div>
            </td>
            <td>
                <div class="contact-info">
                    <div class="contact-email">${employee.email}</div>
                    <div class="contact-phone">${employee.phone_number || 'No phone'}</div>
                </div>
            </td>
            <td class="mobile-hidden">
                ${employee.hourly_rate ? 
                    `<div class="rate-display">
                        <i class="fas fa-dollar-sign"></i>
                        $${parseFloat(employee.hourly_rate).toFixed(2)}/hr
                    </div>` : 
                    '<span class="rate-not-set">Not set</span>'
                }
            </td>
            <td class="mobile-hidden">
                <div class="bio-text ${employee.bio ? '' : 'empty'}">
                    ${employee.bio || 'No bio available'}
                </div>
            </td>
            <td>
                <span class="status-badge ${employee.is_active !== false ? 'active' : 'inactive'}">
                    <i class="fas fa-circle"></i>
                    ${employee.is_active !== false ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-ghost btn-sm edit-employee-btn" data-employee-id="${employee.id}" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-ghost btn-sm text-error delete-employee-btn" data-employee-id="${employee.id}" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    // Add event listeners for the dynamically created buttons
    tbody.querySelectorAll('.edit-employee-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const employeeId = parseInt(this.getAttribute('data-employee-id'));
            editEmployee(employeeId);
        });
    });
    
    tbody.querySelectorAll('.delete-employee-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const employeeId = parseInt(this.getAttribute('data-employee-id'));
            deleteEmployee(employeeId);
        });
    });
}

function updatePagination() {
    const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageNumbers = document.getElementById('page-numbers');
    
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
    
    if (pageNumbers) {
        pageNumbers.innerHTML = '';
        
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
                const button = document.createElement('button');
                button.className = `btn btn-ghost btn-sm ${i === currentPage ? 'active' : ''}`;
                button.textContent = i;
                button.addEventListener('click', () => changePage(i));
                pageNumbers.appendChild(button);
            } else if (i === currentPage - 3 || i === currentPage + 3) {
                const ellipsis = document.createElement('span');
                ellipsis.textContent = '...';
                ellipsis.className = 'pagination-ellipsis';
                pageNumbers.appendChild(ellipsis);
            }
        }
    }
}

function updateTableInfo() {
    const tableCount = document.getElementById('table-count');
    if (tableCount) {
        const start = (currentPage - 1) * itemsPerPage + 1;
        const end = Math.min(currentPage * itemsPerPage, filteredEmployees.length);
        const total = filteredEmployees.length;
        
        if (total === 0) {
            tableCount.textContent = 'No employees found';
        } else {
            tableCount.textContent = `Showing ${start}-${end} of ${total} employees`;
        }
    }
}

function openAddEmployeeModal() {
    document.getElementById('modal-title').textContent = 'Add New Employee';
    document.getElementById('employee-form').reset();
    document.getElementById('employee-id').value = '';
    const modal = document.getElementById('employee-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('employee-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

async function handleEmployeeSubmit(event) {
    event.preventDefault();
    
    const employeeId = document.getElementById('employee-id').value;
    
    const employeeData = {
        username: document.getElementById('username').value,
        full_name: document.getElementById('full_name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        hourly_rate: document.getElementById('hourly-rate').value ? parseFloat(document.getElementById('hourly-rate').value) : null,
        bio: document.getElementById('bio').value,
        role: 'employee'
    };

    const password = document.getElementById('password').value;
    if (password) {
        employeeData.password = password;
    }

    try {
        let savedEmployee;
        
        // Use localStorage for demo
        if (window.demoStorage) {
            if (!employeeId) {
                // Creating new employee
                savedEmployee = window.demoStorage.createUser(employeeData);
            } else {
                // Updating existing employee
                savedEmployee = window.demoStorage.updateUser(parseInt(employeeId), employeeData);
            }
        } else {
            // Fallback to API
            if (!employeeId) {
                // Creating new employee
                if (!password) {
                    showMessage('Password is required for new employees', 'error');
                    return;
                }
                savedEmployee = await apiCall('/users/create_user', 'POST', employeeData);
            } else {
                // Updating existing employee
                savedEmployee = await apiCall(`/users/update_user/${employeeId}`, 'PUT', employeeData);
            }

            // Handle photo upload if selected
            const photoInput = document.getElementById('photo');
            if (photoInput && photoInput.files.length > 0) {
                const formData = new FormData();
                formData.append('file', photoInput.files[0]);
                
                const uploadEmployeeId = savedEmployee.id || employeeId;
                if (uploadEmployeeId) {
                    try {
                        await fetch(`/users/upload_profile_photo/${uploadEmployeeId}`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${getAuthToken()}`
                            },
                            body: formData
                        });
                    } catch (uploadError) {
                        console.warn('Photo upload failed:', uploadError);
                        // Don't fail the entire operation for photo upload
                    }
                }
            }
        }

        await loadEmployees();
        closeModal();
        showMessage('Employee saved successfully', 'success');
    } catch (error) {
        console.error('Error saving employee:', error);
        showMessage(error.message || 'Failed to save employee', 'error');
    }
}

async function editEmployee(employeeId) {
    const employee = currentEmployees.find(e => e.id === employeeId);
    if (!employee) return;

    document.getElementById('modal-title').textContent = 'Edit Employee';
    document.getElementById('employee-id').value = employee.id;
    document.getElementById('username').value = employee.username;
    document.getElementById('full_name').value = employee.full_name || '';
    document.getElementById('email').value = employee.email;
    document.getElementById('phone').value = employee.phone_number || '';
    document.getElementById('hourly-rate').value = employee.hourly_rate || '';
    document.getElementById('bio').value = employee.bio || '';
    
    // Clear password field for editing
    document.getElementById('password').value = '';
    
    const modal = document.getElementById('employee-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

async function deleteEmployee(employeeId) {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    
    try {
        // Use localStorage for demo
        if (window.demoStorage) {
            const success = window.demoStorage.deleteUser(employeeId);
            if (!success) {
                throw new Error('Failed to delete employee');
            }
        } else {
            // Fallback to API
            await apiCall(`/users/delete_user/${employeeId}`, 'DELETE');
        }
        
        await loadEmployees();
        showMessage('Employee deleted successfully', 'success');
    } catch (error) {
        console.error('Error deleting employee:', error);
        showMessage(error.message || 'Failed to delete employee', 'error');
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
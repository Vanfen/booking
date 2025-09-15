let currentClients = [];
let filteredClients = [];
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
    loadClients();
    initializeEventHandlers();
});

function initializeEventHandlers() {
    // Search functionality
    const searchInput = document.getElementById('client-search');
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
    const clientModal = document.getElementById('client-modal');
    
    if (clientModal) {
        clientModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeModal();
            }
        });
    }
}

function handleSearch(searchTerm) {
    filteredClients = currentClients.filter(client => {
        const searchLower = searchTerm.toLowerCase();
        return (
            client.full_name?.toLowerCase().includes(searchLower) ||
            client.username?.toLowerCase().includes(searchLower) ||
            client.email?.toLowerCase().includes(searchLower) ||
            client.phone?.toLowerCase().includes(searchLower) ||
            client.address?.toLowerCase().includes(searchLower)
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

function applyFilters() {
    filteredClients = [...currentClients];
    currentPage = 1;
    updateDisplay();
}

function applySort() {
    filteredClients.sort((a, b) => {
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
    const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        updateDisplay();
    }
}

async function loadClients() {
    try {
        let clients = [];
        
        // Use localStorage for demo
        if (window.demoStorage) {
            clients = window.demoStorage.getUsersByRole('client');
        } else {
            // Fallback to API
            clients = await apiCall('/users/read_clients');
        }
        
        currentClients = clients;
        filteredClients = [...clients];
        updateDisplay();
    } catch (error) {
        console.error('Error loading clients:', error);
        showMessage('Failed to load clients', 'error');
    }
}

function updateDisplay() {
    updateClientsTable();
    updatePagination();
    updateTableInfo();
}

function updateClientsTable() {
    const tbody = document.querySelector('#clients-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const clientsToShow = filteredClients.slice(startIndex, endIndex);
    
    if (clientsToShow.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td colspan="5" class="text-center text-gray-500 py-8">
                <i class="fas fa-users fa-2x mb-2"></i><br>
                No clients found
            </td>
        `;
        tbody.appendChild(tr);
        return;
    }
    
    clientsToShow.forEach(client => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <div class="client-info">
                    <div class="client-details">
                        <div class="client-name">${client.full_name || client.username}</div>
                        <div class="client-username">@${client.username}</div>
                    </div>
                </div>
            </td>
            <td>
                <div class="contact-info">
                    <div class="contact-email">${client.email}</div>
                    <div class="contact-phone">${client.phone || 'No phone'}</div>
                </div>
            </td>
            <td class="mobile-hidden">
                <div class="address-info">
                    ${client.address || '<span class="text-gray-400">No address</span>'}
                </div>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-ghost btn-sm" onclick="editClient(${client.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-ghost btn-sm text-error" onclick="deleteClient(${client.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}



function updatePagination() {
    const totalPages = Math.ceil(filteredClients.length / itemsPerPage);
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
        const end = Math.min(currentPage * itemsPerPage, filteredClients.length);
        const total = filteredClients.length;
        
        if (total === 0) {
            tableCount.textContent = 'No clients found';
        } else {
            tableCount.textContent = `Showing ${start}-${end} of ${total} clients`;
        }
    }
}

function openAddClientModal() {
    document.getElementById('modal-title').textContent = 'Add New Client';
    document.getElementById('client-form').reset();
    document.getElementById('client-id').value = '';
    const modal = document.getElementById('client-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('client-modal');
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

async function handleClientSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const clientId = document.getElementById('client-id').value;
    
    const clientData = {
        username: document.getElementById('username').value,
        full_name: document.getElementById('full_name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        address: document.getElementById('address').value,
        role: 'client'
    };

    try {
        // Use localStorage for demo
        if (window.demoStorage) {
            if (!clientId) {
                // Creating new client
                clientData.password = document.getElementById('password').value;
                window.demoStorage.createUser(clientData);
            } else {
                // Updating existing client
                const password = document.getElementById('password').value;
                if (password) {
                    clientData.password = password;
                }
                window.demoStorage.updateUser(parseInt(clientId), clientData);
            }
        } else {
            // Fallback to API
            if (!clientId) {
                // Creating new client
                clientData.password = document.getElementById('password').value;
                await apiCall('/users/create_client', 'POST', clientData);
            } else {
                // Updating existing client
                const password = document.getElementById('password').value;
                if (password) {
                    clientData.password = password;
                }
                await apiCall(`/users/update_client/${clientId}`, 'PUT', clientData);
            }
        }

        await loadClients();
        closeModal();
        showMessage('Client saved successfully', 'success');
    } catch (error) {
        console.error('Error saving client:', error);
        showMessage(error.message || 'Failed to save client', 'error');
    }
}

async function editClient(clientId) {
    const client = currentClients.find(c => c.id === clientId);
    if (!client) return;

    document.getElementById('modal-title').textContent = 'Edit Client';
    document.getElementById('client-id').value = client.id;
    document.getElementById('username').value = client.username;
    document.getElementById('full_name').value = client.full_name || '';
    document.getElementById('email').value = client.email;
    document.getElementById('phone').value = client.phone || '';
    document.getElementById('address').value = client.address || '';

    
    const modal = document.getElementById('client-modal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

async function deleteClient(clientId) {
    if (!confirm('Are you sure you want to delete this client?')) return;
    
    try {
        // Use localStorage for demo
        if (window.demoStorage) {
            const success = window.demoStorage.deleteUser(clientId);
            if (!success) {
                throw new Error('Failed to delete client');
            }
        } else {
            // Fallback to API
            await apiCall(`/users/delete_client/${clientId}`, 'DELETE');
        }
        
        await loadClients();
        showMessage('Client deleted successfully', 'success');
    } catch (error) {
        console.error('Error deleting client:', error);
        showMessage(error.message || 'Failed to delete client', 'error');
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
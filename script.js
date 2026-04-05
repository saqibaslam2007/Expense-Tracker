// Exchange rate
const EXCHANGE_RATE = 278.50; // 1 USD = 278.50 PKR

// DOM Elements
const currencySelect = document.getElementById('currency');
const themeToggle = document.getElementById('themeToggle');
const addExpenseBtn = document.getElementById('addExpenseBtn');
const expenseModal = document.getElementById('expenseModal');
const closeModal = document.getElementById('closeModal');
const expenseForm = document.getElementById('expenseForm');
const expensesList = document.getElementById('expensesList');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortFilter = document.getElementById('sortFilter');
const logoutBtn = document.getElementById('logoutBtn');

// Stats elements
const totalExpensesEl = document.getElementById('totalExpenses');
const thisMonthEl = document.getElementById('thisMonth');
const categoryCountEl = document.getElementById('categoryCount');
const chartLegend = document.getElementById('chartLegend');

// Check if user is logged in
const isLoggedIn = localStorage.getItem('isLoggedIn');
if (!isLoggedIn) {
    window.location.replace('auth.html');
}

// Get current user
const currentUser = JSON.parse(localStorage.getItem('currentUser'));
const userId = currentUser ? currentUser.id : null;

// State - User specific data
let expenses = JSON.parse(localStorage.getItem('expenses_' + userId)) || [];
let currentCurrency = localStorage.getItem('currency_' + userId) || 'PKR';
let currentTheme = localStorage.getItem('theme_' + userId) || 'dark';
let chart = null;

// Initialize
function init() {
    // Set user info
    if (currentUser) {
        document.getElementById('userName').textContent = currentUser.name;
        document.getElementById('userEmail').textContent = currentUser.email;
        
        // Check if this is first login (new user)
        const isFirstLogin = localStorage.getItem('isFirstLogin_' + currentUser.id);
        const welcomeTextEl = document.querySelector('.welcome-text');
        
        if (isFirstLogin === null) {
            // First time login - show "Welcome to"
            welcomeTextEl.innerHTML = 'Welcome to, <span id="userName">' + currentUser.name + '</span> 👋';
            localStorage.setItem('isFirstLogin_' + currentUser.id, 'false');
        } else {
            // Returning user - show "Welcome back"
            welcomeTextEl.innerHTML = 'Welcome back, <span id="userName">' + currentUser.name + '</span> 👋';
        }
    }
    
    // Set theme
    document.body.setAttribute('data-theme', currentTheme);
    updateThemeIcon();
    
    // Set currency
    currencySelect.value = currentCurrency;
    
    // Set today's date as default
    document.getElementById('expenseDate').valueAsDate = new Date();
    
    // Render
    renderExpenses();
    updateStats();
    updateChart();
}

// Theme toggle
themeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', currentTheme);
    localStorage.setItem('theme_' + userId, currentTheme);
    updateThemeIcon();
    if (chart) {
        updateChart();
    }
});

function updateThemeIcon() {
    const icon = themeToggle.querySelector('i');
    icon.className = currentTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// Currency change
currencySelect.addEventListener('change', (e) => {
    currentCurrency = e.target.value;
    localStorage.setItem('currency_' + userId, currentCurrency);
    renderExpenses();
    updateStats();
});

// Modal
addExpenseBtn.addEventListener('click', () => {
    expenseModal.classList.add('active');
});

closeModal.addEventListener('click', () => {
    expenseModal.classList.remove('active');
});

expenseModal.addEventListener('click', (e) => {
    if (e.target === expenseModal) {
        expenseModal.classList.remove('active');
    }
});

// Add expense
expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('expenseTitle').value.trim();
    const category = document.getElementById('expenseCategory').value;
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const date = document.getElementById('expenseDate').value;
    
    if (!title || !amount || !date) {
        alert('Please fill all fields');
        return;
    }
    
    const expense = {
        id: Date.now(),
        title,
        category,
        amount,
        currency: currentCurrency,
        date,
        createdAt: new Date().toISOString()
    };
    
    expenses.push(expense);
    saveExpenses();
    renderExpenses();
    updateStats();
    updateChart();
    
    expenseForm.reset();
    document.getElementById('expenseDate').valueAsDate = new Date();
    expenseModal.classList.remove('active');
});

// Delete expense
function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        expenses = expenses.filter(e => e.id !== id);
        saveExpenses();
        renderExpenses();
        updateStats();
        updateChart();
    }
}

// Render expenses
function renderExpenses() {
    let filtered = [...expenses];
    
    // Search filter
    const searchTerm = searchInput.value.toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(e => 
            e.title.toLowerCase().includes(searchTerm) ||
            e.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Category filter
    if (categoryFilter.value !== 'all') {
        filtered = filtered.filter(e => e.category === categoryFilter.value);
    }
    
    // Sort
    const sortBy = sortFilter.value;
    filtered.sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.date) - new Date(a.date);
        if (sortBy === 'oldest') return new Date(a.date) - new Date(b.date);
        if (sortBy === 'highest') {
            const amountA = convertAmount(a.amount, a.currency, currentCurrency);
            const amountB = convertAmount(b.amount, b.currency, currentCurrency);
            return amountB - amountA;
        }
        if (sortBy === 'lowest') {
            const amountA = convertAmount(a.amount, a.currency, currentCurrency);
            const amountB = convertAmount(b.amount, b.currency, currentCurrency);
            return amountA - amountB;
        }
    });
    
    if (filtered.length === 0) {
        expensesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>No expenses found</p>
                <button class="add-first-btn" onclick="document.getElementById('addExpenseBtn').click()">Add your first expense</button>
            </div>
        `;
        return;
    }
    
    expensesList.innerHTML = filtered.map(expense => {
        const displayAmount = convertAmount(expense.amount, expense.currency, currentCurrency);
        const symbol = currentCurrency === 'PKR' ? 'Rs' : '$';
        const originalText = expense.currency !== currentCurrency ? 
            `(Original: ${expense.currency === 'PKR' ? 'Rs' : '$'} ${expense.amount.toFixed(2)})` : '';
        
        return `
            <div class="expense-row">
                <div class="expense-title">
                    <h4>${expense.title}</h4>
                    <p class="expense-desc">For ${getCategoryDescription(expense.category)}</p>
                </div>
                <div>
                    <span class="category-badge category-${expense.category}">${expense.category}</span>
                </div>
                <div class="expense-amount">
                    ${symbol} ${displayAmount.toFixed(2)}
                    ${originalText ? `<br><small style="color: var(--text-secondary); font-size: 0.75rem;">${originalText}</small>` : ''}
                </div>
                <div class="expense-date">${formatDate(expense.date)}</div>
                <div class="action-btns">
                    <button class="action-btn delete-btn" onclick="deleteExpense(${expense.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Update stats
function updateStats() {
    // Calculate total in PKR first
    let totalInPKR = 0;
    expenses.forEach(e => {
        const amountInPKR = e.currency === 'PKR' ? e.amount : e.amount * EXCHANGE_RATE;
        totalInPKR += amountInPKR;
    });
    
    // Convert to display currency
    const total = currentCurrency === 'PKR' ? totalInPKR : totalInPKR / EXCHANGE_RATE;
    const symbol = currentCurrency === 'PKR' ? 'Rs' : '$';
    
    totalExpensesEl.textContent = `${symbol} ${total.toFixed(2)}`;
    
    // This month
    const now = new Date();
    const thisMonthExpenses = expenses.filter(e => {
        const expenseDate = new Date(e.date);
        return expenseDate.getMonth() === now.getMonth() && 
               expenseDate.getFullYear() === now.getFullYear();
    });
    
    let thisMonthInPKR = 0;
    thisMonthExpenses.forEach(e => {
        const amountInPKR = e.currency === 'PKR' ? e.amount : e.amount * EXCHANGE_RATE;
        thisMonthInPKR += amountInPKR;
    });
    
    const thisMonthTotal = currentCurrency === 'PKR' ? thisMonthInPKR : thisMonthInPKR / EXCHANGE_RATE;
    thisMonthEl.textContent = `${symbol} ${thisMonthTotal.toFixed(2)}`;
    
    // Categories
    const categories = [...new Set(expenses.map(e => e.category))];
    categoryCountEl.textContent = categories.length;
}

// Update chart
function updateChart() {
    const ctx = document.getElementById('expenseChart');
    
    // Calculate by category
    const categoryTotals = {};
    expenses.forEach(e => {
        const amountInPKR = e.currency === 'PKR' ? e.amount : e.amount * EXCHANGE_RATE;
        const displayAmount = currentCurrency === 'PKR' ? amountInPKR : amountInPKR / EXCHANGE_RATE;
        
        if (!categoryTotals[e.category]) {
            categoryTotals[e.category] = 0;
        }
        categoryTotals[e.category] += displayAmount;
    });
    
    const categories = Object.keys(categoryTotals);
    const amounts = Object.values(categoryTotals);
    
    const colors = {
        Healthcare: '#ef4444',
        Food: '#f97316',
        Transport: '#3b82f6',
        Shopping: '#a855f7',
        Bills: '#eab308',
        Entertainment: '#ec4899',
        Other: '#6b7280'
    };
    
    const bgColors = categories.map(c => colors[c] || colors.Other);
    
    if (chart) {
        chart.destroy();
    }
    
    const textColor = currentTheme === 'dark' ? '#8b92b0' : '#64748b';
    
    // Calculate total
    const total = amounts.reduce((acc, val) => acc + val, 0);
    const symbol = currentCurrency === 'PKR' ? 'Rs' : '$';
    
    // Update center text
    const centerText = document.getElementById('chartCenterText');
    if (centerText) {
        centerText.querySelector('.center-amount').textContent = `${symbol} ${total.toFixed(0)}`;
    }
    
    chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: amounts,
                backgroundColor: bgColors,
                borderWidth: 0,
                borderRadius: 8,
                spacing: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: currentTheme === 'dark' ? '#1a1f3a' : '#ffffff',
                    titleColor: textColor,
                    bodyColor: textColor,
                    borderColor: currentTheme === 'dark' ? '#2d3348' : '#e2e8f0',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${symbol} ${value.toFixed(2)} (${percentage}%)`;
                        }
                    }
                }
            },
            cutout: '75%'
        }
    });
    
    // Update legend
    const symbol2 = currentCurrency === 'PKR' ? 'Rs' : '$';
    chartLegend.innerHTML = categories.map((cat, i) => {
        const percentage = ((amounts[i] / total) * 100).toFixed(1);
        return `
        <div class="legend-item">
            <div class="legend-left">
                <div class="legend-color" style="background: ${bgColors[i]}"></div>
                <span class="legend-label">${cat}</span>
            </div>
            <div class="legend-right">
                <span class="legend-amount">${symbol2} ${amounts[i].toFixed(2)}</span>
                <span class="legend-percentage">${percentage}%</span>
            </div>
        </div>
    `}).join('');
}

// Filters
searchInput.addEventListener('input', renderExpenses);
categoryFilter.addEventListener('change', renderExpenses);
sortFilter.addEventListener('change', renderExpenses);

// Sidebar navigation
const menuItems = document.querySelectorAll('.menu-item');
const dashboardContent = document.getElementById('dashboardContent');
const allTimeContent = document.getElementById('allTimeContent');
const savingsContent = document.getElementById('savingsContent');
const recordsContent = document.getElementById('recordsContent');
const aboutContent = document.getElementById('aboutContent');
const contactContent = document.getElementById('contactContent');
const privacyContent = document.getElementById('privacyContent');
const statsRow = document.getElementById('statsRow');

menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.dataset.page;
        
        // Remove active class from all items
        menuItems.forEach(mi => mi.classList.remove('active'));
        
        // Add active class to clicked item
        item.classList.add('active');
        
        // Hide all content sections
        dashboardContent.style.display = 'none';
        allTimeContent.style.display = 'none';
        savingsContent.style.display = 'none';
        recordsContent.style.display = 'none';
        aboutContent.style.display = 'none';
        contactContent.style.display = 'none';
        privacyContent.style.display = 'none';
        
        // Show/hide stats row based on page
        if (page === 'dashboard' || page === 'all-time') {
            statsRow.style.display = 'grid';
        } else {
            statsRow.style.display = 'none';
        }
        
        // Show selected content
        if (page === 'dashboard') {
            dashboardContent.style.display = 'block';
        } else if (page === 'all-time') {
            allTimeContent.style.display = 'block';
            updateAllTimeStats();
        } else if (page === 'savings') {
            savingsContent.style.display = 'block';
        } else if (page === 'records') {
            recordsContent.style.display = 'block';
        } else if (page === 'about') {
            aboutContent.style.display = 'block';
        } else if (page === 'contact') {
            contactContent.style.display = 'block';
        } else if (page === 'privacy') {
            privacyContent.style.display = 'block';
        }
    });
});

// Update All Time Stats
function updateAllTimeStats() {
    // Calculate lifetime expenses
    let lifetimeInPKR = 0;
    expenses.forEach(e => {
        const amountInPKR = e.currency === 'PKR' ? e.amount : e.amount * EXCHANGE_RATE;
        lifetimeInPKR += amountInPKR;
    });
    
    const lifetime = currentCurrency === 'PKR' ? lifetimeInPKR : lifetimeInPKR / EXCHANGE_RATE;
    const symbol = currentCurrency === 'PKR' ? 'Rs' : '$';
    
    document.getElementById('lifetimeExpenses').textContent = `${symbol} ${lifetime.toFixed(2)}`;
    document.getElementById('totalTransactions').textContent = expenses.length;
    
    // Calculate average per month
    if (expenses.length > 0) {
        const firstExpense = new Date(expenses[0].date);
        const now = new Date();
        const monthsDiff = Math.max(1, (now.getFullYear() - firstExpense.getFullYear()) * 12 + now.getMonth() - firstExpense.getMonth() + 1);
        const avgPerMonth = lifetime / monthsDiff;
        document.getElementById('avgPerMonth').textContent = `${symbol} ${avgPerMonth.toFixed(2)}`;
    } else {
        document.getElementById('avgPerMonth').textContent = `${symbol} 0.00`;
    }
}

// Logout
logoutBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentUser');
        window.location.replace('auth.html');
    }
});

// Helper functions
function convertAmount(amount, fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return amount;
    if (fromCurrency === 'PKR' && toCurrency === 'USD') return amount / EXCHANGE_RATE;
    if (fromCurrency === 'USD' && toCurrency === 'PKR') return amount * EXCHANGE_RATE;
    return amount;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function getCategoryDescription(category) {
    const descriptions = {
        Healthcare: 'Medical Check up',
        Food: 'Food & Dining',
        Transport: 'Transportation',
        Shopping: 'Shopping',
        Bills: 'Bills & Utilities',
        Entertainment: 'Entertainment',
        Other: 'Other expenses'
    };
    return descriptions[category] || category;
}

function saveExpenses() {
    localStorage.setItem('expenses_' + userId, JSON.stringify(expenses));
}

// Initialize app
init();

// Mobile menu toggle
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const sidebar = document.getElementById('sidebar');
const mobileOverlay = document.getElementById('mobileOverlay');

if (mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
        mobileOverlay.classList.toggle('active');
    });
}

if (mobileOverlay) {
    mobileOverlay.addEventListener('click', () => {
        sidebar.classList.remove('active');
        mobileOverlay.classList.remove('active');
    });
}

// Close sidebar when menu item clicked on mobile
menuItems.forEach(item => {
    item.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('active');
            mobileOverlay.classList.remove('active');
        }
    });
});

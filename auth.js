// DOM Elements
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const showSignupBtn = document.getElementById('showSignup');
const showLoginBtn = document.getElementById('showLogin');
const loginFormSubmit = document.getElementById('loginFormSubmit');
const signupFormSubmit = document.getElementById('signupFormSubmit');

// Check if user is already logged in
if (localStorage.getItem('isLoggedIn') === 'true') {
    window.location.replace('index.html');
}

// Toggle between login and signup
showSignupBtn.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.style.display = 'none';
    signupForm.style.display = 'block';
});

showLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    signupForm.style.display = 'none';
    loginForm.style.display = 'block';
});

// Toggle password visibility
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.parentElement.querySelector('.toggle-password i');
    
    if (input.type === 'password') {
        input.type = 'text';
        button.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        button.className = 'fas fa-eye';
    }
}

// Show alert message
function showAlert(message, type, formElement) {
    // Remove existing alerts
    const existingAlert = formElement.querySelector('.alert');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    formElement.insertBefore(alert, formElement.firstChild);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        alert.remove();
    }, 5000);
}

// Signup
signupFormSubmit.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    const agreeTerms = document.getElementById('agreeTerms').checked;
    
    // Validation
    if (!name || !email || !password || !confirmPassword) {
        showAlert('Please fill all fields', 'error', signupForm);
        return;
    }
    
    if (password.length < 6) {
        showAlert('Password must be at least 6 characters', 'error', signupForm);
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('Passwords do not match', 'error', signupForm);
        return;
    }
    
    if (!agreeTerms) {
        showAlert('Please agree to Terms & Conditions', 'error', signupForm);
        return;
    }
    
    // Check if user already exists
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userExists = users.find(u => u.email === email);
    
    if (userExists) {
        showAlert('Email already registered. Please login.', 'error', signupForm);
        return;
    }
    
    // Create new user
    const newUser = {
        id: Date.now(),
        name,
        email,
        password, // In real app, this should be hashed
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    // Show success message
    showAlert('Account created successfully! Redirecting...', 'success', signupForm);
    
    // Auto login after signup
    setTimeout(() => {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(newUser));
        window.location.replace('index.html');
    }, 1500);
});

// Login
loginFormSubmit.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    // Validation
    if (!email || !password) {
        showAlert('Please enter email and password', 'error', loginForm);
        return;
    }
    
    // Check credentials
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        showAlert('Invalid email or password', 'error', loginForm);
        return;
    }
    
    // Show success message
    showAlert('Login successful! Redirecting...', 'success', loginForm);
    
    // Login user
    setTimeout(() => {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(user));
        if (rememberMe) {
            localStorage.setItem('rememberMe', 'true');
        }
        window.location.replace('index.html');
    }, 1000);
});

// Authentication Module with Validation and Encryption
// Handles registration, login, logout with password encryption

// Simple password hashing (mock - in production use bcrypt or similar)
function hashPassword(password) {
  // Simple hash function for demo purposes
  // In production, use proper hashing like bcrypt
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}

// Validate email format
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password
function validatePassword(password) {
  return password.length >= 6;
}

// Show message to user
function showMessage(elementId, message, isError = false) {
  const msgElement = document.getElementById(elementId);
  if (msgElement) {
    msgElement.textContent = message;
    msgElement.style.color = isError ? '#dc2626' : '#059669';
    msgElement.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      msgElement.textContent = '';
      msgElement.style.display = 'none';
    }, 5000);
  }
}

// Handle Registration
async function handleRegister(event) {
  event.preventDefault();
  
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const name = document.getElementById('regName').value.trim();
  const role = document.getElementById('regRole')?.value || 'customer';

  // Validation
  if (!validateEmail(email)) {
    showMessage('regMessage', '❌ Please enter a valid email address', true);
    return;
  }

  if (!validatePassword(password)) {
    showMessage('regMessage', '❌ Password must be at least 6 characters', true);
    return;
  }

  if (password !== confirmPassword) {
    showMessage('regMessage', '❌ Passwords do not match', true);
    return;
  }

  if (!name || name.length < 2) {
    showMessage('regMessage', '❌ Please enter your name', true);
    return;
  }

  // Hash password
  const hashedPassword = hashPassword(password);

  // Call API
  const result = await api.register({
    email,
    password: hashedPassword,
    name,
    role
  });

  if (result.success) {
    showMessage('regMessage', '✅ Registration successful! Redirecting to login...', false);
    setTimeout(() => {
      window.location.href = './index.html';
    }, 2000);
  } else {
    showMessage('regMessage', `❌ ${result.message}`, true);
  }
}

// Handle Login
async function handleLogin(event) {
  event.preventDefault();
  
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const msgElement = document.getElementById('message');

  // Validation
  if (!validateEmail(email)) {
    showMessage('message', '❌ Please enter a valid email address', true);
    return;
  }

  if (!password) {
    showMessage('message', '❌ Please enter your password', true);
    return;
  }

  // For login, we need to handle both hashed and plain text passwords
  // The API will handle the comparison logic
  // We'll pass both hashed and plain text for backward compatibility
  const hashedPassword = hashPassword(password);

  // Call API (API will handle plain text vs hashed comparison)
  const result = await api.login(email, password, hashedPassword);

  if (result.success) {
    // Store user in session
    localStorage.setItem('currentUser', JSON.stringify(result.user));
    localStorage.setItem('sessionStart', Date.now().toString());
    
    // Initialize session management
    if (typeof initSession === 'function') {
      initSession();
    }

    // Redirect based on role
    if (result.user.role === 'admin') {
      window.location.href = './pages/dashboard_admin.html';
    } else {
      // Customer goes to loan form
      window.location.href = './pages/loan_form.html';
    }
  } else {
    showMessage('message', `❌ ${result.message}`, true);
  }
}

// Handle Logout
async function handleLogout() {
  await api.logout();
  localStorage.removeItem('currentUser');
  localStorage.removeItem('sessionStart');
  localStorage.removeItem('sessionToken');
  window.location.href = '../index.html';
}

// Initialize auth forms
document.addEventListener('DOMContentLoaded', async () => {
  // Initialize API and ensure data is loaded
  await api.initStorage();

  // Register form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Login form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }
});


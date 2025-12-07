// Session Management Module
// Handles session timeout, access control, and auto-logout

const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes in milliseconds

// Initialize session
function initSession() {
  const sessionStart = localStorage.getItem('sessionStart');
  if (!sessionStart) {
    localStorage.setItem('sessionStart', Date.now().toString());
  }
  
  // Generate session token
  const sessionToken = generateSessionToken();
  localStorage.setItem('sessionToken', sessionToken);
  
  // Start session monitoring
  startSessionMonitoring();
}

// Generate a simple session token
function generateSessionToken() {
  return 'token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Check if session is valid
function isSessionValid() {
  const sessionStart = localStorage.getItem('sessionStart');
  const currentUser = localStorage.getItem('currentUser');
  
  if (!sessionStart || !currentUser) {
    return false;
  }

  const sessionAge = Date.now() - parseInt(sessionStart);
  return sessionAge < SESSION_TIMEOUT;
}

// Check session and redirect if invalid
function checkSession() {
  if (!isSessionValid()) {
    // Session expired
    clearSession();
    if (!window.location.pathname.includes('index.html') && 
        !window.location.pathname.includes('register.html')) {
      window.location.href = '../pages/error.html?reason=session_expired';
    }
    return false;
  }
  
  return true;
}

// Clear session
function clearSession() {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('sessionStart');
  localStorage.removeItem('sessionToken');
}

// Start monitoring session
function startSessionMonitoring() {
  // Check session every minute
  setInterval(() => {
    if (!checkSession()) {
      return;
    }
  }, 60 * 1000);

  // Check on page visibility change
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkSession();
    }
  });

  // Check on user activity
  let activityTimeout;
  const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
  
  events.forEach(event => {
    document.addEventListener(event, () => {
      clearTimeout(activityTimeout);
      activityTimeout = setTimeout(() => {
        if (!checkSession()) {
          return;
        }
        // Update session start on activity
        localStorage.setItem('sessionStart', Date.now().toString());
      }, 5 * 60 * 1000); // 5 minutes of inactivity
    }, true);
  });
}

// Require authentication for protected pages
function requireAuth() {
  const currentUser = localStorage.getItem('currentUser');
  
  if (!currentUser) {
    window.location.href = '../index.html';
    return null;
  }

  if (!checkSession()) {
    return null;
  }

  return JSON.parse(currentUser);
}

// Get current user
function getCurrentUser() {
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) return null;
  
  if (!checkSession()) {
    return null;
  }
  
  return JSON.parse(userStr);
}

// Initialize session on page load
document.addEventListener('DOMContentLoaded', () => {
  const currentUser = localStorage.getItem('currentUser');
  
  // Only initialize session if user is logged in
  if (currentUser) {
    initSession();
  }
});


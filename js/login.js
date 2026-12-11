/* ================================================================
   login.js
   Runs only on: login.html
   Handles: the decorative hour-block pattern, the HOD/Faculty role
   toggle, password validation before redirecting to the dashboard,
   and the Forgot Password / Create New Password screens.
================================================================ */

// decorative hour-block strip on the dark left panel
let bbHtml = '';
for (let i = 0; i < 20; i++) {
  bbHtml += `<div class="bb ${i < 13 ? 'on' : ''}"></div>`;
}
document.getElementById('brand-blocks').innerHTML = bbHtml;

let selectedRole = 'hod'; // tracks which role is currently selected ('admin', 'hod', 'faculty')

// requires 8+ characters, at least one number, at least one special character
const pwPattern = /^(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{8,}$/;

// Format display role name (e.g. 'admin' -> 'Admin Sign in')
function getRoleTitle(role) {
  if (role === 'admin') return 'Admin Sign in';
  if (role === 'faculty') return 'Faculty Sign in';
  return 'HOD Sign in';
}

// Navigates from Role Selection to the Sign-in form for the chosen role
function chooseRoleAndOpenLogin(role) {
  selectedRole = role;
  
  // Update heading
  const heading = document.getElementById('role-signin-heading');
  if (heading) {
    heading.textContent = getRoleTitle(role);
  }

  // Pre-fill saved credentials for the selected role
  populateSavedCredentials();

  // Clear any existing errors
  const pwInput = document.getElementById('login-password');
  const pwError = document.getElementById('pw-error');
  if (pwInput) pwInput.classList.remove('invalid');
  if (pwError) pwError.classList.remove('show');

  // Update browser URL query param cleanly without reload (?role=admin, ?role=hod, etc.)
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('role', role);
    window.history.pushState({}, '', url);
  } catch (_) {}

  // Show sign-in view, hide role-select
  showOnly('signin-section');
}

// Return to Role Selection screen
function backToRoleSelection(event) {
  if (event) event.preventDefault();
  
  // Remove ?role= from URL cleanly
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('role');
    window.history.pushState({}, '', url);
  } catch (_) {}

  showOnly('role-select-section');
}

// Helper: Clean inputs when switching roles (never auto-populate passwords)
function populateSavedCredentials() {
  const emailInput = document.getElementById('login-email');
  const pwInput = document.getElementById('login-password');
  const rememberCheckbox = document.getElementById('remember-me');
  if (!emailInput || !pwInput) return;

  // Always reset password input to blank for security
  pwInput.value = '';

  // Only remember email if user opted in for that specific role
  const storageKey = `saved_email_${selectedRole}`;
  const savedEmail = localStorage.getItem(storageKey);

  if (savedEmail) {
    emailInput.value = savedEmail;
    if (rememberCheckbox) rememberCheckbox.checked = true;
  } else {
    emailInput.value = '';
    if (rememberCheckbox) rememberCheckbox.checked = false;
  }
}

// Backward compatibility alias if needed
function selectRole(role) {
  chooseRoleAndOpenLogin(role);
}

async function doLogin() {
  const emailInput = document.getElementById('login-email');
  const email = emailInput ? emailInput.value.trim() : '';
  const pwInput = document.getElementById('login-password');
  const pwError = document.getElementById('pw-error');
  const rememberCheckbox = document.getElementById('remember-me');

  // Check password format
  if (!pwPattern.test(pwInput.value)) {
    pwInput.classList.add('invalid');
    pwError.classList.add('show');
    return;
  }

  pwInput.classList.remove('invalid');
  pwError.classList.remove('show');

  try {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email,
        password: pwInput.value,
        role: selectedRole
      })
    });

    const result = await response.json();

    if (result.success) {
      // 1. Save user session so dashboards know who is logged in
      sessionStorage.setItem('currentUser', JSON.stringify(result.user));

      // 2. Remember only the email if checked (never save plain passwords)
      const storageKey = `saved_email_${selectedRole}`;
      if (rememberCheckbox && rememberCheckbox.checked) {
        localStorage.setItem(storageKey, email);
      } else {
        localStorage.removeItem(storageKey);
      }

      // Also clean up any old plain-text credentials stored previously
      ['admin', 'hod', 'faculty'].forEach(r => localStorage.removeItem(`saved_creds_${r}`));

      alert('Login successful!');

      window.location.href =
        result.user.role === 'admin'
          ? 'admin/dashboard.html'
          : result.user.role === 'hod'
            ? 'hod/dashboard.html'
            : 'faculty/dashboard.html';

    } else {
      alert(result.message);
    }

  } catch (error) {
    console.error(error);
    alert('Cannot connect to the server. Please make sure server.js is running.');
  }
}

// Populate saved credentials and handle ?role= on first page load
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const roleParam = urlParams.get('role');

  if (roleParam && ['admin', 'hod', 'faculty'].includes(roleParam.toLowerCase())) {
    chooseRoleAndOpenLogin(roleParam.toLowerCase());
  } else {
    showOnly('role-select-section');
  }
});

// clears the red error live, as soon as the typed password becomes valid
document.getElementById('login-password').addEventListener('input', function () {
  if (pwPattern.test(this.value)) {
    this.classList.remove('invalid');
    document.getElementById('pw-error').classList.remove('show');
  }
});

// ================================================================
// FORGOT PASSWORD
// ================================================================

// shows one screen and hides the other sections
function showOnly(id) {
  const sections = ['role-select-section', 'signin-section', 'forgot-password-section', 'create-password-section'];
  sections.forEach(secId => {
    const el = document.getElementById(secId);
    if (el) el.style.display = (secId === id) ? 'block' : 'none';
  });
}

function showForgotPassword(event) {
  event.preventDefault();
  showOnly('forgot-password-section');
}

function backToLogin(event) {
  if (event) event.preventDefault();
  showOnly('signin-section');
}

let resetTargetEmail = '';

function continueReset() {
  const email = document.getElementById('reset-email').value.trim();
  if (email === '') {
    alert('Please enter your college email.');
    return;
  }
  resetTargetEmail = email;
  showOnly('create-password-section');
}

async function updatePassword() {
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (newPassword === '' || confirmPassword === '') {
    alert('Please enter both passwords.');
    return;
  }
  if (newPassword !== confirmPassword) {
    alert('Passwords do not match.');
    return;
  }
  if (!pwPattern.test(newPassword)) {
    alert('Password must be at least 8 characters and include a number and a special character.');
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: resetTargetEmail, newPassword })
    });

    const result = await res.json();

    if (result.success) {
      alert(result.message || 'Password updated successfully! You can now log in.');
      document.getElementById('new-password').value = '';
      document.getElementById('confirm-password').value = '';
      document.getElementById('reset-email').value = '';
      showOnly('signin-section');
    } else {
      alert(result.message || 'Could not update password.');
    }
  } catch (err) {
    console.error(err);
    alert('Cannot connect to server. Please make sure server.js is running.');
  }
}
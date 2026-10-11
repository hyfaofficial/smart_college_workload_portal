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

let selectedRole = 'hod'; // tracks which pill (HOD / Faculty) is currently selected

// requires 8+ characters, at least one number, at least one special character
const pwPattern = /^(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{8,}$/;

function selectRole(role) {
  selectedRole = role;
  document.getElementById('role-hod-btn').classList.toggle('active', role === 'hod');
  document.getElementById('role-faculty-btn').classList.toggle('active', role === 'faculty');
}

async function doLogin() {
  const email = document.querySelector('#signin-section input[type="email"]').value.trim();
  const pwInput = document.getElementById('login-password');
  const pwError = document.getElementById('pw-error');

  // Check password format
  if (!pwPattern.test(pwInput.value)) {
    pwInput.classList.add('invalid');
    pwError.classList.add('show');
    return;
  }

  pwInput.classList.remove('invalid');
  pwError.classList.remove('show');

  try {
    const response = await fetch('/api/login', {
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
      alert('Login successful!');

      window.location.href =
        selectedRole === 'hod'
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

// shows one screen and hides the other two
function showOnly(id) {
  document.getElementById('signin-section').style.display = 'none';
  document.getElementById('forgot-password-section').style.display = 'none';
  document.getElementById('create-password-section').style.display = 'none';
  document.getElementById(id).style.display = 'block';
}

function showForgotPassword(event) {
  event.preventDefault();
  showOnly('forgot-password-section');
}

function backToLogin(event) {
  if (event) event.preventDefault();
  showOnly('signin-section');
}

function continueReset() {
  const email = document.getElementById('reset-email').value.trim();
  if (email === '') {
    alert('Please enter your college email.');
    return;
  }
  showOnly('create-password-section');
}

function updatePassword() {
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

  alert('Password updated successfully!');
  showOnly('signin-section');
}
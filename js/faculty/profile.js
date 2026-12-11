/* ================================================================
   faculty/profile.js — Profile & Password Management
   Runs only on: faculty/profile.html
   Connects profile details and password changes directly to SQLite.
================================================================ */

const currentUser = getCurrentUser();
const pwPattern = /^(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{8,}$/;

async function loadProfile() {
  if (!currentUser) return;
  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/profile/${lookupId}`);
    const data = await res.json();

    if (data.success && data.profile) {
      const p = data.profile;
      document.getElementById('profile-name').value = p.name || '';
      document.getElementById('profile-email').value = p.email || currentUser.email || '';
      document.getElementById('profile-dept').value = p.department || 'MCA';
      document.getElementById('profile-designation').value = p.designation || 'Faculty';
      document.getElementById('profile-phone').value = p.phone || '';

      // Update session
      currentUser.name = p.name;
      currentUser.phone = p.phone;
      sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
  } catch (err) {
    console.error('Error loading profile:', err);
  }
}

// ── Save Profile Details ──────────────────────────────────────────
async function saveProfile() {
  if (!currentUser) return;
  const name = document.getElementById('profile-name').value.trim();
  const phone = document.getElementById('profile-phone').value.trim();
  const msgBox = document.getElementById('profile-msg');
  const btn = document.getElementById('save-profile-btn');

  if (!name) {
    alert('Please enter your full name.');
    return;
  }

  if (phone !== '' && phone.replace(/\D/g, '').length < 10) {
    alert('Please enter a valid phone number (at least 10 digits).');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Saving…';

  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/profile/${lookupId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone })
    });
    const result = await res.json();

    if (result.success) {
      alert(result.message || 'Profile saved successfully!');
      if (msgBox) {
        msgBox.style.color = 'green';
        msgBox.textContent = 'Profile updated successfully!';
        setTimeout(() => { msgBox.textContent = ''; }, 3000);
      }
      currentUser.name = name;
      currentUser.phone = phone;
      sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      alert(result.message || 'Could not update profile.');
    }
  } catch (err) {
    console.error('Save profile error:', err);
    alert('Network error updating profile.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Profile';
  }
}

// ── Change Password ───────────────────────────────────────────────
async function updatePassword() {
  if (!currentUser) return;
  const current = document.getElementById('current-password').value;
  const newPw = document.getElementById('new-password').value;
  const confirmPw = document.getElementById('confirm-password').value;
  const msgBox = document.getElementById('pw-msg');
  const btn = document.getElementById('update-pw-btn');

  if (!current) {
    alert('Please enter your current password.');
    return;
  }
  if (!pwPattern.test(newPw)) {
    alert('Password must be at least 8 characters and include a number and a special character.');
    return;
  }
  if (newPw !== confirmPw) {
    alert('New passwords do not match.');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Updating…';

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: currentUser.id,
        current_password: current,
        new_password: newPw
      })
    });
    const result = await res.json();

    if (result.success) {
      alert('Password updated successfully!');
      document.getElementById('current-password').value = '';
      document.getElementById('new-password').value = '';
      document.getElementById('confirm-password').value = '';
      if (msgBox) {
        msgBox.style.color = 'green';
        msgBox.textContent = 'Password updated successfully!';
        setTimeout(() => { msgBox.textContent = ''; }, 3000);
      }
    } else {
      alert(result.message || 'Could not change password.');
    }
  } catch (err) {
    console.error('Password change error:', err);
    alert('Network error changing password.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Update Password';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadProfile);
} else {
  loadProfile();
}

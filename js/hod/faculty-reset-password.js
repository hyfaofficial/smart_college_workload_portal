/* ================================================================
   hod/faculty-reset-password.js — Reset Faculty Password
   Runs only on: hod/faculty-reset-password.html
   Loads real faculty from DB. HOD types a new password and saves it.
================================================================ */

const select  = document.getElementById('reset-password-select');
const saveBtn = document.querySelector('.btn-primary');

// ── Message box (inserted after the button) ───────────────────────
const msgBox = document.createElement('p');
msgBox.style.cssText = 'margin-top:12px;font-weight:600;';
saveBtn.insertAdjacentElement('afterend', msgBox);

// ── New password input (inserted between select and button) ───────
const pwLabel = document.createElement('label');
pwLabel.textContent = 'New Password (min 8 characters)';
pwLabel.style.cssText = 'display:block;margin-top:14px;margin-bottom:6px;font-weight:600;';

const pwInput = document.createElement('input');
pwInput.type = 'password';
pwInput.id   = 'new-faculty-password';
pwInput.placeholder = '••••••••';
pwInput.style.cssText = 'width:100%;padding:8px;border:1px solid #DCDFD8;border-radius:4px;margin-bottom:12px;';

// Insert label + input before the button
saveBtn.insertAdjacentElement('beforebegin', pwLabel);
saveBtn.insertAdjacentElement('beforebegin', pwInput);

// ── Load real faculty into dropdown ──────────────────────────────
async function loadFacultyDropdown() {
  select.innerHTML = '<option value="">Loading…</option>';

  try {
    const res  = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      select.innerHTML = '<option value="">No faculty found</option>';
      return;
    }

    select.innerHTML = data.faculty.map(f =>
      `<option value="${f.id}">${f.name} (${f.email})</option>`
    ).join('');

  } catch (err) {
    console.error('Error loading faculty:', err);
    select.innerHTML = '<option value="">Error loading faculty</option>';
  }
}

// ── Reset Password button ─────────────────────────────────────────
saveBtn.textContent = 'Reset Password';

saveBtn.addEventListener('click', async () => {
  const selectedId  = parseInt(select.value, 10);
  const newPassword = pwInput.value;

  if (!selectedId) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Please select a faculty member.';
    return;
  }

  if (!newPassword || newPassword.length < 8) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Password must be at least 8 characters.';
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Resetting…';
  msgBox.textContent = '';

  try {
    const res    = await fetch(`${API_BASE_URL}/api/faculty/${selectedId}/reset-password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword })
    });
    const result = await res.json();

    if (result.success) {
      msgBox.style.color = 'green';
      msgBox.textContent = result.message;
      pwInput.value = '';
    } else {
      msgBox.style.color = 'red';
      msgBox.textContent = result.message || 'Could not reset password.';
    }
  } catch (err) {
    console.error('Reset error:', err);
    msgBox.style.color = 'red';
    msgBox.textContent = 'Network error. Make sure the server is running.';
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Reset Password';
  }
});

// ── Notification badge ────────────────────────────────────────────
document.getElementById('notify-badge').textContent = '';

// ── Run on page load ──────────────────────────────────────────────
loadFacultyDropdown();

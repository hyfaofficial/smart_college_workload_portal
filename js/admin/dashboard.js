/* ================================================================
   admin/dashboard.js — Admin Console: HOD Management
   Runs only on: admin/dashboard.html
   Handles: Loading active HODs (with password & phone), assigning
   new HODs (including phone number), and removing HOD accounts.
================================================================ */

async function loadHods() {
  const tbody = document.getElementById('hod-table-body');
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/hods`);
    const data = await res.json();

    if (data.success && data.hods && data.hods.length > 0) {
      tbody.innerHTML = data.hods.map(h => `
        <tr style="border-bottom:1px solid #EEE;">
          <td style="padding:10px 8px;font-weight:600;">${h.name}</td>
          <td style="padding:10px 8px;color:#555;">${h.email}</td>
          <td style="padding:10px 8px;font-family:monospace;color:#444;">
            ${h.plain_password
              ? `<span title="Plain-text password stored for admin reference">${h.plain_password}</span>`
              : '<span style="color:#999;font-style:italic;">—</span>'}
          </td>
          <td style="padding:10px 8px;color:#555;">${h.phone || '<span style="color:#999;">—</span>'}</td>
          <td style="padding:10px 8px;">
            <span style="background:#E4F0EC;color:#2F7A6D;padding:3px 10px;border-radius:12px;font-weight:600;font-size:12px;">${h.department}</span>
          </td>
          <td style="padding:10px 8px;">
            <span style="background:#E4F0EC;color:#2F7A6D;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;">Active</span>
          </td>
          <td style="padding:10px 8px;text-align:right;">
            <button onclick="openEditHodModal(${h.id}, '${h.name.replace(/'/g, "\\'")}', '${h.department}', '${h.phone || ''}')" style="background:#EBF5F0;color:#2F7A6D;border:1px solid #C4E3D7;border-radius:4px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;margin-right:6px;">Edit</button>
            <button onclick="removeHod(${h.id}, '${h.name.replace(/'/g, "\\'")}')" style="background:#FBEAE8;color:#B14732;border:1px solid #F6D5D0;border-radius:4px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;">Remove</button>
          </td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = `<tr><td colspan="7" style="padding:12px;text-align:center;color:#777;">No HODs assigned yet. Add one above!</td></tr>`;
    }
  } catch (err) {
    console.error('Error loading HODs:', err);
    tbody.innerHTML = `<tr><td colspan="7" style="padding:12px;text-align:center;color:red;">Failed to load HODs from server.</td></tr>`;
  }
}

async function removeHod(id, name) {
  if (!confirm(`Are you sure you want to remove ${name} as HOD?`)) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/hod/${id}`, {
      method: 'DELETE'
    });
    const result = await res.json();

    if (result.success) {
      alert(result.message);
      loadHods();
    } else {
      alert(result.message || 'Could not remove HOD.');
    }
  } catch (e) {
    console.error('Error removing HOD:', e);
    alert('Network error removing HOD.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const addBtn = document.getElementById('add-hod-btn');

  if (addBtn) {
    addBtn.addEventListener('click', async () => {
      const name     = document.getElementById('hod-name').value.trim();
      const email    = document.getElementById('hod-email').value.trim();
      const password = document.getElementById('hod-password').value;
      const department = document.getElementById('hod-dept').value;
      const phone    = document.getElementById('hod-phone').value.trim(); // ← phone field
      const msg      = document.getElementById('hod-message');

      if (!name || !email || !password) {
        msg.style.color = 'red';
        msg.textContent = 'Please fill all required fields (Name, Email, Password).';
        return;
      }

      if (password.length < 8) {
        msg.style.color = 'red';
        msg.textContent = 'Password must be at least 8 characters.';
        return;
      }

      addBtn.disabled = true;
      addBtn.textContent = 'Saving…';

      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/hod`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, department, phone }) // ← includes phone
        });
        const result = await res.json();

        if (result.success) {
          msg.style.color = 'green';
          msg.textContent = result.message;
          document.getElementById('hod-name').value    = '';
          document.getElementById('hod-email').value   = '';
          document.getElementById('hod-password').value = '';
          document.getElementById('hod-phone').value   = '';
          loadHods();
        } else {
          msg.style.color = 'red';
          msg.textContent = result.message;
        }
      } catch (e) {
        console.error('Error adding HOD:', e);
        msg.style.color = 'red';
        msg.textContent = 'Network error creating HOD.';
      } finally {
        addBtn.disabled = false;
        addBtn.textContent = 'Assign HOD →';
      }
    });
  }

  loadHods();
});

// ================================================================
// SHOW / HIDE PASSWORD & EDIT HOD MODAL LOGIC
// ================================================================

// (togglePasswordVisibility is provided globally by auth-guard.js)

let currentEditingHodId = null;

function openEditHodModal(id, name, department, phone) {
  currentEditingHodId = id;
  document.getElementById('edit-hod-id').value = id;
  document.getElementById('edit-hod-name').value = name || '';
  document.getElementById('edit-hod-dept').value = department || 'MCA';
  document.getElementById('edit-hod-phone').value = phone || '';
  document.getElementById('edit-hod-password').value = '';
  document.getElementById('edit-hod-msg').textContent = '';
  document.getElementById('edit-hod-modal').style.display = 'flex';
}

function closeEditHodModal() {
  document.getElementById('edit-hod-modal').style.display = 'none';
  currentEditingHodId = null;
}

async function saveHodChanges() {
  const id = currentEditingHodId;
  const name = document.getElementById('edit-hod-name').value.trim();
  const department = document.getElementById('edit-hod-dept').value;
  const phone = document.getElementById('edit-hod-phone').value.trim();
  const password = document.getElementById('edit-hod-password').value;
  const msg = document.getElementById('edit-hod-msg');
  const saveBtn = document.getElementById('save-hod-btn');

  if (!name) {
    msg.style.color = 'red';
    msg.textContent = 'Please enter HOD name.';
    return;
  }

  if (password && password.length < 8) {
    msg.style.color = 'red';
    msg.textContent = 'Password must be at least 8 characters.';
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/hod/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, department, phone, password })
    });
    const result = await res.json();

    if (result.success) {
      alert(result.message);
      closeEditHodModal();
      loadHods();
    } else {
      msg.style.color = 'red';
      msg.textContent = result.message || 'Error updating HOD.';
    }
  } catch (err) {
    console.error(err);
    msg.style.color = 'red';
    msg.textContent = 'Network error updating HOD.';
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
  }
}

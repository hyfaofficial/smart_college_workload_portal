/* ================================================================
   hod/faculty-edit.js — Edit Faculty
   Runs only on: hod/faculty-edit.html
   Loads real faculty from DB, auto-fills the form, saves via API.
================================================================ */

let facultyList = []; // stores the full list fetched from server

const select = document.getElementById('edit-faculty-select');
const msgBox = document.createElement('p');
msgBox.id = 'edit-msg';
msgBox.style.cssText = 'margin-top:12px;font-weight:600;';

// ── Load real faculty into the dropdown ───────────────────────────
async function loadFacultyDropdown() {
  select.innerHTML = '<option value="">Loading…</option>';

  try {
    const res  = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      select.innerHTML = '<option value="">No faculty found</option>';
      return;
    }

    facultyList = data.faculty;
    select.innerHTML = facultyList.map(f =>
      `<option value="${f.id}">${f.name}</option>`
    ).join('');

    // Auto-fill form with the first faculty member
    fillForm(facultyList[0]);

  } catch (err) {
    console.error('Error loading faculty:', err);
    select.innerHTML = '<option value="">Error loading faculty</option>';
  }
}

// ── Fill form fields when a faculty is selected ───────────────────
function fillForm(f) {
  document.getElementById('edit-name').value        = f.name        || '';
  document.getElementById('edit-email').value       = f.email       || '';
  document.getElementById('edit-dept').value        = f.department  || '';
  document.getElementById('edit-designation').value = f.designation || '';
  document.getElementById('edit-hours').value       = f.weekly_available_hours != null ? f.weekly_available_hours : 20;
  msgBox.textContent = '';
}

// When dropdown changes, fill the form with that faculty's data
select.addEventListener('change', function () {
  const chosen = facultyList.find(f => f.id === parseInt(this.value));
  if (chosen) fillForm(chosen);
});

// ── Save Changes button ───────────────────────────────────────────
const saveBtn = document.querySelector('.btn-primary');
saveBtn.insertAdjacentElement('afterend', msgBox);

saveBtn.addEventListener('click', async () => {
  const selectedId = parseInt(select.value, 10);
  if (!selectedId) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Please select a faculty member.';
    return;
  }

  const name        = document.getElementById('edit-name').value.trim();
  const department  = document.getElementById('edit-dept').value.trim();
  const designation = document.getElementById('edit-designation').value.trim();
  const hours       = document.getElementById('edit-hours').value;

  if (!name || !department || !designation) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Name, department, and designation cannot be empty.';
    return;
  }

  if (hours === '' || Number(hours) < 0 || Number(hours) > 168) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Weekly hours must be between 0 and 168.';
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';
  msgBox.textContent = '';

  try {
    const res    = await fetch(`${API_BASE_URL}/api/faculty/${selectedId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, department, designation, weekly_available_hours: Number(hours) })
    });
    const result = await res.json();

    if (result.success) {
      msgBox.style.color = 'green';
      msgBox.textContent = result.message;
      // Refresh dropdown so the updated name shows
      await loadFacultyDropdown();
    } else {
      msgBox.style.color = 'red';
      msgBox.textContent = result.message || 'Could not save changes.';
    }
  } catch (err) {
    console.error('Save error:', err);
    msgBox.style.color = 'red';
    msgBox.textContent = 'Network error. Make sure the server is running.';
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
  }
});

// ── Notification badge ────────────────────────────────────────────
document.getElementById('notify-badge').textContent = '';

// ── Run on page load ──────────────────────────────────────────────
loadFacultyDropdown();

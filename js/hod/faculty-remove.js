/* ================================================================
   hod/faculty-remove.js — Remove Faculty
   Runs only on: hod/faculty-remove.html
   Fetches real faculty from the database and deletes them via API.
================================================================ */

const table = document.getElementById('remove-faculty-table');

// ── Load faculty from the real database ──────────────────────────
async function loadFaculty() {
  table.innerHTML = `<tr><th>Name</th><th>Email</th><th>Department</th><th>Designation</th><th>Status</th><th></th></tr>
                     <tr><td colspan="6" style="padding:14px;text-align:center;color:#888;">Loading…</td></tr>`;

  try {
    const res  = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      table.innerHTML = `<tr><th>Name</th><th>Email</th><th>Department</th><th>Designation</th><th>Status</th><th></th></tr>
                         <tr><td colspan="6" style="padding:14px;text-align:center;color:#888;">No faculty members found.</td></tr>`;
      return;
    }

    // Build one row per real faculty member
    const header = `<tr>
      <th>Name</th>
      <th>Email</th>
      <th>Department</th>
      <th>Designation</th>
      <th>Status</th>
      <th></th>
    </tr>`;

    const rows = data.faculty.map(f => `
      <tr id="faculty-row-${f.id}">
        <td>${f.name}</td>
        <td style="color:#555;">${f.email}</td>
        <td>${f.department}</td>
        <td>${f.designation || '—'}</td>
        <td><span class="pill done">Active</span></td>
        <td>
          <button class="btn-ghost"
                  onclick="removeFaculty(${f.id}, '${f.name.replace(/'/g, "\\'")}')">
            Remove
          </button>
        </td>
      </tr>`).join('');

    table.innerHTML = header + rows;

  } catch (err) {
    console.error('Error loading faculty:', err);
    table.innerHTML = `<tr><td colspan="6" style="padding:14px;text-align:center;color:red;">
                         Failed to load faculty. Make sure the server is running.
                       </td></tr>`;
  }
}

// ── Delete a faculty member ───────────────────────────────────────
async function removeFaculty(id, name) {
  if (!confirm(`Remove ${name}?\n\nThis will permanently delete their account and profile.`)) return;

  try {
    const res    = await fetch(`${API_BASE_URL}/api/faculty/${id}`, { method: 'DELETE' });
    const result = await res.json();

    if (result.success) {
      alert(result.message);
      // Remove the row from the table immediately — no full reload needed
      const row = document.getElementById(`faculty-row-${id}`);
      if (row) row.remove();

      // If the table is now empty (only the header row left), show a message
      const remaining = table.querySelectorAll('tr[id^="faculty-row-"]').length;
      if (remaining === 0) {
        table.innerHTML += `<tr><td colspan="6" style="padding:14px;text-align:center;color:#888;">No faculty members remaining.</td></tr>`;
      }
    } else {
      alert('Error: ' + (result.message || 'Could not remove faculty.'));
    }
  } catch (err) {
    console.error('Remove error:', err);
    alert('Network error. Make sure the server is running.');
  }
}

// ── Notification badge ────────────────────────────────────────────
document.getElementById('notify-badge').textContent = '';

// ── Run on page load ──────────────────────────────────────────────
loadFaculty();

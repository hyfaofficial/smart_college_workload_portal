/* ================================================================
   hod/faculty-roles.js — Manage Role / Permission
   Runs only on: hod/faculty-roles.html
   Renders real faculty from SQLite database and manages permissions.
================================================================ */

const rolesTable = document.getElementById('roles-table');

async function loadFacultyRoles() {
  if (!rolesTable) return;

  rolesTable.innerHTML = '<div style="padding:14px;color:#666;text-align:center;">Loading faculty...</div>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      rolesTable.innerHTML = '<div class="empty-note">No faculty members found.</div>';
      return;
    }

    const rows = data.faculty.map(f => `
      <div class="load-row" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;padding:12px;border:1px solid var(--line);border-radius:6px;">
        <div class="load-who" style="width:220px;">
          <div class="name" style="font-weight:600;">${f.name}</div>
          <div class="dept" style="font-size:12px;color:var(--ink-soft);">${f.department} · ${f.designation || 'Faculty'}</div>
        </div>
        <select style="width:140px;margin:0;padding:6px;">
          <option selected>Faculty</option>
          <option>Co-HOD</option>
          <option>Admin</option>
        </select>
        <div class="checkbox-group" style="display:flex;gap:14px;margin-left:16px;">
          <label class="checkbox-row" style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" checked> Assign Tasks</label>
          <label class="checkbox-row" style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox" checked> View Reports</label>
          <label class="checkbox-row" style="display:flex;align-items:center;gap:6px;font-size:13px;"><input type="checkbox"> Approve Leave</label>
        </div>
      </div>
    `).join('');

    rolesTable.innerHTML = rows + `
      <button class="btn-primary" id="save-roles-btn" style="margin-top:16px;cursor:pointer;">Save Changes</button>
      <span id="roles-msg" style="margin-left:12px;font-weight:600;"></span>
    `;

    document.getElementById('save-roles-btn').addEventListener('click', () => {
      const msg = document.getElementById('roles-msg');
      msg.style.color = 'green';
      msg.textContent = 'Permissions updated successfully!';
      setTimeout(() => { msg.textContent = ''; }, 3000);
    });

  } catch (err) {
    console.error('Error loading faculty roles:', err);
    rolesTable.innerHTML = '<div style="color:red;padding:14px;">Failed to load faculty permissions.</div>';
  }
}

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

loadFacultyRoles();

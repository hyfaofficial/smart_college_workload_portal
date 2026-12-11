/* ================================================================
   faculty/dashboard.js — My Tasks
   Runs only on: faculty/dashboard.html
   Displays the logged-in faculty member's real name, dynamic workload
   counters, real tasks assigned by the HOD, and allows status updates.
================================================================ */

const currentUser = getCurrentUser();

async function loadFacultyDashboard() {
  if (!currentUser) return;

  // 1. Update header with real name & department
  const descElem = document.getElementById('fac-user-desc');
  if (descElem) {
    descElem.textContent = `Signed in as ${currentUser.name || currentUser.email} · ${currentUser.department || 'MCA'}`;
  }

  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/dashboard/${lookupId}`);
    const data = await res.json();

    if (!data.success) {
      console.error('Error loading dashboard:', data.message);
      return;
    }

    const { stats, tasks, faculty } = data;

    // Update session with any fresh details
    if (faculty) {
      currentUser.faculty_id = faculty.id;
      currentUser.user_id = faculty.user_id;
      currentUser.name = faculty.name;
      currentUser.department = faculty.department;
      sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
      if (descElem) descElem.textContent = `Signed in as ${faculty.name} · ${faculty.department || 'MCA'}`;
    }

    // 2. Update workload counters
    const assignedElem = document.getElementById('fac-assigned-hours');
    const remainingElem = document.getElementById('fac-remaining-capacity');
    const openTasksElem = document.getElementById('fac-open-tasks');

    if (assignedElem) assignedElem.textContent = `${stats.assigned_hours || 0}h`;
    if (remainingElem) remainingElem.textContent = `${stats.remaining_capacity || 0}h`;
    if (openTasksElem) openTasksElem.textContent = stats.open_tasks || 0;

    // 3. Render assigned tasks
    const tbody = document.getElementById('faculty-tasks-body');
    if (tbody) {
      if (!tasks || tasks.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align:center;padding:16px;color:#888;">
              No tasks assigned yet. New tasks assigned by your HOD will appear here.
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = tasks.map(t => {
          const currentStatus = t.status || 'Assigned';
          return `
            <tr>
              <td>
                <b>${t.title}</b>
                ${t.description ? `<div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">${t.description}</div>` : ''}
              </td>
              <td class="mono">${t.workload_hours}h</td>
              <td class="mono">${t.deadline || '—'}</td>
              <td>
                <select onchange="updateTaskStatus(${t.id}, this.value)" style="padding:4px 8px;font-size:12.5px;border-radius:4px;border:1px solid var(--line);">
                  <option value="Assigned" ${currentStatus === 'Assigned' ? 'selected' : ''}>Assigned</option>
                  <option value="Pending" ${currentStatus === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="In Progress" ${currentStatus === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Pending Reassignment" ${currentStatus === 'Pending Reassignment' ? 'selected' : ''}>Pending Reassignment</option>
                  <option value="Done" ${currentStatus === 'Done' ? 'selected' : ''}>Done</option>
                </select>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // 4. Update sidebar notification badge
    updateSidebarNotificationBadge();

  } catch (err) {
    console.error('Faculty dashboard error:', err);
    const tbody = document.getElementById('faculty-tasks-body');
    if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="color:red;text-align:center;">Failed to load tasks. Make sure server is running.</td></tr>`;
  }
}

// ── Update task status (Pending / In Progress / Done) ─────────────
async function updateTaskStatus(taskId, newStatus) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    const result = await res.json();

    if (result.success) {
      // Reload dashboard so hours & open tasks recalculate automatically
      loadFacultyDashboard();
    } else {
      alert(result.message || 'Could not update task status.');
    }
  } catch (err) {
    console.error('Status update error:', err);
    alert('Network error updating task status.');
  }
}

// ── Update notification badge count ──────────────────────────────
async function updateSidebarNotificationBadge() {
  const badge = document.getElementById('notify-badge-fac');
  if (!badge || !currentUser) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/notifications/${currentUser.id}`);
    const data = await res.json();
    if (data.success && data.notifications) {
      const unreadCount = data.notifications.filter(n => !n.is_read).length;
      badge.textContent = unreadCount > 0 ? unreadCount : '';
    }
  } catch (e) {}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadFacultyDashboard);
} else {
  loadFacultyDashboard();
}

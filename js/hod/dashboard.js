/* ================================================================
   hod/dashboard.js — HOD Overview
   Runs only on: hod/dashboard.html
   Fetches live department statistics, recent tasks, and capacity
   alerts directly from the SQLite database via API.
================================================================ */

function loadClass(used, total) {
  const ratio = used / total;
  if (used > total) return 'over';
  if (ratio >= 0.85) return 'warn';
  return 'ok';
}

function statusLabel(cls) {
  return cls === 'over' ? 'Overloaded' : cls === 'warn' ? 'Near capacity' : 'Available';
}

async function loadDashboardStats() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/dashboard/stats`);
    const data = await res.json();

    if (!data.success || !data.stats) {
      console.error('Could not load dashboard stats:', data.message);
      return;
    }

    const { stats } = data;

    // 1. Update metric counters
    const facCountElem = document.getElementById('stat-faculty-count');
    const activeTasksElem = document.getElementById('stat-active-tasks');
    const overloadedElem = document.getElementById('stat-overloaded');
    const completionElem = document.getElementById('stat-completion');

    if (facCountElem) facCountElem.textContent = stats.faculty_count;
    if (activeTasksElem) activeTasksElem.textContent = stats.active_tasks;
    if (overloadedElem) overloadedElem.textContent = stats.overloaded;
    if (completionElem) completionElem.textContent = stats.completion_rate;

    // 2. Render recent tasks
    const tbody = document.getElementById('recent-tasks-body');
    if (tbody) {
      if (stats.recent_tasks && stats.recent_tasks.length > 0) {
        tbody.innerHTML = stats.recent_tasks.map(t => {
          const statusClass = t.status === 'Done' ? 'done' : t.status === 'In Progress' ? 'progress' : 'pending';
          return `
            <tr>
              <td><b>${t.title}</b></td>
              <td>${t.faculty_name || 'Unassigned'}</td>
              <td class="mono">${t.workload_hours}h</td>
              <td><span class="pill ${statusClass}">${t.status || 'Assigned'}</span></td>
            </tr>
          `;
        }).join('');
      } else {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align:center;color:var(--ink-soft);padding:14px;">
              No tasks assigned yet. <a href="assign-task.html" style="color:var(--teal);text-decoration:underline;">Assign a task →</a>
            </td>
          </tr>
        `;
      }
    }

    // 3. Render capacity alerts
    const alertsContainer = document.getElementById('overview-alerts');
    if (alertsContainer) {
      if (stats.alerts && stats.alerts.length > 0) {
        alertsContainer.innerHTML = stats.alerts.map(f => {
          const cls = loadClass(f.used, f.total);
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);">
              <div><b>${f.name}</b> <span class="mono" style="color:var(--ink-soft);font-size:12px;">— ${f.used}h / ${f.total}h</span></div>
              <span class="status-badge ${cls}">${statusLabel(cls)}</span>
            </div>
          `;
        }).join('');
      } else {
        alertsContainer.innerHTML = `<div class="empty-note">No capacity issues right now — everyone is within their weekly hours.</div>`;
      }
    }

  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    const tbody = document.getElementById('recent-tasks-body');
    if (tbody) tbody.innerHTML = `<tr><td colspan="4" style="color:red;text-align:center;">Failed to load live data. Make sure server is running.</td></tr>`;
  }
}

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

// Run on page load
loadDashboardStats();

/* ================================================================
   hod/workload.js — Workload Monitor
   Runs only on: hod/workload.html
   Fetches real faculty workload directly from the SQLite database.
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

function renderLoadRow(f) {
  const used = Number(f.used) || 0;
  const total = Number(f.total) || 20;
  const cls = loadClass(used, total);
  const blockClass = cls === 'over' ? 'filled-over' : cls === 'warn' ? 'filled-warn' : 'filled-ok';
  const shown = Math.min(used, total);

  let blocks = '';
  for (let i = 0; i < total; i++) {
    blocks += `<div class="blk ${i < shown ? blockClass : ''}"></div>`;
  }
  if (used > total) {
    for (let i = 0; i < (used - total); i++) {
      blocks += `<div class="blk filled-over"></div>`;
    }
  }

  return `
    <div class="load-row">
      <div class="load-who">
        <div class="name">${f.name}</div>
        <div class="dept">${f.department || 'MCA'} · ${f.designation || 'Faculty'}</div>
      </div>
      <div class="load-blocks">${blocks}</div>
      <div class="load-num">${used}h / ${total}h</div>
      <span class="status-badge ${cls}">${statusLabel(cls)}</span>
    </div>
  `;
}

async function loadWorkloadMonitor() {
  const container = document.getElementById('full-load');
  if (!container) return;

  container.innerHTML = '<div style="padding:16px;text-align:center;color:#666;">Loading live faculty workloads...</div>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      container.innerHTML = '<div class="empty-note">No faculty members found in the department. Add faculty to monitor workloads.</div>';
      return;
    }

    container.innerHTML = data.faculty.map(renderLoadRow).join('');

  } catch (err) {
    console.error('Workload error:', err);
    container.innerHTML = '<div style="color:red;padding:16px;text-align:center;">Failed to load faculty workloads. Please ensure the server is running.</div>';
  }
}

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

// Load live workload on start
loadWorkloadMonitor();

/* ================================================================
   hod/reports.js — Reports
   Runs only on: hod/reports.html
   Renders real faculty semester performance metrics from SQLite,
   and enables one-click CSV export.
================================================================ */

const tbody = document.getElementById('reports-table-body');
const exportBtn = document.getElementById('export-csv-btn');

let reportRows = [];

async function loadReports() {
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/reports`);
    const data = await res.json();

    if (!data.success || !data.reports || data.reports.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:14px;color:#888;">No faculty reports available yet.</td></tr>';
      return;
    }

    reportRows = data.reports;

    tbody.innerHTML = reportRows.map(r => `
      <tr>
        <td><b>${r.name}</b> <span style="font-size:12px;color:var(--ink-soft);">(${r.designation || 'Faculty'})</span></td>
        <td class="mono">${r.tasks_done || 0}</td>
        <td class="mono">${r.tasks_pending || 0}</td>
        <td class="mono">${r.avg_hours ? r.avg_hours + 'h' : '—'}</td>
      </tr>
    `).join('');

  } catch (err) {
    console.error('Error loading reports:', err);
    tbody.innerHTML = '<tr><td colspan="4" style="color:red;text-align:center;padding:14px;">Failed to load report data.</td></tr>';
  }
}

// ── Export CSV Handler ──────────────────────────────────────────
if (exportBtn) {
  exportBtn.addEventListener('click', () => {
    if (!reportRows || reportRows.length === 0) {
      alert('No data to export.');
      return;
    }

    const headers = ['Faculty Name', 'Department', 'Designation', 'Tasks Done', 'Tasks Pending', 'Avg Hours Per Done Task'];
    const csvLines = [headers.join(',')];

    reportRows.forEach(r => {
      const row = [
        `"${(r.name || '').replace(/"/g, '""')}"`,
        `"${(r.department || '').replace(/"/g, '""')}"`,
        `"${(r.designation || '').replace(/"/g, '""')}"`,
        r.tasks_done || 0,
        r.tasks_pending || 0,
        r.avg_hours || 0
      ];
      csvLines.push(row.join(','));
    });

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faculty_workload_report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });
}

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

loadReports();

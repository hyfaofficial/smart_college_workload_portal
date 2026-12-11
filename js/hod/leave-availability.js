/* ================================================================
   hod/leave-availability.js — Leave & Availability
   Runs only on: hod/leave-availability.html
   Renders dynamic calendar with real leaves and live availability
   table populated from the SQLite database.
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

async function loadLeaveAndAvailability() {
  try {
    // 1. Fetch real faculty
    const facRes = await fetch(`${API_BASE_URL}/api/faculty`);
    const facData = await facRes.json();
    const faculty = (facData.success && facData.faculty) ? facData.faculty : [];

    // 2. Fetch real leaves
    const leaveRes = await fetch(`${API_BASE_URL}/api/leaves`);
    const leaveData = await leaveRes.json();
    const leaves = (leaveData.success && leaveData.leaves) ? leaveData.leaves : [];

    // Map leaves by date: { 'YYYY-MM-DD': [{ name, status }] }
    const leaveMap = {};
    leaves.forEach(l => {
      const dateKey = l.start_date;
      if (!leaveMap[dateKey]) leaveMap[dateKey] = [];
      leaveMap[dateKey].push({
        name: l.faculty_name,
        status: (l.status || 'pending').toLowerCase()
      });
    });

    // 3. Build dynamic calendar for current month
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let calHtml = `<h3 style="margin-bottom:14px;">${monthNames[month]} ${year}</h3>`;
    calHtml += `<div class="cal-grid cal-dow">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div>${d}</div>`).join('')}</div>`;
    calHtml += `<div class="cal-grid">`;
    for (let i = 0; i < firstDay; i++) {
      calHtml += `<div class="cal-cell empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const onLeave = leaveMap[dateStr] || [];
      calHtml += `
        <div class="cal-cell">
          <div class="cal-date">${d}</div>
          ${onLeave.map(l => `<div class="cal-tag ${l.status}">${l.name}</div>`).join('')}
        </div>
      `;
    }
    calHtml += `</div>`;
    const calElem = document.getElementById('leave-calendar');
    if (calElem) calElem.innerHTML = calHtml;

    // 4. Build availability table with REAL faculty
    const tableElem = document.getElementById('availability-table');
    if (tableElem) {
      if (faculty.length === 0) {
        tableElem.innerHTML = `<tr><td colspan="3" style="text-align:center;padding:12px;color:#888;">No faculty found.</td></tr>`;
      } else {
        const header = `<tr><th>Faculty</th><th>Hours</th><th>Status</th></tr>`;
        const rows = faculty.map(f => {
          const used = Number(f.used) || 0;
          const total = Number(f.total) || 20;
          const cls = loadClass(used, total);
          return `
            <tr>
              <td><b>${f.name}</b> <span style="font-size:12px;color:var(--ink-soft);">(${f.designation || 'Faculty'})</span></td>
              <td class="mono">${used}h / ${total}h</td>
              <td><span class="status-badge ${cls}">${statusLabel(cls)}</span></td>
            </tr>
          `;
        }).join('');
        tableElem.innerHTML = header + rows;
      }
    }

  } catch (err) {
    console.error('Error loading leave/availability:', err);
  }
}

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

loadLeaveAndAvailability();

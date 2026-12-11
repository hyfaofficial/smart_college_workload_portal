/* ================================================================
   faculty/availability.js — Availability & Leave Management
   Runs only on: faculty/availability.html
   Connects weekly hours, live workload blocks, and leave requests
   directly to the SQLite database.
================================================================ */

const currentUser = getCurrentUser();

async function initAvailability() {
  if (!currentUser) return;
  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    // 1. Fetch current faculty data & active load
    const res = await fetch(`${API_BASE_URL}/api/faculty/dashboard/${lookupId}`);
    const data = await res.json();

    if (data.success && data.faculty) {
      const hours = data.faculty.weekly_available_hours || 20;
      const hoursInput = document.getElementById('weekly-hours');
      if (hoursInput) hoursInput.value = hours;

      const used = data.stats.assigned_hours || 0;
      const loadNum = document.getElementById('load-num');
      if (loadNum) loadNum.textContent = `${used}h / ${hours}h`;

      // Draw blocks
      let blocks = '';
      const shown = Math.min(used, hours);
      for (let i = 0; i < hours; i++) {
        blocks += `<div class="blk ${i < shown ? 'filled-ok' : ''}"></div>`;
      }
      if (used > hours) {
        for (let i = 0; i < (used - hours); i++) {
          blocks += `<div class="blk filled-over"></div>`;
        }
      }
      const myLoad = document.getElementById('my-load');
      if (myLoad) myLoad.innerHTML = blocks;
    }

    // 2. Fetch leave history
    loadLeaveHistory(lookupId);

  } catch (err) {
    console.error('Error initializing availability:', err);
  }
}

// ── Save Availability ─────────────────────────────────────────────
async function saveAvailability() {
  if (!currentUser) return;
  const hours = document.getElementById('weekly-hours').value;

  if (hours === '' || Number(hours) < 1 || Number(hours) > 168) {
    alert('Please enter weekly available hours between 1 and 168.');
    return;
  }

  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/${lookupId}/availability`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weekly_available_hours: Number(hours) })
    });
    const result = await res.json();

    if (result.success) {
      alert(result.message || 'Availability saved successfully!');
      initAvailability();
    } else {
      alert(result.message || 'Could not save availability.');
    }
  } catch (err) {
    console.error('Save availability error:', err);
    alert('Network error saving availability.');
  }
}

// ── Submit Leave Request ──────────────────────────────────────────
async function submitLeave() {
  if (!currentUser) return;
  const from = document.getElementById('leave-from').value;
  const to = document.getElementById('leave-to').value;
  const type = document.getElementById('leave-type').value;
  const reason = document.getElementById('leave-reason').value.trim();
  const msgBox = document.getElementById('leave-msg');
  const submitBtn = document.getElementById('submit-leave-btn');

  if (!from || !to) {
    alert('Please select both From and To dates.');
    return;
  }
  if (to < from) {
    alert('The To date cannot be before the From date.');
    return;
  }
  if (!reason) {
    alert('Please enter a reason for the leave.');
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
  }

  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/leaves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        faculty_id: lookupId,
        start_date: from,
        end_date: to,
        leave_type: type,
        reason: reason
      })
    });
    const result = await res.json();

    if (result.success) {
      alert('Leave request submitted to HOD successfully!');
      document.getElementById('leave-from').value = '';
      document.getElementById('leave-to').value = '';
      document.getElementById('leave-reason').value = '';
      if (msgBox) {
        msgBox.style.color = 'green';
        msgBox.textContent = 'Leave submitted and sent to HOD!';
        setTimeout(() => { msgBox.textContent = ''; }, 4000);
      }
      loadLeaveHistory(lookupId);
    } else {
      alert(result.message || 'Could not submit leave.');
    }
  } catch (err) {
    console.error('Submit leave error:', err);
    alert('Network error submitting leave request.');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit leave request';
    }
  }
}

// ── Load Leave History Table ──────────────────────────────────────
async function loadLeaveHistory(facultyId) {
  const tbody = document.getElementById('leave-history-body');
  if (!tbody) return;

  try {
    const res = await fetch(`${API_BASE_URL}/api/leaves/faculty/${facultyId}`);
    const data = await res.json();

    if (!data.success || !data.leaves || data.leaves.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;padding:12px;color:#888;">No leave requests submitted yet.</td></tr>';
      return;
    }

    tbody.innerHTML = data.leaves.map(l => {
      const statusClass = l.status === 'Approved' ? 'done' : l.status === 'Rejected' ? 'over' : 'pending';
      return `
        <tr>
          <td class="mono">${l.start_date} – ${l.end_date}</td>
          <td>${l.reason || 'Leave'}</td>
          <td><span class="pill ${statusClass}">${l.status || 'Pending'}</span></td>
        </tr>
      `;
    }).join('');

  } catch (err) {
    console.error('Error loading leaves:', err);
    tbody.innerHTML = '<tr><td colspan="3" style="color:red;text-align:center;">Failed to load leave history.</td></tr>';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAvailability);
} else {
  initAvailability();
}

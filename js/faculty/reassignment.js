/* ================================================================
   faculty/reassignment.js — Request Reassignment
   Runs only on: faculty/reassignment.html
   Populates real tasks assigned to this faculty and submits
   reassignment requests directly to SQLite, notifying the HOD.
================================================================ */

const currentUser = getCurrentUser();
const taskSelect = document.getElementById('reassign-task');
const msgBox = document.getElementById('reassign-msg');
const btn = document.getElementById('reassign-btn');

async function loadFacultyTasksForReassignment() {
  if (!taskSelect || !currentUser) return;
  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  taskSelect.innerHTML = '<option value="">Loading your tasks…</option>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/tasks/${lookupId}`);
    const data = await res.json();

    if (!data.success || !data.tasks || data.tasks.length === 0) {
      taskSelect.innerHTML = '<option value="">No active tasks assigned to you</option>';
      if (btn) btn.disabled = true;
      return;
    }

    if (btn) btn.disabled = false;
    taskSelect.innerHTML = data.tasks.map(t =>
      `<option value="${t.id}">${t.title} — ${t.workload_hours}h</option>`
    ).join('');

  } catch (err) {
    console.error('Error loading tasks for reassignment:', err);
    taskSelect.innerHTML = '<option value="">Failed to load tasks</option>';
  }
}

// ── Submit Reassignment Request ───────────────────────────────────
async function submitReassignment() {
  if (!currentUser) return;
  const taskId = taskSelect.value;
  const reason = document.getElementById('reassign-reason').value.trim();

  if (!taskId) {
    alert('You have no active task selected for reassignment.');
    return;
  }
  if (!reason || reason.length < 5) {
    alert('Please enter a clear reason for the reassignment request (at least 5 characters).');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Submitting…';
  }

  const lookupId = currentUser.user_id || currentUser.id || currentUser.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/reassignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        task_id: parseInt(taskId, 10),
        faculty_id: lookupId,
        reason: reason
      })
    });
    const result = await res.json();

    if (result.success) {
      alert('Reassignment request sent to HOD successfully!');
      document.getElementById('reassign-reason').value = '';
      if (msgBox) {
        msgBox.style.color = 'green';
        msgBox.textContent = 'Request sent to HOD! Task remains yours until HOD approves.';
        setTimeout(() => { msgBox.textContent = ''; }, 4000);
      }
    } else {
      alert(result.message || 'Could not submit reassignment request.');
    }
  } catch (err) {
    console.error('Reassignment error:', err);
    alert('Network error submitting reassignment request.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Submit request';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadFacultyTasksForReassignment);
} else {
  loadFacultyTasksForReassignment();
}

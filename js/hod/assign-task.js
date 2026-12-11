/* ================================================================
   hod/assign-task.js — Assign Task
   Runs only on: hod/assign-task.html
   Ranks real faculty from SQLite database by lowest current load,
   and assigns tasks directly via the POST /api/tasks API.
================================================================ */

const suggestBtn = document.getElementById('get-suggested-btn');
const suggestOut = document.getElementById('suggest-out');
const itemsContainer = document.getElementById('suggest-items-container');
const msgBox = document.getElementById('assign-msg');

let fetchedFaculty = [];

async function fetchAndRenderSuggestions() {
  const title = document.getElementById('task-title').value.trim();
  const hours = document.getElementById('task-hours').value;

  if (!title) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Please enter a task title first.';
    return;
  }

  if (!hours || Number(hours) <= 0) {
    msgBox.style.color = 'red';
    msgBox.textContent = 'Please enter valid estimated hours (at least 1 hour).';
    return;
  }

  msgBox.textContent = '';
  suggestBtn.disabled = true;
  suggestBtn.textContent = 'Analyzing faculty workloads…';
  suggestOut.style.display = 'block';
  itemsContainer.innerHTML = '<div style="padding:14px;color:#666;text-align:center;">Calculating lowest workload...</div>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty`);
    const data = await res.json();

    if (!data.success || !data.faculty || data.faculty.length === 0) {
      itemsContainer.innerHTML = '<div class="empty-note">No faculty found in the department to assign this task to.</div>';
      return;
    }

    // Sort by lowest workload ratio (used / total)
    fetchedFaculty = [...data.faculty].sort((a, b) => {
      const ratioA = (Number(a.used) || 0) / (Number(a.total) || 20);
      const ratioB = (Number(b.used) || 0) / (Number(b.total) || 20);
      return ratioA - ratioB;
    });

    renderFacultyList();

  } catch (err) {
    console.error('Error fetching suggestions:', err);
    itemsContainer.innerHTML = '<div style="color:red;padding:12px;">Failed to load faculty suggestions. Check server.</div>';
  } finally {
    suggestBtn.disabled = false;
    suggestBtn.textContent = 'Get suggested faculty';
  }
}

function renderFacultyList() {
  if (!fetchedFaculty || fetchedFaculty.length === 0) return;

  itemsContainer.innerHTML = fetchedFaculty.map((f, index) => {
    const used = Number(f.used) || 0;
    const total = Number(f.total) || 20;
    const isFirst = index === 0;

    return `
      <div class="suggest-item" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line);">
        <div>
          <span class="rank" style="font-weight:700;margin-right:8px;color:${isFirst ? 'var(--teal)' : 'var(--ink-soft)'};">#${index + 1}</span>
          <b>${f.name}</b>
          <span class="mono" style="color:var(--ink-soft);font-size:12px;margin-left:6px;">— ${used}h / ${total}h assigned (${f.designation || 'Faculty'})</span>
        </div>
        <button class="${isFirst ? 'btn-primary' : 'btn-ghost'}"
                style="padding:6px 16px;font-size:12.5px;cursor:pointer;"
                onclick="assignTaskToFaculty(${f.id}, '${f.name.replace(/'/g, "\\'")}')">
          Assign
        </button>
      </div>
    `;
  }).join('');
}

async function assignTaskToFaculty(facultyId, facultyName) {
  const title = document.getElementById('task-title').value.trim();
  const hours = document.getElementById('task-hours').value;
  const deadline = document.getElementById('task-deadline').value;
  const description = document.getElementById('task-desc').value.trim();

  if (!title || !hours || Number(hours) <= 0) {
    alert('Please enter a task title and valid hours.');
    return;
  }

  if (!confirm(`Assign "${title}" (${hours} hours) to ${facultyName}?`)) return;

  msgBox.style.color = '#333';
  msgBox.textContent = `Assigning task to ${facultyName}…`;

  try {
    const res = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        workload_hours: Number(hours),
        deadline: deadline || null,
        description: description || null,
        faculty_id: facultyId
      })
    });

    const result = await res.json();

    if (result.success) {
      alert(`Success! Task "${title}" assigned to ${facultyName}.`);
      msgBox.style.color = 'green';
      msgBox.textContent = `Task assigned to ${facultyName} successfully!`;

      // Clear inputs
      document.getElementById('task-title').value = '';
      document.getElementById('task-hours').value = '';
      document.getElementById('task-deadline').value = '';
      document.getElementById('task-desc').value = '';

      // Re-fetch faculty workloads so updated hours reflect immediately
      const fRes = await fetch(`${API_BASE_URL}/api/faculty`);
      const fData = await fRes.json();
      if (fData.success) {
        fetchedFaculty = [...fData.faculty].sort((a, b) => {
          const ratioA = (Number(a.used) || 0) / (Number(a.total) || 20);
          const ratioB = (Number(b.used) || 0) / (Number(b.total) || 20);
          return ratioA - ratioB;
        });
        renderFacultyList();
      }
    } else {
      msgBox.style.color = 'red';
      msgBox.textContent = result.message || 'Could not assign task.';
    }
  } catch (err) {
    console.error('Assign error:', err);
    msgBox.style.color = 'red';
    msgBox.textContent = 'Network error assigning task.';
  }
}

suggestBtn.addEventListener('click', (e) => {
  e.preventDefault();
  fetchAndRenderSuggestions();
});

// Clear notification badge
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) notifyBadge.textContent = '';

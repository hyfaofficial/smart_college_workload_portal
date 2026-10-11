/* ================================================================
   hod/dashboard.js — HOD Overview
   Runs only on: hod/dashboard.html
================================================================ */
// Shared faculty records. In the real backend this comes from an
// API call instead of a hardcoded array.
const faculty = [
  {name:'Dr. Ananya Rao',   email:'ananya.rao@college.edu',  dept:'MCA', designation:'Assistant Professor', used:16, total:20},
  {name:'Prof. Vikram Iyer',email:'vikram.iyer@college.edu', dept:'MCA', designation:'Associate Professor', used:22, total:20},
  {name:'Dr. Meera Nair',   email:'meera.nair@college.edu',  dept:'MCA', designation:'Assistant Professor', used:10, total:20},
  {name:'Prof. Arjun Desai',email:'arjun.desai@college.edu', dept:'MCA', designation:'Assistant Professor', used:18, total:20},
  {name:'Dr. Kavya Menon',  email:'kavya.menon@college.edu', dept:'MCA', designation:'Professor',           used:20, total:20},
];

function loadClass(used,total){
  const ratio = used/total;
  if(used>total) return 'over';
  if(ratio>=0.85) return 'warn';
  return 'ok';
}
function statusLabel(cls){ return cls==='over'?'Overloaded':cls==='warn'?'Near capacity':'Available'; }

// Capacity alerts card — only shows faculty who are NOT "ok"
const alerts = faculty.filter(f => loadClass(f.used, f.total) !== 'ok');
document.getElementById('overview-alerts').innerHTML = alerts.length
  ? alerts.map(f => {
      const cls = loadClass(f.used, f.total);
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);">
        <div><b>${f.name}</b> <span class="mono" style="color:var(--ink-soft);font-size:12px;">— ${f.used}h / ${f.total}h</span></div>
        <span class="status-badge ${cls}">${statusLabel(cls)}</span>
      </div>`;
    }).join('')
  : `<div class="empty-note">No capacity issues right now — everyone's within their weekly hours.</div>`;

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


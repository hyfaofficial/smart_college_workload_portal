/* ================================================================
   hod/workload.js — Workload Monitor
   Runs only on: hod/workload.html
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

function renderLoadRow(f){
  const cls = loadClass(f.used, f.total);
  const blockClass = cls==='over' ? 'filled-over' : cls==='warn' ? 'filled-warn' : 'filled-ok';
  const shown = Math.min(f.used, f.total);
  let blocks = '';
  for(let i=0;i<f.total;i++){ blocks += `<div class="blk ${i<shown?blockClass:''}"></div>`; }
  if(f.used>f.total){ for(let i=0;i<(f.used-f.total);i++){ blocks += `<div class="blk filled-over"></div>`; } }
  return `<div class="load-row">
    <div class="load-who"><div class="name">${f.name}</div><div class="dept">${f.dept}</div></div>
    <div class="load-blocks">${blocks}</div>
    <div class="load-num">${f.used}h / ${f.total}h</div>
    <span class="status-badge ${cls}">${statusLabel(cls)}</span>
  </div>`;
}

document.getElementById('full-load').innerHTML = faculty.map(renderLoadRow).join('');

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


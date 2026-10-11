/* ================================================================
   hod/leave-availability.js — Leave & Availability
   Runs only on: hod/leave-availability.html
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

// -------- Leave calendar: builds a real September 2026 month grid --------
const year = 2026, month = 8; // month is 0-indexed, so 8 = September
const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const firstDay = new Date(year, month, 1).getDay();
const daysInMonth = new Date(year, month + 1, 0).getDate();

const leaveMap = {
  '2026-09-02': [{name:'Ananya Rao', status:'pending'}],
  '2026-09-05': [{name:'Arjun Desai', status:'approved'}],
  '2026-09-15': [{name:'Kavya Menon', status:'approved'}],
  '2026-09-16': [{name:'Kavya Menon', status:'approved'}],
};

let calHtml = `<h3 style="margin-bottom:14px;">${monthNames[month]} ${year}</h3>`;
calHtml += `<div class="cal-grid cal-dow">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div>${d}</div>`).join('')}</div>`;
calHtml += `<div class="cal-grid">`;
for(let i=0;i<firstDay;i++){ calHtml += `<div class="cal-cell empty"></div>`; }
for(let d=1; d<=daysInMonth; d++){
  const dateStr = `2026-09-${String(d).padStart(2,'0')}`;
  const onLeave = leaveMap[dateStr] || [];
  calHtml += `<div class="cal-cell"><div class="cal-date">${d}</div>${onLeave.map(l=>`<div class="cal-tag ${l.status}">${l.name}</div>`).join('')}</div>`;
}
calHtml += `</div>`;
document.getElementById('leave-calendar').innerHTML = calHtml;

// -------- Faculty availability table below the calendar --------
const availRows = faculty.map(f => `
  <tr><td>${f.name}</td><td class="mono">${f.used}h / ${f.total}h</td><td><span class="status-badge ${loadClass(f.used,f.total)}">${statusLabel(loadClass(f.used,f.total))}</span></td></tr>`).join('');
document.getElementById('availability-table').innerHTML =
  `<tr><th>Faculty</th><th>Hours</th><th>Status</th></tr>${availRows}`;

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


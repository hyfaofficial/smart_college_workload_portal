/* ================================================================
   hod/notifications.js — Notifications
   Runs only on: hod/notifications.html
================================================================ */

const notifications = [
  {type:'reassign', title:'Prof. Vikram Iyer requested reassignment', meta:'Task: NAAC Documentation · 2 hours ago', actionable:true},
  {type:'leave', title:'Dr. Ananya Rao applied for leave (2 Sep)', meta:'Casual leave · needs approval', actionable:true},
  {type:'alert', title:'Prof. Vikram Iyer is overloaded', meta:'22h / 20h this week', actionable:false},
  {type:'info', title:'Question Paper – DBMS is due in 2 days', meta:'Assigned to Dr. Ananya Rao', actionable:false},
];

document.getElementById('notify-list').innerHTML = notifications.map(n => `
  <div class="notif-item">
    <div class="notif-dot ${n.type}"></div>
    <div class="notif-body"><div class="title">${n.title}</div><div class="meta">${n.meta}</div></div>
    ${n.actionable ? `<div class="notif-actions"><button class="btn-primary" style="padding:6px 12px;font-size:12px;">Approve</button><button class="btn-ghost">Dismiss</button></div>` : ''}
  </div>`).join('');

// badge count computed directly from the array above, since this IS the notifications page
document.getElementById('notify-badge').textContent = notifications.filter(n => n.actionable).length;


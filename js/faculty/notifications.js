/* ================================================================
   faculty/notifications.js — Notifications
   Runs only on: faculty/notifications.html
================================================================ */

const notificationsFac = [
  {type:'info', title:'New task assigned: NAAC Documentation', meta:'6h · Due 10 Sep', unread:true},
  {type:'leave', title:'Your leave request was approved', meta:'2 Sep · Casual leave', unread:true},
  {type:'reassign', title:'Reassignment request under review', meta:'HOD is reviewing your request for NAAC Documentation', unread:false},
  {type:'alert', title:'Deadline approaching', meta:'Question Paper – DBMS due in 2 days', unread:true},
];

// draws the list (read items are faded and their button is disabled)
function renderNotifications() {
  document.getElementById('notify-list-fac').innerHTML = notificationsFac.map((n, i) => `
    <div class="notif-item" style="${n.unread ? '' : 'opacity:0.55;'}">
      <div class="notif-dot ${n.type}"></div>
      <div class="notif-body"><div class="title">${n.title}</div><div class="meta">${n.meta}</div></div>
      <div class="notif-actions">
        ${n.unread
          ? `<button class="btn-ghost" onclick="markRead(${i})">Mark read</button>`
          : `<button class="btn-ghost" disabled style="cursor:default;">Read</button>`}
      </div>
    </div>`).join('');
  updateBadge();
}

// red count in the sidebar, hidden when there is nothing unread
function updateBadge() {
  const count = notificationsFac.filter(n => n.unread).length;
  const badge = document.getElementById('notify-badge-fac');
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-block' : 'none';
}

// runs when "Mark read" is clicked
function markRead(index) {
  notificationsFac[index].unread = false;
  renderNotifications();

  if (notificationsFac.filter(n => n.unread).length === 0) {
    alert('All notifications marked as read.');
  }
}

renderNotifications();
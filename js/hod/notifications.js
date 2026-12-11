/* ================================================================
   hod/notifications.js — Notifications
   Runs only on: hod/notifications.html
   Fetches dynamic alerts, leave requests, and task activity from DB.
   Allows HOD to Approve, Reject, or Change decision at any time.
================================================================ */

const notifyList = document.getElementById('notify-list');
const notifyBadge = document.getElementById('notify-badge');

let liveNotifications = [];

async function loadNotifications() {
  if (!notifyList) return;

  notifyList.innerHTML = '<div style="padding:14px;color:#666;text-align:center;">Loading notifications...</div>';

  try {
    const res = await fetch(`${API_BASE_URL}/api/hod/notifications`);
    const data = await res.json();

    if (!data.success || !data.notifications || data.notifications.length === 0) {
      notifyList.innerHTML = '<div class="empty-note">No notifications right now. Everything is running smoothly.</div>';
      if (notifyBadge) notifyBadge.textContent = '';
      return;
    }

    liveNotifications = data.notifications;
    renderNotificationList();

  } catch (err) {
    console.error('Error loading notifications:', err);
    notifyList.innerHTML = '<div style="color:red;padding:14px;">Failed to load notifications.</div>';
  }
}

function renderNotificationList() {
  if (!liveNotifications || liveNotifications.length === 0) {
    notifyList.innerHTML = '<div class="empty-note">No notifications right now. Everything is running smoothly.</div>';
    if (notifyBadge) notifyBadge.textContent = '';
    return;
  }

  notifyList.innerHTML = liveNotifications.map((n, i) => {
    let actionAreaHtml = '';

    if (n.actionable) {
      // Pending request: show Approve and Reject buttons
      actionAreaHtml = `
        <div class="notif-actions" id="notif-actions-${i}">
          <button class="btn-primary" style="padding:5px 12px;font-size:12px;" onclick="handleNotifAction('${n.type}', ${n.id}, 'Approved', ${i})">Approve</button>
          <button class="btn-ghost" style="padding:5px 10px;font-size:12px;color:var(--coral);" onclick="handleNotifAction('${n.type}', ${n.id}, 'Rejected', ${i})">Reject</button>
        </div>
      `;
    } else if (n.statusBadge) {
      // Already decided: show current status badge with a "Change" toggle button
      const isApproved = n.statusBadge === 'Approved';
      const oppositeAction = isApproved ? 'Rejected' : 'Approved';
      const oppositeLabel = isApproved ? 'Change to Reject' : 'Change to Approve';
      const badgeStyle = isApproved
        ? 'color:var(--teal);background:var(--teal-bg);'
        : 'color:var(--coral);background:var(--coral-bg);';

      actionAreaHtml = `
        <div class="notif-actions" id="notif-actions-${i}" style="align-items:center;display:flex;gap:8px;">
          <span style="font-size:12px;font-weight:600;padding:3px 8px;border-radius:4px;${badgeStyle}">
            ${isApproved ? '✓ Approved' : '✕ Rejected'}
          </span>
          <button class="btn-ghost" style="font-size:11px;padding:3px 8px;color:var(--ink-soft);border:1px dashed var(--line);" onclick="handleNotifAction('${n.type}', ${n.id}, '${oppositeAction}', ${i})" title="Accidentally clicked? Click to change decision">
            ${oppositeLabel}
          </button>
        </div>
      `;
    }

    return `
      <div class="notif-item" id="notif-item-${i}">
        <div class="notif-dot ${n.type || 'info'}"></div>
        <div class="notif-body">
          <div class="title"><b>${n.title}</b></div>
          <div class="meta" style="color:var(--ink-soft);font-size:12px;">${n.meta || ''}</div>
        </div>
        ${actionAreaHtml}
      </div>
    `;
  }).join('');

  updateBadge();
}

function updateBadge() {
  const actionableCount = liveNotifications.filter(n => n.actionable).length;
  if (notifyBadge) {
    notifyBadge.textContent = actionableCount > 0 ? actionableCount : '';
  }
}

async function handleNotifAction(type, id, decision, index) {
  const actionsContainer = document.getElementById(`notif-actions-${index}`);

  if (actionsContainer) {
    actionsContainer.innerHTML = '<span style="font-size:12px;color:var(--ink-soft);">Updating...</span>';
  }

  const endpoint = type === 'reassign'
    ? `${API_BASE_URL}/api/reassignments/${id}/status`
    : `${API_BASE_URL}/api/leaves/${id}/status`;

  try {
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: decision })
    });
    const result = await res.json();

    if (result.success) {
      if (liveNotifications[index]) {
        liveNotifications[index].actionable = false;
        liveNotifications[index].statusBadge = decision;
      }
      renderNotificationList();
    } else {
      alert(result.message || 'Could not update request.');
      loadNotifications();
    }
  } catch (err) {
    console.error('Error updating notification action:', err);
    alert('Network error while processing request.');
    loadNotifications();
  }
}

loadNotifications();

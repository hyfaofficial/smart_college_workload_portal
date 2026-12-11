/* ================================================================
   faculty/notifications.js — Notifications
   Runs only on: faculty/notifications.html
   Fetches real task assignment alerts and messages from SQLite DB.
================================================================ */

let liveNotifications = [];

function getActiveUser() {
  try {
    const data = sessionStorage.getItem('currentUser');
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
}

async function loadNotifications() {
  const user = getActiveUser();
  const notifyListElem = document.getElementById('notify-list-fac');
  const badgeElem = document.getElementById('notify-badge-fac');

  if (!notifyListElem) return;

  if (!user) {
    notifyListElem.innerHTML = '<div style="color:red;padding:14px;text-align:center;">Please login to view notifications.</div>';
    return;
  }

  notifyListElem.innerHTML = '<div style="padding:14px;color:#666;text-align:center;">Loading notifications...</div>';

  const lookupId = user.user_id || user.id || user.faculty_id;

  try {
    const res = await fetch(`${API_BASE_URL}/api/faculty/notifications/${lookupId}`);
    const data = await res.json();

    if (!data.success || !data.notifications || data.notifications.length === 0) {
      notifyListElem.innerHTML = '<div class="empty-note">No notifications yet. New task assignments and leave updates from your HOD will appear here.</div>';
      if (badgeElem) badgeElem.style.display = 'none';
      return;
    }

    liveNotifications = data.notifications;
    renderNotificationList();

  } catch (err) {
    console.error('Error fetching notifications:', err);
    notifyListElem.innerHTML = '<div style="color:red;padding:14px;">Failed to load notifications. Please check if the server is running.</div>';
  }
}

function renderNotificationList() {
  const notifyListElem = document.getElementById('notify-list-fac');
  const badgeElem = document.getElementById('notify-badge-fac');

  if (!notifyListElem) return;

  if (!liveNotifications || liveNotifications.length === 0) {
    notifyListElem.innerHTML = '<div class="empty-note">No notifications yet.</div>';
    if (badgeElem) badgeElem.style.display = 'none';
    return;
  }

  notifyListElem.innerHTML = liveNotifications.map(n => {
    const isUnread = !n.is_read;
    const timeFormatted = n.created_at ? new Date(n.created_at).toLocaleString() : 'Recent';

    return `
      <div class="notif-item" id="notif-card-${n.id}" style="${isUnread ? '' : 'opacity:0.65;'}">
        <div class="notif-dot info"></div>
        <div class="notif-body">
          <div class="title" style="font-weight:${isUnread ? '600' : 'normal'};">${n.message}</div>
          <div class="meta" style="color:var(--ink-soft);font-size:12px;margin-top:2px;">${timeFormatted}</div>
        </div>
        <div class="notif-actions">
          ${isUnread
            ? `<button class="btn-ghost" style="padding:4px 10px;font-size:12px;" onclick="markAsRead(${n.id})">Mark read</button>`
            : `<button class="btn-ghost" disabled style="cursor:default;opacity:0.5;padding:4px 10px;font-size:12px;">Read</button>`}
        </div>
      </div>
    `;
  }).join('');

  updateNotificationBadge();
}

function updateNotificationBadge() {
  const badgeElem = document.getElementById('notify-badge-fac');
  if (!badgeElem) return;

  const unreadCount = liveNotifications.filter(n => !n.is_read).length;
  badgeElem.textContent = unreadCount > 0 ? unreadCount : '';
  badgeElem.style.display = unreadCount > 0 ? 'inline-block' : 'none';
}

async function markAsRead(notifId) {
  try {
    const res = await fetch(`${API_BASE_URL}/api/notifications/${notifId}/read`, {
      method: 'PATCH'
    });
    const result = await res.json();

    if (result.success) {
      const item = liveNotifications.find(n => n.id === notifId);
      if (item) item.is_read = 1;
      renderNotificationList();
    }
  } catch (err) {
    console.error('Mark read error:', err);
  }
}

// Immediate execution + DOMContentLoaded fallback
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadNotifications);
} else {
  loadNotifications();
}
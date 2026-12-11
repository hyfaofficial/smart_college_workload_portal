/* ================================================================
   hod/faculty-management.js — Faculty Management hub
   Runs only on: hod/faculty-management.html
   This page's content is static (no dynamic data), so there's
   nothing to render here. It only updates the sidebar badge below.
================================================================ */

// Notification count badge in the sidebar
const notifyBadge = document.getElementById('notify-badge');
if (notifyBadge) {
  fetch(`${API_BASE_URL}/api/hod/notifications`)
    .then(r => r.json())
    .then(d => {
      if (d.success && d.notifications) {
        const count = d.notifications.filter(n => n.actionable).length;
        notifyBadge.textContent = count > 0 ? count : '';
      }
    })
    .catch(() => {});
}


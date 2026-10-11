/* ================================================================
   hod/assign-task.js — Assign Task
   Runs only on: hod/assign-task.html
   This page's content is static (no dynamic data), so there's
   nothing to render here. It only updates the sidebar badge below.
================================================================ */
// Note: the "Get suggested faculty" button uses an inline onclick
// directly in assign-task.html, so no extra JS is needed here.

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


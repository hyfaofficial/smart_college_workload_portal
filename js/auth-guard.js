/* ================================================================
   auth-guard.js — Protects HOD & Faculty pages from unauthorized access
   and handles clean logout.
================================================================ */

// Global logout function available across all pages
function logoutUser() {
  if (confirm("Are you sure you want to log out?")) {
    try {
      sessionStorage.clear();
      localStorage.clear();
    } catch (e) {
      console.warn("Storage clear error:", e);
    }
    const path = window.location.pathname.toLowerCase();
    const loginPath = (path.includes('/hod/') || path.includes('/faculty/') || path.includes('/admin/'))
      ? '../login.html'
      : 'login.html';
    window.location.href = loginPath;
  }
}

// Global show/hide password toggle helper with SVG icons for cross-browser support
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const eyeOpenSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeClosedSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = eyeClosedSvg;
    btn.title = 'Hide password';
  } else {
    input.type = 'password';
    btn.innerHTML = eyeOpenSvg;
    btn.title = 'Show password';
  }
}

function getCurrentUser() {
  try {
    const data = sessionStorage.getItem('currentUser');
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
}

function checkAuth(expectedRole) {
  const user = getCurrentUser();
  const path = window.location.pathname.toLowerCase();

  // 1. If not logged in at all, kick to login page
  if (!user || !user.role) {
    const loginPath = path.includes('/hod/') || path.includes('/faculty/') || path.includes('/admin/')
      ? '../login.html'
      : 'login.html';
    window.location.replace(loginPath);
    return null;
  }

  // 2. If wrong role (e.g. Faculty trying to open HOD page), redirect to correct page
  if (expectedRole && user.role !== expectedRole) {
    if (user.role === 'hod') {
      window.location.replace('../hod/dashboard.html');
    } else if (user.role === 'faculty') {
      window.location.replace('../faculty/dashboard.html');
    } else {
      window.location.replace('../login.html');
    }
    return null;
  }

  return user;
}

// Run automatically on page load
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname.toLowerCase();
  let expectedRole = null;

  if (path.includes('/hod/')) expectedRole = 'hod';
  else if (path.includes('/faculty/')) expectedRole = 'faculty';
  else if (path.includes('/admin/')) expectedRole = 'admin';

  if (expectedRole) {
    const user = checkAuth(expectedRole);
    if (!user) return;

    // Synchronize faculty sidebar badge
    const facBadge = document.getElementById('notify-badge-fac');
    if (facBadge && user.role === 'faculty') {
      const lookupId = user.user_id || user.id || user.faculty_id;
      fetch(`${API_BASE_URL}/api/faculty/notifications/${lookupId}`)
        .then(r => r.json())
        .then(d => {
          if (d.success && d.notifications) {
            const unread = d.notifications.filter(n => !n.is_read).length;
            facBadge.textContent = unread > 0 ? unread : '';
            facBadge.style.display = unread > 0 ? 'inline-block' : 'none';
          }
        })
        .catch(() => {});
    }

    // Synchronize HOD sidebar badge
    const hodBadge = document.getElementById('notify-badge');
    if (hodBadge && user.role === 'hod') {
      fetch(`${API_BASE_URL}/api/hod/notifications`)
        .then(r => r.json())
        .then(d => {
          if (d.success && d.notifications) {
            const pending = d.notifications.filter(n => n.actionable).length;
            hodBadge.textContent = pending > 0 ? pending : '';
            hodBadge.style.display = pending > 0 ? 'inline-block' : 'none';
          }
        })
        .catch(() => {});
    }
  }

  // Handle Logout buttons ("← Switch role")
  document.querySelectorAll('.back-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      // Clear session
      sessionStorage.removeItem('currentUser');
      window.location.href = '../login.html';
    });
  });
});

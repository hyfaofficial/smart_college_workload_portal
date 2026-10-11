/* ================================================================
   hod/faculty-roles.js — Manage Role / Permission
   Runs only on: hod/faculty-roles.html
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

// builds a row per faculty member: role dropdown + permission checkboxes
const rows = faculty.map((f,i) => `
  <div class="load-row">
    <div class="load-who" style="width:180px;"><div class="name">${f.name}</div><div class="dept">${f.designation}</div></div>
    <select style="width:140px;margin:0;">
      <option>Faculty</option>
      <option>Co-HOD</option>
      <option>Admin</option>
    </select>
    <div class="checkbox-group" style="margin-left:16px;">
      <label class="checkbox-row"><input type="checkbox" checked> Assign Tasks</label>
      <label class="checkbox-row"><input type="checkbox" checked> View Reports</label>
      <label class="checkbox-row"><input type="checkbox"> Approve Leave</label>
    </div>
  </div>`).join('');
document.getElementById('roles-table').innerHTML = rows + `<button class="btn-primary" style="margin-top:16px;">Save Changes</button>`;

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


/* ================================================================
   hod/faculty-remove.js — Remove Faculty
   Runs only on: hod/faculty-remove.html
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

// builds the faculty table with a Remove button per row
const rows = faculty.map(f => `
  <tr>
    <td>${f.name}</td>
    <td>${f.dept}</td>
    <td>${f.designation}</td>
    <td><span class="pill done">Active</span></td>
    <td><button class="btn-ghost" onclick="if(confirm('Remove ' + '${f.name}' + '? This deactivates their account.')){ this.closest('tr').style.opacity=0.4; }">Remove</button></td>
  </tr>`).join('');
document.getElementById('remove-faculty-table').innerHTML =
  `<tr><th>Name</th><th>Department</th><th>Designation</th><th>Status</th><th></th></tr>${rows}`;

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


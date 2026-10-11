/* ================================================================
   hod/faculty-edit.js — Edit Faculty
   Runs only on: hod/faculty-edit.html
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

// fills the dropdown, then auto-fills the form when a name is picked
const select = document.getElementById('edit-faculty-select');
select.innerHTML = faculty.map((f,i) => `<option value="${i}">${f.name}</option>`).join('');

function fillEditForm(index){
  const f = faculty[index];
  document.getElementById('edit-name').value = f.name;
  document.getElementById('edit-email').value = f.email;
  document.getElementById('edit-dept').value = f.dept;
  document.getElementById('edit-designation').value = f.designation;
  document.getElementById('edit-hours').value = f.total;
}
select.addEventListener('change', function(){ fillEditForm(this.value); });
fillEditForm(0); // pre-fill with the first faculty member on page load

// Notification count badge in the sidebar — this element is present
// on every HOD page's sidebar, kept in sync with hod/notifications.js
document.getElementById('notify-badge').textContent = '2';


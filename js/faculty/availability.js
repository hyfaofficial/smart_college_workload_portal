/* ================================================================
   faculty/availability.js — Availability
   Runs only on: faculty/availability.html
================================================================ */

// shows the signed-in faculty member's own load (16 of 20 hours used)
let myBlocks=''; for(let i=0;i<20;i++){ myBlocks += `<div class="blk ${i<16?'filled-ok':''}"></div>`; }
document.getElementById('my-load').innerHTML = myBlocks;

// Notification count badge in the sidebar — this element is present
// on every Faculty page's sidebar, kept in sync with faculty/notifications.js
document.getElementById('notify-badge-fac').textContent = '3';


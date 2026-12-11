// Automatically uses 127.0.0.1:3000 or localhost:3000 to match your browser
const API_BASE_URL = (window.location.protocol === 'file:' || (window.location.port && window.location.port !== "3000"))
  ? `http://${window.location.hostname || 'localhost'}:3000` 
  : "";
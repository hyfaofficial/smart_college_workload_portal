const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./database.db", (err) => {
    if (err) {
        console.error("Database connection failed:", err.message);
    } else {
        console.log("Database connected successfully!");
    }
});

// Enable foreign key support
db.run("PRAGMA foreign_keys = ON");

// 1. USERS TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        plain_password TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Ensure plain_password column exists if table was already created
db.all("PRAGMA table_info(users)", (err, cols) => {
    if (!err && cols && !cols.some(c => c.name === "plain_password")) {
        db.run("ALTER TABLE users ADD COLUMN plain_password TEXT");
    }
});

// HODS TABLE (Links an HOD user to their department)
db.run(`
    CREATE TABLE IF NOT EXISTS hods (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        phone TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
`);

// 2. FACULTY TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS faculty (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        designation TEXT,
        phone TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
`);

// 3. TASKS TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        faculty_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        task_type TEXT NOT NULL,
        workload_hours REAL DEFAULT 0,
        status TEXT DEFAULT 'Assigned',
        assigned_date DATE DEFAULT CURRENT_DATE,
        FOREIGN KEY (faculty_id) REFERENCES faculty(id)
    )
`);

// 4. AVAILABILITY TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS availability (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        faculty_id INTEGER NOT NULL,
        date DATE NOT NULL,
        status TEXT NOT NULL,
        reason TEXT,
        FOREIGN KEY (faculty_id) REFERENCES faculty(id)
    )
`);

// 5. LEAVE REQUESTS TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS leave_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        faculty_id INTEGER NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (faculty_id) REFERENCES faculty(id)
    )
`);

// 6. REASSIGNMENT REQUESTS TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS reassignment_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        faculty_id INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id),
        FOREIGN KEY (faculty_id) REFERENCES faculty(id)
    )
`);

// 7. NOTIFICATIONS TABLE
db.run(`
    CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
`);

console.log("Database tables checked/created successfully!");

module.exports = db;

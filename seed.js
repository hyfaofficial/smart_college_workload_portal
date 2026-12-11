const bcrypt = require("bcryptjs");
const db = require("./database");

console.log("Connected to database. Resetting seed data...\n");

async function seed() {
    const adminPw = await bcrypt.hash("Admin@123", 10);
    const hodPw = await bcrypt.hash("Hod@1234", 10);
    const facultyPw = await bcrypt.hash("Faculty@123", 10);

    db.serialize(() => {
        // 1. Ensure hods table exists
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

        // 2. Ensure faculty table has status column
        db.all("PRAGMA table_info(faculty)", (err, cols) => {
            if (!err && cols && !cols.some(c => c.name === "status")) {
                db.run("ALTER TABLE faculty ADD COLUMN status TEXT DEFAULT 'Active'");
            }
        });

        // 3. Ensure tasks table has deadline column
        db.all("PRAGMA table_info(tasks)", (err, cols) => {
            if (!err && cols && !cols.some(c => c.name === "deadline")) {
                db.run("ALTER TABLE tasks ADD COLUMN deadline DATE");
            }
        });

        // 4. Clear old data
        db.run("DELETE FROM hods");
        db.run("DELETE FROM faculty");
        db.run("DELETE FROM users");

        // 5. Insert Admin
        db.run(
            "INSERT INTO users (id, email, password, role, plain_password) VALUES (1, 'admin@college.com', ?, 'admin', 'Admin@123')",
            [adminPw]
        );

        // 6. Insert HOD (User & Profile)
        db.run(
            "INSERT INTO users (id, email, password, role, plain_password) VALUES (2, 'hod@college.com', ?, 'hod', 'Hod@1234')",
            [hodPw],
            function (err) {
                if (err) return console.error("Error creating HOD user:", err.message);
                db.run(
                    "INSERT INTO hods (user_id, name, department, phone) VALUES (2, 'Dr. K. Ramanathan', 'MCA', '+91 98765 11111')"
                );
            }
        );

        // 7. Insert Faculty (User & Profile)
        db.run(
            "INSERT INTO users (id, email, password, role, plain_password) VALUES (3, 'faculty@college.com', ?, 'faculty', 'Faculty@123')",
            [facultyPw],
            function (err) {
                if (err) return console.error("Error creating faculty user:", err.message);

                db.run(
                    `INSERT INTO faculty (user_id, name, department, designation, phone, weekly_available_hours)
                     VALUES (3, 'Dr. Ananya Rao', 'MCA', 'Assistant Professor', '+91 98765 43210', 20)`,
                    (fErr) => {
                        if (fErr) console.error("Error creating faculty profile:", fErr.message);

                        console.log("====================================================");
                        console.log("  DATABASE SEEDED! USE THESE LOGIN CREDENTIALS:     ");
                        console.log("====================================================");
                        console.log("  Role     | Email                 | Password       ");
                        console.log("  ---------|-----------------------|----------------");
                        console.log("  Admin    | admin@college.com     | Admin@123      ");
                        console.log("  HOD      | hod@college.com       | Hod@1234       ");
                        console.log("  Faculty  | faculty@college.com   | Faculty@123    ");
                        console.log("====================================================\n");

                        db.close();
                    }
                );
            }
        );
    });
}

seed();

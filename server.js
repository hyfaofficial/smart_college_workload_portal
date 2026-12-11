
const express = require("express");
const cors = require("cors");          
const bcrypt = require("bcryptjs");
const db = require("./database");

const app = express();
const PORT = 3000;

app.use(cors());                     
app.use(express.json());
app.use(express.static(__dirname));

// Add missing columns to an existing faculty table.
function updateFacultyTable(callback) {
    db.all("PRAGMA table_info(faculty)", (err, columns) => {
        if (err) return callback(err);

        const names = columns.map(column => column.name);
        const changes = [];

        if (!names.includes("weekly_available_hours")) {
            changes.push(
                "ALTER TABLE faculty ADD COLUMN weekly_available_hours REAL DEFAULT 20"
            );
        }

        if (!names.includes("joining_date")) {
            changes.push(
                "ALTER TABLE faculty ADD COLUMN joining_date DATE"
            );
        }

        function next(index) {
            if (index >= changes.length) return callback(null);

            db.run(changes[index], error => {
                if (error) return callback(error);
                next(index + 1);
            });
        }

        next(0);
    });
}


/* LOGIN API — supports both old plain-text accounts
   and new accounts with bcrypt-hashed passwords. */
app.post("/api/login", async (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: "Please enter email, password and role."
        });
    }

    try {
        db.get(
            "SELECT id, email, password, role FROM users WHERE email = ? AND role = ?",
            [email.trim(), role],
            async (err, user) => {
                if (err) {
                    console.error("Login database error:", err.message);
                    return res.status(500).json({
                        success: false,
                        message: "Database error."
                    });
                }

                if (!user) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email, password or role."
                    });
                }

                let passwordMatches = false;

                if (
                    user.password.startsWith("$2a$") ||
                    user.password.startsWith("$2b$") ||
                    user.password.startsWith("$2y$")
                ) {
                    passwordMatches = await bcrypt.compare(
                        password,
                        user.password
                    );
                } else {
                    // Compatibility for existing plain-text test accounts.
                    passwordMatches = password === user.password;
                }

                if (!passwordMatches) {
                    return res.status(401).json({
                        success: false,
                        message: "Invalid email, password or role."
                    });
                }

                // If faculty, attach faculty profile details
                if (user.role === 'faculty') {
                    db.get(
                        "SELECT id, name, department, designation, phone, weekly_available_hours FROM faculty WHERE user_id = ?",
                        [user.id],
                        (fErr, fac) => {
                            return res.json({
                                success: true,
                                message: "Login successful!",
                                user: {
                                    id: user.id,
                                    email: user.email,
                                    role: user.role,
                                    faculty_id: fac ? fac.id : null,
                                    name: fac ? fac.name : user.email,
                                    department: fac ? fac.department : 'MCA',
                                    designation: fac ? fac.designation : 'Faculty',
                                    phone: fac ? fac.phone : '',
                                    weekly_available_hours: fac ? fac.weekly_available_hours : 20
                                }
                            });
                        }
                    );
                } else if (user.role === 'hod') {
                    db.get(
                        "SELECT id, name, department, phone FROM hods WHERE user_id = ?",
                        [user.id],
                        (hErr, hod) => {
                            return res.json({
                                success: true,
                                message: "Login successful!",
                                user: {
                                    id: user.id,
                                    email: user.email,
                                    role: user.role,
                                    hod_id: hod ? hod.id : null,
                                    name: hod ? hod.name : 'Head of Department',
                                    department: hod ? hod.department : 'MCA'
                                }
                            });
                        }
                    );
                } else {
                    return res.json({
                        success: true,
                        message: "Login successful!",
                        user: {
                            id: user.id,
                            email: user.email,
                            role: user.role,
                            name: 'Administrator'
                        }
                    });
                }
            }
        );
    } catch (error) {
        console.error("Login error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Could not process login."
        });
    }
});

// FORGOT PASSWORD / RESET PASSWORD API
app.post("/api/auth/reset-password", async (req, res) => {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
        return res.status(400).json({
            success: false,
            message: "Email and new password are required."
        });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters."
        });
    }

    try {
        db.get("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [email.trim()], async (err, user) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            if (!user) return res.status(404).json({ success: false, message: "No account found with this email." });

            const hash = await bcrypt.hash(newPassword, 10);
            db.run(
                "UPDATE users SET password = ?, plain_password = ? WHERE id = ?",
                [hash, newPassword, user.id],
                (updateErr) => {
                    if (updateErr) return res.status(500).json({ success: false, message: "Could not update password in database." });
                    res.json({ success: true, message: "Password updated successfully in database!" });
                }
            );
        });
    } catch (e) {
        res.status(500).json({ success: false, message: "Server error resetting password." });
    }
});

// ==========================================
// ADMIN APIS: CREATE & VIEW HODS
// ==========================================

// 1. Create a new HOD
app.post("/api/admin/hod", async (req, res) => {
    const { name, email, password, department, phone } = req.body;

    if (!name || !email || !password || !department) {
        return res.status(400).json({ success: false, message: "Please fill in all required fields." });
    }
    if (password.length < 8) {
        return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }

    try {
        const hash = await bcrypt.hash(password, 10);
        db.run(
            "INSERT INTO users (email, password, role, plain_password) VALUES (?, ?, 'hod', ?)",
            [email.trim().toLowerCase(), hash, password],
            function (err) {
                if (err) {
                    const isDuplicate = err.message.includes("UNIQUE");
                    return res.status(400).json({
                        success: false,
                        message: isDuplicate ? "An account with this email already exists." : "Could not create user."
                    });
                }

                const userId = this.lastID;
                db.run(
                    "INSERT INTO hods (user_id, name, department, phone) VALUES (?, ?, ?, ?)",
                    [userId, name.trim(), department.trim(), phone || null],
                    (hErr) => {
                        if (hErr) return res.status(500).json({ success: false, message: "Could not save HOD profile." });
                        res.json({ success: true, message: `HOD account for ${name} created successfully!` });
                    }
                );
            }
        );
    } catch (e) {
        res.status(500).json({ success: false, message: "Server error creating HOD." });
    }
});

// 2. Get list of all HODs
app.get("/api/admin/hods", (req, res) => {
    db.all(
        `SELECT h.id, h.user_id, h.name, u.email, h.department, h.phone, u.plain_password
         FROM hods h
         JOIN users u ON u.id = h.user_id
         ORDER BY h.id DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Could not load HODs." });
            res.json({ success: true, hods: rows });
        }
    );
});

// 3. Delete an HOD
app.delete("/api/admin/hod/:id", (req, res) => {
    const hodId = req.params.id;
    db.get("SELECT user_id FROM hods WHERE id = ?", [hodId], (err, row) => {
        if (err || !row) {
            return res.status(404).json({ success: false, message: "HOD not found." });
        }

        db.run("DELETE FROM hods WHERE id = ?", [hodId], (hErr) => {
            if (hErr) return res.status(500).json({ success: false, message: "Could not remove HOD profile." });

            db.run("DELETE FROM users WHERE id = ?", [row.user_id], (uErr) => {
                res.json({ success: true, message: "HOD removed successfully!" });
            });
        });
    });
});
// 4. Edit / Update an HOD
app.put("/api/admin/hod/:id", async (req, res) => {
    const hodId = req.params.id;
    const { name, department, phone, password } = req.body;

    if (!name || !name.trim() || !department || !department.trim()) {
        return res.status(400).json({ success: false, message: "Name and department are required." });
    }

    // Find the user_id linked to this HOD
    db.get("SELECT user_id FROM hods WHERE id = ?", [hodId], async (err, row) => {
        if (err || !row) {
            return res.status(404).json({ success: false, message: "HOD not found." });
        }

        // 1. Update the hods profile table
        db.run(
            "UPDATE hods SET name = ?, department = ?, phone = ? WHERE id = ?",
            [name.trim(), department.trim(), phone ? phone.trim() : null, hodId],
            async function (hErr) {
                if (hErr) {
                    return res.status(500).json({ success: false, message: "Could not update HOD profile." });
                }

                // 2. If admin entered a new password (min 8 chars), update the users table too
                if (password && password.trim().length > 0) {
                    if (password.trim().length < 8) {
                        return res.status(400).json({ success: false, message: "New password must be at least 8 characters." });
                    }

                    try {
                        const hash = await bcrypt.hash(password.trim(), 10);
                        db.run(
                            "UPDATE users SET password = ?, plain_password = ? WHERE id = ?",
                            [hash, password.trim(), row.user_id],
                            (uErr) => {
                                if (uErr) {
                                    return res.status(500).json({ success: false, message: "Profile updated, but password update failed." });
                                }
                                return res.json({ success: true, message: "HOD details and password updated successfully!" });
                            }
                        );
                    } catch (pwErr) {
                        return res.status(500).json({ success: false, message: "Server error hashing password." });
                    }
                } else {
                    // Password was left blank, so keep current password and finish
                    return res.json({ success: true, message: "HOD details updated successfully!" });
                }
            }
        );
    });
});
// ADD FACULTY API
app.post("/api/faculty", async (req, res) => {
    const {
        name, email, password, department,
        designation, weekly_available_hours, joining_date
    } = req.body;

    const hours = Number(weekly_available_hours);

    if (
        typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || password.length < 8 ||
        typeof department !== "string" || !department.trim() ||
        typeof designation !== "string" || !designation.trim() ||
        weekly_available_hours === "" ||
        !Number.isFinite(hours) || hours < 0 || hours > 168
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter valid details. Password must have at least 8 characters and weekly hours must be between 0 and 168."
        });
    }

    try {
        const hash = await bcrypt.hash(password, 10);
        db.serialize(() => {
            db.run("BEGIN IMMEDIATE TRANSACTION", beginError => {
                if (beginError) {
                    return res.status(500).json({
                        success: false,
                        message: "Could not start database transaction."
                    });
                }

                db.run(
                    "INSERT INTO users (email, password, role, plain_password) VALUES (?, ?, 'faculty', ?)",
                    [email.trim().toLowerCase(), hash, password],
                    function (userError) {
                        if (userError) {
                            return db.run("ROLLBACK", () => {
                                const duplicate =
                                    userError.message.includes("UNIQUE");

                                res.status(duplicate ? 409 : 500).json({
                                    success: false,
                                    message: duplicate
                                        ? "This email already has an account."
                                        : "Could not create faculty login."
                                });
                            });
                        }

                        const userId = this.lastID;

                        db.run(
                            `INSERT INTO faculty
                            (user_id, name, department, designation,
                             weekly_available_hours, joining_date)
                             VALUES (?, ?, ?, ?, ?, ?)`,
                            [
                                userId,
                                name.trim(),
                                department.trim(),
                                designation.trim(),
                                hours,
                                joining_date || null
                            ],
                            function (facultyError) {
                                if (facultyError) {
                                    return db.run("ROLLBACK", () => {
                                        console.error(facultyError.message);
                                        res.status(500).json({
                                            success: false,
                                            message: "Could not save faculty profile."
                                        });
                                    });
                                }

                                const facultyId = this.lastID;

                                db.run("COMMIT", commitError => {
                                    if (commitError) {
                                        return db.run("ROLLBACK", () => {
                                            res.status(500).json({
                                                success: false,
                                                message: "Could not finish saving faculty."
                                            });
                                        });
                                    }

                                    res.status(201).json({
                                        success: true,
                                        message: "Faculty added successfully!",
                                        faculty: {
                                            id: facultyId,
                                            user_id: userId,
                                            name: name.trim(),
                                            email: email.trim(),
                                            department: department.trim(),
                                            designation: designation.trim(),
                                            weekly_available_hours: hours,
                                            joining_date: joining_date || null
                                        }
                                    });
                                });
                            }
                        );
                    }
                );
            });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Could not process faculty details."
        });
    }
});

// VIEW FACULTY API (Includes live workload calculation)
app.get("/api/faculty", (req, res) => {
    db.all(
        `SELECT f.id, f.user_id, f.name, u.email,
                f.department, f.designation, f.phone,
                COALESCE(f.weekly_available_hours, 20) AS weekly_available_hours,
                COALESCE(f.weekly_available_hours, 20) AS total,
                COALESCE((
                    SELECT SUM(workload_hours)
                    FROM tasks
                    WHERE tasks.faculty_id = f.id AND (tasks.status != 'Done' OR tasks.status IS NULL)
                ), 0) AS used,
                f.joining_date
         FROM faculty f
         JOIN users u ON u.id = f.user_id
         ORDER BY f.id DESC`,
        [],
        (err, rows) => {
            if (err) {
                console.error(err.message);
                return res.status(500).json({
                    success: false,
                    message: "Could not load faculty."
                });
            }

            res.json({ success: true, faculty: rows });
        }
    );
});

// ASSIGN TASK API
app.post("/api/tasks", (req, res) => {
    const { title, workload_hours, deadline, description, faculty_id, task_type } = req.body;
    const hours = Number(workload_hours);

    if (!title || !title.trim() || !Number.isFinite(hours) || hours <= 0 || !faculty_id) {
        return res.status(400).json({
            success: false,
            message: "Task title, positive estimated hours, and faculty member are required."
        });
    }

    db.get("SELECT id, user_id, name FROM faculty WHERE id = ?", [faculty_id], (err, faculty) => {
        if (err || !faculty) {
            return res.status(404).json({ success: false, message: "Faculty member not found." });
        }

        db.run(
            `INSERT INTO tasks (faculty_id, title, description, task_type, workload_hours, status, assigned_date, deadline)
             VALUES (?, ?, ?, ?, ?, 'Assigned', CURRENT_DATE, ?)`,
            [faculty_id, title.trim(), description ? description.trim() : null, task_type || 'Academic', hours, deadline || null],
            function (taskErr) {
                if (taskErr) {
                    console.error("Task insert error:", taskErr.message);
                    return res.status(500).json({ success: false, message: "Could not save task." });
                }

                const taskId = this.lastID;

                // Create a notification for the assigned faculty user
                db.run(
                    "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                    [faculty.user_id, `New task assigned: "${title.trim()}" (${hours}h). Deadline: ${deadline || 'Not set'}.`],
                    () => {}
                );

                res.status(201).json({
                    success: true,
                    message: `Task "${title.trim()}" assigned to ${faculty.name} successfully!`,
                    task_id: taskId
                });
            }
        );
    });
});

// GET ALL TASKS API
app.get("/api/tasks", (req, res) => {
    db.all(
        `SELECT t.*, f.name AS faculty_name, f.department
         FROM tasks t
         LEFT JOIN faculty f ON f.id = t.faculty_id
         ORDER BY t.id DESC`,
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Could not load tasks." });
            }
            res.json({ success: true, tasks: rows });
        }
    );
});

// GET DASHBOARD OVERVIEW STATS API
app.get("/api/dashboard/stats", (req, res) => {
    db.all(
        `SELECT f.id, f.name,
                COALESCE(f.weekly_available_hours, 20) AS total,
                COALESCE((
                    SELECT SUM(workload_hours)
                    FROM tasks
                    WHERE tasks.faculty_id = f.id AND (tasks.status != 'Done' OR tasks.status IS NULL)
                ), 0) AS used
         FROM faculty f`,
        [],
        (fErr, faculties) => {
            if (fErr) return res.status(500).json({ success: false, message: "Database error." });

            const facultyCount = faculties ? faculties.length : 0;
            const overloadedCount = faculties ? faculties.filter(f => f.used > f.total).length : 0;
            const alerts = faculties ? faculties.filter(f => (f.used / f.total) >= 0.85) : [];

            db.all(
                `SELECT t.*, f.name AS faculty_name
                 FROM tasks t
                 LEFT JOIN faculty f ON f.id = t.faculty_id
                 ORDER BY t.id DESC`,
                [],
                (tErr, allTasks) => {
                    if (tErr) return res.status(500).json({ success: false, message: "Database error." });

                    const tasksList = allTasks || [];
                    const activeTasks = tasksList.filter(t => t.status !== 'Done');
                    const doneTasks = tasksList.filter(t => t.status === 'Done');
                    const completionRate = tasksList.length > 0
                        ? Math.round((doneTasks.length / tasksList.length) * 100) + '%'
                        : '100%';

                    res.json({
                        success: true,
                        stats: {
                            faculty_count: facultyCount,
                            active_tasks: activeTasks.length,
                            overloaded: overloadedCount,
                            completion_rate: completionRate,
                            recent_tasks: tasksList.slice(0, 5),
                            alerts: alerts
                        }
                    });
                }
            );
        }
    );
});

// GET LEAVES API
app.get("/api/leaves", (req, res) => {
    db.all(
        `SELECT l.*, f.name AS faculty_name, f.department
         FROM leave_requests l
         JOIN faculty f ON (f.id = l.faculty_id OR f.user_id = l.faculty_id)
         ORDER BY l.id DESC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Could not load leaves." });
            res.json({ success: true, leaves: rows || [] });
        }
    );
});

// GET REPORTS API
app.get("/api/reports", (req, res) => {
    db.all(
        `SELECT f.id, f.name, f.department, f.designation,
                COUNT(CASE WHEN t.status = 'Done' THEN 1 END) AS tasks_done,
                COUNT(CASE WHEN t.status != 'Done' AND t.id IS NOT NULL THEN 1 END) AS tasks_pending,
                COALESCE(ROUND(AVG(CASE WHEN t.status = 'Done' THEN t.workload_hours END), 1), 0) AS avg_hours
         FROM faculty f
         LEFT JOIN tasks t ON t.faculty_id = f.id
         GROUP BY f.id
         ORDER BY f.name ASC`,
        [],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Could not load reports." });
            res.json({ success: true, reports: rows || [] });
        }
    );
});

// GET HOD NOTIFICATIONS API
app.get("/api/hod/notifications", (req, res) => {
    db.all(
        `SELECT f.name,
                COALESCE(f.weekly_available_hours, 20) AS total,
                COALESCE((
                    SELECT SUM(workload_hours)
                    FROM tasks
                    WHERE tasks.faculty_id = f.id AND (tasks.status != 'Done' OR tasks.status IS NULL)
                ), 0) AS used
         FROM faculty f`,
        [],
        (fErr, faculties) => {
            const notifs = [];
            if (!fErr && faculties) {
                faculties.forEach(f => {
                    if (f.used > f.total) {
                        notifs.push({
                            type: 'alert',
                            title: `${f.name} is overloaded`,
                            meta: `${f.used}h / ${f.total}h assigned this week`,
                            actionable: false
                        });
                    }
                });
            }

            // Leave requests (Pending first, then recent Approved/Rejected)
            db.all(
                `SELECT l.id, f.name, l.start_date, l.end_date, l.reason, l.status
                 FROM leave_requests l
                 JOIN faculty f ON (f.id = l.faculty_id OR f.user_id = l.faculty_id)
                 ORDER BY (CASE WHEN l.status = 'Pending' THEN 0 ELSE 1 END), l.id DESC
                 LIMIT 10`,
                [],
                (lErr, allLeaves) => {
                    if (!lErr && allLeaves) {
                        allLeaves.forEach(l => {
                            const isPending = l.status === 'Pending';
                            notifs.push({
                                id: l.id,
                                type: 'leave',
                                title: `${l.name} applied for leave (${l.start_date} to ${l.end_date})`,
                                meta: `Reason: ${l.reason || 'Not specified'}${isPending ? ' · Needs approval' : ` · Status: ${l.status}`}`,
                                actionable: isPending,
                                statusBadge: isPending ? null : l.status
                            });
                        });
                    }

                    // Reassignment requests (Pending first, then recent)
                    db.all(
                        `SELECT r.id, r.task_id, r.reason, r.status, f.name AS faculty_name, t.title AS task_title
                         FROM reassignment_requests r
                         JOIN faculty f ON (f.id = r.faculty_id OR f.user_id = r.faculty_id)
                         JOIN tasks t ON t.id = r.task_id
                         ORDER BY (CASE WHEN r.status = 'Pending' THEN 0 ELSE 1 END), r.id DESC
                         LIMIT 10`,
                        [],
                        (rErr, allReassigns) => {
                            if (!rErr && allReassigns) {
                                allReassigns.forEach(r => {
                                    const isPending = r.status === 'Pending';
                                    notifs.push({
                                        id: r.id,
                                        type: 'reassign',
                                        title: `${r.faculty_name} requested reassignment for "${r.task_title}"`,
                                        meta: `Reason: ${r.reason || 'Not specified'}${isPending ? ' · Needs review' : ` · Status: ${r.status}`}`,
                                        actionable: isPending,
                                        statusBadge: isPending ? null : r.status
                                    });
                                });
                            }

                            // Full department activity notifications (task assignments, updates, etc.)
                            db.all(
                                `SELECT * FROM notifications ORDER BY id DESC LIMIT 20`,
                                [],
                                (nErr, dbNotifs) => {
                                    if (!nErr && dbNotifs) {
                                        dbNotifs.forEach(n => {
                                            notifs.push({
                                                id: n.id,
                                                type: 'info',
                                                title: n.message,
                                                meta: n.created_at ? new Date(n.created_at).toLocaleString() : 'Recent',
                                                actionable: false
                                            });
                                        });
                                    }

                                    res.json({ success: true, notifications: notifs });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
});

// EDIT FACULTY API — update name, department, designation, phone, weekly hours
app.put("/api/faculty/:id", (req, res) => {
    const facultyId = parseInt(req.params.id, 10);
    const { name, department, designation, phone, weekly_available_hours } = req.body;

    if (!facultyId || !name || !department || !designation) {
        return res.status(400).json({ success: false, message: "Name, department, and designation are required." });
    }

    const hours = Number(weekly_available_hours);
    if (!Number.isFinite(hours) || hours < 0 || hours > 168) {
        return res.status(400).json({ success: false, message: "Weekly hours must be between 0 and 168." });
    }

    db.run(
        `UPDATE faculty SET name = ?, department = ?, designation = ?, phone = ?, weekly_available_hours = ? WHERE id = ?`,
        [name.trim(), department.trim(), designation.trim(), phone || null, hours, facultyId],
        function (err) {
            if (err) return res.status(500).json({ success: false, message: "Could not update faculty." });
            if (this.changes === 0) return res.status(404).json({ success: false, message: "Faculty not found." });
            res.json({ success: true, message: `${name} updated successfully.` });
        }
    );
});

// RESET FACULTY PASSWORD API — HOD sets a new password for a faculty member
app.put("/api/faculty/:id/reset-password", async (req, res) => {
    const facultyId = parseInt(req.params.id, 10);
    const { newPassword } = req.body;

    if (!facultyId || !newPassword || newPassword.length < 8) {
        return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    }

    // Get the user_id from faculty table
    db.get("SELECT user_id, name FROM faculty WHERE id = ?", [facultyId], async (err, row) => {
        if (err) return res.status(500).json({ success: false, message: "Database error." });
        if (!row) return res.status(404).json({ success: false, message: "Faculty not found." });

        try {
            const hash = await bcrypt.hash(newPassword, 10);
            db.run(
                "UPDATE users SET password = ?, plain_password = ? WHERE id = ?",
                [hash, newPassword, row.user_id],
                function (uErr) {
                    if (uErr) return res.status(500).json({ success: false, message: "Could not update password." });
                    res.json({ success: true, message: `Password for ${row.name} has been reset successfully.` });
                }
            );
        } catch (e) {
            res.status(500).json({ success: false, message: "Server error hashing password." });
        }
    });
});

// DELETE FACULTY API — removes faculty profile + login account
app.delete("/api/faculty/:id", (req, res) => {

    const facultyId = parseInt(req.params.id, 10);

    if (!facultyId) {
        return res.status(400).json({ success: false, message: "Invalid faculty ID." });
    }

    db.get("SELECT user_id, name FROM faculty WHERE id = ?", [facultyId], (err, row) => {
        if (err) return res.status(500).json({ success: false, message: "Database error." });
        if (!row) return res.status(404).json({ success: false, message: "Faculty not found." });

        const userId = row.user_id;
        const name   = row.name;

        db.run("DELETE FROM faculty WHERE id = ?", [facultyId], (fErr) => {
            if (fErr) return res.status(500).json({ success: false, message: "Could not remove faculty profile." });

            db.run("DELETE FROM users WHERE id = ?", [userId], (uErr) => {
                if (uErr) return res.status(500).json({ success: false, message: "Profile removed but login account deletion failed." });
                res.json({ success: true, message: `${name} has been removed successfully.` });
            });
        });
    });
});

// ==========================================
// FACULTY CONSOLE APIS
// ==========================================

// 1. FACULTY DASHBOARD DATA (Tasks & Stats)
app.get("/api/faculty/dashboard/:id", (req, res) => {
    const paramId = parseInt(req.params.id, 10);
    if (!paramId) return res.status(400).json({ success: false, message: "Valid ID required." });

    function handleFacultyFound(fac) {
        db.all(
            `SELECT * FROM tasks WHERE faculty_id = ? ORDER BY id DESC`,
            [fac.id],
            (tErr, tasks) => {
                if (tErr) return res.status(500).json({ success: false, message: "Database error." });

                const allTasks = tasks || [];
                const activeTasks = allTasks.filter(t => t.status !== 'Done');
                const assignedHours = activeTasks.reduce((sum, t) => sum + (Number(t.workload_hours) || 0), 0);
                const totalHours = Number(fac.weekly_available_hours) || 20;
                const remainingCapacity = Math.max(0, totalHours - assignedHours);

                res.json({
                    success: true,
                    faculty: fac,
                    stats: {
                        assigned_hours: assignedHours,
                        remaining_capacity: remainingCapacity,
                        open_tasks: activeTasks.length,
                        total_hours: totalHours
                    },
                    tasks: allTasks
                });
            }
        );
    }

    // Match by user_id first (so logged-in user account always resolves correctly)
    db.get(
        `SELECT f.*, u.email FROM faculty f
         JOIN users u ON u.id = f.user_id
         WHERE f.user_id = ?`,
        [paramId],
        (fErr, facByUser) => {
            if (facByUser) {
                return handleFacultyFound(facByUser);
            }

            // Fallback: match by faculty.id
            db.get(
                `SELECT f.*, u.email FROM faculty f
                 JOIN users u ON u.id = f.user_id
                 WHERE f.id = ?`,
                [paramId],
                (err2, facById) => {
                    if (err2 || !facById) {
                        return res.status(404).json({ success: false, message: "Faculty member not found." });
                    }
                    handleFacultyFound(facById);
                }
            );
        }
    );
});

// 2. UPDATE TASK STATUS (Pending / In Progress / Done / Assigned / Pending Reassignment)
app.patch("/api/tasks/:id/status", (req, res) => {
    const taskId = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['Pending', 'In Progress', 'Done', 'Assigned', 'Pending Reassignment', 'Reassigned'];
    if (!taskId || !status || !validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Valid task ID and status required." });
    }

    db.run("UPDATE tasks SET status = ? WHERE id = ?", [status, taskId], function (err) {
        if (err) return res.status(500).json({ success: false, message: "Could not update task status." });
        if (this.changes === 0) return res.status(404).json({ success: false, message: "Task not found." });
        res.json({ success: true, message: `Task status updated to "${status}".` });
    });
});

// 3. GET FACULTY NOTIFICATIONS
app.get("/api/faculty/notifications/:userId", (req, res) => {
    const userId = parseInt(req.params.userId, 10);
    if (!userId) return res.status(400).json({ success: false, message: "User ID required." });

    db.all(
        `SELECT * FROM notifications
         WHERE user_id = ?
            OR user_id IN (SELECT user_id FROM faculty WHERE id = ?)
            OR user_id IN (SELECT id FROM users WHERE id = ?)
         ORDER BY id DESC`,
        [userId, userId, userId],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            res.json({ success: true, notifications: rows || [] });
        }
    );
});

// 4. MARK NOTIFICATION AS READ
app.patch("/api/notifications/:id/read", (req, res) => {
    const notifId = parseInt(req.params.id, 10);
    db.run("UPDATE notifications SET is_read = 1 WHERE id = ?", [notifId], function (err) {
        if (err) return res.status(500).json({ success: false, message: "Database error." });
        res.json({ success: true });
    });
});

// 5. UPDATE FACULTY AVAILABILITY (Weekly hours)
app.put("/api/faculty/:id/availability", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { weekly_available_hours } = req.body;
    const hours = Number(weekly_available_hours);

    if (!id || !Number.isFinite(hours) || hours < 1 || hours > 168) {
        return res.status(400).json({ success: false, message: "Weekly hours must be between 1 and 168." });
    }

    db.run(
        "UPDATE faculty SET weekly_available_hours = ? WHERE id = ? OR user_id = ?",
        [hours, id, id],
        function (err) {
            if (err) return res.status(500).json({ success: false, message: "Could not save availability." });
            res.json({ success: true, message: "Availability updated successfully!" });
        }
    );
});

// 6. APPLY FOR LEAVE
app.post("/api/leaves", (req, res) => {
    const { faculty_id, start_date, end_date, reason, leave_type } = req.body;

    if (!faculty_id || !start_date || !end_date || !reason || !reason.trim()) {
        return res.status(400).json({ success: false, message: "All fields are required." });
    }

    db.get("SELECT id, name, user_id FROM faculty WHERE id = ? OR user_id = ?", [faculty_id, faculty_id], (fErr, fac) => {
        if (fErr || !fac) {
            return res.status(404).json({ success: false, message: "Faculty member not found." });
        }

        db.run(
            `INSERT INTO leave_requests (faculty_id, start_date, end_date, reason, status)
             VALUES (?, ?, ?, ?, 'Pending')`,
            [fac.id, start_date, end_date, `[${leave_type || 'Casual'}] ${reason.trim()}`],
            function (err) {
                if (err) return res.status(500).json({ success: false, message: "Could not submit leave request." });

                // Notify HOD
                db.all("SELECT id FROM users WHERE role = 'hod'", [], (hErr, hods) => {
                    if (!hErr && hods) {
                        hods.forEach(h => {
                            db.run(
                                "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                                [h.id, `${fac.name} applied for leave from ${start_date} to ${end_date}. Reason: ${reason.trim()}`],
                                () => {}
                            );
                        });
                    }
                });

                res.status(201).json({ success: true, message: "Leave request submitted successfully!" });
            }
        );
    });
});

// 6B. APPROVE / REJECT LEAVE (HOD DECISION)
app.patch("/api/leaves/:id/status", (req, res) => {
    const leaveId = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['Approved', 'Rejected', 'Dismissed'];
    if (!leaveId || !status || !validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Valid leave ID and status (Approved or Rejected) required." });
    }

    const finalStatus = (status === 'Dismissed') ? 'Rejected' : status;

    db.get(
        `SELECT l.id, l.faculty_id, l.start_date, l.end_date, l.reason, l.status,
                f.id AS fac_id, f.user_id, f.name AS faculty_name
         FROM leave_requests l
         JOIN faculty f ON (f.id = l.faculty_id OR f.user_id = l.faculty_id)
         WHERE l.id = ?`,
        [leaveId],
        (err, leave) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            if (!leave) return res.status(404).json({ success: false, message: "Leave request not found." });

            db.run(
                "UPDATE leave_requests SET status = ? WHERE id = ?",
                [finalStatus, leaveId],
                function (uErr) {
                    if (uErr) return res.status(500).json({ success: false, message: "Could not update leave status." });

                    // Insert notification for the faculty member
                    const notifMsg = `Your leave request (${leave.start_date} to ${leave.end_date}) has been ${finalStatus.toLowerCase()} by HOD.`;
                    db.run(
                        "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                        [leave.user_id, notifMsg],
                        (nErr) => {
                            if (nErr) console.error("Could not create faculty leave notification:", nErr.message);
                        }
                    );

                    res.json({
                        success: true,
                        message: `Leave request has been ${finalStatus.toLowerCase()} successfully.`,
                        status: finalStatus
                    });
                }
            );
        }
    );
});

// 7. GET LEAVE HISTORY FOR FACULTY
app.get("/api/leaves/faculty/:facultyId", (req, res) => {
    const id = parseInt(req.params.facultyId, 10);
    db.all(
        `SELECT * FROM leave_requests
         WHERE faculty_id = ?
            OR faculty_id IN (SELECT id FROM faculty WHERE user_id = ? OR id = ?)
         ORDER BY id DESC`,
        [id, id, id],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            res.json({ success: true, leaves: rows || [] });
        }
    );
});

// 8. GET FACULTY PROFILE
app.get("/api/faculty/profile/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    db.get(
        `SELECT f.*, u.email FROM faculty f
         JOIN users u ON u.id = f.user_id
         WHERE f.user_id = ?`,
        [id],
        (err, rowByUser) => {
            if (rowByUser) return res.json({ success: true, profile: rowByUser });
            db.get(
                `SELECT f.*, u.email FROM faculty f
                 JOIN users u ON u.id = f.user_id
                 WHERE f.id = ?`,
                [id],
                (err2, rowById) => {
                    if (err2 || !rowById) return res.status(404).json({ success: false, message: "Profile not found." });
                    res.json({ success: true, profile: rowById });
                }
            );
        }
    );
});

// 9. UPDATE FACULTY PROFILE
app.put("/api/faculty/profile/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { name, phone } = req.body;

    if (!id || !name || !name.trim()) {
        return res.status(400).json({ success: false, message: "Name is required." });
    }

    db.run(
        `UPDATE faculty SET name = ?, phone = ? WHERE id = ? OR user_id = ?`,
        [name.trim(), phone ? phone.trim() : null, id, id],
        function (err) {
            if (err) return res.status(500).json({ success: false, message: "Could not update profile." });
            res.json({ success: true, message: "Profile updated successfully!" });
        }
    );
});

// 10. FACULTY CHANGE PASSWORD
app.post("/api/faculty/change-password", async (req, res) => {
    const { user_id, current_password, new_password } = req.body;

    if (!user_id || !current_password || !new_password || new_password.length < 8) {
        return res.status(400).json({ success: false, message: "Valid current password and new password (min 8 chars) required." });
    }

    db.get("SELECT password FROM users WHERE id = ?", [user_id], async (err, user) => {
        if (err || !user) return res.status(404).json({ success: false, message: "User not found." });

        let match = false;
        if (user.password.startsWith("$2a$") || user.password.startsWith("$2b$")) {
            match = await bcrypt.compare(current_password, user.password);
        } else {
            match = current_password === user.password;
        }

        if (!match) {
            return res.status(401).json({ success: false, message: "Current password is incorrect." });
        }

        try {
            const hash = await bcrypt.hash(new_password, 10);
            db.run(
                "UPDATE users SET password = ?, plain_password = ? WHERE id = ?",
                [hash, new_password, user_id],
                function (uErr) {
                    if (uErr) return res.status(500).json({ success: false, message: "Could not update password." });
                    res.json({ success: true, message: "Password updated successfully!" });
                }
            );
        } catch (e) {
            res.status(500).json({ success: false, message: "Server error updating password." });
        }
    });
});

// 11. GET ACTIVE TASKS FOR REASSIGNMENT SELECT
app.get("/api/faculty/tasks/:facultyId", (req, res) => {
    const id = parseInt(req.params.facultyId, 10);
    db.all(
        `SELECT id, title, workload_hours FROM tasks
         WHERE (faculty_id = ? OR faculty_id IN (SELECT id FROM faculty WHERE user_id = ?))
         AND status != 'Done'
         ORDER BY id DESC`,
        [id, id],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            res.json({ success: true, tasks: rows || [] });
        }
    );
});

// 12. SUBMIT REASSIGNMENT REQUEST
app.post("/api/reassignments", (req, res) => {
    const { task_id, faculty_id, reason } = req.body;

    if (!task_id || !faculty_id || !reason || reason.trim().length < 5) {
        return res.status(400).json({ success: false, message: "Please select a task and provide a reason." });
    }

    db.get(
        `SELECT t.title, f.name, f.user_id, f.id AS real_fac_id
         FROM tasks t
         JOIN faculty f ON f.id = t.faculty_id
         WHERE t.id = ?`,
        [task_id],
        (err, row) => {
            if (err || !row) return res.status(404).json({ success: false, message: "Task not found." });

            db.run(
                `INSERT INTO reassignment_requests (task_id, faculty_id, reason, status)
                 VALUES (?, ?, ?, 'Pending')`,
                [task_id, row.real_fac_id, reason.trim()],
                function (rErr) {
                    if (rErr) return res.status(500).json({ success: false, message: "Could not submit reassignment request." });

                    // Notify HOD
                    db.all("SELECT id FROM users WHERE role = 'hod'", [], (hErr, hods) => {
                        if (!hErr && hods) {
                            hods.forEach(h => {
                                db.run(
                                    "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                                    [h.id, `${row.name} requested reassignment for task "${row.title}". Reason: ${reason.trim()}`],
                                    () => {}
                                );
                            });
                        }
                    });

                    res.status(201).json({ success: true, message: "Reassignment request sent to HOD successfully!" });
                }
            );
        }
    );
});

// 13. APPROVE / REJECT REASSIGNMENT (HOD DECISION)
app.patch("/api/reassignments/:id/status", (req, res) => {
    const reassignId = parseInt(req.params.id, 10);
    const { status } = req.body;

    const validStatuses = ['Approved', 'Rejected', 'Dismissed'];
    if (!reassignId || !status || !validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Valid reassignment ID and status required." });
    }

    const finalStatus = (status === 'Dismissed') ? 'Rejected' : status;

    db.get(
        `SELECT r.id, r.task_id, r.faculty_id, r.reason,
                t.title AS task_title,
                f.user_id, f.name AS faculty_name
         FROM reassignment_requests r
         JOIN tasks t ON t.id = r.task_id
         JOIN faculty f ON (f.id = r.faculty_id OR f.user_id = r.faculty_id)
         WHERE r.id = ?`,
        [reassignId],
        (err, row) => {
            if (err) return res.status(500).json({ success: false, message: "Database error." });
            if (!row) return res.status(404).json({ success: false, message: "Reassignment request not found." });

            db.run(
                "UPDATE reassignment_requests SET status = ? WHERE id = ?",
                [finalStatus, reassignId],
                function (uErr) {
                    if (uErr) return res.status(500).json({ success: false, message: "Could not update reassignment status." });

                    if (finalStatus === 'Approved') {
                        db.run("UPDATE tasks SET status = 'Pending Reassignment' WHERE id = ?", [row.task_id], () => {});
                    }

                    const notifMsg = finalStatus === 'Approved'
                        ? `Your reassignment request for task "${row.task_title}" has been approved by HOD.`
                        : `Your reassignment request for task "${row.task_title}" was declined by HOD.`;

                    db.run(
                        "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                        [row.user_id, notifMsg],
                        (nErr) => {
                            if (nErr) console.error("Could not create faculty reassignment notification:", nErr.message);
                        }
                    );

                    res.json({
                        success: true,
                        message: `Reassignment request has been ${finalStatus.toLowerCase()} successfully.`,
                        status: finalStatus
                    });
                }
            );
        }
    );
});

// Start only after the database schema is ready.
updateFacultyTable(err => {
    if (err) {
        console.error("Faculty table update failed:", err.message);
        process.exit(1);
    }

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
});


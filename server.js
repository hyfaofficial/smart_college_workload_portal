const express = require("express");
const db = require("./database");

const app = express();
const PORT = 3000;

// Allow the server to receive JSON data
app.use(express.json());

// Serve the frontend files
app.use(express.static(__dirname));


// LOGIN API
app.post("/api/login", (req, res) => {

    const { email, password, role } = req.body;

    // Check whether all fields are entered
    if (!email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: "Please enter email, password and role."
        });
    }

    // Check the user in the database
    db.get(
        "SELECT id, email, role FROM users WHERE email = ? AND password = ? AND role = ?",
        [email, password, role],
        (err, user) => {

            if (err) {
                console.error(err.message);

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

            // Login successful
            res.json({
                success: true,
                message: "Login successful!",
                user: user
            });
        }
    );
});


app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
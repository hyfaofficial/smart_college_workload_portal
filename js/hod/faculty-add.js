
document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("add-faculty-btn");
    const badge = document.getElementById("notify-badge");

    if (badge) {
        badge.textContent = "2";
    }

    if (!button) {
        alert("Error: Add Faculty button was not found.");
        return;
    }

    // Create a message area below the button
    const message = document.createElement("p");
    message.id = "faculty-message";
    message.style.marginTop = "16px";
    message.style.padding = "10px";
    message.style.display = "block";
    message.style.color = "#333";
    button.insertAdjacentElement("afterend", message);

    button.disabled = false;
    button.style.cursor = "pointer";
    button.style.pointerEvents = "auto";

    button.addEventListener("click", async () => {
        message.textContent = "";

        const name = document.getElementById("faculty-name").value.trim();
        const email = document.getElementById("faculty-email").value.trim();
        const password = document.getElementById("faculty-password").value;
        const department = document.getElementById("faculty-department").value.trim();
        const designation = document.getElementById("faculty-designation").value;
        const hours = document.getElementById("faculty-hours").value;
        const joiningDate = document.getElementById("faculty-joining-date").value;

        if (!name || !email || !password || !department || hours === "") {
            message.style.color = "red";
            message.textContent = "Please fill in all required fields.";
            return;
        }

        if (password.length < 8) {
            message.style.color = "red";
            message.textContent = "Password must contain at least 8 characters.";
            return;
        }

        button.disabled = true;
        button.textContent = "Saving...";
        message.style.color = "#333";
        message.textContent = "Saving faculty details...";

        try {
            const response = await fetch("http://localhost:3000/api/faculty", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    department,
                    designation,
                    weekly_available_hours: Number(hours),
                    joining_date: joiningDate || null
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Could not save faculty.");
            }

            alert("Faculty added successfully!");
            document.getElementById("faculty-name").value = "";
            document.getElementById("faculty-email").value = "";
            document.getElementById("faculty-password").value = "";
            document.getElementById("faculty-department").value = "MCA";
            document.getElementById("faculty-designation").selectedIndex = 0;
            document.getElementById("faculty-hours").value = "20";
            document.getElementById("faculty-joining-date").value = "";

        } catch (error) {
            alert("Error: " + error.message);
        } finally {
            button.disabled = false;
            button.textContent = "Add Faculty";
        }
    });
});

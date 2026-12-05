
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");
const authRoutes = require("./routes/auth");
const authenticateToken = require("./middleware/authMiddleware");
// Admin-only authorization middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

const app = express();
const PORT = process.env.PORT || 5000;


// Block demo users from modifying student records
const requireNonDemo = (req, res, next) => {
  if (req.user.role === "demo") {
    return res.status(403).json({
      message: "Demo accounts have read-only access.",
    });
  }
  next();
};
// Middleware
app.use(cors());
app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to EduTrack Student Management API",
    status: "Server is running",
  });
});

// Public authentication routes
app.use("/api/auth", authRoutes);

// GET - Retrieve all students (Login required)
app.get("/api/students", authenticateToken, async (req, res) => {
  try {
    const [students] = await db.execute(
      "SELECT * FROM students ORDER BY id DESC"
    );
    res.status(200).json(students);
  } catch (error) {
    console.error("Fetch students error:", error);
    res.status(500).json({ message: "Failed to retrieve students" });
  }
});

// GET - Search students (Login required)
app.get("/api/students/search", authenticateToken, async (req, res) => {
  try {
    const searchTerm = req.query.q;

    if (!searchTerm || !searchTerm.trim()) {
      return res.status(400).json({
        message: "Please provide a search term",
      });
    }

    const search = `%${searchTerm.trim()}%`;

    const [students] = await db.execute(
      `SELECT * FROM students
       WHERE name LIKE ?
       OR email LIKE ?
       OR course LIKE ?
       ORDER BY id DESC`,
      [search, search, search]
    );

    res.status(200).json(students);
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ message: "Student search failed" });
  }
});

// POST - Register a new student (Login required)
app.post("/api/students", authenticateToken, requireNonDemo, async (req, res) => {
  try {
    const { name, email, phone, course } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO students (name, email, phone, course)
       VALUES (?, ?, ?, ?)`,
      [name.trim(), email.trim(), phone || null, course || null]
    );

    res.status(201).json({
      message: "Student registered successfully",
      id: result.insertId,
    });
  } catch (error) {
    console.error("Register student error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This email is already registered",
      });
    }

    res.status(500).json({ message: "Student registration failed" });
  }
});

// PUT - Update student details (Login required)
app.put("/api/students/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, course } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const [result] = await db.execute(
      `UPDATE students
       SET name = ?, email = ?, phone = ?, course = ?
       WHERE id = ?`,
      [name.trim(), email.trim(), phone || null, course || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      message: "Student updated successfully",
    });
  } catch (error) {
    console.error("Update student error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "This email is already registered",
      });
    }

    res.status(500).json({ message: "Student update failed" });
  }
});

// DELETE - Remove a student (Login required)
app.delete("/api/students/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.execute(
      "DELETE FROM students WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json({
      message: "Student deleted successfully",
    });
  } catch (error) {
    console.error("Delete student error:", error);
    res.status(500).json({ message: "Student deletion failed" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`EduTrack server running on port ${PORT}`);
});

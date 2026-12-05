
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

// LOGIN - Admin, Employee and Demo User
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check Admin
    const [admins] = await db.execute(
      "SELECT * FROM admins WHERE LOWER(email) = ?",
      [normalizedEmail]
    );

    if (admins.length > 0) {
      const admin = admins[0];
      const isMatch = await bcrypt.compare(password, admin.password_hash);

      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        { id: admin.id, email: admin.email, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      return res.status(200).json({
        message: "Admin login successful",
        token,
        user: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: "admin",
        },
      });
    }

    // Check Employee
    const [employees] = await db.execute(
      "SELECT * FROM employees WHERE LOWER(email) = ? AND status = 'active'",
      [normalizedEmail]
    );

    if (employees.length > 0) {
      const employee = employees[0];
      const isMatch = await bcrypt.compare(password, employee.password_hash);

      if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign(
        { id: employee.id, email: employee.email, role: "employee" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      return res.status(200).json({
        message: "Employee login successful",
        token,
        user: {
          id: employee.id,
          name: employee.name,
          email: employee.email,
          role: "employee",
        },
      });
    }

    // Check Demo User
    const [demoUsers] = await db.execute(
      "SELECT * FROM demo_users WHERE LOWER(email) = ?",
      [normalizedEmail]
    );

    if (demoUsers.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const demoUser = demoUsers[0];
    const isMatch = await bcrypt.compare(password, demoUser.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: demoUser.id, email: demoUser.email, role: "demo" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Demo account login successful",
      token,
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        role: "demo",
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// PUBLIC - SHARED DEMO LOGIN
router.post("/demo-login", async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: "Server authentication is not configured" });
    }

    const [demoUsers] = await db.execute(
      "SELECT id, name, email FROM demo_users ORDER BY id ASC LIMIT 1"
    );

    if (demoUsers.length === 0) {
      return res.status(503).json({ message: "Demo account is not configured" });
    }

    const demoUser = demoUsers[0];

    const token = jwt.sign(
      { id: demoUser.id, email: demoUser.email, role: "demo" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Demo login successful",
      token,
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        role: "demo",
      },
    });
  } catch (error) {
    console.error("Demo login error:", error);
    return res.status(500).json({ message: "Unable to start demo session" });
  }
});
// ADMIN ONLY - CREATE EMPLOYEE
router.post("/employees", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can create employees",
      });
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await db.execute(
      `INSERT INTO employees (name, email, password_hash)
       VALUES (?, ?, ?)`,
      [name.trim(), email.trim(), passwordHash]
    );

    res.status(201).json({
      message: "Employee created successfully",
      employee: {
        id: result.insertId,
        name: name.trim(),
        email: email.trim(),
        role: "employee",
      },
    });
  } catch (error) {
    console.error("Create employee error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    res.status(500).json({
      message: "Failed to create employee",
    });
  }
});

module.exports = router;


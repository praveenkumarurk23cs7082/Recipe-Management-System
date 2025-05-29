const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "2005",
    database: "recipe_db",
});

db.connect((err) => {
    if (err) {
        console.error("Database connection failed:", err);
    } else {
        console.log("Connected to MySQL Database");
    }
});

// 🔹 Register User
app.post("/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).send({ message: "All fields are required" });

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query("INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
        [name, email, hashedPassword],
        (err, result) => {
            if (err) return res.status(500).send({ message: "User already exists or database error" });
            res.send({ message: "User registered successfully" });
        });
});


// 🔹 Login User
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
        if (err) return res.status(500).send({ message: "Database error" });
        if (results.length === 0) return res.status(401).send({ message: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, results[0].password);
        if (!isMatch) return res.status(401).send({ message: "Invalid credentials" });

        const token = jwt.sign({ id: results[0].id }, "secretkey", { expiresIn: "1h" });
        res.send({ token });
    });
});

// 🔹 Get All Recipes (With Pagination, Sorting, Searching)
app.get("/recipes", (req, res) => {
    let { page = 1, limit = 5, sortBy = "title", search = "", filter = "" } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);
    const offset = (page - 1) * limit;

    let query = `SELECT * FROM recipes WHERE title LIKE ? AND ingredients LIKE ? ORDER BY ${sortBy} LIMIT ? OFFSET ?`;
    db.query(query, [`%${search}%`, `%${filter}%`, limit, offset], (err, results) => {
        if (err) return res.status(500).json({ message: "Error fetching recipes" });

        db.query("SELECT COUNT(*) AS total FROM recipes WHERE title LIKE ? AND ingredients LIKE ?", [`%${search}%`, `%${filter}%`], (err, countResults) => {
            if (err) return res.status(500).json({ message: "Error counting recipes" });
            res.json({ recipes: results, totalPages: Math.ceil(countResults[0].total / limit) });
        });
    });
});

// 🔹 Add Recipe
app.post("/recipes", (req, res) => {
    const { title, ingredients, instructions } = req.body;
    db.query("INSERT INTO recipes (title, ingredients, instructions) VALUES (?, ?, ?)", [title, ingredients, instructions], (err) => {
        if (err) return res.status(500).json({ message: "Error adding recipe" });
        res.json({ message: "Recipe added successfully" });
    });
});

// 🔹 Update Recipe
app.put("/recipes/:id", (req, res) => {
    const { title, ingredients, instructions } = req.body;
    db.query("UPDATE recipes SET title=?, ingredients=?, instructions=? WHERE id=?", [title, ingredients, instructions, req.params.id], (err) => {
        if (err) return res.status(500).json({ message: "Error updating recipe" });
        res.json({ message: "Recipe updated successfully" });
    });
});

// 🔹 Delete Recipe
app.delete("/recipes/:id", (req, res) => {
    db.query("DELETE FROM recipes WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ message: "Error deleting recipe" });
        res.json({ message: "Recipe deleted successfully" });
    });
});

app.listen(5000, () => console.log("Server running on port 5000"));

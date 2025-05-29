const express = require('express');
const mysql = require('mysql');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }
});

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '2005',
    database: 'recipe_db',
    charset: 'utf8mb4'
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
    } else {
        console.log('Connected to MySQL database');
    }
});

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.sendStatus(401);
    
    jwt.verify(token, "secretkey", (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        res.status(400).json({ message: err.message });
    } else if (err) {
        res.status(500).json({ message: err.message });
    }
    next();
});

app.post("/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({ error: "All fields are required!" });
        }

        // Check if user already exists
        const checkUserQuery = "SELECT * FROM users WHERE email = ?";
        db.query(checkUserQuery, [email], async (err, results) => {
            if (err) {
                console.error("Database Error:", err);
                return res.status(500).json({ error: "Database error" });
            }
            
            if (results.length > 0) {
                return res.status(400).json({ error: "Email already registered" });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);
            
            // Insert new user
            const insertQuery = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
            db.query(insertQuery, [username, email, hashedPassword], (err, result) => {
                if (err) {
                    console.error("Database Error:", err);
                    return res.status(500).json({ error: "Database error" });
                }
                res.status(201).json({ 
                    message: "User registered successfully!",
                    userId: result.insertId 
                });
            });
        });
    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ 
            error: "Server error",
            details: error.message 
        });
    }
});
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    const query = "SELECT * FROM users WHERE email = ?";
    db.query(query, [email], async (err, results) => {
        if (err) return res.status(500).send(err);
        if (results.length === 0) return res.status(401).send({ message: "Invalid email or password" });

        const user = results[0];
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return res.status(401).send({ message: "Invalid email or password" });

        const token = jwt.sign({ userId: user.id }, "secretkey", { expiresIn: "1h" });
        res.send({ message: "Login successful", token });
    });
});

app.get("/recipes", (req, res) => {
    const query = "SELECT * FROM recipes";
    db.query(query, (err, results) => {
        if (err) return res.status(500).send(err);
        res.send({ recipes: results });
    });
});

app.post("/add-recipe", upload.single('image'), (req, res) => {
    const { title, ingredients, instructions } = req.body;
    const imagePath = req.file ? req.file.path : null;

    if (!title || !ingredients || !instructions) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "All fields are required" });
    }

    const query = "INSERT INTO recipes (title, ingredients, instructions, image_path) VALUES (?, ?, ?, ?)";
    db.query(query, [title, ingredients, instructions, imagePath], (err, result) => {
        if (err) {
            console.error("Error adding recipe:", err);
            if (req.file) fs.unlinkSync(req.file.path);
            return res.status(500).json({ message: "Database error" });
        }
        res.status(201).json({ 
            message: "Recipe added successfully!", 
            recipeId: result.insertId,
            imagePath: imagePath
        });
    });
});

app.put('/update-recipe/:id', upload.single('image'), (req, res) => {
    const { title, ingredients, instructions } = req.body;
    const { id } = req.params;
    const imagePath = req.file ? req.file.path : null;

    const getQuery = "SELECT image_path FROM recipes WHERE id = ?";
    db.query(getQuery, [id], (err, result) => {
        if (err) return res.status(500).send(err);
        
        const oldImagePath = result[0]?.image_path;
        let query, values;

        if (imagePath) {
            query = "UPDATE recipes SET title = ?, ingredients = ?, instructions = ?, image_path = ? WHERE id = ?";
            values = [title, ingredients, instructions, imagePath, id];
        } else {
            query = "UPDATE recipes SET title = ?, ingredients = ?, instructions = ? WHERE id = ?";
            values = [title, ingredients, instructions, id];
        }

        db.query(query, values, (err, result) => {
            if (err) {
                if (req.file) fs.unlinkSync(req.file.path);
                return res.status(500).send(err);
            }
            
            if (oldImagePath && imagePath) {
                fs.unlink(oldImagePath, (err) => {
                    if (err) console.error("Error deleting old image:", err);
                });
            }
            
            res.send({ message: "Recipe updated successfully!" });
        });
    });
});

app.delete('/delete-recipe/:id', (req, res) => {
    const { id } = req.params;

    const getQuery = "SELECT image_path FROM recipes WHERE id = ?";
    db.query(getQuery, [id], (err, result) => {
        if (err) return res.status(500).send(err);
        
        if (result[0] && result[0].image_path) {
            fs.unlink(result[0].image_path, (err) => {
                if (err) console.error("Error deleting image:", err);
            });
        }

        const deleteQuery = "DELETE FROM recipes WHERE id = ?";
        db.query(deleteQuery, [id], (err, result) => {
            if (err) return res.status(500).send(err);
            res.send({ message: "Recipe deleted successfully!" });
        });
    });
});

 
app.listen(5000, () => {
    console.log("Server running on port 5000");
});
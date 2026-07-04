import React, { useState } from "react";
import axios from "axios";

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleRegister = async () => {
        try {
            await axios.post("http://localhost:5000/register", { name, email, password });
            alert("Registration successful! You can now log in.");
            window.location.href = "/login";
        } catch (error) {
            alert("Registration failed. Try again.");
        }
    };

    return (
        <div>
            <h2>Register</h2>
            <input type="text" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button onClick={handleRegister}>Register</button>
            <p>Already have an account? <a href="/login">Login</a></p>
        </div>
    );
}

export default Register;

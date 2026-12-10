const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { cleanPhone }= require("../utils/phone");

router.post("/register", async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password || !phone) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof phone !== "string"
        ) {
            return res.status(400).json({ message: "Invalid input" });
        }

        const phoneClean = cleanPhone(phone);

        if (!phoneClean) {
            return res.status(400).json({ message: "Enter a valid 10 digit mobile number" });
        }

        const emailExists = await User.findOne({ email });
        if (emailExists) {
            return res.status(409).json({ message: "Email already registered" });
        }

        const phoneExists = await User.findOne({ phone: phoneClean });
        if (phoneExists) {
            return res.status(409).json({ message: "Phone number already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            phone: phoneClean,
        });

        res.status(201).json({
            message: "Registered successfully",
            user: { id: user._id, name: user.name, email: user.email },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email or phone already registered" });
        }
        res.status(500).json({ message: error.message });
    }
});

router.post("/login", async function loginUser(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Both fields are required"
            })
        }

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            return res.status(400).json({
                message: "Incorrect credentials"
            })
        };

        const verify = await bcrypt.compare(password, user.password);

        if (!verify) {
            return res.status(400).json({
                message: "Incorrect credentials"
            })
        };

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(200).json({
            message: "Login successful",
            token
        });
    } catch (error) {
        console.error("Login error : ", error);
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

module.exports = router;
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

router.post("/register", async function registerUser(req, res){
    try {
        const {name, email, password} = req.body;

        if(!name || !email || !password){
            return res.status(400).json({
                message : "All fields are required"
            })
        };

        const isUser = await User.findOne({email});

        if(isUser){
            return res.status(400).json({
                message : "User already exists"
            })
        };

        const hash = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password : hash
        });

        res.status(201).json({
            message : "User registered",
            user : {
                id : user._id,
                name : user.name,
                email : user.email
            }
        });
    } catch (error) {
        console.error("Registration error : ", error);
        res.status(500).json({
            message : "Internal server error"
        });
    }
});

router.post("/login", async function loginUser(req, res){
    try {
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({
                message : "Both fields are required"
            })
        }

        const user = await User.findOne({email}).select("+password");

        if(!user){
            return res.status(400).json({
                message : "Incorrect credentials"
            })
        };

        const verify = await bcrypt.compare(password, user.password);

        if(!verify){
            return res.status(400).json({
                message : "Incorrect credentials"
            })
        };

        const token = jwt.sign(
            {id : user._id},
            process.env.JWT_SECRET,
            {expiresIn : "7d"}
        );

        res.status(200).json({
            message : "Login successful",
            token
        });
    } catch (error) {
        console.error("Login error : ", error);
        res.status(500).json({
            message : "Internal server error"
        });
    }
});

module.exports = router;
const express = require("express");
const router = express.Router();
const Message = require("../models/Message");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware , async function getMessages(res, res) {
    try {
        const messages = await Message.find().sort({ createdAt: -1 });

        res.status(200).json({
            messages
        });
    } catch (err) {
        return res.status(500).json({
            message: err.message
        })
    }
});

router.post("/", async function message(req, res) {
    try {
        const { sender, message } = req.body;

        if (!sender || !message) {
            return res.status(400).json({
                message: "Name and message are required"
            })
        }

        const savedMessage = Message.create({
            sender,
            message
        })

        res.status(201).json({
            message: "message saved",
            sender,
            message
        })
    } catch (err) {
        return res.status(500).json({
            message: err.message
        })
    }
});

module.exports = router;
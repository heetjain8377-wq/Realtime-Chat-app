const express = require("express");
const router = express.Router();
const Message = require("../models/Message");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware , async function getMessages(req, res) {

    const room = req.query.room || "General";

    try {
        const messages = await Message.find({room}).sort({ createdAt: 1 });

        res.status(200).json({
            messages
        });
    } catch (err) {
        return res.status(500).json({
            message: err.message
        })
    }
});

module.exports = router;
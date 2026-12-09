const express = require("express");
const router = express.Router();
const Message = require("../models/Message");
const authMiddleware = require("../middleware/authMiddleware");
const { canAccessRoom } = require("../utils/rooms");

router.get("/", authMiddleware, async function getMessages(req, res) {

    const room = req.query.room || "General";

    canAccessRoom(room, req.user.id);

    if (!canAccessRoom(room, req.user.id)) {
        return res.status(403).json({
            message: "Not allowed"
        })
    }

    try {
        const messages = await Message.find({ room }).sort({ createdAt: 1 });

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
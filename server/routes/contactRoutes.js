const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { cleanPhone } = require("../utils/phone");

router.use(authMiddleware);

// add a contact by exact phone number
router.post("/", async (req, res) => {
    try {
        const phone = cleanPhone(req.body.phone);
        if (!phone) {
            return res.status(400).json({ message: "Enter a valid 10 digit mobile number" });
        }

        const found = await User.findOne({ phone });
        if (!found) {
            return res.status(404).json({ message: "No user found with this number" });
        }

        if (String(found._id) === req.user.id) {
            return res.status(400).json({ message: "You can't add yourself" });
        }

        const result = await User.updateOne(
            { _id: req.user.id, contacts: { $ne: found._id } },
            { $addToSet: { contacts: found._id } }
        );

        console.log(result);

        if (result.matchedCount === 0) {
            return res.status(409).json({ message: "Already in your contacts" });
        }
        
        res.status(201).json({ id: found._id, name: found.name });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// list my contacts
router.get("/", async (req, res) => {
    try {
        const me = await User.findById(req.user.id).populate("contacts", "name");
        if (!me) {
            return res.status(401).json({ message: "Not authorized" });
        }

        const contacts = me.contacts.map((c) => ({ id: c._id, name: c.name }));
        res.status(200).json({ contacts });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// remove a contact
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid id" });
        }

        await User.updateOne(
            { _id: req.user.id },
            { $pull: { contacts: req.params.id } }
        );

        res.status(200).json({ message: "Contact removed" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
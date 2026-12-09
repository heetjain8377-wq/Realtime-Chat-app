const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    sender : {
        type : String,
        required : true,
    },
    message : {
        type : String,
        required : true,
        trim : true
    },
    room : {
        type : String,
        required : true,
        default : "General"
    }
},{
    timestamps : true
});

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
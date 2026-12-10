const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name : {
        type : String,
        required : true,
        trim : true
    },
    email : {
        type : String,
        required : true,
        unique : true
    },
    phone : {
        type : String,
        unique : true,
        required : true,
        trim : true
    },
    password : {
        type : String,
        required : true,
        select : false
    },
    contacts : [
        {
            type : mongoose.Schema.Types.ObjectId,
            ref : "User"
        }
    ]
},{
    timestamps : true
});

const User = mongoose.model("User", userSchema);

module.exports = User;
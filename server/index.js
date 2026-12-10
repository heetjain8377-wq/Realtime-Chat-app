require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const { Server } = require("socket.io")
const messageRoutes = require("./routes/messsageRoutes");
const Message = require("./models/Message");
const authRoutes = require("./routes/authRoutes");
const {ROOMS, canAccessRoom} = require("./utils/rooms");
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const contactRoutes = require("./routes/contactRoutes");

const onlineUsers = new Map();

const connectDB = require("./config/db");

const app = express();

const server = http.createServer(app)

app.use(express.json());
app.use(cors({ origin: CLIENT_URL }));

app.use("/api/messages", messageRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/contacts", contactRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        message: "OK"
    })
});

const io = new Server(server, {
  cors: { origin: CLIENT_URL },
});

io.use(async(socket, next) => {
    const token = socket.handshake.auth.token;

    if(!token){
        return next(new Error("Authentication error"));
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if(!user){
            return next(new Error("Authentication error"));
        }

        socket.user = user;
        next();
    }catch(error){
        return next(new Error("Authentication error"));
    }
});

function broadcastOnlineUsers(){
    const users = Array.from(onlineUsers.entries());

    const list = users.map((user) => {
        return {
            id : user[0],
            name : user[1].name
        }
    });

    //console.log(list);
    io.emit("onlineUsers", list);
};

io.on("connection", (socket) => {

    socket.join("General");
    socket.currentRoom = "General";
    const userId = socket.user._id.toString();

    if(onlineUsers.has(userId)){
        const existing = onlineUsers.get(userId);
        existing.count += 1;
    }else{
        onlineUsers.set(userId, {
            name : socket.user.name,
            count : 1
        })
    }

    console.log(onlineUsers);
    broadcastOnlineUsers();
    
    //console.log("User connected : ", socket.id);

    socket.on("joinRoom", (room) => {
        if(!canAccessRoom(room, userId)) return;

        socket.leave(socket.currentRoom);
        socket.join(room);
        socket.currentRoom = room;
    });

    socket.on("sendMessage", async(data) => {
        try {
            const message = data.message;

            if(!message || !message.trim()){
                return console.log("Message is empty...");
            }

            const savedMessage = await Message.create({
                room : socket.currentRoom,
                sender : socket.user.name,
                senderId : userId,
                message : message.trim()
            });

            // console.log("Message saved : ", savedMessage);

            io.to(socket.currentRoom).emit("receiveMessage", savedMessage);
        } catch (error) {
            console.log(error);
        }
    });

    socket.on("typing", () => {
        socket.to(socket.currentRoom).emit("userTyping", socket.user.name);
    });

    socket.on("stopTyping", () => {
        socket.to(socket.currentRoom).emit("userStoppedTyping", socket.user.name);
    });

    socket.on("disconnect", () => {

        if(onlineUsers.has(userId)){
            const existing = onlineUsers.get(userId);
            existing.count -= 1;

            if(existing.count <= 0){
                onlineUsers.delete(userId);
            }
        }

        socket.to(socket.currentRoom).emit("userStoppedTyping", socket.user.name);

        console.log(onlineUsers);
        broadcastOnlineUsers();

        //console.log("User disconnected : ", socket.id);
    });
});

async function startServer() {
    await connectDB();

    server.listen(process.env.PORT, () => {
        console.log("Server is running");
    })
};

startServer();
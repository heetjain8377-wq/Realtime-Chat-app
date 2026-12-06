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

const connectDB = require("./config/db");

const app = express();

const server = http.createServer(app)

app.use(express.json());
app.use(cors());

app.use("/api/messages", messageRoutes);
app.use("/api/auth", authRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        message: "OK"
    })
});

const io = new Server(server, {
    cors : {origin : "http://localhost:5173"}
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
})

io.on("connection", (socket) => {
    console.log("User connected : ", socket.id);

    socket.on("sendMessage", async(data) => {
        try {
            const message = data.message;

            if(!message || !message.trim()){
                return console.log("Both required");
            }

            const savedMessage = await Message.create({
                sender : socket.user.name,
                message : message.trim()
            });

            io.emit("receiveMessage", savedMessage);
        } catch (error) {
            console.log(error);
        }
    });

    socket.on("disconnect", () => {
        console.log("User disconnected : ", socket.id);
    });
});

async function startServer() {
    await connectDB();

    server.listen(process.env.PORT, () => {
        console.log("Server is running");
    })
};

startServer();
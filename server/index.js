require("dotenv").config();
const express = require("express");
const cors = require("cors");
const messageRoutes = require("./routes/messsageRoutes");

const connectDB = require("./config/db");

const app = express();

app.use(express.json());
app.use(cors());

app.use("/api/messages", messageRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        message : "OK"
    })
});

async function startServer(){
    await connectDB();

    app.listen(process.env.PORT, () => {
        console.log("Server is running");
    })
};

startServer();
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const app = express();

app.use(express.json());
app.use(cors());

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
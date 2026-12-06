import { useEffect } from "react";
import { useState } from "react"

const API_URL = "http://localhost:5000/api/messages/";

import { io } from "socket.io-client";
import Auth from "./Auth";
const socket = io("http://localhost:5000");

const App = () => {

  const [messages, setMessages] = useState([]);

  async function loadMessages() {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setMessages(data.messages);
    } catch (error) {
      console.log("Error loading messages", error);
    }
  }

  useEffect(() => {
    loadMessages();
  }, []);

  const [sender, setSender] = useState("");
  const [message, setMessage] = useState("");

  async function handleSend() {
    if (!sender.trim() || !message.trim()) return;
    socket.emit("sendMessage", {sender, message});
    setMessage("");

    // try {
    //   await fetch(API_URL, {
    //     method: "POST",
    //     headers: { "Content-Type": "application/json" },
    //     body: JSON.stringify({ sender, message })
    //   });

    //   setMessage("");
    //   loadMessages();
    // } catch (error) {
    //   console.log("Error sending message", error)
    // }
  }

  useEffect(() => {
    socket.on("receiveMessage", (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    return () => socket.off("receiveMessage");
  }, []);

  return (
    <div>
      <Auth onAuth={(token) => console.log("token :",token)}/>
      <h1>Chat App</h1>
      {messages.map((msg) => (
        <p key={msg._id}>
          <b>{msg.sender} :</b>{msg.message}
        </p>
      ))}

      <input
        type="text"
        placeholder="Enter Name"
        value={sender}
        onChange={(e) => setSender(e.target.value)}
      />

      <input
        type="text"
        placeholder="Type a message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />

      <button onClick={handleSend}>Send</button>
    </div>
  )
}

export default App

import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import Auth from "./Auth";

const API_URL = "http://localhost:5000/api/messages";

const socket = io("http://localhost:5000", { autoConnect: false });

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);

  function handleAuth(newToken) {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    socket.disconnect();
    setMessages([]);
    setToken(null);
    setOnlineUsers([]);
  }

  async function loadMessages() {
    try {
      const res = await fetch(API_URL, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      setMessages(data.messages);
    } catch (error) {
      console.log("Error loading messages", error);
    }
  }

  useEffect(() => {
    if (!token) return;

    loadMessages();

    socket.auth = { token };
    socket.connect();

    socket.on("receiveMessage", (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    socket.on("onlineUsers", (list) => {
      setOnlineUsers(list);
    })

    socket.on("connect_error", (err) => {
      if (err.message === "Authentication error") {
        handleLogout();
      }
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("connect_error");
      socket.off("onlineUsers");
      socket.disconnect();
    };
  }, [token]);

  function handleSend() {
    if (!message.trim()) return;
    socket.emit("sendMessage", { message });
    setMessage("");
  }

  if (!token) {
    return <Auth onAuth={handleAuth} />;
  }

  return (
    <div>
      <h1>Chat App</h1>
      <button onClick={handleLogout}>Logout</button>

      <h3>Online ({onlineUsers.length})</h3>
      {onlineUsers.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}

      {messages.map((msg) => (
        <p key={msg._id}>
          <b>{msg.sender}:</b> {msg.message}
        </p>
      ))}

      <input
        type="text"
        placeholder="Type a message..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <button onClick={handleSend}>Send</button>
    </div>
  );
};

export default App;
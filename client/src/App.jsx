import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import Auth from "./Auth";

const API_URL = "http://localhost:5000/api/messages";
const ROOMS = ["General", "Random", "Tech"];

const socket = io("http://localhost:5000", { autoConnect: false });

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [userTyping, setUserTyping] = useState([]);
  const [room, setRoom] = useState("General");

  const typingTimeout = useRef(null);
  const bottomRef = useRef(null);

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
    setUserTyping([]);
    setRoom("General");
  }

  async function loadMessages(roomName) {
    try {
      const res = await fetch(`${API_URL}?room=${roomName}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      setMessages(data.messages);
    } catch (error) {
      console.log("Error loading messages", error);
    }
  }

  function handleJoinRoom(roomName) {
    if (roomName === room) return;

    socket.emit("joinRoom", roomName);
    setRoom(roomName);
    setMessages([]);
    setUserTyping([]);
    loadMessages(roomName);
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!token) return;

    loadMessages("General");

    socket.auth = { token };
    socket.connect();

    socket.on("receiveMessage", (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    socket.on("onlineUsers", (list) => {
      setOnlineUsers(list);
    });

    socket.on("connect_error", (err) => {
      if (err.message === "Authentication error") {
        handleLogout();
      }
    });

    socket.on("userTyping", (name) => {
      setUserTyping((prev) => {
        if (prev.includes(name)) return prev;
        return [...prev, name];
      });
    });

    socket.on("userStoppedTyping", (name) => {
      setUserTyping((prev) => prev.filter((n) => n !== name));
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("connect_error");
      socket.off("onlineUsers");
      socket.off("userTyping");
      socket.off("userStoppedTyping");
      socket.disconnect();
    };
  }, [token]);

  function handleSend() {
    if (!message.trim()) return;
    clearTimeout(typingTimeout.current);
    socket.emit("sendMessage", { message });
    socket.emit("stopTyping");
    setMessage("");
  }

  function handleInputChange(e) {
    const value = e.target.value;
    setMessage(value);

    clearTimeout(typingTimeout.current);

    if (value.trim()) {
      socket.emit("typing");
      typingTimeout.current = setTimeout(() => {
        socket.emit("stopTyping");
      }, 1500);
    } else {
      socket.emit("stopTyping");
    }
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

      <div>
        {ROOMS.map((r) => (
          <button key={r} onClick={() => handleJoinRoom(r)}>
            {r === room ? `▶ ${r}` : r}
          </button>
        ))}
      </div>

      <h2># {room}</h2>

      {messages.map((msg) => (
        <p key={msg._id}>
          <b>{msg.sender}:</b> {msg.message}
        </p>
      ))}

      <div ref={bottomRef}></div>

      {userTyping.length > 0 && <p>{userTyping.join(", ")} is typing...</p>}

      <input
        type="text"
        placeholder="Type a message..."
        value={message}
        onChange={handleInputChange}
      />
      <button onClick={handleSend}>Send</button>
    </div>
  );
};

export default App;
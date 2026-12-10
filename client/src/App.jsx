import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import Auth from "./Auth";
import "./App.css";
import { API_URL, SOCKET_URL, CONTACT_URL } from "./config";

const ROOMS = ["General", "Random", "Tech"];

const socket = io(SOCKET_URL, { autoConnect: false });

// reads your user id from the middle part of the JWT (display only, the server never trusts this)
function getUserId(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).id;
  } catch {
    return null;
  }
}

// same name for both people, because the two ids are sorted first
function dmRoom(idA, idB) {
  return "dm:" + [idA, idB].sort().join(":");
}

function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [userTyping, setUserTyping] = useState([]);
  const [room, setRoom] = useState("General");
  const [roomLabel, setRoomLabel] = useState("General");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactPhone, setContactPhone] = useState("");
  const [contactError, setContactError] = useState("");

  const typingTimeout = useRef(null);
  const bottomRef = useRef(null);

  const myId = getUserId(token);
  const myName = onlineUsers.find((u) => u.id === myId)?.name;
  const isPrivate = room.startsWith("dm:");

  function toggleTheme() {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }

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
    setRoomLabel("General");
    setMenuOpen(false);
    setContacts([]);
    setContactPhone("");
    setContactError("");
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

  async function loadContacts() {
    try {
      const res = await fetch(CONTACT_URL, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      setContacts(data.contacts);
    } catch (error) {
      console.log("Error loading contacts", error);
    }
  }

  function handleJoinRoom(roomName, label = roomName) {
    setMenuOpen(false);
    if (roomName === room) return;

    socket.emit("joinRoom", roomName);
    setRoom(roomName);
    setRoomLabel(label);
    setMessages([]);
    setUserTyping([]);
    loadMessages(roomName);
  }

  function startPrivateChat(user) {
    handleJoinRoom(dmRoom(myId, user.id), user.name);
  }

  // theme: set on the <html> tag so the login screen gets it too
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if(contactError === "") return;

    const timer = setTimeout(() => {
      setContactError("");
    }, 4000);

    return () => clearTimeout(timer);
  },[contactError]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!token) return;

    loadMessages("General");
    loadContacts();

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

  async function handleAddContact(e) {
    e.preventDefault();
    setContactError("");

    try {
      const res = await fetch(CONTACT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone: contactPhone }),
      });

      const data = await res.json();

      if (!res.ok) {
        setContactError(data.message);
        return;
      }

      setContacts((prev) => [...prev, data]);
      setContactPhone("");
    } catch (error) {
      setContactError("Could not add contact");
    }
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
    return (
      <div className="auth-page">
        <button className="ghost theme-toggle" onClick={toggleTheme}>
          {theme === "light" ? "Dark" : "Light"}
        </button>
        <Auth onAuth={handleAuth} />
      </div>
    );
  }

  return (
    <div className="app">
      {menuOpen && (
        <div className="backdrop" onClick={() => setMenuOpen(false)}></div>
      )}

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <h1>Chat App</h1>
          <button className="ghost" onClick={toggleTheme}>
            {theme === "light" ? "Dark" : "Light"}
          </button>
        </div>

        <section>
          <h3 className="side-title">Rooms</h3>
          <div className="list">
            {ROOMS.map((r) => (
              <button
                key={r}
                className={`row ${r === room ? "active" : ""}`}
                onClick={() => handleJoinRoom(r)}
              >
                # {r}
              </button>
            ))}
          </div>
        </section>

        <section className="grow">
          <h3 className="side-title">Contacts ({contacts.length})</h3>

           <form className="add-contact" onSubmit={handleAddContact}>
            <input
              type="tel"
              inputMode="numeric"
              placeholder="Add by phone number"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
            <button type="submit" disabled={!contactPhone.trim()}>
              Add
            </button>
          </form>
          {contactError && <p className="form-error">{contactError}</p>}

          <div className="list">
            {contacts.length === 0 && (
              <p className="hint">No contacts yet. Add someone by their phone number.</p>
            )}

            {contacts.map((c) => {
              const isOnline = onlineUsers.some((u) => u.id === c.id);
              return (
                <button
                  key={c.id}
                  className={`row ${room === dmRoom(myId, c.id) ? "active" : ""}`}
                  onClick={() => startPrivateChat(c)}
                >
                  <span className={`dot ${isOnline ? "" : "offline"}`}></span>
                  {c.name}
                </button>
              );
            })}
          </div>
        </section>

        <button className="logout" onClick={handleLogout}>
          Log out
        </button>
      </aside>

      <main className="chat">
        <header className="chat-header">
          <button
            className="menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            ☰
          </button>
          <div>
            <h2>{isPrivate ? roomLabel : `# ${room}`}</h2>
            <p>{isPrivate ? "Private chat" : "Everyone in this room"}</p>
          </div>
        </header>

        <div className="messages">
          {messages.length === 0 && (
            <p className="empty">No messages yet. Say hello!</p>
          )}

          {messages.map((msg) => {
            // newer messages carry senderId; older ones fall back to the name
            const mine = msg.senderId ? msg.senderId === myId : msg.sender === myName;
            return (
              <div key={msg._id} className={`msg ${mine ? "mine" : "theirs"}`}>
                {!mine && <span className="msg-sender">{msg.sender}</span>}
                <div className="bubble">{msg.message}</div>
                <span className="msg-time">{formatTime(msg.createdAt)}</span>
              </div>
            );
          })}

          <div ref={bottomRef}></div>
        </div>

        <div className="typing">
          {userTyping.length > 0 && <span>{userTyping.join(", ")} is typing...</span>}
        </div>

        <form
          className="input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            placeholder={`Message ${isPrivate ? roomLabel : "#" + room}`}
            value={message}
            onChange={handleInputChange}
          />
          <button type="submit" disabled={!message.trim()}>
            Send
          </button>
        </form>
      </main>
    </div>
  );
};

export default App;
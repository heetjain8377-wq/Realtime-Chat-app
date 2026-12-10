# Realtime Chat App

A real-time chat app with login, chat rooms, private messages, typing indicators and a light/dark theme. Built with React, Node.js, Express, MongoDB and Socket.io.

**Live demo: [realtime-react-chat-app-hj.onrender.com](https://realtime-react-chat-app-hj.onrender.com/)**

> The server runs on a free plan and goes to sleep when idle, so the first load can take up to a minute. To try it, register two accounts in two different browsers (or one normal and one incognito window) and chat between them.

## Screenshots

| Light mode | Dark mode |
| --- | --- |
| ![Light mode](screenshots/chatapplight.jpg) | ![Dark mode](screenshots/chatappdark.jpg) |

**Mobile view**

<img src="screenshots/chatappmobile.jpg" alt="Mobile view" width="300">

## Features

- Register and log in with a secure password and a JWT token
- Real-time messaging with Socket.io, with no page refresh
- Three chat rooms (General, Random, Tech), each with its own saved message history
- Private one-to-one chat: click anyone in the online list
- Live online users list that updates when people join or leave
- "is typing..." indicator, shown only to the people in the same room
- Messages are saved in MongoDB and loaded when you open a room
- Auto-scroll to the newest message, and Enter to send
- Light and dark theme, remembered between visits
- Responsive layout, with a slide-in menu on phones

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React (Vite), plain CSS, socket.io-client |
| Backend | Node.js, Express, Socket.io |
| Database | MongoDB with Mongoose |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Hosting | Render (static site for the client, web service for the server) |

## How it works

- **Login:** the server checks the password (stored as a bcrypt hash) and returns a JWT. The client keeps it in `localStorage`.
- **Socket authentication:** the token is sent when the socket connects. A Socket.io middleware verifies it before the connection is allowed, and attaches the user to the socket.
- **The server decides who is sending:** the browser only sends the message text. The sender's name and id come from the verified token, so nobody can pretend to be someone else.
- **Rooms:** each socket joins one room at a time. Messages are saved with a `room` field and broadcast only to the sockets in that room.
- **Private chat:** a private chat is just a room whose name is built from the two user ids, sorted so both people get the same name (`dm:<idA>:<idB>`). One helper function checks who may join a room, and the same rule protects both the socket event and the REST route that loads history, so nobody can read someone else's private chat.
- **Online users:** the server keeps a Map of user id to connection count, so a person with two tabs open appears once, and goes offline only when the last tab closes.
- **Typing indicator:** the client emits a typing event while you type and a stop event after a short pause (a timer kept in a React ref). The server forwards it only to the other people in the room.

## Run it locally

You need Node.js and a MongoDB connection string (a free MongoDB Atlas cluster works).

```bash
git clone https://github.com/heetjain8377-wq/Realtime-Chat-app.git
cd Realtime-Chat-app
```

**Server**

```bash
cd server
npm install
```

Create `server/.env`:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_secret     //(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
CLIENT_URL=http://localhost:5173
```

```bash
npm run dev
```

**Client** (in a second terminal)

```bash
cd client
npm install
```

Create `client/.env` (see `client/.env.example`):

```
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev
```

Open `http://localhost:5173`.

## Deployment

- **Server:** Render Web Service, root directory `server`, start command `npm start`, with the environment variables above (use a new, long `JWT_SECRET` and set `CLIENT_URL` to the live client address).
- **Client:** Render Static Site, root directory `client`, build command `npm install && npm run build`, publish directory `dist`, with `VITE_API_URL` set to the live server address.

## What I want to add next

- File and image sharing
- Email OTP verification
- Audio and video calls
- Notifications when someone starts a private chat with you

## About me

Built by **Heet Jain**, a computer science student learning full-stack web development.

[GitHub](https://github.com/heetjain8377-wq) · [LinkedIn](https://www.linkedin.com/in/heet-jain-722b68374/)
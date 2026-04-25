import { createRequestHandler } from "@react-router/express";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const server = createServer(app);

// Initialize Socket.io and attach to global for access in loaders/actions
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
global.io = io;

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Handle static files from the build
app.use(express.static("build/client"));

// Handle all other requests with React Router
app.all(
  "*all",
  (req, res, next) => {
    // Skip /socket.io requests to let socket.io server handle them
    if (req.url.startsWith("/socket.io")) {
      return;
    }
    next();
  },
  createRequestHandler({
    build: await import("./build/server/index.js"),
  })
);

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

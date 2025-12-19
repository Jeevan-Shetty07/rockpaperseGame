const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let rooms = {};

function genRoomId() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

io.on("connection", socket => {

  socket.on("createRoom", ({ name, rounds }) => {
    const roomId = genRoomId();

    rooms[roomId] = {
      rounds: Number(rounds),
      round: 1,
      player1Id: socket.id,
      player2Id: null,
      players: {
        [socket.id]: { name, score: 0, choice: null }
      }
    };

    socket.join(roomId);
    socket.emit("roomCreated", { roomId });
  });

  socket.on("joinRoom", ({ roomId, name }) => {
    const room = rooms[roomId];
    if (!room || room.player2Id) return;

    room.player2Id = socket.id;
    room.players[socket.id] = { name, score: 0, choice: null };

    socket.join(roomId);
    io.to(roomId).emit("startGame", getState(room));
  });

  socket.on("choice", ({ roomId, choice }) => {
    const room = rooms[roomId];
    if (!room) return;

    room.players[socket.id].choice = choice;

    const p1 = room.players[room.player1Id];
    const p2 = room.players[room.player2Id];

    if (!p1.choice || !p2.choice) return;

    let winner = "Draw";

    if (
      (p1.choice === "rock" && p2.choice === "scissors") ||
      (p1.choice === "paper" && p2.choice === "rock") ||
      (p1.choice === "scissors" && p2.choice === "paper")
    ) {
      p1.score++;
      winner = p1.name;
    } else if (p1.choice !== p2.choice) {
      p2.score++;
      winner = p2.name;
    }

    io.to(roomId).emit("roundResult", {
      p1Move: emoji(p1.choice),
      p2Move: emoji(p2.choice),
      winner
    });

    p1.choice = null;
    p2.choice = null;

    setTimeout(() => {
      room.round++;

      if (room.round > room.rounds) {
        const final =
          p1.score === p2.score
            ? "🤝 Match Draw!"
            : p1.score > p2.score
            ? `🏆 ${p1.name} Wins the Match!`
            : `🏆 ${p2.name} Wins the Match!`;

        io.to(roomId).emit("gameOver", final);
      } else {
        io.to(roomId).emit("update", getState(room));
      }
    }, 1500);
  });

  socket.on("playAgain", roomId => {
    const room = rooms[roomId];
    if (!room) return;

    room.round = 1;
    Object.values(room.players).forEach(p => {
      p.score = 0;
      p.choice = null;
    });

    io.to(roomId).emit("startGame", getState(room));
  });
});

function emoji(c) {
  return c === "rock" ? "✊" : c === "paper" ? "📄" : "✂️";
}

function getState(room) {
  const p1 = room.players[room.player1Id];
  const p2 = room.players[room.player2Id];

  return {
    round: room.round,
    p1: p1.name,
    p2: p2.name,
    s1: p1.score,
    s2: p2.score
  };
}

server.listen(3000, () =>
  console.log("✅ Server running on http://localhost:3000")
);

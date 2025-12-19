const socket = io();
let roomId = "";

/* ================= DOM READY ================= */
document.addEventListener("DOMContentLoaded", () => {
  const createBtn = document.getElementById("createBtn");
  const showCreateBtn = document.querySelector("#mode button:nth-child(1)");
  const showJoinBtn = document.querySelector("#mode button:nth-child(2)");

  showCreateBtn.addEventListener("click", () => {
    mode.classList.add("hidden");
    create.classList.remove("hidden");
  });

  showJoinBtn.addEventListener("click", () => {
    mode.classList.add("hidden");
    join.classList.remove("hidden");
  });

  /* ---------- CREATE ROOM ---------- */
  createBtn.addEventListener("click", () => {
    const name = document.getElementById("name").value.trim();
    const rounds = document.getElementById("rounds").value.trim();

    if (!name || !rounds) {
      alert("Enter name and rounds");
      return;
    }

    socket.emit("createRoom", { name, rounds });

    create.classList.add("hidden");
    status.innerText = "Creating room...";
  });

  /* ---------- JOIN ROOM ---------- */
  document.getElementById("joinBtn").addEventListener("click", () => {
    roomId = roomJoin.value.trim().toUpperCase();
    const name = joinName.value.trim();

    if (!roomId || !name) {
      alert("Enter name and room ID");
      return;
    }

    socket.emit("joinRoom", { roomId, name });
    join.classList.add("hidden");
    status.innerText = "Joining room...";
  });
});

/* ================= SOCKET EVENTS ================= */

/* ROOM CREATED (CREATOR ONLY) */
socket.on("roomCreated", ({ roomId: id }) => {
  roomId = id;
  roomInfo.innerText = `Room ID: ${roomId}`;
  status.innerText = "Waiting for opponent...";
});

/* GAME START (BOTH PLAYERS) */
socket.on("startGame", (data) => {
  roomInfo.innerText = "";                // hide room id
  status.innerText = "Make your move!";
  game.classList.remove("hidden");
  arena.classList.add("hidden");
  again.classList.add("hidden");

  score.innerText = `${data.p1}: ${data.s1} | ${data.p2}: ${data.s2}`;
  roundText.innerText = `Round ${data.round}`;

  enableChoices(true);
});
// HARD RESET UI BLOCKERS
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("winnerOverlay")?.classList.add("hidden");
  document.getElementById("arena")?.classList.add("hidden");
  document.getElementById("countdown")?.classList.add("hidden");
});

/* ROUND RESULT (AFTER BOTH CHOOSE) */
socket.on("roundResult", (data) => {
  arena.classList.remove("hidden");

  p1Move.innerText = data.p1Move;
  p2Move.innerText = data.p2Move;

  status.innerText =
    data.winner === "Draw"
      ? "🤝 Round Draw!"
      : `🏆 ${data.winner} wins this round!`;

  enableChoices(false);
});

/* NEXT ROUND */
socket.on("update", (data) => {
  arena.classList.add("hidden");

  score.innerText = `${data.p1}: ${data.s1} | ${data.p2}: ${data.s2}`;
  roundText.innerText = `Round ${data.round}`;
  status.innerText = "Next round! Make your move";

  enableChoices(true);
});

/* GAME OVER */
socket.on("gameOver", (msg) => {
  const overlay = document.getElementById("winnerOverlay");
  const text = document.getElementById("winnerText");

  text.innerText = msg.replace("Wins the Match!", "").replace("🏆", "").trim();
  overlay.classList.remove("hidden");

  enableChoices(false);

  setTimeout(() => {
    overlay.classList.add("hidden");
    again.classList.remove("hidden");
  }, 3000);
});



/* ================= GAME ACTIONS ================= */

function play(choice) {
  enableChoices(false);
  status.innerText = "Waiting for opponent...";
  socket.emit("choice", { roomId, choice });
}

function playAgain() {
  arena.classList.add("hidden");
  again.classList.add("hidden");
  status.innerText = "";
  socket.emit("playAgain", roomId);
}


/* ================= HELPERS ================= */

function enableChoices(enable) {
  document.querySelectorAll(".choice").forEach(btn => {
    btn.disabled = !enable;
  });
}

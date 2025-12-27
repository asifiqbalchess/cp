import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import { Chess } from "chess.js";
import axios from "axios";

// ==================================
// 🧩 MongoDB Setup
// ==================================
const MONGO_URI = "mongodb://127.0.0.1:27017/chesspeak";

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ==================================
// ♟ Schema + Model
// ==================================
const gameSchema = new mongoose.Schema({
  gameId: { type: String, required: true, unique: true },
  moves: [String],
  fen: String,
  pgn: String,
  result: { type: String, default: "ongoing" },
  createdAt: { type: Date, default: Date.now },
});

const Game = mongoose.model("Game", gameSchema);

// ==================================
// 🚀 Express + Socket.io Setup
// ==================================
const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

const server = createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:3000", credentials: true },
});

// ==================================
// ⚡ Active Games (RAM)
// ==================================
const games = {};

// ==================================
// ⚡ Socket.io Logic
// ==================================
io.on("connection", (socket) => {
  console.log("⚡ Player connected:", socket.id);

  // ---------------------------
  // CREATE GAME
  // ---------------------------
  socket.on("createGame", async () => {
    try {
      const gameId = Math.random().toString(36).substring(2, 8);

      games[gameId] = { chess: new Chess(), moves: [] };

      socket.join(gameId);
      socket.emit("gameCreated", gameId);

      console.log(`New game created: ${gameId}`);

      await Game.create({
        gameId,
        moves: [],
        fen: "",
        pgn: "",
        result: "ongoing",
      });
    } catch (err) {
      console.error("❌ Error creating game:", err);
      socket.emit("error", "Failed to create game");
    }
  });

  // ---------------------------
  // JOIN GAME
  // ---------------------------
  socket.on("joinGame", async (gameId) => {
    try {
      let gameData = games[gameId];

      // If game not found in RAM → load from DB
      if (!gameData) {
        const dbGame = await Game.findOne({ gameId });

        if (!dbGame) {
          socket.emit("error", "Game not found");
          return;
        }

        const chess = new Chess();
        for (const mv of dbGame.moves) chess.move(mv);

        games[gameId] = {
          chess,
          moves: dbGame.moves,
        };

        gameData = games[gameId];
      }

      socket.join(gameId);

      socket.emit("joinedGame", gameId);
      io.to(gameId).emit("gameState", gameData.chess.fen());

      console.log(`Player joined game: ${gameId}`);
    } catch (err) {
      console.error("❌ Error joining game:", err);
    }
  });

  // ---------------------------
  // HANDLE MOVE
  // ---------------------------
  socket.on("move", async ({ gameId, move }) => {
    try {
      const gameData = games[gameId];
      if (!gameData) return;

      const { chess, moves } = gameData;

      const result = chess.move(move);
      if (!result) {
        socket.emit("invalidMove");
        return;
      }

      moves.push(move.san);

      io.to(gameId).emit("gameState", chess.fen());

      console.log(`Move in ${gameId}: ${move.san}`);

      await Game.updateOne(
        { gameId },
        { moves, fen: chess.fen(), pgn: chess.pgn() }
      );

      if (chess.isGameOver()) {
        const resultText = chess.isCheckmate()
          ? chess.turn() === "w"
            ? "Black wins by checkmate"
            : "White wins by checkmate"
          : "Draw";

        await Game.updateOne({ gameId }, { result: resultText });

        io.to(gameId).emit("gameOver", resultText);

        setTimeout(() => delete games[gameId], 1000);
      }
    } catch (err) {
      console.error("❌ Error processing move:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ Player disconnected:", socket.id);
  });
});

// ==================================
// 🌐 REST API Routes
// ==================================

// Fetch all games
app.get("/games", async (req, res) => {
  try {
    const games = await Game.find().sort({ createdAt: -1 });
    res.json(games);
  } catch (err) {
    console.error("❌ Error fetching games:", err);
    res.status(500).json({ error: "Failed to fetch games" });
  }
});

// Fetch single game by gameId (FIXED)
app.get("/games/:id", async (req, res) => {
  try {
    const game = await Game.findOne({ gameId: req.params.id });
    if (!game) return res.status(404).json({ error: "Game not found" });
    res.json(game);
  } catch (err) {
    console.error("❌ Error fetching game:", err);
    res.status(500).json({ error: "Failed to fetch game" });
  }
});

// Save manual game
app.post("/games", async (req, res) => {
  try {
    const { pgn, result, date } = req.body;

    const newGame = await Game.create({
      gameId: Math.random().toString(36).substring(2, 8),
      moves: [],
      fen: "",
      pgn,
      result,
      createdAt: date || new Date(),
    });

    res.json({ success: true, game: newGame });
  } catch (err) {
    console.error("❌ Error saving game:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Replay game
app.get("/replay/:id", async (req, res) => {
  try {
    const game = await Game.findOne({ gameId: req.params.id });

    if (!game) return res.status(404).json({ error: "Game not found" });

    const chess = new Chess();
    for (const move of game.moves) chess.move(move);

    res.json({
      gameId: game.gameId,
      pgn: chess.pgn(),
      moves: game.moves,
      result: game.result,
      finalFEN: chess.fen(),
    });
  } catch (err) {
    console.error("❌ Error replaying game:", err);
    res.status(500).json({ error: "Failed to load replay" });
  }
});

// Delete game
app.delete("/games/:gameId", async (req, res) => {
  try {
    const { gameId } = req.params;
    const deleted = await Game.findOneAndDelete({ gameId });

    if (!deleted) return res.status(404).json({ error: "Game not found" });

    res.json({ message: "Game deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Delete failed" });
  }
});

// Analysis (same as your logic)
app.get("/analyze/:id", async (req, res) => {
  try {
    const game = await Game.findOne({ gameId: req.params.id });

    if (!game) {
      return res.status(404).json({ error: "Game not found" });
    }

    if (!Array.isArray(game.moves)) game.moves = [];

    const chess = new Chess();
    const movesAnalysis = [];

    for (const move of game.moves) {
      try {
        chess.move(move);

        movesAnalysis.push({
          move,
          evaluation: parseFloat((Math.random() * 2 - 1).toFixed(2)),
        });
      } catch (error) {
        console.log("Invalid move:", move);
      }
    }

    res.json({
      gameId: game.gameId,
      pgn: game.pgn ?? "",
      result: game.result ?? "",
      moves: movesAnalysis,
    });
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: "Analysis failed" });
  }
});

// ==================================
// 🟢 Start Server
// ==================================
const PORT = 4000;
server.listen(PORT, () =>
  console.log(`✅ Server running on port ${PORT}`)
);

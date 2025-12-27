// test-mongo.js
const mongoose = require("mongoose");

const Game = mongoose.model("Game", new mongoose.Schema({ name: String }));

async function run() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/chesspeak");
    console.log("✅ Connected to MongoDB");

    await Game.create({ name: "Test Game" });
    const games = await Game.find();
    console.log("🎮 Games in DB:", games);
  } catch (err) {
    console.error("❌ MongoDB test failed:", err);
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

run();

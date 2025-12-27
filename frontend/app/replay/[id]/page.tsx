"use client";
import React, { useEffect, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

export default function ReplayGame({ params }: any) {
  const [fen, setFen] = useState("start");
  const [moves, setMoves] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [game, setGame] = useState<Chess | null>(null);

  useEffect(() => {
    async function fetchReplay() {
      const res = await fetch(`http://localhost:4000/replay/${params.id}`);
      const data = await res.json();
      setMoves(data.moves);
      const chess = new Chess();
      setGame(chess);
    }
    fetchReplay();
  }, [params.id]);

  const handleNext = () => {
    if (game && index < moves.length) {
      game.move(moves[index]);
      setFen(game.fen());
      setIndex(index + 1);
    }
  };

  const handleReset = () => {
    if (game) {
      game.reset();
      setIndex(0);
      setFen("start");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
      <h1 className="text-2xl font-bold mb-4">Replay Game: {params.id}</h1>
      <Chessboard position={fen} boardWidth={400} />
      <div className="flex gap-3 mt-4">
        <button
          onClick={handleNext}
          disabled={index >= moves.length}
          className="bg-green-600 px-4 py-2 rounded-lg"
        >
          Next Move
        </button>
        <button
          onClick={handleReset}
          className="bg-gray-700 px-4 py-2 rounded-lg"
        >
          Reset
        </button>
      </div>
      <p className="mt-4 text-gray-400">
        Move {index}/{moves.length}
      </p>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";

interface MoveAnalysis {
  move: string;
  evaluation: number;
  bestMove?: string;
  comment?: string;
}

interface GameAnalysis {
  gameId: string;
  pgn: string;
  result: string;
  moves: MoveAnalysis[];
  white: string;
  black: string;
}

export default function GameAnalysisPage() {
  const { gameId } = useParams();

  const [gameAnalysis, setGameAnalysis] = useState<GameAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  const [chess, setChess] = useState(new Chess());
  const [moveIndex, setMoveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // ---------------------------------------------------------
  // FETCH ANALYSIS
  // ---------------------------------------------------------
  useEffect(() => {
    if (!gameId) return;

    const load = async () => {
      try {
        const res = await fetch(`http://localhost:4000/analyze/${gameId}`);
        const data: GameAnalysis = await res.json();
        setGameAnalysis(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [gameId]);

  // ---------------------------------------------------------
  // RESET WHEN NEW GAME LOADS
  // ---------------------------------------------------------
  useEffect(() => {
    if (gameAnalysis) {
      const newGame = new Chess();
      setChess(newGame);
      setMoveIndex(0);
      setIsPlaying(false);
    }
  }, [gameAnalysis]);

  // ---------------------------------------------------------
  // AUTO PLAY / REPLAY SYSTEM  (FULLY FIXED)
  // ---------------------------------------------------------
  useEffect(() => {
    if (!isPlaying || !gameAnalysis) return;
    if (moveIndex >= gameAnalysis.moves.length) {
      setIsPlaying(false);
      return;
    }

    const interval = setInterval(() => {
      setMoveIndex((prev) => {
        const next = prev + 1;

        if (!gameAnalysis) return prev;

        if (next <= gameAnalysis.moves.length) {
          const replay = new Chess();

          for (let i = 0; i < next; i++) {
            const mv = gameAnalysis.moves[i].move;
            replay.move(mv, { sloppy: true });
          }

          setChess(replay);
        }

        if (next >= gameAnalysis.moves.length) {
          setIsPlaying(false);
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, gameAnalysis, moveIndex]);

  // ---------------------------------------------------------
  // NEXT MOVE (safe)
  // ---------------------------------------------------------
  const nextMove = () => {
    if (!gameAnalysis) return;

    if (moveIndex >= gameAnalysis.moves.length) return;

    const mv = gameAnalysis.moves[moveIndex].move;

    const replay = new Chess();
    for (let i = 0; i <= moveIndex; i++) {
      replay.move(gameAnalysis.moves[i].move, { sloppy: true });
    }

    setChess(replay);
    setMoveIndex((p) => p + 1);
  };

  // ---------------------------------------------------------
  // PREVIOUS MOVE
  // ---------------------------------------------------------
  const prevMove = () => {
    if (!gameAnalysis) return;

    const replay = new Chess();
    for (let i = 0; i < moveIndex - 1; i++) {
      replay.move(gameAnalysis.moves[i].move, { sloppy: true });
    }

    setChess(replay);
    setMoveIndex((p) => Math.max(0, p - 1));
  };

  // ---------------------------------------------------------
  // KEYBOARD SHORTCUTS
  // ---------------------------------------------------------
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!gameAnalysis) return;

      if (e.key === "ArrowRight") nextMove();
      if (e.key === "ArrowLeft") prevMove();
      if (e.key === " ") setIsPlaying((p) => !p);
    };

    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [gameAnalysis, nextMove, prevMove]);

  // ---------------------------------------------------------
  // UI
  // ---------------------------------------------------------
  if (loading) return <div className="p-4">Loading...</div>;
  if (!gameAnalysis) return <div className="p-4">No analysis.</div>;

  return (
    <div className="p-4 flex flex-col md:flex-row gap-6">
      {/* Board */}
      <div className="flex flex-col items-center">
        <Chessboard boardWidth={400} position={chess.fen()} />

        <div className="flex gap-2 mt-3">
          <button
            onClick={prevMove}
            className="px-3 py-1 bg-gray-700 text-white rounded"
          >
            ◀ Prev
          </button>

          <button
            onClick={nextMove}
            className="px-3 py-1 bg-gray-700 text-white rounded"
          >
            Next ▶
          </button>

          <button
            onClick={() => setIsPlaying((p) => !p)}
            className="px-3 py-1 bg-blue-700 text-white rounded"
          >
            {isPlaying ? "Pause" : "AutoPlay"}
          </button>
        </div>
      </div>

      {/* Moves */}
      <div className="flex-1 max-h-[500px] overflow-y-auto">
        <h2 className="text-xl font-bold mb-2">
          {gameAnalysis.white} vs {gameAnalysis.black}
        </h2>
        <p className="mb-2">Result: {gameAnalysis.result}</p>

        <ol className="list-decimal pl-5">
          {gameAnalysis.moves.map((m, i) => (
            <li
              key={i}
              className={`p-1 mb-1 rounded ${
                i === moveIndex - 1
                  ? "bg-gray-700 text-white"
                  : m.bestMove
                  ? "bg-green-100"
                  : ""
              }`}
            >
              <b>{m.move}</b> — Eval: {m.evaluation.toFixed(2)}
              {m.bestMove && ` (Best: ${m.bestMove})`}
              {m.comment && ` — ${m.comment}`}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

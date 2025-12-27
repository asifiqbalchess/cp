"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";

import Download from "../download";
import Analysis from "../analysis";
import ActionsBar from "../ActionsBar";

interface GameData {
  _id: string;
  gameId: string;
  moves: string[];
  pgn: string;
  result: string;
  createdAt: string;
}

export default function ReplayPage() {
  const [games, setGames] = useState<GameData[]>([]);
  const [selectedGame, setSelectedGame] = useState<GameData | null>(null);
  const [chess, setChess] = useState(new Chess());
  const [moveIndex, setMoveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const boardContainerRef = useRef<HTMLDivElement>(null);
  const [boardSize, setBoardSize] = useState(500);

  // Fetch games
  useEffect(() => {
    const fetchGames = async () => {
      try {
        const res = await fetch("http://localhost:4000/games");
        if (!res.ok) throw new Error("Failed to fetch games");
        const data = await res.json();
        setGames(data);
      } catch (err) {
        console.error("Failed to fetch games:", err);
      }
    };
    fetchGames();
  }, []);

  // Auto resize
  useEffect(() => {
    const resizeBoard = () => {
      if (boardContainerRef.current) {
        const width = boardContainerRef.current.offsetWidth * 0.9;
        const height = window.innerHeight * 0.7;
        setBoardSize(Math.min(width, height));
      }
    };
    resizeBoard();
    window.addEventListener("resize", resizeBoard);
    return () => window.removeEventListener("resize", resizeBoard);
  }, []);

  const startReplay = (game: GameData) => {
    setSelectedGame(game);
    setChess(new Chess());
    setMoveIndex(0);
    setIsPlaying(false);
  };

  const prevMove = useCallback(() => {
    if (!selectedGame || moveIndex === 0) return;
    const replayGame = new Chess();
    for (let i = 0; i < moveIndex - 1; i++) replayGame.move(selectedGame.moves[i]);
    setChess(replayGame);
    setMoveIndex(moveIndex - 1);
  }, [selectedGame, moveIndex]);

  const nextMove = useCallback(() => {
    if (!selectedGame || moveIndex >= selectedGame.moves.length) return;
    const replayGame = new Chess();
    for (let i = 0; i <= moveIndex; i++) replayGame.move(selectedGame.moves[i]);
    setChess(replayGame);
    setMoveIndex(moveIndex + 1);
  }, [selectedGame, moveIndex]);

  useEffect(() => {
    if (!isPlaying || !selectedGame) return;

    if (moveIndex >= selectedGame.moves.length) {
      setIsPlaying(false);
      return;
    }

    const interval = setInterval(() => {
      setMoveIndex((prev) => {
        const nextIndex = prev + 1;

        if (nextIndex <= selectedGame.moves.length) {
          const replayGame = new Chess();
          for (let i = 0; i < nextIndex; i++) replayGame.move(selectedGame.moves[i]);
          setChess(replayGame);
        }

        if (nextIndex >= selectedGame.moves.length) setIsPlaying(false);
        return nextIndex;
      });
    }, 800);

    return () => clearInterval(interval);
  }, [isPlaying, selectedGame, moveIndex]);

  const restartReplay = () => {
    if (!selectedGame) return;
    setChess(new Chess());
    setMoveIndex(0);
    setIsPlaying(false);
  };

  const closeReplay = () => {
    setSelectedGame(null);
    setChess(new Chess());
    setMoveIndex(0);
    setIsPlaying(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 flex flex-col items-center">

      {/* LIST VIEW */}
      {!selectedGame ? (
        <>
          <h1 className="text-2xl font-bold mb-6 text-green-400">♟ Saved Games</h1>

          <div className="w-full max-w-3xl overflow-x-auto border border-gray-700 rounded-lg">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-800">
                <tr>
                  <th className="px-4 py-2 text-left">Game ID</th>
                  <th className="px-4 py-2 text-left">Result</th>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Actions</th>
                </tr>
              </thead>

              <tbody>
                {games.map((g) => (
                  <tr key={g._id} className="border-t border-gray-700">
                    <td className="px-4 py-2">{g.gameId}</td>
                    <td className="px-4 py-2">{g.result}</td>
                    <td className="px-4 py-2">
                      {new Date(g.createdAt).toLocaleString()}
                    </td>

                    <td className="px-4 py-2 flex gap-2">

                      {/* ▶ Replay */}
                      <button
                        onClick={() => startReplay(g)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md"
                      >
                        Replay
                      </button>
                      {/* All-in-one */}
		    <ActionsBar
			  gameId={g.gameId}
			  pgn={g.pgn}
			  onDeleted={(deletedGameId: string) => 
		    setGames((prev) => prev.filter((x) => x.gameId !== deletedGameId))
		  }
/>

                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </>
      ) : (
        <>
          {/* REPLAY SCREEN */}

          <h2 className="text-xl font-semibold mb-2 text-green-400">
            🎞 Replay Game — {selectedGame.gameId}
          </h2>
          <p className="text-gray-400 mb-4">Result: {selectedGame.result}</p>

          <div
            ref={boardContainerRef}
            className="flex justify-center items-center w-full max-w-3xl aspect-square mb-4"
          >
            <Chessboard
              position={chess.fen()}
              boardWidth={boardSize}
              arePiecesDraggable={false}
              animationDuration={300}
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center space-x-3 mt-3 flex-wrap">
            <button
              onClick={prevMove}
              disabled={moveIndex === 0}
              className="bg-gray-700 px-3 py-2 rounded disabled:opacity-40"
            >
              ⏮ Prev
            </button>

            {!isPlaying ? (
              <button
                onClick={() => setIsPlaying(true)}
                className="bg-green-600 px-3 py-2 rounded"
              >
                ▶ Play
              </button>
            ) : (
              <button
                onClick={() => setIsPlaying(false)}
                className="bg-yellow-500 px-3 py-2 rounded"
              >
                ⏸ Pause
              </button>
            )}

            <button
              onClick={nextMove}
              disabled={moveIndex >= selectedGame.moves.length}
              className="bg-gray-700 px-3 py-2 rounded disabled:opacity-40"
            >
              ⏭ Next
            </button>

            <button
              onClick={restartReplay}
              className="bg-blue-600 px-3 py-2 rounded"
            >
              🔁 Review
            </button>

            <button
              onClick={closeReplay}
              className="bg-red-600 px-3 py-2 rounded"
            >
              ❌ Exit
            </button>
          </div>

          <p className="text-gray-400 mt-4 text-center">
            Move {moveIndex} / {selectedGame.moves.length}
          </p>
        </>
      )}
    </div>
  );
}

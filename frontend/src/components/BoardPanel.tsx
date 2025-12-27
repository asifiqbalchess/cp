"use client";
import React, { useState, useEffect, useRef } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

interface BoardPanelProps {
  socket: any;
  gameId: string;
  onPgnChange?: (pgn: string) => void;
}

export default function BoardPanel({ socket, gameId, onPgnChange }: BoardPanelProps) {
  const [game, setGame] = useState(new Chess());
  const [pgn, setPgn] = useState("");
  const [boardSize, setBoardSize] = useState(500);
  const pgnRef = useRef<HTMLDivElement>(null);
  const boardContainerRef = useRef<HTMLDivElement>(null);

  // Join game room explicitly on mount
  useEffect(() => {
    if (gameId) socket.emit("joinGame", gameId);
  }, [gameId]);

  // Responsive board sizing
  useEffect(() => {
    const updateBoardSize = () => {
      if (boardContainerRef.current) {
        const containerWidth = boardContainerRef.current.offsetWidth;
        const containerHeight = window.innerHeight * 0.75;
        const newSize = Math.min(containerWidth * 0.9, containerHeight, 650);
        setBoardSize(newSize);
      }
    };
    updateBoardSize();
    window.addEventListener("resize", updateBoardSize);
    return () => window.removeEventListener("resize", updateBoardSize);
  }, []);

  // Handle piece drop
  const onDrop = (source: string, target: string) => {
    const newGame = new Chess();
    newGame.loadPgn(game.pgn());
    const move = newGame.move({ from: source, to: target, promotion: "q" });
    if (!move) return false;

    setGame(newGame);
    const newPgn = newGame.pgn();
    setPgn(newPgn);
    onPgnChange?.(newPgn);

    // Emit move to server
    socket.emit("move", { gameId, move: { from: move.from, to: move.to, promotion: move.promotion || "q", san: move.san } });

    return true;
  };

  // Save game to backend when over
  useEffect(() => {
    if (game.isGameOver()) {
      const result = game.isCheckmate() ? (game.turn() === "w" ? "Black wins" : "White wins") : "Draw";
      fetch("http://localhost:4000/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pgn: game.pgn(), result, date: new Date().toISOString() }),
      })
        .then((res) => res.json())
        .then((data) => console.log("✅ Game saved:", data))
        .catch((err) => console.error("❌ Error saving game:", err));
    }
  }, [game]);

  // Scroll PGN panel automatically
  useEffect(() => {
    if (pgnRef.current) pgnRef.current.scrollTop = pgnRef.current.scrollHeight;
  }, [pgn]);

  // Format moves
  const moves = game.history();
  const fullMoves = [];
  for (let i = 0; i < moves.length; i += 2) fullMoves.push({ num: i / 2 + 1, white: moves[i], black: moves[i + 1] });

  return (
    <div className="flex flex-col lg:flex-row justify-center items-start gap-6 p-4 text-white w-full min-h-screen bg-[#0a0a0a] overflow-hidden">
      <div ref={boardContainerRef} className="flex flex-col items-center justify-center w-full lg:w-[65%] xl:w-[70%]">
        <Chessboard id="MainBoard" position={game.fen()} onPieceDrop={onDrop} boardWidth={boardSize} customBoardStyle={{ borderRadius: "10px", boxShadow: "0 0 18px rgba(0,0,0,0.6)" }} />
      </div>
      <div className="w-full lg:w-[30%] xl:w-[25%] bg-[#0b0d0f] border border-gray-800 rounded-lg p-4 max-h-[80vh] overflow-y-auto">
        <h2 className="text-green-400 font-semibold mb-3">Game Moves (PGN)</h2>
        <div ref={pgnRef} className="font-mono text-sm whitespace-pre-wrap break-words leading-relaxed space-y-1">
          {fullMoves.length > 0 ? fullMoves.map((move, i) => (
            <div key={i} className="flex items-center space-x-2">
              <span className="text-gray-400 w-6">{move.num}.</span>
              <span className="cursor-default px-2 py-1 rounded">{move.white}</span>
              {move.black && <span className="cursor-default px-2 py-1 rounded">{move.black}</span>}
            </div>
          )) : <div className="text-gray-400">No moves yet.</div>}
        </div>
      </div>
    </div>
  );
}

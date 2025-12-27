"use client";

import React, { useEffect, useState, useRef } from "react";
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
const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
const [chess] = useState(new Chess());
const [autoPlay, setAutoPlay] = useState(false);
const intervalRef = useRef<NodeJS.Timeout | null>(null);

// Fetch analysis
useEffect(() => {
if (!gameId) return;


const fetchAnalysis = async () => {
  try {
    const res = await fetch(`http://localhost:4000/analyze/${gameId}`);
    if (!res.ok) throw new Error("Failed to fetch analysis");
    const data: GameAnalysis = await res.json();
    setGameAnalysis(data);
  } catch (err) {
    console.error("Error fetching analysis:", err);
  } finally {
    setLoading(false);
  }
};

fetchAnalysis();


}, [gameId]);

// Reset board when a new game is loaded
useEffect(() => {
if (gameAnalysis) {
chess.reset();
setCurrentMoveIndex(0);
setAutoPlay(false);
if (intervalRef.current) clearInterval(intervalRef.current);
}
}, [gameAnalysis, chess]);

// Auto-play moves
useEffect(() => {
if (autoPlay && gameAnalysis) {
intervalRef.current = setInterval(() => {
setCurrentMoveIndex((prev) => {
if (prev >= gameAnalysis.moves.length) {
setAutoPlay(false);
return prev;
}
chess.move(gameAnalysis.moves[prev].move);
return prev + 1;
});
}, 1000); // 1 second per move
} else {
if (intervalRef.current) clearInterval(intervalRef.current);
}


return () => {
  if (intervalRef.current) clearInterval(intervalRef.current);
};


}, [autoPlay, gameAnalysis, chess]);

const handleNextMove = () => {
if (!gameAnalysis || currentMoveIndex >= gameAnalysis.moves.length) return;
chess.move(gameAnalysis.moves[currentMoveIndex].move);
setCurrentMoveIndex((prev) => prev + 1);
};

const handlePrevMove = () => {
if (!gameAnalysis) return;
chess.undo();
setCurrentMoveIndex((prev) => Math.max(prev - 1, 0));
};

if (loading) return <div className="p-4">Loading analysis...</div>;
if (!gameAnalysis) return <div className="p-4">Analysis not found.</div>;

return ( <div className="p-4 flex flex-col md:flex-row gap-6">
{/* Chessboard + controls */} <div className="flex flex-col items-center"> <Chessboard position={chess.fen()} boardWidth={400} /> <div className="flex gap-2 mt-2"> <button
         onClick={handlePrevMove}
         className="px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600"
       >
◀ Prev </button> <button
         onClick={handleNextMove}
         className="px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600"
       >
Next ▶ </button>
<button
onClick={() => setAutoPlay(!autoPlay)}
className="px-3 py-1 bg-blue-700 text-white rounded hover:bg-blue-600"
>
{autoPlay ? "Pause" : "Play All"} </button> </div> </div>


  {/* Move list */}
  <div className="flex-1 overflow-y-auto max-h-[500px]">
    <h2 className="text-xl font-bold mb-2">
      {gameAnalysis.white} vs {gameAnalysis.black}
    </h2>
    <p className="mb-2">Result: {gameAnalysis.result}</p>
    <ol className="list-decimal pl-5">
      {gameAnalysis.moves.map((m, i) => (
        <li
          key={i}
          className={`mb-1 p-1 rounded ${
            i === currentMoveIndex - 1 ? "bg-gray-700 text-white" : ""
          }`}
        >
          <span className="font-semibold">{m.move}</span> | Eval:{" "}
          {m.evaluation.toFixed(2)}
          {m.bestMove && ` (Best: ${m.bestMove})`}{" "}
          {m.comment && `- ${m.comment}`}
        </li>
      ))}
    </ol>
  </div>
</div>


);
}

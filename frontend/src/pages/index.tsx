"use client";

import React, { useState, useEffect } from "react";
import BoardPanel from "@/components/BoardPanel";
import io from "socket.io-client";

interface AnalysisMove {
  move: string;
  evaluation: number;
}

interface AnalysisData {
  evaluations: AnalysisMove[];
}

const socket = io("http://localhost:4000"); // Connect to backend Socket.io

export default function HomePage() {
  const [pgn, setPgn] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [gameOverText, setGameOverText] = useState("");
  const [gameId, setGameId] = useState<string>("");

  // Listen for socket events
  useEffect(() => {
    socket.on("analysisResult", (data: AnalysisData) => {
      console.log("📊 Analysis received:", data); // debug log
      setAnalysis(data);
    });

    socket.on("gameOver", (result: string) => {
      console.log("🏁 Game over:", result);
      setGameOverText(result);
    });

    socket.on("gameCreated", (id: string) => {
      console.log("🎮 Game created:", id);
      setGameId(id);
    });

    return () => {
      socket.off("analysisResult");
      socket.off("gameOver");
      socket.off("gameCreated");
    };
  }, []);

  // Create a new game on mount
  useEffect(() => {
    socket.emit("createGame");
  }, []);

  return (
    <div className="flex flex-col md:flex-row gap-4 p-4">
      {/* Board Section */}
      <div className="flex-1 flex flex-col items-center">
        {gameId ? (
          <BoardPanel socket={socket} gameId={gameId} onPgnChange={setPgn} />
        ) : (
          <div>Loading game...</div>
        )}
        {gameOverText && (
          <div className="mt-2 p-2 bg-red-100 text-red-700 rounded">
            Game Over: {gameOverText}
          </div>
        )}
      </div>

      {/* Analysis Section */}
      <div className="flex-1">
        {analysis ? (
          <div className="p-4 border rounded bg-gray-50">
            <h2 className="text-xl font-semibold mb-2">Game Analysis</h2>
            <table className="w-full border border-gray-300">
              <thead>
                <tr>
                  <th className="border px-2 py-1">Move</th>
                  <th className="border px-2 py-1">Evaluation (Pawns)</th>
                </tr>
              </thead>
              <tbody>
                {analysis.evaluations.map((r, i) => (
                  <tr key={i}>
                    <td className="border px-2 py-1">{r.move}</td>
                    <td className="border px-2 py-1">{r.evaluation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 text-gray-500 border rounded bg-gray-50">
            Analysis will appear here after the game ends.
          </div>
        )}
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";

export default function EnginePanel({
  fen,
  depth = 15,
}: {
  fen: string;
  depth?: number;
}) {
  const [bestMove, setBestMove] = useState("");
  const [evalScore, setEvalScore] = useState<number | null>(null);

  useEffect(() => {
    // Use public path for worker
    const worker = new Worker("/stockfish/stockfish.worker.js");

    worker.onmessage = (event) => {
      const line = event.data as string;
      if (line.startsWith("bestmove")) {
        setBestMove(line.split(" ")[1]);
      }
      if (line.includes("score cp")) {
        const match = line.match(/score cp (-?\d+)/);
        if (match) setEvalScore(parseInt(match[1], 10) / 100);
      }
    };

    worker.postMessage("uci");
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${depth}`);

    return () => worker.terminate();
  }, [fen, depth]);

  return (
    <div className="p-2 text-sm text-left text-white">
      <div>Best Move: {bestMove || "thinking..."}</div>
      <div>Eval: {evalScore !== null ? evalScore : "—"}</div>
    </div>
  );
}

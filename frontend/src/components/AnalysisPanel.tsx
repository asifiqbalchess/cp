"use client";
import React from "react";

export default function AnalysisPanel({ pgn }: { pgn: string }) {
  return (
    <div className="bg-[#0b0d0f] rounded-lg p-4 border border-gray-800 h-full flex flex-col">
      <h2 className="text-xl font-semibold text-green-300 mb-3">
        Game Moves (PGN)
      </h2>

      <div className="flex-1 overflow-y-auto bg-gray-900 rounded-lg p-3 border border-gray-700 text-sm leading-relaxed font-mono whitespace-pre-wrap">
        {pgn ? pgn : "No moves yet..."}
      </div>
    </div>
  );
}

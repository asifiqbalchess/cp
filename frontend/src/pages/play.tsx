"use client";
import React from "react";
import BoardPanel from "@/components/BoardPanel";

export default function PlayPage() {
  return (
    <div className="w-full flex justify-center items-center gap-8 p-4">
      {/* Main Board Section */}
      <div className="bg-[#111827] p-4 rounded-2xl shadow-xl border border-gray-700">
        <BoardPanel />
      </div>

      {/* Sidebar Info Section */}
      <div className="w-80 flex flex-col gap-4">
        {/* Player Panels */}
        <div className="bg-[#1a1f2b] rounded-xl p-4 shadow-lg flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src="/avatars/white.png"
              alt="White Player"
              className="w-8 h-8 rounded-full"
            />
            <div>
              <h2 className="font-semibold text-gray-100">You</h2>
              <p className="text-sm text-gray-400">1200 Elo</p>
            </div>
          </div>
          <p className="text-green-400 font-bold">05:00</p>
        </div>

        <div className="bg-[#1a1f2b] rounded-xl p-4 shadow-lg flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img
              src="/avatars/black.png"
              alt="Opponent"
              className="w-8 h-8 rounded-full"
            />
            <div>
              <h2 className="font-semibold text-gray-100">Opponent</h2>
              <p className="text-sm text-gray-400">1180 Elo</p>
            </div>
          </div>
          <p className="text-red-400 font-bold">05:00</p>
        </div>

        {/* Eval Bar */}
        <div className="bg-[#0d111a] rounded-lg h-96 relative overflow-hidden border border-gray-700">
          <div
            className="absolute bottom-0 left-0 w-full bg-green-400 transition-all duration-500"
            style={{ height: "52%" }}
          />
          <p className="absolute top-2 left-2 text-xs text-gray-400">+0.32</p>
        </div>

        {/* Move List */}
        <div className="bg-[#111827] rounded-xl p-4 text-sm text-gray-300 h-64 overflow-y-auto border border-gray-700">
          <h3 className="text-green-400 font-bold mb-2">Move List</h3>
          <ol className="list-decimal list-inside space-y-1">
            <li>e4 e5</li>
            <li>Nf3 Nc6</li>
            <li>Bb5 a6</li>
            <li>Ba4 Nf6</li>
            <li>O-O Be7</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

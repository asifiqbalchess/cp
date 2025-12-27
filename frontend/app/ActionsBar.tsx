"use client";

import React, { useState } from "react";

interface ActionsBarProps {
  gameId: string; // DB gameId
  did: string; // DB _id
  pgn: string;
  onDeleted: () => void;
}

export default function ActionsBar({ gameId , pgn, onDeleted }: ActionsBarProps) {
  const [loading, setLoading] = useState(false);

  // 🗑 DELETE GAME from DB
  const handleDelete = async () => {
    const ok = confirm("Are you sure you want to delete this game?");
    if (!ok) return;

    try {
      const res = await fetch(`http://localhost:4000/games/${gameId}`, {
        method: "DELETE",
      });

      if (res.status === 404) {
        alert("This game was not found (already deleted).");
        onDeleted(gameId);
        return;
      }

      if (!res.ok) throw new Error("Delete failed");

      alert("Game deleted successfully!");
      onDeleted(gameId);
    } catch (err: any) {
      console.error("Delete error:", err.message);
      alert(`Delete failed: ${err.message}`);
    }
  };

  // 📥 DOWNLOAD PGN
  const handleDownload = () => {
    const blob = new Blob([pgn], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `game-${gameId}.pgn`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // 📊 ANALYSIS (Redirect to analysis page)
  const handleAnalysis = async () => {
    if (!pgn || pgn.trim().length < 5) {
      alert("PGN is empty — cannot analyze this game.");
      return;
    }

    // simply redirect to analysis page
    window.location.href = `/analysis/${gameId}`;
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={handleDownload}
        className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded-md"
      >
        ⬇ Download
      </button>

      <button
        onClick={handleAnalysis}
        className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded-md"
      >
        📊 Analysis
      </button>

      <button
        onClick={handleDelete}
        className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded-md"
      >
        ❌ Delete
      </button>
    </div>
  );
}

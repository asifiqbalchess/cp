"use client";

export default function Download({ gameId }: { gameId: string }) {
  const handleDownload = async () => {
    try {
      const res = await fetch(`http://localhost:4000/games/${gameId}/download`);
      if (!res.ok) throw new Error("Failed to download game");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `${gameId}.pgn`;
      a.click();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Download failed");
    }
  };

  return (
    <button
      onClick={handleDownload}
      className="bg-purple-600 hover:bg-purple-700 px-3 py-1 rounded-md"
    >
      Download
    </button>
  );
}

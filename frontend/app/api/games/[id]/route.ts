import { NextResponse } from "next/server";

// Mock: replace this with your database logic
let savedGames: any[] = []; // Example, ideally fetch from DB

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const { id } = params;
  savedGames = savedGames.filter(game => game.id !== id);
  return NextResponse.json({ message: "Deleted successfully" });
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Backend se game data fetch
    const res = await fetch(`http://localhost:4000/replay/${id}`);
    if (!res.ok) return NextResponse.json({ error: "Game not found" }, { status: 404 });

    const data = await res.json();

    // Agar PGN missing ho to error
    if (!data.pgn) {
      return NextResponse.json({ error: "PGN not available" }, { status: 404 });
    }

    return new NextResponse(data.pgn, {
      headers: {
        "Content-Type": "text/plain",
        "Content-Disposition": `attachment; filename="${id}.pgn"`,
      },
    });
  } catch (err) {
    console.error("Download API Error:", err);
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}
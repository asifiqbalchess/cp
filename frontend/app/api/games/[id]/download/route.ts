import { NextResponse } from "next/server";
import { connectDB } from "@/db/db";
import GameModel from "@/models/GameModel";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const game = await GameModel.findOne({ gameId: params.id });

    if (!game) {
      return NextResponse.json(
        { error: "Game not found" },
        { status: 404 }
      );
    }

    return new NextResponse(game.pgn, {
      headers: {
        "Content-Type": "text/plain",
        "Content-Disposition": `attachment; filename="${game.name}.pgn"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}

// app/api/analyze/route.ts
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "No ID provided" }, { status: 400 });

  // Here, fetch analysis from your backend database
  // Example dummy data:
  const analysis = {
    moves: ["e4", "e5", "Nf3", "Nc6"],
    evaluation: "+0.3",
  };

  return NextResponse.json(analysis);
}

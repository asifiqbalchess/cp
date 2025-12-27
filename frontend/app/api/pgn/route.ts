import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const file = searchParams.get("file");

  if (!file) {
    return NextResponse.json({ error: "Missing file param" }, { status: 400 });
  }

  // Read from frontend/public/pgn folder
  const filePath = path.join(process.cwd(), "public", "pgn", file);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const pgn = fs.readFileSync(filePath, "utf8");

  return NextResponse.json({ pgn });
}

// app/api/analyze/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

type EvalItem = { move: string; score: number; best?: string };

// helper to run Stockfish for a move
async function evaluateMoves(pgn: string, depth = 15): Promise<EvalItem[]> {
  const chess = new Chess();
  chess.loadPgn(pgn);

  const moves = chess.history();
  const results: EvalItem[] = [];

  // start Stockfish process
  return new Promise((resolve, reject) => {
    const sfPath = path.join(process.cwd(), 'D:/ChessPeak/stockfish/stockfish-windows-x86-64-sse41-popcnt.exe'); // path to stockfish executable
    if (!fs.existsSync(sfPath)) return reject(new Error('Stockfish executable not found'));

    const engine = spawn(sfPath);

    engine.stderr.on('data', (data) => console.error('SF ERR:', data.toString()));
    engine.on('exit', (code) => {
      if (code !== 0) console.warn('Stockfish exited with code', code);
    });

    let moveIndex = 0;
    let currentChess = new Chess();
    let buffer = '';

    engine.stdout.on('data', (data) => {
      const text = data.toString();
      buffer += text;

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      lines.forEach(line => {
        if (line.startsWith('info depth')) {
          const match = line.match(/score cp (-?\d+)/);
          if (match) {
            const score = parseInt(match[1]);
            results[moveIndex] = { ...results[moveIndex], score };
          }
        }
        if (line.startsWith('bestmove')) {
          const best = line.split(' ')[1];
          results[moveIndex] = { ...results[moveIndex], best };
          moveIndex++;
          if (moveIndex >= moves.length) {
            engine.kill();
            resolve(results);
          } else {
            try { currentChess.move(moves[moveIndex]); } catch {}
            engine.stdin.write(`position fen ${currentChess.fen()}\ngo depth ${depth}\n`);
          }
        }
      });
    });

    // start first move
    if (moves.length > 0) {
      currentChess.move(moves[0]);
      results.push({ move: moves[0], score: 0 });
      engine.stdin.write(`position fen ${chess.fen()}\ngo depth ${depth}\n`);
    } else {
      engine.kill();
      resolve([]);
    }
  });
}

export async function GET(req: NextRequest) {
  const file = req.nextUrl.searchParams.get('file');
  if (!file) return NextResponse.json({ error: 'file query missing' }, { status: 400 });

  const pgnPath = path.join(process.cwd(), 'frontend', 'public', 'pgn', file);
  if (!fs.existsSync(pgnPath)) return NextResponse.json({ error: 'PGN file not found' }, { status: 404 });

  const pgn = fs.readFileSync(pgnPath, 'utf-8');

  try {
    const evaluations = await evaluateMoves(pgn, 15); // depth=15
    return NextResponse.json({ evaluations });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

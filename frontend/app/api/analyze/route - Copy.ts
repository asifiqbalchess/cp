import { NextRequest, NextResponse } from 'next/server';
import { Chess } from 'chess.js';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import pgnParser from '@mliebelt/pgn-parser';

const STOCKFISH_PATH = path.resolve('D:/ChessPeak/stockfish/stockfish-windows-x86-64-sse41-popcnt.exe');

function classifyMove(score: number) {
if (score <= 50 && score >= -50) return 'best';
if ((score > 50 && score <= 100) || (score < -50 && score >= -100)) return 'inaccuracy';
if ((score > 100 && score <= 200) || (score < -100 && score >= -200)) return 'mistake';
return 'blunder';
}

async function evaluateMovesWithStockfish(moves: string[], depth = 15) {
return new Promise<{ move: string; score: number }[]>(resolve => {
const engine = spawn(STOCKFISH_PATH);
const evaluations: { move: string; score: number }[] = [];
const chess = new Chess();
let currentMoveIndex = 0;


engine.stdout.on('data', data => {
  const lines = data.toString().split('\n');
  lines.forEach(line => {
    line = line.trim();
    if (line.startsWith('info depth')) {
      const scoreMatch = line.match(/score cp (-?\d+)/);
      if (scoreMatch && currentMoveIndex > 0) {
        evaluations[currentMoveIndex - 1] = {
          move: moves[currentMoveIndex - 1],
          score: parseInt(scoreMatch[1], 10),
        };
      }
    }
  });
});

engine.on('exit', () => resolve(evaluations));

engine.stdin.write('uci\nisready\nucinewgame\n');

function evalNextMove() {
  if (currentMoveIndex >= moves.length) {
    engine.stdin.write('quit\n');
    return;
  }
  chess.move(moves[currentMoveIndex], { sloppy: true });
  engine.stdin.write(`position startpos moves ${chess.history().join(' ')}\n`);
  engine.stdin.write(`go depth ${depth}\n`);
  currentMoveIndex++;
  setTimeout(evalNextMove, 150);
}

evalNextMove();


});
}

export async function GET(req: NextRequest) {
const file = req.nextUrl.searchParams.get('file');
if (!file) return NextResponse.json({ error: 'Missing file query' }, { status: 400 });

const pgnPath = path.resolve('D:/ChessPeak/frontend/pgn/', file);
if (!fs.existsSync(pgnPath)) return NextResponse.json({ error: 'PGN file not found' }, { status: 404 });

const rawPgn = fs.readFileSync(pgnPath, 'utf8');
const normalized = rawPgn.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
const parsed = pgnParser.parse(normalized);

if (!parsed || parsed.length === 0) return NextResponse.json({ error: 'Failed to parse PGN' }, { status: 500 });

const moves = parsed[0].moves.map(m => m.notation.notation);
const evaluations = await evaluateMovesWithStockfish(moves, 15);

const headers = parsed[0].tags || {};
const result = headers.Result || '';

return NextResponse.json({ moves, evaluations, headers, result });
}

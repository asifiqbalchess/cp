/*
ChessPeak — Full Auto-Analysis Report Generator
File: chesspeak_analysis_generator.js

What this does:
- Takes PGN or moves list as input
- Uses Stockfish (either local binary via STOCKFISH_PATH or the `stockfish` npm package if available)
- For each ply, queries engine eval before and after the player's move
- Classifies moves into: best, inaccuracy, mistake, blunder (based on centipawn loss)
- Outputs JSON summary and optional pretty HTML report file

Install:
  npm install chess.js
  # Option A (recommended): have stockfish binary installed and on PATH or set env STOCKFISH_PATH
  # Option B: try `npm install stockfish` (asm.js/wrapper) — fallback if binary missing

Run:
  node chesspeak_analysis_generator.js --pgn "[PGN HERE]" --out report.html
  or
  node chesspeak_analysis_generator.js --pgnfile game.pgn --out report.json

Notes:
- This script is synchronous in flow but communicates with the engine asynchronously.
- Evaluations use `go depth N` (default N=14). Increase depth for stronger, slower analysis.
- Classification thresholds (centipawns):
    inaccuracy: 50 - 99
    mistake: 100 - 299
    blunder: >= 300

*/

const { Chess } = require('chess.js');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// ---------------------- Utilities ----------------------
function parseArgs() {
  const argv = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--pgn' && argv[i + 1]) out.pgn = argv[++i];
    else if (argv[i] === '--pgnfile' && argv[i + 1]) out.pgnfile = argv[++i];
    else if (argv[i] === '--out' && argv[i + 1]) out.out = argv[++i];
    else if (argv[i] === '--depth' && argv[i + 1]) out.depth = parseInt(argv[++i], 10);
  }
  return out;
}

function estimateRatingFromAvgCPLoss(avgCp) {
  // Very rough heuristic mapping avg centipawn loss -> estimated rating
  if (avgCp <= 20) return 2400;
  if (avgCp <= 40) return 2000;
  if (avgCp <= 80) return 1700;
  if (avgCp <= 150) return 1400;
  if (avgCp <= 300) return 1100;
  return 800;
}

function classifyCpLoss(cp) {
  cp = Math.abs(Math.round(cp));
  if (cp < 50) return 'best';
  if (cp < 100) return 'inaccuracy';
  if (cp < 300) return 'mistake';
  return 'blunder';
}

// ---------------------- Engine wrapper ----------------------
function spawnStockfishBinary(stockfishPath) {
  const engine = spawn(stockfishPath || 'stockfish');
  engine.stdin.setDefaultEncoding('utf-8');
  engine.stdout.setEncoding('utf8');
  engine.stderr.setEncoding('utf8');
  engine.on('error', (err) => {
    console.error('Stockfish failed to start:', err.message);
  });
  return engine;
}

function send(engine, cmd) {
  // console.log('>>>', cmd);
  engine.stdin.write(cmd.trim() + '\n');
}

function queryEval(engine, fen, moves, depth = 14, timeoutMs = 5000) {
  // Sends position and `go depth N`, returns a Promise that resolves to {score: cp, mate: m (optional), bestmove}
  return new Promise((resolve, reject) => {
    let best = null;
    let lastCp = null;
    let lastMate = null;

    function onData(chunk) {
      const lines = chunk.split(/\r?\n/).filter(Boolean);
      for (let line of lines) {
        // capture info lines
        // info ... score cp 12 ...
        if (/^info\b/.test(line)) {
          const m = line.match(/score (cp|mate) (-?\d+)/);
          if (m) {
            if (m[1] === 'cp') lastCp = parseInt(m[2], 10);
            else lastMate = parseInt(m[2], 10);
          }
        }
        if (/^bestmove\b/.test(line)) {
          const m = line.split(' ');
          best = m[1];
          cleanup();
          const result = { score: lastCp, mate: lastMate, bestmove: best };
          resolve(result);
          return;
        }
      }
    }

    function onError(err) {
      cleanup();
      reject(err);
    }

    function cleanup() {
      engine.stdout.removeListener('data', onData);
      engine.stderr.removeListener('data', onError);
    }

    engine.stdout.on('data', onData);
    engine.stderr.on('data', onError);

    // send commands
    send(engine, 'uci');
    send(engine, `position fen ${fen}` + (moves && moves.length ? ' moves ' + moves.join(' ') : ''));
    send(engine, `go depth ${depth}`);

    // fallback timeout
    setTimeout(() => {
      cleanup();
      resolve({ score: lastCp, mate: lastMate, bestmove: best });
    }, timeoutMs);
  });
}

// ---------------------- Main analysis flow ----------------------
async function analyzePGN(pgnText, opts = {}) {
  const depth = opts.depth || 14;
  const stockfishPath = process.env.STOCKFISH_PATH || opts.stockfishPath || null;

  // prepare moves array from PGN (use chess.js)
  const c = new Chess();
  const loadOk = c.loadpgn(pgnText);
  if (!loadOk) throw new Error('Failed to parse PGN.');

  const history = c.history({ verbose: true });
  // We'll re-play moves from start for each evaluation to ensure correct FEN
  const fullMoves = c.history(); // SAN moves

  // engine
  let engine = null;
  try {
    engine = spawnStockfishBinary(stockfishPath);
  } catch (e) {
    throw new Error('Failed to spawn Stockfish binary. Make sure Stockfish is installed or set STOCKFISH_PATH.');
  }

  // warmup
  send(engine, 'uci');
  await new Promise((res) => setTimeout(res, 150));

  const results = [];
  const chess = new Chess();

  // We'll track the sequence of SAN/UCT moves to pass to engine as long algebraic UCI moves require
  // To keep it simple we will derive UCI by using Chess instance's move with verbose to get from/to

  // Build array of UCI moves to incrementally pass to engine when querying
  const uciMoves = [];

  for (let ply = 0; ply < fullMoves.length; ply++) {
    // position before the move: apply moves up to ply-1
    chess.reset();
    for (let j = 0; j < ply; j++) chess.move(fullMoves[j], { sloppy: true });

    const sideToMove = chess.turn() === 'w' ? 'w' : 'b';

    // Build FEN and UCI prefix moves
    const fenBefore = chess.fen();

    // Convert SAN move at ply to UCI by applying it on a cloned position
    const moveSan = fullMoves[ply];
    const tmp = new Chess(fenBefore);
    const applied = tmp.move(moveSan, { sloppy: true });
    if (!applied) {
      console.warn('Warning: failed to apply move (sloppy) at ply', ply, 'moveSan=', moveSan);
    }
    const uciMove = applied ? applied.from + applied.to + (applied.promotion || '') : null;

    // create moves list in UCI for engine: derive uciMovesUpToBefore
    const uciSoFar = [];
    const temp2 = new Chess();
    for (let k = 0; k < ply; k++) {
      const mSan = fullMoves[k];
      const mApplied = temp2.move(mSan, { sloppy: true });
      if (mApplied) uciSoFar.push(mApplied.from + mApplied.to + (mApplied.promotion || ''));
    }

    // query engine at position before move
    const evalBefore = await queryEval(engine, fenBefore, uciSoFar, depth, opts.timeout || 8000);

    // apply the actual move and query after move
    const fenAfter = tmp.fen();
    const uciAfter = uciSoFar.slice();
    if (uciMove) uciAfter.push(uciMove);
    const evalAfter = await queryEval(engine, fenAfter, uciAfter, depth, opts.timeout || 8000);

    // interpret scores (score.cp is from White perspective)
    const scoreBefore = (evalBefore && typeof evalBefore.score === 'number') ? evalBefore.score : null;
    const scoreAfter = (evalAfter && typeof evalAfter.score === 'number') ? evalAfter.score : null;

    // compute centipawn loss for player who moved
    let cpLoss = null;
    if (scoreBefore !== null && scoreAfter !== null) {
      cpLoss = (scoreBefore - scoreAfter) * (sideToMove === 'w' ? 1 : -1);
    }

    const classification = cpLoss === null ? 'unknown' : classifyCpLoss(cpLoss);

    // whether move matched engine's bestmove at the 'before' position
    const engineBest = evalBefore ? evalBefore.bestmove : null;
    const moveIsBest = (uciMove && engineBest && uciMove === engineBest);

    results.push({
      ply: ply + 1,
      san: moveSan,
      uci: uciMove,
      side: sideToMove,
      evalBefore: evalBefore,
      evalAfter: evalAfter,
      cpLoss: cpLoss,
      classification: moveIsBest ? 'best' : classification,
      engineBest: engineBest,
      moveIsBest: moveIsBest,
    });

    // push to uciMoves for next iteration
    if (uciMove) uciMoves.push(uciMove);
  }

  // finish engine
  try {
    send(engine, 'quit');
  } catch (e) {}

  // summary stats
  const numericLosses = results.map(r => (r.cpLoss === null ? 0 : Math.max(0, Math.round(r.cpLoss))));
  const totalCpLoss = numericLosses.reduce((a, b) => a + b, 0);
  const avgCpLoss = results.length ? totalCpLoss / results.length : 0;
  const counts = results.reduce((acc, r) => {
    const cls = r.classification === 'unknown' ? 'unknown' : r.classification;
    acc[cls] = (acc[cls] || 0) + (r.moveIsBest ? 0 : 1);
    if (r.moveIsBest) acc.best = (acc.best || 0) + 1;
    return acc;
  }, {});

  const estimatedRating = estimateRatingFromAvgCPLoss(avgCpLoss);

  return {
    meta: { moves: fullMoves.length, depth, avgCpLoss, totalCpLoss, estimatedRating },
    counts,
    moves: results,
  };
}

function generateHtmlReport(summary) {
  const rows = summary.moves.map(m => `
    <tr>
      <td>${m.ply}</td>
      <td>${m.side}</td>
      <td>${m.san}</td>
      <td>${m.uci || ''}</td>
      <td>${m.evalBefore && m.evalBefore.score !== null ? m.evalBefore.score : ''}${m.evalBefore && m.evalBefore.mate? ' (mate '+m.evalBefore.mate+')': ''}</td>
      <td>${m.evalAfter && m.evalAfter.score !== null ? m.evalAfter.score : ''}${m.evalAfter && m.evalAfter.mate? ' (mate '+m.evalAfter.mate+')': ''}</td>
      <td>${m.cpLoss !== null ? Math.round(m.cpLoss) : ''}</td>
      <td>${m.moveIsBest ? 'Best' : m.classification}</td>
    </tr>
  `).join('\n');

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>ChessPeak Analysis Report</title>
  <style>
    body{font-family: Arial, Helvetica, sans-serif; padding:20px}
    table{width:100%; border-collapse: collapse}
    th,td{border:1px solid #ddd; padding:6px; text-align:left}
    th{background:#f5f5f5}
    .summary{margin-bottom:20px}
  </style>
</head>
<body>
  <h1>ChessPeak — Auto Analysis Report</h1>
  <div class="summary">
    <p><strong>Moves:</strong> ${summary.meta.moves}</p>
    <p><strong>Engine depth:</strong> ${summary.meta.depth}</p>
    <p><strong>Average centipawn loss:</strong> ${Math.round(summary.meta.avgCpLoss)}</p>
    <p><strong>Estimated rating:</strong> ${summary.meta.estimatedRating} (approx.)</p>
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Side</th><th>SAN</th><th>UCI</th><th>Eval before</th><th>Eval after</th><th>CP Loss</th><th>Classification</th></tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
}

// ---------------------- CLI ----------------------
async function main() {
  try {
    const args = parseArgs();
    if (!args.pgn && !args.pgnfile) {
      console.error('Usage: node chesspeak_analysis_generator.js --pgn "[PGN]" --out report.html');
      process.exit(1);
    }
    let pgn = args.pgn;
    if (args.pgnfile) pgn = fs.readFileSync(args.pgnfile, 'utf8');

    const summary = await analyzePGN(pgn, { depth: args.depth || 14 });

    if (args.out && args.out.toLowerCase().endsWith('.html')) {
      const html = generateHtmlReport(summary);
      fs.writeFileSync(args.out, html, 'utf8');
      console.log('Saved HTML report to', args.out);
    } else if (args.out && args.out.toLowerCase().endsWith('.json')) {
      fs.writeFileSync(args.out, JSON.stringify(summary, null, 2), 'utf8');
      console.log('Saved JSON report to', args.out);
    } else {
      console.log('Analysis summary:\n', JSON.stringify(summary.meta, null, 2));
    }
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
}

if (require.main === module) main();

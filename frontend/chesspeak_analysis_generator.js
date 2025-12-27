const { Chess } = require('chess.js');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const pgnParser = require('@mliebelt/pgn-parser');

const STOCKFISH_PATH = path.resolve('D:/ChessPeak/stockfish/stockfish-windows-x86-64-sse41-popcnt.exe');

// ----------------------- Arguments parser -----------------------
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

// ----------------------- Normalize PGN -----------------------
function normalizePgn(rawPgn) {
    const headerMatch = rawPgn.match(/(\[.*\]\s*)+/);
    const headers = headerMatch ? headerMatch[0] : '';
    let movesText = rawPgn.replace(headers, '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
    let pgn = headers + '\n' + movesText;
    if (pgn.endsWith('*')) pgn = pgn.replace(/\*$/, '1-0');
    return pgn;
}

// ----------------------- Evaluate moves using Stockfish executable -----------------------
async function evaluateMovesWithStockfish(moves, depth = 15) {
return new Promise((resolve, reject) => {
const engine = spawn(STOCKFISH_PATH);
const evaluations = [];
const chess = new Chess();
let currentMoveIndex = 0;


    engine.stdout.on('data', (data) => {
        const lines = data.toString().split('\n');
        lines.forEach(line => {
            line = line.trim();
            if (line.startsWith('info depth')) {
                const scoreMatch = line.match(/score cp (-?\d+)/);
                if (scoreMatch && currentMoveIndex > 0) {
                    evaluations[currentMoveIndex - 1] = {
                        move: moves[currentMoveIndex - 1],
                        score: parseInt(scoreMatch[1], 10)
                    };
                }
            }
        });
    });

    engine.stderr.on('data', (data) => {
        console.error('Stockfish error:', data.toString());
    });

    engine.on('exit', () => resolve(evaluations));

    engine.stdin.write('uci\n');
    engine.stdin.write('isready\n');
    engine.stdin.write('ucinewgame\n');

    function evalNextMove() {
        if (currentMoveIndex >= moves.length) {
            engine.stdin.write('quit\n');
            return;
        }
        const move = chess.move(moves[currentMoveIndex], { sloppy: true });
        if (!move) console.warn(`Illegal move skipped: ${moves[currentMoveIndex]}`);
        engine.stdin.write(`position startpos moves ${chess.history().join(' ')}\n`);
        engine.stdin.write(`go depth ${depth}\n`);
        currentMoveIndex++;
        setTimeout(evalNextMove, 150);
    }

    evalNextMove();
});


}

// ----------------------- Classify moves -----------------------
function classifyMove(score) {
if (score <= 50 && score >= -50) return 'best';
if (score > 50 && score <= 100 || score < -50 && score >= -100) return 'inaccuracy';
if (score > 100 && score <= 200 || score < -100 && score >= -200) return 'mistake';
return 'blunder';
}

// ----------------------- Generate HTML report -----------------------
function generateHTMLReport(moves, evaluations, headers, outFile, result) {
const evalData = evaluations.map(e => e?.score ?? 0);
const summary = {
best: evalData.filter(s => classifyMove(s) === 'best').length,
inaccuracies: evalData.filter(s => classifyMove(s) === 'inaccuracy').length,
mistakes: evalData.filter(s => classifyMove(s) === 'mistake').length,
blunders: evalData.filter(s => classifyMove(s) === 'blunder').length,
};
const accuracyPercent = ((summary.best / moves.length) * 100).toFixed(2);


const html = `


<html>
<head>
    <title>ChessPeak Analysis Report</title>
    <style>
        body { font-family: sans-serif; margin: 20px; }
        table { border-collapse: collapse; width: 100%; margin-top: 10px; }
        th, td { border: 1px solid #ccc; padding: 4px; text-align: center; }
        .best { background: #c8e6c9; }
        .inaccuracy { background: #fff9c4; }
        .mistake { background: #ffccbc; }
        .blunder { background: #f44336; color: #fff; }
        .summary { margin-bottom: 10px; padding: 10px; border: 1px solid #ccc; background: #f3f3f3; }
        #board { width: 400px; margin-bottom: 10px; }
        button { margin: 2px; }
    </style>
    <link rel="stylesheet" href="https://unpkg.com/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.css">
</head>
<body>
    <h1>Chess Game Analysis</h1>
    <div class="summary">
        <b>White:</b> ${headers.White || ''} | 
        <b>Black:</b> ${headers.Black || ''} | 
        <b>Result:</b> ${result || ''} | 
        <b>Accuracy:</b> ${accuracyPercent}% | 
        <b>Best moves:</b> ${summary.best} | 
        <b>Inaccuracies:</b> ${summary.inaccuracies} | 
        <b>Mistakes:</b> ${summary.mistakes} | 
        <b>Blunders:</b> ${summary.blunders}
    </div>
    <div id="board"></div>
    <button onclick="prevMove()">Prev</button>
    <button onclick="nextMove()">Next</button>
    <canvas id="evalGraph" height="200"></canvas>
    <table>
        <tr><th>#</th><th>Move</th><th>Evaluation (cp)</th><th>Type</th></tr>
        ${moves.map((m,i) => {
            const score = evaluations[i]?.score ?? 0;
            const cls = classifyMove(score);
            return `<tr class="${cls}" title="Score: ${score}"><td>${i+1}</td><td>${m}</td><td>${score}</td><td>${cls}</td></tr>`;
        }).join('')}
    </table>


<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<script src="https://unpkg.com/chessboardjs@1.0.0/dist/chessboard-1.0.0.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/chess.js@1.0.0/chess.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<script>
    const game = new Chess();
    const moves = ${JSON.stringify(moves)};
    let currentIndex = 0;

    const board = Chessboard('board', { draggable: false, position: 'start' });

    function updateBoard() {
        game.reset();
        for (let i=0; i<currentIndex; i++) {
            game.move(moves[i], { sloppy: true });
        }
        board.position(game.fen());
    }

    function nextMove() {
        if (currentIndex < moves.length) { currentIndex++; updateBoard(); }
    }

    function prevMove() {
        if (currentIndex > 0) { currentIndex--; updateBoard(); }
    }

    const evalData = ${JSON.stringify(evalData)};
    const ctx = document.getElementById('evalGraph').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: moves.map((m,i)=>i+1),
            datasets: [{
                label: 'Evaluation (cp)',
                data: evalData,
                borderColor: 'blue',
                backgroundColor: 'rgba(0,0,255,0.2)',
                tension: 0.2
            }]
        },
        options:{ scales:{ y:{ beginAtZero:false } } }
    });
</script>


</body>
</html>`;


fs.writeFileSync(outFile, html, 'utf8');


}

// ----------------------- Main -----------------------
async function main() {
try {
const args = parseArgs();
if (!args.pgn && !args.pgnfile) {
console.error('Usage: node chesspeak_analysis_generator.js --pgn "[PGN]" --out report.html');
process.exit(1);
}


    let rawPgn = args.pgn;
    if (args.pgnfile) {
        const pgnPath = path.resolve(args.pgnfile);
        if (!fs.existsSync(pgnPath)) throw new Error(`PGN file not found: ${pgnPath}`);
        rawPgn = fs.readFileSync(pgnPath,'utf8');
    }

    const pgn = normalizePgn(rawPgn);
    const parsed = pgnParser.parse(pgn);
    if (!parsed || parsed.length === 0) throw new Error('Failed to parse PGN.');

    const chess = new Chess();
    const moves = parsed[0].moves.map(m => m.notation.notation);
    for(const move of moves){
        const result = chess.move(move, {sloppy:true});
        if(!result) console.warn(`Illegal move skipped: ${move}`);
    }

    console.log('PGN loaded successfully!');
    const evaluations = await evaluateMovesWithStockfish(moves, args.depth || 15);
    const headers = parsed[0].tags || {};
    const result = headers.Result || '';
    generateHTMLReport(moves, evaluations, headers, args.out || 'report.html', result);
    console.log('Analysis report generated:', args.out || 'report.html');
} catch(err){
    console.error('Error:', err.message || err);
    process.exit(1);
}


}

if(require.main===module) main();

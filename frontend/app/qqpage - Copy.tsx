'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Chart, registerables } from 'chart.js';
import pgnParser from '@mliebelt/pgn-parser';

Chart.register(...registerables);

interface Evaluation {
  move: string;
  score: number;
}

export default function ReportPage() {
  const searchParams = useSearchParams(); // 
  const file = searchParams.get('file'); // now safe

  const [chess] = useState(new Chess());
  const [moves, setMoves] = useState<string[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [boardPosition, setBoardPosition] = useState(chess.fen());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [headers, setHeaders] = useState<{ [key: string]: string }>({ White: '', Black: '', Result: '' });

  // Fetch PGN from backend
  useEffect(() => {
    if (!file) return;
    fetch(`/api/pgn?file=${file}`)
      .then(res => res.json())
      .then(data => {
        if (!data.pgn) return;
        const parsed = pgnParser.parse(data.pgn)[0];
        const mvs = parsed.moves.map((m: any) => m.notation.notation);
        setMoves(mvs);
        setEvaluations(mvs.map((move: string) => ({ move, score: 0 })));
        setHeaders(parsed.tags || { White: '', Black: '', Result: '' });
      });
  }, [file]);

  // Update board
  useEffect(() => {
    chess.reset();
    for (let i = 0; i < currentIndex; i++) {
      chess.move(moves[i], { sloppy: true });
    }
    setBoardPosition(chess.fen());
  }, [currentIndex, moves, chess]);

  // Render chart
  useEffect(() => {
    const ctx = document.getElementById('evalGraph') as HTMLCanvasElement;
    if (!ctx || evaluations.length === 0) return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: moves.map((_, i) => i + 1),
        datasets: [
          {
            label: 'Evaluation (cp)',
            data: evaluations.map(e => e.score),
            borderColor: 'blue',
            backgroundColor: 'rgba(0,0,255,0.2)',
            tension: 0.2,
          },
        ],
      },
      options: { scales: { y: { beginAtZero: false } } },
    });
  }, [moves, evaluations]);

  const nextMove = () => { if (currentIndex < moves.length) setCurrentIndex(currentIndex + 1); };
  const prevMove = () => { if (currentIndex > 0) setCurrentIndex(currentIndex - 1); };

  const classifyMove = (score: number) => {
    if (score <= 50 && score >= -50) return 'Best';
    if ((score > 50 && score <= 100) || (score < -50 && score >= -100)) return 'Inaccuracy';
    if ((score > 100 && score <= 200) || (score < -100 && score >= -200)) return 'Mistake';
    return 'Blunder';
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Chess Game Analysis</h1>
      <div style={{ marginBottom: 10, padding: 10, border: '1px solid #ccc', background: '#f3f3f3' }}>
        <b>White:</b> {headers.White} | <b>Black:</b> {headers.Black} | <b>Result:</b> {headers.Result} |{' '}
        <b>Current Move:</b> {currentIndex}/{moves.length}
      </div>

      <Chessboard position={boardPosition} boardWidth={400} />

      <div style={{ margin: '10px 0' }}>
        <button onClick={prevMove} style={{ marginRight: 5 }}>Prev</button>
        <button onClick={nextMove}>Next</button>
      </div>

      <canvas id="evalGraph" height={200}></canvas>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
        <thead>
          <tr>
            <th>#</th>
            <th>Move</th>
            <th>Evaluation (cp)</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {moves.map((m, i) => (
            <tr key={i} style={{ textAlign: 'center', border: '1px solid #ccc' }}>
              <td>{i + 1}</td>
              <td>{m}</td>
              <td>{evaluations[i]?.score}</td>
              <td>{classifyMove(evaluations[i]?.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

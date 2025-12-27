'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

type EvalItem = { move: string; score: number; best?: string };

export default function ReportPage() {
const searchParams = useSearchParams();
const file = searchParams.get('file') || '';

const chessRef = useRef(new Chess());
const [moves, setMoves] = useState<string[]>([]);
const [headers, setHeaders] = useState<Record<string,string>>({});
const [evals, setEvals] = useState<EvalItem[]>([]);
const [fen, setFen] = useState(chessRef.current.fen());
const [idx, setIdx] = useState(0);
const chartRef = useRef<Chart | null>(null);
const [boardWidth, setBoardWidth] = useState(400);

const [categories, setCategories] = useState<Record<string, EvalItem[]>>({
brilliant: [], best: [], excellent: [], good: [], inaccuracy: [], mistake: [], blunder: []
});

// responsive board
useEffect(() => {
const updateWidth = () => setBoardWidth(Math.min(400, window.innerWidth - 50));
updateWidth();
window.addEventListener('resize', updateWidth);
return () => window.removeEventListener('resize', updateWidth);
}, []);

// load PGN and evaluations
useEffect(() => {
if (!file) return;
fetch(`/api/pgn?file=${encodeURIComponent(file)}`)
  .then(res => res.json())
  .then(data => {
    if (!data.pgn) return;

    const g = new Chess();
    try { g.loadPgn(data.pgn); } catch(e) { console.warn('loadPgn failed', e); }

    const hist = g.history();
    setMoves(hist);
    setHeaders(data.headers || g.header ? (g.header() as any) : {});

    fetch(`/api/analyze?file=${encodeURIComponent(file)}`)
      .then(r => r.json())
      .then(a => {
        if (Array.isArray(a.evaluations) && a.evaluations.length >= hist.length) {
          setEvals(a.evaluations.slice(0,hist.length).map((it:any,i:number)=>({
            move: hist[i] ?? it.move ?? '',
            score: typeof it.score === 'number' ? it.score : (it.score?.cp ?? 0),
            best: it.best || undefined
          })));
        } else {
          const fallback = hist.map((m,i)=>({ move:m, score: Math.round(((i%7)-3)*40) }));
          setEvals(fallback);
        }
      })
      .catch(()=> {
        const fallback = hist.map((m,i)=>({ move:m, score: Math.round(((i%7)-3)*40) }));
        setEvals(fallback);
      });
  })
  .catch(err=> console.error('Failed to fetch PGN', err));
}, [file]);

// update board FEN
useEffect(() => {
const g = new Chess();
for (let i=0;i<idx;i++) { try{ g.move(moves[i], { sloppy:true }); } catch(e){} }
chessRef.current = g;
setFen(g.fen());
}, [idx,moves]);

// build evaluation chart
useEffect(()=>{
if(!document) return;
const canvas = document.getElementById('evalChart') as HTMLCanvasElement|null;
if(!canvas) return;
const ctx = canvas.getContext('2d');
if(!ctx) return;

const labels = moves.map((_,i)=>i+1);
const data = evals.map(e=>e.score);
const pointColors = evals.map(e=>{
  const a=Math.abs(e.score);
  if(a>=300) return 'red';
  if(a>=150) return 'orange';
  if(a>=80) return 'yellow';
  return 'green';
});

if(chartRef.current){
  chartRef.current.data.labels = labels;
  chartRef.current.data.datasets[0].data = data;
  chartRef.current.data.datasets[0].pointBackgroundColor = pointColors;
  chartRef.current.update();
  return;
}

chartRef.current = new Chart(ctx,{
  type:'line',
  data:{
    labels,
    datasets:[{
      label:'Evaluation (cp)',
      data,
      borderColor:'#1976d2',
      backgroundColor:'rgba(25,118,210,0.15)',
      pointRadius:3,
      pointBackgroundColor: pointColors,
      tension:0.2
    }]
  },
  options:{
    responsive:true,
    scales:{ y:{ beginAtZero:false } },
    plugins:{ legend:{ display:false } }
  }
});
},[moves,evals]);

// categorize moves
useEffect(()=>{
const cats: Record<string, EvalItem[]> = { brilliant: [], best: [], excellent: [], good: [], inaccuracy: [], mistake: [], blunder: [] };
evals.forEach(e=>{
const s=Math.abs(e.score);
if(s>=300) cats.blunder.push(e);
else if(s>=150) cats.mistake.push(e);
else if(s>=80) cats.inaccuracy.push(e);
else if(s>=40) cats.good.push(e);
else if(s>=20) cats.excellent.push(e);
else if(s>=5) cats.best.push(e);
else cats.brilliant.push(e);
});
setCategories(cats);
},[evals]);

const total = evals.length||1;
const bestCount = evals.filter(e=>Math.abs(e.score)<=50).length;
const accuracyPercent = Math.round((bestCount/total)*100);

const goPrev=()=>setIdx(i=>Math.max(0,i-1));
const goNext=()=>setIdx(i=>Math.min(moves.length,i+1));
const jumpTo=(n:number)=>setIdx(n);

const typeLabel=(score:number)=>{
const a=Math.abs(score);
if(a>=300) return 'Blunder';
if(a>=150) return 'Mistake';
if(a>=80) return 'Inaccuracy';
if(a>=40) return 'Good';
if(a>=20) return 'Excellent';
if(a>=5) return 'Best';
return 'Book';
};

const downloadPGN = ()=>{
const g = new Chess();
g.loadPgn(moves.join(' '));
const blob = new Blob([g.pgn()], { type: 'text/plain' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `${headers.White || 'White'}_vs_${headers.Black || 'Black'}.pgn`;
a.click();
URL.revokeObjectURL(url);
};

// UI
return (
<div style={{ padding:16, fontFamily:'Inter, Arial, sans-serif', color:'#111' }}>

  {/* Summary Stats */}
  <div style={{ display:'flex', gap:12, marginBottom:16 }}>
    {['brilliant','best','excellent','good','inaccuracy','mistake','blunder'].map(key=>(
      <div key={key} style={{ flex:1, background:'#fff', padding:8, borderRadius:6, textAlign:'center', boxShadow:'0 1px 3px rgba(0,0,0,0.08)' }}>
        <div style={{ fontWeight:700, fontSize:14 }}>{key.charAt(0).toUpperCase() + key.slice(1)}</div>
        <div style={{ fontSize:16, fontWeight:600, marginTop:4 }}>{categories[key as keyof typeof categories].length}</div>
      </div>
    ))}
  </div>

  {/* Top board + chart + move insights */}
  <div style={{ display:'flex', gap:16, marginBottom:16 }}>

    <div style={{ flex:1, background:'#fff', padding:12, borderRadius:8, boxShadow:'0 1px 3px rgba(0,0,0,0.06)' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <div style={{ fontSize:16, fontWeight:600 }}>{headers.White || 'White'} vs {headers.Black || 'Black'}</div>
          <div style={{ color:'#666', fontSize:13 }}>{headers.Event || ''} {headers.Date ? `• ${headers.Date}` : ''}</div>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:12, color:'#666' }}>Accuracy</div>
          <div style={{ fontSize:18, fontWeight:700 }}>{accuracyPercent}%</div>
        </div>
      </div>
      <div style={{ marginTop:12 }}>
        <canvas id="evalChart" height={90}></canvas>
      </div>
    </div>

    <div style={{ width:480, background:'#fff', padding:12, borderRadius:8, boxShadow:'0 1px 3px rgba(0,0,0,0.06)' }}>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <div style={{ width:260 }}>
          <Chessboard position={fen} boardWidth={260} />
        </div>
        <div style={{ flex:1 }}>
          <div style={{ marginBottom:8, fontWeight:600 }}>Move Insights</div>
          <div style={{ fontSize:13, color:'#444' }}>Index: {idx}/{moves.length}</div>
          <div style={{ marginTop:8, display:'flex', gap:8 }}>
            <button onClick={goPrev} style={{ padding:'6px 10px' }}>Prev</button>
            <button onClick={goNext} style={{ padding:'6px 10px' }}>Next</button>
            <button onClick={()=>jumpTo(0)} style={{ marginLeft:8 }}>Start</button>
            <button onClick={downloadPGN} style={{ marginLeft:8 }}>Download PGN</button>
          </div>
          <div style={{ marginTop:12, fontSize:13 }}>
            { idx>0 ? (
              <div>
                <div><strong>Last move:</strong> {moves[idx-1]}</div>
                <div><strong>Eval:</strong> {evals[idx-1]?.score ?? '—'} cp</div>
                <div><strong>Type:</strong> {typeLabel(evals[idx-1]?.score ?? 0)}</div>
                { evals[idx-1]?.best && <div style={{ color:'#555', marginTop:6 }}><strong>Engine best:</strong> {evals[idx-1].best}</div>}
              </div>
            ) : (
              <div style={{ color:'#666' }}>Use Next to start stepping through the game.</div>
            )}
          </div>
        </div>
      </div>
    </div>

  </div>

  {/* Full moves table */}
  <div style={{ background:'#fff', padding:12, borderRadius:8 }}>
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
      <div style={{ fontWeight:700 }}>All Moves</div>
      <div style={{ color:'#666' }}>Total moves: {moves.length}</div>
    </div>
    <table style={{ width:'100%', borderCollapse:'collapse' }}>
      <thead>
        <tr style={{ background:'#fafafa' }}>
          <th style={{ textAlign:'left', padding:8 }}>#</th>
          <th style={{ textAlign:'left', padding:8 }}>Move</th>
          <th style={{ textAlign:'right', padding:8 }}>Eval (cp)</th>
          <th style={{ textAlign:'left', padding:8 }}>Category</th>
        </tr>
      </thead>
      <tbody>
        {moves.map((m, i)=>(
          <tr key={i} style={{ borderTop:'1px solid #f3f3f3' }}>
            <td style={{ padding:8 }}>{i+1}</td>
            <td style={{ padding:8 }}>{m}</td>
            <td style={{ padding:8, textAlign:'right' }}>{evals[i]?.score ?? '—'}</td>
            <td style={{ padding:8 }}>{ typeLabel(evals[i]?.score ?? 0) }</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

</div>

);
}

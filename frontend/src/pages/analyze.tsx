'use client';

import React, { useState } from 'react';
import axios from 'axios';

export default function Analyzer() {
  const [pgn, setPgn] = useState('');
  const [report, setReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const analyzeGame = async () => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:4000/analyze', { pgn });
      setReport(res.data.evaluations);
    } catch (err) {
      console.error(err);
      alert('Failed to analyze game.');
    }
    setLoading(false);
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Chess Game Analyzer</h1>
      <textarea
        className="w-full h-40 p-2 border rounded mb-4"
        placeholder="Paste your PGN here..."
        value={pgn}
        onChange={(e) => setPgn(e.target.value)}
      />
      <button
        className="bg-blue-600 text-white px-4 py-2 rounded mb-4"
        onClick={analyzeGame}
        disabled={loading}
      >
        {loading ? 'Analyzing...' : 'Analyze Game'}
      </button>

      {report.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-2">Analysis Report</h2>
          <table className="w-full border border-gray-300">
            <thead>
              <tr>
                <th className="border px-2 py-1">Move</th>
                <th className="border px-2 py-1">Evaluation (Pawns)</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r, i) => (
                <tr key={i}>
                  <td className="border px-2 py-1">{r.move}</td>
                  <td className="border px-2 py-1">{r.evaluation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

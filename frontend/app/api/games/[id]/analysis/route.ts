"use client";

import React, { useState, useEffect } from "react";

interface Props {
params: Promise<{ id: string }>; // params is now a Promise
}

interface GameAnalysis {
moves: string[];
evaluation: string;
// Add more fields according to your analysis data
}

export default function AnalysisPage({ params }: Props) {
const resolvedParams = React.use(params); // unwrap the Promise
const { id } = resolvedParams;

const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);

useEffect(() => {
async function fetchAnalysis() {
setLoading(true);
setError("");

  try {
    const response = await fetch(`/api/analyze?id=${id}`);
    if (!response.ok) throw new Error("Failed to fetch analysis");
    const data: GameAnalysis = await response.json();
    setAnalysis(data);
  } catch (err: any) {
    setError(err.message || "Unknown error");
  } finally {
    setLoading(false);
  }
}

fetchAnalysis();

}, [id]);

if (loading) return <div>Loading analysis...</div>;
if (error) return <div>Error: {error}</div>;

return ( <div className="p-4"> <h1 className="text-xl font-bold mb-4">Game Analysis</h1>
{analysis ? ( <div> <p><strong>Evaluation:</strong> {analysis.evaluation}</p> <ul className="list-disc ml-6">
{analysis.moves.map((move, idx) => ( <li key={idx}>{move}</li>
))} </ul> </div>
) : ( <p>No analysis available.</p>
)} </div>
);
}

"use client";

import React, { useState } from "react";

interface AnalysisProps {
gameId: string;
}

export default function Analysis({ gameId }: AnalysisProps) {
const [loading, setLoading] = useState(false);
const [report, setReport] = useState<string>("");

const handleAnalysis = async () => {
if (!gameId) return;

setLoading(true);
try {
  // Use gameId prop directly
  const res = await fetch(`http://localhost:4000/replay/${gameId}`);
  if (!res.ok) throw new Error("Failed to get analysis");

  const data = await res.json();
  setReport(JSON.stringify(data, null, 2));
} catch (err) {
  console.error(err);
  alert("Analysis failed");
} finally {
  setLoading(false);
}

};

return ( <div className="inline-flex flex-col"> <button
     onClick={handleAnalysis}
     disabled={loading}
     className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded-md ml-2"
   >
{loading ? "Analyzing..." : "Analysis"} </button>

  {report && (
    <pre className="mt-2 p-2 bg-gray-800 text-sm rounded-md overflow-x-auto max-w-xs">
      {report}
    </pre>
  )}
</div>

);
}

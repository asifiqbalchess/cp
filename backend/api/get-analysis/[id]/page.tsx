"use client";

import { useEffect, useState } from "react";

export default function AnalysisPage({ params }: any) {
  const { id } = params;
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchAnalysis() {
      try {
        const res = await fetch(`http://localhost:4000/analyze/${id}`);

        if (!res.ok) throw new Error("Failed to load analysis");

        const data = await res.json();
        setAnalysis(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchAnalysis();
  }, [id]);

  if (loading)
    return (
      <div className="text-center p-10 text-xl font-semibold text-gray-300">
        Loading analysis...
      </div>
    );

  if (error)
    return (
      <div className="text-center p-10 text-red-500 text-xl font-bold">
        {error}
      </div>
    );

  if (!analysis)
    return (
      <div className="text-center p-10 text-gray-400 text-xl">
        No analysis found.
      </div>
    );

  return (
    <div className="p-6 max-w-4xl mx-auto text-white">
      <h1 className="text-3xl font-bold mb-4">
        Game Analysis Report
      </h1>

      <div className="bg-gray-900 p-5 rounded-lg shadow-md">
        <pre className="whitespace-pre-wrap text-sm">
          {JSON.stringify(analysis, null, 2)}
        </pre>
      </div>
    </div>
  );
}

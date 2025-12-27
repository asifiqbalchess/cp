import { useEffect, useState } from 'react';


export function useAnalysis({ pgn, moves, serverUrl = '', depth = 16 }: any) {
const [data, setData] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null as any);


useEffect(() => {
let mounted = true;
async function doFetch() {
if (!pgn && (!moves || moves.length === 0)) return;
setLoading(true);
try {
const resp = await fetch(`${serverUrl}/api/analysis`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ pgn, moves, depth }),
});
const json = await resp.json();
if (!mounted) return;
if (!json.ok) throw new Error(json.error || 'server_error');
setData(json.analysis);
} catch (e: any) {
if (!mounted) return;
setError(e.message);
} finally {
if (!mounted) retu
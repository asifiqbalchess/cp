"use client";


export default function EvaluationBar({ value }: { value: number }) {
const height = Math.min(Math.abs(value) * 10, 100);
return (
<div className="w-6 h-64 bg-black rounded overflow-hidden">
<div
className={`w-full ${value >= 0 ? "bg-white" : "bg-gray-700"}`}
style={{ height: `${height}%` }}
/>
</div>
);
}
"use client";


interface Props {
name: string;
rating?: number;
time?: string;
accuracy?: number;
}


export default function PlayerHeader({ name, rating, time, accuracy }: Props) {
return (
<div className="flex items-center justify-between px-3 py-2 bg-[#2b2b2b]">
<div className="flex items-center gap-2">
<div className="w-8 h-8 rounded-full bg-gray-500" />
<span className="font-semibold">{name}</span>
{rating && <span className="text-gray-400">({rating})</span>}
</div>


<div className="flex items-center gap-3">
{accuracy !== undefined && (
<span className="text-green-400">{accuracy}%</span>
)}
{time && <span className="font-mono">{time}</span>}
</div>
</div>
);
}
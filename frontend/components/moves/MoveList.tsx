"use client";


interface Move {
san: string;
}


export default function MoveList({
moves,
current,
onSelect,
}: {
moves: Move[];
current: number;
onSelect: (i: number) => void;
}) {
return (
<div className="p-3 space-y-1">
{moves.map((m, i) => (
<div
key={i}
onClick={() => onSelect(i)}
className={`cursor-pointer px-2 py-1 rounded ${
current === i ? "bg-[#3a3a3a]" : "hover:bg-[#333]"
}`}
>
{i + 1}. {m.san}
</div>
))}
</div>
);
}
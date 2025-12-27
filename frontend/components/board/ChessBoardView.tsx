"use client";


import { Chessboard } from "react-chessboard";


interface Props {
fen: string;
onMove?: (from: string, to: string) => void;
orientation?: "white" | "black";
disabled?: boolean;
}


export default function ChessBoardView({
fen,
onMove,
orientation = "white",
disabled,
}: Props) {
return (
<Chessboard
position={fen}
boardOrientation={orientation}
arePiecesDraggable={!disabled}
onPieceDrop={(from, to) => {
if (!onMove) return false;
onMove(from, to);
return true;
}}
customBoardStyle={{
borderRadius: "12px",
boxShadow: "0 10px 40px rgba(0,0,0,.6)",
}}
/>
);
}
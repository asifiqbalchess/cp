"use client";
import React from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

export default function GameLayout({
  children,
  rightPanel,
}: {
  children: React.ReactNode;
  rightPanel: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-[#1e1e1e] text-white">
      <Sidebar />

      <div className="flex flex-col flex-1">
        <TopBar />

        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 flex items-center justify-center">
            {children}
          </div>

          <div className="w-[360px] bg-[#262626] border-l border-[#333] overflow-y-auto">
            {rightPanel}
          </div>
        </div>
      </div>
    </div>
  );
}
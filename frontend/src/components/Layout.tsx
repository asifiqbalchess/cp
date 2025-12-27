"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Home, Sword, BarChart2, User } from "lucide-react";

export default function Layout({ children }: { children: React.ReactNode }) {
  // 🔧 Sidebar will be closed by default
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-gray-950 text-white">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-56" : "w-16"
        } bg-gray-900 text-white transition-all duration-300 h-full flex flex-col fixed top-0 left-0 z-40`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h1
            className={`text-green-400 font-bold text-lg transition-opacity duration-300 ${
              sidebarOpen ? "opacity-100" : "opacity-0"
            }`}
          ></h1>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-300 hover:text-green-400"
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        <nav className="flex flex-col p-2 space-y-3 mt-4">
          <Link
            href="#"
            className="flex items-center space-x-3 hover:text-green-400 transition"
          >
            <Home size={20} />
            {sidebarOpen && <span>Dashboard</span>}
          </Link>
          <Link
            href="#"
            className="flex items-center space-x-3 hover:text-green-400 transition"
          >
            <Sword size={20} />
            {sidebarOpen && <span>Play</span>}
          </Link>
          <Link
            href="#"
            className="flex items-center space-x-3 hover:text-green-400 transition"
          >
            <BarChart2 size={20} />
            {sidebarOpen && <span>Analysis</span>}
          </Link>
          <Link
            href="#"
            className="flex items-center space-x-3 hover:text-green-400 transition"
          >
            <User size={20} />
            {sidebarOpen && <span>Profile</span>}
          </Link>
        </nav>
      </aside>

      {/* Main content */}
      <main
        className={`flex-1 transition-all duration-300 ${
          sidebarOpen ? "ml-56" : "ml-16"
        } p-4`}
      >
        {children}
      </main>
    </div>
  );
}

"use client";
import React from "react";
import { motion } from "framer-motion";

export default function LoadingOverlay() {
  return (
    <div className="fixed inset-0 bg-black/70 flex flex-col items-center justify-center z-50">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
        className="border-4 border-green-400 border-t-transparent rounded-full w-12 h-12 mb-4"
      />
      <p className="text-green-300 font-semibold">Loading ChessPeak...</p>
    </div>
  );
}

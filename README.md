# ChessPeak (scaffold)
This scaffold contains a frontend (Next.js + React) and a backend (Express) that can call a stockfish binary.

## Quick start
1. Install dependencies
   - Frontend: cd frontend && npm install
   - Backend: cd backend && npm install

2. Install Stockfish on your machine or set env var:
   - Install stockfish binary and ensure it is in PATH OR set env var:
     Windows (PowerShell): $env:STOCKFISH_PATH = "C:\\path\\to\\stockfish.exe"

3. Run
   - Start backend: cd backend && npm run dev
   - Start frontend: cd frontend && npm run dev

4. Frontend will hit backend /api/eval to request engine evaluations.



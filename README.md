# Courtside Pass — Basketball Ticket Queue

A browser-based basketball arena box office application that visually demonstrates a **First In, First Out (FIFO)** queue data structure on a painted hardwood court.

## Features
- **Interactive FIFO Arena Queue**: Fans line up in jersey cards from `FRONT (HEAD)` at the ticket window backboard to `BACK (TAIL)`.
- **Core Queue Operations**:
  - **Enqueue (`Join Queue`)**: Adds a new fan to the back of the line using `Array.prototype.push()`.
  - **Dequeue (`Serve Next Fan`)**: Removes and serves the earliest waiting fan using `Array.prototype.shift()`, issuing a holographic game pass.
  - **Peek (`Peek Front`)**: Highlights and inspects the fan at index `0` without removing them.
  - **MVP Fast-Pass**: Inserts priority season-ticket holders at the front (`unshift()`).
- **Overhead Jumbotron Scoreboard**: Tracks fans in line, tickets sold, remaining arena capacity, and a live shot clock for Auto-Serve mode.
- **Persistent State**: Automatically saves queue state and box office logs in `localStorage`.

## How to Run
1. Clone or download this repository.
2. Open `index.html` in any modern web browser.
3. No build step, server, or external dependencies are required.

## Project Structure
- `index.html` — Jumbotron scoreboard, painted hardwood court tunnel, and box office panels
- `style.css` — Arena dark theme, hardwood court markings, jersey cards, and holographic ticket stub styling
- `script.js` — FIFO queue operations (`enqueue`, `dequeue`, `peek`), state persistence, and DOM rendering
- `AI_PROMPT.md` — Prompt documentation for the project

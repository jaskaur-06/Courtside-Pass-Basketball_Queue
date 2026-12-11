# Scoops & Smiles — Ice Cream Shop Queue

A simple browser-based ice cream shop order queue application for a school project.

## Features
- Add customer orders with name, flavor, and scoop size.
- Queue tickets are numbered and customers are placed in order.
- Serve the next customer using a First In, First Out (FIFO) queue.
- Cancel individual waiting orders or clear the waiting line.
- View waiting and served-order counters.
- Recent served orders are displayed.
- Queue data is saved in the browser using localStorage.

## How to run
1. Download or clone this repository.
2. Open `index.html` in a modern browser.
3. Add a customer and use **Serve next** to process the queue.

No installation or server is required.

## Queue logic
The queue uses a JavaScript array. New orders are added using `push()`, and the first waiting order is served using `shift()`. This demonstrates FIFO (First In, First Out).

## Files
- `index.html` — app layout
- `style.css` — visual design and responsive styling
- `script.js` — order and queue functionality
- `AI_PROMPT.md` — prompt used with an LLM to help create the application

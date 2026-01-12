# CHAOS DTC BILLING SYSTEM 🏎️💨

**"Let TON Cook."** 🧑‍🍳

Welcome to the billing system that eats invoices for breakfast. We turn boring PDFs into cold, hard CSVs faster than a pit crew changes tires.

![Chaos Logo](frontend/public/chaos-logo.png)

## � What's on the Menu?

*   **AI Chef (Gemini 2.0)**: Reads your receipts like a mind reader. Identifying "Patient: LANDON HUNTER"? Easy peasy.
*   **Smart Exports**: We sort your "Shipping" from your "Lab Costs" because accounting is boring and we don't want you to do it.
*   **The "Apple" Experience**: It looks so good you'll want to frame it. Glassmorphism everywhere.

## 🏎️ Start Your Engines

### 1. The Mechanic's Pit (Backend)
Get the engine purring.

```bash
cd backend
source venv/bin/activate
# Don't forget the secret sauce
export GEMINI_API_KEY="your_api_key"
uvicorn main:app --reload --port 8000
```

### 2. The Dashboard (Frontend)
Make it look pretty.

```bash
cd frontend
npm run dev -- --port 5174
```

### 3. Drive It 🏁
Go to `http://localhost:5174`.
Drop a file. Watch it cook. Profit.

---
**Broken?**
*   If it hangs, kick the server (`Ctrl+C` and restart).
*   If it explodes, blame the AI.

**Built for CHAOS Moto.** Keep it fast.

# WattGuard — Technical Architecture & Startup Roadmap

## 1. Dual-AI Load Balancing & Automatic Failover

To guarantee **zero downtime** and **combined free-tier capacity** during hackathon judging and real-world usage, `worker/index.ts` implements a server-side Dual-AI Router with in-isolate quota cooldowns:

```mermaid
sequenceDiagram
  participant UI as WattGuard React UI
  participant W as Cloudflare Worker (/api/ai/*)
  participant G as Gemini API (Server Secret)
  participant CF as Cloudflare Workers AI (env.AI)

  UI->>W: POST /api/ai/coach (readings + appliances)
  W->>W: Pick next healthy provider (Round-Robin)
  alt Primary = Gemini
    W->>G: generateContent (gemini-2.5-flash-lite / 2.0-flash)
    alt 200 OK
      G-->>W: Advice text
      W-->>UI: { engine: "gemini-2.5-flash", failoverUsed: false }
    else 429 / 503 / Error
      W->>W: Set 60s Gemini cooldown
      W->>CF: Fallback -> @cf/meta/llama-3.1-8b-instruct-fast
      CF-->>W: Advice text
      W-->>UI: { engine: "cloudflare-workers-ai", failoverUsed: true }
    end
  else Primary = Cloudflare Workers AI
    W->>CF: @cf/meta/llama-3.1-8b-instruct-fast
    alt 200 OK
      CF-->>W: Advice text
      W-->>UI: { engine: "cloudflare-workers-ai", failoverUsed: false }
    else Quota / Error
      W->>W: Set 60s CF cooldown
      W->>G: Fallback -> Gemini API
      G-->>W: Advice text
      W-->>UI: { engine: "gemini-2.5-flash", failoverUsed: true }
    end
  end
```

### Security Guarantees
- `GEMINI_API_KEY` is stored exclusively as a **Cloudflare Worker Secret** (`env.GEMINI_API_KEY`), never bundled into Vite `dist/` and never committed to Git.
- `.env` and `.env.local` are listed in `.gitignore`.
- `/api/ai/health` reports only provider health (`ok` / `unavailable`), never echoing secrets.

---

## 2. Performance & Responsiveness Engineering
- **Code-Split 3D WebGL:** `EnergyMeter3D.tsx` is lazy-loaded via `React.lazy` + `Suspense` so the core interactive app renders immediately (`~188 kB` gzipped main chunk, `~8.1 kB` CSS) while Three.js loads asynchronously.
- **Responsive Breakpoints:** Verified at `375×812` (mobile), `768px` (tablet), and `1280×800` (desktop) with **0 horizontal overflow** (`overflow-x: clip`), responsive 2-col → 5-col slab selector, and clean hidden-scrollbar mobile pill strips.

---

## 3. Startup Roadmap (Features 15–20)
15. **Weather-Aware Heatwave Forecaster** — Predicts AC load surges 14 days ahead using Lahore weather APIs.
16. **Automated WhatsApp / Push Cliff Alerts** — Proactive mid-cycle warnings before losing Protected status.
17. **Neighborhood Green Efficiency Score** — Anonymized `kWh/person` benchmarking across Lahore neighborhoods.
18. **ESP32 + CT Clamp Smart Sensor (~Rs 3,500)** — Non-invasive breaker clip-on streaming real-time watts into WattGuard's 3D rotor.
19. **Hostel & Plaza Multi-Meter B2B SaaS** — Manage 20–200 sub-meters with 1-click Raast / JazzCash / EasyPaisa collection.
20. **Verified Solar & DC Inverter Marketplace** — Payback-backed appliance & solar installer leads.

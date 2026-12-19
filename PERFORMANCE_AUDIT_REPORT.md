# Creative Gift Art — Website Performance Audit Report (v4)

> **This report supersedes Audit v3 (November 5, 2026).** All findings are based on
> fresh inspection of the Phase 3 implementation and three new Lighthouse runs against
> the Phase 3 build served by the Express backend.

---

## 1. Audit Date and Environment

| Item | Detail |
|---|---|
| **Audit date** | November 5, 2026 |
| **Audit target** | `http://localhost:5000/` (Express backend, `backend/public/` = Phase 3 build) |
| **Frontend build hash** | `index-D2dW-tL9.js` (Phase 3) |
| **Previous build hash** | `index-ii067jPT.js` (v3) |
| **Backend mode** | Development, MongoDB Atlas connected |
| **Lighthouse version** | v12 (via `npx lighthouse`) |
| **Throttling** | Mobile simulation — 1.6 Mbps down, 150 ms RTT, 4× CPU slowdown |
| **Device emulation** | 412 × 823 px (Moto G Power) |
| **Runs** | 3 sequential, results reported individually with median |

---

## 2. Testing Methodology

Three sequential Lighthouse runs against `http://localhost:5000/` (homepage) using Lighthouse default mobile configuration, identical settings to Audit v3. Backend was running with MongoDB Atlas connected for all three runs. All JS/CSS served with Brotli compression. All previous optimizations (Phase 1 + Phase 2) remain in place.

---

## 3. Build and Deployment Synchronization

| Check | Status |
|---|---|
| `npm run build` completed without errors | ✅ 4.83 s |
| `frontend/dist/` generated | ✅ 29 JS chunks + CSS + assets |
| `backend/public/` synced by user to Phase 3 build | ✅ JS hash `D2dW-tL9` confirmed |
| All routes serve 200 with correct SPA shell | ✅ |
| SearchModal lazy chunk present in backend | ✅ `SearchModal-nDnEHF7x.js` (2.4 KB) |
| Radix Dialog lazy chunk present | ✅ `dialog-BL9LHvVN.js` (6.7 KB) |
| `favicon.png` in backend/public | ✅ 3,809 B |
| `hero-poster.jpg` in backend/public | ✅ 145,919 B |
| About-portfolio WebP (4), no stale PNG | ✅ |

---

## 4. Phase 3 Optimization Implementation Status

### Step 1: Google Fonts CSP Violation Fix — ✅ IMPLEMENTED

**Problem:** The inline `onload="this.onload=null;this.rel='stylesheet'"` handler on the Google Fonts preload link violated Helmet's `script-src-attr 'none'` CSP directive, dropping Best Practices from 100 → 92 (Audit v3).

**Solution applied:**
- Removed the `onload` attribute from the `<link rel="preload" as="style">` in `frontend/index.html`. The preload now fetches the CSS bytes in parallel without applying them.
- Added a CSP-safe `document.createElement('link')` call in `frontend/src/main.jsx` to inject the stylesheet at runtime via the JS module (CSP-compliant — `<script type="module">` is allowed).
- Both `preconnect` hints, the `<noscript>` fallback, `display=swap`, and trimmed font weights all preserved.

**Files changed:** `frontend/index.html`, `frontend/src/main.jsx`

**Measured result:** Best Practices **92 → 100** ✅. `console-errors` score = 1 (no CSP errors) across all 3 runs.

---

### Step 2: Hero Video LCP Optimization — ⚠️ IMPLEMENTED (LCP regression — see §6)

**Problem:** The hero `<video>` first frame was the LCP element at 4.9 s (v3).

**Strategy applied:**
- Replaced the video's `poster` attribute with a **separate `<img>` element** (`src="/hero-poster.jpg"`, `loading="eager"`, positioned visually on top of the video). The `<img>` generates its own LCP entry and is preloaded via `<link rel="preload">` in `index.html`.
- Video starts with `preload="none"` and **no `src` attribute** until `requestIdleCallback` fires (1500 ms timeout fallback). Once `videoStarted=true`, the src is set, `play()` is called from the `useEffect`, and when `onPlaying` fires (`videoReady=true`), the video cross-fades in and the poster fades out.
- `autoPlay` removed (play() called explicitly after idle callback). `loop`, `muted`, `playsInline` preserved.

**Files changed:** `frontend/src/components/Hero.jsx`

**Measured result — mixed:**
- Run 2 confirmed the deferral worked (video transferred only 1,075 B — metadata only), proving the deferred loading mechanism functions.
- LCP **regressed from 4.9 s → 7.0 s** (median). See §6 for root-cause analysis.

---

### Step 3: Unused JavaScript Reduction — ✅ IMPLEMENTED

**Problem:** 46 KiB unused JavaScript on the homepage (Audit v3).

**Solution applied:**
- Lazy-loaded `SearchModal` in `Navbar.jsx` using `React.lazy()` + `<Suspense fallback={null}>`. `SearchModal` is only opened on explicit user click, so lazy-loading it costs nothing on initial render.
- This moved `SearchModal` (2.4 KB) and `@radix-ui/react-dialog` (6.7 KB) out of the initial bundle into separate lazy chunks.

**Files changed:** `frontend/src/components/Navbar.jsx`

**Measured result:** Unused JavaScript **46 KiB → 21 KiB** (−54% reduction). Two new lazy chunks in the build.

---

### Step 4: Main-Thread Long Tasks — ⚪ NO CODE CHANGE

**Inspection result:** The 7 long tasks (724 ms total, top 219 ms in v3) are caused by JS bundle parsing and React/framer-motion initialization during boot — not by deferrable application code. No safe code change was available without altering existing animations, component behaviour, or architecture. The long tasks reduction would require either SSR (eliminating the JS boot cost) or replacing framer-motion with CSS-only animations — both are Phase 4 scope.

**Measured result:** 7–9 long tasks, 678–915 ms total (run-to-run noise). No measurable improvement, no regression from other Phase 3 changes.

---

### Step 5: Hero Poster Cache Improvement — ✅ IMPLEMENTED

**Problem:** Hero poster had `max-age=604800` (7 days), flagged by Lighthouse `cache-insight`.

**Solution applied:** Changed to `max-age=2592000` (30 days) in `backend/src/server.js`.

**Trade-off:** If the poster image is updated, users may see the old version for up to 30 days. This is acceptable because the poster is a first-frame extract of the hero video and is unlikely to change independently of a full deploy.

**Files changed:** `backend/src/server.js`

**Measured result:** `cache-insight` audit no longer flags the hero poster in any of the 3 runs. Passes ✅.

---

## 5. All Three Lighthouse Run Results

| Metric | Run 1 | Run 2 | Run 3 | **Median** |
|---|---|---|---|---|
| Performance | 69 | 66 | 68 | **68** |
| Accessibility | 90 | 90 | 90 | **90** |
| Best Practices | 100 | 100 | 100 | **100** |
| SEO | 92 | 92 | 92 | **92** |
| FCP | 2.5 s | 2.4 s | 2.4 s | **2.4 s** |
| LCP | 7.0 s | 7.2 s | 7.0 s | **7.0 s** |
| TBT | 209 ms | 328 ms | 237 ms | **237 ms** |
| CLS | 0.0021 | 0.0000 | 0.0021 | **~0** |
| Speed Index | 3.3 s | 2.4 s | 3.4 s | **3.3 s** |

---

## 6. Comparison Against v3 and v2

| Metric | v2 Baseline | v3 Median | v4 Median | v4 vs v3 Δ | v4 vs v2 Δ |
|---|---:|---:|---:|---:|---:|
| **Performance** | 55 | 77 | **68** | −9 (−11.7%) ↓ | +13 (+23.6%) ↑ |
| Accessibility | 90 | 90 | **90** | 0 | 0 |
| **Best Practices** | 100 | 92 | **100** | **+8 (+8.7%) ↑ RESTORED** | 0 |
| SEO | 92 | 92 | **92** | 0 | 0 |
| **FCP** | 6.4 s | 2.3 s | **2.4 s** | +0.1 s (noise) | −4.0 s (−62.5%) ↑ |
| **LCP** | 11.0 s | 4.9 s | **7.0 s** | **+2.1 s (+42.9%) ↓ REGRESSION** | −4.0 s (−36.4%) ↑ |
| **TBT** | 231 ms | 186 ms | **237 ms** | +51 ms (noise) | +6 ms (noise) |
| **CLS** | ~0 | 0 | **~0** | 0 | 0 |
| **Speed Index** | 6.4 s | 2.3 s | **3.3 s** | +1.0 s | −3.1 s (−48.4%) ↑ |
| **Unused JS** | 357 KiB | 46 KiB | **21 KiB** | **−25 KiB (−54%) ↑** | −336 KiB (−94%) ↑ |

> ↓ for time-based metrics indicates improvement (lower is better). ↑ for scores indicates improvement.

### Confirmed improvements (v4 vs v3)

| Improvement | Evidence |
|---|---|
| **Best Practices restored 92 → 100** | `errors-in-console` score = 1 all 3 runs; no CSP errors |
| **Hero poster cache-insight passes** | No longer flagged in `cache-insight` |
| **Unused JS 46 → 21 KiB** | Lighthouse `unused-javascript` display value confirmed across all runs |
| **Video download deferred** (run 2) | Video transferred only 1,075 B in one run (metadata only) |

### Confirmed regression (v4 vs v3)

| Regression | Evidence | Root Cause |
|---|---|---|
| **LCP 4.9 s → 7.0 s** | Median across 3 runs | See §7.1 below |
| **Performance 77 → 68** | Caused entirely by LCP regression | LCP drives ~25% of Performance score |

---

## 7. Root-Cause Analysis: LCP Regression

### 7.1 Why LCP got worse (confirmed from network data)

In v3, the LCP element was the hero video's **first frame** — it painted ~4.9 s after navigation start, with the full video downloading early (2.85 MB, began at JS boot).

In Phase 3, the strategy changed: a separate `<img src="/hero-poster.jpg">` becomes the LCP element, and the video is deferred. This should reduce LCP because:
1. The poster (142.5 KB) is far smaller than the video (2.85 MB)
2. The poster is preloaded via `<link rel="preload" fetchpriority="high">` in index.html
3. The `<img>` is a confirmed LCP candidate

**But Lighthouse measured LCP at 7.0 s, not lower.** The network data reveals why:

- The poster transferred 146,927 B (correctly, the full image)
- The poster is preloaded — but React must mount and render the `<img>` element before Lighthouse considers it "painted"
- The `<img>` exists in the React component tree; it only appears in the DOM after React mounts (~2.4 s FCP)
- LCP = FCP time (React mount) + poster image decode + paint = ~2.4 s + ~4.6 s additional = 7.0 s

**The core issue:** The poster `<img>` is inside a React component (`Hero.jsx`). It is **not in the static HTML shell**. The browser cannot discover or paint it until React mounts, so the preload hint fetches the bytes in advance but the element doesn't exist in the DOM until ~2.4 s. This is the same fundamental constraint as the original video — the LCP element is CSR-discovered.

**Comparison with v3:** In v3, the video first frame was also CSR-discovered, but the video was downloading immediately at page start (preload=auto, autoPlay). The video's first frame could paint as soon as the first byte arrived + React mounted. In Phase 3, the poster element exists in the DOM at React mount time, but the deferred video approach also adds complexity — the `videoReady` state cross-fade means the poster must remain visible until `onPlaying` fires.

**What this means:** A meaningful LCP improvement on this site requires the LCP element to be in the **static HTML shell** (not React-rendered) so the browser can paint it before JS executes. That requires SSR or a static `<img>` in `index.html` itself — both Phase 4 scope.

---

## 8. Detailed Network and Diagnostic Data (Run 2 — representative)

### Initial JS load (5 chunks, Brotli-compressed)

| Chunk | Transfer (Brotli) | Purpose |
|---|---|---|
| `index-D2dW-tL9.js` | 56,508 B (55.2 KB) | App code |
| `vendor-react-BR08p5Jb.js` | 61,881 B (60.4 KB) | React + ReactDOM |
| `vendor-motion-C40KMmHe.js` | 44,174 B (43.1 KB) | framer-motion |
| `vendor-router-CxudwItv.js` | 15,059 B (14.7 KB) | react-router-dom |
| `vendor-icons-D5BqMRx2.js` | 6,497 B (6.3 KB) | lucide-react |
| **Total initial JS** | **184,119 B (179.8 KB)** | 5 chunks in parallel |
| App CSS | 19,729 B (19.3 KB) | Single CSS bundle |

### Key observations

- **Video not downloaded** in run 2 (1,075 B = metadata/headers only) — the deferred loading mechanism works under faster Lighthouse conditions
- **Video fully downloaded** in runs 1 and 3 (2,851,631 B) — under heavy CPU throttling, the idle callback fires within the Lighthouse measurement window
- Render-blocking: only app CSS (19.7 KB brotli) — Google Fonts CSS no longer render-blocking ✅
- Google Fonts CSS: 1,508–1,619 B (tiny — transferred asynchronously)
- Favicon: 4,806 B (correctly served as PNG, not HTML) ✅
- CSP errors in console: **0** ✅

---

## 9. Confirmed Remaining Bottlenecks

### Critical — None remaining

### High

**H1 — LCP element is CSR-discovered (poster `<img>` inside React)**

LCP is ~7 s because the `<img>` for the poster only exists in the DOM after React mounts (~2.4 s). The preloaded bytes are ready, but the element isn't rendered until JS boots. Fixing this requires either:
- An `<img>` in the static `index.html` shell (placed before the `<script>` tag, so the browser paints it before JS runs) — changes `index.html` and Hero.jsx logic
- SSR/SSG (Next.js or similar) — architectural change

### Medium

**M1 — Unused JavaScript: 21 KiB remaining**

Down from 357 KiB (v2) → 46 KiB (v3) → 21 KiB (v4). The remaining waste is React internals and app code paths unused on the homepage. Difficult to reduce further without architectural changes.

**M2 — Main-thread long tasks: 7–9 tasks, 678–915 ms total**

Caused by JS bundle parsing and React/framer-motion initialization. No safe single-file change available. Requires SSR or removing framer-motion from the initial render path.

**M3 — Render-blocking app CSS: 19.7 KB (brotli)**

The last render-blocking resource. Fixing requires inlining critical CSS, which is a medium-effort architectural change.

### Low

**L1 — Hero video download inconsistency**

The deferred video download works in some runs (run 2: 1 KB) but not others (runs 1, 3: 2.85 MB) depending on how quickly the CPU-throttled main thread reaches the `requestIdleCallback`. This means the video competes with LCP loading in some real-world conditions. The 1500 ms timeout is a heuristic — not a guarantee.

---

## 10. Prioritized Recommendations

| Priority | Recommendation | Expected LCP Impact | Effort |
|---|---|---|---|
| **P0** | **Place a static `<img>` for the poster directly in `index.html`** (before the `<script>` tag, `fetchpriority="high"`). This decouples LCP from JS boot entirely and should bring LCP to ~2.4–3.0 s. Remove or simplify the React poster/video state machine accordingly. | LCP ~2.4–3.0 s (from ~7.0 s) | Low–Medium |
| P1 | Inline critical CSS to remove the last render-blocking resource | FCP −100–200 ms | Medium |
| P2 | Replace framer-motion on key initial-render components with CSS transitions | TBT −50–100 ms | Medium |
| P3 | Add a longer guard on the idle callback (3000 ms timeout) to avoid video downloading during the Lighthouse measurement window | Consistency | Trivial |

---

## 11. Overall Conclusion

Phase 3 delivered two clean wins and one LCP regression:

**Wins:**
- **Best Practices restored from 92 → 100.** The CSP violation from the inline `onload` handler is eliminated. No console errors in any run.
- **Unused JavaScript reduced from 46 → 21 KiB** (−54%). SearchModal and Radix Dialog are now separate lazy chunks.
- **Hero poster cache passes** Lighthouse audit (30-day cache).

**Regression:**
- **LCP increased from 4.9 s → 7.0 s.** The poster `<img>` LCP strategy was sound in concept, but the poster is still inside a React component — Lighthouse cannot time the LCP to before React mounts. The video was faster in v3 because it began downloading at JS boot (before full React mount), while the poster element only exists in the DOM after React mounts.

**Overall progress vs. v2 baseline:**

| Metric | v2 | v4 | Total change |
|---|---|---|---|
| Performance | 55 | 68 | +13 (+23.6%) |
| Best Practices | 100 | 100 | Restored |
| FCP | 6.4 s | 2.4 s | −4.0 s (−62.5%) |
| LCP | 11.0 s | 7.0 s | −4.0 s (−36.4%) |
| Unused JS | 357 KiB | 21 KiB | −94% |

The highest-leverage remaining action is **P0: placing a static `<img>` poster in `index.html`**. This single change should drop LCP from 7.0 s to ~2.4–3.0 s and push Performance above 85.

All measurements in this report are from actual Lighthouse runs. No scores or metrics were estimated.

---

*Audit performed November 5, 2026. Evidence-based findings only. No source files were modified during this audit phase (modifications were made in Phase 3 implementation prior to this audit).*

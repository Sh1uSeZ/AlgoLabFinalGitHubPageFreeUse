/* =====================================================================
   AlgoLab Library: step-by-step visualizers.
   Plain JavaScript, no libraries, no AI, no network calls.
   Put <div data-viz="NAME"></div> in a page and it becomes a widget.
   ===================================================================== */
(function () {
  "use strict";

  // ---------- tiny DOM helpers ----------
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const k of kids.flat()) {
      if (k == null || k === false) continue;
      e.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
    return e;
  }
  const SVGNS = "http://www.w3.org/2000/svg";
  function s(tag, attrs, text) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  const nums = (str) => str.split(/[\s,]+/).filter(Boolean).map(Number).filter((x) => !Number.isNaN(x));
  const INF = "∞";

  // ---------- the step player (shared by every widget) ----------
  // opts = { title, sub, inputs:[{key,label,value,width}], selects:[{key,label,options:[[v,t]]}],
  //          build(params) -> frames[], draw(stage, frame, params) }
  function player(root, opts) {
    root.classList.add("viz");
    root.innerHTML = "";
    root.append(h("div", { class: "viz-title" }, h("span", {}, opts.title), h("small", {}, opts.sub || "")));

    const fields = {};
    const inRow = h("div", { class: "viz-controls" });
    (opts.inputs || []).forEach((f) => {
      const i = h("input", { type: "text", value: f.value, style: `width:${f.width || 140}px`, "aria-label": f.label });
      fields[f.key] = i;
      inRow.append(h("label", {}, f.label + " "), i);
    });
    (opts.selects || []).forEach((f) => {
      const sel = h("select", { "aria-label": f.label, class: "btn" }, f.options.map(([v, t]) => h("option", { value: v }, t)));
      fields[f.key] = sel;
      inRow.append(h("label", {}, f.label + " "), sel);
      sel.addEventListener("change", load);
    });
    if (opts.inputs && opts.inputs.length) {
      const go = h("button", { class: "primary", onclick: load }, "Load");
      inRow.append(go);
      Object.values(fields).forEach((i) => i.addEventListener("keydown", (e) => { if (e.key === "Enter") load(); }));
    }
    if (inRow.childNodes.length) root.append(inRow);

    const stage = h("div", { class: "viz-stage" });
    const msg = h("div", { class: "viz-msg", "aria-live": "polite" });
    const count = h("span", { class: "count" });
    let frames = [], idx = 0, timer = null, params = {};

    const btn = (t, f, cls) => h("button", { class: cls || "", onclick: f }, t);
    const playBtn = btn("▶ Play", togglePlay);
    const controls = h("div", { class: "viz-controls" },
      btn("⏮ Start", () => go(0)),
      btn("◀ Back", () => go(idx - 1)),
      btn("Next ▶", () => go(idx + 1), "primary"),
      playBtn,
      btn("⏭ End", () => go(frames.length - 1)),
      count);
    root.append(stage, msg, controls);

    function go(i) {
      if (!frames.length) return;
      idx = Math.max(0, Math.min(frames.length - 1, i));
      stage.innerHTML = "";
      opts.draw(stage, frames[idx], params);
      msg.innerHTML = frames[idx].msg || "";
      count.textContent = `step ${idx + 1} / ${frames.length}`;
      if (idx === frames.length - 1) stop();
    }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = "▶ Play"; }
    function togglePlay() {
      if (timer) return stop();
      if (idx >= frames.length - 1) go(0);
      playBtn.textContent = "⏸ Pause";
      timer = setInterval(() => go(idx + 1), 850);
    }
    function load() {
      stop();
      params = {};
      for (const k in fields) params[k] = fields[k].value;
      try {
        frames = opts.build(params);
      } catch (err) {
        frames = [];
        stage.innerHTML = "";
        msg.innerHTML = "⚠️ " + err.message;
        count.textContent = "";
        return;
      }
      go(0);
    }
    load();
  }

  // ---------- graph drawing ----------
  const PALETTE = ["#f8d5b0", "#b9e3e0", "#f6c4c4", "#d3e8c3", "#dccbf6", "#bfe0f6", "#f6cde3", "#ece0ad"];
  const EDGE_STYLE = {
    base: "stroke:var(--line);stroke-width:3",
    cand: "stroke:var(--accent);stroke-width:5",
    take: "stroke:var(--good);stroke-width:6",
    skip: "stroke:var(--bad);stroke-width:3;stroke-dasharray:6 5",
    tree: "stroke:var(--good);stroke-width:6",
    faded: "stroke:var(--line);stroke-width:2;opacity:.5",
  };
  // G = { nodes:[{id,x,y}], edges:[{a,b,w}] }
  // st = { edge:{i:style}, fill:{id:color}, ring:{id:'cur'|'done'}, label:{id:text}, hideW:bool }
  function drawGraph(G, st) {
    const svg = s("svg", { viewBox: "0 0 440 280", width: 440, height: 280, role: "img" });
    const pos = {};
    G.nodes.forEach((n) => (pos[n.id] = n));
    G.edges.forEach((e, i) => {
      const A = pos[e.a], B = pos[e.b];
      const kind = (st.edge && st.edge[i]) || "base";
      svg.append(s("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, style: EDGE_STYLE[kind] }));
      if (!st.hideW) {
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        svg.append(s("rect", { x: mx - 12, y: my - 11, width: 24, height: 20, rx: 6, style: "fill:var(--panel);stroke:var(--line)" }));
        svg.append(s("text", { x: mx, y: my + 4, "text-anchor": "middle", style: "font:600 12px var(--mono);fill:var(--ink)" }, e.w));
      }
    });
    G.nodes.forEach((n) => {
      const ring = st.ring && st.ring[n.id];
      const fill = (st.fill && st.fill[n.id]) || "var(--panel)";
      const stroke = ring === "cur" ? "var(--accent)" : ring === "done" ? "var(--good)" : "var(--ink)";
      svg.append(s("circle", { cx: n.x, cy: n.y, r: 19, style: `fill:${fill};stroke:${stroke};stroke-width:${ring ? 4 : 2}` }));
      svg.append(s("text", { x: n.x, y: n.y + 5, "text-anchor": "middle", style: "font:700 14px var(--sans);fill:var(--ink)" }, n.id));
      if (st.label && st.label[n.id] != null) {
        svg.append(s("text", { x: n.x, y: n.y + 38, "text-anchor": "middle", style: "font:700 13px var(--mono);fill:var(--accent)" }, st.label[n.id]));
      }
    });
    return svg;
  }

  const DEMO_GRAPH = {
    nodes: [
      { id: 1, x: 50, y: 60 }, { id: 2, x: 210, y: 40 }, { id: 3, x: 380, y: 70 },
      { id: 4, x: 70, y: 215 }, { id: 5, x: 230, y: 190 }, { id: 6, x: 390, y: 220 },
    ],
    edges: [
      { a: 1, b: 2, w: 7 }, { a: 1, b: 4, w: 2 }, { a: 2, b: 3, w: 3 }, { a: 2, b: 5, w: 4 },
      { a: 4, b: 5, w: 5 }, { a: 3, b: 6, w: 2 }, { a: 5, b: 6, w: 6 }, { a: 3, b: 5, w: 8 }, { a: 1, b: 5, w: 9 },
    ],
  };
  const adjOf = (G) => {
    const adj = {};
    G.nodes.forEach((n) => (adj[n.id] = []));
    G.edges.forEach((e, i) => { adj[e.a].push([e.b, e.w, i]); adj[e.b].push([e.a, e.w, i]); });
    return adj;
  };

  // ======================================================================
  // 1) KRUSKAL (MST) with DSU groups shown as colours
  // ======================================================================
  function vizKruskal(root) {
    const G = DEMO_GRAPH;
    player(root, {
      title: "Kruskal's MST: cheapest edge first, never make a loop",
      sub: "Same colour = same group (same leader)",
      inputs: [{ key: "k", label: "Stop when groups =", value: "1", width: 50 }],
      build(p) {
        const K = Math.max(1, Math.min(G.nodes.length, parseInt(p.k) || 1));
        const parent = {};
        G.nodes.forEach((n) => (parent[n.id] = n.id));
        const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
        const snap = () => {
          const fill = {}, leaders = [];
          G.nodes.forEach((n) => {
            const L = find(n.id);
            if (!leaders.includes(L)) leaders.push(L);
            fill[n.id] = PALETTE[leaders.indexOf(L) % PALETTE.length];
          });
          const label = {};
          G.nodes.forEach((n) => (label[n.id] = "leader " + find(n.id)));
          return { fill, label };
        };
        const order = G.edges.map((_, i) => i).sort((a, b) => G.edges[a].w - G.edges[b].w);
        const est = {};
        const frames = [];
        let groups = G.nodes.length, total = 0;
        frames.push({ ...snap(), edge: {}, msg: `Start: every dot is <b>its own group</b> (${groups} groups). Total cost = 0.` });
        frames.push({ ...snap(), edge: {}, msg: "Sort all edges by cost: " + order.map((i) => `${G.edges[i].a}–${G.edges[i].b}(<b>${G.edges[i].w}</b>)`).join(", ") });
        for (const i of order) {
          const e = G.edges[i];
          if (groups === K) {
            frames.push({ ...snap(), edge: { ...est }, msg: `groups = ${groups} = K → <b>stop</b>. Any more edges would merge groups we want to keep apart.` });
            break;
          }
          const la = find(e.a), lb = find(e.b);
          frames.push({ ...snap(), edge: { ...est, [i]: "cand" }, msg: `Look at edge <b>${e.a}–${e.b}</b> (cost ${e.w}). leader(${e.a}) = ${la}, leader(${e.b}) = ${lb}.` });
          if (la !== lb) {
            parent[la] = lb;
            groups--; total += e.w;
            est[i] = "take";
            frames.push({ ...snap(), edge: { ...est }, msg: `Different leaders → <b style="color:var(--good)">take it</b> and join the groups. total = ${total}, groups = ${groups}.` });
          } else {
            est[i] = "skip";
            frames.push({ ...snap(), edge: { ...est }, msg: `Same leader → they're already connected. Taking it makes a <b style="color:var(--bad)">loop</b>, so skip it.` });
          }
        }
        frames.push({ ...snap(), edge: { ...est }, msg: `Done. Total cost = <b>${total}</b> with ${groups} group(s). Green edges are the answer.` });
        return frames;
      },
      draw(stage, f) { stage.append(drawGraph(G, f)); },
    });
  }

  // ======================================================================
  // 2) SHORTEST PATH: Dijkstra or BFS on the same graph
  // ======================================================================
  function vizSP(root) {
    const G = DEMO_GRAPH;
    const adj = adjOf(G);
    player(root, {
      title: "Shortest path: Dijkstra (weights) vs BFS (count edges)",
      sub: "The number under a dot = best distance found so far",
      inputs: [{ key: "src", label: "Start dot", value: "1", width: 50 }],
      selects: [{ key: "algo", label: "Algorithm", options: [["dij", "Dijkstra (sum of weights)"], ["bfs", "BFS (number of edges)"]] }],
      build(p) {
        const src = parseInt(p.src);
        if (!adj[src]) throw new Error("Start dot must be 1–6.");
        const frames = [];
        const dist = {}, done = {}, via = {};
        G.nodes.forEach((n) => (dist[n.id] = Infinity));
        dist[src] = 0;
        const lab = () => { const L = {}; for (const k in dist) L[k] = dist[k] === Infinity ? INF : dist[k]; return L; };
        const treeEdges = () => { const E = {}; for (const v in via) E[via[v]] = "tree"; return E; };
        const ring = (cur) => { const R = {}; for (const k in done) R[k] = "done"; if (cur != null) R[cur] = "cur"; return R; };

        if (p.algo === "bfs") {
          const q = [src];
          const side = () => `<b>Queue (front → back):</b> [ ${q.join(", ")} ]`;
          frames.push({ label: lab(), ring: ring(), hideW: true, edge: {}, side: side(), msg: `BFS ignores weights. dist[${src}] = 0, put ${src} in the queue.` });
          while (q.length) {
            const u = q.shift();
            done[u] = true;
            frames.push({ label: lab(), ring: ring(u), hideW: true, edge: treeEdges(), side: side(), msg: `Take <b>${u}</b> from the front of the queue (dist ${dist[u]}).` });
            for (const [v, , ei] of adj[u]) {
              if (dist[v] === Infinity) {
                dist[v] = dist[u] + 1; via[v] = ei; q.push(v);
                frames.push({ label: lab(), ring: ring(u), hideW: true, edge: { ...treeEdges(), [ei]: "cand" }, side: side(), msg: `${v} not seen yet → dist[${v}] = ${dist[u]} + 1 = <b>${dist[v]}</b>, push ${v}.` });
              }
            }
          }
          frames.push({ label: lab(), ring: ring(), hideW: true, edge: treeEdges(), side: side(), msg: "Queue empty → done. Each number = fewest edges from the start." });
          return frames;
        }

        // Dijkstra with a (lazy) priority queue
        let pq = [[0, src]];
        const side = () => "<b>Priority queue (smallest first):</b><br>" + (pq.length ? pq.slice().sort((a, b) => a[0] - b[0]).map(([d, v]) => `(${d}, ${v})`).join(" ") : "empty");
        frames.push({ label: lab(), ring: ring(), edge: {}, side: side(), msg: `dist[${src}] = 0, every other dot = ∞. Push (0, ${src}).` });
        while (pq.length) {
          pq.sort((a, b) => a[0] - b[0]);
          const [d, u] = pq.shift();
          if (done[u] || d > dist[u]) {
            frames.push({ label: lab(), ring: ring(), edge: treeEdges(), side: side(), msg: `Pop (${d}, ${u}), but ${u} is already final with a smaller distance → <b>skip old entry</b>.` });
            continue;
          }
          done[u] = true;
          frames.push({ label: lab(), ring: ring(u), edge: treeEdges(), side: side(), msg: `Pop the smallest: <b>${u}</b> with dist ${d}. This is now <b>final</b>.` });
          for (const [v, w, ei] of adj[u]) {
            if (done[v]) continue;
            if (dist[u] + w < dist[v]) {
              const old = dist[v] === Infinity ? INF : dist[v];
              dist[v] = dist[u] + w; via[v] = ei; pq.push([dist[v], v]);
              frames.push({ label: lab(), ring: ring(u), edge: { ...treeEdges(), [ei]: "cand" }, side: side(), msg: `Edge ${u}→${v} (w ${w}): ${dist[u]} + ${w} = ${dist[v]} &lt; ${old} → <b style="color:var(--good)">update</b> dist[${v}] = ${dist[v]}.` });
            } else {
              frames.push({ label: lab(), ring: ring(u), edge: { ...treeEdges(), [ei]: "skip" }, side: side(), msg: `Edge ${u}→${v} (w ${w}): ${dist[u]} + ${w} = ${dist[u] + w} is not better than ${dist[v]} → no change.` });
            }
          }
        }
        frames.push({ label: lab(), ring: ring(), edge: treeEdges(), side: side(), msg: "Queue empty → done. Green edges = the shortest-path tree." });
        return frames;
      },
      draw(stage, f) {
        stage.append(drawGraph(G, f));
        stage.append(h("div", { class: "viz-side", html: f.side || "" }));
      },
    });
  }

  // ======================================================================
  // helper: draw a 2D table of cells
  // grid = array of rows; each cell {t:text, c:class}
  // ======================================================================
  function drawCells(grid) {
    const cols = Math.max(...grid.map((r) => r.length));
    const wrap = h("div", { class: "cells", style: `grid-template-columns: repeat(${cols}, auto)` });
    grid.forEach((row) => row.forEach((c) => wrap.append(h("div", { class: "cell " + (c.c || "") }, c.t == null ? "" : c.t))));
    return h("div", { style: "overflow-x:auto;max-width:100%" }, wrap);
  }

  // ======================================================================
  // 3) DP: LCS table (and "repeated subsequence" = LCS of S with itself, i != j)
  // ======================================================================
  function vizLCS(root) {
    player(root, {
      title: "DP table: LCS (longest common subsequence)",
      sub: "Blue = filling now, orange = cells it looks at",
      inputs: [
        { key: "a", label: "A =", value: "ABCBDA", width: 110 },
        { key: "b", label: "B =", value: "BDCABA", width: 110 },
      ],
      selects: [{ key: "mode", label: "Mode", options: [["lcs", "LCS of A and B"], ["rep", "Repeated in A (B = A, i ≠ j)"]] }],
      build(p) {
        const A = p.a.trim();
        const B = p.mode === "rep" ? A : p.b.trim();
        if (!A || !B) throw new Error("Type some letters.");
        if (A.length > 10 || B.length > 10) throw new Error("Keep strings ≤ 10 letters so the table fits.");
        const n = A.length, m = B.length;
        const T = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
        const frames = [];
        const grid = (ci, cj, from, path) => {
          const rows = [];
          rows.push([{ t: "", c: "head" }, { t: "∅", c: "head" }, ...B.split("").map((ch, j) => ({ t: `${ch}`, c: "head" }))]);
          for (let i = 0; i <= n; i++) {
            const row = [{ t: i === 0 ? "∅" : A[i - 1], c: "head" }];
            for (let j = 0; j <= m; j++) {
              const known = i === 0 || j === 0 || i < ci || (i === ci && j <= cj);
              let c = known ? "done" : "";
              if (from.some(([x, y]) => x === i && y === j)) c = "from";
              if (i === ci && j === cj) c = "cur";
              if (path && path.has(i + "," + j)) c = "ans";
              row.push({ t: known ? T[i][j] : "", c });
            }
            rows.push(row);
          }
          return rows;
        };
        frames.push({ grid: grid(0, m, [], null), msg: "Row 0 and column 0 are <b>0</b>: an empty string has nothing in common with anything (base case)." });
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= m; j++) {
            const same = A[i - 1] === B[j - 1] && (p.mode !== "rep" || i !== j);
            let msg;
            if (same) {
              T[i][j] = T[i - 1][j - 1] + 1;
              msg = `A[${i}]='${A[i - 1]}' and B[${j}]='${B[j - 1]}' <b>match</b> → pair them: 1 + T[${i - 1}][${j - 1}] = 1 + ${T[i - 1][j - 1]} = <b>${T[i][j]}</b>`;
              frames.push({ grid: grid(i, j, [[i - 1, j - 1]]), msg });
            } else {
              T[i][j] = Math.max(T[i - 1][j], T[i][j - 1]);
              const why = A[i - 1] === B[j - 1] ? `Same letter but <b>same position</b> (i = j) → not allowed.` : `'${A[i - 1]}' ≠ '${B[j - 1]}'.`;
              msg = `${why} Drop one letter: max(up T[${i - 1}][${j}] = ${T[i - 1][j]}, left T[${i}][${j - 1}] = ${T[i][j - 1]}) = <b>${T[i][j]}</b>`;
              frames.push({ grid: grid(i, j, [[i - 1, j], [i, j - 1]]), msg });
            }
          }
        }
        // traceback
        const path = new Set();
        let i = n, j = m, word = "";
        while (i > 0 && j > 0) {
          path.add(i + "," + j);
          const same = A[i - 1] === B[j - 1] && (p.mode !== "rep" || i !== j);
          if (same) { word = A[i - 1] + word; i--; j--; }
          else if (T[i - 1][j] >= T[i][j - 1]) i--;
          else j--;
        }
        frames.push({ grid: grid(n + 1, 0, [], path), msg: `Answer = bottom-right cell = <b>${T[n][m]}</b>. Walking back (green) gives one answer: "<b>${word || "(empty)"}</b>".` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 4) DP: coins (min coins / count ways), 1D table
  // ======================================================================
  function vizCoins(root) {
    player(root, {
      title: "1D DP: coins",
      sub: "dp[x] is built from smaller x",
      inputs: [
        { key: "coins", label: "Coins", value: "1 3 4", width: 90 },
        { key: "t", label: "Target", value: "6", width: 50 },
      ],
      selects: [{ key: "mode", label: "Question", options: [["min", "Fewest coins to make x"], ["ways", "Number of ways to make x"]] }],
      build(p) {
        const C = [...new Set(nums(p.coins).filter((c) => c > 0))].sort((a, b) => a - b);
        const T = parseInt(p.t);
        if (!C.length) throw new Error("Give at least one positive coin.");
        if (!(T >= 1 && T <= 30)) throw new Error("Target must be 1–30.");
        const frames = [];
        const row = (dp, cur, from, fmt) => [
          [{ t: "x", c: "head" }, ...dp.map((_, x) => ({ t: x, c: "head" }))],
          [{ t: "dp", c: "head" }, ...dp.map((v, x) => ({ t: fmt(v), c: x === cur ? "cur" : from.includes(x) ? "from" : v !== null ? "done" : "" }))],
        ];
        if (p.mode === "min") {
          const dp = Array(T + 1).fill(null);
          dp[0] = 0;
          const fmt = (v) => (v === null ? "" : v === Infinity ? INF : v);
          frames.push({ grid: row(dp, -1, [], fmt), msg: "dp[0] = 0: making 0 needs 0 coins (base case)." });
          for (let x = 1; x <= T; x++) {
            let best = Infinity; const from = [], parts = [];
            for (const c of C) {
              if (c <= x && dp[x - c] !== Infinity) { from.push(x - c); parts.push(`dp[${x - c}]+1 = ${dp[x - c] + 1}`); best = Math.min(best, dp[x - c] + 1); }
            }
            dp[x] = best;
            frames.push({ grid: row(dp, x, from, fmt), msg: `x = ${x}: last coin could be ${C.filter((c) => c <= x).join(" or ") || "nothing"} → ${parts.join(", ") || "impossible"} → dp[${x}] = <b>${fmt(best)}</b>` });
          }
          frames.push({ grid: row(dp, T, [], fmt), msg: `Answer dp[${T}] = <b>${fmt(dp[T])}</b>. Note greedy "biggest coin first" would do 4+1+1 = 3 coins for 6, but DP finds 3+3 = 2.` });
        } else {
          const dp = Array(T + 1).fill(0);
          dp[0] = 1;
          const fmt = (v) => v;
          frames.push({ grid: row(dp, 0, [], fmt), msg: "dp[0] = 1: there is exactly one way to make 0 (use nothing). Coins go in the <b>outer</b> loop so order doesn't matter (1+3 = 3+1)." });
          for (const c of C) {
            for (let x = c; x <= T; x++) {
              dp[x] += dp[x - c];
              frames.push({ grid: row(dp, x, [x - c], fmt), msg: `coin ${c}, x = ${x}: dp[${x}] += dp[${x - c}] → <b>${dp[x]}</b> (ways that end with a ${c})` });
            }
          }
          frames.push({ grid: row(dp, T, [], fmt), msg: `Answer dp[${T}] = <b>${dp[T]}</b> ways.` });
        }
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 5) DP: LIS O(N^2)
  // ======================================================================
  function vizLIS(root) {
    player(root, {
      title: "1D DP: LIS (longest increasing subsequence)",
      sub: "dp[i] = longest increasing run that ENDS at i",
      inputs: [{ key: "a", label: "Array", value: "3 1 4 1 5 9 2 6", width: 200 }],
      build(p) {
        const a = nums(p.a);
        if (!a.length || a.length > 14) throw new Error("Give 1–14 numbers.");
        const n = a.length, dp = Array(n).fill(null), prev = Array(n).fill(-1);
        const frames = [];
        const grid = (cur, from, ans) => [
          [{ t: "i", c: "head" }, ...a.map((_, i) => ({ t: i, c: "head" }))],
          [{ t: "a", c: "head" }, ...a.map((v, i) => ({ t: v, c: ans && ans.has(i) ? "ans" : i === cur ? "cur" : from.includes(i) ? "from" : "" }))],
          [{ t: "dp", c: "head" }, ...dp.map((v, i) => ({ t: v ?? "", c: i === cur ? "cur" : v !== null ? "done" : "" }))],
        ];
        for (let i = 0; i < n; i++) {
          dp[i] = 1; const from = [];
          for (let j = 0; j < i; j++) if (a[j] < a[i]) { from.push(j); if (dp[j] + 1 > dp[i]) { dp[i] = dp[j] + 1; prev[i] = j; } }
          frames.push({ grid: grid(i, from), msg: from.length ? `a[${i}] = ${a[i]}. Smaller numbers before it: ${from.map((j) => `a[${j}]=${a[j]} (dp ${dp[j]})`).join(", ")} → dp[${i}] = 1 + best = <b>${dp[i]}</b>` : `a[${i}] = ${a[i]}. Nothing smaller before it → start a new run: dp[${i}] = <b>1</b>` });
        }
        let best = 0;
        for (let i = 1; i < n; i++) if (dp[i] > dp[best]) best = i;
        const ans = new Set(); const seq = [];
        for (let k = best; k !== -1; k = prev[k]) { ans.add(k); seq.unshift(a[k]); }
        frames.push({ grid: grid(-1, [], ans), msg: `Answer = the <b>biggest</b> dp value = <b>${dp[best]}</b> (not dp[n-1]!). One LIS: ${seq.join(" → ")}` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 6) BINARY SEARCH: lower_bound / upper_bound
  // ======================================================================
  function vizBinary(root) {
    player(root, {
      title: "Binary search: cut the search area in half every step",
      sub: "Grey = thrown away. Answer is always inside [lo, hi)",
      inputs: [
        { key: "a", label: "Sorted array", value: "2 3 5 5 5 8 11 13 17 20", width: 220 },
        { key: "x", label: "x =", value: "5", width: 50 },
      ],
      selects: [{ key: "mode", label: "Find", options: [["lb", "lower_bound: first value ≥ x"], ["ub", "upper_bound: first value > x"]] }],
      build(p) {
        const a = nums(p.a).sort((u, v) => u - v);
        const x = Number(p.x);
        if (!a.length || a.length > 16) throw new Error("Give 1–16 numbers.");
        if (Number.isNaN(x)) throw new Error("x must be a number.");
        const ok = (v) => (p.mode === "lb" ? v >= x : v > x);
        const cond = p.mode === "lb" ? "≥" : ">";
        const frames = [];
        const grid = (lo, hi, mid, done) => [
          [{ t: "i", c: "head" }, ...a.map((_, i) => ({ t: i, c: "head" })), { t: "end", c: "head" }],
          [{ t: "a", c: "head" }, ...a.map((v, i) => ({ t: v, c: done && i === lo ? "ans" : i === mid ? "mid" : i < lo || i >= hi ? "dim" : "win" })), { t: "", c: done && lo === a.length ? "ans" : "dim" }],
          [{ t: "", c: "head" }, ...a.map((_, i) => ({ t: [i === lo ? "lo" : "", i === mid ? "mid" : "", i === hi ? "hi" : ""].filter(Boolean).join("/"), c: "head" })), { t: hi === a.length ? (lo === a.length ? "lo/hi" : "hi") : "", c: "head" }],
        ];
        let lo = 0, hi = a.length;
        frames.push({ grid: grid(lo, hi, -1), msg: `Start: lo = 0, hi = n = ${a.length}. We want the first index where a[i] ${cond} ${x}.` });
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (ok(a[mid])) {
            frames.push({ grid: grid(lo, hi, mid), msg: `mid = (${lo}+${hi})/2 = ${mid}, a[mid] = ${a[mid]} ${cond} ${x} ✔ → answer is mid <b>or left of it</b> → hi = ${mid}` });
            hi = mid;
          } else {
            frames.push({ grid: grid(lo, hi, mid), msg: `mid = (${lo}+${hi})/2 = ${mid}, a[mid] = ${a[mid]} is not ${cond} ${x} ✘ → answer is <b>right of mid</b> → lo = ${mid + 1}` });
            lo = mid + 1;
          }
        }
        frames.push({ grid: grid(lo, hi, -1, true), msg: lo < a.length ? `lo = hi = ${lo} → answer index <b>${lo}</b> (a[${lo}] = ${a[lo]}). In C++: <code>${p.mode === "lb" ? "lower" : "upper"}_bound(a.begin(), a.end(), ${x}) - a.begin()</code>` : `lo = hi = n → <b>no such value</b> (C++ returns a.end()).` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 7) GREEDY: interval scheduling (right rule vs wrong rules)
  // ======================================================================
  function vizIntervals(root) {
    player(root, {
      title: "Greedy: pick the most non-overlapping intervals",
      sub: "Try the wrong rules too, and see them lose",
      inputs: [{ key: "iv", label: "Intervals start-end", value: "1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11, 8-12, 2-14, 12-16", width: 330 }],
      selects: [{ key: "rule", label: "Sort by", options: [["end", "END time (correct ✔)"], ["start", "START time (wrong)"], ["len", "SHORTEST first (wrong)"]] }],
      build(p) {
        const iv = p.iv.split(",").map((t) => t.trim()).filter(Boolean).map((t, k) => {
          const m = t.match(/^(-?\d+)\s*-\s*(-?\d+)$/);
          if (!m) throw new Error(`Can't read "${t}". Use start-end, like 3-7.`);
          const s0 = +m[1], e0 = +m[2];
          if (e0 <= s0) throw new Error(`"${t}": end must be after start.`);
          return { s: s0, e: e0, name: String.fromCharCode(65 + k) };
        });
        if (iv.length > 14) throw new Error("Max 14 intervals.");
        const key = { end: (x) => x.e, start: (x) => x.s, len: (x) => x.e - x.s }[p.rule];
        iv.sort((x, y) => key(x) - key(y) || x.e - y.e);
        const lo = Math.min(...iv.map((x) => x.s)), hi = Math.max(...iv.map((x) => x.e));
        const state = iv.map(() => "");
        const frames = [];
        const taken = [];
        const overlaps = (x) => taken.some((t) => x.s < t.e && t.s < x.e);
        const label = { end: "end time", start: "start time", len: "length" }[p.rule];
        frames.push({ iv, lo, hi, state: [...state], cur: -1, msg: `Sorted by <b>${label}</b>. Now go top to bottom: take it if it doesn't overlap anything taken.` });
        iv.forEach((x, k) => {
          if (!overlaps(x)) {
            taken.push(x); state[k] = "take";
            frames.push({ iv, lo, hi, state: [...state], cur: k, msg: `${x.name} [${x.s}, ${x.e}) fits → <b style="color:var(--good)">take</b>. Taken so far: ${taken.length}` });
          } else {
            state[k] = "skip";
            frames.push({ iv, lo, hi, state: [...state], cur: k, msg: `${x.name} [${x.s}, ${x.e}) overlaps something we took → <b style="color:var(--bad)">skip</b>.` });
          }
        });
        frames.push({ iv, lo, hi, state: [...state], cur: -1, msg: `Result with "${label}": <b>${taken.length}</b> intervals.` + (p.rule === "end" ? " Ending early leaves the most room for the rest, which is why this rule is always best." : " Now switch to END time and compare. The end-time rule is never worse.") });
        return frames;
      },
      draw(stage, f) {
        const wrap = h("div", { class: "timeline", style: "width:100%;max-width:640px" });
        const span = f.hi - f.lo || 1;
        f.iv.forEach((x, k) => {
          const bar = h("div", { class: "tl-bar " + f.state[k] + (k === f.cur ? " cur" : ""), style: `left:${((x.s - f.lo) / span) * 100}%;width:${((x.e - x.s) / span) * 100}%` }, `${x.name} ${x.s}–${x.e}`);
          wrap.append(h("div", { class: "tl-row" }, bar));
        });
        stage.append(wrap);
      },
    });
  }

  // ======================================================================
  // 8) GREEDY + priority queue: join ropes for the least total cost
  // ======================================================================
  function vizRopes(root) {
    player(root, {
      title: "Greedy + priority queue: always join the two smallest",
      sub: "Joining a and b costs a + b",
      inputs: [{ key: "a", label: "Rope lengths", value: "8 4 6 12 3", width: 160 }],
      build(p) {
        let pq = nums(p.a).filter((x) => x > 0);
        if (pq.length < 2 || pq.length > 10) throw new Error("Give 2–10 positive numbers.");
        const original = pq.slice();
        const frames = [];
        let cost = 0;
        const view = (hl) => [[{ t: "heap", c: "head" }, ...pq.slice().sort((a, b) => a - b).map((v, i) => ({ t: v, c: i < hl ? "mid" : "" }))]];
        frames.push({ grid: view(0), msg: "Put every length in a min-heap (<code>priority_queue</code> with <code>greater</code>)." });
        while (pq.length > 1) {
          pq.sort((a, b) => a - b);
          frames.push({ grid: view(2), msg: `The two smallest are <b>${pq[0]}</b> and <b>${pq[1]}</b>.` });
          const a = pq.shift(), b = pq.shift();
          cost += a + b; pq.push(a + b);
          frames.push({ grid: view(0), msg: `Join them: cost ${a} + ${b} = ${a + b}, push ${a + b} back. Total cost = <b>${cost}</b>` });
        }
        // compare with "join in the given order"
        let naive = 0, cur = original[0];
        for (let i = 1; i < original.length; i++) { cur += original[i]; naive += cur; }
        frames.push({ grid: view(0), msg: `Done. Greedy cost = <b>${cost}</b>. Joining left to right in the given order would cost ${naive}. Small ropes get re-paid every time, so join them first.` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 9) TWO POINTERS: longest window with sum <= S
  // ======================================================================
  function vizWindow(root) {
    player(root, {
      title: "Two pointers / sliding window: longest part with sum ≤ S",
      sub: "r always moves right; l only moves right when the window breaks the rule",
      inputs: [
        { key: "a", label: "Array (≥ 0)", value: "2 1 3 4 1 1 2 5 1", width: 180 },
        { key: "s", label: "S =", value: "7", width: 50 },
      ],
      build(p) {
        const a = nums(p.a), S = Number(p.s);
        if (!a.length || a.length > 16) throw new Error("Give 1–16 numbers.");
        if (a.some((x) => x < 0)) throw new Error("Numbers must be ≥ 0 (otherwise the window trick doesn't work).");
        const frames = [];
        const grid = (l, r, best) => [
          [{ t: "i", c: "head" }, ...a.map((_, i) => ({ t: i, c: "head" }))],
          [{ t: "a", c: "head" }, ...a.map((v, i) => ({ t: v, c: i >= l && i <= r ? "win" : best && i >= best[0] && i <= best[1] ? "ans" : "" }))],
          [{ t: "", c: "head" }, ...a.map((_, i) => ({ t: [i === l ? "l" : "", i === r ? "r" : ""].filter(Boolean).join(" "), c: "head" }))],
        ];
        let l = 0, sum = 0, best = 0, bl = 0, br = -1;
        for (let r = 0; r < a.length; r++) {
          sum += a[r];
          frames.push({ grid: grid(l, r), msg: `Move r to ${r}: add ${a[r]} → sum = ${sum}` });
          while (sum > S) {
            sum -= a[l]; l++;
            frames.push({ grid: grid(l, r), msg: `sum &gt; ${S} → remove a[${l - 1}] and move l to ${l} → sum = ${sum}` });
          }
          if (r - l + 1 > best) { best = r - l + 1; bl = l; br = r; frames.push({ grid: grid(l, r), msg: `Window [${l}..${r}] is OK. New best length = <b>${best}</b>` }); }
        }
        frames.push({ grid: grid(-1, -2, [bl, br]), msg: `Answer: length <b>${best}</b> (indexes ${bl}..${br}). Each pointer moves at most n times → O(n), not O(n²).` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 10) PREFIX SUM 1D
  // ======================================================================
  function vizPrefix(root) {
    player(root, {
      title: "Prefix sum: any range sum in O(1)",
      sub: "P[i] = a[1] + … + a[i]",
      inputs: [
        { key: "a", label: "a[1..n]", value: "5 2 7 1 3 6 4", width: 170 },
        { key: "l", label: "l =", value: "3", width: 40 },
        { key: "r", label: "r =", value: "6", width: 40 },
      ],
      build(p) {
        const a = [0, ...nums(p.a)];
        const n = a.length - 1;
        const L = parseInt(p.l), R = parseInt(p.r);
        if (n < 1 || n > 14) throw new Error("Give 1–14 numbers.");
        if (!(L >= 1 && R <= n && L <= R)) throw new Error(`Need 1 ≤ l ≤ r ≤ ${n}.`);
        const P = Array(n + 1).fill(null); P[0] = 0;
        const frames = [];
        const grid = (cur, q) => [
          [{ t: "i", c: "head" }, ...a.map((_, i) => ({ t: i, c: "head" }))],
          [{ t: "a", c: "head" }, ...a.map((v, i) => ({ t: i === 0 ? "" : v, c: q && i >= L && i <= R ? "win" : i === cur ? "from" : "" }))],
          [{ t: "P", c: "head" }, ...P.map((v, i) => ({ t: v ?? "", c: q && (i === R || i === L - 1) ? (i === R ? "ans" : "mid") : i === cur ? "cur" : i === cur - 1 ? "from" : v !== null ? "done" : "" }))],
        ];
        frames.push({ grid: grid(0), msg: "P[0] = 0 (sum of nothing)." });
        for (let i = 1; i <= n; i++) { P[i] = P[i - 1] + a[i]; frames.push({ grid: grid(i), msg: `P[${i}] = P[${i - 1}] + a[${i}] = ${P[i - 1]} + ${a[i]} = <b>${P[i]}</b>` }); }
        frames.push({ grid: grid(-1, true), msg: `sum(a[${L}..${R}]) = P[${R}] − P[${L - 1}] = ${P[R]} − ${P[L - 1]} = <b>${P[R] - P[L - 1]}</b>. One subtraction, no loop.` });
        return frames;
      },
      draw(stage, f) { stage.append(drawCells(f.grid)); },
    });
  }

  // ======================================================================
  // 11) PREFIX SUM 2D: click two corners
  // ======================================================================
  function vizPrefix2D(root) {
    root.classList.add("viz");
    const A = [
      [3, 1, 4, 1, 5, 9],
      [2, 6, 5, 3, 5, 8],
      [9, 7, 9, 3, 2, 3],
      [8, 4, 6, 2, 6, 4],
      [3, 3, 8, 3, 2, 7],
    ];
    const R = A.length, C = A[0].length;
    const P = Array.from({ length: R + 1 }, () => Array(C + 1).fill(0));
    for (let i = 1; i <= R; i++) for (let j = 1; j <= C; j++) P[i][j] = A[i - 1][j - 1] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
    let first = null, rect = null;
    const msg = h("div", { class: "viz-msg" });
    const stage = h("div", { class: "viz-stage" });
    root.append(h("div", { class: "viz-title" }, h("span", {}, "2D prefix sum: click a top-left cell, then a bottom-right cell"), h("small", {}, "left = the grid a, right = the table P")), stage, msg);

    function render() {
      stage.innerHTML = "";
      const g = h("div", { class: "cells", style: `grid-template-columns: repeat(${C + 1}, auto)` });
      g.append(h("div", { class: "cell head" }, ""));
      for (let j = 1; j <= C; j++) g.append(h("div", { class: "cell head" }, j));
      for (let i = 1; i <= R; i++) {
        g.append(h("div", { class: "cell head" }, i));
        for (let j = 1; j <= C; j++) {
          let c = "";
          if (rect && i >= rect[0] && i <= rect[2] && j >= rect[1] && j <= rect[3]) c = "win";
          if (first && first[0] === i && first[1] === j) c = "cur";
          const cell = h("div", { class: "cell " + c, style: "cursor:pointer", title: `row ${i}, col ${j}` }, A[i - 1][j - 1]);
          cell.addEventListener("click", () => pick(i, j));
          g.append(cell);
        }
      }
      const pg = h("div", { class: "cells", style: `grid-template-columns: repeat(${C + 2}, auto)` });
      pg.append(h("div", { class: "cell head" }, "P"));
      for (let j = 0; j <= C; j++) pg.append(h("div", { class: "cell head" }, j));
      const marks = {};
      if (rect) {
        const [r1, c1, r2, c2] = rect;
        marks[`${r2},${c2}`] = "ans"; marks[`${r1 - 1},${c2}`] = "hi"; marks[`${r2},${c1 - 1}`] = "hi"; marks[`${r1 - 1},${c1 - 1}`] = "lo";
      }
      for (let i = 0; i <= R; i++) {
        pg.append(h("div", { class: "cell head" }, i));
        for (let j = 0; j <= C; j++) pg.append(h("div", { class: "cell " + (marks[`${i},${j}`] || (i === 0 || j === 0 ? "dim" : "")) }, P[i][j]));
      }
      stage.append(g, pg);
    }
    function pick(i, j) {
      if (!first || rect) { first = [i, j]; rect = null; msg.innerHTML = `Top-left = (${i}, ${j}). Now click the bottom-right cell.`; }
      else {
        const r1 = Math.min(first[0], i), c1 = Math.min(first[1], j), r2 = Math.max(first[0], i), c2 = Math.max(first[1], j);
        rect = [r1, c1, r2, c2]; first = null;
        let brute = 0;
        for (let x = r1; x <= r2; x++) for (let y = c1; y <= c2; y++) brute += A[x - 1][y - 1];
        const v = P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1];
        msg.innerHTML = `sum = P[${r2}][${c2}] − P[${r1 - 1}][${c2}] − P[${r2}][${c1 - 1}] + P[${r1 - 1}][${c1 - 1}] = ${P[r2][c2]} − ${P[r1 - 1][c2]} − ${P[r2][c1 - 1]} + ${P[r1 - 1][c1 - 1]} = <b>${v}</b> (checking by adding every cell: ${brute} ✔). <br><span style="color:var(--good)">green</span> = big rectangle, <span style="color:var(--bad)">red</span> = cut off top & left, <span style="color:var(--good)">underline</span> = the corner got cut twice, add it back.`;
      }
      render();
    }
    msg.innerHTML = "Click any cell in the left grid to start.";
    render();
  }

  // ======================================================================
  // 12) Complexity calculator
  // ======================================================================
  function vizComplexity(root) {
    root.classList.add("viz");
    const input = h("input", { type: "text", value: "100000", style: "width:120px", "aria-label": "N" });
    const out = h("div");
    root.append(h("div", { class: "viz-title" }, h("span", {}, "Will it be fast enough? Type N from the problem"), h("small", {}, "≈ 100 million simple steps per second")),
      h("div", { class: "viz-controls" }, h("label", {}, "N = "), input), out);
    const rows = [
      ["O(log N)", (n) => Math.log2(Math.max(n, 2)), "binary search"],
      ["O(N)", (n) => n, "one loop, two pointers, BFS"],
      ["O(N log N)", (n) => n * Math.log2(Math.max(n, 2)), "sort, set/map, priority queue, Dijkstra"],
      ["O(N²)", (n) => n * n, "two nested loops, 2-string DP"],
      ["O(N³)", (n) => n ** 3, "three nested loops"],
      ["O(2ᴺ)", (n) => 2 ** Math.min(n, 1100), "try every subset, bitmask DP"],
      ["O(N!)", (n) => { let f = 1; for (let i = 2; i <= Math.min(n, 170); i++) f *= i; return f; }, "try every order"],
    ];
    function update() {
      const n = Math.max(1, Number(input.value.replace(/[, _]/g, "")) || 1);
      const t = h("table", {}, h("tr", {}, h("th", {}, "Complexity"), h("th", {}, "Steps for this N"), h("th", {}, "Verdict (1 s limit)"), h("th", {}, "Typical code")));
      rows.forEach(([name, f, ex]) => {
        const v = f(n);
        const verdict = v <= 1e8 ? ["✔ fast", "green"] : v <= 5e8 ? ["⚠ risky", "orange"] : ["✘ too slow", "red"];
        const shown = !isFinite(v) || v > 1e18 ? "way too many" : v >= 1e6 ? v.toExponential(1).replace("e+", " × 10^") : Math.round(v).toLocaleString();
        t.append(h("tr", {}, h("td", {}, h("b", {}, name)), h("td", {}, shown), h("td", {}, h("span", { class: "pill " + verdict[1] }, verdict[0])), h("td", {}, ex)));
      });
      out.innerHTML = "";
      out.append(h("div", { class: "tablewrap" }, t));
    }
    input.addEventListener("input", update);
    update();
  }

  // ======================================================================
  // 13) "Which algorithm?" quiz (home page)
  // ======================================================================
  function vizQuiz(root) {
    root.classList.add("viz", "quiz");
    const Q = [
      ["Find the fewest moves for a knight to go from A to B on a chessboard.", "BFS", "Every move costs the same (1), so it's 'fewest steps' → BFS."],
      ["Cities with roads of different lengths. Find the shortest travel time from city 1 to city N.", "Dijkstra", "Edges have different weights and we want the minimum sum → Dijkstra."],
      ["Connect all N houses with cables so every house is reachable. Cable cost differs. Minimise total cost.", "MST", "'Connect everything' plus 'cheapest total' → MST (Kruskal + DSU)."],
      ["How many different ways can you climb N stairs taking 1 or 2 steps at a time?", "DP", "'How many ways' where each step depends on smaller answers → DP: ways[n] = ways[n-1] + ways[n-2]."],
      ["N meetings with start/end times, one room. Hold as many meetings as possible.", "Greedy", "Classic greedy: sort by end time, take whatever fits."],
      ["Sorted list of 100,000 prices. For each of 100,000 queries, find the cheapest price ≥ X.", "Binary search", "Sorted data plus 'first value ≥ X' → lower_bound, O(log N) per query."],
      ["Two DNA strings, length ≤ 2000. Find the longest sequence that appears in both (not necessarily next to each other).", "DP", "Two strings and 'longest common…' → the LCS table, O(N·M)."],
      ["Many queries: 'are city A and city B connected?' while roads are being added.", "MST", "This is DSU (the helper inside Kruskal): join() and findLeader()."],
      ["Array of 100,000 positive numbers. Find the longest block whose sum is ≤ S.", "Two pointers", "Positive numbers with a 'longest window' → move l and r, O(N)."],
      ["Always serve the customer with the highest priority next; customers keep arriving.", "Priority queue", "'Always take the biggest/smallest right now' → priority_queue."],
    ];
    const opts = ["BFS", "Dijkstra", "MST", "DP", "Greedy", "Binary search", "Two pointers", "Priority queue"];
    let k = 0, score = 0, answered = false;
    const qEl = h("div", { style: "font-size:17px;margin:4px 0 10px" });
    const btns = h("div");
    const res = h("div", { class: "result" });
    const nextB = h("button", { class: "btn primary", style: "margin-top:10px", onclick: () => { k = (k + 1) % Q.length; if (k === 0) score = 0; show(); } }, "Next question ▶");
    const sc = h("div", { style: "color:var(--muted);font-size:13px" });
    root.append(h("div", { class: "viz-title" }, h("span", {}, "Quick quiz: which tool fits?"), sc), qEl, btns, res, nextB);
    function show() {
      answered = false;
      qEl.textContent = `Q${k + 1}. ${Q[k][0]}`;
      res.innerHTML = "";
      btns.innerHTML = "";
      sc.textContent = `score ${score}/${k}`;
      opts.forEach((o) => btns.append(h("button", { class: "btn", onclick: (e) => answer(o, e.target) }, o)));
    }
    function answer(o, el) {
      if (answered) return;
      answered = true;
      const right = o === Q[k][1];
      if (right) score++;
      el.style.background = right ? "var(--good)" : "var(--bad)";
      el.style.color = "#fff";
      res.innerHTML = `<div class="box ${right ? "tip" : "warn"}"><b>${right ? "✔ Correct!" : "✘ Answer: " + Q[k][1]}</b> ${Q[k][2]}</div>`;
      sc.textContent = `score ${score}/${k + 1}`;
    }
    show();
  }

  // ---------- mount everything ----------
  const REG = {
    kruskal: vizKruskal, sp: vizSP, lcs: vizLCS, coins: vizCoins, lis: vizLIS, binary: vizBinary,
    intervals: vizIntervals, ropes: vizRopes, window: vizWindow, prefix: vizPrefix, prefix2d: vizPrefix2D,
    complexity: vizComplexity, quiz: vizQuiz,
  };
  document.querySelectorAll("[data-viz]").forEach((el) => {
    const f = REG[el.dataset.viz];
    if (f) f(el);
    else el.textContent = "Unknown visual: " + el.dataset.viz;
  });
})();

/* =====================================================================
   AlgoLab Library: page frame (menu, "no AI" banner, search, contents,
   section icons, code blocks, prev/next).
   No AI, no tracking, no network calls to other sites. Runs in your browser.
   ===================================================================== */
(function () {
  "use strict";

  const PAGES = [
    ["index.html", "Home", "🏠"],
    ["start.html", "How to think", "🧭"],
    ["greedy.html", "Greedy", "🪙"],
    ["dp.html", "DP", "🧮"],
    ["shortest-path.html", "Shortest path", "🗺️"],
    ["mst.html", "MST & DSU", "🔗"],
    ["binary-search.html", "Binary search", "🔍"],
    ["toolbox.html", "Toolbox", "🧰"],
    ["templates.html", "Templates", "📄"],
    ["cheatsheet.html", "Cheat sheet", "⚡"],
  ];
  const TOPIC = {
    "greedy.html": "t-greedy", "dp.html": "t-dp", "shortest-path.html": "t-sp",
    "mst.html": "t-mst", "binary-search.html": "t-bs", "toolbox.html": "t-toolbox",
  };

  const here = location.pathname.split("/").pop() || "index.html";
  if (TOPIC[here]) document.body.classList.add(TOPIC[here]);
  const base = (document.currentScript && document.currentScript.src.replace(/site\.js(\?.*)?$/, "")) || "assets/";

  // ----- top bar + library banner -----
  const bar = document.createElement("header");
  bar.className = "topbar";
  bar.innerHTML =
    `<div class="topbar-inner"><a class="brand" href="index.html">📚 AlgoLab <span>Library</span></a><nav class="nav" aria-label="Pages">` +
    PAGES.map(([href, name]) => `<a href="${href}"${href === here ? ' class="active" aria-current="page"' : ""}>${name}</a>`).join("") +
    `</nav><button class="search-btn" type="button" aria-label="Search">🔍 <span class="lbl">Search</span> <kbd>/</kbd></button></div>`;
  const banner = document.createElement("div");
  banner.className = "noai";
  banner.innerHTML = "📖 This website has no AI built in. It's like a library: just pages to read and things to click.";
  document.body.prepend(bar, banner);
  const activeLink = bar.querySelector(".nav a.active");
  if (activeLink) activeLink.scrollIntoView({ block: "nearest", inline: "center" });

  // ----- footer -----
  const foot = document.createElement("footer");
  foot.innerHTML =
    "📖 <b>No AI built in. This is a library.</b> Static pages only: no chatbot, no tracking, no accounts. " +
    "Free to use and share. Written for students who want to <i>understand</i>, not copy.";
  document.body.append(foot);

  // ----- code blocks: <script type="text/plain" data-code="cpp|pseudo|text"> -----
  const KW = new Set("int long double float char bool void auto const struct return if else for while do break continue true false using namespace include vector string pair map set multiset queue priority_queue deque stack unordered_map sizeof new static greater".split(" "));
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function dedent(t) {
    t = t.replace(/^\n+/, "").replace(/\s+$/, "");
    const lines = t.split("\n");
    const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(ind)).join("\n");
  }
  function highlightCpp(src) {
    const re = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|('(?:[^'\\\n]|\\.)')|(\b\d+(?:\.\d+)?(?:e\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;
    let out = "", m;
    while ((m = re.exec(src))) {
      if (m[1]) out += `<span class="c-com">${esc(m[1])}</span>`;
      else if (m[2] || m[3]) out += `<span class="c-str">${esc(m[2] || m[3])}</span>`;
      else if (m[4]) out += `<span class="c-num">${m[4]}</span>`;
      else if (m[5]) out += KW.has(m[5]) ? `<span class="c-kw">${m[5]}</span>` : m[5];
      else out += esc(m[6]);
    }
    return out;
  }
  const LANG_NAME = { cpp: "C++", pseudo: "Pseudocode", text: "Commands" };
  document.querySelectorAll('script[type="text/plain"][data-code]').forEach((sc) => {
    const lang = sc.dataset.code;
    const text = dedent(sc.textContent);
    const pre = document.createElement("pre");
    pre.className = lang;
    const code = document.createElement("code");
    let html = lang === "cpp" ? highlightCpp(text) : esc(text);
    html = html.split("\n").map((l) => (l.includes("✏️") ? `<span class="edit">${l}</span>` : l)).join("\n");
    code.innerHTML = html;
    const tag = document.createElement("span");
    tag.className = "lang";
    tag.textContent = LANG_NAME[lang] || lang;
    pre.append(tag, code);
    const b = document.createElement("button");
    b.className = "copy";
    b.type = "button";
    b.textContent = "copy";
    b.addEventListener("click", () => {
      navigator.clipboard.writeText(text).then(() => { b.textContent = "copied ✔"; setTimeout(() => (b.textContent = "copy"), 1200); });
    });
    pre.append(b);
    if (sc.dataset.title) {
      const cap = document.createElement("div");
      cap.style.cssText = "font-size:14px;color:var(--muted);margin:16px 0 -8px;font-weight:700";
      cap.textContent = sc.dataset.title;
      sc.before(cap);
    }
    sc.replaceWith(pre);
  });

  // ----- heading ids (same rule as tools/build_search_index.py) -----
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const h2s = [...document.querySelectorAll("main h2")];
  h2s.forEach((hh, i) => { if (!hh.id) hh.id = "s" + (i + 1) + "-" + slug(hh.textContent); });
  document.querySelectorAll("main h3").forEach((hh, i) => { if (!hh.id) hh.id = "h" + (i + 1) + "-" + slug(hh.textContent); });

  // ----- section icons: the same kind of section always has the same icon -----
  const ICONS = [
    [/mistake/i, "⚠️"], [/practice/i, "🏋️"], [/other ways|alternative/i, "🔁"], [/twist/i, "✏️"],
    [/when to use|which one|which tool/i, "🎯"], [/what it is|in one picture|graph basics|about/i, "💡"],
    [/template|built-in|one-liners|writing the loop|habits/i, "💻"], [/recipe|routine|how to|before you submit|when the output/i, "🧭"],
    [/famil|at a glance|pattern bank|rules that work|signal/i, "🗂️"], [/limits|fast enough|speed/i, "⏱️"],
    [/step by step|see it|example|dsu|kruskal|bfs|dijkstra|on the answer/i, "👀"], [/topic/i, "📚"],
  ];
  const sectionLabels = [];
  h2s.forEach((hh) => {
    const text = hh.textContent.trim();
    const ico = (ICONS.find(([re]) => re.test(text)) || [0, "📌"])[1];
    sectionLabels.push([hh.id, ico, text]);
    const s = document.createElement("span");
    s.className = "sec-ico";
    s.setAttribute("aria-hidden", "true");
    s.textContent = ico;
    hh.prepend(s);
  });

  // ----- sidebar contents (+ collapsible version for phones) -----
  const toc = document.getElementById("toc");
  if (toc && sectionLabels.length) {
    let html = "<b>On this page</b>";
    sectionLabels.forEach(([id, ico, t]) => (html += `<a href="#${id}">${ico} ${t}</a>`));
    html += `<details class="toc-mobile"><summary>📑 On this page (${sectionLabels.length} sections)</summary><div>` +
      sectionLabels.map(([id, ico, t]) => `<a href="#${id}">${ico} ${t}</a>`).join("") + "</div></details>";
    toc.innerHTML = html;
    toc.querySelectorAll(".toc-mobile a").forEach((a) => a.addEventListener("click", () => toc.querySelector(".toc-mobile").removeAttribute("open")));

    // highlight the section you're reading
    const links = [...toc.querySelectorAll(":scope > a")];
    const spy = () => {
      let cur = 0;
      h2s.forEach((hh, i) => { if (hh.getBoundingClientRect().top < 140) cur = i; });
      links.forEach((a, i) => a.classList.toggle("on", i === cur));
    };
    addEventListener("scroll", spy, { passive: true });
    spy();
  }

  // ----- "jump to" chips under the title (desktop) -----
  const main = document.querySelector("main");
  if (main && toc && sectionLabels.length > 3) {
    const jump = document.createElement("nav");
    jump.className = "jump";
    jump.setAttribute("aria-label", "Jump to section");
    jump.innerHTML = `<span class="jl">Jump to:</span>` + sectionLabels.map(([id, ico, t]) => `<a href="#${id}">${ico} ${t.replace(/\s*\(.*\)$/, "")}</a>`).join("");
    const anchor = main.querySelector(".facts") || main.querySelector(".lead");
    if (anchor) anchor.after(jump);
  }

  // ----- previous / next page -----
  const idx = PAGES.findIndex(([h]) => h === here);
  if (main && idx >= 0) {
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.setAttribute("aria-label", "Previous and next page");
    const prev = PAGES[idx - 1], next = PAGES[idx + 1];
    pager.innerHTML =
      (prev ? `<a class="prev" href="${prev[0]}"><small>← Previous</small>${prev[2]} ${prev[1]}</a>` : "") +
      (next ? `<a class="next" href="${next[0]}"><small>Next →</small>${next[2]} ${next[1]}</a>` : "");
    main.append(pager);
  }

  // ----- back to top -----
  const top = document.createElement("button");
  top.className = "totop";
  top.type = "button";
  top.title = "Back to top";
  top.setAttribute("aria-label", "Back to top");
  top.textContent = "↑";
  top.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  document.body.append(top);
  addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });

  // ----- wrap wide tables so they scroll on phones -----
  document.querySelectorAll("main table").forEach((t) => {
    if (t.parentElement.classList.contains("tablewrap")) return;
    const w = document.createElement("div");
    w.className = "tablewrap";
    t.replaceWith(w);
    w.append(t);
  });

  // ----- search (works offline: the index is a local file) -----
  const ov = document.createElement("div");
  ov.className = "search-ov";
  ov.innerHTML = `<div class="search-box" role="dialog" aria-label="Search the library">
      <input type="search" placeholder="Search: e.g. lower_bound, knapsack, K groups, BFS grid…" aria-label="Search">
      <div class="search-res"></div>
      <div class="search-hint"><span class="kbd">↑</span> <span class="kbd">↓</span> to move · <span class="kbd">Enter</span> to open · <span class="kbd">Esc</span> to close</div>
    </div>`;
  document.body.append(ov);
  const qIn = ov.querySelector("input"), res = ov.querySelector(".search-res");
  let sel = 0, shown = [];

  function loadIndex(cb) {
    if (window.ALGOLAB_INDEX) return cb();
    const s = document.createElement("script");
    s.src = base + "search-index.js";
    s.onload = cb;
    s.onerror = () => { res.innerHTML = '<div class="empty">Search index not found.</div>'; };
    document.head.append(s);
  }
  function openSearch() {
    ov.classList.add("open");
    qIn.value = "";
    loadIndex(render);
    setTimeout(() => qIn.focus(), 0);
  }
  function closeSearch() { ov.classList.remove("open"); }
  function render() {
    const words = qIn.value.toLowerCase().split(/\s+/).filter(Boolean);
    const all = window.ALGOLAB_INDEX || [];
    if (!words.length) {
      shown = all.filter((e) => !e.a).slice(0, 12);
    } else {
      shown = all
        .map((e) => {
          const hay = (e.p + " " + e.t + " " + (e.k || "")).toLowerCase();
          if (!words.every((w) => hay.includes(w))) return null;
          let score = 0;
          words.forEach((w) => { if (e.t.toLowerCase().includes(w)) score += 3; if ((e.k || "").toLowerCase().includes(w)) score += 1; });
          if (!e.a) score += 1;
          return [score, e];
        })
        .filter(Boolean)
        .sort((x, y) => y[0] - x[0])
        .slice(0, 30)
        .map((x) => x[1]);
    }
    sel = 0;
    res.innerHTML = shown.length
      ? shown.map((e, i) => `<a href="${e.f}${e.a ? "#" + e.a : ""}" class="${i === 0 ? "sel" : ""}">${e.t}<small>${e.p}</small></a>`).join("")
      : '<div class="empty">Nothing found. Try one word, like "heap" or "dp".</div>';
  }
  function move(d) {
    const as = res.querySelectorAll("a");
    if (!as.length) return;
    as[sel].classList.remove("sel");
    sel = (sel + d + as.length) % as.length;
    as[sel].classList.add("sel");
    as[sel].scrollIntoView({ block: "nearest" });
  }
  qIn.addEventListener("input", render);
  qIn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { const a = res.querySelectorAll("a")[sel]; if (a) { closeSearch(); location.href = a.href; } }
    else if (e.key === "Escape") closeSearch();
  });
  res.addEventListener("click", (e) => { if (e.target.closest("a")) closeSearch(); });
  ov.addEventListener("click", (e) => { if (e.target === ov) closeSearch(); });
  bar.querySelector(".search-btn").addEventListener("click", openSearch);
  addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape" && ov.classList.contains("open")) closeSearch();
  });
})();

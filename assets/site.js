/* =====================================================================
   AlgoLab Library: page frame (menu, "no AI" note, search, contents,
   code blocks, prev/next).
   No AI, no tracking, no network calls to other sites. Runs in your browser.
   ===================================================================== */
(function () {
  "use strict";

  const PAGES = [
    ["index.html", "Home"],
    ["start.html", "How to think"],
    ["greedy.html", "Greedy"],
    ["dp.html", "DP"],
    ["shortest-path.html", "Shortest path"],
    ["mst.html", "MST & DSU"],
    ["binary-search.html", "Binary search"],
    ["toolbox.html", "Toolbox"],
    ["problems.html", "Problems"],
    ["trail-snacks.html", "Trail snacks"],
    ["ev-trip.html", "EV road trip"],
    ["flood-zone.html", "Flood zone"],
    ["templates.html", "Templates"],
    ["cheatsheet.html", "Cheat sheet"],
  ];

  // groups for the "Menu" dropdown
  const GROUPS = [
    ["Start", ["index.html", "start.html"]],
    ["Learn a topic", ["greedy.html", "dp.html", "shortest-path.html", "mst.html", "binary-search.html", "toolbox.html"]],
    ["Practice", ["problems.html", "trail-snacks.html", "ev-trip.html", "flood-zone.html"]],
    ["Keep open while coding", ["templates.html", "cheatsheet.html"]],
  ];
  const NAME = Object.fromEntries(PAGES);

  const here = location.pathname.split("/").pop() || "index.html";
  const base = (document.currentScript && document.currentScript.src.replace(/site\.js(\?.*)?$/, "")) || "assets/";

  // ----- top bar + quiet "no AI" note -----
  const bar = document.createElement("header");
  bar.className = "topbar";
  bar.innerHTML =
    `<div class="topbar-inner"><a class="brand" href="index.html">AlgoLab Library</a><nav class="nav" aria-label="Pages">` +
    PAGES.map(([href, name]) => `<a href="${href}"${href === here ? ' class="active" aria-current="page"' : ""}>${name}</a>`).join("") +
    `</nav><div class="jump"><button class="jump-btn" type="button" aria-expanded="false" aria-haspopup="true">Menu <span aria-hidden="true">▾</span></button>` +
    `<div class="jump-panel" hidden><div class="jump-cols">` +
    GROUPS.map(([g, list]) => `<div class="jump-group"><b>${g}</b>` +
      list.map((h) => `<a href="${h}"${h === here ? ' class="active"' : ""}>${NAME[h]}</a>`).join("") + `</div>`).join("") +
    `</div><div class="jump-here"></div><div class="jump-foot">Tip: press <kbd>m</kbd> for this menu, <kbd>/</kbd> to search.</div></div></div>` +
    `<button class="search-btn" type="button" aria-label="Search">Search <kbd>/</kbd></button></div>`;
  const banner = document.createElement("div");
  banner.className = "noai";
  banner.innerHTML = "<b>This website has no AI built in.</b> It's like a library: pages to read and examples to try.";
  document.body.prepend(bar, banner);
  const activeLink = bar.querySelector(".nav a.active");
  if (activeLink) activeLink.scrollIntoView({ block: "nearest", inline: "center" });

  // ----- footer -----
  const foot = document.createElement("footer");
  foot.innerHTML =
    "<b>No AI built in. This is a library.</b> Static pages only: no chatbot, no tracking, no accounts. " +
    "Free to use and share. Written for students who want to understand, not copy.";
  document.body.append(foot);

  // =================================================================
  // Code blocks: <script type="text/plain" data-code="cpp|pseudo|text">
  // =================================================================
  const KW = new Set(("int long double float char bool void auto const struct return if else for while do break " +
    "continue true false using namespace include vector string pair map set multiset queue priority_queue deque " +
    "stack unordered_map sizeof new static greater").split(" "));
  const LANG_NAME = { cpp: "C++", pseudo: "Pseudocode", text: "Text" };
  const MAX_INLINE = 70;   // a longer line gets its end comment moved onto its own line above
  const PENCIL = "✏️";
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function dedent(t) {
    t = t.replace(/^\n+/, "").replace(/\s+$/, "");
    const lines = t.split("\n");
    const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(ind)).join("\n");
  }

  // "code;   // comment"  ->  ["code;", "// comment"]   (ignores // inside quotes)
  function splitComment(line) {
    let inStr = false, inChr = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === "\\") { i++; continue; }
      if (!inChr && c === '"') inStr = !inStr;
      else if (!inStr && c === "'") inChr = !inChr;
      else if (!inStr && !inChr && c === "/" && line[i + 1] === "/") {
        return [line.slice(0, i).replace(/\s+$/, ""), line.slice(i)];
      }
    }
    return null;
  }

  // Make code easier to read: short lines, comments above long lines,
  // and remember which lines are "the lines you change" (marked with a pencil in the source).
  function tidy(text, lang) {
    const lines = [], edit = [];
    for (let line of text.split("\n")) {
      const isEdit = line.includes(PENCIL);
      line = line.split(PENCIL + " ").join("").split(PENCIL).join("");
      const parts = lang === "cpp" ? splitComment(line) : null;
      const comment = parts ? parts[1].replace(/^\/\/\s*/, "").trim() : "";
      if (parts && parts[0].trim() && line.length > MAX_INLINE) {
        const indent = parts[0].match(/^\s*/)[0];
        if (comment) { lines.push(indent + "// " + comment); edit.push(isEdit); }
        lines.push(parts[0]); edit.push(isEdit);
      } else {
        if (parts && parts[0].trim() && !comment) line = parts[0];
        lines.push(line); edit.push(isEdit);
      }
    }
    return { lines, edit };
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

  document.querySelectorAll('script[type="text/plain"][data-code]').forEach((sc) => {
    const lang = sc.dataset.code;
    const t = tidy(dedent(sc.textContent), lang);
    const text = t.lines.join("\n");

    const pre = document.createElement("pre");
    pre.className = lang;
    const label = document.createElement("span");
    label.className = "lang";
    label.textContent = LANG_NAME[lang] || lang;
    const code = document.createElement("code");
    const html = (lang === "cpp" ? highlightCpp(text) : esc(text))
      .split("\n")
      .map((l, i) => (t.edit[i] ? `<span class="edit">${l || " "}</span>` : l))
      .join("\n");
    code.innerHTML = html;

    const copy = document.createElement("button");
    copy.className = "copy";
    copy.type = "button";
    copy.textContent = "Copy";
    copy.addEventListener("click", () => {
      navigator.clipboard.writeText(text).then(() => {
        copy.textContent = "Copied";
        setTimeout(() => (copy.textContent = "Copy"), 1200);
      });
    });
    pre.append(label, code, copy);

    if (sc.dataset.title) {
      const cap = document.createElement("div");
      cap.className = "code-cap";
      cap.textContent = sc.dataset.title;
      sc.before(cap);
    }
    sc.replaceWith(pre);

    if (t.edit.some(Boolean)) {
      const note = document.createElement("div");
      note.className = "edit-note";
      note.innerHTML = "<i></i>Highlighted lines are the ones you usually change.";
      pre.after(note);
    }
  });

  // ----- heading ids (same rule as tools/build_search_index.py) -----
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const h2s = [...document.querySelectorAll("main h2")];
  h2s.forEach((hh, i) => { if (!hh.id) hh.id = "s" + (i + 1) + "-" + slug(hh.textContent); });
  document.querySelectorAll("main h3").forEach((hh, i) => { if (!hh.id) hh.id = "h" + (i + 1) + "-" + slug(hh.textContent); });
  const sections = h2s.map((hh) => [hh.id, hh.textContent.trim()]);

  // ----- Menu dropdown -----
  const jump = bar.querySelector(".jump"), jumpBtn = jump.querySelector(".jump-btn"), jumpPanel = jump.querySelector(".jump-panel");
  if (sections.length) {
    jump.querySelector(".jump-here").innerHTML = "<b>On this page</b>" +
      sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("");
  }
  const setJump = (open) => {
    jumpPanel.hidden = !open;
    jumpBtn.setAttribute("aria-expanded", String(open));
    if (open) (jumpPanel.querySelector("a.active") || jumpPanel.querySelector("a")).focus();
  };
  jumpBtn.addEventListener("click", (e) => { e.stopPropagation(); setJump(jumpPanel.hidden); });
  jumpPanel.addEventListener("click", (e) => { if (e.target.closest("a")) setJump(false); });
  document.addEventListener("click", (e) => { if (!jump.contains(e.target)) setJump(false); });
  addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === "Escape" && !jumpPanel.hidden) { setJump(false); jumpBtn.focus(); }
    else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === "m") { e.preventDefault(); setJump(jumpPanel.hidden); }
  });

  // ----- contents (left side; a fold-out list on phones) -----
  const toc = document.getElementById("toc");
  if (toc && sections.length) {
    toc.innerHTML =
      "<b>On this page</b>" +
      sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("") +
      `<details class="toc-mobile"><summary>On this page (${sections.length} sections)</summary><div>` +
      sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("") +
      "</div></details>";
    toc.querySelectorAll(".toc-mobile a").forEach((a) =>
      a.addEventListener("click", () => toc.querySelector(".toc-mobile").removeAttribute("open")));

    // underline the section you're reading
    const links = [...toc.querySelectorAll(":scope > a")];
    const spy = () => {
      let cur = 0;
      h2s.forEach((hh, i) => { if (hh.getBoundingClientRect().top < 140) cur = i; });
      links.forEach((a, i) => a.classList.toggle("on", i === cur));
    };
    addEventListener("scroll", spy, { passive: true });
    spy();
  }

  // ----- previous / next page -----
  const main = document.querySelector("main");
  const idx = PAGES.findIndex(([h]) => h === here);
  if (main && idx >= 0) {
    const pager = document.createElement("nav");
    pager.className = "pager";
    pager.setAttribute("aria-label", "Previous and next page");
    const prev = PAGES[idx - 1], next = PAGES[idx + 1];
    pager.innerHTML =
      (prev ? `<a class="prev" href="${prev[0]}"><small>Previous</small>← ${prev[1]}</a>` : "") +
      (next ? `<a class="next" href="${next[0]}"><small>Next</small>${next[1]} →</a>` : "");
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
  addEventListener("scroll", () => top.classList.toggle("show", scrollY > 900), { passive: true });

  // ----- wide tables scroll sideways on phones -----
  document.querySelectorAll("main table").forEach((t) => {
    if (t.parentElement.classList.contains("tablewrap")) return;
    const w = document.createElement("div");
    w.className = "tablewrap";
    t.replaceWith(w);
    w.append(t);
  });

  // =================================================================
  // Search (works offline: the index is a local file)
  // =================================================================
  const ov = document.createElement("div");
  ov.className = "search-ov";
  ov.innerHTML = `<div class="search-box" role="dialog" aria-label="Search the library">
      <input type="search" placeholder="Search, e.g. lower_bound, knapsack, K groups" aria-label="Search">
      <div class="search-res"></div>
      <div class="search-hint"><span class="kbd">↑</span> <span class="kbd">↓</span> move · <span class="kbd">Enter</span> open · <span class="kbd">Esc</span> close</div>
    </div>`;
  document.body.append(ov);
  const qIn = ov.querySelector("input"), res = ov.querySelector(".search-res");
  let sel = 0;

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
    let shown;
    if (!words.length) {
      shown = all.filter((e) => !e.a).slice(0, 12);
    } else {
      shown = all
        .map((e) => {
          const hay = (e.p + " " + e.t + " " + (e.k || "")).toLowerCase();
          if (!words.every((w) => hay.includes(w))) return null;
          let score = e.a ? 0 : 1;
          words.forEach((w) => {
            if (e.t.toLowerCase().includes(w)) score += 3;
            if ((e.k || "").toLowerCase().includes(w)) score += 1;
          });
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
    else if (e.key === "Enter") {
      const a = res.querySelectorAll("a")[sel];
      if (a) { closeSearch(); location.href = a.href; }
    } else if (e.key === "Escape") closeSearch();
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

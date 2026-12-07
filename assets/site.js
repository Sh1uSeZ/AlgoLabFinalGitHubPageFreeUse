/* =====================================================================
   AlgoLab Library: page frame (menu, "no AI" banner, contents, code blocks).
   No AI, no tracking, no network calls. Everything runs in your browser.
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
    ["templates.html", "Templates"],
    ["cheatsheet.html", "Cheat sheet"],
  ];

  const here = location.pathname.split("/").pop() || "index.html";

  // ----- top bar + library banner -----
  const bar = document.createElement("header");
  bar.className = "topbar";
  bar.innerHTML =
    `<div class="topbar-inner"><a class="brand" href="index.html">📚 AlgoLab <span>Library</span></a><nav class="nav">` +
    PAGES.map(([href, name]) => `<a href="${href}"${href === here ? ' class="active"' : ""}>${name}</a>`).join("") +
    `</nav></div>`;
  const banner = document.createElement("div");
  banner.className = "noai";
  banner.innerHTML = "📖 This website has no AI built in. It's like a library: just pages to read and things to click.";
  document.body.prepend(bar, banner);

  // ----- footer -----
  const foot = document.createElement("footer");
  foot.innerHTML =
    "📖 <b>No AI built in. This is a library.</b> Static pages only: no chatbot, no tracking, no accounts. " +
    "Free to use and share. Written for students who want to <i>understand</i>, not copy.";
  document.body.append(foot);

  // ----- code blocks: <script type="text/plain" data-code="cpp|pseudo|text"> -----
  const KW = /\b(int|long|double|float|char|bool|void|auto|const|struct|return|if|else|for|while|do|break|continue|true|false|using|namespace|include|vector|string|pair|map|set|queue|priority_queue|deque|stack|unordered_map|sizeof|new|static)\b/g;
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function dedent(t) {
    t = t.replace(/^\n+/, "").replace(/\s+$/, "");
    const lines = t.split("\n");
    const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(ind)).join("\n");
  }
  function highlightCpp(src) {
    // tokenise so we never colour inside comments/strings twice
    const re = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|('(?:[^'\\\n]|\\.)')|(\b\d+(?:\.\d+)?(?:e\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;
    let out = "", m;
    while ((m = re.exec(src))) {
      if (m[1]) out += `<span class="c-com">${esc(m[1])}</span>`;
      else if (m[2] || m[3]) out += `<span class="c-str">${esc(m[2] || m[3])}</span>`;
      else if (m[4]) out += `<span class="c-num">${m[4]}</span>`;
      else if (m[5]) out += KW.test(m[5]) ? `<span class="c-kw">${m[5]}</span>` : m[5];
      else out += esc(m[6]);
      KW.lastIndex = 0;
    }
    return out;
  }
  document.querySelectorAll('script[type="text/plain"][data-code]').forEach((sc) => {
    const lang = sc.dataset.code;
    const text = dedent(sc.textContent);
    const pre = document.createElement("pre");
    if (lang === "pseudo") pre.className = "pseudo";
    const code = document.createElement("code");
    let html = lang === "cpp" ? highlightCpp(text) : esc(text);
    // lines marked with ✏️ are the lines you usually change
    html = html.split("\n").map((l) => (l.includes("✏️") ? `<span class="edit">${l}</span>` : l)).join("\n");
    code.innerHTML = html;
    pre.append(code);
    const b = document.createElement("button");
    b.className = "copy";
    b.textContent = "copy";
    b.addEventListener("click", () => {
      navigator.clipboard.writeText(text).then(() => { b.textContent = "copied ✔"; setTimeout(() => (b.textContent = "copy"), 1200); });
    });
    pre.append(b);
    if (sc.dataset.title) {
      const cap = document.createElement("div");
      cap.style.cssText = "font-size:13px;color:var(--muted);margin:14px 0 -8px;font-weight:600";
      cap.textContent = sc.dataset.title;
      sc.before(cap);
    }
    sc.replaceWith(pre);
  });

  // ----- table of contents from <h2> -----
  const toc = document.getElementById("toc");
  if (toc) {
    const hs = document.querySelectorAll("main h2");
    let html = "<b>On this page</b>";
    hs.forEach((hh, i) => {
      if (!hh.id) hh.id = "s" + (i + 1) + "-" + hh.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      html += `<a href="#${hh.id}">${hh.textContent}</a>`;
    });
    toc.innerHTML = html;
  }

  // ----- wrap wide tables so they scroll on phones -----
  document.querySelectorAll("main table").forEach((t) => {
    if (t.parentElement.classList.contains("tablewrap")) return;
    const w = document.createElement("div");
    w.className = "tablewrap";
    t.replaceWith(w);
    w.append(t);
  });
})();

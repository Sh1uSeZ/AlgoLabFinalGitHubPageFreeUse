# 📚 AlgoLab Library

> **This website has no AI built in. It's like a library.** Static pages to read, visuals to click, templates to copy.

A free, beginner-friendly guide to the algorithms that show up in programming-lab exams:

| Page | What you learn |
|---|---|
| How to think | read a problem → hand-solve → limits → pseudocode → code |
| Greedy | sort / heap rules, how to check a greedy rule, when it fails |
| DP | the 5-step recipe, coins, knapsack, LIS, LCS, grid, bitmask, memo vs table |
| Shortest path | BFS, grid BFS, Dijkstra, twists, 0-1 BFS / Bellman–Ford / Floyd–Warshall |
| MST & DSU | union-find, Kruskal (with K groups), Prim, filtered connectivity |
| Binary search | lower/upper_bound, the safe loop, binary search on the answer |
| Toolbox | counting, last-seen maps, two pointers, prefix sums (1D/2D), heaps, sets, simulation, brute force |
| Templates | 5 C++17 base files with the lines you change marked |
| Cheat sheet | one page: signal → tool → change |

Every topic page has step-by-step interactive visuals (plain JavaScript, no libraries, nothing sent anywhere),
pseudocode, a C++ template, a "twists" table, **alternative ways to solve**, common mistakes and practice questions.

## Finding things fast
- Press **/** on any page (or the 🔍 button) to search every section.
- Each topic has its own colour, a quick-facts card at the top, "Jump to" chips and a sidebar that follows your scroll.
- The same kind of section always has the same icon: 🎯 when to use · 👀 see it · 💻 code · ✏️ twists · 🔁 alternatives · ⚠️ mistakes · 🏋️ practice.

## Run it locally
Open `index.html` in a browser, or:

```
python -m http.server 8000
```

## Publish with GitHub Pages
Settings → Pages → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.

## Files
```
index.html, start.html, greedy.html, dp.html, shortest-path.html,
mst.html, binary-search.html, toolbox.html, templates.html, cheatsheet.html
assets/style.css   (look)
assets/site.js     (menu, banner, code blocks)
assets/viz.js      (all the step-by-step visuals)
assets/search-index.js  (generated: python tools/build_search_index.py)
templates/*.cpp    (downloadable C++ templates)
```

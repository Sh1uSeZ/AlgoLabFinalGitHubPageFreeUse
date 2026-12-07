// TEMPLATE: read a graph + BFS
// Use when: "minimum number of edges/steps", "can I reach", "connected?"
// Every edge costs the same (1).
// Different costs? -> use 2_dijkstra.cpp
#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int n, m;
vector<vector<int>> adj;          // adj[u] = list of neighbours of u

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // ---- READ GRAPH (change to match the input format!) ----
    cin >> n >> m;
    adj.assign(n + 1, vector<int>());   // nodes 1..n
    for (int i = 0; i < m; i++) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);            // delete this line if edges are one-way
    }
    int s, t;
    cin >> s >> t;

    // ---- BFS from s ----
    vector<int> dist(n + 1, -1);        // -1 = not visited yet
    queue<int> q;
    dist[s] = 0;
    q.push(s);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            // add extra conditions here, e.g.
            //   if (height[v] > height[u] + L) continue;
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q.push(v);
            }
        }
    }

    cout << dist[t] << "\n";            // -1 if unreachable
    return 0;
}

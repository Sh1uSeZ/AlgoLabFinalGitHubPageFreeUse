// TEMPLATE: Dijkstra (shortest path, edges have different non-negative costs)
// Use when: "minimum total cost/time/distance from s to t"
#include <iostream>
#include <vector>
#include <queue>
using namespace std;

const long long INF = 1e18;
int n, m;
vector<vector<pair<int, long long>>> adj;   // adj[u] = list of {v, cost}

vector<long long> dijkstra(int s) {
    vector<long long> dist(n + 1, INF);
    // min-heap of {distance, node}
    using Item = pair<long long, int>;
    priority_queue<Item, vector<Item>, greater<Item>> pq;
    dist[s] = 0;
    pq.push({0, s});
    while (!pq.empty()) {
        long long d = pq.top().first;
        int u = pq.top().second;
        pq.pop();
        if (d > dist[u]) continue;          // old entry, skip
        for (auto &e : adj[u]) {
            int v = e.first;
            long long w = e.second;
            // add extra conditions here, e.g.
            //   if (limit[edge] < carHeight) continue;
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    cin >> n >> m;
    adj.assign(n + 1, {});
    for (int i = 0; i < m; i++) {
        int a, b;
        long long w;
        cin >> a >> b >> w;
        adj[a].push_back({b, w});
        adj[b].push_back({a, w});           // delete if one-way
    }
    int s, t;
    cin >> s >> t;

    vector<long long> dist = dijkstra(s);
    if (dist[t] == INF) cout << -1 << "\n";
    else cout << dist[t] << "\n";
    return 0;
}

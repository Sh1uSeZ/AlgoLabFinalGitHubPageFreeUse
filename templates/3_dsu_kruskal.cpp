// TEMPLATE: Union-Find (DSU) + Kruskal MST
// Use when: "connect everything with minimum total cost" (MST)
//           "are A and B in the same group/component?" (many queries)
//           "join groups"
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

vector<int> parent;

int findLeader(int x) {                     // who is the leader of x's group?
    if (parent[x] == x) return x;
    return parent[x] = findLeader(parent[x]);   // remember the answer (path compression)
}

bool join(int a, int b) {                   // returns false if already same group
    a = findLeader(a);
    b = findLeader(b);
    if (a == b) return false;
    parent[a] = b;
    return true;
}

struct Edge {
    int a, b;
    long long w;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<Edge> edges(m);
    for (int i = 0; i < m; i++) cin >> edges[i].a >> edges[i].b >> edges[i].w;

    parent.resize(n + 1);
    for (int i = 0; i <= n; i++) parent[i] = i;     // everyone is their own leader

    // Kruskal: cheapest edge first
    sort(edges.begin(), edges.end(), [](const Edge &x, const Edge &y) {
        return x.w < y.w;
    });

    long long total = 0;
    int groups = n;
    for (auto &e : edges) {
        // stop early if you want K groups:
        // if (groups == K) break;
        if (join(e.a, e.b)) {
            total += e.w;
            groups--;
        }
    }
    cout << total << "\n";
    return 0;
}

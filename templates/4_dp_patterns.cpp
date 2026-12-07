// TEMPLATE: the DP families. Copy the one you need into main().
// Always write first:  dp[...] = <one sentence meaning>
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

const long long INF = 1e18;
using Grid = vector<vector<long long>>;

// (A) "make amount x", items reusable
//     (unbounded knapsack / coin change / packages)
//     dp[x] = min cost to make exactly x
long long minCostMake(int N, const vector<int> &sz,
                      const vector<long long> &cost) {
    vector<long long> dp(N + 1, INF);
    dp[0] = 0;
    for (int x = 1; x <= N; x++)
        for (int i = 0; i < (int)sz.size(); i++)
            if (sz[i] <= x && dp[x - sz[i]] != INF)
                dp[x] = min(dp[x], dp[x - sz[i]] + cost[i]);
    return dp[N];                           // INF = impossible
}

//     count ways (order doesn't matter): ways[x] = number of ways to make x
long long countWays(int N, const vector<int> &coins) {
    vector<long long> ways(N + 1, 0);
    ways[0] = 1;
    for (int c : coins)                     // coins OUTSIDE -> each combination counted once
        for (int x = c; x <= N; x++)
            ways[x] += ways[x - c];
    return ways[N];
}

// (B) 0/1 knapsack, each item at most once
//     can[x] = can I pick some items with total exactly x ?
bool canMake(int target, const vector<int> &w) {
    vector<bool> can(target + 1, false);
    can[0] = true;
    for (int wi : w)
        for (int x = target; x >= wi; x--)  // go DOWN so each item is used once
            if (can[x - wi]) can[x] = true;
    return can[target];
}

// (C) LIS, O(N^2) version
//     dp[i] = length of the longest increasing subsequence ENDING at i
int lis(const vector<long long> &a) {
    int n = a.size(), best = 0;
    vector<int> dp(n, 1);
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++)
            if (a[j] < a[i]) dp[i] = max(dp[i], dp[j] + 1);
        best = max(best, dp[i]);
    }
    return best;
}

// (D) two strings (LCS)
//     dp[i][j] = answer for the first i chars of A and first j chars of B
int lcs(const string &A, const string &B) {
    int n = A.size(), m = B.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (A[i - 1] == B[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
            else dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[n][m];
}

// (E) 2D prefix sums (grid is 1-indexed)
//     S[i][j] = sum of the rectangle (1,1)..(i,j)
//     sum of rows r1..r2, cols c1..c2 in O(1)
Grid buildPrefix(const Grid &g, int R, int C) {
    Grid S(R + 1, vector<long long>(C + 1, 0));
    for (int i = 1; i <= R; i++)
        for (int j = 1; j <= C; j++)
            S[i][j] = g[i][j] + S[i - 1][j] + S[i][j - 1] - S[i - 1][j - 1];
    return S;
}
long long rectSum(const Grid &S, int r1, int c1, int r2, int c2) {
    return S[r2][c2] - S[r1 - 1][c2] - S[r2][c1 - 1] + S[r1 - 1][c1 - 1];
}

int main() {
    // quick self-test
    cout << minCostMake(24, {1, 6, 7}, {1, 2, 2}) << "\n";   // 8
    cout << countWays(11, {1, 5, 10, 25, 50}) << "\n";       // 4
    cout << canMake(10, {3, 7, 4}) << "\n";                   // 1
    cout << lis({5, 1, 6, 2, 3, 8}) << "\n";                  // 4
    cout << lcs("a1b2c3d4e", "zz1yy2xx3ww4vv") << "\n";       // 4
    return 0;
}

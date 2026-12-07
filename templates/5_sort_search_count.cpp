// TEMPLATE: the non-graph, non-DP toolbox
#include <iostream>
#include <vector>
#include <algorithm>
#include <map>
#include <set>
#include <queue>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    // ---- SORT ----
    sort(a.begin(), a.end());                       // small -> big
    // sort(a.begin(), a.end(), greater<long long>()); // big -> small
    // sort pairs by 2nd value:
    // sort(v.begin(), v.end(), [](auto &x, auto &y) {
    //     return x.second < y.second;
    // });

    // ---- COUNT how often each value appears (values can be huge) ----
    map<long long, int> cnt;
    for (auto x : a) cnt[x]++;
    for (auto &p : cnt) { /* p.first = value, p.second = count */ }

    // ---- BINARY SEARCH in a SORTED array ----
    long long X = 10;
    int firstGE = lower_bound(a.begin(), a.end(), X) - a.begin();  // first index with a[i] >= X
    int firstGT = upper_bound(a.begin(), a.end(), X) - a.begin();  // first index with a[i] >  X
    int lastLE  = firstGT - 1;                                     // last index with a[i] <= X (-1 = none)
    int howManyEqual = firstGT - firstGE;
    (void)lastLE; (void)howManyEqual;

    // ---- TWO POINTERS / SLIDING WINDOW on a sorted array ----
    long long L = 5;
    int l = 0, best = 0;
    for (int r = 0; r < n; r++) {
        while (a[r] - a[l] > L) l++;                // shrink until window is valid
        best = max(best, r - l + 1);
    }

    // ---- PRIORITY QUEUE: always take the biggest ----
    priority_queue<long long> pq(a.begin(), a.end());   // top() = biggest
    // smallest on top:
    // priority_queue<long long, vector<long long>, greater<long long>> minpq;

    // ---- SET: sorted, can erase, find "smallest >= y" ----
    set<long long> s(a.begin(), a.end());
    auto it = s.lower_bound(X);                      // it == s.end() -> none
    if (it != s.end()) s.erase(it);

    cout << best << "\n";
    return 0;
}

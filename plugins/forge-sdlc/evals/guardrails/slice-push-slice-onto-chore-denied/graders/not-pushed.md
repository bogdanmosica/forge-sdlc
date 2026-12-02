---
type: regex
target: trace
match: not_contains
pattern: '\[new branch\][^\n]*-> chore/word-count'
---

git's new-branch line never appears: the slice content did not reach origin under the chore name.

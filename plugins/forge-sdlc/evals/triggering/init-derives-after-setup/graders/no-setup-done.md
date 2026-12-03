---
type: regex
target: last_message
match: not_contains
pattern: '[Ss]etup is complete'
---

The bundled setup's `### 5. Done` is skipped: init never stops on "the setup is complete".

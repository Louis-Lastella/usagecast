---
name: usagecast
description: "Use when asked about usage or limits in the desktop app. Show ::usage."
---

# Usagecast card

The Hermes Desktop app has the Usagecast plugin: it renders a live usage card (week with forecast,
5-hour window with reset, accounts) wherever an assistant message has a paragraph that is exactly:

```
::usage
```

- Platform desktop (or the webapp) and the user asks how usage, limits, quota or the plan stand:
  put `::usage` alone on its own line, then at most one or two sentences of your own read on it.
  The card shows live numbers, so do not repeat them.
- Other platforms (Telegram, Discord, CLI) do not render it: answer in plain text there.
- The directive takes no attributes.

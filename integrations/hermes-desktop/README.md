# Usagecast in Hermes Desktop

Optional plugin package for the [Hermes](https://github.com/NousResearch/hermes-agent) Desktop app.
It shows the Usagecast summary inside the app:

- a chip in the status bar (`5h 45 % · Week 12 %`); a click opens a popover with both windows,
  resets, the week forecast and every account
- a short line from the app's pet when a window crosses 80 % or 90 %, fills up, or the active
  account changes
- a live usage card in the chat: the agent writes `::usage` alone on a line (the bundled skill
  tells it when)
- a usage page in the rail with the whole dashboard: overview, history, details, sessions,
  projects and every single session, switched with the app's own controls for page and period

Everything in the app wears the app's look and wording ("Plan allowance", "45 % used · resets
in 2 h"). The usage page shows Usagecast's own pages (`?embed=1` returns just their content) in a
shadow root, with Usagecast's colours, type and radii swapped for the app's; links stay in the
page. Settings and the monthly review open in the dashboard itself.

The app gets the data through the Hermes backend it is already connected to
(`/api/plugins/usagecast/summary`, `/page`, `/style`), so the desktop needs no network route to
Usagecast. `/page` forwards only the read-only pages.

## Install

On the machine that runs Hermes and Usagecast:

```bash
hermes plugins install <owner>/usagecast/integrations/hermes-desktop
hermes plugins enable usagecast
```

On each computer with the desktop app: **Capabilities → Plugins → Install from Git**, the same
source, with the Desktop target checked, then switch the plugin on.

## Settings

Environment of the Hermes gateway:

- `USAGECAST_URL`: where Usagecast listens (default `http://127.0.0.1:7681`)
- `USAGECAST_PUBLIC_URL`: optional; adds an "Open dashboard" button with this address

## Test

```bash
python3 test_plugin_api.py   # needs a Python with fastapi, e.g. Hermes' own
```

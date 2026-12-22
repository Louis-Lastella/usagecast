# Usagecast

[![test](https://github.com/Louis-Lastella/usagecast/actions/workflows/test.yml/badge.svg)](https://github.com/Louis-Lastella/usagecast/actions/workflows/test.yml)

**English** · [Deutsch](README.de.md)

A self-hosted dashboard that shows what eats your AI usage. Right now it reads
[Hermes Agent](https://github.com/NousResearch/hermes-agent) with Anthropic Claude and breaks the cost down into every
tool, skill, plugin, system prompt part, thinking, background review, cache rebuilds after pauses and cache breaks. On
top of that it shows your subscription limits (5 hours, week, extra credits, for every Claude account in Hermes' pool) with a
forecast, sends alerts to your phone
and gives concrete tips from your own data, with the `hermes` command that applies them.

Pure Python standard library. It reads `~/.hermes/state.db` and `~/.hermes/logs/agent.log*` read-only, those of every Hermes profile too. No AI involved:
ranking, breakdown, forecast and tips are fixed calculation rules, and no request ever goes to a model.

It works with any Hermes installation. It reads the active plugins and memory provider from `config.yaml`
(`plugins.enabled`, `memory.provider`) and assigns their parts of the system prompt and of your messages accordingly.
It also detects SOUL.md, Hermes' own notes and where a session came from (Telegram, Discord, Slack, cron jobs ...).

![Overview: weekly limit with pace, daily budget and the mascot, 5-hour window, extra credits, a second account below](docs/overview.png)

Try it without Hermes: `python3 app.py --demo` starts it on a month of made-up data with two accounts.

## Pages

| Page | Content |
|---|---|
| `/` | Limits per account with pace, daily budget, forecast and a mascot, Right now (agents at work and their model, background jobs with progress and preview), key figures with the change against last week, what eats the most, bots & chats (one row per bot, tap to see its topics, channels and threads), models, tips |
| `/history` | Cost per day by the biggest items or by input/output (tap a bar for its numbers) with markers for Hermes updates and config changes, this week laid over the three before, heatmap by weekday and hour, activity calendar, day-by-day table |
| `/details` | Every tool, skill, plugin, system prompt part and tool description on its own, cache breaks with their likely cause, the ten most expensive single tool results |
| `/sessions` | Most expensive sessions with bot · chat, model and last activity under each title, a chip per bot, a chat filter and search; the cron chip shows cost per run and per week. A session page shows every step, the model, the subagents it started with their model and cost, and the `hermes --resume <id>` command |
| `/wrapped` | A month or a year as story slides (see Wrapped below) |
| `/projects` | Cost per project, tap one to see its sessions |
| `/settings` | A short list with one page each: appearance, alerts, notifications, budget guard, advanced |
| `/api/summary` | Limits, forecast, accounts, running and just finished jobs, whether the `USAGECAST_PC` machine is online in the tailnet (`pc`), what is down (`down`) and this limit week's cost as JSON, for widgets |

Period with `?p=w` (since the last weekly limit reset, default), `?p=1`, `?p=7`, `?p=30` or a custom range like
`?p=2026-10-01..2026-10-07` (the "Custom" button).

![History: cost per day by the biggest items and a heatmap by weekday and hour](docs/history.png)

Light and dark mode follow the system setting. On an iPhone, open it in Safari and choose "Add to Home Screen" to start
it like an app.

<img src="docs/phone-dark.png" width="260" alt="Overview on a phone in dark mode, with the tab bar at the bottom">

**Several accounts:** When Hermes' credential pool holds more than one Claude account, each one gets its own block,
read with its own login. A badge says which one is in use (its usage or request count rose in the last 30 minutes),
which one Hermes picks next and which one sits at its limit. Alerts run per account, and the budget guard only steps in
when every account is tight. With one account everything looks as before.

**Right now:** The agents working at this moment with bot · chat, what they are doing, for how long and on which model,
plus the subagents they started. It refreshes every 5 seconds while the page is open and warns when the Hermes gateway
is down.

**Background jobs:** Below the agents, every running Hermes background process (`processes.json` of each home) with its
command, bot · chat and runtime; the row opens the session that started it. Long jobs can report how far they are in a
small JSON file, `$HERMES_HOME/progress/<name>.json`:

```json
{"title": "Close-ups", "done": 9, "total": 28, "frac": 0.62, "step": "desk-evening", "detail": "Sample 318/512",
 "pid": 12345, "started": 1795380000, "at": 1795381500, "image": "/path/to/last-frame.thumb.jpg", "state": "running"}
```

All fields but `title` are optional. Share = (done + frac) / total, or frac alone; the time left comes from the rate
since `started`. When `pid` is the background process or runs under it, the file fills that row, else it gets its own
row while `pid` lives (without a pid: up to 30 min after the last write). `state` done/failed, a finished `total` or a
dead `pid` show as Done/Failed/Stopped for 15 minutes. `image` (png/jpg/webp, max 5 MB) shows as a thumbnail, and in full width on the page of the session that started the job.
`tools/progress.py` writes these files, so scripts need no JSON of their own:

```sh
python3 tools/progress.py set render --title "Close-ups" --total 28 --done 9 --step desk-evening --pid $$
blender -b scene.blend -a 2>&1 | python3 tools/progress.py blender render --frames 1 250   # Sample a/b, Fra:N
python3 tools/progress.py set render --image out/last.png   # thumbnail when Pillow is there
python3 tools/progress.py set render --state done
```

**Several accounts:** the limits card opens with all accounts pooled into one (mean use, next reset); "2 accounts"
folds out each account on its own, and the device remembers whether it was open.

**Mascot:** Beside the big weekly number sits an animated companion: terminal, debug duck, server rack, coffee, bot, pixel critter, token
eater, hamster in its wheel or paperclip. It
follows the 5-hour window (the week if your plan has none) and shows four moods by how full that window is: calm, busy from 50 %,
tight from 85 % (or a tight forecast) and asleep at the limit. Coffee level, bot battery and the eater's dots show what is left. It follows light and dark
mode and stands still with reduced motion. Pick one or turn it off under Settings > Appearance.

**Instant switches:** Tabs, periods and rows swap the page in place. The last 30 pages stay on the device and show at
once, then refresh quietly; a page not seen yet shows placeholder blocks while it loads.

## Wrapped

`/wrapped?m=2026-10` (a month) or `/wrapped?y=2026` (a year) plays your usage as full-screen story slides, tap or swipe
through them: tokens and API-price value, the top project, the most used tool, the busiest hour, the longest streak, the
times you hit a limit, subagent runs, and a usage type with the mascot. Each big number has a muted line against the
month or year before. A running month shows "so far". The History page links every month and year with data, and on
the first days of a month the overview points to the last one. All of it is computed locally from the same data.

## Languages

English is the default. Switch to German with the link at the bottom of every page or with `?lang=de`, the choice is
kept in a cookie. `USAGECAST_LANG=de` makes German the default for the dashboard and the alerts.

All text lives in `locales/<code>.json`. For a new language, copy `locales/en.json`, translate the values and run
`python3 app.py --test`. The self-test checks that every language has the same keys and placeholders and that every page
renders without leftover keys.

## How it calculates

1. **Real cost:** `session_model_usage` holds the tokens Anthropic reported for every session (input, cache read, cache
   write, output). With the official API price list (`PRICES` in `app.py`) this gives the exact API value. On a Pro or
   Max plan Anthropic counts the limit with the same weights.
2. **Breakdown:** Every session is replayed step by step. For each API call it is known what was in the prompt (system
   prompt parts, tool descriptions, every tool result, plugin injections, messages, thinking), what was new and what
   came from the cache.
3. **Cache:** Where Hermes' `agent.log` has the call (`in=… cache=…`), the real cache value counts. That also reveals
   cache breaks without a pause. Otherwise the rule applies: after a pause longer than `cache_ttl` (5 min or 1 h) the
   cache is gone.
4. **Calibration:** Sizes come from text length (images as a flat amount) and are scaled to the real token counts per
   session. The sum of all items always equals the real cost exactly (the self-test checks this).
5. **Period:** Cost counts by the time of each single step. A session that started before the period only counts with
   the part that falls into it.

Thinking that Hermes does not store as text is filled in from the difference to the real output and stays in the
history like stored thinking.

**Projects:** Hermes only stores a working folder for terminal sessions. Every other session counts toward the project
whose path shows up most often in its tool calls: folders under `/opt` and `/srv` and Git repos in the home folder (one
level deeper too, like `~/projects/app`). Hermes' own folder only counts when hardly anything else shows up.

**Forecast:** The 5-hour window is extrapolated from the pace of the last hour. For the week Usagecast backtests two
methods on your last complete limit weeks: a straight line from the pace since the reset, and your weekly rhythm (which
share of a usual week's cost has passed by this hour). The rhythm is used when it is at least 10 % more accurate; the
fold under the weekly limit names the method and both errors (result in `data/forecast.json`).

**Pace and budget:** A mark on each limit bar shows how much of the window has passed. A forecast above 100 % means "Too fast"
with the time the limit will be full, 85-100 % "Tight", below that "On track" with the expected value at the reset. The
trend under the limits shows this limit week against the 100 % line, with the forecast dashed up to the reset. The daily budget is
what is left of the week divided by the days until the reset. When Anthropic's status page reports an incident, a line
under the limits says so.

**Limit split:** From the limit readings every 10 minutes and the cost per hour, Usagecast estimates how much API value
one percent of your week is. With that it splits the week into Hermes, Claude Code (sessions in `~/.claude/projects` on
the same machine or reported by other machines, see below) and the rest (claude.ai, the apps). Costs can be shown as a share of the week instead
of money.

**Prices:** A model missing from the price list is priced like Claude Opus and marked "estimated price".

## Settings

`/settings` is a short list, each row opens its own page: **Appearance** (light, dark or system, language, mascot, USD or EUR at
the ECB daily rate, compact or full numbers, default period, limits as used or left, costs as money or as % of the
week), **Alerts** (every alert on its own with its threshold, quiet hours), **Notifications** (ntfy or Telegram, see
below), **Budget guard** and **Advanced** (other machines, which Hermes home is read, your own ntfy server, the
dashboard address). Each page saves only its own values. They go to `data/settings.json`, readable only by its owner;
environment variables only set the defaults. A form saves only when it was sent from Usagecast's own page. By default
Usagecast reads the main Hermes home and every profile (`hermes profile create`) together; Advanced narrows it to one.
The limits stay the same, they belong to the account.

## Alerts via ntfy

Every 10 minutes the server checks the limits and sends at most one push message per window when

- the 5-hour window will be full soon at the pace of the last hour (30 minutes by default),
- the weekly forecast is above 100 % (at the earliest one day after the reset),
- the week passes 80 % and 90 %,
- the 5-hour window is free again after it was full,
- extra credits start being used, and when the month's credits pass one of your steps (e.g. 10 and 20, off by default),
- a chat has become expensive: its last three replies cost at least 0.5 % of the week each (a new chat starts far
  lower; 0.5 % is what the most expensive 5 % of replies cost on the author's setup),
- a single run is far off: a cron run or one reply costs three times its usual amount and at least 3 % of the week.

The last two need a few days of limit readings first (they work in % of the week). Tapping them opens the session.

**Budget guard** (off by default): on `/settings/budget` you mark recurring cron jobs that may wait. While the week gets tight
(forecast above 100 % from the second day, the week at 90 % or the 5-hour window at 85 %) Usagecast pauses them with
`hermes cron pause` and resumes them once there is room again, each time with a quiet push. Jobs you paused yourself
are never touched; the overview says which jobs are held back.

On Sunday evening a quiet digest follows: where the week stands, the biggest item and the change against last week.

**Setup in a minute:** On `/settings/notify`, tick "Own topic": "Set up push" creates your own random topic on [ntfy.sh](https://ntfy.sh). On
Android one button opens the ntfy app with the subscription; on an iPhone you copy the topic and follow the three steps
shown there. "Send test" shows the server's reply right away. Your own ntfy server with an access token works too, and
so does Hermes' ntfy channel (`NTFY_HOME_CHANNEL`, `NTFY_SERVER_URL`, `NTFY_TOKEN` in `~/.hermes/.env`).
`USAGECAST_NTFY` (full URL with topic) sets a default without the settings page.

**Bark (iPhone):** "Bark" pushes to your own [bark-server](https://github.com/Finb/bark-server) and the Bark app: server
address, device key and, if the server wants a login, user and password (Basic Auth; the password is never shown again).
Priorities map to Bark levels: high = `timeSensitive` (gets through Focus), normal = `active`, low = `passive`; the tap
opens the dashboard, all alerts share the group `usagecast`, the text is cut at 2,500 characters. "Hermes' channel" takes
Bark when Hermes pushes through it (`BARK_URL`, `BARK_KEY`, `BARK_USER`, `BARK_PASS` in `~/.hermes/secrets/bark.env`) and
falls back to Hermes' ntfy channel when Bark does not accept a message.

## Telegram Mini App

With a Hermes Telegram bot, Usagecast can live inside Telegram. Point the bot's menu button at the dashboard (an https
address the phone reaches, for example through Tailscale) with BotFather or the Bot API's `setChatMenuButton` and type
`web_app`. Opened there, it uses Telegram's haptics and back button, matches its colours, goes full screen on phones and
offers "Add to home screen" in the settings.

Under `/settings/notify`, the Telegram card picks the Hermes home whose bot to use (token and chat come from its `.env`:
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_HOME_CHANNEL`) and optionally a topic. Then alerts can go to Telegram (Push via
Telegram) with an "Open" button, the menu button shows the limits (`W 16% · 5h 68%`), and one pinned message keeps the
week, the 5-hour window and the agents at work up to date every 10 minutes. With several accounts, both name the one in use.

## Widgets (iPhone home screen and Lock Screen)

`widget/usagecast-widget.js` is a [Scriptable](https://scriptable.app) script that shows the weekly limit and the 5-hour
window of the account in use. Copy it into a new script in Scriptable, add a small Scriptable widget, pick the script and put your dashboard
address into "Parameter". It reads `/api/summary`, so the phone has to reach the dashboard (for example over Tailscale).

The same script works on the Lock Screen (iOS 16 or later): long-press the Lock Screen, tap "Customize", pick the Lock
Screen, tap the widget area (or the line above the clock), add Scriptable, then tap the new widget, choose the script and
enter the address as "Parameter". Circular shows the week as a ring, rectangular the week with its reset, a thin bar and
the 5-hour window, the line above the clock "Week 65% · 5h 6%". iOS tints them to match the clock.

## Claude Code on other machines

Claude Code on a laptop uses the same limits but writes its transcripts there. `tools/cc-report.py` (standard library,
Python 3.9 or later) sums its token counts per hour and model and sends only those numbers to the dashboard every 10
minutes; the limit split then counts them as Claude Code. On `/settings/advanced` under "Other machines": create a token, then
run the command shown there on the other machine, for example

```sh
curl -fsSO https://dashboard.example:8443/cc-report.py
python3 cc-report.py --url https://dashboard.example:8443 --token TOKEN --install
```

On a Mac this loads a LaunchAgent (`dev.usagecast.report`, every 10 minutes); on Linux it prints a crontab line.
`--dry-run` shows what would be sent. Settings live in `~/.config/usagecast/report.json` (mode 600). The endpoint is
`POST /api/ingest` with `Authorization: Bearer <token>`; a new token on `/settings` locks out the old one.

## Running it

```bash
python3 app.py --test        # self-test
python3 app.py --ntfy-test   # send a test alert to ntfy
python3 app.py --demo        # made-up data, reads nothing from Hermes, sends no alerts
PORT=7681 python3 app.py     # server on 127.0.0.1:7681
```

| Variable | Meaning |
|---|---|
| `PORT` | Port on 127.0.0.1, default 7682 |
| `HERMES_HOME` | Hermes folder, default `~/.hermes` |
| `USAGECAST_DATA` | Where measurements and the limit history go, default `data/` next to `app.py` |
| `USAGECAST_LANG` | Default language, `en` (default) or `de` |
| `USAGECAST_NTFY` | ntfy target, if not taken from Hermes |
| `USAGECAST_URL` | Default for the dashboard address in the settings, tapping an alert opens it |
| `USAGECAST_PC` | Tailnet host name of a machine whose online state `/api/summary` reports as `pc` (unset: `null`) |
| `USAGECAST_WATCH` | `Name=https://host/health`: `/api/summary` lists `Name` in `down` while that address fails or answers 5xx |
| `USAGECAST_PROXY_TOKEN` | Token a request through a Cloudflare tunnel must send as `Authorization: Bearer`; unset = no access that way |

In the background the server measures the system prompt and tool descriptions once a day (`--snapshot`, runs in the
Hermes venv) and fetches the subscription limits every 10 minutes through Hermes' OAuth login. The token never leaves
the Hermes process. Both end up in `data/`.

`usagecast.service` is a template for a systemd user service with the repo in `~/usagecast`.

## License

MIT, see [LICENSE](LICENSE).

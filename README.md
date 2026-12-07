# ops-assistant-kit

An open toolkit for running Claude Code as an always-on operations assistant for a small business, on a single low-cost VPS.

**Status: early.** The components run in a private production setup and are being extracted, cleaned and documented one by one. Three small modules are here so far; each one works on its own.

## Modules

| Module | What it does | State |
|---|---|---|
| [`ledger/`](ledger/ledger.ts) | Task ledger. A task can only be closed with proof that is checked (an existing commit or a non-empty file). | usable, tested |
| [`watchdog/`](watchdog/watchdog.sh) | Keeps one long-running session alive in tmux, with a restart limit per hour. | usable |
| [`voice/`](voice/transcribe.sh) | Voice-note transcription with a level check and normalisation before transcribing. | usable |
| messaging bridge | Telegram in and out | planned |
| knowledge search | One index across mail, chat and project notes | planned |

## Quick start

```bash
# task ledger (needs bun)
bun ledger/ledger.ts add "ship the fix"
bun ledger/ledger.ts list
bun ledger/ledger.ts close <id> commit:<sha>@/path/to/repo
bun test ledger

# watchdog (needs tmux), from cron every minute
START_CMD="claude" SESSION=assistant watchdog/watchdog.sh

# voice note (needs ffmpeg and python3 with faster-whisper)
voice/transcribe.sh note.oga de
```

## Why

Most agent frameworks stop at the demo. A small business needs the boring parts that make an assistant dependable over weeks of continuous work: it must come back after a crash, it must not lose a task, and "done" must mean something that can be checked.

## License

MIT

# ops-assistant-kit

An open toolkit for running Claude Code as an always-on operations assistant for a small business, on a single low-cost VPS.

**Status: early. This repository is a placeholder.** The components below run in a private production setup and are being extracted, cleaned and documented for public release.

## Planned modules

- **Watchdog**: restarts sessions after crashes, out-of-memory kills and usage limits
- **Task ledger**: every task is logged on arrival and can only be closed with proof (commit, file or measured state)
- **Messaging bridge**: Telegram in and out, including voice notes
- **Voice notes**: transcription with level check and normalisation before transcribing
- **Knowledge search**: one index across mail, chat and project notes

## Why

Most agent frameworks stop at the demo. A small business needs the boring parts that make an assistant dependable over weeks of continuous work.

## License

MIT

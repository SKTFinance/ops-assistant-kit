#!/usr/bin/env bash
# Transcribe a voice note. Measures the level first, because very quiet
# recordings make speech models produce fluent nonsense.
# Usage: transcribe.sh <audio-file> [language]      (language default: de)
# Needs: ffmpeg, python3 with faster-whisper
set -euo pipefail
FILE="${1:?usage: transcribe.sh <audio-file> [language]}"
LANG_CODE="${2:-de}"
MIN_DB="${MIN_DB:--35}"          # below this mean level the result is not trustworthy
MODEL="${MODEL:-large-v3-turbo}"

MEAN=$(ffmpeg -hide_banner -i "$FILE" -af volumedetect -f null - 2>&1 \
  | sed -n 's/.*mean_volume: \(-\{0,1\}[0-9.]*\) dB.*/\1/p')
echo "mean level: ${MEAN:-unknown} dB" >&2
if [ -n "$MEAN" ] && awk -v m="$MEAN" -v t="$MIN_DB" 'BEGIN{exit !(m<t)}'; then
  echo "warning: recording is very quiet (below ${MIN_DB} dB); check the transcript against the audio" >&2
fi

WAV=$(mktemp --suffix=.wav); trap 'rm -f "$WAV"' EXIT
ffmpeg -hide_banner -loglevel error -y -i "$FILE" \
  -af 'highpass=f=80,loudnorm' -ar 16000 -ac 1 "$WAV"

# int8 on CPU keeps memory low enough for a small VPS
python3 - "$WAV" "$LANG_CODE" "$MODEL" <<'PY'
import sys
from faster_whisper import WhisperModel
wav, lang, model = sys.argv[1], sys.argv[2], sys.argv[3]
m = WhisperModel(model, device="cpu", compute_type="int8")
segments, _ = m.transcribe(wav, language=lang, vad_filter=True)
print(" ".join(s.text.strip() for s in segments))
PY

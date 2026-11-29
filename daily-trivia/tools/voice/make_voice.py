"""Records every host line (public/host-lines.js) as MP3 clips: public/voice/<host>/<key>-<n>.mp3.

Uses Kokoro-82M (Apache-2.0), an open text-to-speech model that sounds natural and may be used
commercially. Michael (am_michael) hosts all year; Santa (am_santa) hosts in December.
Setup (once):
  python3 -m venv venv && venv/bin/pip install kokoro-onnx soundfile     # plus: apt-get install espeak-ng ffmpeg
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Run:
  venv/bin/python tools/voice/make_voice.py --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--only michael] [--force]
Clips that already exist are skipped unless --force is given (so you can add lines and re-run).
"""
import argparse, json, os, subprocess, sys, tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

HOSTS = {
    # host: (Kokoro voice, speed, language)
    'michael': ('am_michael', 1.08, 'en-us'),
    'santa': ('am_santa', 0.98, 'en-us'),
}
# Broadcast polish: trim silence, a little presence and compression, and every clip at the same loudness.
FILTERS = ','.join([
    'highpass=f=70', 'equalizer=f=3000:t=q:w=1.2:g=2.5',
    'acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2',
    'silenceremove=start_periods=1:start_threshold=-45dB', 'areverse',
    'silenceremove=start_periods=1:start_threshold=-45dB', 'areverse',
    'loudnorm=I=-15:TP=-1.5:LRA=9', 'apad=pad_dur=0.05',
])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True)
    ap.add_argument('--voices', required=True)
    ap.add_argument('--only', choices=sorted(HOSTS))
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    lines = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'lines.js')]))
    tts = Kokoro(args.model, args.voices)
    made = skipped = 0
    for host, (voice, speed, lang) in HOSTS.items():
        if args.only and host != args.only:
            continue
        out_dir = os.path.join(ROOT, 'public', 'voice', host)
        os.makedirs(out_dir, exist_ok=True)
        for key, takes in lines[host].items():
            for n, text in enumerate(takes):
                out = os.path.join(out_dir, f'{key}-{n}.mp3')
                if os.path.exists(out) and not args.force:
                    skipped += 1
                    continue
                audio, sr = tts.create(text, voice=voice, speed=speed, lang=lang)
                with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
                    sf.write(wav.name, audio, sr)
                    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav.name, '-af', FILTERS,
                                    '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '48k', out], check=True)
                made += 1
                if made % 25 == 0:
                    print(f'{made} clips made', flush=True)
    print(f'done: {made} made, {skipped} already there')


if __name__ == '__main__':
    sys.exit(main())

"""Records the game-show host's lines (public/host-lines.js) as MP3 clips in public/voice/.

Uses the open-source Coqui TTS VITS model trained on the VCTK corpus, with one of its Irish speakers.
Setup (once):
  python3 -m venv venv && venv/bin/pip install "coqui-tts[codec]" six   # plus: apt-get install espeak-ng ffmpeg
  curl -LO https://github.com/coqui-ai/TTS/releases/download/v0.6.1_models/tts_models--en--vctk--vits.zip && unzip it
Run:
  venv/bin/python tools/voice/make_voice.py --model path/to/tts_models--en--vctk--vits [--speaker p245] [--force]
"""
import argparse, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

# Livelier than the model's default read-aloud style: a bit faster, a bit higher, more pitch movement,
# then a broadcast-style polish (presence boost, compression, loudness matched across clips).
LENGTH_SCALE = 0.93      # < 1 speaks faster
NOISE_SCALE = 0.78       # more variation in intonation (model default 0.667)
PITCH_UP = 1.04          # about +0.7 semitone (also 4% faster)
FILTERS = ','.join([
    'asetrate=22050*%s' % PITCH_UP, 'aresample=44100',
    'highpass=f=70', 'equalizer=f=3200:t=q:w=1.2:g=3', 'equalizer=f=180:t=q:w=1:g=1.5',
    'acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2',
    'silenceremove=start_periods=1:start_threshold=-45dB', 'areverse',
    'silenceremove=start_periods=1:start_threshold=-45dB', 'areverse',
    'loudnorm=I=-15:TP=-1.5:LRA=9', 'apad=pad_dur=0.06',
])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True)
    ap.add_argument('--speaker', default='p245')
    ap.add_argument('--out', default=os.path.join(ROOT, 'public', 'voice'))
    ap.add_argument('--force', action='store_true', help='re-record clips that already exist')
    ap.add_argument('--only', nargs='*', help='line ids to record')
    ap.add_argument('--text', help='record this text to --out/sample.mp3 instead (for trying voices)')
    a = ap.parse_args()

    from TTS.utils.synthesizer import Synthesizer
    tmp = tempfile.mkdtemp()
    cfg = json.load(open(os.path.join(a.model, 'config.json')))
    spk = os.path.join(a.model, 'speaker_ids.json')
    cfg['speakers_file'] = spk
    cfg.setdefault('model_args', {})['speakers_file'] = spk
    cfg_path = os.path.join(tmp, 'config.json')
    json.dump(cfg, open(cfg_path, 'w'))
    syn = Synthesizer(tts_checkpoint=os.path.join(a.model, 'model_file.pth'), tts_config_path=cfg_path, use_cuda=False)
    syn.tts_model.length_scale = LENGTH_SCALE
    syn.tts_model.inference_noise_scale = NOISE_SCALE

    if a.text:
        lines = {'sample': a.text}
    else:
        lines = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'lines.js')]))
        if a.only:
            lines = {k: v for k, v in lines.items() if k in a.only}
    os.makedirs(a.out, exist_ok=True)
    for i, (lid, text) in enumerate(lines.items()):
        mp3 = os.path.join(a.out, lid + '.mp3')
        if os.path.exists(mp3) and not a.force and not a.text:
            continue
        wav_path = os.path.join(tmp, lid + '.wav')
        syn.save_wav(syn.tts(text, speaker_name=a.speaker), wav_path)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav_path, '-af', FILTERS, '-ac', '1', '-ar', '44100',
                        '-b:a', '64k', mp3], check=True)
        print(f'[{i + 1}/{len(lines)}] {lid}: {text}', flush=True)


if __name__ == '__main__':
    sys.exit(main())

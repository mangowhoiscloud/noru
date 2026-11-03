"""Optional local production tool, never run during the website build.

Requires Apple Silicon, mlx-audio==0.6.4, soundfile and ffmpeg.
Usage: .venv-voice/bin/python scripts/make-voice-pack.py [cue ...]
The public directory contains only rendered audio, not model weights.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import mlx.core as mx
import soundfile as sf
from mlx_audio.tts.utils import load_model
from huggingface_hub import snapshot_download

root = Path(__file__).resolve().parents[1]
output = root / 'public/audio/noru-v1'
manifest = json.loads((output / 'manifest.json').read_text())
model_path = snapshot_download('mlx-community/' + manifest['model'], revision=manifest['modelRevision'])
model = load_model(model_path)
selected = set(sys.argv[1:])
unknown = selected - manifest['cues'].keys()
if unknown:
    raise ValueError(f'Unknown cues: {sorted(unknown)}')
with tempfile.TemporaryDirectory(prefix='noru-voice-') as temporary:
    for cue, item in manifest['cues'].items():
        if selected and cue not in selected:
            continue
        mx.random.seed(item.get('seed', 23))
        results = list(model.generate_custom_voice(
            text=item['text'], speaker=manifest['voice'], language='Korean',
            instruct=item.get('direction', manifest['direction']),
            temperature=item.get('temperature', .65), max_tokens=500,
        ))
        samples = mx.concatenate([r.audio for r in results])
        mx.eval(samples)
        duration = len(samples) / results[0].sample_rate
        ceiling = 6 if cue.startswith('friend_') else 12
        if not .5 <= duration <= ceiling:
            raise ValueError(f'{cue}: review unexpected duration {duration:.2f}s')
        wav = Path(temporary) / (cue + '.wav')
        sf.write(wav, samples.tolist(), results[0].sample_rate)
        source = ['ffmpeg', '-hide_banner', '-nostats',
                  '-ss', str(item.get('trimStart', 0)), '-i', str(wav)]
        measured = subprocess.run(source + [
            '-af', 'highpass=f=65,loudnorm=I=-19:TP=-2:LRA=8:print_format=json',
            '-f', 'null', '-'], capture_output=True, text=True, check=True)
        stats, _ = json.JSONDecoder().raw_decode(measured.stderr[measured.stderr.rfind('{'):])
        normalization = 'loudnorm=I=-19:TP=-2:LRA=8:linear=true:' + ':'.join(
            f'{key}={stats[value]}' for key, value in [
                ('measured_I', 'input_i'), ('measured_TP', 'input_tp'),
                ('measured_LRA', 'input_lra'), ('measured_thresh', 'input_thresh'),
                ('offset', 'target_offset')])
        subprocess.run(source + ['-loglevel', 'error', '-y',
            '-af', 'highpass=f=65,' + normalization + ',afade=t=in:d=0.025',
            '-ar', '48000', '-codec:a', 'libmp3lame', '-b:a', '128k',
            str(output / item['file']),
        ], check=True)
        print(f'{cue}: {duration:.2f}s. Review pronunciation before publishing.', flush=True)

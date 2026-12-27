#!/usr/bin/env python3
"""Rosetta's Esperanto recordings: voice/eo.json (where each phrase is) and voice/eo-NN.bin (Ogg Opus clips, end to end).

    node tools/voice-list.mjs > list.json
    python tools/make-voice.py list.json voices/ voice/        (needs piper-tts and ffmpeg)

`voices/` holds two of Piper's Polish voices and their .json files, from huggingface.co/rhasspy/piper-voices:
gosia (the course's own voice) and mc_speech (the other speaker), both trained on CC0 recordings. Polish has every sound
Esperanto has, but reads its spelling otherwise, so the voices are handed the sounds themselves: Esperanto has one to a
letter, and the stress is always on the last vowel but one.
"""
import io, json, re, subprocess, sys, time, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SOUND = {'a': 'a', 'b': 'b', 'c': 'ts', 'ĉ': 'tʃ', 'd': 'd', 'e': 'ɛ', 'f': 'f', 'g': 'ɡ', 'ĝ': 'dʒ', 'h': 'x', 'ĥ': 'x', 'i': 'i', 'j': 'j', 'ĵ': 'ʒ', 'k': 'k',
         'l': 'l', 'm': 'm', 'n': 'n', 'o': 'ɔ', 'p': 'p', 'r': 'r', 's': 's', 'ŝ': 'ʃ', 't': 't', 'u': 'u', 'ŭ': 'w', 'v': 'v', 'z': 'z'}
VOWELS = 'aeiou'
# words that lean on the next one, said without a stress of their own unless they stand alone
LEAN = set('la de da al en el kaj ke se ne mi vi li ŝi ĝi ni ili oni si ĉu po je'.split())


def sounds(word: str, alone: bool) -> str:
    w = word.lower()
    at = [i for i, c in enumerate(w) if c in VOWELS]
    stress = at[-2] if len(at) > 1 else at[0] if at and (alone or w not in LEAN) else -1
    out = ''
    for i, c in enumerate(w):
        # i before a vowel is a syllable of its own; the glide keeps the voice from running the two together
        glide = 'j' if c == 'i' and i + 1 < len(w) and w[i + 1] in VOWELS else ''
        n = 'ŋ' if c == 'n' and i + 1 < len(w) and w[i + 1] in 'kg' else ''
        out += ('ˈ' if i == stress else '') + (n or SOUND.get(c, '')) + glide
    return out


def phonemes(text: str) -> list[str]:
    text = re.sub(r'["()]', '', text.replace(';', ',').replace(':', ',')).strip()
    if text[-1:] not in '.!?':
        text += '.'
    alone = len(re.findall(r'[^\W\d_]+', text)) == 1
    return list(re.sub(r"[^\W\d_]+", lambda m: sounds(m.group(), alone), text))


def key(t: str) -> str:  # (as keyOf in src/books/rosetta/clips.ts)
    return re.sub(r'\s+', ' ', re.sub(r"[^\w' -]|_", '', t.lower())).strip()


class Speaker:
    def __init__(self, model: Path, pace: float):
        import onnxruntime
        from piper_tts import PiperVoice, SynthesisConfig
        self.v = PiperVoice.load(str(model))
        self.how = SynthesisConfig(length_scale=pace, noise_scale=0.4, noise_w_scale=0.3)

    def say(self, ph: list[str]):
        import numpy as np
        a = self.v.phoneme_ids_to_audio(self.v.phonemes_to_ids(ph), self.how)
        a = np.asarray(a[0] if isinstance(a, tuple) else a).squeeze().astype('float32')
        rate = self.v.config.sample_rate
        loud = np.abs(a) > 0.02 * max(1e-6, np.abs(a).max())
        on = np.flatnonzero(loud)
        a = a[max(0, on[0] - int(rate * .04)):on[-1] + int(rate * .09)]
        fade = int(rate * .012)
        a[:fade] *= np.linspace(0, 1, fade)
        a[-fade:] *= np.linspace(1, 0, fade)
        # every clip equally loud
        rms = float(np.sqrt((a[np.abs(a) > 0.05 * np.abs(a).max()] ** 2).mean()))
        return np.clip(a * min(0.14 / rms, 0.97 / np.abs(a).max()), -1, 1), rate


def opus(a, rate: int) -> bytes:
    pcm = (a * 32767).astype('int16').tobytes()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '20k', '-application', 'voip', '-map_metadata', '-1', '-fflags', '+bitexact', '-f', 'ogg', '-'], input=pcm, stdout=subprocess.PIPE, check=True).stdout


def main():
    lines, voices, out = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2]), Path(sys.argv[3])
    who = [Speaker(voices / 'gosia.onnx', 1.12), Speaker(voices / 'mc_speech.onnx', 1.35)]
    out.mkdir(parents=True, exist_ok=True)
    began = time.time()
    with ThreadPoolExecutor(4) as pool:
        clips = list(pool.map(lambda l: opus(*who[l[1]].say(phonemes(l[0]))), lines))
    files, at, size = [bytearray()], {}, 300_000
    for (text, _), c in zip(lines, clips):
        if len(files[-1]) + len(c) > size:
            files.append(bytearray())
        at[key(text)] = [len(files) - 1, len(files[-1]), len(c)]
        files[-1] += c
    for old in out.glob('eo-*.bin'):
        old.unlink()
    for i, f in enumerate(files):
        (out / f'eo-{i:02}.bin').write_bytes(f)
    (out / 'eo.json').write_text(json.dumps({'type': 'audio/ogg; codecs=opus', 'made': time.strftime('%Y%m%d%H%M'), 'at': at}, ensure_ascii=False, separators=(',', ':')))
    print(f'{len(at)} phrases, {len(files)} files, {sum(map(len, files)) / 1e6:.1f} MB, {time.time() - began:.0f} s')


if __name__ == '__main__':
    main()

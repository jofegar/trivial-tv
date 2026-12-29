#!/usr/bin/env python3
"""Append neural narration clips to an existing pack index without changing any old bytes or IDs.

Usage: python tools/extend_voice.py /path/to/es_ES-davefx-medium.onnx
       [--extra data/extra-questions.json] [--workers 7]
"""
import argparse
import hashlib
import json
import multiprocessing as mp
import pathlib
import tempfile
import time

from render_voice import ROOT, CUES, question_text, answer_text, init, render

MODEL_SHA = 'd2c9224e122321aac3c33343957fff4d0f465226cb74c66b0f520ca3f8c0dd07'
FINGERPRINT_TAG = b'piper-tts1.9.3-length1.02-noise0.45-noisew0.32-volume0.87-mp3cbr32-v1'
PACK_MAX = 1024 * 1024


def questions(path):
    bank = json.loads(path.read_text())
    return bank if isinstance(bank, list) else [q for rows in bank.values() for q in rows]


def sha(path):
    with path.open('rb') as stream:
        h = hashlib.sha256()
        for b in iter(lambda:stream.read(1024*1024), b''):
            h.update(b)
    return h.hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('model', type=pathlib.Path)
    p.add_argument('--cache', type=pathlib.Path, default=pathlib.Path('/tmp/trivial-voice/clips'))
    p.add_argument('--workers', type=int, default=7)
    p.add_argument('--out', type=pathlib.Path, default=ROOT/'audio'/'voice')
    p.add_argument('--bank', type=pathlib.Path, default=ROOT/'data'/'questions.json')
    p.add_argument('--extra', type=pathlib.Path, default=ROOT/'data'/'extra-questions.json')
    args = p.parse_args()
    assert sha(args.model)==MODEL_SHA, 'Model SHA differs from the deployed davefx voice'
    cfg = pathlib.Path(str(args.model)+'.json')
    fingerprint = hashlib.sha256(args.model.read_bytes()+cfg.read_bytes()+FINGERPRINT_TAG).hexdigest()
    args.cache.mkdir(parents=True, exist_ok=True)
    marker = args.cache/'.voice-fingerprint'
    if marker.exists():
        assert marker.read_text().strip()==fingerprint, 'Incompatible clip cache'
    marker.write_text(fingerprint+'\n')
    index_path = args.out/'index.json'
    old = json.loads(index_path.read_text())
    i = json.loads(index_path.read_text())
    assert i['version']==1 and i['engine']=='piper-es_ES-davefx-medium'
    # Snapshot hashes and ensure the existing index/pack files are complete.
    packs = [args.out/f'pack-{n:03}.mp3' for n in range(len(i['sizes']))]
    assert set(args.out.glob('pack-*.mp3'))==set(packs), 'Unexpected old/partial pack files'
    assert [f.stat().st_size for f in packs]==i['sizes']
    hashes = {f:sha(f) for f in packs}
    assert max(i['sizes']) <= PACK_MAX
    old_i = len(i['clips'])
    # Rebuild the spoken-text deduplication map from the original source mappings.
    known = {}
    def register(text, clip):
        assert known.get(text, clip)==clip, f'Inconsistent existing clip for {text!r}'
        known[text]=clip
    for text, clip in zip(CUES, i['cues']):
        register(text, clip)
    for text, clip in i['questions'].items():
        register(question_text(text), clip)
    for text, clip in i['answers'].items():
        register(answer_text(text), clip)
    assert set(known.values())==set(range(old_i)), 'Existing index has inaccessible clip IDs'
    base = questions(args.bank)
    extra = questions(args.extra)
    qs = base+extra
    qkeys = {q['q'] for q in qs}
    akeys = {a for q in qs for a in q['o']}
    assert set(i['questions']) <= qkeys and set(i['answers']) <= akeys, 'Old mappings would be stale'
    assert {q['q'] for q in base} <= set(i['questions']), 'Existing base bank lacks narration'
    assert {a for q in base for a in q['o']} <= set(i['answers']), 'Existing base choices lack narration'
    tasks = []
    def add(text):
        if text not in known:
            clip = old_i+len(tasks)
            known[text]=clip
            tasks.append((clip,text))
        return known[text]
    for key in sorted(qkeys-set(i['questions'])):
        i['questions'][key]=add(question_text(key))
    for key in sorted(akeys-set(i['answers'])):
        i['answers'][key]=add(answer_text(key))
    print(f'{len(extra)} supplemental questions; {len(i["questions"])-len(old["questions"])} additional question keys; {len(i["answers"])-len(old["answers"])} answer keys; {len(tasks)} new clips. Voice fingerprint {fingerprint}',flush=True)
    start = time.monotonic()
    result = {}
    if tasks:
        with mp.Pool(args.workers, initializer=init, initargs=(str(args.model), str(args.cache))) as pool:
            for clip, path, duration in pool.imap_unordered(render, tasks, chunksize=1):
                result[clip]=path
                n=len(result)
                if n==1 or n%25==0 or n==len(tasks):
                    elapsed=time.monotonic()-start
                    print(f'{n}/{len(tasks)} clips in {elapsed:.1f}s; remaining estimate {(len(tasks)-n)*elapsed/n:.0f}s',flush=True)
    # Only new packs are written. No appending to the last existing pack.
    with tempfile.TemporaryDirectory(prefix='.voice-extension-', dir=args.out) as tmp:
        tmp=pathlib.Path(tmp); pack=None; offset=0; pack_num=len(i['sizes'])-1
        try:
            for clip in range(old_i,old_i+len(tasks)):
                data=pathlib.Path(result[clip]).read_bytes()
                assert 100 < len(data) <= PACK_MAX
                if pack is None or offset+len(data)>PACK_MAX:
                    if pack:
                        pack.close()
                        i['sizes'].append(offset)
                    pack_num+=1;offset=0
                    pack=(tmp/f'pack-{pack_num:03}.mp3').open('wb')
                pack.write(data)
                i['clips'].append([pack_num,offset,len(data)])
                offset+=len(data)
            if pack:
                pack.close();i['sizes'].append(offset)
        finally:
            if pack and not pack.closed:
                pack.close()
        assert i['clips'][:old_i]==old['clips'] and i['sizes'][:len(packs)]==old['sizes']
        assert i['cues']==old['cues']
        assert all(i['questions'][k]==v for k,v in old['questions'].items())
        assert all(i['answers'][k]==v for k,v in old['answers'].items())
        assert all(sha(f)==h for f,h in hashes.items()), 'An existing pack changed during generation'
        assert set(i['questions'])==qkeys and set(i['answers'])==akeys
        staged=tmp/'index.json'
        staged.write_text(json.dumps(i,ensure_ascii=False,separators=(',',':'))+'\n')
        for f in sorted(tmp.glob('pack-*.mp3')):
            target=args.out/f.name
            assert not target.exists(), f'Refusing to replace {target}'
            f.replace(target)
        staged.replace(index_path)
    print(f'Appended {len(tasks)} clips, {len(i["sizes"])-len(packs)} packs; unchanged SHA-256 hashes for all {len(packs)} old packs.',flush=True)

if __name__=='__main__':
    main()

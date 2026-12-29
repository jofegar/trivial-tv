#!/usr/bin/env python3
"""Validate complete neural voice pack coverage and all MP3 frame boundaries."""
import json,pathlib,collections,struct
ROOT=pathlib.Path(__file__).resolve().parents[1]
voice=ROOT/'audio'/'voice';i=json.loads((voice/'index.json').read_text());bank=json.loads((ROOT/'data'/'questions.json').read_text())
qs=[q for cat in bank.values() for q in cat]
extra=ROOT/'data'/'extra-questions.json'
if extra.exists():
    supplemental=json.loads(extra.read_text())
    qs+=supplemental if isinstance(supplemental,list) else [q for cat in supplemental.values() for q in cat]
assert i['version']==1 and i['engine']=='piper-es_ES-davefx-medium'
assert set(i['questions'])=={q['q'] for q in qs},'Missing or stale question audio'
assert set(i['answers'])=={o for q in qs for o in q['o']},'Missing or stale alternative audio'
assert len(i['cues'])==4 and len(set(i['cues']))==4
used=set(i['questions'].values())|set(i['answers'].values())|set(i['cues'])
assert used==set(range(len(i['clips'])))
assert sum(i['sizes'])<500*1024*1024
packs=[(voice/f'pack-{n:03}.mp3').read_bytes() for n in range(len(i['sizes']))]
assert list(map(len,packs))==i['sizes']
assert max(i['sizes'])<=1024*1024
assert len(list(voice.glob('pack-*.mp3')))==len(packs),'Unexpected stale pack'
# Each indexed piece is composed of complete MPEG-2 Layer III CBR frames, 32 kb/s mono 22.05 kHz.
# This guarantees arbitrary clip concatenation starts at a valid frame header, with no ID3/Xing.
ends=collections.defaultdict(int);frames=0;min_duration=float('inf');max_duration=0
for p,offset,length in i['clips']:
    assert 0<=p<len(packs) and offset==ends[p] and 100<length<=len(packs[p])-offset
    pos=offset;end=offset+length;n=0;d=packs[p]
    while pos<end:
        h=int.from_bytes(d[pos:pos+4],'big')
        assert h>>21==0x7ff and (h>>19)&3==2 and (h>>17)&3==1,(p,pos,hex(h))
        assert (h>>12)&15==4 and (h>>10)&3==0 and (h>>6)&3==3,(p,pos,hex(h))
        pad=(h>>9)&1;pos+=72*32000//22050+pad;n+=1
    assert pos==end,(p,offset,length,pos)
    frames+=n;duration=n*576/22050;min_duration=min(min_duration,duration);max_duration=max(max_duration,duration);ends[p]=end
assert [ends[p] for p in range(len(packs))]==i['sizes']
print(f'OK: {len(qs):,} preguntas, {len(i["questions"]):,} textos, {len(i["answers"]):,} alternativas distintas, {len(i["clips"]):,} clips, {len(packs)} paquetes, {sum(i["sizes"])/1e6:.1f} MB.')
print(f'MP3 validados: {frames:,} frames; duración de clip entre {min_duration:.2f} y {max_duration:.2f} s, total {frames*576/22050/3600:.2f} h.')

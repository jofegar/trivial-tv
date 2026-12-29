#!/usr/bin/env python3
"""Render the audited bank in Spain Spanish using local Piper and MP3.
Requires Python piper-tts>=1.5, libmp3lame, and a Piper model + config.
Run from anywhere: python tools/render_voice.py /path/to/es_ES-davefx-medium.onnx
Intermediate clips cached outside repository, packed for low file count.
"""
import argparse, ctypes as C, ctypes.util, hashlib, json, os, pathlib, time, multiprocessing as mp, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
# Avoid reading single chemical symbols as words; this also handles isolated acronyms.
LETTERS = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', ['a','be','ce','de','e','efe','ge','hache','i','jota','ka','ele','eme','ene','o','pe','cu','erre','ese','te','u','uve','uve doble','equis','ye','zeta']))
CUES = ['Opción a.', 'Opción be.', 'Opción ce.', 'Opción de.']

def question_text(text):
    # Suena como las letras del símbolo, no como una palabra inventada.
    return re.sub(r'(símbolo(?: químico)? )([A-Z][a-z]?)\?', lambda m:m.group(1)+', '.join(LETTERS[c.upper()] for c in m.group(2))+'?', text)

def answer_text(text):
    if re.fullmatch(r'[A-Z][a-z]?', text):
        return ', '.join(LETTERS[c.upper()] for c in text) + '.'
    return text if text.endswith(('.', '?', '!')) else text + '.'

def init(model, clipdir):
    global voice, synth_cfg, np, lame, cache
    import onnxruntime as ort
    import numpy as np
    from piper_tts import PiperVoice, SynthesisConfig
    org = ort.SessionOptions
    def options():
        s = org(); s.intra_op_num_threads = 1; s.inter_op_num_threads = 1
        return s
    ort.SessionOptions = options
    voice = PiperVoice.load(pathlib.Path(model))
    synth_cfg = SynthesisConfig(length_scale=1.02, noise_scale=.45, noise_w_scale=.32, volume=.87, sentence_silence=.11)
    cache = pathlib.Path(clipdir)
    lame = C.CDLL(ctypes.util.find_library('mp3lame') or 'libmp3lame.so.0')
    lame.lame_init.restype = C.c_void_p
    for n in ('lame_set_in_samplerate','lame_set_out_samplerate','lame_set_num_channels','lame_set_mode','lame_set_brate','lame_set_quality','lame_set_bWriteVbrTag','lame_set_disable_reservoir'):
        f = getattr(lame,n); f.argtypes = [C.c_void_p,C.c_int]; f.restype=C.c_int
    for n in ('lame_init_params','lame_close'):
        f=getattr(lame,n); f.argtypes=[C.c_void_p]; f.restype=C.c_int
    lame.lame_encode_buffer.argtypes=[C.c_void_p,C.POINTER(C.c_short),C.POINTER(C.c_short),C.c_int,C.POINTER(C.c_ubyte),C.c_int]
    lame.lame_encode_buffer.restype=C.c_int
    lame.lame_encode_flush.argtypes=[C.c_void_p,C.POINTER(C.c_ubyte),C.c_int]; lame.lame_encode_flush.restype=C.c_int

def encode(pcm, rate):
    g=lame.lame_init()
    try:
        for n,val in [('lame_set_in_samplerate',rate),('lame_set_out_samplerate',22050),('lame_set_num_channels',1),('lame_set_mode',3),('lame_set_brate',32),('lame_set_quality',3),('lame_set_bWriteVbrTag',0),('lame_set_disable_reservoir',1)]:
            if getattr(lame,n)(g,val)!=0: raise ValueError(n)
        if lame.lame_init_params(g)<0:raise ValueError('lame_init_params')
        n=pcm.size; out=(C.c_ubyte*(int(n*1.25)+7200))(); p=pcm.ctypes.data_as(C.POINTER(C.c_short)); k=lame.lame_encode_buffer(g,p,p,n,out,len(out))
        if k<0:raise ValueError('lame_encode_buffer')
        tail=(C.c_ubyte*7200)(); m=lame.lame_encode_flush(g,tail,len(tail))
        if m<0:raise ValueError('lame_encode_flush')
        return bytes(out[:k])+bytes(tail[:m])
    finally:lame.lame_close(g)

def render(job):
    i, text = job
    path=cache/(hashlib.sha256(text.encode()).hexdigest()+'.mp3')
    if path.exists() and path.stat().st_size>100:return i,str(path),0
    chunks=[];rate=22050
    for chunk in voice.synthesize(text,synth_cfg):
        rate=chunk.sample_rate
        chunks.append(np.asarray(chunk.audio_int16_array,dtype=np.int16)); chunks.append(np.zeros(int(rate*.07),dtype=np.int16))
    if not chunks:raise ValueError(f'No audio for {text!r}')
    pcm=np.concatenate(chunks); data=encode(pcm,rate)
    if len(data)<100:raise ValueError(f'Empty audio for {text!r}')
    tmp=path.with_suffix(f'.{os.getpid()}.tmp');tmp.write_bytes(data);tmp.replace(path)
    return i,str(path),pcm.size/rate

def main():
    p=argparse.ArgumentParser();p.add_argument('model');p.add_argument('--cache',default='/tmp/trivial-voice/clips');p.add_argument('--workers',type=int,default=7);p.add_argument('--limit',type=int,default=0);p.add_argument('--tail',type=int,default=0,help='Pre-render only the final N jobs to populate the shared clip cache');p.add_argument('--out',default=str(ROOT/'audio'/'voice'));p.add_argument('--bank',default=str(ROOT/'data'/'questions.json'));args=p.parse_args()
    cache=pathlib.Path(args.cache); cache.mkdir(parents=True,exist_ok=True)
    model_path=pathlib.Path(args.model);cfg=pathlib.Path(str(model_path)+'.json');fingerprint=hashlib.sha256(model_path.read_bytes()+cfg.read_bytes()+b'piper-tts1.9.3-length1.02-noise0.45-noisew0.32-volume0.87-mp3cbr32-v1').hexdigest();marker=cache/'.voice-fingerprint'
    if marker.exists() and marker.read_text().strip()!=fingerprint: raise SystemExit('Cache belongs to a different voice/model/config; choose a fresh --cache directory')
    marker.write_text(fingerprint+'\n')
    bank=json.loads(pathlib.Path(args.bank).read_text()); qs=[q for cat in bank.values() for q in cat]
    # Map strings directly: verifier checks every game item and every option against this mapping.
    question_keys=sorted({q['q'] for q in qs}); answer_keys=sorted({o for q in qs for o in q['o']}); texts=[]; indices={}
    def add(text):
        if text not in indices: indices[text]=len(texts);texts.append(text)
        return indices[text]
    cues=[add(x) for x in CUES]
    questions={q:add(question_text(q)) for q in question_keys}
    answers={a:add(answer_text(a)) for a in answer_keys}
    jobs=list(enumerate(texts));
    # Spread short and long inputs across the run so throughput estimates are representative.
    import random
    random.Random(48729).shuffle(jobs)
    if args.limit:jobs=jobs[:args.limit]
    if args.tail:jobs=jobs[-args.tail:]
    start=time.monotonic(); duration=0; result={}
    with mp.Pool(args.workers,initializer=init,initargs=(args.model,str(cache))) as pool:
        for index,path,d in pool.imap_unordered(render,jobs,chunksize=1):
            result[index]=path;duration+=d;n=len(result)
            if n==1 or n%100==0 or n==len(jobs):
                elapsed=time.monotonic()-start;print(f'{n}/{len(jobs)} clips; {elapsed:.1f}s; {duration:.1f}s audio; {n/elapsed:.2f} clips/s; remaining estimate {(len(jobs)-n)*elapsed/n:.0f}s',flush=True)
    if args.limit or args.tail:return
    out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
    for stale in out.glob('pack-*.mp3'): stale.unlink()
    records=[]; pack=None; pack_num=-1; offset=0; sizes=[]
    for i in range(len(texts)):
        data=pathlib.Path(result[i]).read_bytes()
        if pack is None or offset+len(data)>1024*1024:
            if pack:pack.close();sizes.append(offset)
            pack_num+=1;pack=(out/f'pack-{pack_num:03}.mp3').open('wb');offset=0
        pack.write(data);records.append([pack_num,offset,len(data)]);offset+=len(data)
    if pack:pack.close();sizes.append(offset)
    index={'version':1,'engine':'piper-es_ES-davefx-medium','cues':cues,'questions':questions,'answers':answers,'clips':records,'sizes':sizes}
    (out/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n')
    print(f'Voice ready: {len(texts)} clips in {len(sizes)} packs, {sum(sizes)/1e6:.1f} MB',flush=True)
if __name__=='__main__':main()

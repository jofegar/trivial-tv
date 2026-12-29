#!/usr/bin/env python3
"""Original short, nonmusical game sound effects; regenerate without external assets."""
import math, random, wave, struct, subprocess, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]/'audio'/'effects';ROOT.mkdir(parents=True,exist_ok=True)
SR=22050;rng=random.Random(20261229)
def impact(t,level=1.0):
    if t<0:return 0
    return level*math.exp(-t*65)*(0.55*math.sin(2*math.pi*520*t)+0.45*rng.uniform(-1,1))
def synth(name,duration,fn):
    frames=[]
    for i in range(int(SR*duration)):
        t=i/SR;v=fn(t)*min(1,t/.003)*min(1,(duration-t)/.012)
        frames.append(int(max(-.85,min(.85,v))*32767))
    with tempfile.TemporaryDirectory() as d:
        wav=Path(d)/'effect.wav'
        with wave.open(str(wav),'wb') as f:
            f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes(struct.pack('<'+'h'*len(frames),*frames))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-codec:a','libmp3lame','-b:a','64k',str(ROOT/(name+'.mp3'))],check=True)
synth('step',.095,lambda t:.62*impact(t))
synth('dice',.62,lambda t:sum(impact(t-start,.32*(1-start*.7)) for start in (.02,.08,.15,.23,.32,.43,.56)))
# Single gliding confirmation tone, not a composed melody.
synth('correct',.47,lambda t:.47*math.exp(-t*5)*(math.sin(2*math.pi*(560*t+380*t*t))+.19*math.sin(2*math.pi*(1120*t+760*t*t))))
synth('incorrect',.39,lambda t:.38*math.exp(-t*4)*(math.sin(2*math.pi*(235*t-100*t*t))+.25*math.sin(2*math.pi*(470*t-200*t*t))))

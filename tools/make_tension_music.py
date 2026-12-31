#!/usr/bin/env python3
"""Four original, contrasting quiz suspense beds. Procedural instruments only.
No samples from other works, no borrowed motifs, no protected music.
"""
from pathlib import Path
import math, wave, subprocess, tempfile
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'audio'/'music';ROOT.mkdir(parents=True,exist_ok=True)
SR=32000
# The four original tonal/rhythmic plans deliberately use different tempi, registers,
# time signatures, orchestration, harmonic paths and rhythmic figures.
TRACKS=[
 dict(name='pistas',bpm=83,bars=20,meter=4,style='marimba',seq=[(45,[60,64,67,71]),(41,[60,65,69,72]),(43,[59,62,66,69]),(40,[59,64,67,70]),(45,[57,60,64,69])],pattern=[0,.75,1.5,2.5,3.25]),
 dict(name='cuenta-atras',bpm=108,bars=26,meter=4,style='pulse',seq=[(50,[62,65,69,72]),(46,[58,62,65,69]),(43,[58,62,67,70]),(45,[57,61,64,68]),(48,[60,63,67,70]),(45,[57,60,64,67])],pattern=[0,.5,1.5,2,3,3.5]),
 dict(name='misterio',bpm=91,bars=30,meter=3,style='pizz',seq=[(47,[59,62,66,69]),(43,[55,59,62,66]),(45,[57,61,64,68]),(42,[54,57,61,64]),(40,[55,59,64,67]),(42,[54,58,61,65])],pattern=[0,1,1.5,2.5]),
 dict(name='en-juego',bpm=120,bars=28,meter=4,style='electric',seq=[(48,[60,63,67,70]),(44,[56,60,63,67]),(41,[53,56,60,64]),(43,[55,59,62,65]),(46,[58,62,65,68]),(43,[55,58,62,65]),(48,[60,63,67,69])],pattern=[0,.5,1.25,2.25,3,3.75]),
]
def render(spec,seed):
 rng=np.random.default_rng(seed);beat=60/spec['bpm'];bars=spec['bars'];meter=spec['meter'];n=int(SR*beat*bars*meter);mix=np.zeros((n,2),np.float32)
 def add(a,start,vol,pan=0):
  i=int(start*beat*SR);end=min(n,i+len(a));length=end-i
  if length<=0:return
  mix[i:end,0]+=a[:length]*vol*math.sqrt((1-pan)/2);mix[i:end,1]+=a[:length]*vol*math.sqrt((1+pan)/2)
 def note(midi,start,dur,vol,preset,pan=0):
  f=440*2**((midi-69)/12);secs=dur*beat;t=np.arange(int((secs+.15)*SR))/SR;p=2*np.pi*f*t
  attack=np.minimum(t/.015,1);tail=np.exp(-np.maximum(t-secs,0)*24)
  if preset=='marimba':a=(np.sin(p)+.23*np.sin(2*p)+.09*np.sin(4.06*p))*attack*np.exp(-t*5.1)*tail
  elif preset=='pulse':a=(np.sin(p+.28*np.sin(2*p))+.17*np.sin(2*p))*attack*np.exp(-t*3)*tail
  elif preset=='pizz':a=(.75*np.sin(p)+.34*np.sin(2*p)+.11*np.sin(3*p))*attack*np.exp(-t*6)*tail
  elif preset=='electric':a=(np.sin(p)+.27*np.sin(2.004*p+.3)+.06*np.sin(3.02*p))*attack*np.exp(-t*2.6)*tail
  elif preset=='pad':a=(.64*np.sin(p)+.30*np.sin(p*1.002)+.10*np.sin(2*p))*np.minimum(t/.12,1)*tail*(.85+.15*np.sin(t*5))
  else:a=(np.sin(p)+.13*np.sin(2*p))*attack*np.exp(-t*2.1)*tail
  add(a,start,vol,pan)
 def hit(start,vol,kind):
  t=np.arange(int(.16*SR))/SR
  if kind=='thump':a=np.sin(2*np.pi*(75*t+1.9*(1-np.exp(-t*26))))*np.exp(-t*25)
  else:a=(rng.uniform(-1,1,len(t))*.55+np.sin(2*np.pi*1740*t)*.12)*np.exp(-t*60)
  add(a,start,vol,.05 if kind=='thump' else .35)
 for k in range(bars):
  base=k*meter;root,ch=spec['seq'][k%len(spec['seq'])];style=spec['style'];sec=k//4
  # A new phrase every four bars, with subtle variations in density instead of a fixed loop.
  if style=='marimba':
   note(root-12,base,1.25,.13,'bass',-.08);note(root-5,base+2.5,.7,.08,'bass',-.1)
   for j,b in enumerate(spec['pattern']):note(ch[(j*2+k+sec)%4]+(12 if j==3 else 0),base+b,.48,.065,style,(-1)**j*.30)
   if k%4 in (2,3):note(ch[2]+12,base+3.05,.72,.039,'marimba',.26)
   hit(base,.044,'thump');hit(base+2,.018,'tick')
  elif style=='pulse':
   for pos in (0,1.5,2.5,3.5):note(root-12+(7 if pos==2.5 else 0),base+pos,.42,.115,'bass',-.05)
   for j,b in enumerate(spec['pattern']):note(ch[(j+k*2+sec)%4]+(12 if j%3==0 else 0),base+b,.40,.052,'pulse',(-1)**j*.25)
   hit(base,.07,'thump');hit(base+2,.06,'thump');hit(base+1,.027,'tick');hit(base+3,.027,'tick')
  elif style=='pizz':
   note(root-12,base,1.05,.12,'pizz',-.1);note(root-5,base+2,.55,.08,'pizz',.12)
   for j,b in enumerate(spec['pattern']):note(ch[(j+k+sec)%4]+(12 if j==2 else 0),base+b,.50,.078,'pizz',(-1)**j*.37)
   if k%3==1:note(ch[1]+12,base+.5,1.2,.045,'pad',.25)
   hit(base,.038,'thump')
  else:
   for j,b in enumerate((0,1.25,2.5,3.25)):note(root-12+(7 if j==2 else 0),base+b,.66,.095,'bass',-.05)
   for j,b in enumerate(spec['pattern']):note(ch[(j*3+k+sec*2)%4]+(12 if j%4==1 else 0),base+b,.42,.053,'electric',(-1)**j*.33)
   hit(base,.059,'thump');hit(base+2,.056,'thump');hit(base+1,.024,'tick');hit(base+3.5,.019,'tick')
  for j,m in enumerate(ch[:3]):note(m-12,base+.08+j*.015,meter-.25,.025,'pad',(-1)**j*.25)
 # Gentle stereo delays, two-second fade boundaries avoid hard switch clicks.
 delay=int(.137*SR);mix[delay:]+=.115*mix[:-delay,::-1];delay2=int(.269*SR);mix[delay2:]+=.055*mix[:-delay2,::-1]
 mix=np.tanh(mix*1.35);mix*=.74/max(float(np.max(np.abs(mix))),1e-8)
 fade=int(SR*.85);mix[:fade]*=np.linspace(0,1,fade,dtype=np.float32)[:,None];outro=int(SR*1.2);mix[-outro:]*=np.linspace(1,0,outro,dtype=np.float32)[:,None]
 with tempfile.TemporaryDirectory() as d:
  wav=Path(d)/'track.wav'
  with wave.open(str(wav),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
  path=ROOT/(spec['name']+'.mp3');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(wav),'-af','loudnorm=I=-19:TP=-2.5:LRA=8','-ar','44100','-codec:a','libmp3lame','-b:a','96k',str(path)],check=True)
 print(spec['name'],round(n/SR,1),'s')
if __name__=='__main__':
 for j,s in enumerate(TRACKS):render(s,398101+j*317)

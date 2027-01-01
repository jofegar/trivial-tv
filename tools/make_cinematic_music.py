#!/usr/bin/env python3
"""Twenty new, independent instrumental compositions for Trivial TV.

Original chord sequences, melodic cells, rhythm patterns and arrangements.
No existing songs, soundtrack themes, recordings or samples of songs.
Uses the same freely licensed GM instrument bank/render path as the existing music.
"""
import ctypes as C, math, random, re, subprocess, tempfile, wave
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from make_varied_music import Synth, SR, ROOT, CH

# file slug, collection, arrangement, BPM, beats/bar, bars, tonic,
# seven GM instrument programs [lead, second voice, bass, ostinato, bed, accent, high color],
# separately composed progression and melodic cell (semitone offsets from tonic).
TRACKS = [
 ('nebulosa-de-jade','anime','alien',90,4,28,50,(73,11,38,46,89,48,98),[(0,'m9'),(5,'m7'),(2,'M7'),(10,'M7'),(3,'M7'),(7,'sus'),(8,'M7'),(0,'m9')],[2,9,7,3,14,12,10,5,7,2,0,9]),
 ('horizonte-azul','anime','quest',123,4,32,55,(68,60,33,24,49,12,73),[(0,'M'),(2,'m7'),(9,'m'),(5,'M7'),(4,'m7'),(10,'M'),(2,'m'),(7,'sus')],[4,2,9,7,11,4,12,9,5,2,7,4]),
 ('arena-celeste','anime','battle',140,4,36,47,(61,81,34,48,49,29,60),[(0,'m'),(10,'M'),(3,'m'),(8,'M'),(0,'m'),(5,'m'),(1,'M'),(7,'7sus')],[7,2,10,5,3,12,8,7,14,10,3,2]),
 ('cielo-de-cometas','anime','star',106,4,28,52,(81,73,36,11,88,48,10),[(0,'M7'),(9,'m7'),(4,'m7'),(2,'m7'),(5,'M7'),(7,'sus'),(11,'m7b5'),(0,'M')],[11,7,4,9,2,12,7,16,11,5,9,4]),
 ('ultimo-entrenamiento','deporte','retrofit',124,4,32,48,(81,62,38,27,90,4,87),[(0,'m'),(5,'m'),(3,'M'),(10,'M'),(8,'M'),(2,'m7b5'),(5,'m'),(7,'7')],[3,12,7,10,8,5,14,7,3,9,10,0]),
 ('un-paso-mas','deporte','rock',113,4,32,52,(29,61,34,27,48,4,80),[(0,'M'),(9,'m'),(2,'m'),(7,'sus'),(4,'m'),(5,'M'),(10,'M'),(7,'M')],[9,4,7,2,12,11,7,5,4,14,9,7]),
 ('luz-del-estadio','deporte','stadium',132,4,36,50,(62,56,34,28,49,30,4),[(0,'M'),(4,'m'),(11,'m7b5'),(5,'M'),(2,'m'),(9,'m'),(10,'M'),(7,'sus')],[2,7,4,11,16,9,12,7,5,9,4,2]),
 ('la-remontada','deporte','rise',102,4,28,53,(60,42,33,0,48,61,47),[(0,'m'),(8,'M'),(5,'m'),(3,'M'),(2,'dim'),(10,'M'),(5,'m'),(7,'7sus')],[5,3,10,0,7,8,12,5,14,10,7,3]),
 ('bosque-de-luciernagas','fantasia','woodland',104,3,36,55,(9,73,42,46,48,71,10),[(0,'M7'),(4,'m7'),(5,'M7'),(2,'m7'),(9,'m7'),(3,'M'),(7,'sus'),(0,'M')],[7,11,9,4,2,14,12,5,9,7,2,4]),
 ('salon-de-cristal','fantasia','waltz',94,3,36,50,(71,40,42,0,49,46,10),[(0,'M'),(7,'M'),(4,'m'),(9,'m'),(2,'m7'),(5,'m'),(7,'7'),(0,'M')],[4,9,7,11,14,12,5,2,7,9,4,0]),
 ('mapa-de-estrellas','fantasia','fairyquest',118,4,32,48,(73,68,42,46,49,45,12),[(0,'M'),(2,'m'),(5,'M'),(9,'m'),(7,'sus'),(3,'M'),(5,'m'),(7,'M')],[9,7,4,2,11,14,5,7,12,9,7,4]),
 ('despertar-del-reino','fantasia','kingdom',86,4,28,52,(40,60,43,46,48,52,9),[(0,'M7'),(5,'M7'),(9,'m'),(4,'m7'),(2,'m'),(8,'M'),(7,'7sus'),(0,'M')],[2,4,11,7,16,14,12,9,5,7,4,2]),
 ('umbral-de-hierro','oscura','industrial',118,4,32,45,(61,81,39,45,91,47,38),[(0,'m'),(1,'M'),(6,'dim'),(0,'m'),(8,'M'),(2,'m7b5'),(5,'m'),(7,'7b9')],[0,6,2,8,3,10,1,7,12,6,5,0]),
 ('orbita-sin-sol','oscura','deep',74,4,24,43,(89,69,38,11,95,42,98),[(0,'m9'),(6,'7'),(1,'M7'),(8,'M7'),(5,'m7'),(10,'m7'),(2,'m7b5'),(7,'7b9')],[10,1,8,3,14,6,7,2,12,8,5,1]),
 ('catedral-en-ruinas','oscura','gothic',80,4,28,46,(19,52,43,42,48,61,14),[(0,'m'),(8,'M'),(1,'M'),(5,'m'),(3,'m'),(10,'M'),(2,'dim'),(7,'7b9')],[3,8,7,1,10,12,6,5,14,8,3,0]),
 ('legion-estelar','oscura','march',112,4,32,44,(61,56,43,48,52,47,57),[(0,'m'),(5,'m'),(6,'dim'),(8,'M'),(10,'m'),(3,'M'),(1,'M'),(7,'7')],[0,7,10,6,3,12,1,5,9,8,2,7]),
 ('campanas-de-ceniza','lugubre','dirge',71,3,32,45,(14,42,43,19,52,48,11),[(0,'m'),(8,'m'),(6,'dim'),(3,'m'),(1,'M'),(5,'m'),(2,'m7b5'),(7,'7b9')],[7,6,3,10,1,12,5,8,2,0,6,3]),
 ('la-noche-sin-luna','lugubre','lament',68,4,24,50,(0,42,43,71,48,11,69),[(0,'m9'),(3,'m'),(10,'m7'),(8,'M7'),(1,'M7'),(5,'m7'),(2,'dim'),(7,'7b9')],[14,10,7,1,5,3,12,8,2,6,3,0]),
 ('la-ultima-frontera','epica','frontier',128,4,36,48,(60,56,43,48,49,47,52),[(0,'m'),(3,'M'),(8,'M'),(5,'m'),(2,'m7b5'),(10,'M'),(5,'M'),(7,'sus')],[7,14,10,3,12,5,8,7,17,14,10,2]),
 ('corona-de-fuego','epica','triumph',112,4,32,55,(61,60,43,48,52,47,56),[(0,'M'),(2,'m'),(10,'M'),(5,'M'),(9,'m'),(3,'M'),(4,'m7'),(7,'sus')],[4,12,9,7,16,11,5,14,12,7,2,9]),
]

def arrangement(spec,seed):
 name,collection,style,bpm,meter,bars,tonic,programs,progress,motif=spec
 rng=random.Random(seed);events=[]
 total=bars*meter
 def note(ch,n,t,d,v):
  if t<0 or t>=total or d<=.025:return
  n=int(n); n=max(0,min(127,n));v=max(1,min(108,int(v+rng.randint(-3,3))))
  events.extend([(t,1,ch,n,v),(min(t+d,total+.02),0,ch,n,0)])
 def chord(ch,notes,t,d,v,spread=.011):
  for j,n in enumerate(notes):note(ch,n,t+j*spread,max(.04,d-j*spread),v-j)
 def drum(n,t,v,d=.12):note(9,n,t,d,v)
 def near(n,notes):
  return min([p+12*k for p in notes for k in range(-2,3)],key=lambda p:abs(p-n))
 def melodic(t,degree,notes,ch=0,vel=70,d=.6,snap=False):
  pitch=tonic+24+degree
  if snap:pitch=near(pitch,notes)
  note(ch,pitch,t,d,vel)
 intense=style in ('battle','industrial','march','frontier','triumph')
 rock=style in ('retrofit','rock','stadium','rise')
 magical=style in ('woodland','waltz','fairyquest','kingdom')
 quiet=style in ('alien','deep','dirge','lament','star','gothic')
 for b in range(bars):
  t=b*meter;section=b//8;within=b%8;final=b>=bars-4;intro=b<4
  off,quality=progress[(b+ (2 if section==2 else 0))%len(progress)]
  if final and b==bars-1:off,quality=progress[0]
  root=tonic+off;ints=CH[quality];notes=[root+12+x for x in ints]
  voicing=sorted([n-12 if n>tonic+23 else n for n in notes]);bass=root-12
  energy=(0 if intro else 1 if section==1 else 2 if section==2 else 1)
  if final:energy=0
  dynamic=energy*4
  if quiet and style not in ('star','gothic'):dynamic-=5
  idx=(2*b+section*3)%len(motif);a,z,third=[motif[(idx+k)%len(motif)] for k in (0,1,2)]
  if section==2 and within<4:a+=12;z+=7;third+=12
  # The string or synth bed opens and resolves each phrase; bass and chord
  # voicings are separately voiced from the melodic cells.
  chord(4,voicing,t+.02,meter-.09,42+dynamic)
  if b%2==0 and not intro:
   note(1,near(tonic+12+motif[(idx+4)%len(motif)],notes),t+.12,meter*.80,48+dynamic)
  if magical:
   if meter==3:
    note(2,bass,t,1.58,64+dynamic)
    if style=='waltz':
     chord(3,voicing,t+1,.63,52+dynamic);chord(3,voicing,t+2,.63,49+dynamic)
    else:
     for k,pos in enumerate((0,.5,1,1.5,2,2.5)):note(3,notes[(k+within)%len(notes)]+(12 if k%4==3 else 0),t+pos,.40,47+dynamic)
    if not intro:drum(54,t+2,31);drum(41,t,36)
    melodic(t+.15,a,notes,vel=64+dynamic,d=.77,snap=True);melodic(t+1.12,z,notes,vel=61+dynamic,d=.60)
    if within%3==2:melodic(t+2.03,third,notes,vel=61,d=.76,snap=True)
   else:
    note(2,bass,t,1.70,63);note(2,bass+7,t+2,1.5,58)
    for k,pos in enumerate((0,.5,1,1.75,2.5,3.25)):note(3,notes[(k+b)%len(notes)]+(12 if k in (2,5) else 0),t+pos,.40,49+dynamic)
    melodic(t+.5,a,notes,vel=68+dynamic,d=.75,snap=True);melodic(t+1.65,z,notes,vel=64+dynamic,d=.68)
    melodic(t+2.85,third,notes,vel=61,d=.82,snap=within==7)
    if energy:drum(41,t,42);drum(54,t+1.5,34);drum(54,t+3.5,32)
   if within in (2,6):note(6,near(tonic+36+third,notes),t+meter-.6,.48,51+dynamic)
  elif rock or intense or style=='quest':
   six=intense and style not in ('march','triumph')
   pattern=[0,.5,1.5,2,2.5,3.5] if six else [0,1,1.75,2.5,3.5]
   if style=='march':pattern=[0,1,2,3]
   if intro or final:pattern=[0,2]
   for j,pos in enumerate(pattern):note(2,bass+[0,7,0,12,7,0][j%6],t+pos,.30 if six else .5,70+dynamic)
   # Low pulses, syncopated guitar/synth or articulated strings.
   if rock and style!='rise':
    for j,pos in enumerate([.5,1.5,2.5,3.5]):chord(3,[root,root+7,root+12],t+pos,.30,65+dynamic)
   else:
    for j,pos in enumerate([0,.5,1,1.5,2,2.5,3,3.5] if energy else [0,1.5,2.5]):
     note(3,notes[(j+b)%len(notes)]-(12 if intense else 0),t+pos,.38 if energy else .58,55+dynamic)
   if not intro:
    if style in ('retrofit','rock','stadium','quest','battle'):
     for j in range(8):drum(42,t+j*.5,33+(j%2)*7)
     for pos in (0,2):drum(36,t+pos,67+dynamic)
     for pos in (1,3):drum(38,t+pos,55+dynamic)
     if within==7:drum(49,t+3.5,51)
    else:
     drum(41,t,70+dynamic);drum(45,t+1.5,57);drum(43,t+2,65+dynamic);drum(38,t+3,52)
     if within in (3,7):drum(49,t+3.5,57)
   if not final and (not intro or b%2==0):
    if style in ('march','triumph','frontier','kingdom'):
     melodic(t+.05,a,notes,vel=72+dynamic,d=1.18,snap=True);melodic(t+1.43,z,notes,vel=68+dynamic,d=.73);melodic(t+2.52,third,notes,vel=70,d=1.10,snap=True)
     if energy==2:chord(5,[root+12,root+19,root+24],t+2,.72,62)
    else:
     melodic(t+.30,a,notes,vel=66+dynamic,d=.63,snap=True);melodic(t+1.40,z,notes,vel=64+dynamic,d=.54);melodic(t+2.37,third,notes,vel=67+dynamic,d=1.15,snap=within==7)
     if within in (2,6):note(6,near(tonic+36+z,notes),t+3.55,.37,50+dynamic)
   elif final and b==bars-1:chord(5,[root+12,root+19],t,.85,57)
  else: # atmospheric alien landscapes, melancholy, or dark cathedral
   note(2,bass,t,meter-.15,58+dynamic)
   if style in ('alien','star','deep'):
    for j,pos in enumerate([.13,.85,1.6,2.35,3.3]):note(3,notes[(j+b)%len(notes)]+(12 if j in (1,4) else 0),t+pos,.60,46+dynamic)
   elif style=='gothic' or style=='dirge':
    chord(3,[root,root+7,root+12],t+.05,meter-.17,50+dynamic)
    if b%2==0:note(6,near(tonic+31+z,notes),t+meter-.83,.72,46)
   else:
    for j,pos in enumerate([0,1.4,2.75]):note(3,notes[(j+b)%len(notes)],t+pos,.8,45+dynamic)
   if not intro or b%2==0:
    melodic(t+.37,a,notes,vel=57+dynamic,d=1.0,snap=True)
    if within%2==0:melodic(t+meter*.56,z,notes,vel=55+dynamic,d=meter*.31,snap=style!='deep')
    else:melodic(t+meter*.43,third,notes,vel=53+dynamic,d=meter*.35)
   if style=='star' and energy:drum(36,t,48);drum(42,t+1.5,31);drum(38,t+3,33)
   elif style=='gothic' and within in (0,4):drum(41,t,55+dynamic)
   if within==7:note(5,near(tonic+24+third,notes),t+meter*.4,meter*.55,50+dynamic)
 return sorted(events)

def render_one(pair):
 idx,spec=pair
 name,collection,style,bpm,meter,bars,tonic,programs,_,_=spec
 synth=Synth()
 try:
  gain=synth.lib.fluid_synth_set_gain;gain.argtypes=[C.c_void_p,C.c_float];gain(synth.s,.32)
  for ch,program in enumerate(programs):
   synth.program(synth.s,ch,program)
   synth.cc(synth.s,ch,10,[66,46,64,35,80,54,94][ch])
   synth.cc(synth.s,ch,7,[100,76,90,82,72,76,67][ch])
   synth.cc(synth.s,ch,91,[40,43,14,27,53,35,43][ch])
  synth.cc(synth.s,9,7,90);synth.cc(synth.s,9,91,18)
  events=arrangement(spec,83017+idx*1217);spb=SR*60/bpm
  audio=np.zeros((int(bars*meter*spb+SR*1.6),2),dtype=np.int16);cursor=0
  for when,kind,ch,n,v in events:
   end=min(len(audio),int(when*spb));count=end-cursor
   if count>0:
    ptr=audio[cursor:].ctypes.data;synth.render(synth.s,count,ptr,0,2,ptr,1,2);cursor=end
   (synth.on(synth.s,ch,n,v) if kind else synth.off(synth.s,ch,n))
  ptr=audio[cursor:].ctypes.data;synth.render(synth.s,len(audio)-cursor,ptr,0,2,ptr,1,2)
  f=audio.astype(np.float32)/32768
  f[:int(SR*.5)]*=np.linspace(0,1,int(SR*.5))[:,None];f[-int(SR*1.5):]*=np.linspace(1,0,int(SR*1.5))[:,None]
  assert np.max(np.abs(f))<.99999, ('clipped',name)
  with tempfile.TemporaryDirectory() as td:
   wav=Path(td)/'mix.wav'
   with wave.open(str(wav),'wb') as w:w.setparams((2,2,SR,0,'NONE','not compressed'));w.writeframes((f*32767).astype('<i2').tobytes())
   subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-19:TP=-2.5:LRA=8','-ar','44100','-codec:a','libmp3lame','-b:a','96k','-metadata','title='+name.replace('-',' '),'-metadata','artist=Trivial TV - composicion original',str(ROOT/(name+'.mp3'))],check=True)
  print(name,collection,style,round(len(f)/SR,1),'s',flush=True)
 finally:synth.close()

if __name__=='__main__':
 ROOT.mkdir(parents=True,exist_ok=True)
 with ProcessPoolExecutor(max_workers=3) as pool:list(pool.map(render_one,enumerate(TRACKS)))

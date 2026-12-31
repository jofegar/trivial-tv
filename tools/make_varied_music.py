#!/usr/bin/env python3
"""Original quiz soundtrack. Render original arrangements with General MIDI instruments.
No song samples, themes or melodies from third-party compositions.
Requires NumPy, FFmpeg and libfluidsynth. TimGM6mb.sf2 is a freely licensed instrument bank.
"""
import ctypes as C, ctypes.util, math, random, subprocess, tempfile, wave, os
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'audio/music'
SF=os.environ.get('SOUNDFONT','/usr/share/sounds/sf2/TimGM6mb.sf2')
SR=44100
# Name, style, BPM, meter, bars, tonic MIDI, lead/accompaniment/bass/texture GM programs,
# original chord sequence (root offset and chord type), phrase-note offsets.
TRACKS=[
 ('reloj-de-sombras','cinema',102,4,28,50,(45,48,43,9),[(0,'m'),(-4,'M'),(3,'m'),(-2,'7'),(0,'m'),(5,'m'),(-5,'7'),(-2,'7')],[0,2,7,3,5,8,2,0]),
 ('codigo-rojo','electro',125,4,32,48,(81,87,38,95),[(0,'m'),(3,'M'),(8,'M'),(5,'m'),(0,'m'),(10,'M'),(3,'m'),(7,'7')],[0,7,10,3,2,5,3,7]),
 ('callejon-azul','jazz',112,4,28,50,(66,4,32,11),[(0,'m7'),(5,'m7'),(10,'7'),(3,'M7'),(8,'M7'),(2,'m7b5'),(7,'7b9'),(0,'m7')],[3,7,10,9,7,2,5,0]),
 ('expedicion','adventure',115,4,28,48,(60,48,42,12),[(0,'M'),(5,'M'),(9,'m'),(7,'M'),(2,'m'),(5,'M'),(3,'M'),(7,'sus')],[0,4,7,9,7,4,2,5]),
 ('observatorio','ambient',76,4,20,45,(11,89,36,98),[(0,'m9'),(3,'M7'),(8,'M7'),(5,'m7'),(0,'m9'),(10,'M7'),(2,'m7b5'),(7,'sus')],[12,7,14,10,7,3,5,2]),
 ('punto-de-mira','spy',109,4,28,47,(27,6,33,61),[(0,'m7'),(1,'7'),(0,'m7'),(5,'m7'),(8,'7'),(2,'m7b5'),(7,'7b9'),(0,'m7')],[0,3,6,7,10,9,5,2]),
 ('salon-de-enigmas','waltz',90,3,32,50,(71,0,42,45),[(0,'m'),(5,'m'),(10,'7'),(3,'M'),(8,'M'),(2,'dim'),(7,'7'),(0,'m')],[7,10,5,3,9,7,2,0]),
 ('circuito-neon','retro',128,4,32,45,(80,82,39,88),[(0,'m'),(8,'M'),(3,'M'),(10,'M'),(0,'m'),(5,'m'),(1,'M'),(7,'7')],[7,0,5,10,3,12,8,7]),
 ('rumbo-sur','latin',106,4,28,48,(24,12,32,56),[(0,'m7'),(5,'m7'),(10,'7'),(3,'M7'),(8,'M7'),(7,'7'),(2,'m7b5'),(7,'7b9')],[3,7,5,9,8,3,0,2]),
 ('ultima-oportunidad','chase',138,4,36,50,(48,45,43,61),[(0,'m'),(1,'M'),(0,'m'),(6,'dim'),(8,'M'),(5,'m'),(2,'dim'),(7,'7b9')],[0,2,3,7,6,5,8,7]),
 ('contratiempo','funk',113,4,32,45,(26,7,33,62),[(0,'m7'),(0,'m9'),(5,'9'),(5,'9'),(3,'M7'),(2,'7'),(7,'7sus'),(0,'m7')],[0,3,7,10,5,7,9,2]),
 ('el-laberinto','minimal',95,5,24,47,(12,10,43,92),[(0,'m'),(3,'M'),(1,'M'),(5,'m'),(8,'M'),(6,'dim'),(2,'m7b5'),(7,'sus')],[0,7,2,10,3,8,5,7]),
 ('gran-final','hero',120,4,32,48,(61,48,42,47),[(0,'m'),(8,'M'),(5,'m'),(10,'M'),(3,'M'),(8,'M'),(2,'dim'),(7,'sus')],[0,7,12,10,3,5,8,7]),
 ('luces-de-ciudad','lounge',92,4,24,53,(4,26,32,11),[(0,'M7'),(4,'m7'),(2,'m7'),(7,'9'),(9,'m7'),(5,'M7'),(8,'7'),(7,'7sus')],[4,7,11,9,2,5,7,4]),
 ('mas-alla-del-mapa','world',100,4,28,45,(15,46,43,74),[(0,'m'),(1,'M'),(5,'m'),(3,'M'),(10,'M'),(8,'M'),(2,'dim'),(7,'7')],[0,1,7,5,3,8,7,2]),
 ('silencio-estrategico','noir',81,4,22,50,(0,48,32,68),[(0,'m9'),(6,'7'),(5,'m7'),(1,'M7'),(8,'M7'),(2,'m7b5'),(7,'7b9'),(0,'m9')],[3,7,14,10,6,5,2,0]),
]
CH={'m':[0,3,7],'M':[0,4,7],'m7':[0,3,7,10],'M7':[0,4,7,11],'m9':[0,3,7,10,14],'7':[0,4,7,10],'7b9':[0,4,7,10,13],'m7b5':[0,3,6,10],'dim':[0,3,6,9],'sus':[0,5,7],'7sus':[0,5,7,10],'9':[0,4,7,10,14]}
def arrange(spec, seed):
 name,style,bpm,meter,bars,tonic,programs,progress,motif=spec
 rng=random.Random(seed); events=[]
 def note(ch,n,t,d,v):
  if t<0 or t>=bars*meter:return
  n=max(0,min(127,int(n)));v=max(1,min(110,int(v+rng.randint(-3,3))))
  events.extend([(t,1,ch,n,v),(min(t+d,bars*meter+.25),0,ch,n,0)])
 def drum(n,t,v,d=.12):note(9,n,t,d,v)
 def chord(ch,notes,t,d,v):
  for j,n in enumerate(notes):note(ch,n,t+.011*j,d-.011*j,v-j*2)
 # Original, style-specific rhythmic structures. Harmonic and melodic plans above are distinct.
 for b in range(bars):
  t=b*meter;step=b%len(progress);off,quality=progress[step];root=tonic+off;ints=CH[quality]
  chordtones=[root+12+x for x in ints]
  voicing=[n-12 if n>tonic+23 else n for n in chordtones]
  bass=root-12;phrase=b//4;section=b//8;accent=1 if section%2 else 0
  # The motif evolves through four-bar phrases; only a few lead notes, suitable beneath speech.
  a=motif[(2*b+section)%len(motif)]; z=motif[(2*b+section+1)%len(motif)]
  def lead(pos,d,n,v=69):
   note(0,tonic+24+n,pos+t,d,v)
  def backing(pos,d,v=47):chord(1,voicing,t+pos,d,v)
  def bassline(positions,values,d=.65,v=69):
   for j,pos in enumerate(positions):note(2,bass+values[j%len(values)],t+pos,d,v)
  def pad(pos,d,v=41):chord(3,voicing[:3],t+pos,d,v)
  if style=='jazz':
   bassline([0,1,2,3],[0,ints[1],7,(progress[(step+1)%len(progress)][0]-off)%12-1],.82,70)
   for pos in ([.66,2.66] if b%2 else [1.33,3]):backing(pos,.36,52)
   for i in range(4):
    drum(51,t+i,37);drum(51,t+i+.66,27)
   drum(44,t+1,36);drum(44,t+3,39);drum(38,t+2.67,25)
   if b%4!=3:lead(.16 if b%2 else .67,.48,a,65);lead(1.67,.65,z,62);lead(3.0,.38,motif[(b+3)%8],60)
   if accent and b%2==1:note(3,root+24+ints[-1],t+2,.75,45)
  elif style in ('electro','retro'):
   bassline([0,.5,1.5,2,2.75,3.5] if style=='electro' else [0,.5,1,1.75,2.5,3.5],[0,0,7,12,0,5],.30,67)
   for i in range(8):
    n=chordtones[(i+b+section)%len(chordtones)]
    note(1,n+(12 if i in (3,7) else 0),t+i*.5,.34,46+(i%2)*4)
    drum(42,t+i*.5,31+(i%2)*8)
   for p in (0,2):drum(36,t+p,68)
   for p in (1,3):drum(38,t+p,46)
   if accent or b%4 in (0,1):lead(.75,.55,a,65);lead(2.25,.78,z,61)
   if style=='retro':pad(0,3.8,36)
   elif b%4==3:lead(3.5,.3,motif[(b+3)%8],58)
  elif style=='ambient':
   bassline([0],[0],3.7,51);pad(0,3.75,45);backing(.1,3.5,37)
   if b%2==0:lead(.47,1.15,a,56);lead(2.7,.85,z,52)
   if b%4==3:lead(1.4,1.6,motif[(b+4)%8],48)
   if accent:note(1,root+24+ints[-1],t+1.75,1.4,41)
  elif style in ('cinema','chase','hero','adventure'):
   chase=style=='chase';hero=style=='hero';adv=style=='adventure'
   rhythm=[0,.5,1.5,2,2.5,3.5] if chase else ([0,1.5,2.5,3.5] if hero else [0,1,2.5])
   bassline(rhythm,[0,0,7,0,12,7],.33 if chase else .63,65)
   for i,p in enumerate(([0,.5,1,1.5,2,2.5,3,3.5] if chase else [0,.75,1.5,2.5,3.25])):
    note(1,chordtones[(i+b)%len(chordtones)]-(12 if chase else 0),t+p,.35 if chase else .62,45+accent*6)
   pad(0,3.8,38+accent*6)
   drum(41,t,57);drum(45,t+2.5,45)
   if chase or hero:drum(36,t+2,61);drum(38,t+3,42)
   if adv:drum(54,t+1.5,35);drum(54,t+3.5,42)
   if b%4!=3 or hero:
    lead(0 if hero else .75,.8 if hero else .47,a,65+accent*5);lead(2 if hero else 2.25,1.25,z,62+accent*4)
   if b%8==7:drum(49,t+3.4,39)
  elif style in ('spy','funk','latin','lounge'):
   latin=style=='latin';funk=style=='funk';spy=style=='spy'
   bassline([0,.75,1.5,2.5,3.25] if funk else [0,1.5,2.5,3.5],[0,7,0,ints[1],7],.43 if funk else .72,69)
   for p in ([.5,1.75,2.25,3.5] if latin else [.5,1.5,2.75,3.5] if funk else [1,2.5,3.67]):
    backing(p,.22 if funk or spy else .45,50)
   for p in (0,2):drum(36,t+p,52)
   for p in (1,3):drum(37 if latin or spy else 38,t+p,43)
   for p in [i*.5 for i in range(8)]:drum(70 if latin else 42,t+p,29+int(p%1!=0)*7)
   if latin:
    for p,n in [(0.75,64),(1.5,63),(2.75,62),(3.5,64)]:drum(n,t+p,40)
   if spy or b%4!=3:
    lead(.75 if spy else .25,.47,a,68);lead(2.0,.58,z,63)
    if b%2:lead(3.25,.35,motif[(b+5)%8],57)
   if accent and b%2==0:note(3,root+12+ints[-1],t+2.4,.62,44)
  elif style=='waltz':
   bassline([0],[0],1.2,65);backing(1,.55,50);backing(2,.55,46)
   lead(.1,.85,a,62);lead(1.15,.62,z,60)
   if b%4==2:lead(2,.78,motif[(b+4)%8],57)
   note(3,root+12+ints[(b+1)%len(ints)],t+2.02,.52,42)
   drum(37,t+2,27);drum(41,t,37)
  elif style=='minimal':
   bassline([0,2.5],[0,7],1.12,57);pad(0,4.7,36)
   for j,p in enumerate([0,.5,1.5,2.5,3,4,4.5]):note(1,chordtones[(j+section+b)%len(ints)],t+p,.28,46)
   for p in (0,2.5):drum(41,t+p,41)
   for p in (1.5,4):drum(37,t+p,29)
   if b%2:lead(.8,.52,a,61);lead(3.25,.7,z,57)
  elif style=='world':
   bassline([0,2],[0,7],1.65,60)
   for j,p in enumerate([0,.75,1.75,2.5,3.25]):note(1,chordtones[(j+b)%len(ints)],t+p,.58,47)
   for p,n in [(0,41),(.75,60),(1.5,64),(2.25,61),(3.5,64)]:drum(n,t+p,44)
   lead(.5,.46,a,64);lead(2.0,.58,z,61)
   if accent:note(3,root+24+ints[1],t+1.5,1.9,42)
  else: # understated piano / noir with a dramatic harmonic palette.
   bassline([0,2.5],[0,7],1.15,59);pad(0,3.9,34)
   if b%2==0:lead(.5,.88,a,64);lead(2.2,1.0,z,62)
   else:lead(1.35,.8,z,57)
   if accent:note(3,root+24+ints[1],t+1.15,1.8,41)
   drum(51,t+2,25);drum(41,t,38)
 return sorted(events)
class Synth:
 def __init__(self):
  self.lib=C.CDLL(ctypes.util.find_library('fluidsynth') or 'libfluidsynth.so.3')
  def bind(n,r,args):
   f=getattr(self.lib,n); f.restype=r; f.argtypes=args;return f
  p=C.c_void_p;i=C.c_int;s=C.c_char_p;d=C.c_double
  self.newset=bind('new_fluid_settings',p,[]);self.setnum=bind('fluid_settings_setnum',i,[p,s,d]);self.setint=bind('fluid_settings_setint',i,[p,s,i]);self.new=bind('new_fluid_synth',p,[p]);self.load=bind('fluid_synth_sfload',i,[p,s,i]);self.program=bind('fluid_synth_program_change',i,[p,i,i]);self.cc=bind('fluid_synth_cc',i,[p,i,i,i]);self.on=bind('fluid_synth_noteon',i,[p,i,i,i]);self.off=bind('fluid_synth_noteoff',i,[p,i,i]);self.render=bind('fluid_synth_write_s16',i,[p,i,p,i,i,p,i,i]);self.free=bind('delete_fluid_synth',None,[p]);self.freeset=bind('delete_fluid_settings',None,[p])
  self.settings=self.newset();self.setnum(self.settings,b'synth.sample-rate',SR);self.setnum(self.settings,b'synth.gain',.6);self.setint(self.settings,b'synth.reverb.active',1);self.setint(self.settings,b'synth.chorus.active',1)
  self.s=self.new(self.settings)
  if self.load(self.s,os.fsencode(SF),1)<0:raise RuntimeError('Soundfont not found')
 def close(self):self.free(self.s);self.freeset(self.settings)
 def part(self, spec,seed):
  name,style,bpm,meter,bars,tonic,programs,progress,motif=spec
  for ch,program in enumerate(programs):
   self.program(self.s,ch,program)
   self.cc(self.s,ch,10,[76,45,64,87][ch]);self.cc(self.s,ch,7,[100,86,99,70][ch]);self.cc(self.s,ch,91,[46,35,18,55][ch])
  self.cc(self.s,9,7,87);self.cc(self.s,9,91,18)
  events=arrange(spec,seed);spb=SR*60/bpm
  audio=np.zeros((int(bars*meter*spb+SR*1.6),2),dtype=np.int16);cursor=0
  for when,kind,ch,n,v in events:
   end=min(len(audio),int(when*spb));count=end-cursor
   if count>0:
    ptr=audio[cursor:].ctypes.data
    self.render(self.s,count,ptr,0,2,ptr,1,2);cursor=end
   (self.on(self.s,ch,n,v) if kind else self.off(self.s,ch,n))
  ptr=audio[cursor:].ctypes.data;self.render(self.s,len(audio)-cursor,ptr,0,2,ptr,1,2)
  f=audio.astype(np.float32)/32768
  f[:int(SR*.5)]*=np.linspace(0,1,int(SR*.5))[:,None];f[-int(SR*1.5):]*=np.linspace(1,0,int(SR*1.5))[:,None]
  with tempfile.TemporaryDirectory() as td:
   wav=Path(td)/'mix.wav'
   with wave.open(str(wav),'wb') as w:w.setparams((2,2,SR,0,'NONE','not compressed'));w.writeframes((f*32767).astype('<i2').tobytes())
   # Consistent perceived loudness, conservative peak ceiling, standard stereo MP3.
   subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-19:TP=-2.5:LRA=8','-ar','44100','-codec:a','libmp3lame','-b:a','96k',str(ROOT/(name+'.mp3'))],check=True)
  print(name,style,round(len(f)/SR,1),'s',flush=True)
if __name__=='__main__':
 ROOT.mkdir(parents=True,exist_ok=True)
 for j,spec in enumerate(TRACKS):
  synth=Synth()
  try:synth.part(spec,56470+791*j)
  finally:synth.close()

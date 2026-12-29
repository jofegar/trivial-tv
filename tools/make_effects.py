#!/usr/bin/env python3
"""Original short game effects and category fanfares; regenerate without external assets."""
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
# Elastic spring-like cartoon bounce, with a pitch drop, rebound and damped wobble.
def boing(t):
    p=2*math.pi*(225*t+220*.05*(1-math.exp(-t/.05))) + 1.9*math.sin(2*math.pi*11*t)*math.exp(-t*7)
    return .69*math.exp(-t*8)*min(1,t/.012)*(math.sin(p)+.20*math.sin(2*p)+.075*math.sin(3*p))
# Hard resin dice contacting a wooden surface: broadband contact impulse, short low
# resonances and irregular diminishing bounces. No sustained metallic sinusoid.
wood_rng=random.Random(348419)
contacts=[(.015,.85,1.0),(.067,.48,.91),(.106,.69,1.13),(.173,.42,.94),(.238,.57,1.05),(.314,.40,.87),(.405,.28,1.12),(.492,.17,.97),(.548,.09,1.03)]
def wood(t,start,amp,tune):
    x=t-start
    if x<0 or x>.085:return 0
    attack=min(1,x/.0015)
    transient=.60*wood_rng.uniform(-1,1)*math.exp(-x*185)
    body=.30*math.sin(2*math.pi*210*tune*x)*math.exp(-x*58)+.24*math.sin(2*math.pi*365*tune*x)*math.exp(-x*85)+.11*math.sin(2*math.pi*690*tune*x)*math.exp(-x*123)
    return amp*attack*(transient+body)
synth('step',.235,boing)
synth('dice',.57,lambda t:sum(wood(t,*c) for c in contacts))
# Keep the pre-existing fanfare percussion RNG sequence unchanged. New wood
# contacts have their own RNG; advance the legacy sequence exactly as before.
for i in range(int(SR*.095)): impact(i/SR)
for i in range(int(SR*.62)):
    for start in (.02,.08,.15,.23,.32,.43,.56):impact(i/SR-start,.32*(1-start*.7))
# Single gliding confirmation tone, not a composed melody.
synth('correct',.47,lambda t:.47*math.exp(-t*5)*(math.sin(2*math.pi*(560*t+380*t*t))+.19*math.sin(2*math.pi*(1120*t+760*t*t))))
synth('incorrect',.39,lambda t:.38*math.exp(-t*4)*(math.sin(2*math.pi*(235*t-100*t*t))+.25*math.sin(2*math.pi*(470*t-200*t*t))))

# Six original miniature category fanfares, written for this game. The short
# melodic cells and synthesized timbres are original, not sampled from games.
def note(t,on,dur,midi,timbre):
    x=t-on
    if x<0 or x>=dur:return 0
    f=440*2**((midi-69)/12);p=2*math.pi*f*x
    atk=min(1,x/.012);release=min(1,(dur-x)/.08)
    if timbre=='marimba':return atk*release*math.exp(-4*x)*(.8*math.sin(p)+.17*math.sin(2*p)+.07*math.sin(4.03*p))
    if timbre=='brass':return atk*release*(.63*math.sin(p)+.23*math.sin(2*p)+.10*math.sin(3*p)+.04*math.sin(4*p))
    if timbre=='harp':return atk*release*math.exp(-3.5*x)*(.65*math.sin(p)+.26*math.sin(2*p)+.15*math.sin(3*p)+.05*math.sin(5*p))
    if timbre=='synth':return atk*release*(.66*math.sin(p+.32*math.sin(2*p))+ .16*math.sin(2*p))
    if timbre=='glint':return atk*release*math.exp(-2.8*x)*(.65*math.sin(p)+.23*math.sin(3.01*p)+.12*math.sin(4.2*p))
    return atk*release*(.7*math.sin(p)+.17*math.sin(2*p)+.08*math.sin(3*p))
# Distinct original pitch cells and rhythms, each with a resolving chord.
fanfares={
 'geo':('marimba',[(0,.26,62),(.23,.30,69),(.48,.28,66),(.75,.64,74)],[(.75,.64,62),(.75,.64,69)]),
 'his':('brass',[(0,.32,55),(.31,.20,60),(.52,.26,64),(.79,.63,67)],[(.79,.63,55),(.79,.63,60)]),
 'art':('harp',[(0,.48,65),(.16,.50,69),(.32,.50,72),(.50,.50,76),(.76,.64,77)],[(.76,.64,65),(.76,.64,72)]),
 'sci':('synth',[(0,.20,65),(.20,.19,72),(.40,.18,70),(.58,.22,74),(.82,.58,77)],[(.82,.58,65),(.82,.58,69)]),
 'ent':('glint',[(0,.22,63),(.18,.25,68),(.44,.22,67),(.65,.23,70),(.88,.54,75)],[(.88,.54,63),(.88,.54,70)]),
 'dep':('brass',[(0,.21,60),(.17,.20,60),(.37,.26,67),(.66,.24,65),(.90,.55,72)],[(.90,.55,60),(.90,.55,67)]),
}
for category,(timbre,lead,back) in fanfares.items():
    def phrase(t,lead=lead,back=back,timbre=timbre,category=category):
        v=.44*sum(note(t,on,dur,m,timbre) for on,dur,m in lead)+.19*sum(note(t,on,dur,m,timbre) for on,dur,m in back)
        if category in ('his','dep'):v+=sum(.1*impact(t-on) for on in (0,.31,.79))
        return v
    synth('wedge-'+category,1.58,phrase)
synth('ui',.09,lambda t:.35*math.exp(-t*42)*(math.sin(2*math.pi*1280*t)+.24*math.sin(2*math.pi*2470*t)))

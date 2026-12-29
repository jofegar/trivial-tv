"""Generate an original soft quiz lounge loop. No samples, recordings or pre-existing melodies."""
import pathlib, math, wave, subprocess, numpy as np
ROOT=pathlib.Path(__file__).resolve().parents[1]
SR=44100; BPM=96; BEAT=60/BPM; N=int(SR*BEAT*4*12)
mix=np.zeros((N,2),dtype=np.float64)
rng=np.random.default_rng(3497)
def tone(midi,beat,length,amp,preset='keys',pan=0):
 f=440*2**((midi-69)/12);duration=length*BEAT
 t=np.arange(int((duration+.26)*SR))/SR
 if preset=='keys':
  attack=np.minimum(t/.014,1);release=np.exp(-np.maximum(t-duration,0)*15)
  e=attack*np.exp(-t*1.35)*release
  a=(np.sin(2*np.pi*f*t)+.21*np.sin(2*np.pi*(f*2.002)*t+.4)+.065*np.sin(2*np.pi*f*3.01*t))*e
 elif preset=='bass':
  e=np.minimum(t/.025,1)*np.exp(-t*1.3)*np.exp(-np.maximum(t-duration,0)*18)
  a=(np.sin(2*np.pi*f*t)+.16*np.sin(4*np.pi*f*t))*e
 else:
  e=np.minimum(t/.06,1)*np.exp(-t*2.1)*np.exp(-np.maximum(t-duration,0)*19)
  a=(np.sin(2*np.pi*f*t)+.09*np.sin(4*np.pi*f*t))*e
 start=int(beat*BEAT*SR)
 idx=(start+np.arange(len(t)))%N
 mix[idx,0]+=a*amp*math.sqrt((1-pan)/2);mix[idx,1]+=a*amp*math.sqrt((1+pan)/2)
# Original harmonic progression, sparse electric keys and rounded bass. 12 bars.
chords=[(48,[64,67,71,74]),(45,[60,64,67,71]),(50,[65,69,72,76]),(43,[65,69,71,76]),
        (41,[60,64,67,69]),(45,[60,64,67,71]),(50,[65,69,72,76]),(43,[65,69,71,74]),
        (48,[64,67,71,74]),(52,[62,67,69,71]),(50,[65,69,72,76]),(43,[65,69,71,74])]
# Newly composed short phrasing. Rests intentionally leave space for the narrator.
motifs=[[(.35,76,.9),(1.8,79,.45),(2.55,77,.55)],[(.65,76,.55),(1.55,72,.72),(3.1,74,.48)],
        [(0.8,77,.6),(2.4,81,.5),(3.05,79,.45)],[(.25,74,.8),(2.35,71,.55)],
        [(.35,72,.8),(1.9,76,.5),(2.95,74,.55)],[(.6,71,.55),(1.45,72,.5),(3.1,76,.5)],
        [(1.0,77,.65),(2.5,74,.78)],[(.25,71,.70),(1.55,74,.55),(3.15,76,.4)],
        [(0.4,79,.64),(1.9,76,.5),(2.7,74,.45)],[(.65,71,.68),(2.5,74,.65)],
        [(0.5,77,.55),(1.45,76,.66),(2.7,72,.5)],[(.35,74,.65),(1.8,71,.45),(3.1,67,.45)]]
for bar,(root,voicing) in enumerate(chords):
 b=bar*4
 tone(root,b,.98,.17,'bass',-.1)
 tone(root+7,b+2.10,.75,.115,'bass',.05)
 for j,note in enumerate(voicing):
  tone(note,b+.08+j*.035,1.34,.073,'keys',-.2+(j-.9)*.13)
  if bar%2==0:tone(note,b+2.7+j*.02,.48,.035,'keys',.05+j*.07)
 for pos,note,dur in motifs[bar]:
  tone(note,b+pos,dur,.07,'bell',.2)
# Gentle stereo ambience; wrap so tails continue seamlessly on loop.
mix+=.12*np.roll(mix,int(.145*SR),axis=0)[:,::-1]
mix=np.tanh(mix*1.45)
peak=float(np.max(np.abs(mix)));mix*=.78/max(peak,1e-8)
path=ROOT/'audio'/'background.wav'
with wave.open(str(path),'wb') as w:
 w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(path),'-codec:a','libmp3lame','-b:a','112k',str(ROOT/'audio'/'background.mp3')],check=True)
path.unlink()
print('Original loop: 30 seconds; MP3 encoded.')

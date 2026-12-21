"""Original two-score session. Render two passes for circular release tails."""
import ctypes as C, numpy as np,random,subprocess
L=C.CDLL('libfluidsynth.so.3')
P=C.c_void_p
def ptr(f,*a):
 f.restype=P
 return P(f(*a))
settings=ptr(L.new_fluid_settings)
R=32000
L.fluid_settings_setnum(settings,b'synth.sample-rate',C.c_double(R))
L.fluid_settings_setint(settings,b'synth.cpu-cores',1)
L.fluid_settings_setnum(settings,b'synth.gain',C.c_double(.45))
# MIDI notes, root + close piano voicings
h={'C':(36,55,59,62,64),'F':(41,57,60,64,67),'E':(40,55,59,62,67),'A':(33,55,60,64,67),'D':(38,53,57,60,64),'G':(31,53,59,62,69),'B':(35,55,59,62,65),'R':(38,54,60,64,69)}
# Each tuple is a phrase on an eighth-note grid. Dots hold, dashes rest.
M={'C':'E.GA.GDE','F':'C.DEC.A,-','E':'B,DEG.B.A','A':'G.E.D.C-', 'D':'F.AC^A.GF','G':'D.E.G.-G','B':'DGB.A.GE','R':'A.F#ED.-A,'}
B={'C':'G.AGE.CD','F':'A.GEC.A,-','E':'G.EB,D.EG','A':'C^BA.G.E-','D':'D.EF.AC^A','G':'B.AGD.B,-','B':'G.D.G.AB','R':'F#.A.D.ED'}
F={'C':'-E-GA.GE','F':'AC^A.G-EC','E':'-GAB.E.G','A':'A-AEC-DE','D':'D-FA.C^AD','G':'-D-GBA.G','B':'BG-DG.B-','R':'A-AF#D.EA'}
K={'C':'C.DE-G.A','F':'C^-AG.EC-','E':'BE-G.BG-','A':'-A.C^AG.E','D':'F-DEFA.G','G':'G-BA.D-G','B':'D-G.B.A-','R':'D.F#A.D-E'}
def soft_bass(out,notes,beat,gain=.088):
 # Add a round fundamental with a quiet octave and a smooth attack/release.
 for pos,key,dur,vel in notes:
  t=np.arange(round((dur*beat+.085)*R))/R
  phase=2*np.pi*440*2**((key-69)/12)*t
  attack=np.sin(np.minimum(t/.028,1)*np.pi/2)**2
  release=np.cos(np.clip((t-dur*beat)/.085,0,1)*np.pi/2)**2
  wave=(np.sin(phase)+.16*np.sin(2*phase))*attack*release*np.exp(-2.7*t)
  idx=(round(pos*R)+np.arange(len(t)))%len(out)
  out[idx]+=wave[:,None]*gain*vel/86

def felt_kick(out,hits):
 # A felt beater with no sampled click. Integrate a gentle 98 to 68 Hz glide.
 t=np.arange(round(.28*R))/R
 phase=2*np.pi*(68*t+30*.037*(1-np.exp(-t/.037)))
 envelope=np.sin(np.minimum(t/.016,1)*np.pi/2)**2*np.exp(-19*t)
 envelope*=np.minimum(1,(.28-t)/.025)**2
 wave=np.sin(phase)*envelope
 for pos,vel in hits:
  idx=(round(pos*R)+np.arange(len(t)))%len(out)
  out[idx]+=wave[:,None]*.063*vel/64

def render(game):
 syn=ptr(L.new_fluid_synth,settings)
 assert L.fluid_synth_sfload(syn,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)>=0
 for c,(patch,vol,pan) in enumerate([(0,104,56),(4,90,74),(24,85,39),(33 if game else 32,110,64),(12,100,76),(78,75,64),(80,60,60),(10,65,92),(27,80,82),(0,90 if game else 71,64)]):
  if c!=9:L.fluid_synth_program_change(syn,c,patch)
  for ctrl,val in [(7,vol),(10,pan),(91,24),(93,6)]:L.fluid_synth_cc(syn,c,ctrl,val)
 rng=random.Random(31+game)
 sections=(['ACEFDGRG','ACEFDGCG','FEADFERG','ACEFDGCG','DAEAFERG','FBEADGCG','ACEFDGCG','FBEADGCG'] if game else ['CFEADGCG','CFEAFERG','FEADFERG','DAEAFBDG','CFEADGCG'])
 beat=60/(132 if game else 108)
 bars=''.join(sections)
 events=[]
 bass_notes=[]
 kicks=[]
 def note(c,key,pos,dur,v):
  t=(bar*4+pos)*beat
  if not game and c==9:
   if key==36:
    kicks.append((t,v+rng.randrange(-3,4)))
    return
   if key in (37,42,46):v=round(v*.74)
  if c==3:
   bass_notes.append((t,key,dur,v+rng.randrange(-3,4)))
   return
  events.extend([(t,1,c,key,v+rng.randrange(-3,4)),(t+dur*beat,0,c,key,0)])
 for bar,ch in enumerate(bars):
  part,j=divmod(bar,8)
  root,*chord=h[ch]
  nextroot=h[bars[(bar+1)%len(bars)]][0]
  quiet=part==(4 if game else 3)
  strong=part in ([1,3,6,7] if game else [1,4])
  for k in range(8):
   pos=k*.5+(.026 if game else .062)*(k%2)
   if not quiet or k%2==0:note(9,46 if k==7 and j%2 else 42,pos,.19,47 if k%2 else 36)
   if k in ([0,3,5,6] if game and j%2 else [0,4,7] if game else [0,4]):note(9,36,pos,.3,60 if game else 64)
   if k in [2,6]:note(9,38 if game and not quiet else 37,pos+.01,.28,76 if game else 58)
   if j==7 and k>=6:note(9,47-k%3,pos+.25,.16,55)
   if strong and k in (1,5):note(9,70,pos,.19,57)
   if k in ([0,3,4,6,7] if game else [0,3,4,7]):
    bass={0:root,3:root+12,4:root+7,6:root,7:nextroot-1}[k]
    note(3,bass,pos,.36 if k else 1.2,86 if k==0 else 73)
   if k in ([0,3,6] if game else [0,5]):
    for q,n in enumerate(chord):note(1 if game else 0,n,pos+.009*q,.36 if k else 1.15,58)
   if k in (1,4,7) and not quiet:
    for q,n in enumerate(chord[1:]):note(8 if game else 2,n+12,pos+.014*q,.16,45 if game else 54)
   if quiet or strong and j%2:note(0 if game else 4,chord[k%4]+12,pos,.32,45)
  if j==0:note(9,49 if game else 81,0,.42,48)
  import re
  line=([F,K,F,K,M,B,K,F] if game else [M,B,M,B,M])[part][ch]
  if j==7:line='D.E.G..-' if part<len(sections)-1 else 'D.E.D.C.'
  motif=re.findall('[A-G][#^,]?|[-.]',line)
  assert len(motif)==8,(line,motif)
  lead=([4,6,0,4,1,0,6,4] if game else [5,4,0,1,5])[part]
  for k,key in enumerate(motif):
   if key in '.-':continue
   p=72+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[key[0]]+{'':0,'^':12,',':-12,'#':1}[key[1:]]
   d=1
   while k+d<8 and motif[k+d]=='.':d+=1
   pos=k*.5+(.026 if game else .062)*(k%2)
   note(lead,p-(12 if lead in (1,6) else 0),pos,d*.44,78 if lead!=6 else 64)
   if strong and k in (0,3,6):note(7,p+12,pos,.33,44)
   if j in (3,7) and k>=4:note(4 if lead!=4 else 0,p-12,pos,.27,55)
 length=round(R*len(bars)*4*beat)
 samples=np.zeros((length*2,2),np.float32)
 base=samples.ctypes.data
 head=0
 for rep in range(2):
  for time,on,c,key,v in sorted(events):
   end=min(len(samples),rep*length+round(time*R))
   if end>head:
    L.fluid_synth_write_float(syn,end-head,P(base+8*head),0,2,P(base+8*head),1,2)
    head=end
   if on:L.fluid_synth_noteon(syn,c,key,v)
   else:L.fluid_synth_noteoff(syn,c,key)
 if head<len(samples):L.fluid_synth_write_float(syn,len(samples)-head,P(base+8*head),0,2,P(base+8*head),1,2)
 out=samples[length:]
 if game:
  out*=.102/np.sqrt(np.mean(out**2))
  soft_bass(out,bass_notes,beat)
 else:
  out*=.094/np.sqrt(np.mean(out**2))
  soft_bass(out,bass_notes,beat,gain=.116)
  felt_kick(out,kicks)
 out=np.tanh(out)*.92
 name='play' if game else 'home'
 print(name,len(out)/R,np.max(abs(out)))
 subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-ar','24000','-b:a','56k','game/music/'+name+'.mp3'],input=out.tobytes(),check=True)
 L.delete_fluid_synth(syn)
for game in [False,True]:render(game)

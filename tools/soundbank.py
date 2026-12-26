"""Build the Dreamscape texture bank. Run from the project root.
Uses Python, numpy, scipy and selected stereo field-effect sources in a local input directory.
Finished assets are included, so this step isn't required when building the application.
"""
from pathlib import Path
import numpy as np, scipy.signal as sg, scipy.io.wavfile as wav, sys, json
src=Path(sys.argv[1])
base=Path("app/src/main/assets")
catalog=json.loads((base/'catalog.json').read_text())
F=24000
pi=np.pi
def unit(x):return x/max(x.std(),1e-10)
def filt(x,lo=0,hi=0,n=2):
    if lo:x=sg.sosfilt(sg.butter(n,lo,fs=F,btype='highpass',output='sos'),x,axis=0)
    if hi:x=sg.sosfilt(sg.butter(n,hi,fs=F,output='sos'),x,axis=0)
    return x
def field(i,start=0,lo=30,hi=9900):
    rate,a=wav.read(src/('pack%d.wav'%i),mmap=True)
    a=a[round(rate*start):round(rate*start)+N*2]
    assert rate==48000 and len(a)==N*2
    x=filt(sg.resample_poly(a.astype(float),1,2,axis=0),lo,hi)
    if i in (0,5,6):
        for hz in (640,1600,6200):
            b,d=sg.iirnotch(hz,40,fs=F)
            x=sg.lfilter(b,d,x,axis=0)
    return unit(x)
def sine(freq,depth=0,speed=.2):
    return np.sin(2*pi*freq*t+depth*np.sin(speed*2*pi*t))
def hum(hz,ratio=1,drift=0):
    return sum(v*sine(hz*k,drift*k,.13) for k,v in enumerate([1,.33*ratio,.22*ratio,.07*ratio,.09*ratio],1))
def noise(lo=40,hi=8000,width=.64,power=0):
    a=r.normal(size=(N,2))
    if power:
        f=np.maximum(25,np.fft.rfftfreq(N,1/F))
        a=np.fft.irfft(np.fft.rfft(a,axis=0)*f[:,None]**(power/2),n=N,axis=0)
    return unit(filt(a*width+(1-width)*a.mean(1)[:,None],lo,hi))
def swell(seconds=4):
    count=int(D/seconds)+4
    return np.stack([np.interp(t[:,0],np.linspace(-1,D+1,count),r.uniform(0,1,count)) for _ in range(2)],axis=1)
def hit(x,at,length,freq=100,end=None,mode='tone',vol=1,attack=.02,pan=0,mod=0):
    pos=int(at*F)
    if pos>=N or pos<0:return
    u=t[:min(int(length*F),N-pos),0]
    if not len(u):return
    bend=((end or freq)-freq)*u*u/length*.5
    if mode=='tone':
        y=np.sin(2*pi*(freq*u+bend)+mod*np.sin(u*26))
    else:
        y=unit(filt(r.normal(size=len(u)),freq,end))
    e=np.minimum(1,u/attack)*np.exp(-3*u/length)*np.minimum(1,(length-u)*50/length)
    x[pos:pos+len(u)]+=vol*(y*e)[:,None]*np.sqrt([1-pan*.9,1+pan*.9])
def droplets(x,rate,base,kind=0):
    for at in r.uniform(0,D,int(D*rate)):
        p=r.uniform(-.99,.99);f=base*r.uniform(.55,1.8);v=r.uniform(.08,1.0)**2
        if kind==1:
            hit(x,at,r.uniform(.008,.058),f,min(9600,f*3),'burst',v,.0006,p)
        elif kind==2:
            hit(x,at,.04,f,f*1.06,vol=v,attack=.001,pan=p)
            hit(x,at,.012,500,7500,'burst',vol=v*.5,attack=.001,pan=p)
        else:
            hit(x,at,.062,f,f*1.8,vol=v,attack=.002,pan=p)
            hit(x,at,.12,1600,5800,'burst',v*.09,.004,p)
def roll():
    x=noise(35,144,width=.24,power=-1)
    e=np.full((N,1),.02)
    for a in [2.6,17.1]:
        z=np.maximum(0,t-a)
        e+=np.minimum(1,z*1.3)*np.exp(-.37*z)*(.8+.25*sine(.76)+.13*sine(2.7))
    return e*(x+.34*noise(75,410,width=.45,power=-1))
def make(i):
    x=np.zeros((N,2))
    if i in (0,1,3):
        sea=field(3,.45,60,7300)
        if i==1:return sea
        if i==0:
            droplets(x,18,625)
            return (.53+.25*sine(.27,.9,.09))*noise(110,1050,power=-1.15)+.22*unit(x)+.47*unit(filt(sea,120,4000))+.24*noise(600,6700,power=-1)*(.6+.25*sine(.24))
        return (.63+.33*sine(.125))*noise(120,2800,power=-1.35)+.22*noise(1250,7100)*(.55+.45*sine(.125,.42,.21))+.32*sea
    if i==2:return field(6,.55,65,8700)
    if i==4:return noise(60,8400,power=-.8)*.69+noise(52,220,width=.3)*.64+noise(800,6000)*swell(2)*.23
    if i==5:
        for a in r.uniform(0,D,38):
            p=r.uniform(-1,1)
            hit(x,a,.18,r.uniform(380,870),1360,vol=.48,attack=.003,pan=p)
            hit(x,a,.07,820,6880,'burst',.2,.004,p)
            hit(x,a+.048,.3,680,890,vol=.09,pan=-p)
        return x+.024*noise(100,2400,power=-1.3)
    if i==6:return noise(36,326,width=.63,power=-1.6)*(.55+.74*swell())+.22*noise(320,640)*swell(1.4)+.24*field(2,7,50,240)
    if i==7:
        for a in r.uniform(0,D,44):
            for j in range(r.integers(2,11)):
                f=r.uniform(225,1020)
                hit(x,a+j*.048,.066,f,1.85*f,vol=r.uniform(.05,.49),attack=.003,pan=r.uniform(-1,1))
        return x+.04*noise(65,2000,power=-1)
    if i==8:
        for a,f in ((.7,217),(11.3,126),(20,160)):
            hit(x,a,8.8,f,f*.48,vol=1,attack=2.8,mod=.21,pan=.37)
            hit(x,a+.3,8,f*2,f*.98,vol=.27,attack=2.5,pan=-.54)
            hit(x,a+.68,8,f,f*.48,vol=.28,attack=3.2,pan=-.45)
        return x+.064*noise(40,380,power=-1)
    if i==9:return field(5,.35,70,8400)
    if i==10:
        droplets(x,130,2350,1)
        return .44*unit(x)+field(0,4,440,8900)+.4*noise(280,7600,power=-.75)
    if i==11:return noise(95,9000,power=-.8)+.82*field(5,2,180,7300)+.46*field(0,42,160,8300)
    if i==12:
        droplets(x,190,430,2)
        return .74*unit(x)+field(5,3,150,3600)*.74+.48*noise(160,3400,power=-.5)
    if i==13:return .83*roll()+field(1,2,38,420)*.06+.084*noise(65,400,power=-2)
    if i==14:return .7*roll()+.28*field(5,.8,180,3000)+.19*noise(46,1200,power=-1.4)
    if i==15:return noise(110,2200,power=-1.66)*(.48+.54*swell(3))+.28*noise(650,8200,power=-.8)*(.32+swell(1.8))
    if i==16:return (.35+swell(2.3))*(noise(67,770,power=-1.56)+.36*noise(420,890,power=-.7))+.17*noise(480,3900)*swell(1.1)
    if i==17:return noise(50,5400,power=-1.4)*(.56+.48*sine(.125,1.4,.053))+.28*noise(1050,8300,power=-1)*swell(1.2)
    if i==18:return field(7,.25,100,8500)+.17*noise(140,4200,power=-1)
    if i==19:
        for a in r.uniform(.1,D,45):
            f=r.uniform(505,982);p=r.uniform(-1,1)
            for j in range(2):
                hit(x,a+j*.114,.16,f,f*1.23,vol=.54/(1+j),attack=.031,pan=p,mod=1.4)
        return x+.044*noise(180,6300,power=-1.1)
    if i==20:
        for a in [.9,16.7]:
            for l,f,d in [(0,442,.82),(.96,476,.29),(1.36,434,1.76)]:
                hit(x,a+l,d,f,f*.888,vol=.66,attack=d*.19,pan=-.42,mod=.095)
                hit(x,a+l+.11,d*1.43,f,f*.888,vol=.17,attack=d*.28,pan=.75)
        return x+.057*noise(150,5400,power=-1.25)
    if i==21:
        for a in r.uniform(.1,D,15):
            p=r.uniform(-1,1);f=r.uniform(1570,3000)
            for j in range(r.integers(2,6)):
                hit(x,a+j*.152,.149,f*r.uniform(.8,1.13),f*r.uniform(.86,1.4),vol=r.uniform(.17,.45),attack=.03,pan=p,mod=6)
        return x+.064*noise(190,5560,power=-1.3)
    if i==22:return noise(800,6900,power=-.5)*.43+unit(filt(noise(),4160,4640,7))*(.53+.29*sine(53,12,.8))*swell(2)
    if i==23:
        for at in r.uniform(0,D,30):
            f=r.uniform(1400,2900)
            hit(x,at,1.26,f,f*.91,vol=.18,attack=.15,pan=r.uniform(-1,1),mod=.28)
        return .043*noise(430,6700,power=-1.5)+x
    if i==24:
        droplets(x,55,2440,1)
        return (.61*unit(x)+noise(800,7700,power=-.6))*(.19+1.1*swell(.44))+.7*noise(220,1900,power=-1)*swell(2)
    if i==25:return noise(100,2600,power=-1.44)*(.54+swell(2))+.39*sine(382,94,.19)*swell(3)+.21*noise(385,535)*swell(1)
    if i==26:return field(7,1,80,4600)*.57+field(6,3,120,1200)*.44+noise(85,950)*swell(3)*.4
    if i==27:
        droplets(x,7,1290,1)
        return .88*field(4,.32,55,9000)+.19*unit(x)+.31*noise(52,360,power=-1.5)
    if i==28:
        droplets(x,13,1220,1)
        return .18*unit(x)+.7*field(4,4,140,5300)+.62*noise(70,1200,power=-1.26)
    if i==29:return noise(68,1790,power=-1.32)*.66+.25*hum(60,.78)+.17*noise(630,6500,power=-1)
    if i==30:return (noise(90,540,power=-1.42)+.45*noise(390,3200,power=-1))*(.7+.065*sine(3.56))+.13*hum(85)
    if i==31:return noise(60,4400,power=-1.63)+.39*noise(320,1320)+.12*hum(120,1,.13)
    if i==32:
        for j in range(int(D)):
            hit(x,j+.2,.058,1230+j%2*620,3510,'burst',.36,.001)
            hit(x,j+.218,.044,1120,1790,'burst',.18,.001)
        return x+noise(95,1850,power=-1.65)*.016
    if i==33:
        for a in [2,8.5,16.2]:
            for j in range(12):
                hit(x,a+j**1.35*.032,.14,128,389,'burst',vol=.42,attack=.003,pan=.55-j/11)
                hit(x,a+j**1.35*.032,.16,138+j*5,163+j*5,vol=.14,attack=.035,pan=-.58)
        return x+.064*noise(66,560,power=-1.65)
    if i==34:
        droplets(x,140,390)
        return .3*unit(x)+noise(370,7100,power=-.95)*.62+noise(170,780)*.55
    if i==35:return noise(100,1900,power=-1.32)*.66+.45*hum(50,.8)+noise(60,350,power=-1)*swell(.85)
    if i==36:return noise(58,390,power=-1.1)*(.74+.13*sine(1.57))+.32*noise(280,2400,power=-1.1)+.27*hum(69,.8,.73)+.18*noise(49,140)*swell(.57)
    if i==37:
        for a in np.arange(0,D,.89):
            for offset,v in [(0,.85),(.139,.67),(.302,.22),(.425,.17)]:
                hit(x,a+offset,.216,83,614,'burst',v,.013,pan=.2)
                hit(x,a+offset+.01,.19,1102,2630,'burst',v*.12,.011,pan=-.41)
        return x+.21*noise(60,990,power=-1.42)
    if i==38:return .75*noise(79,1400,power=-1.5)+.33*noise(140,2330)*swell(1.5)+.17*hum(102,.81,2.1)+.13*noise(310,5900,power=-.83)
    if i==39:
        for a in [3.1,9.2,16.3,22]:
            z=t-a
            x+=noise(90,2350,power=-1.44)*np.exp(-.77*z*z)*np.sqrt(1+np.array([-1,1])*np.tanh(z*1.27)*.85)
        return x+.16*noise(78,880,power=-1.5)
    if i==40:return hum(78,1.4)*.5+hum(79,.9)*.17+noise(80,1740,power=-1.8)+.39*noise(390,5800,power=-.87)
    if i==41:return noise(48,196,power=-1.72)+noise(144,2000,power=-1.44)*(.41+.23*swell(2))+.3*hum(55,1.32,1.1)
    if i==42:return hum(43,.94,.8)+noise(47,460,power=-1)*.61+noise(49,220)*(.32+.16*sine(8.56))
    if i==43:return noise(68,610,power=-1.75)*(.5+.25*sine(.21))+.28*field(3,.5,65,740)+.24*hum(50,.62,2.6)
    if i==44:return noise(41,1160,power=-1.73)*.65+.29*hum(66,1.08,.47)+.27*hum(66.32,.88,.16)+.27*noise(260,4200,power=-1.4)
    if i in (45,46,47,49,50):return noise(35,9800,width=.85,power={45:0,46:-1,47:-2,49:1,50:2}[i])
    if i==48:return noise(270,810,power=-1)+.38*noise(66,2400,power=-1)
    if i==51:return noise(45,122,power=-1.6)+.21*noise(180,1090,power=-1)+.23*noise(5300,9110)
    if i==52:return noise(33,123,power=-1.5)*(.73+.34*swell(2))
    return noise(450,4700,power=-.79)*.76+.35*noise(74,3770,power=-1.26)
for i,s in enumerate(catalog["sounds"]):
    r=np.random.default_rng(i+1601)
    D={0:28,1:32,2:31,3:26,6:23,7:27,8:30,9:32,10:23,11:26,12:24,13:28,14:30,15:23,16:25,18:32,19:28,20:29,21:30,26:28,27:32,28:25,32:16,36:23,37:22.25,39:27,44:22}.get(i,round(r.uniform(12.5,19.4),2) if i<45 else round(r.uniform(9,14),2))
    N=int(D*F); t=np.arange(N)[:,None]/F
    y=filt(make(i),29,10600)
    # Overlap the beginning and end at equal power, keeping the wrap sample-contiguous.
    m=round(1.78*F) if i not in [32,37] else round(F*(1 if i==32 else .89))
    a=np.linspace(0,pi/2,m)[:,None]
    y[:m]=y[-m:]*np.cos(a)+y[:m]*np.sin(a)
    y=y[:-m]
    # Loudness balancing, leave room for transients and tame piercing high frequency beds.
    loud=filt(y,260,8700).std()/max(1e-8,y.std())
    target=.103/(.6+.7*loud)
    if i in [5,7,19,20,21,22,23,32,33,37,45,49,50]:target*=.62
    if i in [13,14,27,28]:target*=.85
    y=unit(y)*target
    y=.86*np.tanh(y/.86)
    assert np.isfinite(y).all()
    (y*32767).round().astype('<i2').tofile(base/'audio'/('%d.pcm'%i))
    print(i,s["name"],round(y.std(),3),round(abs(y).max(),2),flush=True)


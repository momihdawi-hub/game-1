"""Blender background particle advection and optical-depth rasterizer.
Run with blender -b -P source/effects.py -- 2. 0 and 1 isolate the two hero studies.
"""
import bpy,sys,math
from PIL import Image,ImageFilter
import numpy as np
revision=int(sys.argv[-1])
def effect(name):
    rng=np.random.default_rng(412)
    count=5600
    a,b,c,d=rng.random((4,count))
    side=np.where(d>.5,1,-1)
    x=np.zeros(count)
    y=x.copy()
    frames=[]
    sheet=Image.new('RGBA',(2048,2048))
    fires=name.startswith('flame')
    for i in range(64):
        bpy.context.scene.frame_set(i+1)
        t=i/63
        k=t*math.tau
        age=(a+t)%1
        opacity=1
        blur=2
        if fires or name=='smoke':
            scale={'flame-small':.54,'flame-tree':1.05}.get(name,.84)
            smoke=name=='smoke'
            height=age*(.48+.46*c)
            wind=np.sin(9*b+3*k-10*height)
            x=.5+(b-.5)*(.67-.43*age)+.1*age+.055*wind
            x+=.072*(d-.5)+.045*np.sin(18*age+k+12*d)
            if revision:x+=.034*np.sin(18*height+2*k+5*b)
            if revision>=2:x+=.020*np.sin(33*b+4*k+14*height)
            y=.92-height*scale
            opacity=(1-age)**1.5*(.95+.25*np.sin(b*24+k*3))
            if smoke:
                x=.41+.18*age+(b-.5)*(.22+.34*age)+.096*wind
                y=.88-.73*age+.065*(c-.5)
                opacity=np.sin(age*np.pi)**.75*(1.2-age)
                blur=8
        elif name=='drop':
            age=t*(.65+.35*c)
            x=.5+(b-.5)*(.14+.49*age)
            if revision:x+=.06*age*np.sin(46*b+age*5)
            if revision>=2:x+=.12*age**2*np.sin(77*d+4*b)
            y=.055+.76*age**1.45+.06*a
            if revision:y+=.084*t*np.sin(38*b+2*t)
            if revision>=2:
                trail=d<.26
                y[trail]*=.28+.72*a[trail]
                x[trail]=.5+(x[trail]-.5)*(.43+.57*a[trail])
                y+=t**1.25*(.065*np.sin(b*57+2*t)+.045*np.sin(29*a+11*b))
                x+=.023*np.sin(28*y+9*b)*t
                y+=.06*(.5-abs(b-.5))
            opacity=(1-.88*t)*min(1,t*16)
            blur=1.3+2*t**4
        elif name=='ember':
            x=.5+.7*(b-.5)+.067*np.sin(age*7+k)
            y=.96-age*.91
            opacity=np.sin(np.pi*age)*(d>.983)
            blur=.75
        elif name in ['mist','steam']:
            x=.5+(b-.5)*(.18+.61*t)+.044*np.sin(c*15+6*t)
            y=.79-t*(.16+.43*c)+.064*np.cos(15*b+k)+.09*a
            opacity=np.sin(np.pi*t)**1.4
            blur=7 if name=='steam' else 11
        else:
            flight=age if name=='spray' else t
            x=.5+side*(.05+flight*(.25+.14*b))+.034*np.sin(25*c+flight*6)
            y=.89-(2.45+.61*b)*flight*(1-flight)+(.31*c-.15)*flight
            opacity=np.sin(np.pi*flight)**.8
            blur=2.4
        def density(radius):
            grid=np.zeros((256,256),np.float32)
            np.add.at(grid,((y*255).astype(int).clip(0,255),(x*255).astype(int).clip(0,255)),opacity*95)
            return np.asarray(Image.fromarray(grid.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(radius)),float)
        mass=density(blur)
        fine=density(.65)
        u,v=np.meshgrid(np.linspace(0,1,256),np.linspace(0,1,256))
        fade=np.clip(np.minimum.reduce([u,v,1-u,1-v])*22,0,1)
        alpha=1-np.exp(-mass*.19)
        if fires:
            heat=np.clip(mass/41+.26*v,0,1)
            rgb=[255+u*0,43+205*heat,7+146*heat**3]
            alpha=np.clip((mass-.88)*.23,0,1)
        elif name=='smoke':
            rim=(1-u)**3
            rgb=[81-58*v+160*rim+84*v**9,63-47*v+95*rim+21*v**9,54-40*v+50*rim]
        elif name=='ember':
            rgb=[255+u*0,155+90*v,45+60*v]
        else:
            foam=np.exp(-mass/20)
            rgb=[153+100*foam+20*(1-u),203+49*foam,226+29*foam]
            if name in ['steam','mist']:rgb=[247-u*16,243-u*14,234-u*4]
            else:alpha=np.clip(alpha*(.59+.39*foam)+fine/520,0,1)
            if name=='drop':alpha*=1-.93*t**7
        frame=Image.fromarray(np.stack([*rgb,alpha*fade*255],axis=2).clip(0,255).astype('uint8'))
        sheet.paste(frame,(i%8*256,i//8*256))
        frames.append(frame.resize((124,124)))
    if name=='spray':sheet.putalpha(sheet.getchannel('A').point(lambda v:round(v/17)*17))
    sheet.save('fx/'+name+'.webp',quality=66,alpha_quality=50,method=4)
    frames[0].save('proof/'+name+'.webp',save_all=True,append_images=frames[2::2],duration=110,loop=0,quality=56)
    preview=Image.new('RGB',(496,124),'#304157')
    for j,idx in enumerate([8,27,44,57]):preview.paste(frames[idx],(124*j,0),frames[idx])
    preview.save('proof/'+name+'-study.jpg')
for name in (['flame','flame-small','flame-tree'] if revision==3 else ['flame','drop'] if revision<2 else ['flame','drop','smoke','flame-small','flame-tree','spray','splash','mist','steam','ember']):
    effect(name)

import os,sys
sys.path.insert(0,os.path.abspath('source'))
from studio import *
red,white,blue,dark,tan,glass,skin='b02e23','f4e6c8','276279','22343b','a57648','406373','bc7b55'
def boat(i):
    w,l,h=[(1.45,5,1.3),(2,6,1.5),(5.3,20,3.2)][i]
    for k,color in enumerate([red,blue,white]):
        v=[]
        for level in [k,k+1]:
            z=h*[0,.34,.83,1][level]
            radius=w*[.67,.88,.98,1][level]
            v.extend([(a*radius,y*l,z+max(0,y-.45)*h*.42) for a,y in [(-.8,-1),(.8,-1),(1,-.5),(.95,.48),(.63,.84),(0,1),(-.63,.84),(-.95,.48),(-1,-.5)]])
        mesh('chine',v,[tuple(range(8,-1,-1)),tuple(range(9,18))]+[(j,(j+1)%9,(j+1)%9+9,j+9) for j in range(9)],color)
    if i==0:
        rod((0,0,h),(0,0,13),.07,dark)
        for side in [-1,1]:
            v=[(0,.09*side,1.95),(.64,side*3.95,2.2),(0,.09*side,12 if side<0 else 10)]
            mesh('sail',v,[(0,1,2),(2,1,0)],white if side<0 else 'e19551')
        return 37,6
    for j in range(i):
        z=h+j*2.5
        box((0,0,z+1.22),(w*1.53,l*(1.26-j*.35),2.5),white,.12)
        box((0,0,z+2.56),(w*1.72,l*(1.28-j*.35),.2),blue)
        for s in [-1,1]:
            for k in range(-2,3):
                box((s*w*.77,k*l*.167,z+1.55),(.13,l*.126,.83),glass)
        box((0,l*(.63-j*.175),z+1.61),(w*1.29,.21,.83),glass)
    if i==1:
        rod((0,-3,h),(0,-4,7),.11,tan)
        rod((-2,-4,6),(2,-4,6),.09,tan)
        for j in range(7):rod((-1.4+j*.39,-4,6),(0,-5,1.6),.025,dark,4)
    else:
        for s in [-1,1]:
            rod((s*2,-4,8),(s*2,-5,12),1,red,12)
            rod((s*2,-5,12),(s*2,-5.2,12.75),1,dark,12)
    return l*2.2+9,3.6 if i==1 else 5.7
def truck():
    box((0,0,.79),(2.48,7.2,.62),dark)
    box((0,2.38,1.94),(2.52,2.3,2.28),red,.14)
    box((0,3.53,2.36),(2.19,.12,.89),glass)
    box((0,-1.17,1.94),(2.48,4.63,2.18),red,.12)
    box((0,2.6,3.16),(1.7,.45,.18),blue,.05)
    for s in [-1,1]:
        box((s*1.23,2.39,2.37),(.14,1.6,.83),glass)
        box((s*1.26,2.4,1.65),(.08,2.09,.21),white)
        box((s*.89,3.58,1.22),(.56,.1,.24),white)
        for y in [-2.45,-.18,2.41]:
            rod((s*.9,y,.53),(s*1.38,y,.53),.53,dark,12)
            rod((s*1.38,y,.53),(s*1.41,y,.53),.25,tan,10)
        for y in [-2.35,-.23]:
            box((s*1.25,y,2),(.07,1.8,1.43),'b2acab')
        rod((s*.43,-3.3,3.14),(s*.43,1,3.14),.06,dark,6)
    for j in range(9):rod((-.42,-3+j*.46,3.14),(.42,-3+j*.46,3.14),.044,white,5)
    return 12,1.6
def airfield(i):
    if i==4:
        box((0,0,4),(26,18,8),'a6a495',.24)
        for s in [-1,1]:
            box((s*6.5,0,9.35),(13.7,19,.36),blue).rotation_euler.y=s*.2
            box((s*5,9,3.6),(9.97,.18,7.2),dark)
            for j in range(7):box((s*13,-7+j*2.2,4),(.23,.32,8),white)
        mesh('end',[(-13,9,8),(0,9,10.7),(13,9,8)],[(0,1,2)],white)
        mesh('rear',[(-13,-9,8),(0,-9,10.7),(13,-9,8)],[(2,1,0)],white)
        return 41,5
    if i==5:
        rod((0,0,0),(0,0,13),2.9,white,8,2.4)
        for h,r,c in [(13,4,blue),(13.5,3.6,glass),(16,4,blue)]:
            rod((0,0,h),(0,0,h+(2.5 if h==13.5 else .5)),r,c,8)
        for j in range(8):rod((3.6*sin(j*pi/4),3.6*cos(j*pi/4),13),(3.6*sin(j*pi/4),3.6*cos(j*pi/4),16),.1,white,5)
        rod((0,0,16),(0,0,20),.08,dark)
        return 48,10
    rod((0,0,0),(0,0,6),.07,dark)
    sock=group('sock',(0,0,6))
    for j in range(5):
        attach(rod((j*.7,0,6-j*.12),((j+1)*.7,0,6-(j+1)*.12),.56-j*.075,red if j%2==0 else white,10,.485-j*.075),sock)
    return 17,3
def wildlife(i):
    if i==7:
        for s in [-1,1]:rod((s*.15,0,.08),(s*.1,0,.97),.1,blue)
        orb((0,0,1.12),(.27,.18,.4),red)
        orb((0,0,1.67),(.16,.16,.2),skin)
        orb((0,0,1.81),(.19,.2,.1),white)
        rod((-.23,0,1.37),(-.33,0,.89),.083,red)
        arm=group('wave',(.23,0,1.37))
        attach(rod((.23,0,1.37),(.48,0,1.91),.075,red),arm)
        attach(orb((.48,0,1.95),(.09,.07,.11),skin),arm)
        return 5.7,1
    if i==8:
        orb((0,0,.51),(.21,.46,.22),tan)
        orb((0,.41,.78),(.22,.22,.23),tan)
        orb((0,.58,.75),(.16,.18,.1),white)
        orb((0,.74,.79),(.06,.06,.055),dark,6)
        for s in [-1,1]:
            orb((s*.18,.39,.8),(.077,.14,.21),dark,8)
            for y in [-.3,.3]:rod((s*.15,y,0),(s*.15,y,.48),.06,tan)
        rod((0,-.37,.54),(0,-.69,.84),.058,tan)
        return 2.6,.51
    orb((0,0,.16),(.105,.32,.115),white)
    rod((0,.27,.18),(0,.46,.18),.055,'de922a',6,0)
    for s in [-1,1]:
        wing=group('wingL' if s<0 else 'wingR',(s*.065,0,.18))
        attach(mesh('feathers',[(s*.06,.12,.18),(s*.46,.08,.32),(s*.86,-.27,.18),(s*.41,-.12,.28),(s*.06,-.15,.18)],[(0,1,2,3,4),(4,3,2,1,0)],white),wing)
    return 2.2,.17
for i,name in enumerate(['sailboat','fishing-boat','ferry','firetruck','hangar','tower','windsock','person','dog','seagull']):
    reset()
    span,h=boat(i) if i<3 else truck() if i==3 else airfield(i) if i<7 else wildlife(i)
    consolidate()
    export('life/'+name)
    render(name,span,(0,0,h),samples=3)

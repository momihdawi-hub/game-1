import sys,os
sys.path.insert(0,os.path.abspath('source'))
from studio import *
W,T,H,D,L,C,P='f5cd72','286f69','7a4834','3e3430','536d36','b7492c','fff3d7'
def slab(p,d,index):
    ob=box(p,d,'ffffff')
    uv=ob.data.uv_layers.new()
    for face in ob.data.polygons:
        for j,coord in zip(face.loop_indices,[(0,0),(1,0),(1,1),(0,1)]):uv.data[j].uv=coord
    return atlas(ob,mat,index)
def roof(w,d,h):
    for sign in [-1,1]:
        tile=slab((0,sign*d/4,h+d*.08),(w+.52,d*.537+.38,.2),3)
        tile.rotation_euler.x=-sign*.31
    rod((-w/2-.22,0,h+d*.16),(w/2+.22,0,h+d*.16),.17,C)
    for sign in [-1,1]:
        x=sign*w/2
        mesh('gable',[(x,-d/2,h),(x,d/2,h),(x,0,h+d*.16)],[(0,1,2) if sign==1 else (2,1,0)],P)
def dwelling(i):
    w,d,h=[(8,6,6.5),(6,7,9),(10,6,4),(9,8,7),(7,6,6),(9,14,8)][i]
    slab((0,0,h/2),(w,d,h),2)
    slab((0,0,.33),(w+.12,d+.12,.66),0)
    if i!=3:roof(w,d,h)
    else:
        slab((0,0,h),(w+.35,d+.35,.3),0)
        rod((-2,0,h),(-2,0,h+2.1),1.21,T,12)
        rod((-2,0,h+2.1),(-2,0,h+2.26),1.26,D,12)
        rod((2,1,h),(2,1,h+1.5),.08,H)
        orb((2,1,h+1.5),(.89,.13,.81),P).rotation_euler.x=-.41
    for side in [-1,1]:
        y=side*(d/2+.04)
        for row in range([2,3,1,2,2,1][i]):
            for x in [-w*.31,0,w*.31]:
                if i==1 and x==0 and row>0:continue
                if x==0 and row==0:
                    slab((0,y,1.28),(1.46,.18,2.56),1)
                    continue
                z=1.95+row*2.85
                box((x,y,z),(1.12,.12,1.47),W)
                box((x,y+side*.08,z),(.065,.09,1.47),D)
                box((x,y,z-.78),(1.53,.39,.14),P)
                for sign in [-1,1]:
                    shutter=box((x+sign*.81,y+side*.12,z),(.48,.12,1.48),[T,'365576',L,T,'527563',T][i])
                    shutter.rotation_euler.z=side*sign*.27
    if i in [0,2]:
        for j in range(7):
            box(((j-3)*.55,d/2+.76,2.79),(.55,1.72,.13),C if j%2 else P).rotation_euler.x=-.22
    if i==1:
        for sign in [-1,1]:
            box((sign*3.08,0,3.44),(.24,7,6.88),P)
            for y in [-1.6,1.6]:
                box((sign*3.25,y,5),(.13,1.3,1.7),T)
    if i in [0,4]:
        for x in [-3,3]:rod((x,d/2,4),(x,d/2+1,4),.05,H,5)
        rod((-3,d/2+1,4),(3,d/2+1,4),.032,D,5)
        for j,c in enumerate([P,T,'d78168',P]):
            box((-2+j*1.34,d/2+1,3.58),(.98,.06,.86),c).rotation_euler.y=.08*(j-1)
    if i in [2,4]:
        slab((w*.56,-.5,1.5),(3,4,3),2)
        slab((w*.56,-.5,3.05),(3.4,4.4,.22),3)
        for x in ([-2] if i==4 else [-2,2]):
            rod((x,d/2+.61,0),(x,d/2+.61,.59),.24,C,7,.4)
            orb((x,d/2+.61,.73),(.42,.37,.32),L,6)
    if i==5:
        slab((3.2,4,5.5),(3,3,11),0)
        for x in [1.76,4.24]:
            for y in [2.76,5.24]:box((x,y,12.3),(.48,.48,2.6),P)
        rod((3,4,11.7),(3,4,13.23),.85,'b18044',12,.3)
        rod((3,4,13.5),(3,4,16.8),2.4,C,4,0).rotation_euler.z=pi/4
        box((3,4,17.26),(.14,.14,1.56),D)
        box((3,4,17.54),(.88,.14,.12),D)
    return (max(16,h*3.5,w*2.6),h*.52) if i<5 else (44,8)
for i,name in enumerate(['house-a','house-b','house-c','house-d','house-e','church','windmill','lighthouse','pier','wall']):
    reset()
    mat=texture('source/island.jpg')
    if i<6:span,mid=dwelling(i)
    elif i==6:
        atlas(rod((0,0,0),(0,0,9),3,'ffffff',18,2.3),mat,2)
        rod((0,0,9),(0,0,12),2.67,C,16,0)
        rod((0,2,8),(0,3.7,8),.32,H)
        for j in range(8):
            t=j*pi/4
            rod((0,3.5,8),(6*sin(t),3.5,8+6*cos(t)),.074,H,5)
            mesh('canvas',[(sin(t),3.5,8+cos(t)),(6*sin(t),3.5,8+6*cos(t)),(5.6*sin(t+.3),3.5,8+5.6*cos(t+.3))],[(0,1,2),(2,1,0)],P)
        span,mid=35,7
    elif i==7:
        for j in range(4):
            rod((0,0,4*j),(0,0,4*j+4),3-.3*j,P if j%2==0 else C,18,2.7-.3*j)
            box((0,2.88-.3*j,4*j+1.9),(.65,.22,1.5),W)
        rod((0,0,16),(0,0,16.4),2.5,D,16)
        rod((0,0,16.4),(0,0,18.7),1.5,W,12)
        for j in range(8):
            x,y=1.51*sin(j*pi/4),1.51*cos(j*pi/4)
            rod((x,y,16.4),(x,y,18.7),.08,D,6)
        rod((0,0,18.7),(0,0,20.5),1.98,C,16,0)
        span,mid=52,10
    elif i==8:
        for j in range(18):box((0,j-8.5,1.4),(4.1,.98,.24),H if j%3 else 'a07c55')
        for x in [-1.8,1.8]:
            for y in [-8,-3,3,8]:rod((x,y,0),(x,y,2.1),.2,D,8)
        for j in range(10):
            rod((-1+j*.15,4,1.53),(-1+j*.15,6,1.53),.025,T,4)
            rod((-1,4+.2*j,1.54),(.45,4+.2*j,1.54),.025,T,4)
        span,mid=32,1
    else:
        slab((0,0,1),(10,.6,2),0)
        slab((0,0,2.1),(10.2,.79,.2),3)
        span,mid=14,1
    consolidate()
    export('town/'+name)
    render(name,span,(0,0,mid),samples=3)

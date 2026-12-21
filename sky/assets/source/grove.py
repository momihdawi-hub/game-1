import os,sys
sys.path.insert(0,os.path.abspath('source'))
from studio import *
for idx,name in enumerate(['pine-a','pine-b','pine-c','olive','cypress','bush']):
    for state in range(3):
        reset()
        rng=random.Random(idx+9)
        mat=texture('source/grove.jpg')
        height=[12,15,9,5,13,1.8][idx]
        radius=[3.5,2.9,3.7,2.7,1.02,1.15][idx]
        bark=1 if state else 0
        def limb(start,end,r):
            atlas(rod(start,end,r,'ffffff',5,r*.32),mat,bark)
        limb((0,0,0),(.04,0,height*.87),min(.38,height*.04))
        for j in range(7):
            angle=j*2.4
            z=height*([.72,.54,.67,.46,.25,.29][idx]+j*[.025,.054,.029,.055,.1,.073][idx])
            spread=radius*(.6 if idx!=4 else .21)*(1-.6*(j/7)**2)
            pos=(cos(angle)*spread,sin(angle)*spread,z)
            limb((0,0,z*.67),pos,min(.145,height*.016))
            if state==2:
                rod(pos,(pos[0]*1.22,pos[1]*1.22,z+height*.08),min(.053,height*.012),'35251e',4,.008)
                rod((pos[0]*.78,pos[1]*.78,z*.927),(pos[0]*.87,pos[1]*.87,z*.957),min(.078,height*.012),'ed6227',4)
                continue
            if state==1 and j%3==0:continue
            size=radius*(.73 if idx==4 else .66)
            crown=orb(pos,(size,size*.95,height*(.18 if idx==4 else .142)),'ffffff',6)
            for v in crown.data.vertices:v.co*=rng.uniform(.81,1.21)
            atlas(crown,mat,0 if state and j%2 else 3 if idx in [3,5] else 2)
        consolidate()
        stem=name+['','-scorched','-burnt'][state]
        export('nature/'+stem)
        render(stem,max(height*2.45,radius*3.6),(0,0,height*.51),samples=2)

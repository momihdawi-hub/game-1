import os,sys
sys.path.insert(0,os.path.abspath('source'))
from studio import *
for i,name in enumerate(['rock-a','rock-b','rock-c','rock-d','cliff-a','cliff-b','seastack']):
    reset()
    rng=random.Random(91+i)
    mat=texture('source/stone.jpg')
    size=[2,3,4,2.7,15,20,11][i]
    height=[2,3,2,4,19,25,32][i]
    for j in range(3):
        scale=[[1,.64,.48],[.42,1,.4],[.8,.92,1],[.35,.65,1],[1,.99,.85],[.68,.92,1],[.23,1,.34]][i][j]
        ob=orb(((j-1)*size*.53,rng.uniform(-.25,.25)*size,height*scale*.43),(size*.67,size*.51,height*.53*scale),'ffffff',14)
        for v in ob.data.vertices:
            v.co.x*=rng.uniform(.76,1.19)
            v.co.y*=rng.uniform(.84,1.16)
            v.co.z=max(-.81,min(.87,v.co.z+rng.uniform(-.13,.13)))
        for f in ob.data.polygons:f.use_smooth=False
    consolidate()
    export('nature/'+name)
    render(name,max(height*2.7,size*3.8),(0,0,height*.38),samples=2)

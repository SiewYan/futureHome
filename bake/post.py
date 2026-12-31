import numpy as np, json, sys, pyoidn
from PIL import Image
STYLE=sys.argv[1] if len(sys.argv)>1 else 'nordic'; m=json.load(open('bake/meta.json')); S=m['size']; EMIN,EMAX=.004,5.0
raw=open('bake/scene.bin','rb'); hd=np.fromfile(raw,np.uint32,5); nv,nt,nc=int(hd[1]),int(hd[2]),int(hd[3]); raw.seek(20+nv*44+nt*20); CT=np.fromfile(raw,np.int32,nc*5).reshape(nc,5)
# every chart is cleaned on its own, padded with its own mirror image, so neighbours in the atlas never bleed into it
big=[c for c in CT if min(c[2],c[3])>=3]; big.sort(key=lambda c:-c[3]); PADW=10; X=Y=H=0; WID=4096; place=[]
for x,y,w,h,_ in big:
    if X+w+2*PADW>WID: X=0;Y+=H;H=0
    place.append((X+PADW,Y+PADW)); X+=w+2*PADW; H=max(H,h+2*PADW)
TALL=Y+H
def denoise(a):
    A=np.zeros((TALL,WID,3),np.float32)
    for (x,y,w,h,_),(px,py) in zip(big,place): A[py-PADW:py+h+PADW,px-PADW:px+w+PADW]=np.pad(a[y:y+h,x:x+w],((PADW,PADW),(PADW,PADW),(0,0)),'symmetric')
    B=np.array(pyoidn.denoise(np.ascontiguousarray(A),filter_type='RTLightmap')); r=a.copy()
    for (x,y,w,h,_),(px,py) in zip(big,place): r[y-1:y+h+1,x-1:x+w+1]=B[py-1:py+h+1,px-1:px+w+1]
    return r
mask=np.ones((S,S),bool)
for x,y,w,h,_ in CT: mask[max(0,y-1):y+h+1,max(0,x-1):x+w+1]=False
pos=np.fromfile('bake/pos.raw',np.float32).reshape(S,S,3)
rooms=json.load(open('bake/rooms.json')); meta=dict(m,log=[float(np.log2(EMAX/EMIN)),float(np.log2(EMIN))],rooms={})
for n in ['day','eve']:
    a=np.fromfile(f'bake/{n}.raw',np.float32)[:S*S*3].reshape(S,S,3)
    d=np.maximum(denoise(a),0); d[mask]=0
    t=np.log2(np.clip(d,EMIN,EMAX)/EMIN)/np.log2(EMAX/EMIN)
    im=np.clip(t*255+np.random.default_rng(1).random((S,S,1)),0,255).astype(np.uint8); im[mask]=im[~mask].mean(0) # flat gaps compress better
    Image.fromarray(im).save(f'walkthrough/light/{STYLE}-{n}.jpg',quality=97,subsampling=0,optimize=True)
    L=d@np.array([.25,.6,.15])
    for r in rooms:
        y=r['f']*3.3; x0,z0,x1,z1=r['r']; q=(pos[...,0]>x0+.02)&(pos[...,0]<x1-.02)&(pos[...,2]>z0+.02)&(pos[...,2]<z1-.02)&(pos[...,1]>y-.2)&(pos[...,1]<y+2)&~mask
        meta['rooms'].setdefault(r['id'],{})[n]=round(float(np.exp(np.log(L[q]+.01).mean())),4)
import os; meta['bytes']={n:os.path.getsize(f'walkthrough/light/{STYLE}-{n}.jpg') for n in ['day','eve']}; print(STYLE,meta['bytes']); json.dump(meta,open(f'walkthrough/light/{STYLE}.json','w'))

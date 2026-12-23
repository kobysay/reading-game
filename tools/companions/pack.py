"""pack.py framesdir outdir [name...] : each form's poses -> one sheet (4 across, 16 poses, then the blink patch) and a still"""
import sys,os,glob,numpy as np
from PIL import Image
from scipy import ndimage as nd
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); names=sys.argv[3:] or [n+str(f) for n in('robot','dino','cat','fairy') for f in range(1,6)]; tot=0
for n in names:
    P=[np.asarray(Image.open(f'{src}/{n}_{i:02d}.png').convert('RGBA')).astype(np.float32) for i in range(16)]; h,w=P[0].shape[:2]; b=f'{src}/{n}_blink.png'; blink=os.path.exists(b)
    if blink: P.append(np.asarray(Image.open(b).convert('RGBA')).astype(np.float32))
    y,x=np.mgrid[0:h,0:w]; SH=[(a[...,:3].max(-1)<14)&(a[...,3]<235) for a in P]; solid=[(a[...,3]>200)&~s for a,s in zip(P,SH)]
    s0=solid[0]; xs=np.where(s0.any(0))[0]; ys=np.where(s0.any(1))[0]; cx,cy=(xs[0]+xs[-1])/2,ys[-1]-.03*h
    r=np.hypot((x-cx)/(.47*w-abs(cx-w/2)),(y-cy)/np.where(y>cy,max(4,h-2-cy),.13*h)); fade=np.clip(1.25*(1-r),0,1)**.8
    for a,s in zip(P,SH): a[...,3]=np.where(s,a[...,3]*fade,a[...,3])
    if blink:
        z=lambda a:a[...,:3]*a[...,3:]/255
        d=np.abs(z(P[16])-z(P[0])).max(-1)>26; d=nd.binary_opening(d,iterations=1); L,k=nd.label(nd.binary_dilation(d,iterations=3)); sz=nd.sum(d,L,range(1,k+1)); keep=np.isin(L,[i+1 for i in range(k) if sz[i]>.12*max(sz)]); m=nd.gaussian_filter(nd.binary_dilation(nd.binary_fill_holes(keep),iterations=2).astype(np.float32),1.2)
        P[16]=P[16].copy(); P[16][...,3]*=m; bb=np.argwhere(m>.1); info=(bb.min(0).tolist(),bb.max(0).tolist())
    U=np.any(solid,0); ux=np.where(U.any(0))[0]; uy=np.where(U.any(1))[0]; edge=(ux[0],w-1-ux[-1],uy[0],h-1-uy[-1])
    I=[Image.fromarray(a.round().clip(0,255).astype('uint8')) for a in P]
    if n=='dino5':
        s=int(max(ux[-1]-ux[0],uy[-1]-uy[0])*1.04); c=(ux[0]+ux[-1])/2; x0=int(c-s/2); y1=min(h,uy[-1]+int(.03*h)); I=[i.crop((x0,y1-s,x0+s,y1)).resize((w,h),Image.LANCZOS) for i in I]
    S=Image.new('RGBA',(w*4,h*(5 if blink else 4)))
    for i,im in enumerate(I): S.paste(im,(w*(i%4),h*(i//4)))
    S.save(f'{out}/{n}.webp',quality=78,method=6,alpha_quality=85); I[0].save(f'{out}/{n}-still.webp',quality=82,method=6); k=os.path.getsize(f'{out}/{n}.webp')//1024; tot+=k; print(n,k,'KB edges l r t b',tuple(map(int,edge)),info if blink else '')
print('total KB',tot)

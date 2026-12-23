"""anim.py name form outdir size samples [n poses] : one idle motion as poses 0..n-1 (played there and back), plus 'blink'"""
import sys,importlib,kit; from kit import *
name,f,out,size,samp=sys.argv[1],int(sys.argv[2]),sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); NP=int(sys.argv[6]) if len(sys.argv)>6 else 16
only=[int(x) for x in sys.argv[7].split(',')] if len(sys.argv)>7 else None
reset(); mod=importlib.import_module(name); mod.make(f); bpy.context.view_layer.update()
sm=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
G=[]  # every piece: object, rest points in world space, anchor points (hair follows its root)
for o in bpy.context.scene.objects:
    M=np.array(o.matrix_world); d=o.data
    if o.type=='MESH': p=np.zeros(len(d.vertices)*3,np.float32); d.vertices.foreach_get('co',p)
    elif o.type=='CURVE': p=np.array([q.co[:3] for s in d.splines for q in s.points],np.float32).ravel()
    elif o.type=='CURVES': p=np.zeros(len(d.points)*3,np.float32); d.position_data.foreach_get('vector',p)
    else: continue
    p=p.reshape(-1,3)@M[:3,:3].T+M[:3,3]; a=p if o.type!='CURVES' else np.repeat(p[::5],5,0)
    G.append((o,np.linalg.inv(M),p,a,o.get('tag','')))
def rot(p,piv,ax,ang): # Rodrigues, one angle per point
    k=np.array(ax,float); k/=np.linalg.norm(k); q=p-np.array(piv,float); c,s=np.cos(ang)[:,None],np.sin(ang)[:,None]
    return np.array(piv,float)+q*c+np.cross(k,q)*s+k*(q@k)[:,None]*(1-c)
def along(P,a): # nearest point of a path: its 0..1 position and the distance to it
    P=catmull([tuple(x) for x in P],8); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; best=np.full(len(a),9.); T=np.zeros(len(a))
    for i in range(len(P)-1):
        ab=P[i+1]-P[i]; h=np.clip((a-P[i])@ab/(ab@ab+1e-9),0,1); d=np.linalg.norm(a-P[i]-h[:,None]*ab,axis=1); m=d<best; best[m]=d[m]; T[m]=((L[i]+h*(L[i+1]-L[i]))/L[-1])[m]
    return T,best
B=[] # bones: weight per piece, pivot, axis, angle(s)
FREE={'hair','staff','air','wand','cape','blink','cap','shutline'}
def path_bone(P,reach,piv,ax,fn,t0,t1,tags=(),skip=()):
    W=[]
    for o,_,p,a,t in G:
        if t in tags: W.append(np.ones(len(a))); continue
        if t in FREE or t[:4] in('wing','fore') or t in skip: W.append(None); continue
        T_,d=along(P,a); w=sm(t0,t1,T_)*(1-sm(reach*.75,reach*1.25,d)); W.append(w if w.max()>.01 else None)
    B.append((W,piv,ax,fn))
def tag_bone(tags,piv,ax,fn,wf=None): B.append(([ (np.ones(len(a)) if wf is None else wf(a)) if t in tags else None for _,_,_,a,t in G],piv,ax,fn))
R=math.radians; sw=lambda A,ph=0:(lambda s:R(A)*math.sin(math.pi*(s-.5)+ph)); flap=lambda A,c=0:(lambda s:R(c)+R(A)*math.cos(2*math.pi*s))
BR=None; sway=None; bob=0
if 'tail' in REG:
    tp=REG['tail']; big={'dino':{2:.17,3:.2,4:.25,5:.25},'cat':{1:.13,2:.13,3:.13,4:.14,5:.18}}[name][f]
    if (name,f)==('cat',1): path_bone(tp,.14,tp[1],(.2,.2,1),sw(9),.45,1.)
    elif name=='dino': path_bone(tp,big,tp[1],(0,0,1),lambda s:R(24)*s,.12,.95); path_bone(tp,big*.8,tp[3],(0,1,.2),lambda s:R(20)*s,.55,1.)
    else: path_bone(tp,big,tp[1],(0,1,.3),sw(9),.15,.9); path_bone(tp,big,tp[3],(0,1,0),sw(20,.6),.5,1.)
arms={s:REG['arm%d'%s] for s in(-1,1) if 'arm%d'%s in REG}
if name=='dino' and f>1:
    for s in arms:
        sh,el,ha=arms[s]; r={2:.12,3:.13,4:.15,5:.17}[f]; k=.0 if s<0 else 1.2
        path_bone((el,ha),r,el,(1,0,0),sw(17,k),0.0,.45); path_bone((sh,el,ha),r,sh,(1,0,.25*s),sw(9,k),.12,.6)
if name=='dino':
    if f==1:
        tag_bone(('cap',),(0,.42,.95),(1,0,0),lambda s:R(-9)*s)
        for s in(-1,1): tag_bone(('paw%d'%s,),(s*.30,-.30,.62),(1,0,0),sw(16,.8*s))
        BR=((0,-.1,.66),.30,.05,.80)
    else: BR={2:((0,-.08,.50),.36,.075,.72),3:((0,-.10,.82),.42,.07,1.12),4:((0,-.12,1.04),.52,.065,1.36),5:((0,-.12,1.06),.54,.06,1.38)}[f]
    if f==5:
        for s in(-1,1): tag_bone(('wing%d'%s,),REG['wing%d'%s],(0,.35,s*1.),flap(17,-3)); tag_bone(('wing%d'%s,),REG['wing%d'%s],(0,-s,0),flap(-9))
if name=='cat':
    if f==1: BR=((.22,0,.50),.42,.075,9)
    elif f<4:
        bz=REG['bz']; s=-1; P=[(s*.13,-.12,bz+.14),(s*.12,-.25,.26),(s*.12,-.33,.07)]
        path_bone(P,.13,P[1],(1,0,0),lambda q:R(-34)*q,.35,.85); path_bone(P,.13,P[0],(1,0,.0),lambda q:R(-24)*q,.12,.6); BR=((0,-.05,bz+.12),.34,.075,.70 if f==2 else .92)
    else:
        P=[(.36,0,1.22),(.62,-.08,1.12),(.68,-.26,1.40),(.69,-.32,1.53)]; path_bone(P[1:],.17,P[1],(0,1,.15),sw(17),.0,.5); path_bone(P,.17,P[0],(0,1,0),sw(5),.1,.45); BR=((0,-.02,1.12),.40,.07,1.36)
        tag_bone(('cape',),(0,.16,1.36),(1,0,0),lambda s:R(5)*math.sin(math.pi*(s-.5)),lambda a:sm(1.3,.3,a[:,2])); tag_bone(('cape',),(0,.2,1.36),(0,1,0),sw(4,.7),lambda a:sm(1.3,.3,a[:,2]))
if name=='fairy':
    if f==1: BR=((0,-.05,.98),.42,.035,9); sway=5
    else:
        for s in(-1,1):
            tag_bone(('wing%d'%s,),REG['wings'],(0,0,s),flap(20,4))
            if f>3 and s>0: continue
            sh,el,ha=arms[s]; tg=('wand',) if (f==3 and s>0) else (); r={2:.11,3:.085}.get(f,.085); e=Vector(ha)+(Vector(ha)-Vector(el))*.45
            path_bone((el,e),r,el,(0,1,.2),(lambda q:R(15*q-1)) if (f==3 and s>0) else sw({2:17,3:16}.get(f,19),0 if s>0 else .9),0,.4,tg); path_bone((sh,el,e),r,sh,(0,1,0),(lambda q:R(9*q)) if (f==3 and s>0) else sw({2:9,3:7}.get(f,5),0 if s>0 else .9),.12,.5,tg)
        BR={2:((0,-.02,.58),.26,.085,.78),3:((0,0,1.0),.20,.08,1.12),4:((0,0,1.27),.24,.08,1.42),5:((0,0,1.27),.24,.08,1.42)}[f]
        if f==5: tag_bone(('cape',),(0,.2,1.4),(1,0,0),sw(4),lambda a:sm(1.35,.3,a[:,2]))
if name=='robot':
    if f==1:
        bob=.05
        for s in(-1,1): tag_bone(('ear%d'%s,),(s*.52,0,.78),(1,0,0),sw(28)); tag_bone(('ear%d'%s,),(s*.52,0,.78),(0,-s,0),flap(10))
    else:
        for s in(-1,1):
            sh,el,ha=arms[s]; k=0 if s<0 else 1.3; a,b,c={2:(17,0,0),3:(8,17,0),4:(5,11,0),5:(5,11,0)}[f]
            if b: tag_bone(('fore%d'%s,),el,(1,0,0),sw(b,k))
            tag_bone(('arm%d'%s,'fore%d'%s),sh,(1,.25*s,0),sw(a,k))
            if f==5: tag_bone(('wing%d'%s,),(s*.30,.30,1.6),(0,-s,0),flap(9)); tag_bone(('wing%d'%s,),(s*.30,.30,1.6),(0,0,s),flap(12))
        BR={2:((0,0,.55),.32,.05,.74),3:((0,0,1.0),.36,.05,1.2),4:((0,-.05,1.45),.44,.045,1.72),5:((0,-.05,1.45),.44,.045,1.72)}[f]
def pose(s,shut=False):
    for gi,(o,Mi,p,a,t) in enumerate(G):
        q=p.copy()
        if BR and t!='air' and t!='staff': # the chest fills: wider, forward and a little up; the head stays still
            C,r,A,top=BR; d=a-np.array(C); g=np.exp(-(d*d).sum(1)/r**2)*sm(top+.06,top-.12,a[:,2])*(s-.0); q+=g[:,None]*np.c_[d[:,0]*A*2.6,d[:,1]*A*2.2-A*.35,np.full(len(a),A*.28)]
        for W,pv,ax,fn in B:
            if W[gi] is not None: q=rot(q,pv,ax,W[gi]*fn(s))
        if sway: q=rot(q,(0,0,0),(0,1,0),R(sway)*math.sin(math.pi*(s-.5))*sm(0,1.1,a[:,2])) if t!='air' else q
        if bob and o.name!='floor': k=1 if a[:,2].mean()>.2 else .25; q[:,2]+=bob*(s-.2)*k
        if t=='shutline' and not shut: q[:,2]-=90
        if shut and t=='blink': c=q.mean(0); q[:,2]=c[2]+(q[:,2]-c[2])*.12
        q=(q@Mi[:3,:3].T+Mi[:3,3]).astype(np.float32); d=o.data
        if o.type=='MESH': d.vertices.foreach_set('co',q.ravel()); d.update()
        elif o.type=='CURVE':
            i=0
            for sp in d.splines:
                n=len(sp.points); z=np.c_[q[i:i+n],np.ones(n)].astype(np.float32); sp.points.foreach_set('co',z.ravel()); i+=n
            d.update_tag()
        else: d.position_data.foreach_set('vector',q.ravel()); d.update_tag()
    if shut:
        for o,v in LIDS: o.data.vertices.foreach_set('co',v.astype(np.float32).ravel()); o.data.update()
yaw={'robot':[26]*5,'dino':[34]*5,'cat':[16,20,20,18,16],'fairy':[8,16,16,14,12]}[name][f-1]
span,cz={'robot':[(2.5,1.08)]*3+[(2.75,1.2),(2.95,1.28)],'dino':[(2.5,1.08)]*4+[(3.2,1.36)],'cat':[(2.5,1.08)]*3+[(2.75,1.2)]*2,'fairy':[(2.5,1.08)]*3+[(2.75,1.22),(2.95,1.3)]}[name][f-1]
P=[('%02d'%i,lambda i=i:pose(i/(NP-1))) for i in (only or range(NP))]
if (name,f) not in(('robot',1),('robot',4),('robot',5),('cat',1),('fairy',1)) and not (only and len(only)<2): P.append(('blink',lambda:pose(0,True)))
import os; os.makedirs(out,exist_ok=True); render(f'{out}/{name}{f}_',yaw=yaw,span=span,cz=cz,size=size,samples=samp,poses=P)

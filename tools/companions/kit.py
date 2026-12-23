import bpy, numpy as np, math, sys, time
from mathutils import Matrix, Vector, Euler, noise
from skimage import measure
V=lambda *a: np.array(a,np.float32)
def hexc(h):
    if not isinstance(h,str): return tuple(h)[:3]
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def T(loc=(0,0,0),rot=(0,0,0),s=1.):
    return Matrix.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@Matrix.Scale(s,4)
I4=Matrix.Identity(4)
def catmull(P,n=8):
    P=np.array(P,float)
    if len(P)<3: 
        t=np.linspace(0,1,n+1)[:,None]; return P[0]*(1-t)+P[-1]*t
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=Q[i-1:i+3]
            o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(P[-1]); return np.array(o)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
TAG=['']; REG={}; LIDS=[]
def tag(t=''): TAG[0]=t
def link(o): o['tag']=TAG[0]; bpy.context.scene.collection.objects.link(o); return o
_m={}
def mat(name,color=None,rough=.45,metal=0,sss=0,coat=0,emit=0,vcol=False,bump=None,trans=0,sheen=0,alpha=1,film=0,emitcol=None):
    """bump: (kind, scale, strength) kind in scales|noise|hammer|wood|fabric"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links; b=N['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    b.inputs['Transmission Weight'].default_value=trans; b.inputs['Alpha'].default_value=alpha
    b.inputs['Sheen Weight'].default_value=sheen
    if film: b.inputs['Thin Film Thickness'].default_value=film
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.4,.25); b.inputs['Subsurface Scale'].default_value=.06
    if vcol:
        a=N.new('ShaderNodeAttribute'); a.attribute_name='Col'
        L.new(a.outputs['Color'],b.inputs['Base Color']); L.new(a.outputs['Color'],b.inputs['Emission Color'])
        mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=max(emit,.0001); L.new(a.outputs['Alpha'],mu.inputs[0]); L.new(mu.outputs[0],b.inputs['Emission Strength'])
    else:
        c=hexc(color); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Emission Color'].default_value=(*hexc(emitcol or color),1); b.inputs['Emission Strength'].default_value=emit
    if bump:
        k,sc,st=bump; tc=N.new('ShaderNodeTexCoord'); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=.02
        if k=='scales':
            t=N.new('ShaderNodeTexVoronoi'); t.feature='DISTANCE_TO_EDGE'; t.inputs['Scale'].default_value=sc; out=t.outputs[0]
            r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[1].position=.13; r.color_ramp.interpolation='EASE'; L.new(out,r.inputs[0]); out=r.outputs[0]
            if vcol:
                mx=N.new('ShaderNodeVectorMath'); mx.operation='SCALE'; mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=1-st*1.1; L.new(out,mr.inputs[0]); L.new(a.outputs['Color'],mx.inputs[0]); L.new(mr.outputs[0],mx.inputs['Scale']); L.new(mx.outputs[0],b.inputs['Base Color'])
        elif k=='fabric':
            t=N.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value=sc; out=t.outputs[1]
        else:
            t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; t.inputs['Detail'].default_value=5; out=t.outputs[0]
        rs=N.new('ShaderNodeAttribute'); rs.attribute_name='rest'; L.new(rs.outputs['Vector'] if vcol else tc.outputs['Object'],t.inputs['Vector']); L.new(out,bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    m['x']=1; return m
def mesh(name,v,f,m,smooth=True,col=None,M=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,x)) for x in v] if len(v)<5000 else np.asarray(v).tolist(),[],[tuple(map(int,x)) for x in f] if len(f)<5000 else np.asarray(f).tolist())
    if smooth: me.shade_smooth()
    if col is not None:
        a=me.attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.asarray(col,np.float32).ravel())
    if col is not None: a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.asarray(v,np.float32).ravel())
    if m: me.materials.append(m)
    o=link(bpy.data.objects.new(name,me))
    if M is not None: o.matrix_world=M
    return o
# ---------- clay: smooth SDF sculpting with painted colours
class Clay:
    def __init__(s,M=I4,k=.08): s.p=[]; s.M=M; s.k=k
    def at(s,M): c=Clay(s.M@M,s.k); c.p=s.p; return c
    def _k(s,k): return (s.k if k is None else k)*s.M.to_scale()[0]
    def ell(s,c,r,col=None,rot=(0,0,0),k=None,op='add',soft=.02,e=0):
        r=(r,)*3 if np.isscalar(r) else r
        X=s.M@Matrix.Translation(c)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(); sc=s.M.to_scale()[0]
        s.p.append(dict(t='e',c=np.array(X.translation),R=np.array(X.to_3x3())/sc,r=np.array(r,float)*sc,col=col and hexc(col),k=s._k(k),op=op,soft=soft*sc,e=e)); return s
    def tube(s,P,r,col=None,k=None,op='add',n=6,soft=.02,e=0,flat=None):
        P=catmull(P,n); rr=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(r)),r) if not np.isscalar(r) else np.full(len(P),r)
        sc=s.M.to_scale()[0]; P=np.array([s.M@Vector(p) for p in P])
        s.p.append(dict(t='t',P=P,rr=rr*sc,col=col and hexc(col),k=s._k(k),op=op,soft=soft*sc,e=e)); return s
    def paint(s,c,r,col,rot=(0,0,0),soft=.03,e=0): return s.ell(c,r,col,rot,op='paint',soft=soft,e=e)
    def line(s,P,r,col,soft=.012,e=0,n=6,proj=None,lim=None):
        """proj 'x'/'y': stroke projected along that local axis; lim (sign,value): only where sign*axis>value"""
        s.tube(P,r,col,op='paint',soft=soft,e=e,n=n)
        if proj:
            p=s.p[-1]; p['M']=np.array(s.M.inverted(),np.float32); p['ax']='xyz'.index(proj); p['lim']=lim; q=catmull(P,n).astype(np.float32); q[:,p['ax']]=0; p['P']=q; p['rr']=p['rr']/s.M.to_scale()[0]; p['sc']=s.M.to_scale()[0]
        return s
    def dig(s,c,r,col=None,rot=(0,0,0),k=None): return s.ell(c,r,col,rot,k=k,op='sub')
    def groove(s,P,r,col=None,k=.02,n=6): return s.tube(P,r,col,k=k,op='sub',n=n)
    @staticmethod
    def bb(p):
        if p['t']=='e': e=np.sqrt(((p['R']*p['r'])**2).sum(1)); return p['c']-e,p['c']+e
        m=p['rr'][:,None]; return (p['P']-m).min(0),(p['P']+m).max(0)
    @staticmethod
    def dist(p,X):
        if p['t']=='e':
            q=(X-p['c'].astype(np.float32))@p['R'].astype(np.float32); r=p['r'].astype(np.float32)
            k0=np.sqrt(((q/r)**2).sum(-1)); k1=np.sqrt(((q/(r*r))**2).sum(-1))
            return np.where(k0<.05,-r.min(),k0*(k0-1)/np.maximum(k1,1e-6))
        d=None; P=p['P'].astype(np.float32); R=p['rr']
        if 'M' in p:
            X=X@p['M'][:3,:3].T+p['M'][:3,3]; av=X[:,p['ax']].copy(); X[:,p['ax']]=0; q=dict(p); q.pop('M'); d=Clay.dist(q,X)*p['sc']
            if p['lim']: d=np.where(p['lim'][0]*av>p['lim'][1],d,9.)
            return d
        for i in range(len(P)-1):
            a,b=P[i],P[i+1]; ab=b-a; L=float(ab@ab)
            pa=X-a; h=np.clip((pa@ab)/max(L,1e-9),0,1); q=pa-h[...,None]*ab
            x=np.sqrt((q*q).sum(-1))-(R[i]+(R[i+1]-R[i])*h)
            d=x if d is None else np.minimum(d,x)
        return d
    def build(s,m,res=.016,name='clay',smooth=2):
        A=[s.bb(p) for p in s.p if p['op']=='add']; lo=np.min([a for a,_ in A],0)-.06; hi=np.max([b for _,b in A],0)+.06
        n=np.ceil((hi-lo)/res).astype(int)+1; D=np.full(n,.2,np.float32)
        ax=[(lo[i]+res*np.arange(n[i])).astype(np.float32) for i in range(3)]
        for p in s.p:
            if p['op']=='paint': continue
            a,b=s.bb(p); mg=p['k']+4*res; i0=np.clip(np.floor((a-mg-lo)/res).astype(int),0,n); i1=np.clip(np.ceil((b+mg-lo)/res).astype(int)+1,0,n)
            if (i1<=i0).any(): continue
            sl=tuple(slice(x,y) for x,y in zip(i0,i1)); X=np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)],indexing='ij'),-1)
            d2=s.dist(p,X); d=D[sl]; k=max(p['k'],1e-4)
            if p['op']=='add': h=np.maximum(k-np.abs(d-d2),0)/k; D[sl]=np.minimum(d,d2)-h*h*k*.25
            else: d2=-d2; h=np.maximum(k-np.abs(d-d2),0)/k; D[sl]=np.maximum(d,d2)+h*h*k*.25
        v,f,nn,_=measure.marching_cubes(D,0,spacing=(res,)*3); v=(v+lo).astype(np.float32); f=f[:,::-1]
        col=np.ones((len(v),4),np.float32); col[:,3]=0; D0=np.full(len(v),9.,np.float32)
        for p in s.p:
            d2=s.dist(p,v)
            if p['op']=='add':
                k=max(p['k']*.6,.006); h=np.clip(.5+.5*(D0-d2)/k,0,1); D0=np.minimum(D0,d2)
            elif p['op']=='sub': h=np.clip(.5-.5*(d2-.012)/.012,0,1)
            else: h=np.clip(.5-.5*d2/p['soft'],0,1)
            if p['col'] is not None:
                h=(h*h*(3-2*h))[:,None]; col=col*(1-h)+np.array([*p['col'],p['e']],np.float32)*h
        o=mesh(name,v,f,m,True,col)
        if smooth: md=o.modifiers.new('s','SMOOTH'); md.iterations=smooth; md.factor=.5
        o['n']=len(v); s.v,s.f,s.col=v,f,col; return o
# ---------- eyes
def frame(d,up=(0,0,1)):
    z=Vector(d).normalized(); x=Vector(up).cross(z).normalized(); y=z.cross(x); return Matrix((x,y,z)).transposed().to_4x4()
def eye(M,c,r,look=(0,-1,0),iris='#35c04f',iris2=None,lid=None,top=.35,bot=-.8,tilt=0,ir=.68,pup=.36,slit=1,closed=False,lidmat=None,hl=1,white='#ffffff',lash=None):
    """top: how open above (1=fully), bot lower lid (-1=fully open)"""
    n,mm=120,80; th=np.linspace(0,np.pi,mm); ph=np.linspace(0,2*np.pi,n,endpoint=False)
    v=np.array([[math.sin(t)*math.cos(p),math.sin(t)*math.sin(p),math.cos(t)] for t in th for p in ph])
    f=[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(mm-1) for j in range(n)]
    a=np.arccos(np.clip(v[:,2],-1,1)); x,y=v[:,0],v[:,1]
    st=lambda e0,e1,t: (lambda q:q*q*(3-2*q))(np.clip((t-e0)/(e1-e0),0,1))[:,None]
    c1,c2=np.array(hexc(iris)),np.array(hexc(iris2 or iris)); 
    if not iris2: c2=np.clip(c1*2.2+.12,0,1)
    base=np.tile(np.array(hexc(white)),(len(v),1))
    g=st(ir*.75,-ir*.75,y) ; ic=c1*(1-g)+c2*g
    ang=np.arctan2(y,x); ic=ic*(1+.22*np.sin(ang*17)*np.sin(ang*7+1))[:,None]
    ic=ic*(1-.75*st(ir*.8,ir*.97,a)); w=st(ir,ir+.05,a); base=ic*(1-w)+base*w
    ap=np.sqrt((x/slit)**2+y**2); w=st(pup,pup+.05,ap); base=np.array(hexc('#0b0716'))*(1-w)+base*w
    al=np.zeros(len(v))
    if hl:
        for hx,hy,hr in ((-.27*ir/.68,.3*ir/.68,.17*ir/.68),(.24*ir/.68,-.28*ir/.68,.075*ir/.68)):
            w=st(hr,hr+.035,np.hypot(x-hx,y-hy))*1.; w=np.where((v[:,2]>0)[:,None],w,1); base=base*w+(1-w); al=np.maximum(al,1-w[:,0])
    X=M@Matrix.Translation(c)@frame(look)@Matrix.Rotation(math.radians(tilt),4,'Z')
    o=mesh('eye',v*r,f,mat('eye',vcol=True,rough=.12,coat=1,emit=.75),True,np.c_[base,al],X)
    if lid:
        lm=lidmat or mat('lid'+str(lid),lid,.5,sss=.1)
        R=r*1.09; n2,m2=64,24
        def cap(e0,e1,shut,up=True): # elevation angles around x axis: from e0 to e1, spanning the ball side to side
            vs=[];fs=[]
            for i in range(m2+1):
                e=e0+(e1-e0)*i/m2
                for j in range(n2+1):
                    t=math.pi*j/n2; vs.append((R*math.cos(t),R*math.sin(t)*math.sin(e),R*math.sin(t)*math.cos(e)))
            for i in range(m2):
                for j in range(n2): q=i*(n2+1)+j; fs.append((q,q+1,q+n2+2,q+n2+1))
            rw=np.repeat(np.arange(m2+1),n2+1)/m2; q=(shut-e0)*(1-rw) if up else (shut-e1)*rw; w=np.array(vs); cs,sn=np.cos(q),np.sin(q)
            o=mesh('lid',vs,fs,lm,True,None,X); LIDS.append((o,np.c_[w[:,0],w[:,1]*cs+w[:,2]*sn,w[:,2]*cs-w[:,1]*sn])); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=r*.13; md.offset=0
            b=o.modifiers.new('b','BEVEL'); b.width=r*.05; b.segments=3; b.limit_method='ANGLE'
        et=-.25 if closed else top*math.pi/2; cap(et,2.3,-.5)
        if bot>-1: cap(-2.3,-.3 if closed else bot*math.pi/2,-.56,False)
        old=TAG[0]; tag('shutline'); e=-.52; tube([(R*1.055*math.cos(t),R*1.055*math.sin(t)*math.sin(e),R*1.055*math.sin(t)*math.cos(e)) for t in np.linspace(.35,math.pi-.35,14)],[r*.02,r*.055,r*.06,r*.055,r*.02],mat('shutline','#3a1c22',.5),M=X,n=2); tag(old)
        if lash:
            e=et; 
            for j in lash:
                t=math.pi*(j); p=Vector((math.cos(t)*R*1.03,math.sin(t)*math.sin(e)*R*1.03,math.sin(t)*math.cos(e)*R*1.03)); s=math.copysign(1,math.cos(t))
                tube([p,p+Vector((s*r*.12,r*.1,r*.1)),p+Vector((s*r*.32,r*.3,r*.1))],[r*.07,r*.05,r*.008],mat('lash','#2a1230',.5),M=X)
    return o
# ---------- hard surface and helpers
def bevel(o,w,seg=4,ang=35):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(ang); b.harden_normals=False
    n=o.modifiers.new('w','WEIGHTED_NORMAL'); n.keep_sharp=False; return o
def box(M,c,s,m,b=.02,rot=(0,0,0),taper=(1,1),shear=0,seg=4):
    v=[];
    for z in(-1,1):
        t=taper if z>0 else (1,1)
        for x,y in((-1,-1),(1,-1),(1,1),(-1,1)): v.append((x*s[0]/2*t[0],y*s[1]/2*t[1]+(shear if z>0 else 0),z*s[2]/2))
    f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return bevel(mesh('box',v,f,m,True,None,M@T(c,rot)),b,seg)
def plate(M,pts,th,m,b=.012,c=(0,0,0),rot=(0,0,0),seg=3,dome=0):
    """pts: outline in x,z ; thickness along y"""
    a=sum(pts[i][0]*pts[(i+1)%len(pts)][1]-pts[(i+1)%len(pts)][0]*pts[i][1] for i in range(len(pts)))
    if a<0: pts=pts[::-1]
    n=len(pts); v=[(x,-th/2,z) for x,z in pts]+[(x,th/2,z) for x,z in pts]
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    return bevel(mesh('plate',v,f,m,True,None,M@T(c,rot)),b,seg)
def lathe(M,prof,m,n=64,wave=None,c=(0,0,0),rot=(0,0,0),solid=0,col=None):
    """prof [(r,z)], wave(theta,t)->radius multiplier"""
    v=[];k=len(prof)
    for i,(r,z) in enumerate(prof):
        for j in range(n):
            a=2*math.pi*j/n; w=wave(a,i/(k-1)) if wave else (1,0); w=w if isinstance(w,tuple) else (w,0); v.append((r*w[0]*math.cos(a),r*w[0]*math.sin(a),z+w[1]))
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]
    cc=None
    if col: cc=np.array([[*col(2*math.pi*j/n,i/(k-1)),0] for i in range(k) for j in range(n)])
    o=mesh('lathe',v,f,m,True,cc,M@T(c,rot))
    if solid: md=o.modifiers.new('t','SOLIDIFY'); md.thickness=solid
    return o
def cyl(M,a,b,r,m,r2=None,bv=.012,n=48,seg=3):
    a,b=Vector(a),Vector(b); L=(b-a).length; r2=r if r2 is None else r2
    v=[(rr*math.cos(2*math.pi*j/n),rr*math.sin(2*math.pi*j/n),z) for rr,z in((r,0),(r2,L)) for j in range(n)]
    f=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]
    up=(0,0,1) if abs((b-a).normalized().z)<.95 else (0,1,0)
    return bevel(mesh('cyl',v,f,m,True,None,M@Matrix.Translation(a)@frame(b-a,up)),bv,seg)
def ball(M,c,r,m,rot=(0,0,0),n=64):
    r=(r,)*3 if np.isscalar(r) else r
    v=[(math.sin(math.pi*i/n*1.)*math.cos(2*math.pi*j/n),math.sin(math.pi*i/n)*math.sin(2*math.pi*j/n),math.cos(math.pi*i/n)) for i in range(n+1) for j in range(n)]
    f=[(i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(n) for j in range(n)]
    return mesh('ball',v,f,m,True,None,M@T(c,rot)@Matrix.Diagonal((*r,1)))
def torus(M,c,R,r,m,rot=(0,0,0),n=72,k=20,arc=1,sy=1):
    e=n if arc==1 else n+1
    v=[((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a)*sy,r*math.sin(b)) for i in range(e) for a in [2*math.pi*arc*i/n] for j in range(k) for b in [2*math.pi*j/k]]
    f=[(i*k+j,((i+1)%e)*k+j,((i+1)%e)*k+(j+1)%k,i*k+(j+1)%k) for i in range(n) for j in range(k)]
    return mesh('torus',v,f,m,True,None,M@T(c,rot))
def tube(P,r,m,M=I4,n=8,k=16):
    P=catmull(P,n); rr=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(r)),r) if not np.isscalar(r) else np.full(len(P),r)
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=6; cu.use_fill_caps=True
    s=cu.splines.new('POLY'); s.points.add(len(P)-1)
    for p,q,w in zip(s.points,P,rr): p.co=(*q,1); p.radius=w
    s.use_smooth=True; cu.materials.append(m); o=link(bpy.data.objects.new('t',cu)); o.matrix_world=M; return o
def cone(M,a,b,r,m,bend=(0,0,0),tip=.004):
    a,b=Vector(a),Vector(b); mid=(a+b)/2+Vector(bend); return tube([a,mid,b],[r,r*.66,tip],m,M)
def grid(M,fn,nu,nv,m,solid=.01,col=None):
    P=[fn(i/nu,j/nv) for i in range(nu+1) for j in range(nv+1)]
    f=[(i*(nv+1)+j,(i+1)*(nv+1)+j,(i+1)*(nv+1)+j+1,i*(nv+1)+j+1) for i in range(nu) for j in range(nv)]
    cc=np.array([[*hexc(col(i/nu,j/nv)),0] for i in range(nu+1) for j in range(nv+1)]) if col else None
    o=mesh('grid',P,f,m,True,cc,M)
    if solid: md=o.modifiers.new('t','SOLIDIFY'); md.thickness=solid; md.offset=0
    return o
def crown(M,c,r,h,gem='#ff3d7f',rot=(0,0,0),n=5):
    g=mat('gold','#ffb81f',.2,1); X=M@T(c,rot); N=n*16
    def fn(u,v):
        a=2*math.pi*u; p=abs(((u*n)%1)-.5)*2; top=h*(.42+.58*p**1.3); R=r*(1+.28*v*top/h); return (R*math.sin(a),-R*math.cos(a),v*top)
    o=grid(X,fn,N,8,g,r*.09); torus(X,(0,0,0),r*1.01,r*.085,g)
    torus(X,(0,0,h*.27),r*1.06,r*.035,g)
    for i in range(n):
        a=2*math.pi*i/n; ball(X,(r*1.29*math.sin(a),-r*1.29*math.cos(a),h*1.03),r*.12,g,n=24)
        a+=math.pi/n; ball(X,(r*1.09*math.sin(a),-r*1.09*math.cos(a),h*.14),(r*.13,r*.13,r*.13),mat('gem'+gem,gem,.05,coat=1,emit=.25),n=24)
# ---------- fur
def fur(clay,n,length,comb,seed=1,rad=.0035,mask=None,colf=None,curl=.25,name='fur',rough=.45):
    """length(p,nrm)->array, comb(p,nrm)->dir array"""
    rng=np.random.default_rng(seed); v,f=clay.v,clay.f; a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; cr=np.cross(b-a,c-a); ar=np.linalg.norm(cr,axis=1)
    if mask is not None: ar=ar*mask((a+b+c)/3)
    i=rng.choice(len(f),n,p=ar/ar.sum()); u,w=rng.random((2,n)); s=u+w>1; u[s],w[s]=1-u[s],1-w[s]
    p=a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*w[:,None]; nr=cr[i]/np.linalg.norm(cr[i],axis=1)[:,None]
    ce=(clay.col[f[i,0]]+clay.col[f[i,1]]+clay.col[f[i,2]])[:,:3]/3
    if colf: ce=colf(p,ce)
    nr=nr if (nr*(p-p.mean(0))).sum()>0 else -nr
    L=length(p,nr)*rng.uniform(.65,1.15,n); cd=comb(p,nr); cd=cd-nr*(cd*nr).sum(1)[:,None]; cd/=np.linalg.norm(cd,axis=1)[:,None]+1e-6
    cl=np.sin(p*38+seed)@np.array([[.6,.2,.1],[.1,.6,.3],[.3,.2,.6]])  # clumps lean together
    d0=nr*.8+cd*.6+cl*curl*.5+rng.normal(0,.10,(n,3)); K=5; pts=np.zeros((n,K,3)); q=p-nr*.004; d=d0
    for j in range(K):
        pts[:,j]=q; d=d/np.linalg.norm(d,axis=1)[:,None]; q=q+d*(L/(K-1))[:,None]; d=d+cd*.42
    h=bpy.data.hair_curves.new(name); h.add_curves([K]*n); h.position_data.foreach_set('vector',pts.astype(np.float32).ravel())
    r=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT'); r.data.foreach_set('value',np.tile(np.array([1,.95,.8,.5,.08])*rad,n).astype(np.float32))
    ce=np.clip(ce*rng.uniform(.82,1.18,(n,1)),0,1); A=h.attributes.new('Col','FLOAT_COLOR','CURVE'); A.data.foreach_set('color',np.c_[ce,np.zeros(n)].astype(np.float32).ravel())
    h.materials.append(mat('fur',vcol=True,rough=rough,sheen=.3)); return link(bpy.data.objects.new(name,h))
# ---------- scene
def area(loc,target,size,power,col):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=hexc(col); o=link(bpy.data.objects.new('l',l)); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def render(path,yaw=0,size=512,samples=48,span=2.5,cz=1.08,key='#fff2dd',rim='#a9c8ff',rim2='#ff9fd8',cam_el=9,glow=None,poses=None):
    sc=bpy.context.scene; root=link(bpy.data.objects.new('root',None))
    for o in list(sc.objects):
        if o is not root and o.parent is None: mw=o.matrix_world.copy(); o.parent=root; o.matrix_parent_inverse=Matrix.Identity(4); o.matrix_basis=mw
    root.rotation_euler=(0,0,math.radians(yaw))
    area((-3.2,-4.2,5),(0,0,1),2.6,300,key); area((4,-3.5,2),(0,0,1),4,60,'#dfe8ff')
    area((3.2,3.2,3.6),(0,0,1.1),1.6,300,rim); area((-3.4,3,2.4),(0,0,1.1),1.6,150,rim2); area((0,-5,.2),(0,0,.9),3,28,'#ffe9d6')
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; 
    tc=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],se.inputs[0]); nt.links.new(se.outputs[2],rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0])
    e=rp.color_ramp.elements; e[0].color=(*hexc('#8f86b8'),1); e[1].color=(*hexc('#ffffff'),1); e[1].position=.75; bg.inputs[1].default_value=.55
    g=mesh('floor',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)],mat('floor','#ffffff',.9)); g.is_shadow_catcher=True
    ca=bpy.data.cameras.new('c'); co=link(bpy.data.objects.new('c',ca)); sc.camera=co; D=11; el=math.radians(cam_el)
    co.location=(0,-D*math.cos(el),cz+D*math.sin(el)); co.rotation_euler=(math.pi/2-el,0,0); ca.sensor_width=36; ca.lens=36*D/span
    r=sc.render; r.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6; c.transparent_max_bounces=12; c.sample_clamp_indirect=4; r.film_transparent=True; r.resolution_x=r.resolution_y=size; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=.0
    if poses:
        c.seed=1; r.use_persistent_data=True
        for nm,fn in poses:
            fn(); r.filepath=path+nm+'.png'; t=time.time(); bpy.ops.render.render(write_still=True); print('render',nm,round(time.time()-t,1),flush=True)
        return
    r.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('render',path,round(time.time()-t,1),'s',flush=True)

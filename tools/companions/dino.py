from kit import *
# shared anatomy; each form sets its own proportions and extras
def dino(form):
    pal={1:('#7ddc4a','#fff0b8','#3fa53a'),2:('#7ddc4a','#fff0b8','#3fa53a'),3:('#43c25a','#ffe9a6','#1f8a4c'),4:('#1fa866','#ffe08a','#0d6b4d'),5:('#7a3ff0','#ffd05a','#43179e')}[form]
    G,B,D=pal; skin=mat('skin',vcol=True,rough=.42,sss=.12,coat=.25,bump=('scales',{1:9,2:9,3:12,4:15,5:15}[form],{1:.08,2:.08,3:.14,4:.26,5:.26}[form]))
    ivory=mat('ivory','#fff6dc',.25,coat=.5); horn=mat('spike',{1:'#ff9a3d',2:'#ff9a3d',3:'#ff8a2b',4:'#ff6a1f',5:'#ffb21f'}[form],.35,coat=.5,sss=.1)
    P={2:dict(hp=(0,-.14,1.00),hs=1.08,body=(.31,.30,.34),bz=.40,leg=.135,arm=.72,tail=.62,sn=.50),
       3:dict(hp=(0,-.30,1.38),hs=.86,body=(.35,.37,.46),bz=.64,leg=.17,arm=.85,tail=.92,sn=.80),
       4:dict(hp=(0,-.56,1.68),hs=.86,body=(.43,.48,.54),bz=.84,leg=.25,arm=1.0,tail=1.0,sn=1.05),
       5:dict(hp=(0,-.56,1.70),hs=.84,body=(.47,.49,.56),bz=.86,leg=.26,arm=1.15,tail=1.0,sn=1.05)}[form]
    c=Clay(k=.14); bx,by,bzr=P['body']; bz=P['bz']; big=form>=4
    # body, chest, neck
    c.ell((0,.06,bz),(bx,by,bzr*.92),G,rot=(-14,0,0)); hx,hy,hz=P['hp']
    c.ell((0,-.10,bz+bzr*.42),(bx*.86,by*.78,bzr*.62),G)
    c.tube([(0,-.02,bz+bzr*.45),(0,hy*.55,(bz+bzr*.5+hz)/2+.03),(0,hy+.12,hz-.02)],[bx*.72,bx*.56,bx*.52],G,k=.2)
    # tail
    t=P['tail']; tp=[(0,.25,bz*.72),(-.10,.25+.36*t,bz*.46),(-.38*t,.25+.56*t,bz*.34),(-.80*t,.2+.50*t,.30+.10*t),(-1.06*t,.10+.32*t,.50+.30*t)]
    REG['tail']=tp; c.tube(tp,[bx*.66,bx*.46,bx*.29,bx*.16,.035],G,k=.2)
    # legs
    L=P['leg']
    for s in(-1,1):
        c.ell((s*bx*.78,.04,bz*.62),(L*1.12,L*1.45,L*1.55),G,rot=(12,0,0),k=.10)
        c.tube([(s*bx*.84,.10,bz*.42),(s*bx*.88,.03,L*.62)],[L*.82,L*.66],G,k=.08)
        c.ell((s*bx*.9,-.09,L*.42),(L*.86,L*1.22,L*.46),G,k=.08)
        for i in(-1,0,1): c.ell((s*bx*.9+i*L*.52,-.09-L*(1.1-.12*abs(i)),L*.34),(L*.30,L*.36,L*.32),G,k=.03)
        a=P['arm']; sh=Vector((s*bx*.80,-.30,bz+bzr*.52)); el=sh+Vector((s*.13,-.13,-.20))*a; ha=el+Vector((-s*.03,-.24,.05 if not big else .10))*a
        REG['arm%d'%s]=(sh,el,ha); c.tube([sh,el,ha],[.115*a,.088*a,.078*a],G,k=.07); c.ell(ha,(.088*a,.095*a,.075*a),G,k=.04)
        for i in(-1,0,1):
            f=ha+Vector((i*.052,-.085,-.015))*a; c.ell(f,.036*a,G,k=.025); cone(I4,f+Vector((0,-.015,0)),f+Vector((0,-.085*a,-.045*a)),.024*a,ivory,(0,-.01,.01))
        for i in(-1,0,1):
            f=Vector((s*bx*.9+i*L*.52,-.09-L*(1.38-.12*abs(i)),L*.30)); cone(I4,f,f+Vector((0,-L*.42,-L*.20)),L*.2,ivory,(0,0,L*.06))
    # belly: painted plate with grooves
    for z,r in((bz-bzr*.32,.70),(bz,.76),(bz+bzr*.4,.68)): c.paint((0,-by*1.02,z),(bx*r,by*.62,bzr*.5),B,soft=.03)
    c.paint((0,hy*.8-.12,bz+bzr*.98),(bx*.42,.26,bzr*.42),B,soft=.03)
    for i in range(6 if big else 4):
        z=bz-bzr*.62+i*bzr*(.27 if big else .34); c.line([(x*bx,-by*1.1-.12+abs(x)*.3,z+abs(x)*.08) for x in(-.60,0,.60)],[.004,.014,.004],'#c98f35',soft=.014,proj='y',lim=(-1,by*.35))
    # head (local frame, unit ~ .45)
    H=T(P['hp'],(4 if big else 0,0,0),P['hs']); h=c.at(H); sn=P['sn']; h.k=.12
    h.ell((0,.05,.10),(.42,.42,.40),G,k=.12)
    h.ell((0,-.36*sn,.04),(.33,.32+.12*sn,.215),G,k=.16)                      # upper muzzle
    h.ell((0,-.36*sn-.20*sn,.10),(.255,.20,.15),G,k=.12)                       # nose
    jo=.16 if big else .06
    h.ell((0,-.28*sn,-.20-jo*.6),(.285 if form>2 else .24,(.32 if form>2 else .24)+.10*sn,.10 if big else .13),G,rot=(9 if big else 4,0,0),k=.07)       # jaw
    for s in(-1,1):
        h.ell((s*.235,-.10,.31),(.15,.13,.12),G,k=.08)      # brow ridge
        h.dig((s*.10,-.36*sn-.375*sn,.165),(.028,.04,.024),D,k=.03)
        h.ell((s*.30,-.04,-.06),(.13,.15,.13),G,k=.1)
        if form<=3: h.paint((s*.37,-.24,-.02),(.08,.10,.055),'#ff9d8a',soft=.05)
    if form>=3:
        h.dig((0,-.42*sn-.02,-.115-jo*.38),(.235,.40+.04*sn,.075+jo*.33),'#7a1230',rot=(5,0,0),k=.03)
    else:
        h.line([(-.30,-.36,-.02),(-.23,-.48,-.085),(-.12,-.60,-.10),(0,-.66,-.095),(.12,-.60,-.10),(.23,-.48,-.085),(.30,-.36,-.02)],[.012,.022,.024,.022,.012],'#2c5a20',soft=.012,proj='y',lim=(-1,.15)); h.ell((0,-.52,-.155),(.14,.10,.07),'#ff6f8f',op='paint',soft=.02) if 0 else None
    h.paint((0,-.30*sn,-.32-jo*.6),(.25,.40+.1*sn,.085),B,soft=.03)
    # stripes and spots
    if form>=3:
        for s in(-1,1):
            for i in range(5):
                y=-.26+i*.19; zt=bz+bzr*(1.02-.30*i); q=bzr*.66*(1-.09*i)
                c.line([(0,y+.24,zt+.14),(0,y+.12,zt-q*.4),(0,y-.02,zt-q)],[.065,.05,.003],D,soft=.02,proj='x',lim=(s,.10))
            for i in range(2): c.line([(0,.18,bz*(.86-.26*i)),(0,-.02,bz*(.80-.26*i)),(0,-.20,bz*(.80-.26*i))],[.045,.035,.003],D,soft=.02,proj='x',lim=(s,bx*.9))
        TP=catmull(tp,8)
        for i in range(6,len(TP)-1,4): c.paint(TP[i]+np.array([0,0,.10]),.13*(1.15-i/len(TP)),D,soft=.03)
        for s in(-1,1):
            for i in range(3): h.line([(0,.06+i*.15,.58),(0,.02+i*.14,.40-.03*i),(0,-.01+i*.12,.20-.02*i)],[.035,.028,.003],D,soft=.018,proj='x',lim=(s,.05))
    else:
        for x,y,z,r in((.30,.22,.36,.07),(-.26,.28,.40,.08),(.10,.12,.50,.05),(-.05,.30,.45,.06)): h.paint((x,y,z),r,D,soft=.025)
        for x,y,z,r in((.36,.2,bz+.12,.06),(-.36,.2,bz+.05,.07),(.38,.05,bz-.02,.045),(-.40,.02,bz+.16,.04)): c.paint((x,y,z),r,D,soft=.02)
    c.build(skin,.0135)
    # eyes
    ek=dict(iris={2:'#7a4a10',3:'#c26a0a',4:'#e08a00',5:'#12b8d8'}[form])
    for s in(-1,1):
        if form==2: eye(H,(s*.20,-.24,.19),.185,(s*.20,-1,.04),lid=G,top=.92,bot=-.86,ir=.86,pup=.52,iris='#5b2f0c',iris2='#c98a3a')
        elif form==3: eye(H,(s*.21,-.215,.235),.168,(s*.24,-1,.02),lid=G,top=.60,bot=-.76,tilt=s*8,ir=.80,pup=.44,**ek)
        else: eye(H,(s*.225,-.215,.265),.152,(s*.30,-1,-.02),lid=G,top=.36,bot=-.62,tilt=s*18,ir=.80,pup=.42,slit=.55,**ek)
    # teeth, tongue
    if form>=3:
        n=6 if big else 4
        for s in(-1,1):
            for i in range(n):
                u=(i+.5)/n; a=u*1.75; x=s*.225*math.sin(min(a,1.5)); y=-.36*sn-.36*math.cos(a)*(.9+.2*sn)+.02; q=(.062 if i%2==0 else .045)*(1.25 if big else .9)
                cone(H,(x,y,-.055-.01*u),(x*.98,y,-.075-q*1.35),q*.42,ivory)
                if big and i<5: cone(H,(x*.88,y+.05,-.20-jo*.55),(x*.88,y+.045,-.15-jo*.45+.02),.02,ivory)
        t2=Clay(H,k=.05); t2.ell((0,-.34*sn,-.17-jo*.42),(.135,.26*sn,.045),'#ff6f8f',rot=(6,0,0)); t2.groove([(0,-.1,-.12-jo*.42),(0,-.6*sn,-.13-jo*.42)],.012,'#e2486e'); t2.build(mat('wet',vcol=True,rough=.2,coat=.8,sss=.2),.01)
    else:
        cone(H,(-.10,-.50,-.085),(-.105,-.51,-.15),.03,ivory) 
    # back spikes
    path=catmull([(0,hy*1.+.10,hz+.52*P['hs']),(0,hy+.42*P['hs']+.06,hz+.24*P['hs']),(0,.32,bz+bzr*.72),(0,.50,bz+bzr*.12)]+[(p[0],p[1]+.0,p[2]+bx*(.42,.27,.15)[i]) for i,p in enumerate(tp[1:4])],10)
    path=path[::{2:7,3:6,4:5,5:5}[form]]
    for i in range(len(path)-1):
        p=Vector(path[i]); d=(Vector(path[i+1])-p).normalized(); u=i/len(path); q=(math.sin(math.pi*min(1,u*1.05+.12))*.9+.12)*{2:.13,3:.25,4:.40,5:.44}[form]
        up=Vector((0,-d.z,d.y)); up=up if up.z+up.y>0 else -up
        w=q*.62; X=Matrix.Translation(p-up*q*.05)@Matrix((d.cross(up),d,up)).transposed().to_4x4()
        sp=Clay(X,k=.02); sp.tube([(0,-w*.1,0),(0,w*.12,q*.62),(0,w*.62,q*1.2)],[w*.42,w*.30,w*.04],'#ffffff'); sp.build(horn,max(.004,q*.05),smooth=2)
    if form==5: regal(P,H)
    return P,H,c
def wing(M,s,m,mb):
    # bat-like wing: an arm, a wrist claw, four fingers and a membrane that sags between them
    root=Vector((0,0,0)); wr=Vector((s*.50,.16,.62)); tips=[Vector((s*1.12,.18,.98)),Vector((s*1.22,.22,.42)),Vector((s*1.02,.22,-.04)),Vector((s*.60,.18,-.28)),Vector((s*.06,.06,-.30))]
    tube([root,Vector((s*.2,.10,.38)),wr],[.075,.055,.05],mb,M)
    F=[]
    for i,t in enumerate(tips[:4]):
        mid=(wr+t)/2+Vector((s*.06,-.05,.10)); tube([wr,mid,t],[.045,.03,.01],mb,M); F.append(catmull([wr,mid,t],12))
    F.append(catmull([wr,(wr+root)/2,tips[4]],12))
    for i in range(4):
        A,B=F[i],F[i+1]
        def fn(u,v):
            k=u*(len(A)-1); a0=int(min(k,len(A)-2)); w=k-a0; a=A[a0]*(1-w)+A[a0+1]*w; b=B[a0]*(1-w)+B[a0+1]*w
            p=a*(1-v)+b*v; q=math.sin(math.pi*v); c=wr*1.; p=p+(np.array(c)-p)*(.22*q*u**3); p[1]+=.07*q*u; return tuple(p)
        grid(M,fn,24,14,m,.012,col=lambda u,v:(lambda a,b,t:tuple(x+(y-x)*t for x,y in zip(a,b)))((1.,.30,.05),(1.,.72,.12),u**1.5))
    cone(M,wr,wr+Vector((s*.02,-.06,.17)),.04,mat('ivory','#fff6dc',.25,coat=.5))
def regal(P,H):
    mb=mat('wingbone','#5a24c8',.4,coat=.3); m=mat('membrane',vcol=True,rough=.45,sss=.3,emit=0)
    for s in(-1,1): tag('wing%d'%s); REG['wing%d'%s]=(s*.20,.32,1.34); wing(T((s*.20,.32,1.34),(0,0,-s*10),.92),s,m,mb)
    tag()
    crown(H,(0,.12,.46),.20,.26,rot=(-10,0,0))
    st=mat('gold','#ffb81f',.2,1); ar=mat('armor','#5f86d8',.25,.75)
    # shoulder armour with a gem, wrist cuffs
    for s in(-1,1):
        X=T((s*.44,-.20,1.21),(18,s*38,0)); 
        for i,(r,z) in enumerate(((.235,0),(.20,.055))):
            lathe(X,[(r*math.sin(a),z+r*.62*math.cos(a)) for a in np.linspace(0,1.45,12)],ar,solid=.028); torus(X,(0,0,z+r*.62*math.cos(1.45)),r*.99,.017,st)
        cone(X,(0,0,.17),(s*.05,.02,.40),.052,st)
    # collar and chest jewel
    G=T((0,-.50,1.12),(58,0,0)); 
    ball(I4,(0,-.545,1.13),(.085,.05,.10),mat('gemblue','#19c8ff',.05,coat=1,emit=.8)); torus(I4,(0,-.535,1.13),.098,.024,st,rot=(80,0,0)); tube([(-.40,-.28,1.27),(-.22,-.48,1.19),(0,-.535,1.13),(.22,-.48,1.19),(.40,-.28,1.27)],.026,st)
def egg():
    sh=mat('shell',vcol=True,rough=.35,coat=.3,sss=.15,bump=('noise',9,.12)); c=Clay(k=.05)
    c.ell((0,0,.62),(.47,.47,.60),'#fff3d2'); c.ell((0,0,.42),(.47,.47,.42),'#fff3d2',k=.1)
    for x,y,z,r in((-.30,-.36,.36,.13),(.34,-.30,.62,.10),(.10,-.46,.20,.08),(-.42,-.05,.66,.09),(.42,.05,.30,.11),(-.05,-.44,.52,.065)): c.paint((x,y,z),r,'#6fd04a',soft=.02)
    o=c.build(sh,.012)
    # crack: remove the band of shell above a zigzag, keep a cap on top of the baby's head
    zz=lambda a:.70+.075*(abs(((a/(2*math.pi)*9)%1)-.5)*4-1)
    v,f,col=c.v,c.f,c.col; a=np.arctan2(v[:,1],v[:,0])+math.pi; lim=np.array([zz(x) for x in a]); lowf=f[(v[f][:,:,2]<lim[f]).all(1)]
    bpy.data.objects.remove(o)
    o=mesh('low',v,lowf,sh,True,col); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.035; md.offset=-1
    a2=a; topl=lim+.10; tf=f[(v[f][:,:,2]>topl[f]+.02).all(1)]; tag('cap'); o=mesh('cap',v,tf,sh,True,col,T((.03,.05,.27),(-10,9,0),.94)); md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.035; md.offset=-1
    tag(); G='#7ddc4a'; b=Clay(k=.08); b.ell((0,0,.78),(.40,.385,.36),G); b.ell((0,-.29,.70),(.22,.17,.13),G,k=.12)
    for s in(-1,1): b.dig((s*.065,-.46,.745),(.018,.03,.016),'#3fa53a',k=.02); b.paint((s*.29,-.29,.69),(.07,.1,.05),'#ff9d8a',soft=.05)
    b.build(mat('skin1',vcol=True,rough=.42,sss=.12,coat=.25),.012)
    for s in(-1,1):
        eye(I4,(s*.165,-.235,.865),.145,(s*.18,-1,.05),lid=G,top=.92,bot=-.86,ir=.86,pup=.52,iris='#5b2f0c',iris2='#c98a3a')
        tag('paw%d'%s); h=Clay(k=.03); h.ell((s*.30,-.36,.70),(.075,.055,.06),G)
        for i in(-1,0,1): h.ell((s*.30+i*.045,-.415,.665),(.026,.028,.045),G)
        h.build(mat('skin1'),.008); tag()
def make(f): egg() if f==1 else dino(f)
if __name__=='__main__':
    f=int(sys.argv[1]); reset(); make(f); render(f'out/dino{f}.png',yaw=34,span=2.5 if f<5 else 2.95,cz=1.08 if f<5 else 1.3,size=int(sys.argv[2]) if len(sys.argv)>2 else 512,samples=int(sys.argv[3]) if len(sys.argv)>3 else 24)

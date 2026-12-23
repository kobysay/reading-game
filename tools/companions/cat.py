from kit import *
O,C,DK,PK='#f59a35','#fff1da','#b8560f','#ff9fb0'
def head(c,H,f,closed=False,king=False):
    h=c.at(H); h.k=.08
    h.ell((0,0,0),(.43,.38,.37),O); 
    for s in(-1,1): h.ell((s*.20,-.14,-.12),(.20,.20,.17),O,k=.1)
    for s in(-1,1):
        e=T((s*.265,.02,.27),(-6,s*20,s*-10)) if f!=4 else T((s*.37,.0,.12),(-6,s*62,s*-8),.8); q=h.at(e); q.k=.05
        q.tube([(0,0,-.08),(0,0,.10),(s*.02,0,.27)],[.165,.115,.022],O,k=.06); q.dig((0,-.115,.07),(.082,.075,.15),PK,k=.03)
    for s in(-1,1): h.ell((s*.075,-.345,-.125),(.105,.09,.08),C,k=.05)
    h.ell((0,-.32,-.21),(.09,.08,.055),C,k=.05)
    h.paint((0,-.33,-.17),(.23,.17,.15),C,soft=.05); 
    for s in(-1,1): h.paint((s*.185,-.32,.20),(.055,.10,.035),C,soft=.03)
    # tabby marks
    for x in(-.10,0,.10): h.line([(x*1.1,-.1,.42),(x*.9,-.3,.26-abs(x)*.2),(x*.5,-.36,.16)],[.034,.026,.004],DK,soft=.02,proj='y',lim=(-1,-.05))
    for s in(-1,1):
        for i in range(3): h.line([(0,.16-.02*i,.10-.12*i),(0,-.02,.05-.115*i),(0,-.17,.03-.10*i)],[.032,.026,.004],DK,soft=.02,proj='x',lim=(s,.12))
def face(H,f,closed=False):
    nose=mat('nose','#ff7f98',.18,coat=.8,sss=.2); n=Clay(H,k=.03); n.ell((0,-.425,-.062),(.045,.026,.026)); n.ell((0,-.425,-.082),(.022,.022,.022)); n.build(nose,.005)
    ln=mat('mouth','#6b2f1c',.5)
    for s in(-1,1): tube([(0,-.452,-.100),(s*.010,-.462,-.135),(s*.065,-.452,-.172),(s*.130,-.425,-.160),(s*.175,-.385,-.110)],[.007,.011,.012,.011,.005],ln,H)
    if not closed and f>=2:
        t=Clay(H,k=.03); t.ell((0,-.425,-.185),(.040,.022,.034)); t.build(mat('tongue','#ff5d7c',.25,coat=.5,sss=.2),.005)
    w=mat('whisk','#fffaf0',.4)
    for s in(-1,1):
        for i in(-1,0,1): tube([(s*.12,-.41,-.115+i*.02),(s*.32,-.46,-.09+i*.055),(s*.54,-.40,-.115+i*.10)],[.0055,.005,.0015],w,H)
    er,ey={2:(.135,.04),3:(.128,.045),4:(.118,.05),5:(.118,.05)}.get(f,(.12,.02)); E=[]
    for s in(-1,1):
        p=(s*.165,-.285,ey); E.append(np.array(H@Vector(p)))
        if closed: tube([(s*.09,-.365,.0),(s*.165,-.375,-.035),(s*.25,-.335,.005)],[.008,.014,.008],ln,H)
        else: eye(H,p,er,(s*.16,-1,.0),lid='#e88a2a',top={2:.92,3:.8,4:.48,5:.5}[f],bot={2:-.88,3:-.8}.get(f,-.66),tilt=s*{4:14,5:12}.get(f,2),iris='#1f9e3f' if f<5 else '#c98500',iris2='#a8f06a' if f<5 else '#ffe35a',ir=.86,pup=.46 if f<4 else .42,slit=1 if f<4 else .75)
    return E,er
def coat(c,H,eyes,er,n,L,f):
    """fur combed away from the nose on the head and down the body; short on the muzzle, bare round the eyes"""
    hc=np.array(H@Vector((0,0,0))); no=np.array(H@Vector((0,-.45,-.06))); hs=H.to_scale()[0]; er=er*hs
    ears=[np.array(H@Vector((s*.29,-.13,.38))) for s in(-1,1)]
    def dE(p): return np.min([np.linalg.norm(p-e,axis=1) for e in eyes],0)
    hw=lambda p: np.clip(1.25-np.linalg.norm(p-hc,axis=1)/(.50*hs),0,1)
    def length(p,nr):
        l=np.full(len(p),L); w=hw(p); dn=np.linalg.norm(p-no,axis=1)/hs
        l*=1-w*(1-np.clip(dn/.62,.16,1)); de=np.min([np.linalg.norm(p-e,axis=1) for e in ears],0); return l*np.where(de<.13*hs,.55,1)*(1+.7*np.exp(-((p-(hc+np.array([0,-.12*hs,-.40*hs])))**2).sum(1)/(.03)))
    def comb(p,nr):
        w=hw(p)[:,None]; a=p-no; a/=np.linalg.norm(a,axis=1)[:,None]; b=np.tile([0.,.12,-1.],(len(p),1)); return a*w*1.3+b*(1-w)
    m=lambda p: (dE(p)>er*1.03)*np.where(np.linalg.norm(p-no,axis=1)<.07*hs,0,1)
    fur(c,n,length,comb,mask=m)
def sleepy():
    H=T((-.24,-.30,.74),(4,-16,-8),.80); c=Clay(k=.10)
    c.ell((.10,.02,.44),(.48,.36,.27),O); c.ell((.40,.0,.42),(.25,.28,.24),O); head(c,H,1,True)
    REG['tail']=[(.55,.08,.42),(.64,-.22,.46),(.46,-.42,.50),(.26,-.46,.50)]; c.tube([(.55,.08,.42),(.64,-.22,.46),(.46,-.42,.50),(.26,-.46,.50)],[.10,.085,.075,.05],O,k=.03); c.paint((.26,-.46,.50),.10,C)
    for s in(0,1): c.ell((-.36+s*.26,-.52,.47),(.085,.11,.065),C,k=.03)
    for i in range(5): c.line([(-.02+i*.12,.25,.75),(.0+i*.12,.0,.72),(.03+i*.12,-.25,.6)],[.03,.028,.004],DK,soft=.02,proj='y',lim=(-1,-.4)) if 0 else c.paint((.02+i*.125,-.02,.73-.03*abs(i-1.5)),(.028,.30,.12),DK,soft=.02)
    c.build(mat('under',vcol=True,rough=.7),.011); E,er=face(H,1,True); coat(c,H,E,er*.1,60000,.075,1)
    # woven basket and cushion
    W1,W2=mat('wick1','#c98a45',.6,bump=('noise',30,.2)),mat('wick2','#a66a2c',.6,bump=('noise',30,.2)); a,b=.70,.52
    for r in range(6):
        z=.06+r*.058; g=1+.035*r; N=22; P=[]
        for i in range(N*4+1):
            t=2*math.pi*i/(N*4); w=.022*math.cos(N*t/1+(r%2)*math.pi); P.append(((a*g+w)*.92*math.cos(t),(b*g+w)*.92*math.sin(t),z))
        tube(P,.033,W1 if r%2 else W2,n=2,k=8)
    for i in range(22): t=2*math.pi*(i+.25)/22; cyl(I4,(a*.90*math.cos(t),b*.90*math.sin(t),.02),(a*1.09*math.cos(t),b*1.09*math.sin(t),.42),.018,W2,n=10,bv=.004)
    for q in(0,1): tube([((a*1.10)*math.cos(t),(b*1.10)*math.sin(t),.415+.018*math.sin(16*t+q*math.pi)) for t in np.linspace(0,2*math.pi,97)],.032,W1 if q else W2,n=1)
    cu=Clay(k=.1); cu.ell((0,0,.30),(.66,.48,.13),'#8fd0ff'); 
    for i in range(14): t=2*math.pi*i/14; cu.ell((.56*math.cos(t),.40*math.sin(t),.37),(.13,.12,.075),'#8fd0ff',k=.04)
    cu.build(mat('cush',vcol=True,rough=.8,sheen=.8),.014)
def sit(f):
    big=f==3; s0=1.0 if not big else 1.0; hz=.95 if not big else 1.18; H=T((0,-.14,hz),(2,0,0),1.08 if not big else 1.0); c=Clay(k=.10)
    bz=.36 if not big else .48; c.ell((0,.10,bz),(.27,.29,.33 if not big else .42),O); c.ell((0,-.05,bz+.16),(.22,.21,.26 if not big else .34),O); c.tube([(0,0,bz+.2),(0,-.08,hz-.15)],[.20,.20],O)
    for s in(-1,1):
        c.ell((s*.21,.10,.20),(.14,.22,.20),O); c.ell((s*.25,-.16,.07),(.10,.16,.07),C,k=.05)
        c.tube([(s*.13,-.12,bz+.14),(s*.12,-.25,.26),(s*.12,-.27,.08)],[.10,.08,.075],O,k=.05); c.ell((s*.12,-.33,.065),(.095,.12,.065),C,k=.05)
    c.paint((0,-.26,bz+.12),(.13,.16,.27 if not big else .36),C,soft=.05); head(c,H,f)
    for s in(-1,1):
        for i in range(4): c.line([(0,.30-.03*i,bz+.34-.15*i),(0,.12,bz+.30-.15*i),(0,-.06,bz+.24-.15*i)],[.034,.028,.004],DK,soft=.02,proj='x',lim=(s,.10))
        for i in range(2): c.paint((s*.12,-.27,.22+.10*i),(.12,.10,.016),DK,soft=.02)
    tp=[(-.05,.34,.12),(-.40,.36,.12),(-.62,.20,.30),(-.60,.12,.58),(-.72,.10,.78)] if big else [(-.05,.32,.12),(-.36,.32,.12),(-.54,.18,.26),(-.52,.10,.48),(-.60,.08,.60)]
    REG['tail']=tp; REG['bz']=bz; c.tube(tp,[.085,.085,.08,.08,.055],O,k=.06); 
    Q=catmull(tp,6); 
    for i in range(6,len(Q)-3,4): c.paint(Q[i],(.10,.12,.026) if i>10 else (.026,.12,.10),DK,soft=.02)
    c.paint(Q[-1],.10,C,soft=.03)
    c.build(mat('under',vcol=True,rough=.7),.011); E,er=face(H,f); coat(c,H,E,er,75000,.065 if not big else .07,f)
    collar=mat('collar','#e5344a',.4,coat=.3); R=.235; Z=hz-.31; torus(I4,(0,-.08,Z),R,.034,collar,rot=(-14,0,0)); ball(I4,(0,-.345,Z-.085),.062,mat('gold','#ffb81f',.2,1)); box(I4,(0,-.402,Z-.10),(.06,.02,.012),mat('dk','#3a2208',.5),.004)
    if big: # ball of yarn
        y=mat('yarn','#ff4f9a',.6,sheen=.6); X=T((.52,-.34,.17)); ball(X,(0,0,0),.15,y); rng=np.random.default_rng(3)
        for i in range(16): r=rng.uniform(0,180,3); torus(X,(0,0,0),.152,.013,y,rot=r,k=8)
        tube([(.44,-.46,.05),(.30,-.55,.014),(.42,-.66,.014),(.62,-.62,.014),(.74,-.70,.014)],.013,y)
def hero(f):
    king=f==5; H=T((0,-.12,1.66),(3,0,0),.94); c=Clay(k=.10)
    c.ell((0,.02,1.08),(.34,.25,.27),O); c.ell((0,.03,.84),(.25,.21,.24),O); c.ell((0,.04,.66),(.27,.23,.17),O); c.tube([(0,0,1.2),(0,-.05,1.45)],[.20,.19],O)
    for s in(-1,1):
        c.tube([(s*.16,.04,.62),(s*.21,-.02,.38),(s*.22,.05,.14)],[.16,.125,.09],O,k=.06); c.ell((s*.23,-.08,.075),(.125,.19,.075),C,k=.05)
        for i in(-1,0,1): c.ell((s*.23+i*.065,-.235,.06),(.045,.05,.05),C,k=.02)
        c.ell((s*.33,.0,1.22),(.135,.14,.135),O)
    c.tube([(-.36,0,1.20),(-.58,-.02,1.00),(-.36,-.20,.80)],[.115,.10,.075],O,k=.05); c.ell((-.33,-.22,.79),(.095,.085,.08),C,k=.04)
    c.tube([(.36,0,1.22),(.62,-.08,1.12),(.68,-.26,1.40)],[.115,.105,.08],O,k=.05); c.ell((.69,-.30,1.50),(.115,.105,.10),C,k=.04)
    for i in range(4): c.ell((.69+(i-1.5)*.052,-.385,1.515),(.034,.045,.05),C,k=.015)
    c.ell((.60,-.375,1.475),(.036,.05,.035),C,k=.02)
    c.paint((0,-.22,1.02),(.20,.14,.32),C,soft=.05); head(c,H,f)
    for s in(-1,1):
        for i in range(4): c.line([(0,.25,1.26-.15*i),(0,.08,1.22-.15*i),(0,-.14,1.16-.15*i)],[.036,.03,.004],DK,soft=.02,proj='x',lim=(s,.17))
        for i in range(2): c.paint((s*.24,.0,.30+.14*i),(.15,.16,.018),DK,soft=.02)
    c.paint((-.52,-.05,1.04),(.03,.14,.14),DK,rot=(0,35,0),soft=.02); c.paint((.64,-.15,1.21),(.15,.14,.02),DK,rot=(30,0,0),soft=.02); c.paint((.66,-.22,1.31),(.15,.14,.02),DK,rot=(30,0,0),soft=.02)
    tp=[(-.08,.22,.62),(-.40,.46,.44),(-.74,.40,.56),(-.76,.30,.90),(-.92,.26,1.12)]; REG['tail']=tp; c.tube(tp,[.085,.085,.08,.08,.06],O,k=.06); Q=catmull(tp,6)
    if not king:
        for i in range(8,len(Q)-3,4): c.paint(Q[i],(.12,.14,.028),DK,soft=.02)
        c.paint(Q[-1],.12,C,soft=.03)
    else: c.ell(Q[-1],(.12,.12,.16),'#a8420c',k=.05)
    c.build(mat('under',vcol=True,rough=.7),.0115); E,er=face(H,f); coat(c,H,E,er,90000,.062,f)
    g=mat('gold','#ffb81f',.2,1); L=mat('leather','#7a4218',.45,coat=.3,bump=('noise',25,.25))
    torus(I4,(0,.035,.745),.262,.045,L,sy=.88); plate(I4,[(-.085,-.065),(.085,-.065),(.085,.065),(-.085,.065)],.045,g,.015,c=(0,-.225,.745)); ball(I4,(0,-.25,.745),(.04,.025,.04),mat('gemg','#23d870' if not king else '#ff2f6d',.05,coat=1,emit=.4))
    # cape with folds
    cm=mat('cape'+str(f),'#e0263c' if not king else '#6a2be0',.55,sheen=.7,sss=.05); 
    tag('cape')
    def cape(u,v):
        a=(u-.5)*2; w=.30+.42*v+.05*v*v; fold=.05*v*math.sin(a*11+1)+.02*v*math.sin(a*23); x=a*w; y=.16+.10*math.cos(a*1.5)+.30*v**1.2+fold-.24*(abs(a)**3)*(1-v); return (x-.05*v,y,1.36-1.16*v+.03*math.cos(a*11+1)*v)
    grid(I4,cape,90,40,cm,.018); tag()
    if king:
        tag('cape'); wf=Clay(k=.02); P=[cape(i/40,1) for i in range(41)]; wf.tube(P,.055,'#ffffff',n=1); wf.build(mat('under',vcol=True,rough=.7),.012); 
        rng=np.random.default_rng(5); 
        for i in range(6,40,5): wf.paint(P[i],(.02,.08,.035),'#1a1420',soft=.01)
        o=wf.build(mat('under'),.012); fur(wf,14000,lambda p,n:np.full(len(p),.045),lambda p,n:np.tile([0.,0,-1.],(len(p),1)),seed=4)
        tag()
        # mane: a ring of thick fur behind the face, dark at the roots and golden at the tips
        m=Clay(H,k=.10); 
        for i in range(18):
            t=2*math.pi*i/18; m.ell((.40*math.cos(t),.06,.40*math.sin(t)-.05),(.15,.13,.15),'#a8420c' if i%2 else '#c2530f',k=.08)
        m.ell((0,-.02,-.50),(.24,.17,.20),'#a8420c'); m.build(mat('under'),.014); hc=np.array(H@Vector((0,-.25,-.05)))
        def cb(p,n): a=p-hc; a[:,1]*=.55; a/=np.linalg.norm(a,axis=1)[:,None]; return a+np.array([0,0,-.30])
        fur(m,70000,lambda p,n:np.full(len(p),.20),cb,colf=lambda p,ce:ce*np.where(np.sin(p[:,[0]]*21+p[:,[2]]*17)>.3,np.array([[1.9,2.3,2.0]]),1.15),seed=9,rad=.0042,curl=.75,name='mane'); crown(H,(0,-.06,.50),.24,.30,gem='#2f8bff',rot=(-8,0,0))
        for s in(-1,1): ball(I4,(s*.30,-.17,1.31),(.06,.04,.06),g)
        tube([(-.30,-.17,1.31),(-.12,-.275,1.20),(0,-.295,1.17),(.12,-.275,1.20),(.30,-.17,1.31)],.02,g); ball(I4,(0,-.31,1.13),(.065,.03,.065),mat('gemg','#ff2f6d',.05,coat=1,emit=.4)); torus(I4,(0,-.305,1.13),.068,.014,g,rot=(90,0,0))
    else:
        sc=Clay(k=.04); sc.tube([(-.24,.02,1.36),(-.18,-.20,1.32),(0,-.27,1.28),(.18,-.20,1.32),(.24,.02,1.36),(.0,.20,1.40),(-.24,.02,1.36)],.062,'#e0263c'); sc.ell((0,-.31,1.265),(.06,.05,.055),'#e0263c',k=.02)
        for s in(-1,1): sc.tube([(0,-.31,1.26),(s*.07,-.32,1.16),(s*.10,-.29,1.05)],[.03,.05,.045],'#e0263c',k=.02)
        sc.build(cm if 0 else mat('scarf','#e0263c',.6,sheen=.6),.01)
        # explorer hat
        X=H@T((0,.03,.335),(-9,-7,0)); F=mat('felt','#8d5524',.75,sheen=.5,bump=('noise',40,.15)); br=[(.24,.05),(.34,.0),(.47,-.01),(.55,.03)]
        lathe(X,br,F,wave=lambda a,t:(1,.10*t*t*math.cos(2*a)),solid=.028); lathe(X,[(.255,.03),(.25,.16),(.225,.27),(.16,.315),(.0,.29)],F,wave=lambda a,t:(1-.05*t*math.cos(2*a),0),solid=.02); torus(X,(0,0,.075),.256,.03,L,sy=1)
        cone(X,(-.24,.02,.08),(-.40,.12,.46),.035,mat('feather','#2fc4ff',.5,sheen=.5),(-.04,.0,.0)); ball(X,(-.25,-.03,.08),.035,g)
def make(f): {1:sleepy,2:lambda:sit(2),3:lambda:sit(3)}.get(f,lambda:hero(f))()
if __name__=='__main__':
    f=int(sys.argv[1]); reset(); make(f); render(f'out/cat{f}.png',yaw=[16,20,20,18,16][f-1],span=2.5 if f<4 else 2.75,cz=1.08 if f<4 else 1.2,size=int(sys.argv[2]),samples=int(sys.argv[3]))

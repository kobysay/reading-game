from kit import *
SK='#ffc9a3'
def sparkles(seed,n,R,z0,z1,cols=('#fff3a0','#ffb3f0','#a8f0ff'),r=.022):
    tag('air'); rng=np.random.default_rng(seed)
    for i in range(n):
        a=rng.uniform(0,2*math.pi); q=R*rng.uniform(.75,1.1); p=(q*math.cos(a),q*math.sin(a)*.5,rng.uniform(z0,z1)); c=cols[i%len(cols)]; m=mat('sp'+c,c,.3,emit=3)
        s=r*rng.uniform(.6,1.5); X=T(p,(0,rng.uniform(0,90),0)); star(X,s*1.6,s*.5,s*.5,m,4)
    tag()
def star(M,R,r,th,m,n=5,b=.2):
    return plate(M,[((R if i%2==0 else r)*math.sin(math.pi*i/n),(R if i%2==0 else r)*math.cos(math.pi*i/n)) for i in range(2*n)],th,m,th*b)
def headskin(c,H,ears=True):
    h=c.at(H); h.k=.08
    h.ell((0,0,.03),(.36,.345,.36),SK); h.ell((0,-.08,-.14),(.27,.24,.20),SK,k=.12); h.ell((0,-.21,-.245),(.09,.08,.07),SK,k=.08)
    for s in(-1,1):
        h.ell((s*.17,-.20,-.13),(.12,.11,.10),SK,k=.08)
        if ears: h.tube([(s*.33,.0,-.03),(s*.41,.02,.02),(s*.52,.05,.13)],[.07,.055,.012],SK,k=.04); h.paint((s*.42,-.03,.03),(.06,.035,.035),'#ff9a86',soft=.03)
        h.paint((s*.205,-.31,-.105),(.085,.09,.05),'#ff8f8a',soft=.06)
    h.ell((0,-.345,-.06),(.030,.035,.026),SK,k=.04)
def face(H,f):
    iris,ir2,hair={2:('#6b3df0','#c9a4ff','#c98a55'),3:('#7a2ff0','#ffa8f4','#d61f7d'),4:('#1f6fe8','#8ff4ff','#4a25a8'),5:('#7a2ff0','#ffb8f0','#c98a1a')}[f]
    r=.125 if f<4 else .115
    for s in(-1,1):
        eye(H,(s*.150,-.245,.025),r,(s*.16,-1,.0),lid=SK,top={2:.9,3:.84}.get(f,.70),bot=-.84 if f<4 else -.76,iris=iris,iris2=ir2,ir=.84,pup=.42,tilt=s*(3 if f<4 else 7),lash=None if f==2 else ((.80,.88,.96) if s<0 else (.20,.12,.04)),lidmat=mat('lidskin' if f<4 else 'shadow%d'%f,SK if f<4 else {4:'#c99be8',5:'#e8a0c8'}[f],.4,sss=.1))
        tube([(s*.07,-.352,.195),(s*.15,-.350,.225),(s*.245,-.300,.200)],[.009,.013,.004],mat('brow%d'%f,hair,.6),H)
    lip=mat('lip',{2:'#e0606c'}.get(f,'#e8406e'),.25,coat=.5); 
    tube([(-.075,-.318,-.158),(-.04,-.342,-.178),(0,-.350,-.184),(.04,-.342,-.178),(.075,-.318,-.158)],[.005,.012,.015,.012,.005],lip,H)
def hairdo(H,f):
    cols={3:('#ff4fa8','#ff86c8','#d42a86'),4:('#6a35e0','#9a62ff','#4a1fb0'),5:('#ffc93a','#ffe383','#e8a01f')}[f]; c=Clay(H,k=.03); rng=np.random.default_rng(f)
    c.ell((0,.05,.085),(.405,.375,.375),cols[0]); c.dig((0,-.33,-.075),(.285,.27,.31),k=.05)
    # locks fall from a parting on the crown, round the face and down the back
    L={3:.58,4:1.0,5:1.2}[f]; N=22
    for i in range(N):
        a=math.radians(-24+228*i/(N-1)); x,y=math.cos(a),math.sin(a); side=y<-.1; l=L*(rng.uniform(.85,1.1)) 
        cx=1 if abs(x)<1e-3 else x; w=rng.uniform(-.04,.04); wav=.05 if f>3 else .03
        p=[(x*.08,.02+y*.05,.44),(x*.32,.05+y*.29,.32),(x*.425,.05+y*.40,.05)]
        for j in range(1,5):
            t=j/4; o=.42+(.06 if f>3 else .13)*t+wav*math.sin(t*6.3+i*1.9); p.append((x*o+w*t,.07+max(y,-.12)*(.40+.10*t)+.05*t,.05-l*t))
        c.tube(p,[.05,.085,.088,.088,.085,.075,.02],cols[i%3],n=6)
    # swept fringe, kept above the eyes and tucked back at the temples
    fy=lambda x,k:-k*math.sqrt(1-min(.92,(x/.45)**2))
    for i in range(11):
        u=i/10; x3=-.41+.80*u; e=abs(x3-.02)/.42; z3=.235-.02*math.sin(i*2.3)-(.30*max(0,e-.62)/.38); x2=.10+(x3-.10)*.80; x1=.10+(x3-.10)*.42
        c.tube([(.10,-.08,.445),(x1,fy(x1,.33),.375),(x2,fy(x2,.385),.30-.05*e),(x3,fy(x3,.385),z3)],[.04,.058,.050,.010],cols[(i*2)%3],n=7)
    tag('hair'); c.build(mat('hair',vcol=True,rough=.32,coat=.4,sss=.05),.0095 if f<4 else .0115,smooth=1); tag()
def flower(M,r,col,m2='#ffd23f'):
    m=mat('petal'+col,col,.45,sss=.3,coat=.2)
    for i in range(5): a=2*math.pi*i/5; ball(M,(r*.62*math.cos(a),r*.62*math.sin(a),0),(r*.5,r*.36,r*.16),m,rot=(0,-18,math.degrees(a)),n=20)
    ball(M,(0,0,r*.08),(r*.3,r*.3,r*.2),mat('pollen',m2,.5),n=20)
def wings(M,sc,cols,f,glow=.5):
    m=mat('wingm',vcol=True,rough=.12,coat=1,alpha=.62 if f<5 else .74,emit=0,film=420); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=glow
    for l in list(m.node_tree.links):
        if l.to_socket.name=='Emission Strength': m.node_tree.links.remove(l)
    ve=mat('vein',cols[3],.3,emit=1.1)
    lobes=[(18,92,1.0,2),(-58,14,.68,2)] if f<4 else [(12,88,1.12,3),(-66,10,.84,3)]
    REG['wings']=tuple(M.translation)
    for s in(-1,1):
        tag('wing%d'%s); X=M@T((s*.05,0,0),(0,0,s*-20),sc)
        for k,(a0,a1,R,sca) in enumerate(lobes):
            def rad(u): 
                b=max(0,math.sin(math.pi*u))**.42*(.62+.55*math.sin(math.pi*(.18+.62*(u if k==0 else 1-u)))); return R*b*(1+(.035 if f>3 else .015)*math.sin(u*math.pi*2*(4+sca)))
            def P(u,v): a=math.radians(a0+(a1-a0)*u); r=rad(u)*v; return (s*r*math.cos(a),.05*k+.10*r*r+.02*math.sin(9*u)*v,r*math.sin(a))
            mixc=lambda a,b,t:tuple(p+(q-p)*t for p,q in zip(hexc(a),hexc(b)))
            def col(u,v):
                c=mixc(cols[0],cols[1],min(1,v*1.5)) if v<.66 else mixc(cols[1],cols[2],(v-.66)*3)
                if f>3:
                    for uu in(.3,.5,.7):
                        d=math.hypot((u-uu)*1.3,(v-.84)); 
                        if d<.055: c=hexc('#ffffff')
                return c
            grid(X,P,72,40,m,.006,col=col); tube([P(i/60,1) for i in range(61)],.012 if f>3 else .009,ve,X,n=1,k=8)
            for u in np.linspace(.14,.86,5 if f<4 else 7): tube([P(.5+(u-.5)*(.35+.65*v),v) for v in np.linspace(.02,.97,9)],[.011,.004],ve,X,n=2)
            if f>3:
                for u in np.linspace(.1,.9,9): ball(X,P(u,.93),.013,ve,n=12)
    tag()
def arm(c,s,sh,el,ha,r): REG['arm%d'%s]=(sh,el,ha); c.tube([sh,el,ha],[r*1.05,r*.9,r*.72],SK,k=.04); d=(Vector(ha)-Vector(el)).normalized(); p=Vector(ha)+d*r*.7; c.ell(p,(r*.95,r*.95,r*.95),SK,k=.03); return p
def wand(P,top,m,R,gemc,big=False):
    tag('wand' if not big else 'staff'); P,top=Vector(P),Vector(top); d=(top-P).normalized(); bot=P-d*(.16 if not big else P.z/d.z-.02); w=mat('wood','#ffd98a',.3,.6) if not big else mat('gold','#ffb81f',.2,1)
    cyl(I4,bot,top,.016 if not big else .024,w); g=mat('star'+gemc,gemc,.2,coat=1,emit=1.2); X=Matrix.Translation(top+d*R*.75)
    if m=='star': star(X@T((0,0,0),(0,0,-10)),R,R*.5,R*.5,g,b=.3); 
    else: ball(X,(0,0,0),R*.72,mat('orb'+gemc,gemc,.05,coat=1,emit=1.0)); torus(X,(0,0,0),R*.95,R*.09,w,rot=(75,20,0)); torus(X,(0,0,0),R*.95,R*.09,w,rot=(75,-70,0))
    if big:
        for i in range(3): torus(Matrix.Translation(top-d*(.05+.05*i))@frame(d),(0,0,0),.034-.006*i,.010,w)
    tag()
def bud():
    st=mat('stem','#3fae4a',.45,sss=.15,coat=.2); tube([(0,.02,0),(.05,.03,.25),(-.02,0,.52),(0,0,.74)],[.05,.04,.04,.06],st)
    for s,z in((-1,.24),(1,.34)):
        def lf(u,v): w=.15*math.sin(math.pi*min(1,u*1.0))**.8*(1-.25*u); q=(v-.5)*2; return (s*(.02+.58*u),-.06*u+q*w,z+.34*math.sin(u*1.9)*.8-.10*u+abs(q)*.07*math.sin(math.pi*u))
        grid(I4,lf,30,12,mat('leaf','#4cc552',.4,sss=.2,coat=.3),.018); tube([Vector(lf(u,.5))+Vector((0,0,.012)) for u in np.linspace(0,.96,8)],[.014,.004],mat('leafv','#a6ee8a',.5))
    c=Clay(k=.06); c.ell((0,0,1.06),(.33,.32,.36),SK); 
    for s in(-1,1): c.paint((s*.17,-.29,.98),(.07,.08,.045),'#ff8f8a',soft=.06)
    c.ell((0,-.315,1.02),(.028,.03,.024),SK,k=.03)
    c.ell((0,.05,1.13),(.345,.32,.33),'#e0559a',k=.02); c.dig((0,-.33,1.0),(.29,.25,.26),None,k=.02) if 0 else None
    for i in range(7): u=(i/6-.5)*2; c.tube([(.02,-.10,1.44),(.02+.15*u,-.27,1.35),(.02+.29*u,-.325+.16*u*u,1.215-.06*u*u+.02*math.sin(i*2.6))],[.045,.052,.008],('#e0559a','#f27ab4','#c43d82')[i%3],k=.02)
    c.build(mat('sk',vcol=True,rough=.42,sss=.25),.011)
    ln=mat('lash','#4a1c3a',.5); 
    for s in(-1,1):
        tube([(s*.07,-.312,1.085),(s*.135,-.305,1.055),(s*.205,-.262,1.085)],[.007,.013,.006],ln)
        for a in(.6,.85): x=.07+.135*a; tube([(s*x,-.31+.05*a*a*.6,1.062+.02*(a-.6)),(s*(x+.03),-.33+.04*a,1.035)],[.007,.002],ln)
    tube([(-.05,-.315,.935),(0,-.318,.918),(.05,-.315,.935)],[.006,.011,.006],mat('lip','#e0606c',.3))
    pc=lambda u,v:('#ff5fae','#ff7cc0','#ffa3d6','#ffd0ea')[min(3,int(u*4))]
    pm=mat('petalv',vcol=True,rough=.42,sss=.35,coat=.25)
    def petal(a,w,h,r0,tip,op,z0):
        def fn(u,v):
            q=(v-.5)*2; ww=w*math.sin(math.pi*(.12+.80*u)); th=a+q*ww; r=(r0*math.sin(math.pi*(.10+.62*u)))*(1+op*u*u); z=z0+h*u-.05*q*q*u
            r=r+ .02*abs(q)*u; 
            if u>.8: r*=1-tip*((u-.8)/.2)**2
            return (r*math.sin(th),-r*math.cos(th),z)
        g=[hexc(x) for x in('#d62d84','#ff62b0','#ff9ad2','#ffd3ec')]
        o=grid(I4,fn,36,18,pm,.022,col=lambda u,v:(lambda k,i:tuple(a+(b-a)*(k-i) for a,b in zip(g[i],g[i+1])))(u*2.999,int(u*2.999)))
    for i in range(6): petal(math.radians(60*i+30) if i not in(0,5) else math.radians(48 if i==0 else -48),.62,.92 if i not in(0,5) else .62,.46,.40 if i not in (0,5) else .1,.0 if i not in(0,5) else .22,.66)
    for i in range(3): petal(math.radians(120*i),.72,.30 if i==0 else .52,.46,.0,.30,.64)
    petal(math.radians(180),.80,1.02,.42,.45,0,.66)
    for i in range(6):
        a=2*math.pi*i/6; tube([(0,0,.70),(.26*math.sin(a),-.26*math.cos(a),.72),(.42*math.sin(a),-.42*math.cos(a),.62)],[.06,.045,.006],st)
    tag()
    for x,y,z in((.30,-.30,1.33),(-.36,-.12,1.42),(.44,-.1,.86)): ball(I4,(x,y,z),.022,mat('dew','#ffffff',.02,coat=1,emit=.3),n=20)
    sparkles(2,14,.85,.3,1.8)
def baby():
    H=T((0,-.05,1.14),(2,0,0),1.16); c=Clay(k=.06); headskin(c,H); c.ell((0,.02,.56),(.21,.19,.24),SK); c.tube([(0,0,.7),(0,-.02,.9)],[.10,.10],SK)
    P=[]
    for s in(-1,1):
        P.append(arm(c,s,(s*.17,-.02,.68),(s*.32,-.10,.62),(s*.37,-.20,.74 if s>0 else .60),.075))
        c.tube([(s*.11,-.02,.40),(s*.14,-.06,.22),(s*.14,-.06,.10)],[.10,.085,.07],SK); c.ell((s*.145,-.12,.06),(.075,.12,.058),SK,k=.05)
    c.build(mat('sk',vcol=True,rough=.42,sss=.25),.0115); face(H,2)
    cl=mat('skirt','#ff6fb5',.5,sss=.3,sheen=.4); c2=mat('skirt2','#ffa6d4',.5,sss=.3,sheen=.4)
    lathe(I4,[(.165,.76),(.20,.66),(.215,.56),(.20,.50)],cl,solid=.03)
    for k,(m,z,L,o) in enumerate(((c2,.54,.30,0),(cl,.56,.23,.5))):
        for i in range(8):
            a=2*math.pi*(i+o)/8
            def fn(u,v): q=(v-.5)*2; w=.44*math.sin(math.pi*(.25+.62*u)); r=.19+.24*u**.8-.02*k; th=a+q*w; return (r*math.sin(th),-r*math.cos(th),z-L*u+.05*q*q*u+.02)
            grid(I4,fn,16,12,m,.02)
    for i in range(7): a=2*math.pi*i/7; ball(I4,(.18*math.sin(a),-.18*math.cos(a),.775),(.05,.05,.035),mat('leafc','#7ddc6a',.5,sss=.2),n=20)
    # wispy hair with a sprout, and a flower
    h=Clay(H,k=.03); h.ell((0,.05,.08),(.385,.36,.355),'#c07a45'); h.dig((0,-.34,-.06),(.33,.29,.33),k=.05)
    for i in range(9): u=(i/8-.5)*2; h.tube([(.02,-.08,.43),(.02+.12*u,-.27,.36),(.02+.26*u,-.345+.12*u*u,.245-.07*u*u+.03*math.sin(i*2.6))],[.045,.05,.006],('#c07a45','#d99a5f','#a8652f')[i%3])
    h.tube([(0,0,.40),(.03,-.02,.52),(.12,-.05,.56),(.14,-.06,.49)],[.05,.04,.025,.006],'#d99a5f'); h.build(mat('hair',vcol=True,rough=.35,coat=.3),.010)
    flower(H@T((-.27,-.19,.32),(52,-30,0)),.10,'#ff8fd0'); wings(T((0,.20,.72)),.62,('#ffffff','#bff0ff','#8fd8ff','#e8fbff'),2); sparkles(3,10,.8,.4,1.7)
def young():
    H=T((0,-.06,1.50),(1,0,-2),1.06); c=Clay(k=.05); headskin(c,H); c.ell((0,.02,.94),(.155,.125,.20),SK); c.tube([(0,0,1.02),(0,-.02,1.22)],[.065,.07],SK)
    P1=arm(c,1,(.15,0,1.04),(.32,-.08,.98),(.42,-.22,1.10),.052); arm(c,-1,(-.15,0,1.04),(-.33,.0,.92),(-.46,-.10,.82),.052)
    for s in(-1,1): c.tube([(s*.09,0,.66),(s*.10,-.01,.40),(s*.10,0,.12)],[.085,.066,.05],SK)
    c.build(mat('sk',vcol=True,rough=.42,sss=.25),.0105); face(H,3); hairdo(H,3)
    d1,d2,d3=[mat('dr'+x,x,.4,sheen=.6,coat=.15,sss=.1) for x in('#8a3df0','#b06bff','#ffd0f4')]
    lathe(I4,[(.135,1.075),(.165,1.02),(.16,.92),(.135,.83)],d1,solid=.03); torus(I4,(0,.0,.83),.142,.024,mat('gold','#ffb81f',.2,1))
    for k,(m,z1,R,p) in enumerate(((d3,.40,.46,0),(d2,.46,.42,.5),(d1,.54,.37,.2))):
        lathe(I4,[(.13+(R-.13)*(t**.75),.83-(.83-z1)*t) for t in np.linspace(0,1,22)],m,n=160,wave=lambda a,t,p=p:(1+.075*t*math.sin(11*a+p*6),-.05*t*math.cos(11*a+p*6)),solid=.014)
    rng=np.random.default_rng(1); 
    for i in range(26): a=rng.uniform(-1.9,1.9); t=rng.uniform(.25,.85); r=(.13+.24*t**.75)*1.09; star(T((r*math.sin(a),-r*math.cos(a),.83-.29*t),(-35,0,math.degrees(a))),.020,.009,.008,mat('spk','#fff2b0',.2,emit=1.5),4)
    for s in(-1,1): ball(I4,(s*.165,0,1.05),(.075,.08,.065),d2); sh=Clay(k=.03); sh.ell((s*.105,-.06,.055),(.068,.125,.055),'#8a3df0'); sh.tube([(s*.10,0,.08),(s*.10,0,.17)],[.06,.062],'#8a3df0'); sh.build(mat('shoe',vcol=True,rough=.25,coat=.8),.01); ball(I4,(s*.105,-.165,.105),.028,mat('gold','#ffb81f',.2,1),n=20)
    for i in range(7): a=math.radians(-75+25*i); flower(H@T((.40*math.sin(a),-.14-.10*math.cos(a),.36*math.cos(a)*1.0+.055+.0),(38,math.degrees(a)*.8,0)),.062,('#fff0fa','#ffe14d','#9fe8ff')[i%3])
    wand(P1,P1+Vector((.10,-.10,.34)),'star',.15,'#ffd82e'); wings(T((0,.17,1.06)),.80,('#ffffff','#c9d8ff','#a88cff','#f4eaff'),3); sparkles(5,12,.95,.5,2.0)
def lady(f):
    q=f==5; H=T((0,-.05,1.76),(1,0,0),.90); c=Clay(k=.05); headskin(c,H); c.ell((0,.02,1.28),(.165,.13,.17),SK); c.tube([(0,.01,1.36),(0,-.01,1.55)],[.062,.062],SK)
    P1=arm(c,1,(.17,0,1.36),(.36,-.06,1.18),(.50,-.24,1.26),.05); P2=arm(c,-1,(-.17,0,1.36),(-.38,-.03,1.20),(-.50,-.22,1.34),.05)
    for i in range(4): c.tube([P2,P2+Vector((-.03+.022*i,-.045,.045)),P2+Vector((-.055+.034*i,-.06,.095))],[.02,.017,.010],SK,k=.012)
    c.build(mat('sk',vcol=True,rough=.42,sss=.25),.0105); face(H,f); hairdo(H,f)
    a1,a2,a3=('#2f7df0','#58b4ff','#c4f0ff') if not q else ('#f0a81c','#ffd45a','#fff3c4'); d1,d2,d3=[mat('g'+x,x,.32,.25 if q else 0,sheen=.5,coat=.4) for x in(a1,a2,a3)]; g=mat('gold','#ffb81f',.2,1)
    lathe(I4,[(.15,1.40),(.180,1.33),(.172,1.22),(.135,1.09),(.14,1.04)],d1,solid=.03,n=80); torus(I4,(0,0,1.075),.145,.022,g); torus(I4,(0,0,1.40),.153,.016,g)
    for s in(-1,1): ball(I4,(s*.185,0,1.36),(.075,.08,.07),d2); 
    # gown: three layers of deep folds, the front one open
    for m,z1,R,w,ph in((d3,.02,.60,.06,0),(d2,.12,.545,.075,1.0)):
        lathe(I4,[(.13+(R-.13)*(t**.8+.10*math.sin(math.pi*t)),1.07-(1.07-z1)*t) for t in np.linspace(0,1,40)],m,n=240,wave=lambda a,t,w=w,ph=ph:(1+w*t*math.sin(13*a+ph)+.02*t*math.sin(29*a),-.03*t*math.cos(13*a+ph)),solid=.014)
    def over(u,v): a=.50+(2*math.pi-1.0)*u; t=v; R=.13+.45*(t**.75+.12*math.sin(math.pi*t)); R*=1+.07*t*math.sin(12*a+2); return (R*math.sin(a),-R*math.cos(a),1.07-.80*t-.03*t*math.cos(12*a+2))
    grid(I4,over,220,36,d1,.016); tube([over(0,v) for v in np.linspace(0,1,12)]+[over(u,1) for u in np.linspace(.004,.996,150)]+[over(1,v) for v in np.linspace(1,0,12)],.013,g,n=1,k=8)
    rng=np.random.default_rng(1); 
    for i in range(46): a=rng.uniform(-1.8,1.8); t=rng.uniform(.2,.93); R=(.13+.415*(t**.8+.10*math.sin(math.pi*t)))*1.085; star(T((R*math.sin(a),-R*math.cos(a),1.07-.95*t),(-25,0,math.degrees(a))),.021,.008,.008,mat('spk','#fff6c8',.2,emit=1.6),4)
    gem='#25d8ff' if not q else '#ff3fae'; ball(I4,(0,-.155,1.335),(.036,.024,.044),mat('gem'+gem,gem,.05,coat=1,emit=.5)); torus(I4,(0,-.150,1.335),.043,.009,g,rot=(90,0,0)); ball(I4,(0,-.165,1.07),(.045,.03,.045),mat('gem'+gem,gem))
    if not q:
        tube([(-.345,-.13,.24),(-.20,-.335,.275),(0,-.392,.27),(.20,-.335,.275),(.345,-.13,.24)],.014,g,H)
        ball(H,(0,-.402,.30),(.04,.025,.052),mat('gem'+gem,gem)); 
        for s in(-1,1): ball(H,(s*.12,-.378,.292),.024,mat('pearl','#ffffff',.15,coat=1),n=20); ball(H,(s*.22,-.325,.29),.020,mat('pearl','#ffffff'),n=20)
        wand(P1,(.52,-.27,1.86),'star',.17,'#ffd82e',True); wings(T((0,.18,1.28)),1.0,('#ffffff','#9fe4ff','#8a6bff','#eafcff'),4)
    else:
        crown(H,(0,.02,.40),.215,.27,gem='#ff3fae',rot=(-6,0,0)); cm=mat('robe','#8a2be2',.5,sheen=.8)
        tag('cape')
        def cape(u,v): a=(u-.5)*2; w=.20+.58*v; x=a*w; return (x,.20+.34*v+.05*v*math.sin(a*12)-.16*abs(a)**3*(1-v),1.40-1.37*v)
        grid(I4,cape,110,40,cm,.018); tube([cape(i/60,1) for i in range(61)],.03,mat('trim','#fff6e8',.8,sheen=1),n=1); tag()
        for s in(-1,1): ball(I4,(s*.17,-.09,1.39),(.04,.03,.04),g)
        wand(P1,(.52,-.27,1.90),'orb',.17,'#ff5fc8',True); wings(T((0,.18,1.30)),1.08,('#fff6d8','#ffb0ee','#c45cff','#fff0c0'),5,.6)
    sparkles(7,16,1.1,.4,2.4)
def make(f): {1:bud,2:baby,3:young}.get(f,lambda:lady(f))()
if __name__=='__main__':
    f=int(sys.argv[1]); reset(); make(f); render(f'out/fairy{f}.png',yaw=[8,16,16,14,12][f-1],span=2.5 if f<4 else 2.75 if f<5 else 2.95,cz=1.08 if f<4 else 1.22 if f<5 else 1.3,size=int(sys.argv[2]),samples=int(sys.argv[3]))

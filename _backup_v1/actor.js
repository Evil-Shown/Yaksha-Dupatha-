// Stylized, articulated island hero. Requires Three.js r160 exposed as global T.
function human(color = 0x994422) {
  const g = new T.Group();
  g.name = 'Yaksha hero';
  const mats = {
    skin: new T.MeshStandardMaterial({ color, roughness: 0.82 }),
    cloth: new T.MeshStandardMaterial({ color: 0x9c2923, roughness: 0.9 }),
    cloth2: new T.MeshStandardMaterial({ color: 0xd39b35, roughness: 0.8 }),
    dark: new T.MeshStandardMaterial({ color: 0x211714, roughness: 0.86 }),
    hair: new T.MeshStandardMaterial({ color: 0x171311, roughness: 0.97 }),
    gold: new T.MeshStandardMaterial({ color: 0xc99538, metalness: 0.68, roughness: 0.3 }),
    ivory: new T.MeshStandardMaterial({ color: 0xf0d9a8, roughness: 0.48 }),
    wood: new T.MeshStandardMaterial({ color: 0x66401f, roughness: 0.86 }),
    flame: new T.MeshBasicMaterial({ color: 0xff8128 }),
    flameCore: new T.MeshBasicMaterial({ color: 0xffe99a })
  };
  const sph = new T.SphereGeometry(1, 12, 9);
  const cyl = (a,b,r1,r2,seg=10) => new T.CylinderGeometry(r1,r2,b,seg);
  function ell(parent, mat, p, s, geo=sph) {
    const m = new T.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function link(parent, mat, a, b, r1, r2) {
    const d = new T.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const m = new T.Mesh(cyl(0, d.length(), r1, r2), mat);
    m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), d.normalize());
    m.castShadow = true; parent.add(m); return m;
  }
  // Wrapped lower cloth, belt and chest sash.
  ell(g,mats.dark,[0,.7,0],[.24,.22,.17]);
  ell(g,mats.cloth,[0,.68,0],[.27,.21,.19]);
  ell(g,mats.cloth2,[0,.82,0],[.33,.075,.22]);
  for (let i=0;i<5;i++) {
    const x=(i-2)*.105;
    ell(g,i%2?mats.cloth2:mats.cloth,[x,.67,.15],[.053,.19,.035]);
  }
  ell(g,mats.skin,[0,1.08,0],[.268,.34,.165]);
  // Diagonal ceremonial sash over torso.
  const sash=ell(g,mats.cloth2,[-.01,1.11,.13],[.055,.34,.045]); sash.rotation.z=-.43;
  const edge=ell(g,mats.cloth,[.04,1.1,.155],[.016,.34,.012]); edge.rotation.z=-.43;
  ell(g,mats.gold,[0,.825,.218],[.17,.045,.035]);
  ell(g,mats.gold,[0,.825,.25],[.045,.045,.018]);
  const mantle=new T.Mesh(new T.CylinderGeometry(.206,.31,.66,16,1,true),mats.cloth)
  mantle.scale.z=.69;mantle.position.set(0,1.058,0);g.add(mantle)
  for(let i=0;i<4;i++)ell(g,i===0?mats.gold:mats.cloth,[0,1.34-i*.032,0],[.29+i*.008,.055,.19])
  ell(g,mats.dark,[0,1.61,.083],[.178,.18,.108])
  ell(g,mats.cloth2,[0,1.12,.182],[.048,.342,.022]).rotation.z=-.65
  // Neck and expressive head, looking toward local -Z.
  ell(g,mats.skin,[0,1.43,0],[.075,.105,.075]);
  ell(g,mats.skin,[0,1.59,0],[.17,.22,.145]);
  ell(g,mats.hair,[0,1.73,.012],[.178,.12,.15]);
  ell(g,mats.hair,[-.12,1.61,.005],[.06,.15,.14]);
  ell(g,mats.hair,[.12,1.61,.005],[.06,.15,.14]);
  ell(g,mats.hair,[.045,1.83,.015],[.085,.09,.085]); // tied topknot
  ell(g,mats.gold,[0,1.49,-.01],[.18,.035,.15]); // brow circlet
  for(const x of [-.067,.067]) {
    ell(g,mats.ivory,[x,1.61,-.137],[.027,.018,.012]);
    ell(g,mats.dark,[x,1.61,-.147],[.009,.012,.006]);
  }
  ell(g,mats.skin,[0,1.55,-.14],[.032,.058,.025]);
  ell(g,mats.dark,[0,1.495,-.125],[.075,.018,.026]);
  // Ear hoops and necklace beads.
  for(const x of [-.174,.174]) ell(g,mats.gold,[x,1.55,0],[.025,.045,.018]);
  ell(g,mats.gold,[0,1.29,.13],[.11,.055,.028]);
  for(let i=0;i<7;i++) { const a=Math.PI*(.12+i*.127); ell(g,mats.ivory,[Math.cos(a)*.095,1.29-Math.sin(a)*.045,.15],[.012,.012,.012]); }
  // Articulated arms: shoulder pivots; elbow and wrist follow each arm.
  const arms=[];
  for(const side of [-1,1]) {
    const shoulder=new T.Group(); shoulder.position.set(side*.195,1.29,0); g.add(shoulder);
    ell(shoulder,mats.skin,[side*.048,-.04,0],[.125,.16,.13]);
    const upper=ell(shoulder,mats.skin,[side*.078,-.18,0],[.085,.21,.085]);
    const elbow=new T.Group(); elbow.position.set(side*.078,-.34,0); shoulder.add(elbow);
    ell(elbow,mats.skin,[0,-.17,0],[.068,.19,.07]);
    ell(elbow,mats.gold,[0,-.045,0],[.085,.04,.085]);
    const wrist=new T.Group(); wrist.position.set(0,-.30,-.005); elbow.add(wrist);
    ell(wrist,mats.skin,[0,-.045,-.015],[.07,.085,.055]);
    for(let f=0;f<4;f++) ell(wrist,mats.skin,[-.042+f*.028,-.112,-.045],[.014,.045,.018]);
    ell(wrist,mats.skin,[side*.065,-.05,-.045],[.018,.045,.018]).rotation.z=-side*.55;
    arms.push({side,shoulder,elbow,wrist});
  }
  // Legs swing from the hips, with separately articulated knees.
  const legs=[];
  for(const side of [-1,1]) {
    const hip=new T.Group(); hip.position.set(side*.115,.735,0); g.add(hip);
    ell(hip,mats.skin,[0,-.13,0],[.115,.22,.12]);
    const knee=new T.Group(); knee.position.set(0,-.32,0); hip.add(knee);
    ell(knee,mats.skin,[0,-.16,0],[.075,.2,.08]);
    ell(knee,mats.gold,[0,-.025,0],[.085,.04,.085]);
    ell(knee,mats.skin,[0,-.34,-.055],[.085,.07,.15]);
    ell(knee,mats.dark,[0,-.365,-.13],[.09,.035,.105]);
    legs.push({side,hip,knee});
  }
  // Right hand prop: a long wooden spear, or a lit resin torch.
  const prop=new T.Group(); prop.position.set(0,-.1,-.04); arms[1].wrist.add(prop);
  const shaft=new T.Mesh(cyl(0,1.05,.023,.027,8),mats.wood); shaft.position.y=.42; shaft.castShadow=true; prop.add(shaft);
  const tip=new T.Mesh(cyl(0,.29,.008,.055,7),mats.ivory); tip.position.y=1.08; tip.castShadow=true; prop.add(tip);
  const torchHead=new T.Group(); torchHead.position.y=.96; prop.add(torchHead);
  ell(torchHead,mats.wood,[0,.05,0],[.065,.11,.065]);
  const flame=ell(torchHead,mats.flame,[0,.19,0],[.07,.16,.065],new T.ConeGeometry(.075,.28,8)); flame.position.y=.22;
  const core=ell(torchHead,mats.flameCore,[0,.18,-.006],[.034,.085,.035],new T.ConeGeometry(.04,.17,7)); core.position.y=.23;
  // A second ornament detail on each upper arm.
  for(const a of arms) ell(a.shoulder,mats.gold,[a.side*.15,-.23,0],[.09,.035,.09]);
  g.userData.pose = function(timeSeconds, movingBoolean, attackProgress0to1, torchBoolean) {
    const t=timeSeconds||0, move=!!movingBoolean, attack=Math.max(0,Math.min(1,attackProgress0to1||0));
    const walk=move ? Math.sin(t*8) : 0, breath=Math.sin(t*2.1)*.012;
    
    
    for(const l of legs) { l.hip.rotation.x=walk*l.side*.52-attack*.08; l.knee.rotation.x=Math.max(0,walk*l.side)*.72; }
    for(const a of arms) { a.shoulder.rotation.x=walk*a.side*.28; a.shoulder.rotation.z=a.side*(.04+attack*.16); a.elbow.rotation.x=-.18; }
    // Prop arm thrusts forward during attack and lifts in a guarded walk.
    arms[1].shoulder.rotation.x= .42+attack*1.1+(move?Math.sin(t*8+Math.PI)*.12:0);
    arms[1].elbow.rotation.x= .83-attack*.55;
    arms[0].shoulder.rotation.x= .1+attack*.45+(move?Math.sin(t*8)*.16:0);
    arms[0].elbow.rotation.x= .35;
    prop.rotation.x=-1.5-attack*.65;
    tip.visible=!torchBoolean; torchHead.visible=!!torchBoolean;
    flame.scale.y=1.55+Math.sin(t*17)*.15; flame.scale.x=.9+Math.sin(t*13+1)*.12;
    core.scale.y=1.4+Math.sin(t*19)*.12;
  };
  return g;
}


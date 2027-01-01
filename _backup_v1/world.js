function landscape() {
  const rand = (() => { let s = 197719; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const mats = new Map(), batches = new Map();
  function material(color, extra) { const k = color + JSON.stringify(extra || {}); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({color, roughness: .92, ...extra})); return mats.get(k); }
  function instance(key, geometry, color, x,y,z, sx,sy,sz, ry=0, rx=0, rz=0, extra) {
    const id = key + ':' + color + ':' + JSON.stringify(extra || {});
    if (!batches.has(id)) batches.set(id, {geometry, material: material(color, extra), matrices: []});
    const m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)), p = new T.Vector3(x,y,z), s = new T.Vector3(sx,sy,sz);
    m.compose(p,q,s); batches.get(id).matrices.push(m);
  }
  const box = new T.BoxGeometry(1,1,1), cone = new T.ConeGeometry(1,1,5), cylinder = new T.CylinderGeometry(1,1,1,7), rock = new T.DodecahedronGeometry(1,0), leaf = new T.ConeGeometry(1,1,4);
  function b(x,y,z,w,h,d,c,ry=0) { instance('box',box,c,x,y,z,w,h,d,ry); }
  function trunk(x,y,z,r,h,c,rz=0) { instance('cyl',cylinder,c,x,y,z,r,h,r,0,0,rz); }
  // Broad grassy earth, with a warm, well-trodden village clearing.
  b(0,-.25,0,130,.5,130,0x68884a);
  b(0,.012,7,38,.035,48,0x9b995e);
  b(0,.04,12,4.5,.04,47,0xb49d72);
  b(0,.045,-13,36,.04,3.4,0xb49d72);
  b(14,.047,-7,3.1,.04,17,0xb49d72);
  b(-14,.047,-7,3.1,.04,17,0xb49d72);
  // The eastern river is inset visually into the green banks.
  b(32,.025,0,9,.08,130,0x397c78);
  b(26.9,.035,0,1.3,.08,130,0xc4ad7d);
  b(37.1,.035,0,1.3,.08,130,0xc4ad7d);
  for(let z=-58;z<60;z+=7) { b(30+rand()*5,.075,z,1.1+rand()*2,.015,.06,0x95c5b4,.08); }
  // Wooden footbridge and handrails.
  b(32,.42,-20,13,.3,3.6,0x765038);
  for(let x=26;x<=38;x+=.65) b(x,.61,-20,.53,.10,3.55,0xaa8054);
  for(const z of [-21.65,-18.35]) {
    for(const x of [26,29,32,35,38]) b(x,1.05,z,.15,1.2,.15,0x62452e);
    b(32,1.6,z,12.3,.12,.12,0x765038);
  }
  b(22,.05,-20,9,.04,2.7,0xb49d72);
  // Four small wattle-and-daub homes; the central house is supplied by the caller.
  function hut(x,z,flip) {
    b(x,1.45,z,7,2.9,6.2,0xc6ac7d);
    b(x,.18,z,7.5,.36,6.7,0x8b7959);
    // Roof has two pitched planes, deep eaves and a ridge.
    // Upper roof geometry uses rotation around its long axis.
    instance('box',box,0x80603c,x-1.95,3.55,z,4.6,.22,7.3,0,0,.48);
    instance('box',box,0x80603c,x+1.95,3.55,z,4.6,.22,7.3,0,0,-.48);
    b(x,4.63,z,.2,.2,7.45,0x563c29);
    for(let dz=-3.3;dz<=3.3;dz+=.55) {
      instance('box',box,0xa58554,x-1.95,3.69,z+dz,4.6,.035,.035,0,0,.48);
      instance('box',box,0xa58554,x+1.95,3.69,z+dz,4.6,.035,.035,0,0,-.48);
    }
    const front=z+3.12;
    b(x,1.02,front+.02,1.45,2.05,.08,0x473527);
    b(x-2.4,1.8,front+.04,1.1,.8,.08,0x55402d);
    b(x-2.4,1.8,front+.1,.08,.85,.1,0xb6996f);
    for(const dx of [-3.4,3.4]) b(x+dx,1.5,front+.08,.14,3,.14,0x705037);
    obstacles.push([x,z,4.7]);
  }
  hut(-14,0); hut(14,0); hut(-14,-14); hut(14,-14);
  // A grove of palms and broadleaf trees with gently varied silhouettes.
  function palm(x,z,scale) {
    const h=(6+rand()*3)*scale, lean=(rand()-.5)*.16, crownX=x-Math.sin(lean)*h*.5;
    trunk(x,h/2,z,.22*scale,h,0x806748,lean);
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3+rand()*.25, length=(2.9+rand())*scale;
      instance('leaf',leaf,j%2?0x376d39:0x497f3d,crownX+Math.sin(a)*length*.4,h+.1*scale,z+Math.cos(a)*length*.4,.48*scale,length,.16*scale,a,Math.PI/2-.23,0);
    }
    obstacles.push([x,z,.65*scale]);
  }
  function tree(x,z,scale) {
    const h=3.5*scale; trunk(x,h/2,z,.3*scale,h,0x6c543b);
    for(let j=0;j<5;j++) { const a=j*2.4; instance('rock',rock,j%2?0x3c703c:0x4c8045,x+Math.cos(a)*1.1*scale,h+(j%2)*.5*scale,z+Math.sin(a)*1.1*scale,1.5*scale,1.25*scale,1.4*scale); }
    obstacles.push([x,z,.8*scale]);
  }
  for(let i=0;i<115;i++) {
    const x=(rand()-.5)*115,z=(rand()-.5)*115;
    if(Math.abs(x)<21 && z>-25 && z<35 || Math.abs(x-32)<7 || Math.abs(z+20)<3 && x>19 && x<40 || Math.abs(x)<4 && z>25) continue;
    if(rand()<.72) palm(x,z,.75+rand()*.5); else tree(x,z,.8+rand()*.55);
  }
  // Low plants, stones, and small flowers break up the flat terrain.
  for(let i=0;i<780;i++) {
    const x=(rand()-.5)*116,z=(rand()-.5)*116;
    if(Math.abs(x-32)<6 || Math.abs(x)<3 && z>-24 && z<35 || Math.abs(x)<19 && Math.abs(z)<20 || Math.abs(z+20)<2 && x>0 && x<40) continue;
    if(rand()<.18) instance('rock',rock,rand()<.5?0x817d66:0x99927a,x,.12,z,.15+rand()*.35,.1+rand()*.2,.2+rand()*.3,rand()*6);
    else {
      const c=rand()<.5?0x547e3b:0x76974a, h=.18+rand()*.45;
      instance('leaf',leaf,c,x,h/2,z,.12,h,.12,rand()*6);
      if(rand()<.08) instance('rock',rock,0xe4bd57,x,h,z,.07,.07,.07);
    }
  }
  // Distant blue-green mountain silhouettes frame the village.
  for(let i=0;i<14;i++) {
    const x=-92+i*14+(rand()-.5)*6, h=15+rand()*18;
    instance('cone',cone,i%2?0x718b76:0x829784,x,h/2-2,-78,18+rand()*9,h,15+rand()*7,rand());
  }
  // Layered undergrowth and leaf litter along the old road.
  for(let side of [-1,1]){
    for(let j=0;j<8;j++){
      let z=10+j*3.6,x=side*(4.6+rand()*4)
      if(j%3===0)palm(x,z,1.1)
      else tree(x,z,.9+rand()*.55)
    }
    for(let i=0;i<2400;i++){
      const z=6+rand()*32,x=side*(1.7+rand()**2*10+.45*Math.sin(z))
      const h=.12+rand()*.55
      instance('leaf',leaf,[0x485c27,0x768339,0x305339,0x939348][i%4],x,.06+h*.36,z,.068,h,.035,rand()*6,.2+rand()*.8)
      if(i%4===0)instance('rock',rock,i%8?0x684028:0xbb8951,side*rand()*2.6,.065,z,.025+rand()*.09,.012,.04,rand()*6)
    }
  }
  const soil=document.createElement('canvas')
  soil.width=soil.height=512
  const brush=soil.getContext('2d')
  brush.fillStyle='#e0dacc';brush.fillRect(0,0,512,512)
  for(let i=0;i<22000;i++){
    const r=i<800?rand()*30:rand()*2
    brush.fillStyle=i%2?'rgba(64,42,24,.09)':'rgba(255,255,246,.15)'
    brush.beginPath();brush.ellipse(rand()*512,rand()*512,r,r*.6,rand()*6,0,7);brush.fill()
  }
  const grain=new T.CanvasTexture(soil)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  for (const {geometry, material: mat, matrices} of batches.values()) {
    if([0x68884a,0x9b995e,0xb49d72,0x80603c,0xc6ac7d].includes(mat.color.getHex())){
      mat.map=grain
      mat.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
          vec3 surface=(instanceMatrix*vec4(position,1.)).xyz;
          vMapUv=(surface.xz+surface.y*vec2(.63,.85))*.24;`)
      }
    }
    const mesh = new T.InstancedMesh(geometry, mat, matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m)); mesh.instanceMatrix.needsUpdate=true;
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  }
}


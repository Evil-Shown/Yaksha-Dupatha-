
let dash=0,rest=0,flare=0,embers=[],evade=new THREE.Vector3()
function maskEnemy(a){
 a.warning=new T.Mesh(new T.RingGeometry(.52,.58,40),new T.MeshBasicMaterial({color:0xff421a,transparent:true}))
 a.warning.rotation.x=-Math.PI/2;a.warning.position.y=.03;a.add(a.warning)
 a.scale.set(1.15,1.14,1.15)
 a.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial)o.material.color.setHex(0x201427)})
 for(let side of [-1,1]){
  let horn=new T.Mesh(new T.ConeGeometry(.077,.42,7),new T.MeshStandardMaterial({color:0xf0bf89}))
  horn.position.set(.095*side,1.827,0);horn.rotation.z=-side*.53;a.add(horn)
  let eye=new T.Mesh(new T.SphereGeometry(.019),new T.MeshBasicMaterial({color:0xff3311}))
  eye.position.set(.036*side,1.61,-.105);a.add(eye)
 }
}
function burst(pos){
 for(let i=0;i<17;i++){
  let spark=new T.Mesh(new T.OctahedronGeometry(.045),mark.material)
  spark.position.copy(pos);spark.position.y+=1;scene.add(spark)
  spark.v=new T.Vector3(Math.random()*6-3,Math.random()*5,Math.random()*6-3)
  spark.life=.25+Math.random()*.5;embers.push(spark)
 }
}
function battle(dt,t,dir){
 for(let a of foes){
  let close=p.distanceTo(a.position)<2.5
  a.warning.visible=close&&a.cool<.5
  a.warning.material.opacity=.7+.3*Math.sin(20*t)
  a.rotation.x=a.cool>1.65?.35:0
 }
 rest-=dt;flare-=dt;dash-=dt
 if(keys.q&&rest<=0){keys.q=false;
  rest=1.1;dash=.24;evade.copy(dir).normalize()
  if(!evade.lengthSq())evade.set(0,0,1).applyAxisAngle(axis,yaw)
  cue(104,.19)
 }
 if(dash>0){
  const dest=p.clone().addScaledVector(evade,dt*10)
  if(!blocked(dest.x,dest.z))p.copy(dest)
 }
 if(keys.f&&flare<=0&&foes.length){
  flare=6;burst(p);cue(66,.66,.3)
  for(let a of foes)if(a.position.distanceTo(p)<6){
   burst(a.position);a.life--;a.cool=2.7
   let d=a.position.clone().sub(p).normalize()
   for(let j=0;j<14;j++)if(!blocked(a.position.x+d.x*.17,a.position.z+d.z*.17))a.position.addScaledVector(d,.17)
   if(a.life<=0)scene.remove(a)
  }
  foes=foes.filter(a=>a.life>0)
 }
 for(let s of embers){s.v.y-=10*dt;s.position.addScaledVector(s.v,dt);s.life-=dt;if(s.life<=0){scene.remove(s);s.geometry.dispose()}}
 embers=embers.filter(s=>s.life>0)
 if(foes.length){
  let closest=foes.reduce((a,b)=>a.position.distanceTo(p)<b.position.distanceTo(p)?a:b)
  if(closest.position.distanceTo(p)<3&&keys[' '])facing=Math.atan2(p.x-closest.position.x,p.z-closest.position.z)
  hint.textContent='Click to strike   /   Q dodge   /   F flare '+(flare>0?Math.ceil(flare)+'s':'')
 }
}


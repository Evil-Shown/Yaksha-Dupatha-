
const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.06,210),renderer=new T.WebGLRenderer({antialias:true}),obstacles=[],V=T.Vector3;
document.body.prepend(renderer.domElement)
onresize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize()
function mesh(g,x,y,z,c){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);scene.add(m);return m}
function block(x,y,z,w,h,d,c){return mesh(new T.BoxGeometry(w,h,d),x,y,z,c)}
function cyl(x,y,z,a,b,h,c,n=9){return mesh(new T.CylinderGeometry(a,b,h,n),x,y,z,c)}
const names=['','The torch','The house','The first day','The first neighbour','The village grows','The first shrine','The forest has eyes','Water and stone','The first army','The healer’s secret','War of the shards','The fifth oath']
const missions=[]
function add(c,x,z,label,line,type='',hold=.35){missions.push({c,x,z,label,line,type,hold})}
add(1,0,22,'Find the clay elephant','Seya’s elephant. One broken leg. I know these thumbprints.','toy')
add(1,0,14,'Survive the ambush','“Come into the trees…” A yakka can borrow a voice.','fight')
add(1,0,4,'Enter the only standing door','I push the door shut. Three knocks. Then footsteps.','door')
for(let [i,[x,z]] of [[-3,3],[-3,-3],[3,-3],[3,3]].entries())add(2,x,z,'Light candle '+(i+1)+' / 4',['A child’s mat.','A loom left threaded.','Four hands carved around one stone.','Rice gone black. They left during supper.'][i],'wax')
add(2,0,1,'Sweep the floor','A little less of the dark.','dust',2)
add(2,-3,0,'Clear the leaves','A healer’s notebook. Someone tore out the last pages.','dust',2)
add(2,3,0,'Stack firewood','Enough wood for one night.','wood',2)
add(2,0,-3,'Light the hearth','I will make this place hold.','fire')
add(2,-3,2,'Sleep','In my dream a great stone cracks.','sleep',3)
add(3,6,8,'Gather fruit','Level 2 · One more task slot.','fruit')
add(3,11,5,'Collect firewood','Claw marks higher than my head.','wood')
add(3,8,-5,'Draw water','The tank is cracked.','well')
for(let [x,z,l] of [[-4,0,'Close west shutters'],[4,0,'Close east shutters'],[2,2,'Fill the jar'],[0,4,'Bar the door']])add(3,x,z,l,'The house is ready.','seal',2)
add(4,9,-6,'Lift the fallen beam','“Gurunnanse,” he says. “I used to heal people here.”','npc',2)
add(4,6,-8,'Bind the healer’s wounds','He sees the four hands in my notebook and falls silent.','fruit',2)
add(5,-9,7,'Welcome the family','Their little one watches the smoke.','npc')
add(5,-10,-6,'Recruit the hunter','His laugh carries across the empty fields.','npc')
add(5,7,12,'Help the potter','She makes bowls with her thumbs.','npc')
add(5,-7,-10,'Plant rice with the family','The first green shoots.','farm',2)
add(6,0,-12,'Raise a shrine','Whose name will we call?','shrine',2)
add(6,0,-11,'Offer the first rice','Rain falls on our field alone. Seya is alive.','choice')
add(7,-13,-22,'Track Seya’s voice','A spear in one hand. A torch in the other.')
add(7,-23,-27,'Face Kuveni','“Your axes cut my grove. Will you protect what remains?”','queen')
add(7,-21,-25,'Bring Seya home','Seya takes my hand. “The trees are tired.”','child')
add(7,0,6,'Return with Seya','Our smoke is still rising.')
add(8,28,-20,'Meet the Naga King','“Grain for the river. Keep my water clean.”','naga')
add(8,23,-19,'Build the river temple','The waters recede. The village becomes a settlement.','temple',2)
add(9,9,14,'Train the village guard','The dead are coming down the road.','npc',2)
add(9,0,21,'Defend the gate','The hunter counts the survivors.','fight')
add(9,-6,18,'Call for help','Maha Sona offers his teeth. The Golden Mouth offers grain.','pact')
add(10,8,-6,'Confront Gurunnanse','“I broke the stone to save my daughter. She died anyway.”','npc')
add(10,0,2,'Find the torn page','The Hollow One wore my face. It took Seya.','page')
for(let [i,[x,z]] of [[-24,15],[22,11],[39,-20],[0,-34]].entries())add(11,x,z,'Recover the '+['human','yaksha','naga','deva'][i]+' shard','Another piece of the oath burns in my palm.','fight')
for(let [i,z] of [-37,-41,-46].entries())add(11,0,z,['Break the moat guard','Storm the stairs','Take the summit'][i],'One more light joins us.','fight')
add(12,0,-48,'Face the Hollow One','“Give me the shards. I will give you every life you lost.”','final')

landscape()
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const motes=new T.BufferGeometry()
const specks=[]
for(let i=0;i<1400;i++)specks.push(Math.random()*96-48,Math.random()*4,Math.random()*96-48)
motes.setAttribute('position',new T.Float32BufferAttribute(specks,3))
const insects=new T.Points(motes,new T.PointsMaterial({color:0xffdf7a,size:.045,transparent:true,opacity:.76}))
scene.add(insects)
const hero=human(),p=hero.position,light=new T.PointLight(0xff993b,22,10),sky=new T.HemisphereLight(0xffedd4,0x766679,1),sun=new T.DirectionalLight(0xffdaa2,2)
scene.add(hero,light,sky,sun);sun.position.set(-20,30,-15)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-42,right:42,top:48,bottom:-48,far:100})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.035
scene.background=new T.Color(0x243951);scene.fog=new T.FogExp2(0x243951,.045)
const roof=cyl(0,4.45,0,.65,8.4,3,0x885932,4);roof.rotation.y=Math.PI/4
const walls=[]
for(let i of [-1,1]){
walls.push(block(i*5,1.55,0,.25,3,10,0xbf905c),block(i*3,1.55,5,4,3,.25,0xb38351))
for(let j of [-1,1])block(i*4.8,1.65,j*4.8,.36,3.3,.36,0x503422)
}
walls.push(block(0,1.55,-5,10,3,.25,0xb38351))
const door=block(0,1.5,5,2,3,.22,0x63381f)
block(0,.07,0,10,.1,10,0x986a43)
for(let i=0;i<14;i++)block(-3,.17,1+i*.16,1.5,.08,.15,i%3?0xcfaa73:0x973b28)
for(let i=0;i<10;i++)block(-4+i*.18,1,-4,.08,1.8,.1,i%2?0xf3cb96:0x853523)
block(-3.15,1.95,-4,2,.15,.2,0x523820)
for(let i=0;i<12;i++)cyl(Math.cos(i*.524),.3,-3+Math.sin(i*.524),.3,.32,.4,0x554841)
const glow=new T.PointLight(0xff922f,0,11);glow.position.set(0,2,-2);scene.add(glow)
const mark=mesh(new T.OctahedronGeometry(.23),0,2,0,0xffcc65);mark.material=new T.MeshBasicMaterial({color:0xffdf89})
const ring=mesh(new T.RingGeometry(.88,.91,48),0,.19,0,0xffffff);ring.rotation.x=-Math.PI/2;ring.material=mark.material
const shadow=cyl(0,.1,0,.45,.45,.012,0x16121a,24);shadow.material.transparent=true;shadow.material.opacity=.47
for(let i=0;i<7;i++)cyl(0,-1.7,-36-i*2,4.6,5,3.6+i*.9,0x665b53)
function height(x,z){return Math.abs(x)<4.7&&z<-35?.1+.45*Math.min(6,Math.floor((-z-35)/2)):x>25.5&&x<38.5&&Math.abs(z+20)<1.8?.67:.13}
const props=missions.map(({x,z,type:k})=>{
let y=height(x,z),g=new T.Group();scene.add(g)
function put(m){g.add(m);return m}
if(['npc','queen','child','naga'].includes(k)){let a=put(human(k==='queen'?0x237652:0x496678));a.rotation.y=Math.PI;a.scale.setScalar(k==='child'?.65:1);a.userData.pose(0,false,0,false)}
else if(k==='wax'||k==='fire'){put(cyl(0,.25,0,.11,.14,.5,0xffe3ac));g.flame=put(cyl(0,.68,0,0,.13,.4,0xffae34));g.flame.material=mark.material;if(k==='fire')g.scale.setScalar(2)}
else if(k==='toy'){put(block(0,.26,0,.55,.36,.35,0xd47745));put(block(.3,.35,0,.3,.32,.38,0xde8950));put(block(.46,.22,0,.09,.34,.09,0xbd6038))}
else if(k==='temple'||k==='shrine'){for(let i=0;i<6;i++)put(cyl(0,.35+i*.64,0,2-i*.33,2.2-i*.33,.66,i%2?0xeec37c:0xd3b694,8))}
else if(k==='well')put(cyl(0,.45,0,1,1,.9,0x79746a))
else if(k==='farm'||k==='dust'||k==='fruit'||k==='wood'){for(let i=0;i<24;i++)put(block(Math.sin(i*17),.12,Math.cos(i*13),.16,k==='farm'?1:.16,k==='wood'?1:.25,k==='fruit'?0xe14621:k==='farm'?0x9abd42:0x684024))}
g.position.set(x,y,z);return g})
let idx=0,active=false,yaw=0,pitch=.23,zoom=4.1,keys={},timer=60,hold=0,hp=100,attack=0,foes=[],message='',ttl=0,choices=[],sound,drag=false,night=true,delay=0
const saveKey='yaksha4',saved=()=>{try{return JSON.parse(localStorage.getItem(saveKey))}catch{}}
resume.hidden=!saved()
function cue(f,d=.3,v=.05){if(!sound)return;let o=sound.createOscillator(),g=sound.createGain();o.frequency.value=f;o.type='triangle';o.connect(g);g.connect(sound.destination);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,sound.currentTime+d);o.start();o.stop(sound.currentTime+d)}
function tell(s){message=s;ttl=4}
function start(load){
captureMouse();sound??=new AudioContext();sound.resume()
let data=load&&saved();idx=data?.idx||0;choices=data?.choices||[];timer=data?.timer??60;p.fromArray(data?.pos||[0,.13,30]);menu.hidden=true;hud.hidden=false;active=true;setup();tell(idx?missions[idx-1].line:'Do not let it go out.');cue(85,2)}
function setup(){
let m=missions[idx];hold=0;door.visible=m.c===2;night=m.c<=2||m.c===9||m.c>=11
if(m.c===3&&timer<=0)night=true
props.forEach((g,i)=>{let k=missions[i].type;g.visible=['wax','fire','well'].includes(k)||(['farm','shrine','temple'].includes(k)?i<idx:i===idx||k==='npc'&&i<idx);if(g.flame)g.flame.visible=i<idx})
glow.intensity=Math.max(0,Math.min(4,idx-3))*3+(idx>=11?26:0)
for(let a of foes)scene.remove(a);foes=[]
if(m.type==='fight')for(let i=0;i<(m.c===1?2:choices.includes('guard')?2:3);i++){let a=human(0x302139);a.position.set(m.x+i-1,0,m.z+i*.7);a.life=m.c===1?2:3;a.cool=1;maskEnemy(a);scene.add(a);foes.push(a)}
chapter.textContent='Chapter '+m.c+'  /  '+names[m.c];goal.textContent=m.label
try{localStorage.setItem(saveKey,JSON.stringify({idx,choices,timer,pos:p.toArray()}))}catch{}
}
function panel(title,line,options){
active=false;document.exitPointerLock?.();keys={};drag=false;menu.hidden=false;menu.innerHTML='<b>YAKSHA DUPATA</b><h1>'+title+'</h1><p>'+line+'</p>'
for(let [name,fn] of options){let b=document.createElement('button');b.textContent=name;b.onclick=()=>{menu.hidden=true;active=true;fn();if(active)captureMouse()};menu.append(b)}}
function finish(title){panel(title,{ 'Oath renewed':'I join the stone and carry Seya home. We walked anyway.','Iron crown':'I keep the shards. The city grows rich. The forest falls silent.','Forest queen':'Kuveni takes us beneath the trees. The jungle reclaims the roads.','Hollow dawn':'I wake alone. There is mud in my mouth and a torch in my hand.'}[title],[['Play again',()=>location.reload()]])}
function advance(){
let m=missions[idx];keys.e=false;hold=0;cue(395);tell(m.line)
function next(c){if(c)choices.push(c);idx++;setup()}
function pick(title,a,b){panel(title,m.line,[a,b].map(([name,id])=>[name,()=>next(id)]))}
if(m.type==='choice')return pick('First offering',['Kalavela · guard','guard'],['Cittaraja · water','water'])
if(m.type==='queen')return pick('The sacred grove',['Promise protection','promise'],['Raise the spear','axe'])
if(m.type==='pact')return pick('The cost',['Call Maha Sona','fear'],['Accept endless grain','grain'])
if(m.type==='final')return panel('The fifth oath',m.line,[['Join the stone',()=>finish(choices.includes('promise')?'Oath renewed':'Hollow dawn')],['Keep the shards',()=>finish('Iron crown')],['Follow Kuveni',()=>finish(choices.includes('promise')?'Forest queen':'Hollow dawn')],['Surrender',()=>finish('Hollow dawn')]])
if(m.type==='door'){
p.set(0,.13,3.6)
for(let i=1;i<=3;i++)setTimeout(()=>cue(88,.32,.25),i*560)
}
if(m.type==='sleep'){p.set(0,.13,6);timer=60}
next()
}
onkeydown=e=>{let k=e.key.toLowerCase();if(k==='escape'&&active)panel('Paused',missions[idx].label,[['Resume',()=>{}],['Return to title',()=>location.reload()]])
if(active)keys[k]=true}
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{keys={};drag=false}
function captureMouse(){
try{renderer.domElement.requestPointerLock?.()?.catch(()=>{})}catch{}
}
renderer.domElement.onmousedown=e=>{
 if(!active)return
 if(!document.pointerLockElement)captureMouse()
 else if(e.button===0)keys[' ']=true
}
onmouseup=()=>keys[' ']=false
onmousemove=e=>{
 if(!active)return
 yaw-=e.movementX*.0028
 pitch=T.MathUtils.clamp(pitch+e.movementY*.0024,-.08,1.15)
}
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&active)panel('Paused',missions[idx].label,[['Resume',()=>{}]])
})
onwheel=e=>zoom=T.MathUtils.clamp(zoom+e.deltaY*.005,2,9)
const clock=new T.Clock(),axis=new V(0,1,0)
let stride=0,speed=0,facing=0,noise=4,flicker=0
function blocked(x,z){
if(Math.abs(x)>50||Math.abs(z)>51||x>27&&x<37&&Math.abs(z+20)>1.5)return true
if(Math.abs(x)<5.25&&Math.abs(z)<5.25&&(Math.abs(x)>4.72||z< -4.72||z>4.72&&(Math.abs(x)>.82||missions[idx].c===2)))return true
return obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r&& !missions.some(m=>Math.hypot(m.x-a,m.z-b)<r+.4))}
function frame(){
requestAnimationFrame(frame)
let dt=Math.min(.06,clock.getDelta()),t=clock.elapsedTime,m=missions[idx]
if(!active){if(hud.hidden){p.set(0,.13,30);hero.userData.pose(t,false,0,true);light.position.set(1,2,29);cam.position.set(2.8,1.4,27);cam.lookAt(-1,1.15,30);renderer.render(scene,cam)}return}
let dir=new V(+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft),0,+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup)).normalize().applyAxisAngle(axis,yaw)
let moving=dir.length()>0
speed+=((moving?(keys.shift?6.6:3.6):0)-speed)*(1-Math.exp(-14*dt))
stride+=dt*speed*.32
if(moving){
let diff=Math.atan2(-dir.x,-dir.z)-facing
facing+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-20*dt))
dir.multiplyScalar(dt*speed);if(!blocked(p.x+dir.x,p.z))p.x+=dir.x;if(!blocked(p.x,p.z+dir.z))p.z+=dir.z}
p.y=height(p.x,p.z)
let indoor=Math.abs(p.x)<5.3&&Math.abs(p.z)<5.3
roof.visible=!indoor
let offset=new V(0,0,indoor?4:zoom).applyAxisAngle(axis,yaw)
cam.position.copy(p).addScaledVector(offset,indoor?.55:Math.cos(pitch));cam.position.y+=indoor?5:1.45+zoom*Math.sin(pitch)
if(!indoor){
 const target=p.clone();target.y+=1.45
 const ray=cam.position.clone().sub(target),length=ray.length()
 for(let d=.5;d<length;d+=.18){
 const q=target.clone().addScaledVector(ray,d/length)
 if((q.y<5&&Math.abs(q.x)<5.4&&Math.abs(q.z)<5.4)||obstacles.some(([x,z,r])=>Math.hypot(q.x-x,q.z-z)<r&&q.y<5)){
 cam.position.copy(target).addScaledVector(ray,Math.max(.45,d-.24)/length);break
 }}
}
cam.lookAt(p.x,p.y+1.22,p.z)
for(let wall of walls)wall.visible=!indoor||wall.position.dot(offset)<=0
door.visible=m.c===2&&offset.z<0
let dist=Math.hypot(p.x-m.x,p.z-m.z),near=dist<2.2
insects.visible=night&&!indoor
insects.position.set(Math.sin(t*.35),Math.sin(t)*.22,Math.cos(t*.41))
insects.material.opacity=.55+.3*Math.sin(t*2)
mark.position.set(m.x,height(m.x,m.z)+2.45+.14*Math.sin(t*3),m.z);mark.rotation.y=t;ring.position.set(m.x,height(m.x,m.z)+.07,m.z)
let angle=Math.atan2(m.x-p.x,p.z-m.z)+yaw
if(foes.length){
let target=foes.slice().sort((a,b)=>a.position.distanceTo(p)-b.position.distanceTo(p))[0]
mark.position.copy(target.position);mark.position.y+=2.35
angle=Math.atan2(target.position.x-p.x,p.z-target.position.z)+yaw
dist=target.position.distanceTo(p);near=dist<2.8
}
drawMap(mark.position)
hint.textContent=Math.ceil(dist)+' m'
battle(dt,t,dir);attack=Math.max(0,attack-dt)
if(keys[' ']&&!attack){attack=.55;cue(136,.13)
for(let a of foes)if(a.position.distanceTo(p)<2.8){a.life--;a.cool=1.15;burst(a.position);cue(65,.3,.2);if(!a.life)scene.remove(a)}
foes=foes.filter(a=>a.life)}
for(let a of foes){
let delta=p.clone().sub(a.position);delta.y=0;let d=delta.length()
if(d<12&&d>1.35&&a.cool<.6)a.position.addScaledVector(delta.normalize(),dt*2.15)
a.cool-=dt;if(d<1.85&&a.cool<0&&dash<=0){hp-=choices.includes('fear')?6:10;a.cool=1.6;cue(56);flicker=.35}
a.userData.pose(t,d<10,a.cool>1.2?.9:0,false);a.rotation.y=Math.atan2(-delta.x,-delta.z);a.position.y=height(a.position.x,a.position.z)}
if(hp<=0){panel("You fell","The forest takes back its light.",[["Retry encounter",()=>{hp=100;start(true)}]]);return}
if(m.type==="fight"&&!foes.length){advance();return}
if(!foes.length)hp=Math.min(100,hp+dt*5)
hero.userData.pose(stride,moving,Math.sin(attack/.55*Math.PI),night);hero.rotation.y=facing;hero.rotation.x=dash>0?-.47:0;hero.position.y+=moving?.033*Math.abs(Math.sin(stride*8)):0
shadow.position.copy(p);shadow.position.y+=.012
light.position.copy(p).add(new V(.6,1.6,-.6).applyAxisAngle(axis,facing))
if(m.c===1&&!foes.length&&(noise-=dt)<=0){noise=4+Math.random()*5;flicker=2;cue([75,188,310,490,92][Math.floor(Math.random()*5)],.7);tell('Something stirs beyond the light.')}
flicker=Math.max(0,flicker-dt)
light.intensity=night?21+Math.sin(t*50)*(flicker?7:1.2):0
sky.intensity=night?.34:1.85;sun.intensity=night?.32:2.1
scene.background.lerp(new T.Color(night?0x102035:0xffdcaf),dt*3);scene.fog.color.copy(scene.background);scene.fog.density=night?.067:.021
if(m.c===3&&timer>0){timer-=dt;if(timer<=0){night=true;tell('Claws scratch the wall. A small animal runs away.');for(let i=0;i<10;i++)setTimeout(()=>cue(186,.14),500*i)}}
ttl-=dt
bar.innerHTML='Vitality '+Math.ceil(hp)+(m.c===3?'　☀ '+Math.max(0,Math.ceil(timer))+' s':'')+(foes.length?'<br>Enemies '+foes.length:'')
const auto=!m.type||['toy','door','fight'].includes(m.type)
if(!near||foes.length)hold=0
else if(auto)hold=m.hold
else if(keys.e||hold>0)hold+=dt
caption.innerHTML=(ttl>0?message+'<br><br>':'')+(near&&!auto?'<em>'+(hold?'<progress max="'+m.hold+'" value="'+hold+'"></progress>':'E?'+m.label)+'</em>':'')
renderer.domElement.style.filter=m.type==='sleep'?'brightness('+(1-hold/3)+')':''
if(hold>=m.hold)advance()
renderer.render(scene,cam)}
frame()


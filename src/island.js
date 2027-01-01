import * as T from 'three'
import {add,mat,height,coast,blocked} from './world.js'

// Field journal. Each line is an independent chain; later steps unlock on completion.
const trails=[
  ['The last outrigger',[
    [0,80,'Boat yard','Salvage a plank','The carpenter cut this plank to fit a narrow fishing canoe.','boat'],
    [-88,121,'Pearl strand','Recover the sail','The sail has a blue heron embroidered along its seam.','sail'],
    [13,184,'South Cape','Repair the canoe','The boat floats again. Its owner left you a string of pearls.','boat']]],
  ['The lost calf',[
    [-54,44,'Elephant meadow','Read the tracks','A small set of prints turns west towards the salt wind.','tracks'],
    [-105,25,'Tamarind grove','Find the calf','The calf trusts you. Walk it back to the herd.','calf'],
    [-54,44,'Elephant meadow','Reunite the herd','The matriarch curls her trunk around the calf.','herd']]],
  ['Lanterns of the north',[
    [-60,-100,'Cloud rock','Light the high lamp','A second tower stands across the northern ridge.','tower'],
    [-17,-150,'Moon point','Light the sea lamp','One last dark tower guards the eastern passage.','tower'],
    [98,-108,'Sunrise reef','Light the eastern lamp','Three lights guide the fishing fleet home.','tower']]],
  ['A naturalist’s notes',[
    [60,40,'Spotted deer glade','Sketch the deer','The deer lift their heads together. Something moves in the reeds.','deer'],
    [110,103,'Turtle bay','Watch the hatchlings','They make for the reflections in the breakers.','turtle'],
    [133,0,'Heron beach','Record the flock','Your sketches fill the last page of the field book.','bird']]]
]
export function island(scene){
 const sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(),parts=new Map()
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function part(parent,color,x,y,z,w,h,d,geo=sphere){
   if(!parts.has(color))parts.set(color,mat(color))
   const o=add(parent,geo,parts.get(color),x,y,z);o.scale.set(w,h,d);return o
 }
 const fauna=[]
 function animal(kind,x,z,scale=1){
   const root=group(scene),body=group(root),legs=[],wings=[]
   const elephant=kind==='elephant',deer=kind==='deer',bird=kind==='bird'
   const skin=elephant?0x706e67:deer?0xbd7135:bird?0xf2ead5:0x697342
   root.scale.setScalar(scale)
   const y=elephant?1.47:deer?.93:.24
   part(body,skin,0,y,0,elephant?.83:.36,elephant?.96:deer?.43:.2,elephant?1.36:.67)
   if(elephant){
     part(body,skin,0,1.76,1.12,.68,.77,.65)
     for(const side of [-1,1])part(body,0x786f68,side*.59,1.83,1,.38,.65,.21)
     for(let i=0;i<8;i++)part(body,skin,0,1.65-i*.186,1.61+.022*i,.21-i*.012,.24,.2-i*.01)
   }else if(deer){
     part(body,skin,0,1.3,.48,.2,.47,.21).rotation.x=.4
     part(body,skin,0,1.63,.74,.18,.21,.33)
     part(body,0x302825,0,1.61,1.04,.088,.07,.07)
     for(const side of [-1,1]){
       part(body,skin,side*.16,1.84,.62,.073,.16,.075).rotation.z=-side*.74
       for(let i=0;i<8;i++)part(body,0xffedbd,side*.31,1+.085*Math.sin(i*2),i*.1-.38,.039,.038,.038)
     }
   }else if(bird){
     for(const side of [-1,1]){
       const joint=group(body,0,.28,0)
       part(joint,skin,side*.72,0,0,.83,.046,.29)
       wings.push(joint)
     }
     part(body,0xe59840,0,.24,.78,.06,.055,.31)
   }else{
     part(body,0x445537,0,.34,0,.39,.21,.59)
     part(body,skin,0,.22,.66,.135,.11,.19)
   }
   if(!bird)for(const side of [-1,1])for(const end of [-1,1]){
     const joint=group(body,side*(elephant?.47:.23),y*.78,end*(elephant?.76:.36))
     part(joint,skin,0,-y*.38,0,elephant?.235:deer?.069:.12,y*.44,elephant?.215:deer?.083:.19)
     legs.push(joint)
   }
   if(deer||elephant)for(const side of [-1,1])part(body,0x211912,side*(deer?.16:.44),deer?1.67:1.89,deer?.81:1.57,.029,.035,.035)
   root.position.set(x,height(x,z),z)
   fauna.push({root,body,legs,wings,kind,x,z,phase:fauna.length*2.4})
   return root
 }
 const calf=animal('elephant',-105,25,.48)
 for(let i=0;i<4;i++){
   animal('elephant',-55+i*3,44+i%2*4,.78+i*.07)
   animal('deer',56+i*2,40+i%2*4)
   animal('deer',-15+i*2,57)
   animal('turtle',107+i,100+i,.66)
   animal('bird',121,3,.74)
   animal('bird',-5,61,.66)
 }
 const tasks=[]
 trails.forEach(([name,steps],chain)=>steps.forEach(([x,z,label,action,line,kind],step)=>{
   const base=group(scene,x,height(x,z),z)
   const key=chain+'-'+step
   const task={base,key,name,x,z,label,line,action,kind,chain,step}
   tasks.push(task)
   if(kind==='tower'){
     for(let i=0;i<6;i++)part(base,0x776550,0,.26+i*.53,0,2.4-i*.28,.53,2.4-i*.28,box)
     task.fire=part(base,0xffb13e,0,3.67,0,.34,.72,.34)
     task.fire.material=new T.MeshBasicMaterial({color:0xffbf50})
     task.fire.add(new T.PointLight(0xff9933,28,12))
   }else if(kind==='boat'||kind==='sail'){
     part(base,0x864728,0,.53,0,.71,.49,2.95)
     part(base,0x402319,0,.84,0,.53,.24,2.55)
     part(base,0x835337,1.7,.49,0,.17,.16,4.2)
     task.sail=group(base)
     part(task.sail,0x65442b,0,2.2,0,.12,4,.12,box)
     part(task.sail,0xffe1a1,0,2.83,.94,.07,2.2,1.76,box)
     part(task.sail,0x206582,0,2.29,.94,.09,.16,1.78,box)
   }
   task.pin=add(base,new T.OctahedronGeometry(.23),new T.MeshBasicMaterial({color:0x72ffe5}),0,kind==='tower'?4.7:2.35,0)
 }))
 let done=[],focus=null,near=null
 function refresh(){
   for(const t of tasks){
     t.ready=!done.includes(t.key)&&(!t.step||done.includes(t.chain+'-'+(t.step-1)))
     t.pin.visible=t.ready
     if(t.fire)t.fire.visible=done.includes(t.key)
     if(t.sail)t.sail.visible=t.kind==='sail'||done.includes(t.key)
   }
 }
 function load(list=[]){done=[...list];focus=null;near=null;refresh()}
 load()
 function update(dt,time,p,allow){
   near=null
   for(const a of fauna){
     const {root,body,legs,wings,kind,x,z,phase}=a
     const bird=kind==='bird',following=root===calf&&done.includes('1-1')&&!done.includes('1-2')
     const home=root===calf&&done.includes('1-2')
     const u=time*(bird?.37:kind==='turtle'?.17:.24)+phase
     const radius=bird?12:kind==='turtle'?1:3.4
     const px=following?p.x:(home?-54:x)+Math.cos(u)*radius
     const pz=following?p.z:(home?44:z)+Math.sin(u)*radius
     const q=root.position,dx=px-q.x,dz=pz-q.z,d=Math.hypot(dx,dz)
     root.visible=q.distanceToSquared(p)<85*85
     const speed=following?6.8:bird?6:kind==='turtle'?.26:1.1
     const step=Math.min(speed*dt,Math.max(0,d-(following?1.9:0)))
     if(step>0){q.x+=step*dx/d;q.z+=step*dz/d;root.rotation.y=Math.atan2(dx,dz)}
     q.y=height(q.x,q.z)+(bird?7+Math.sin(u):0)
     if(!root.visible)continue
     legs.forEach((leg,i)=>leg.rotation.x=step?Math.sin(time*(following?9:4)+phase)*(i===1||i===2?-.38:.38):0)
     wings.forEach((wing,i)=>wing.rotation.z=Math.sin(time*5+phase)*(i?.48:-.48))
     body.rotation.z=Math.sin(time*3+phase)*.017
   }
   for(const t of tasks)if(t.ready){
     t.pin.rotation.y=time
     if(allow&&Math.hypot(p.x-t.x,p.z-t.z)<3.1)near=t
   }
   return near
 }
 function complete(){
   if(!near)return
   const t=near
   if(t.kind==='herd'&&calf.position.distanceTo(t.base.position)>6)return 'Wait for the calf to catch up.'
   done.push(t.key);refresh();near=null
   focus=tasks.find(q=>q.chain===t.chain&&q.ready)
   return t.line
 }
 return {tasks,update,load,complete,get done(){return done},get focus(){return focus},track(t){focus=t}}
}

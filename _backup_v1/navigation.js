
let lastRoute='',route=[]
function drawMap(dest){
 const c=document.getElementById('radar').getContext('2d')
 const x=Math.round(p.x),z=Math.round(p.z),tx=Math.round(dest.x),tz=Math.round(dest.z)
 const key=[idx,x,z,tx,tz].join(',')
 if(key!==lastRoute){
  lastRoute=key
  const queue=[[x,z,null]],seen=new Set()
  let best=Infinity,end
  for(let i=0;i<queue.length;i++){
   const node=queue[i],[a,b]=node,d=Math.hypot(tx-a,tz-b)
   if(d<best){best=d;end=node}
   if(!d)break
   for(const [u,v] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
    const id=u*200+v
    if(seen.has(id))continue
    seen.add(id)
    if(!blocked(u,v))queue.push([u,v,node])
   }
  }
  route=[]
  while(end){route.push(end);end=end[2]}
 }
 c.save();c.translate(200,200)
 function dot(x,z,r,color){c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,7);c.fill()}
 dot(0,0,200,'#09171c');dot(0,0,194,'#cfbc89');dot(0,0,191,'#233c38')
 c.clip();c.save();c.scale(8,8);c.rotate(yaw);c.translate(-p.x,-p.z)
 c.fillStyle='#43605a';c.fillRect(-19,-17,38,48)
 c.fillStyle='#236285';c.fillRect(27,-60,10,120)
 c.fillStyle='#917e5f'
 for(const a of [[-2,-12,4,48],[-18,-15,36,4],[19,-22,21,4],[-16,-14,4,15],[12,-14,4,15]])c.fillRect(...a)
 for(const [a,b,r] of obstacles)if(r>3){c.fillStyle='#19282b';c.fillRect(a-3.5,b-3,7,6)}else dot(a,b,r,'#162e28')
 c.strokeStyle='#e1d4af';c.lineWidth=.45;c.beginPath();c.moveTo(-1,5);for(const a of [[-5,5],[-5,-5],[5,-5],[5,5],[1,5]])c.lineTo(...a);c.stroke()
 c.beginPath();for(const [a,b] of route)c.lineTo(a,b);c.strokeStyle='#ffcb56';c.lineWidth=.5;c.stroke()
 for(const a of foes)dot(a.position.x,a.position.z,.82,'#ff6154')
 c.restore()
 let a=Math.atan2(dest.x-p.x,p.z-dest.z)+yaw,d=Math.min(172,8*Math.hypot(dest.x-p.x,dest.z-p.z))
 dot(Math.sin(a)*d,-Math.cos(a)*d,11,'#ffce58')
 c.fillStyle='white';c.font='bold 23px sans-serif';c.textAlign='center';c.fillText('N',168*Math.sin(yaw),8-168*Math.cos(yaw))
 c.beginPath();c.moveTo(0,-21);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath();c.lineWidth=5;c.strokeStyle='#112126';c.stroke();c.fill();c.restore()
}

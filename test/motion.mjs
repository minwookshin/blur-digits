import assert from 'node:assert/strict'
import {blurDigits} from '../blur-digits.js'
class Node{
 style={};children=[];attrs={}
 append(...nodes){this.children.push(...nodes);for(const n of nodes)n.parentNode=this}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 setAttribute(k,v){this.attrs[k]=v}
 remove(){this.parentNode.children=this.parentNode.children.filter(n=>n!==this)}
 insertBefore(el,ref){if(el.parentNode)el.remove();this.children.splice(ref?this.children.indexOf(ref):this.children.length,0,el);el.parentNode=this}
}
let clock=0,queue=[],motion={matches:false}
globalThis.document={createElement:()=>new Node,createElementNS:()=>new Node}
globalThis.performance={now:()=>clock}
globalThis.matchMedia=()=>motion
globalThis.requestAnimationFrame=fn=>queue.push(fn)
const host=new Node,update=blurDigits(host)
const read=()=>host.children[1].children.map(s=>s.children.length?[...s.children].sort((a,b)=>+b.style.opacity- +a.style.opacity)[0].textContent:s.textContent).join('')
function run(ms){
 const trace=[read()]
 for(let i=0;i<ms;i+=1000/60){
 clock+=1000/60;queue.splice(0).forEach(fn=>fn())
 if(read()!==trace.at(-1))trace.push(read())
 }
 return trace.join(' ')
}
update(3);update(7);assert.equal(run(850),'3 4 5 6 7')
update(3);assert.equal(run(850),'7 6 5 4 3')
for(let i=4;i<40;i++){update(i);run(55)}
run(850);assert.equal(read(),'39')
update(42);run(95);update(38);run(850);assert.equal(read(),'38')
update(9999);run(850);update(10000);run(850);assert.equal(read(),'10,000')
motion.matches=true;update(2);assert.equal(read(),'2')
console.log('PASS forward, reverse, 36 rapid updates, interruption, carry, reduced motion')
motion.matches=false
update(33,{duration:0})
let values=[]
let release=update.hold(1,{onChange:v=>values.push(v)})
run(1750);let at=values.at(-1);release();run(800);console.log(at,values.at(-1),read())
assert.ok(values.at(-1)-at>=2)
assert.equal(read(),String(values.at(-1)))
release=update.hold(-1,{onChange:v=>values.push(v)})
run(1350);at=values.at(-1);release();run(800);console.log(at,values.at(-1),read())
assert.ok(values.at(-1)<at)
assert.equal(read(),String(values.at(-1)))
release=update.hold(1);run(45);release();run(860)
assert.equal(read(),String(values.at(-1)+1))
update(123,{sweep:true});run(850);assert.equal(read(),'123')
console.log('PASS upward/downward coast, tap, shuffle')
const stepFrame=dt=>{clock+=dt;queue.splice(0).forEach(fn=>fn())}
const wheel=()=>host.children[1].children.at(-1)
const blurred=()=>!!wheel().style.filter
const level=()=>blurred()?Number(host.children[2].children.at(-1).children[0].attrs.stdDeviation.split(' ')[1]):0
const phase=()=>wheel().children[1].style.transform
for(const sweep of [false,true]){
 update(3,{duration:0});update(7,{sweep})
 let strong=0,clear=0,peak=0
 for(let i=1;i<=780;i++){
  stepFrame(1)
  if(level()>=13)strong++
  if(blurred())clear=i+1
  peak=Math.max(peak,level())
  if(i===225){assert(!blurred());assert.notEqual(phase(),'none')}
 }
 console.log({sweep,strong,clear,peak,final:read()})
 assert.equal(read(),'7');assert(clear<=225 && Math.abs(peak-26*.59*2.6)<.05)
}
for(const sign of [1,-1]){
 update(78,{duration:0})
 const end=update.hold(sign)
 run(1700);assert(blurred());end()
 stepFrame(80);assert(blurred())
 stepFrame(75);assert(!blurred());assert.notEqual(phase(),'none')
 run(900);assert(!blurred());assert.equal(phase(),'none')
 console.log('release clears at 155ms and coasts',sign,read())
}
update(3,{duration:0});update(7,{sweep:true,previewScale:4,duration:3120})
stepFrame(360);assert(blurred());stepFrame(540);assert(!blurred());assert.notEqual(phase(),'none');run(2300);assert.equal(read(),'7')

for (const sign of [1,-1]) {
  update(5,{duration:0})
  update(5+sign*4)
  stepFrame(60)
  const [,streak,shift,mix]=host.children[2].children.at(-1).children
  assert.equal(Math.sign(+shift.attrs.dy),-sign)
  assert(Math.abs(Number(streak.attrs.stdDeviation.split(' ')[1])-26*1.35*2.6)<.1)
  assert(+mix.attrs.k3>1.46)
  stepFrame(165)
  assert(!blurred())
  run(650)
  assert.equal(read(),String(5+sign*4))
}

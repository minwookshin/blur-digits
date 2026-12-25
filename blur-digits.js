/** Mount a numeric display and return an interruptible setter. */
export function blurDigits(element, {locale='en-US', format={}, duration=780, blur=26, travel=.88, trend=0}={}) {
  const formatter = new Intl.NumberFormat(locale, format)
  const plain = new Intl.NumberFormat(locale, {numberingSystem:formatter.resolvedOptions().numberingSystem,useGrouping:false})
  const digits = Array.from({length:10},(_,i)=>plain.format(i))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const slots = new Map()
  let last, frame=0, drive=null
  const span = css=>{
    const el=document.createElement('span')
    el.style.cssText=css
    return el
  }
  const visual=span('display:inline-flex;font-variant-numeric:tabular-nums;white-space:pre')
  visual.setAttribute('aria-hidden','true')
  const accessible=span('position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden')
  function svg(tag, props={}){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [k,v] of Object.entries(props)) node.setAttribute(k,v)
    return node
  }
  const defs=svg('svg',{width:0,height:0,'aria-hidden':'true'})
  defs.style.position='absolute'
  element.replaceChildren(accessible, visual, defs)

  function wheel(el,n){
    const id='roll-'+Math.random().toString(36).slice(2)
    const filter=svg('filter',{id,x:'-60%',y:'-60%',width:'220%',height:'220%','color-interpolation-filters':'sRGB'})
    const core=svg('feGaussianBlur',{in:'SourceGraphic',result:'core'})
    const streak=svg('feGaussianBlur',{in:'SourceGraphic'})
    const shift=svg('feOffset')
    const mix=svg('feComposite',{in2:'core',operator:'arithmetic',k2:.68,k3:.42})
    filter.append(core,streak,shift,mix)
    defs.append(filter)
    el.style.maskImage='linear-gradient(transparent,black 18%,black 82%,transparent)'
    const faces=Array.from({length:3},()=>{
      const face=span('grid-area:1 / 1;text-align:center')
      el.append(face)
      return face
    })
    return {el,id,filter,core,streak,shift,mix,faces,x:n,v:0,target:n,active:false}
  }
  const mod=n=>((n%10)+10)%10
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  // The blur fades independently of the spring. A shared release clock
  // prevents a carry (e.g. 99 → 00) from starting a second blur pulse.
  function exposure(w,now){
    if(!w.v || !w.ms)return 0
    const elapsed=(now-w.started)/w.scale
    const attack=smooth(elapsed/58)
    const fade=1-smooth((elapsed-70)/155)
    const release=w.hold?.releasedAt
    const gate=release==null?1:1-smooth((now-release)/(155*w.scale))
    const envelope=w.driven?1:attack*fade
    return gate*envelope*Math.tanh(Math.abs(w.v)*w.ms/2.55)
  }
  function draw(w,now=w.time){
    const center=Math.round(w.x)
    // Recycle the nearest three faces of an unbounded decimal wheel.
    w.faces.forEach((face,i)=>{
      const index=center+i-1, offset=index-w.x
      const a=Math.min(1,Math.abs(offset))
      face.style.opacity=String(1-a*a*a*(4-3*a))
      if(a===1)return
      const char=digits[mod(index)]
      if(face.textContent!==char)face.textContent=char
      face.style.transform=a===0?'none':
        `perspective(2.8em) translateY(${w.travel*Math.sin(offset*1.15)}em) rotateX(${-offset*77}deg) scaleX(${1-.06*a})`
    })
    const strength=exposure(w,now)
    const b=w.blur*strength
    if(b<.06){w.el.style.filter='';return}
    // Preserve the original fade while stretching fast strokes vertically.
    w.mix.setAttribute('k2',.68+.24*strength)
    const stretch=1+1.60*strength
    w.core.setAttribute('stdDeviation',b*(.21+.08*strength)+' '+b*.59*stretch)
    w.streak.setAttribute('stdDeviation',b*.29+' '+b*1.35*stretch)
    w.shift.setAttribute('dy',-Math.sign(w.v)*b*1.32*(1+.68*strength))
    w.mix.setAttribute('k3',.42+1.05*strength)
    w.el.style.filter='url("#'+w.id+'")'
  }
  function settle(w){
    w.x=w.target=mod(w.target)
    w.v=0
    w.active=false
    draw(w)
  }
  function advance(w,now){
    if(!w.active)return
    if(reduced.matches||now>=w.end){settle(w);return}
    // Exact critically damped spring solution. Keep position and velocity
    // across inputs, including a reversal while the wheel is spinning.
    const dt=Math.max(0,now-w.started)
    const k=(w.sweep?9.25:9.6)/w.ms, dx=w.origin-w.target, c=w.initialVelocity+k*dx, decay=Math.exp(-k*dt)
    w.x=w.target+(dx+c*dt)*decay
    w.v=(w.initialVelocity-k*c*dt)*decay
    // Bring the tiny residual displacement to zero before the final frame.
    const tail=smooth((now-w.started-w.ms*.8)/(w.ms*.2))
    if(tail>0){
      w.x+=(w.target-w.x)*tail
      w.v*=1-tail
    }
    w.time=now
    draw(w)
  }
  function tick(){
    frame=0
    if(visual.parentNode!==element)return
    const now=performance.now()
    for(const w of slots.values()){
      if(!w.active)continue
      advance(w,now)
      if(w.active&&!frame)frame=requestAnimationFrame(tick)
    }
  }
  function render(value, options={}){
    if(!Number.isFinite(value))throw new TypeError('Expected a finite number')
    const ms=reduced.matches?0:Math.max(0,options.duration??duration)
    const direction=Math.sign(options.trend??trend)||Math.sign(value-last)||1
    const parts=formatter.formatToParts(value)
    const keys=new Map()
    let place=parts.reduce((n,p)=>n+(p.type==='integer'?[...p.value].length:0),0)
    let fraction=0
    for(const {type,value:text} of parts){
      if(type==='integer'||type==='fraction'){
        for(const char of text)keys.set(type==='integer'?--place:--fraction,char)
      }else keys.set(type==='group'?'group'+place:type+keys.size,text)
    }
    for(const [key,w] of slots)if(!keys.has(key)){
      w.el.remove()
      w.filter?.remove()
      slots.delete(key)
    }
    const now=performance.now()
    let index=0
    for(const [key,char] of keys){
      const n=typeof key==='number'?digits.indexOf(char):-1
      let w=slots.get(key)
      const fresh=!w
      if(fresh){
        const el=span('display:inline-grid;position:relative;line-height:1.14;padding:.29em .22em;margin:-.29em -.22em')
        w=n<0?{el}:wheel(el,n)
        slots.set(key,w)
      }
      if(visual.children[index]!==w.el)visual.insertBefore(w.el,visual.children[index]||null)
      index++
      if(n<0){w.el.textContent=char;continue}
      advance(w,now)
      if(!fresh&&ms&&mod(w.target)===n&&(w.active||w.x===w.target))continue
      w.travel=options.travel??travel
      w.blur=Math.max(0,options.blur??blur)
      w.ms=ms
      if(last===undefined||!ms){w.target=n;settle(w);continue}
      if(fresh)w.x=n-direction
      // Advance through actual intermediate digits, including 9 → 0.
      w.target+=direction*mod(direction*(n-w.target))
      w.sweep=!!options.sweep
      w.origin=w.x
      w.initialVelocity=w.v
      w.started=now
      w.scale=(options.previewScale??1)*Math.min(1,ms/(360*(options.previewScale??1)))
      w.hold=drive
      w.driven=false
      w.time=now
      w.end=now+ms
      w.active=true
      draw(w)
      if(!frame)frame=requestAnimationFrame(tick)
    }
    accessible.textContent=formatter.format(value)
    last=value
  }

  function update(value,options={}){
    drive=null
    render(value,options)
  }

  // For a fixed-precision display, step is the value of the last digit.
  // Start with a normal tap. After 90ms take over the wheel at its exact
  // phase and velocity, then integrate velocity rather than repeating taps.
  update.hold=function(sign,{step=1,min=0,max=Infinity,onChange=()=>{},...opts}={}){
    if(last===undefined || !Number.isFinite(step) || step<=0 || !sign)
      throw new RangeError('Set a starting value and a positive step first')
    sign=Math.sign(sign)
    const low=Math.ceil(min/step-1e-8), high=Math.floor(max/step+1e-8)
    const clamp=n=>Math.max(low,Math.min(high,n))
    const ms=opts.duration??duration
    const rate=Math.max(.45,ms/780)
    const start=performance.now()
    const token={}
    drive=token
    let count=clamp(Math.round(last/step)+sign)
    function commit(n){
      count=n
      const value=Number((n*step).toPrecision(14))
      render(value,opts)
      onChange(value)
    }
    commit(count)
    const wheels=[...slots.keys()].filter(k=>typeof k==='number')
    const place=Math.min(...wheels)
    let wheel=slots.get(place)
    if(!wheel){drive=null;return ()=>{}}
    let rolling=false, released=false, position=count, velocity=0, then=start
    let stopAt, coastStart, coastTime, coastFrom
    function paint(){
      const nearest=clamp(Math.round(position))
      if(nearest!==count)commit(nearest)
      wheel=slots.get(place)
      if(!wheel || reduced.matches || !ms)return
      // Other places still get independent carry animations.
      wheel.active=false
      wheel.driven=true
      wheel.hold=token
      wheel.scale=opts.previewScale??1
      wheel.target=mod(count)
      wheel.x=wheel.target+position-count
      wheel.v=velocity
      wheel.ms=ms
      wheel.blur=opts.blur??blur
      draw(wheel,performance.now())
    }
    function run(){
      if(drive!==token || visual.parentNode!==element)return
      const now=performance.now()
      if(!rolling && now-start>=90*rate){
        advance(wheel,now)
        position=clamp(count+Math.max(-1,Math.min(1,wheel.x-wheel.target)))
        velocity=wheel.v
        then=now
        rolling=true
      }
      if(rolling){
        if(released){
          const t=Math.min(1,(now-coastStart)/coastTime)
          position=stopAt+(coastFrom-stopAt)*(1-t)**3
          velocity=3*(stopAt-coastFrom)*(1-t)**2/coastTime
          if(t===1)drive=null
        }else{
          const dt=Math.min(50,now-then)
          const top=sign*.017/rate, tau=550*rate
          const decay=Math.exp(-dt/tau)
          position+=top*dt+(velocity-top)*tau*(1-decay)
          velocity=top+(velocity-top)*decay
          then=now
          if(position>=high || position<=low){
            position=clamp(position)
            velocity=0
            drive=null
          }
        }
        paint()
      }
      if(drive===token)requestAnimationFrame(run)
    }
    requestAnimationFrame(run)
    return function release(){
      if(drive!==token||released)return
      if(!rolling || reduced.matches || !ms){drive=null;return}
      released=true
      token.releasedAt=performance.now()
      // Project a short stopping distance, then choose a whole digit.
      // The cubic has the incoming velocity at t=0 and zero speed at t=1.
      coastFrom=position
      coastStart=token.releasedAt
      const distance=Math.max(.6,Math.abs(velocity)*rate*155)
      stopAt=clamp(Math.round(position+sign*distance))
      const remaining=stopAt-position
      if(!remaining){drive=null;velocity=0;paint();return}
      coastTime=Math.min(650*rate,3*Math.abs(remaining)/Math.max(.0001,Math.abs(velocity)))
    }
  }
  return update
}

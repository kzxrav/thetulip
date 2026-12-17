'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('garden'),ctx=canvas.getContext('2d',{alpha:true}),audio=$('audio');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, mobile=matchMedia('(max-width:720px)').matches;
const words=window.LOVE_WORDS,personal=window.PERSONAL_WORDS,phrases=[...words.map(w=>w[1]),...personal];$('languageCount').textContent=words.length;
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
let seed=192822;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)},sub=(a,b)=>a.map((x,i)=>x-b[i]);
const palette=['#ffbed9','#e8a1bd','#d57b9f','#f58fbb','#fa6da9','#b94a7e','#ffdbeb','#c5edb8','#91d29d','#54a679','#cdeac4'];
const stamps=palette.map(color=>phrases.map(text=>{const c=document.createElement('canvas'),g=c.getContext('2d');const font='46px Georgia, "Noto Serif", "Noto Sans", serif';g.font=font;const metrics=g.measureText(text);c.width=Math.ceil(metrics.width)+16;c.height=70;g.font=font;g.fillStyle=color;g.textBaseline='middle';g.fillText(text,8,36);return c}));
// Parametric curved surfaces. Each word occupies a local tangent plane on a real 3-D surface.
function petal(p,t,s,open){const inner=p%2===1,theta=p*TAU/6+.12*Math.sin(p*2.1),h=inner?1.69:1.52;
 const width=(inner?.64:.80)*(Math.pow(Math.sin(Math.PI*(.025+.95*t)),.64)+.30*t*t)*(1+.08*t);
 const a=theta+s*width/(.65+.55*t)*.45;
 const radius=open?(.10+(inner?.78:1.06)*Math.sin(t*Math.PI*.67)+.09*t):(.08+(inner?.66:.77)*Math.pow(Math.sin(Math.PI*t),.75));
 const bend=s*s*(.16+.18*t),r=radius-bend*(open?1:.65);
 const x=Math.cos(a)*r-Math.sin(theta)*s*width*.60,z=Math.sin(a)*r+Math.cos(theta)*s*width*.60;
 const y=.30+h*t+(inner?.12:0)*t-(open?(inner?.04:.16)*t*t*t:0)-.25*s*s*t*t+.035*Math.sin(s*8+p)*t*t;
 return [x,y,z];}
function stem(t,s){const a=s*TAU;return [.12*Math.sin(t*3.4)+.093*Math.cos(a),-2.22+2.65*t,.085*Math.sin(a)+.035*Math.sin(t*6)];}
function leaf(k,t,s){const a=k===0?2.72:-.20, length=k===0?1.40:1.26,w=(k===0?.32:.27)*Math.pow(Math.sin(Math.PI*t),.72),r=.04+length*t;return [.10+Math.cos(a)*r+Math.sin(a)*s*w, (k===0?-1.66:-1.13)+(k===0?1.49:1.30)*t+.14*Math.sin(t*Math.PI)+.19*s*s*Math.sin(t*Math.PI),Math.sin(a)*r-Math.cos(a)*s*w+.13*Math.sin(t*Math.PI)];}
const points=[];let petalCount=0;
function basis(fn,t,s){const p=fn(t,s),u=norm(sub(fn(t,s+.002),fn(t,s-.002))),v=norm(sub(fn(clamp(t+.002),s),fn(clamp(t-.002),s)));return [...p,...u,...v]}
function add(fn,closed,t,s,kind,group){const a=basis(fn,t,s),b=closed?basis(closed,t,s):a;const ri=rand(),phrase=ri<.13?words.length+Math.floor(rand()*personal.length):Math.floor(rand()*words.length);
 const color=kind===0?(t>.80?[0,0,1,3,6][Math.floor(rand()*5)]:t<.28?[2,4,5,5,3][Math.floor(rand()*5)]:[1,2,3,4,4,6][Math.floor(rand()*6)]):7+Math.floor(rand()*4);
 const sprite=stamps[color][phrase],size=(kind===0?.038:kind===1?.037:.040)*(.78+rand()*.43),aspect=sprite.width/sprite.height;
 const delay=kind===0?2.3+4.2*(1-t)+rand()*5.3:kind===1?rand()*4.0:1.3+rand()*5.2;
 const az=rand()*TAU,rr=1.0+rand()*4.8;
 points.push({a,b,kind,group,sprite,phrase,color,h:size,w:Math.min(kind===1?.15:kind===0?.19:.19,size*aspect),delay,scatter:[Math.cos(az)*rr,(rand()-.5)*6.1,Math.sin(az)*rr],phase:rand()*TAU,burst:null});if(kind===0)petalCount++;
}
const rows=mobile?44:62;
for(let k=0;k<6;k++){for(let i=0;i<rows;i++){const t=.012+.976*(i+.5)/rows;const columns=Math.max(4,Math.round((mobile?12:16)*Math.pow(Math.sin(Math.PI*t),.55)));for(let j=0;j<columns;j++){const s=-.99+1.98*(j+.5+(rand()-.5)*.53)/columns;const tt=clamp(t+(rand()-.5)*.62/rows,.003,.997);add((u,v)=>petal(k,u,v,true),(u,v)=>petal(k,u,v,false),tt,s,0,k)}}}
for(let i=0;i<(mobile?57:83);i++)for(let j=0;j<10;j++)add(stem,null,(i+.5)/(mobile?57:83),(j+rand()*.6)/10,1,-1);
for(let k=0;k<2;k++)for(let i=0;i<(mobile?37:55);i++){const t=(i+.5)/(mobile?37:55),n=Math.max(3,Math.round((mobile?10:15)*Math.sin(t*Math.PI)));for(let j=0;j<n;j++)add((u,v)=>leaf(k,u,v),null,t,-.98+1.96*(j+.5)/n,2,-2-k)}
for(const p of points){p.projected={p,px:0,py:0,z:0,ax:0,ay:0,bx:0,by:0,S:0,alpha:0,effect:0,bin:0,visible:true};p.phaseCos=Math.cos(p.phase);p.phaseSin=Math.sin(p.phase);p.chorusParticle=Math.sin(p.phase*79.3)>.84;}
// Diagnostic overrides are optional; normal visits select the fastest available path.
const rendererMode=new URLSearchParams(location.search).get('renderer');
let gpu=rendererMode==='canvas'?null:(rendererMode!=='software'&&window.createTulipGPU?.(canvas,points,phrases,palette))||window.createTulipSoftware?.(canvas,points,phrases,palette)||null;
const stars=Array.from({length:100},()=>({x:rand(),y:rand(),r:.3+rand()*1.2,phase:rand()*TAU}));
let W=1,H=1,dpr=1,scale=1,cx=1,cy=1,start=null,elapsed=0,done=false,auto=true,yaw=-.26,pitch=.12,targetYaw=yaw,targetPitch=pitch,zoom=1,targetZoom=1,panX=0,panY=0,targetPanX=0,targetPanY=0,view=[],lastFrame=0,lastTouch=0,messageTimer=0,played=false,raf=0;
let stageText='',lastCount=-1;const duration=24;
// Musical cues measured against the supplied 232.848-second recording.
// Chorus onset is approximate; adjust BLOOM_CUE alone to fine-tune the reveal.
const BLOOM_CUE=39.41, BEAT_ANCHOR=40.358, BEAT_PERIOD=.625, REVEAL_END=BLOOM_CUE+3.6;
const cues=[[0,0],[4,2],[15,7],[25,10.5],[33,12],[37.8,17],[BLOOM_CUE,20],[REVEAL_END,24]];
function musicElapsed(t){for(let i=1;i<cues.length;i++){const [a,x]=cues[i-1],[b,y]=cues[i];if(t<=b)return lerp(x,y,clamp((t-a)/(b-a)));}return duration;}
let musicMode=false, trackTime=0, bloomOpen=0, beatGlow=0, playGeneration=0;
function musicPulse(t){if(t<BLOOM_CUE)return 0;const intro=Math.exp(-(t-BLOOM_CUE)*4.2);const phase=((t-BEAT_ANCHOR)%BEAT_PERIOD+BEAT_PERIOD)%BEAT_PERIOD;const pulse=t>=BEAT_ANCHOR?Math.exp(-phase*9)*.46:0;return Math.max(intro,pulse);}

function resize(){W=canvas.clientWidth;H=canvas.clientHeight;dpr=devicePixelRatio||1;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(gpu)gpu.resize(W,H,dpr);const compact=W<=720;scale=Math.min(W*(compact?.27:.25),H*(compact?.133:.145));cx=W*.5;cy=H*(compact?.465:.425);if(H<520&&W>720){scale=H*.155;cx=W*.48;cy=H*.48} }
resize();addEventListener('resize',resize);
function showStage(text){if(stageText!==text){stageText=text;$('stage').textContent=text}}
function status(text){$('status').textContent=text;clearTimeout(status.t);status.t=setTimeout(()=>$('status').textContent='',4200)}
function startBloom(withMusic=false){
 ++playGeneration;audio.pause();try{audio.currentTime=0}catch{};musicMode=withMusic;trackTime=0;beatGlow=0;bloomOpen=0;start=performance.now();done=false;elapsed=0;lastCount=-1;$('intro').classList.add('hidden');$('dedication').classList.remove('show');$('progress').classList.remove('done');$('progress').firstElementChild.style.width='0%';for(const p of points)p.burst=null;targetYaw=-.26;targetPitch=.12;targetZoom=1;targetPanX=targetPanY=0;lastTouch=0;auto=true;$('orbit').setAttribute('aria-pressed','true');if(withMusic)playMusic();else{$('music').setAttribute('aria-pressed','false');$('music').querySelector('b').textContent='Music off'}showStage('A little universe awakens');
}
function fallBack(){if(!musicMode)return;const old=musicElapsed(audio.currentTime||0);musicMode=false;start=performance.now()-old*1000;status('Music unavailable. Continuing silently.');}
function playMusic(){const generation=++playGeneration;audio.volume=.58;audio.play().then(()=>{if(generation===playGeneration)played=true}).catch(e=>{if(generation!==playGeneration)return;if(e.name==='NotAllowedError')status('Tap Music to start the soundtrack.');else fallBack()});}
function toggleMusic(){if(!musicMode){startBloom(true);return;}if(audio.ended){startBloom(true);return;}if(audio.paused)playMusic();else{++playGeneration;audio.pause();if(!done)status('Music and bloom paused. Tap Music to resume.')}}
audio.addEventListener('play',()=>{$('music').setAttribute('aria-pressed','true');$('music').querySelector('b').textContent='Pause music'});audio.addEventListener('pause',()=>{$('music').setAttribute('aria-pressed','false');$('music').querySelector('b').textContent=musicMode?'Resume music':'Music off'});audio.addEventListener('ended',()=>{$('music').setAttribute('aria-pressed','false');$('music').querySelector('b').textContent='Play again'});audio.addEventListener('error',()=>{if(musicMode)fallBack()});
$('begin').addEventListener('click',()=>startBloom(true));$('beginMusic').addEventListener('click',()=>startBloom(false));$('music').addEventListener('click',toggleMusic);$('replay').addEventListener('click',()=>startBloom(musicMode));$('home').addEventListener('click',()=>{targetYaw=-.26;targetPitch=.12;targetZoom=1;targetPanX=targetPanY=0;lastTouch=performance.now();status('Original view restored')});$('orbit').addEventListener('click',()=>{auto=!auto;$('orbit').setAttribute('aria-pressed',String(auto));lastTouch=performance.now();status(auto?'Automatic orbit on':'Automatic orbit paused')});$('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else status('Use your browser’s full-screen option.')}catch{status('Full screen is not supported in this browser.')}});
let frames=0,drawCost=0,lastInspect=null,lastProgress=-1;
let depthGrid=new Float64Array(0),occupiedGrid=new Uint8Array(0);
function draw(now){raf=requestAnimationFrame(draw);if(gpu?.lost){gpu=window.createTulipSoftware?.(canvas,points,phrases,palette)||null;if(gpu)gpu.resize(W,H,dpr); }const begun=performance.now();const dt=Math.min(.09,(now-lastFrame)/1000||.03);lastFrame=now;ctx.clearRect(0,0,W,H);const time=now/1000;
 ctx.fillStyle='#d6a6c0';for(const s of stars){ctx.globalAlpha=.18+.16*(1+Math.sin(time*.6+s.phase));ctx.fillRect(s.x*W,s.y*H,s.r,s.r)}ctx.globalAlpha=1;
 if(start===null){if(gpu){gpu.begin();gpu.flush();}return;}trackTime=musicMode?audio.currentTime:0;elapsed=reduced?duration:musicMode?musicElapsed(trackTime):Math.min(duration,(now-start)/1000);const open=reduced?1:musicMode?(trackTime<BLOOM_CUE-.85?.58*smooth((trackTime-25)/(BLOOM_CUE-.85-25)):.58+.42*smooth((trackTime-(BLOOM_CUE-.85))/.85)):smooth((elapsed-10.5)/9.5);bloomOpen=open;const assembly=smooth(elapsed/1.7);
 beatGlow=musicMode&&!reduced?musicPulse(trackTime):0;
 // A soft pink halo responds to the musical cue and subsequent beat grid.
 if(beatGlow>.006){const rad=scale*zoom*1.85;const halo=ctx.createRadialGradient(cx+panX,cy+panY-scale*zoom,0,cx+panX,cy+panY-scale*zoom,rad);halo.addColorStop(0,`rgba(255,102,170,${beatGlow*.20})`);halo.addColorStop(.55,`rgba(218,64,137,${beatGlow*.085})`);halo.addColorStop(1,'rgba(218,64,137,0)');ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);}

 if(auto&&!reduced&&now-lastTouch>6500){targetYaw+=dt*(elapsed>18?.20:.115);targetPitch=lerp(targetPitch,elapsed>16?.20:.11,1-Math.exp(-dt*.65));if(!done&&elapsed>10){targetZoom=1+.22*Math.sin(Math.PI*clamp((elapsed-10)/14));}}
 const follow=1-Math.exp(-dt*10);yaw=lerp(yaw,targetYaw,follow);pitch=lerp(pitch,targetPitch,follow);zoom=lerp(zoom,targetZoom,follow);panX=lerp(panX,targetPanX,follow);panY=lerp(panY,targetPanY,follow);
 const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=scale*zoom*8.2;let count=0;view.length=0;
 const sway=reduced?0:Math.sin(time*.85)*.052;const sway2=reduced?0:Math.sin(time*.67+.6)*.033;
 const chorusQ=(trackTime-BLOOM_CUE)/2.4,chorusWave=musicMode&&!reduced&&chorusQ>=0&&chorusQ<1?Math.sin(Math.PI*chorusQ):0;
 for(const p of points){const k=elapsed>=p.delay+2.5?1:smooth((elapsed-p.delay)/2.5);if(k>.985)count++;if(elapsed<p.delay-.65&&randIdle(p.phase,elapsed)<.77)continue;const a=p.a,b=p.b;let x=lerp(b[0],a[0],open),y=lerp(b[1],a[1],open),z=lerp(b[2],a[2],open);const bend=(y+2.22)*(y+2.22)*.10;x+=sway*bend;z+=sway2*bend;
 if(k<1){const spin=(1-k)*.55;const c=Math.cos(spin),s=Math.sin(spin),sx=p.scatter[0]*c-p.scatter[2]*s,sz=p.scatter[0]*s+p.scatter[2]*c;x=lerp(sx,x,k);y=lerp(p.scatter[1],y,k);z=lerp(sz,z,k)}
 let effect=0;
 // A small cloud of petal messages expands and returns on the chorus itself.
 if(chorusWave&&p.kind===0&&p.chorusParticle){const wave=chorusWave;effect=wave*.65;x+=p.phaseCos*wave*.42;y+=wave*.24;z+=p.phaseSin*wave*.42;}
 if(p.burst){let q=(now-p.burst.time)/3700;if(q>=1)p.burst=null;else{effect=Math.pow(Math.sin(Math.PI*clamp(q)),1.35);x+=p.burst.x*effect;y+=p.burst.y*effect+.20*Math.sin(q*TAU)*effect;z+=p.burst.z*effect;}}
 const rx=ca*x+sa*z,rz=-sa*x+ca*z,ry=cp*y-sp*rz,zz=sp*y+cp*rz,d=8.2-zz;if(d<.3)continue;const S=f/d,px=cx+panX+rx*S,py=cy+panY-ry*S;
 if(px<-130||py<-130||px>W+130||py>H+130)continue;
 // The word's projected tangent frame makes the text follow the petal curvature.
 let ux=lerp(b[3],a[3],open),uy=lerp(b[4],a[4],open),uz=lerp(b[5],a[5],open),vx=lerp(b[6],a[6],open),vy=lerp(b[7],a[7],open),vz=lerp(b[8],a[8],open);
 const uX=ca*ux+sa*uz,uZ=-sa*ux+ca*uz,uY=cp*uy-sp*uZ,uz2=sp*uy+cp*uZ;
 const vX=ca*vx+sa*vz,vZ=-sa*vx+ca*vz,vY=cp*vy-sp*vZ,vz2=sp*vy+cp*vZ;
 let ax=(uX+rx*uz2/d),ay=-(uY+ry*uz2/d),bx=-(vX+rx*vz2/d),by=vY+ry*vz2/d;
 if(ax*by-ay*bx<0){ax=-ax;ay=-ay}if(ax<0&&by<0){ax=-ax;ay=-ay;bx=-bx;by=-by}
 if(k<.92||effect>.1){const m= Math.max(1-k,effect*.8);ax=lerp(ax,1,m);ay*=1-m;bx*=1-m;by=lerp(by,1,m)}
 const alpha=clamp((.12+.88*k)*assembly*(.55+.45*clamp((zz+2)/3.5)),0,1);const o=p.projected;o.px=px;o.py=py;o.z=zz;o.ax=ax;o.ay=ay;o.bx=bx;o.by=by;o.S=S;o.alpha=alpha;o.effect=effect;o.visible=true;view.push(o);
 }
 // Depth-aware filtering avoids the unreadable overlap of words on far petals.
 // The count is the actual number of assembled words, including rear surfaces.
 const bin=Math.max(2,Math.min(16,scale*zoom*.038)),pad=Math.ceil(130/bin)+1,cols=Math.ceil(W/bin)+2*pad+3,rows=Math.ceil(H/bin)+2*pad+3,need=cols*rows;
 if(depthGrid.length<need)depthGrid=new Float64Array(need);depthGrid.fill(-Infinity,0,need);
 if(elapsed>12){for(const o of view){o.bin=(Math.floor(o.py/bin)+pad)*cols+Math.floor(o.px/bin)+pad;if(o.effect<=.1&&o.z>depthGrid[o.bin])depthGrid[o.bin]=o.z;}}
 view.sort((a,b)=>a.z-b.z);
 // Same front-to-back occlusion and close-up layout, without per-word allocations.
 if(zoom>2.15){const step=Math.max(3,Math.min(9,zoom*1.4)),nx=Math.ceil(W/step)+2,ny=Math.ceil(H/step)+2,n=nx*ny;if(occupiedGrid.length<n)occupiedGrid=new Uint8Array(n);occupiedGrid.fill(0,0,n);
 for(let i=view.length-1;i>=0;i--){const o=view[i],p=o.p;o.visible=false;if(o.effect>.12){o.visible=true;continue;}if(elapsed>12&&depthGrid[o.bin]-o.z>.20)continue;
 const w=p.w*o.S,h=p.h*o.S,hw=(Math.abs(o.ax)*w+Math.abs(o.bx)*h)*.47,hh=(Math.abs(o.ay)*w+Math.abs(o.by)*h)*.42;if(hw<1||hh<1)continue;
 const x0=Math.floor(Math.max(0,o.px-hw)/step),x1=Math.floor(Math.min(W,o.px+hw)/step),y0=Math.floor(Math.max(0,o.py-hh)/step),y1=Math.floor(Math.min(H,o.py+hh)/step);if(x1<x0||y1<y0)continue;
 const cells=(x1-x0+1)*(y1-y0+1);let hit=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)hit+=occupiedGrid[y*nx+x];if(hit/cells>.13)continue;o.visible=true;for(let y=y0;y<=y1;y++)occupiedGrid.fill(1,y*nx+x0,y*nx+x1+1);
 }}
 if(gpu)gpu.begin();
 for(const o of view){if(!o.visible)continue;const {p,px,py,S,ax,ay,bx,by,effect}=o;
 if(elapsed>12&&depthGrid[o.bin]-o.z>(zoom>1.65?.24:.55)&&effect<.12){if(zoom>1.65)continue;o.alpha*=.20;}
 const factor=1+effect*.65,w=p.w*S*factor,h=p.h*S*factor;if(w<.35||h<.30)continue;
 const alpha=Math.min(1,o.alpha+effect*.38+(p.kind===0?beatGlow*.14:0));
 if(gpu)gpu.add(o,w,h,alpha);else{ctx.globalAlpha=alpha;ctx.setTransform(ax*dpr,ay*dpr,bx*dpr,by*dpr,px*dpr,py*dpr);ctx.drawImage(p.sprite,-w/2,-h/2,w,h);}}
 if(gpu)gpu.flush();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
 frames++;drawCost+=performance.now()-begun;
 const inspecting=zoom>1.25||Math.abs(panX)+Math.abs(panY)>55;if(inspecting!==lastInspect){lastInspect=inspecting;$('dedication').classList.toggle('inspecting',inspecting);}if(count!==lastCount){$('count').textContent=count.toLocaleString('en-IN');lastCount=count}if(!done){const pct=Math.round(elapsed/duration*1000)/10;if(pct!==lastProgress){lastProgress=pct;$('progress').firstElementChild.style.width=`${pct}%`;}showStage(elapsed<2?'A little universe awakens':elapsed<7?'Growing from the ground up':elapsed<12?'Words become petals':elapsed<20?'Love is in bloom':'A flower for you');if(musicMode&&elapsed>=20)$('dedication').classList.add('show');if(elapsed>=duration){done=true;showStage('Forever in bloom');$('progress').classList.add('done');$('dedication').classList.add('show')}}
}
function randIdle(phase,t){return (Math.sin(phase*2.1+t*.24)+1)*.5}
function petalClick(x,y){if(start===null)return;let best=null,dist=Infinity;for(const o of view){if(o.p.kind!==0||elapsed<o.p.delay+1.8)continue;const d=Math.hypot(o.px-x,o.py-y);if(d<dist){best=o;dist=d}}if(!best||dist>Math.max(30,scale*.19*zoom))return;const group=best.p.group,near=view.filter(o=>o.p.group===group).sort((a,b)=>Math.hypot(a.px-x,a.py-y)-Math.hypot(b.px-x,b.py-y));const time=performance.now();for(const o of near.slice(0,reduced?0:mobile?110:210)){const p=o.p;const a=rand()*TAU,rad=.35+rand()*1.5;p.burst={time,x:Math.cos(a)*rad,y:.3+rand()*1.0,z:Math.sin(a)*rad};}const msg=$('floatMessage');msg.textContent=window.PETAL_NOTES[group];if(zoom>2.15){const label=best.p.phrase<words.length?words[best.p.phrase][0]:'A little message for you';msg.textContent=phrases[best.p.phrase]+' · '+label;}msg.classList.add('show');clearTimeout(messageTimer);messageTimer=setTimeout(()=>msg.classList.remove('show'),3500);lastTouch=time;}
const pointers=new Map();let origin=null,pinch=null,dragged=false;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});lastTouch=performance.now();if(pointers.size===1){origin={x:e.clientX,y:e.clientY};dragged=false}else{dragged=true;const [a,b]=[...pointers.values()];pinch={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom:targetZoom,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});lastTouch=performance.now();if(pointers.size>=2&&pinch){const [a,b]=[...pointers.values()];const prevZoom=targetZoom;targetZoom=clamp(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.dist),.66,9);const nx=(a.x+b.x)/2,ny=(a.y+b.y)/2,ratio=targetZoom/prevZoom;targetPanX=(targetPanX+cx-pinch.cx)*ratio-(cx-nx);targetPanY=(targetPanY+cy-pinch.cy)*ratio-(cy-ny);pinch.cx=nx;pinch.cy=ny;return}if(!origin)return;if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>5)dragged=true;if(dragged){if(e.shiftKey||e.button===2||e.buttons===2){targetPanX+=e.clientX-prev.x;targetPanY+=e.clientY-prev.y}else{targetYaw+=(e.clientX-prev.x)*.008;targetPitch=clamp(targetPitch+(e.clientY-prev.y)*.007,-1.3,1.3)}}});
function end(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!dragged&&e.type==='pointerup')petalClick(e.clientX,e.clientY);if(pointers.size<2)pinch=null;if(pointers.size===0)origin=null;else{const p=[...pointers.values()][0];origin={...p}}}canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();lastTouch=performance.now();const prev=targetZoom;targetZoom=clamp(targetZoom*Math.exp(-e.deltaY*.0013),.66,9);const ratio=targetZoom/prev;targetPanX=(targetPanX+cx-e.clientX)*ratio-(cx-e.clientX);targetPanY=(targetPanY+cy-e.clientY)*ratio-(cy-e.clientY)},{passive:false});canvas.addEventListener('keydown',e=>{const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0','Enter',' '].includes(k))return;e.preventDefault();lastTouch=performance.now();if(k==='ArrowLeft')targetYaw-=.16;if(k==='ArrowRight')targetYaw+=.16;if(k==='ArrowUp')targetPitch=clamp(targetPitch-.13,-1.3,1.3);if(k==='ArrowDown')targetPitch=clamp(targetPitch+.13,-1.3,1.3);if(k==='+'||k==='=')targetZoom=clamp(targetZoom*1.15,.66,9);if(k==='-')targetZoom=clamp(targetZoom/1.15,.66,9);if(k==='0')$('home').click();if(k==='Enter'||k===' '){if(start===null)startBloom();else{const p=view.find(x=>x.p.group===0);if(p)petalClick(p.px,p.py)}}});
window.__flower={get total(){return points.length},get count(){return lastCount},get state(){return {elapsed,done,zoom,yaw,pitch,musicMode,trackTime,bloomOpen,beatGlow,bloomCue:BLOOM_CUE,renderer:gpu?(gpu.software?"Software batched HQ":"WebGL2 batched HQ"):"Canvas full quality",resolution:dpr,renderedFrames:frames,averageRenderMs:drawCost/Math.max(1,frames),burst:points.filter(p=>p.burst).length}},finish(){if(start===null||musicMode)startBloom(false);start=performance.now()-duration*1000;},get sample(){const p=view.filter(x=>x.p.kind===0).sort((a,b)=>b.z-a.z)[0];return p?{x:p.px,y:p.py}:null}};
raf=requestAnimationFrame(draw);
})();

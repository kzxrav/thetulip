/* Batched GPU rendering: one instanced draw for the entire 3D text flower. */
'use strict';
window.createTulipGPU=function(input,points,phrases,palette){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
 let gl;try{gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:true,powerPreference:'high-performance',preserveDrawingBuffer:false});}catch{return null;}
 if(!gl)return null;
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec2 corner;
 layout(location=1) in vec3 aP;layout(location=2) in vec3 aU;layout(location=3) in vec3 aV;
 layout(location=4) in vec3 bP;layout(location=5) in vec3 bU;layout(location=6) in vec3 bV;
 layout(location=7) in vec3 scatter;layout(location=8) in vec4 meta;
 layout(location=9) in vec4 rect;layout(location=10) in vec4 tint;layout(location=11) in vec4 burst;
 uniform vec4 camera;uniform vec4 screen;uniform vec4 clock;uniform vec4 anim;uniform vec2 breeze;
 out vec2 uv;out vec4 col;
 float sm(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}
 vec3 rot(vec3 p){float x=camera.x*p.x+camera.y*p.z;float z=-camera.y*p.x+camera.x*p.z;return vec3(x,camera.z*p.y-camera.w*z,camera.w*p.y+camera.z*z);}
 void main(){float e=clock.x,t=clock.y,track=clock.z,op=anim.x;float k=sm((e-meta.z)/2.5);
 if(e<meta.z-.65 && (sin(meta.w*2.1+e*.24)+1.)*.5<.77){gl_Position=vec4(2.,2.,2.,1.);uv=vec2(0);col=vec4(0);return;}
 vec3 p=mix(bP,aP,op);float bend=(p.y+2.22)*(p.y+2.22)*.10;p.xz+=breeze*bend;
 if(k<1.){float sp=(1.-k)*.55;float c=cos(sp),s=sin(sp);p=mix(vec3(scatter.x*c-scatter.z*s,scatter.y,scatter.x*s+scatter.z*c),p,k);}
 float fx=0.;float q=(track-39.41)/2.4;
 if(anim.w>.5 && tint.w<.5 && q>=0. && q<1. && sin(meta.w*79.3)>.84){float w=sin(3.14159265*q);fx=w*.65;p+=vec3(cos(meta.w)*w*.42,w*.24,sin(meta.w)*w*.42);}
 q=(t-burst.w)/3.7;if(burst.w>=0. && q>=0. && q<1.){fx=pow(sin(3.14159265*q),1.35);p+=burst.xyz*fx;p.y+=.2*sin(q*6.2831853)*fx;}
 vec3 r=rot(p);float d=8.2-r.z;float S=screen.z/d;vec2 center=screen.xy+vec2(r.x,-r.y)*S;
 vec3 u=rot(mix(bU,aU,op)),v=rot(mix(bV,aV,op));vec2 A=vec2(u.x+r.x*u.z/d,-u.y-r.y*u.z/d);vec2 B=vec2(-v.x-r.x*v.z/d,v.y+r.y*v.z/d);
 if(A.x*B.y-A.y*B.x<0.)A=-A;if(A.x<0.&&B.y<0.){A=-A;B=-B;}
 if(k<.92||fx>.1){float m=max(1.-k,fx*.8);A=mix(A,vec2(1,0),m);B=mix(B,vec2(0,1),m);}
 float factor=1.+fx*.65;vec2 pixel=center+(A*corner.x*meta.x+B*corner.y*meta.y)*S*factor;
 gl_Position=vec4(pixel.x*2./clock.w-1.,1.-pixel.y*2./screen.w,clamp(-r.z*.09,-.99,.99),1.);
 uv=mix(rect.xy,rect.zw,corner+vec2(.5));float alpha=clamp((.12+.88*k)*anim.y*(.55+.45*clamp((r.z+2.)/3.5,0.,1.)),0.,1.);
 col=vec4(tint.rgb,clamp(alpha+fx*.38+(tint.w<.5?anim.z*.14:0.),0.,1.));}
 `;
 const fs=`#version 300 es
 precision mediump float;uniform sampler2D atlas;uniform float depthOnly;in vec2 uv;in vec4 col;out vec4 outColor;
 void main(){float a=texture(atlas,uv).a*col.a;if(a<.025)discard;if(depthOnly>.5&&a<.26)discard;outColor=vec4(col.rgb*a,a);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
 try{
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const uniforms={};for(const k of ['camera','screen','clock','anim','breeze','atlas','depthOnly'])uniforms[k]=gl.getUniformLocation(program,k);
 // One monochrome glyph atlas; per-word pink/green tint is applied on the GPU.
 const atlas=document.createElement('canvas'),measure=atlas.getContext('2d');const font='46px Georgia, "Noto Serif", "Noto Sans", serif';measure.font=font;
 const maxWidth=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));let x=2,y=2;const entries=[];
 for(const phrase of phrases){const w=Math.ceil(measure.measureText(phrase).width)+16,h=70;if(x+w+2>maxWidth){x=2;y+=74;}entries.push({x,y,w,h});x+=w+4;}
 atlas.width=maxWidth;atlas.height=y+74;const g=atlas.getContext('2d');g.font=font;g.fillStyle='#fff';g.textBaseline='middle';entries.forEach((r,i)=>g.fillText(phrases[i],r.x+8,r.y+36));
 const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(uniforms.atlas,0);
 const rgb=palette.map(c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255]);
 const stride=33, data=new Float32Array(points.length*stride),bursts=new Float32Array(points.length*4);for(let i=0;i<points.length;i++){const p=points[i],r=entries[p.phrase];data.set([...p.a,...p.b,...p.scatter,p.w,p.h,p.delay,p.phase,r.x/atlas.width,r.y/atlas.height,(r.x+r.w)/atlas.width,(r.y+r.h)/atlas.height,...rgb[p.color],p.kind],i*stride);bursts[i*4+3]=-1;}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);let offset=0;[3,3,3,3,3,3,3,4,4,4].forEach((n,i)=>{gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(i+1,1);offset+=n;});
 const bb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bb);gl.bufferData(gl.ARRAY_BUFFER,bursts,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(11);gl.vertexAttribPointer(11,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(11,1);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 input.after(canvas);let lost=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});
 return {get lost(){return lost},resize(w,h,dpr){canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));gl.viewport(0,0,canvas.width,canvas.height);},clear(){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);},updateBursts(){for(let i=0;i<points.length;i++){const b=points[i].burst;bursts.set(b?[b.x,b.y,b.z,b.time/1000]:[0,0,0,-1],i*4);}gl.bindBuffer(gl.ARRAY_BUFFER,bb);gl.bufferSubData(gl.ARRAY_BUFFER,0,bursts);},draw(o){gl.useProgram(program);gl.bindVertexArray(vao);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(uniforms.camera,Math.cos(o.yaw),Math.sin(o.yaw),Math.cos(o.pitch),Math.sin(o.pitch));gl.uniform4f(uniforms.screen,o.cx,o.cy,o.f,o.H);gl.uniform4f(uniforms.clock,o.elapsed,o.time,o.track,o.W);gl.uniform4f(uniforms.anim,o.open,o.assembly,o.glow,o.music?1:0);gl.uniform2f(uniforms.breeze,o.sway,o.sway2);
 // At close range the depth pre-pass suppresses rear-petal clutter. At normal scale
 // a single pass preserves the original airy layers and maximizes frame rate.
 if(o.zoom>2.15&&o.elapsed>12){gl.colorMask(false,false,false,false);gl.uniform1f(uniforms.depthOnly,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,points.length);gl.colorMask(true,true,true,true);gl.depthMask(false);}gl.uniform1f(uniforms.depthOnly,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,points.length);gl.depthMask(true);}};
 }catch(e){console.warn('Tulip GPU fallback:',e);canvas.remove();return null;}
};

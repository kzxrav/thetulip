/* High fidelity renderer: retain the original CPU projection, depth ordering,
   rear-petal attenuation and close-up readability; batch the actual draws on GPU. */
'use strict';
window.createTulipGPU = function(input, points, phrases, palette) {
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
 let gl;try{gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'high-performance'});}catch{return null;}
 if(!gl)return null;
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec2 corner;
 layout(location=1) in vec2 center;
 layout(location=2) in vec2 axisA;
 layout(location=3) in vec2 axisB;
 layout(location=4) in vec4 rect;
 layout(location=5) in vec4 tint;
 uniform vec2 viewport;
 out vec2 uv;out vec4 color;
 void main(){vec2 p=center+corner.x*axisA+corner.y*axisB;gl_Position=vec4(p.x*2./viewport.x-1.,1.-p.y*2./viewport.y,0.,1.);uv=mix(rect.xy,rect.zw,corner+vec2(.5));color=tint;}`;
 const fs=`#version 300 es
 precision highp float;
 uniform sampler2D atlas;in vec2 uv;in vec4 color;out vec4 outColor;
 void main(){float a=texture(atlas,uv).a*color.a;outColor=vec4(color.rgb*a,a);}`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 try {
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const viewport=gl.getUniformLocation(program,'viewport');
 const atlas=document.createElement('canvas'),measure=atlas.getContext('2d');const font='46px Georgia, "Noto Serif", "Noto Sans", serif';measure.font=font;
 const max=gl.getParameter(gl.MAX_TEXTURE_SIZE),aw=Math.min(2048,max);let x=4,y=4;const entries=[];
 for(const phrase of phrases){const w=Math.ceil(measure.measureText(phrase).width)+16,h=70;if(w+8>aw)throw Error('Word atlas too small');if(x+w+4>aw){x=4;y+=78;}entries.push({x,y,w,h});x+=w+8;}
 atlas.width=aw;atlas.height=y+74;if(atlas.height>max)throw Error('Word atlas too tall');const g=atlas.getContext('2d');g.font=font;g.fillStyle='#fff';g.textBaseline='middle';entries.forEach((r,i)=>g.fillText(phrases[i],r.x+8,r.y+36));
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
 // Full-size original glyphs, no mipmaps, no texture shrinking. Bilinear filtering
 // matches the original Canvas low-quality downsampling and keeps its sparkling detail.
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);
 const rects=entries.map(r=>[r.x/aw,r.y/atlas.height,(r.x+r.w)/aw,(r.y+r.h)/atlas.height]);const rgb=palette.map(c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255]);
 const stride=14,data=new Float32Array(points.length*stride);let count=0,W=1,H=1,lost=false;
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.STREAM_DRAW);let offset=0;[2,2,2,4,4].forEach((n,i)=>{gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,n,gl.FLOAT,false,stride*4,offset*4);gl.vertexAttribDivisor(i+1,1);offset+=n;});
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.remove();});input.after(canvas);
 return {get lost(){return lost},resize(w,h,dpr){W=w;H=h;canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));gl.viewport(0,0,canvas.width,canvas.height);},begin(){count=0;},add(o,w,h,alpha){let i=count++*stride;const r=rects[o.p.phrase],c=rgb[o.p.color];data[i++]=o.px;data[i++]=o.py;data[i++]=o.ax*w;data[i++]=o.ay*w;data[i++]=o.bx*h;data[i++]=o.by*h;data[i++]=r[0];data[i++]=r[1];data[i++]=r[2];data[i++]=r[3];data[i++]=c[0];data[i++]=c[1];data[i++]=c[2];data[i]=alpha;},flush(){gl.clear(gl.COLOR_BUFFER_BIT);if(!count)return;gl.useProgram(program);gl.bindVertexArray(vao);gl.uniform2f(viewport,W,H);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*stride);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);}};
 }catch(e){console.warn('High-fidelity GPU renderer unavailable:',e);canvas.remove();return null;}
};

/* Fast software fallback. Same full-size glyph alpha, transforms, colors and
   painter's order; rasterize into one full-resolution overlay instead of
   thousands of Canvas drawImage calls. No subsampling or missing words. */
window.createTulipSoftware=function(input,points,phrases,palette){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return null;
 const sprites=[];for(const p of points){if(sprites[p.phrase])continue;const c=p.sprite,w=c.width,h=c.height,rgba=c.getContext('2d').getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=rgba[i*4+3];sprites[p.phrase]={w,h,a};}
 const rgb=palette.map(c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]);
 let W=1,H=1,dpr=1,img=null,pix=null,prev=null,x0,y0,x1,y1;
 input.after(canvas);
 return {lost:false,software:true,resize(w,h,d){dpr=d;W=canvas.width=Math.max(1,Math.round(w*d));H=canvas.height=Math.max(1,Math.round(h*d));img=ctx.createImageData(W,H);pix=img.data;prev=null;},begin(){x0=W;y0=H;x1=y1=-1;if(prev){const [l,t,r,b]=prev;for(let y=t;y<=b;y++)pix.fill(0,(y*W+l)*4,(y*W+r+1)*4);}},add(o,w,h,alpha){
  const s=sprites[o.p.phrase],c=rgb[o.p.color],sw=s.w,sh=s.h,src=s.a;
  const ax=o.ax*w*dpr,ay=o.ay*w*dpr,bx=o.bx*h*dpr,by=o.by*h*dpr,cx=o.px*dpr,cy=o.py*dpr,det=ax*by-ay*bx;
  if(Math.abs(det)<.00001)return;
  const rx=(Math.abs(ax)+Math.abs(bx))*.5,ry=(Math.abs(ay)+Math.abs(by))*.5;
  const l=Math.max(0,Math.floor(cx-rx)),r=Math.min(W-1,Math.ceil(cx+rx)),t=Math.max(0,Math.floor(cy-ry)),b=Math.min(H-1,Math.ceil(cy+ry));if(r<l||b<t)return;
  x0=Math.min(x0,l);y0=Math.min(y0,t);x1=Math.max(x1,r);y1=Math.max(y1,b);
  const du=by/det*sw,dv=-ay/det*sh,eu=-bx/det*sw,ev=ax/det*sh,cr=c[0],cg=c[1],cb=c[2];
  for(let y=t;y<=b;y++){
   let u=(l+.5-cx)*du+(y+.5-cy)*eu+sw*.5-.5,v=(l+.5-cx)*dv+(y+.5-cy)*ev+sh*.5-.5,idx=(y*W+l)*4;
   for(let x=l;x<=r;x++,u+=du,v+=dv,idx+=4){if(u<0||v<0||u>=sw-1||v>=sh-1)continue;const ix=u|0,iy=v|0,j=iy*sw+ix,fx=u-ix,fy=v-iy;
    const a=(src[j]*(1-fx)+src[j+1]*fx)*(1-fy)+(src[j+sw]*(1-fx)+src[j+sw+1]*fx)*fy;const sa=a*alpha/255;if(sa<.002)continue;
    // Accumulate premultiplied color in the byte buffer. Convert once per pixel at flush.
    const rem=1-sa;pix[idx]=cr*sa+pix[idx]*rem;pix[idx+1]=cg*sa+pix[idx+1]*rem;pix[idx+2]=cb*sa+pix[idx+2]*rem;pix[idx+3]=255*sa+pix[idx+3]*rem;
   }
  }
 },flush(){if(x1>=x0&&y1>=y0){for(let y=y0;y<=y1;y++){let j=(y*W+x0)*4,end=(y*W+x1+1)*4;for(;j<end;j+=4){const a=pix[j+3];if(a>0&&a<255){const k=255/a;pix[j]*=k;pix[j+1]*=k;pix[j+2]*=k;}}}}
  let l=x0,t=y0,r=x1,b=y1;if(prev){l=Math.min(l,prev[0]);t=Math.min(t,prev[1]);r=Math.max(r,prev[2]);b=Math.max(b,prev[3]);}if(r>=l&&b>=t)ctx.putImageData(img,0,0,l,t,r-l+1,b-t+1);prev=x1>=x0&&y1>=y0?[x0,y0,x1,y1]:null;
 }};
};

(()=>{const dialog=document.getElementById('booking');document.querySelectorAll('[data-consult]').forEach(x=>x.onclick=()=>dialog.showModal());document.getElementById('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});document.getElementById('booking-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),body='Здравствуйте, Елена Геннадьевна!\nХочу записаться на консультацию по банкротству.\n\nИмя: '+f.get('name')+'\nТелефон: '+f.get('phone')+'\nКомментарий: '+f.get('message');location.href='mailto:elena_pushkova@mail.ru?subject='+encodeURIComponent('Запись на консультацию')+'&body='+encodeURIComponent(body);document.getElementById('mail-hint').hidden=false})})();
(()=>{
  const canvas=document.getElementById('viewer'),poster=document.getElementById('poster'),status=document.getElementById('status'),help=document.getElementById('help'),controls=document.getElementById('model-controls'),degrees=document.getElementById('degrees'),file=document.getElementById('model-file'),choose=document.getElementById('choose-model'),error=document.getElementById('file-error'),spin=document.getElementById('spin');
  let gl,program,loc,mesh=[],whiteTexture,ready=false,yaw=0,pitch=0,zoom=1,spinning=false,raf=0,previous=0,drag=null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  function multiply(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)r[4*c+row]+=a[4*k+row]*b[4*c+k];return r}
  const rotY=a=>new Float32Array([Math.cos(a),0,-Math.sin(a),0,0,1,0,0,Math.sin(a),0,Math.cos(a),0,0,0,0,1]);
  const rotX=a=>new Float32Array([1,0,0,0,0,Math.cos(a),Math.sin(a),0,0,-Math.sin(a),Math.cos(a),0,0,0,0,1]);
  const translate=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
  function nodeMatrix(n){if(n.matrix)return new Float32Array(n.matrix);const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];return new Float32Array([(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1])}
  function normalMatrix(m){const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],i=m[10];const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=c*h-b*i,E=a*i-c*g,F=b*g-a*h,G=b*f-c*e,H=c*d-a*f,I=a*e-b*d;const det=a*A+b*B+c*C;return Math.abs(det)<1e-10?new Float32Array([1,0,0,0,1,0,0,0,1]):new Float32Array([A,D,G,B,E,H,C,F,I].map(x=>x/det))}
  function perspective(fov,a,n,f){const s=1/Math.tan(fov/2);return new Float32Array([s/a,0,0,0,0,s,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
  function initGL(){if(gl)return;gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl)throw Error('Для просмотра GLB нужен браузер с WebGL 2.');
  const vs=`#version 300 es
  precision highp float;in float aWeight;in vec3 aPos;in vec3 aNormal;in vec2 aUV;in vec4 aColor;uniform mat4 uModel;uniform mat4 uViewProj;out vec3 repro;out vec3 vNorm;out vec3 vPos;out vec2 vUV;out vec4 vColor;
  void main(){vec3 pivot=vec3(0.,-.19,-.045);
    vec3 rotated=mat3(uModel)*(aPos-pivot)+pivot;
    vec3 blended=mix(aPos,rotated,aWeight);
    float radius=sqrt(max(.5,1.-2.*aWeight*(1.-aWeight)*(1.-uModel[0][0])));
    blended.xz=pivot.xz+(blended.xz-pivot.xz)/radius;
    vec4 p=vec4(blended,1.);gl_Position=uViewProj*p;vPos=p.xyz;vNorm=normalize(mix(aNormal,mat3(uModel)*aNormal,aWeight));vUV=aUV;
    vec3 src=vec3(aPos.x*494.,526.-494.*aPos.y,1274.8+aPos.z*494.);
    float angle=acos(clamp(uModel[0][0],-1.,1.));
    float side=sign(uModel[2][0]);
    float lateral=side*src.x;
    float cheek=791.+.819*lateral+.574*(src.z-1275.)-12.*smoothstep(478.,535.,src.y);
    float mask=smoothstep(326.,360.,src.y)*(1.-smoothstep(565.,613.,src.y))*smoothstep(1290.,1375.,src.z);
    float profile=smoothstep(.87,1.45,angle);
    float mid=smoothstep(.08,.54,angle)*(1.-smoothstep(.62,.87,angle))*(1.-smoothstep(946.,982.,cheek));
    repro=vec3((angle>.87?src.z-4.:cheek)/1536.,(1024.+src.y+(angle>.87?0.:6.*smoothstep(375.,465.,src.y)))/2048.,aUV.y<.5?mask*(profile+.99*mid):0.);
vColor=aColor;}`;
  const fs=`#version 300 es
  precision highp float;in vec3 repro;in vec3 vNorm;in vec3 vPos;in vec2 vUV;in vec4 vColor;uniform sampler2D uTex;uniform vec4 uBase;uniform float uMetal;uniform float uRough;uniform float uAlphaCut;uniform int uMode;uniform int uUnlit;uniform vec3 uEye;out vec4 outColor;
  void main(){vec4 t=mix(texture(uTex,vUV),texture(uTex,repro.xy),repro.z);vec4 raw=vec4(pow(max(t.rgb,vec3(0.)),vec3(2.2)),t.a)*vColor*uBase;if(uMode==1&&raw.a<uAlphaCut)discard;vec3 n=normalize(vNorm);if(!gl_FrontFacing)n=-n;vec3 view=normalize(uEye-vPos);vec3 l=normalize(vec3(-.6,.85,1.3));vec3 l2=normalize(vec3(.8,.3,-1.));float ndl=max(dot(n,l),0.),ndl2=max(dot(n,l2),0.);vec3 h=normalize(l+view);float spec=pow(max(dot(n,h),0.),mix(95.,24.,uRough))*.065;vec3 diffuse=raw.rgb*(.59+.51*ndl+.18*ndl2);vec3 result=mix(diffuse,diffuse*.75+raw.rgb*spec,uMetal)+vec3(spec*(1.-uMetal)*.15);result+=vec3(.045,.054,.072)*pow(1.-clamp(dot(n,view),0.,1.),3.)*ndl2;if(uUnlit==1)result=raw.rgb;outColor=vec4(pow(clamp(result,0.,1.),vec3(1./2.2)),uMode==2?raw.a:1.);}`;
  const shader=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);loc={};for(const k of ['uModel','uViewProj','uTex','uBase','uMetal','uRough','uAlphaCut','uMode','uUnlit','uEye'])loc[k]=gl.getUniformLocation(program,k);
  whiteTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,whiteTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);}
  function parseGLB(buf){const d=new DataView(buf);if(d.byteLength<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2)throw Error('Нужен корректный GLB версии 2.0.');let json,bin;for(let p=12;p+8<=buf.byteLength;){const n=d.getUint32(p,true),t=d.getUint32(p+4,true);if(p+8+n>buf.byteLength)throw Error('Повреждённый GLB.');if(t===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,p+8,n)).trim());else if(t===0x004e4942)bin=buf.slice(p+8,p+8+n);p+=8+n}if(!json||!bin)throw Error('В файле отсутствует встроенная геометрия.');return {json,bin}}
  const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
  function readAccessor(doc,bin,idx){const a=doc.accessors[idx];if(a.sparse)throw Error('Этот предпросмотр не поддерживает sparse accessors. Экспортируйте обычный GLB.');const v=doc.bufferViews[a.bufferView];if(!v||v.buffer!==0||v.extensions?.EXT_meshopt_compression)throw Error('Нужен GLB с обычной несжатой геометрией.');let n=types[a.type],b=bytes[a.componentType];if(!n||!b)throw Error('Неподдерживаемый тип данных модели.');const stride=v.byteStride||b*n,offset=(v.byteOffset||0)+(a.byteOffset||0),dv=new DataView(bin);const isIndex=a.type==='SCALAR'&&!a.normalized&&a.componentType!==5126;let out=isIndex?new Uint32Array(a.count):new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let j=0;j<n;j++){let p=offset+i*stride+j*b,val;switch(a.componentType){case 5120:val=dv.getInt8(p);if(a.normalized)val=Math.max(-1,val/127);break;case 5121:val=dv.getUint8(p);if(a.normalized)val/=255;break;case 5122:val=dv.getInt16(p,true);if(a.normalized)val=Math.max(-1,val/32767);break;case 5123:val=dv.getUint16(p,true);if(a.normalized)val/=65535;break;case 5125:val=dv.getUint32(p,true);if(a.normalized)val/=4294967295;break;case 5126:val=dv.getFloat32(p,true);break}out[i*n+j]=val}return {data:out,n,count:a.count}}
  async function getTexture(doc,bin,t){if(t===undefined)return whiteTexture;const def=doc.textures[t],img=doc.images[def.source];if(!img)throw Error('Не поддерживается сжатая текстура. Экспортируйте GLB с PNG/JPEG/WebP.');let blob;if(img.bufferView!==undefined){const v=doc.bufferViews[img.bufferView];blob=new Blob([new Uint8Array(bin,v.byteOffset||0,v.byteLength)],{type:img.mimeType||'image/png'})}else if(img.uri?.startsWith('data:')){blob=await(await fetch(img.uri)).blob()}else throw Error('Текстуры должны быть встроены в GLB.');const bitmap=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);bitmap.close();const s=doc.samplers?.[def.sampler]||{};gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,s.wrapS||gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,s.wrapT||gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,s.magFilter||gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,s.minFilter||gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return tex}
  function computeNormals(pos,indices){const norm=new Float32Array(pos.length);for(let i=0;i<indices.length;i+=3){const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2],u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;for(const k of [a,b,c]){norm[k]+=nx;norm[k+1]+=ny;norm[k+2]+=nz}}for(let k=0;k<norm.length;k+=3){const l=Math.hypot(norm[k],norm[k+1],norm[k+2])||1;norm[k]/=l;norm[k+1]/=l;norm[k+2]/=l}return norm}
  function makeVAO(g){let vao=gl.createVertexArray();gl.bindVertexArray(vao);let buffers=[];for(const [name,data,size] of [['aWeight',g.weight,1],['aPos',g.pos,3],['aNormal',g.norm,3],['aUV',g.uv,2],['aColor',g.color,4]]){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const l=gl.getAttribLocation(program,name);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,0,0)}}const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.indices,gl.STATIC_DRAW);gl.bindVertexArray(null);return {...g,vao,buffers,count:g.indices.length}}

  // Software renderer for browsers where WebGL2 is disabled. Uses the same GLB's
  // mesh and UV atlas, not a series of photographs. Grid LOD reduces CPU cost.
  let software=null;
  async function loadSoftware(buf){
    const {json:doc,bin}=parseGLB(buf),p=doc.meshes?.[0]?.primitives?.[0];
    if(!p)throw Error('В модели нет геометрии.');
    const pa=readAccessor(doc,bin,p.attributes.POSITION),raw=pa.data,rawuv=readAccessor(doc,bin,p.attributes.TEXCOORD_0).data;
    const rawNorm=p.attributes.NORMAL!==undefined?readAccessor(doc,bin,p.attributes.NORMAL).data:computeNormals(raw,readAccessor(doc,bin,p.indices).data);
    const texid=doc.materials?.[p.material]?.pbrMetallicRoughness?.baseColorTexture?.index,tex=doc.textures[texid],img=doc.images[tex.source],bv=doc.bufferViews[img.bufferView];
    const bmp=await createImageBitmap(new Blob([new Uint8Array(bin,bv.byteOffset||0,bv.byteLength)],{type:img.mimeType||'image/png'}));
    const temp=document.createElement('canvas');temp.width=bmp.width;temp.height=bmp.height;const tx=temp.getContext('2d',{willReadFrequently:true});tx.drawImage(bmp,0,0);bmp.close();const pixels=tx.getImageData(0,0,temp.width,temp.height).data;
    const weights=[],sourceWeights=p.attributes._HEAD_WEIGHT===undefined?null:readAccessor(doc,bin,p.attributes._HEAD_WEIGHT).data;let positions=[],uvs=[],normals=[],indices=[];
    const add=i=>{weights.push(sourceWeights?.[i]??1);positions.push(raw[3*i],raw[3*i+1],raw[3*i+2]);normals.push(rawNorm[3*i],rawNorm[3*i+1],rawNorm[3*i+2]);uvs.push(rawuv[2*i],rawuv[2*i+1]);};
    if(pa.count>=72219&&p.attributes._HEAD_WEIGHT!==undefined){
      const rows=71,cols=65;
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)add((r*4)*257+c*4);
      for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){let a=r*cols+c,b=a+1,d=a+cols,e=d+1;indices.push(a,d,b,b,d,e)}
      // closed upper and lower caps, copied from the full model
      const top=positions.length/3;add(72217);const bottom=positions.length/3;add(72218);
      for(let c=0;c<cols-1;c++){indices.push(top,c+1,c);const a=(rows-1)*cols+c;indices.push(bottom,a,a+1)}
      const base=positions.length/3;
      for(let i=72219;i<pa.count;i++)add(i);
      for(const index of readAccessor(doc,bin,p.indices).data.subarray(431616))indices.push(base+index-72219);
    }else{for(let i=0;i<pa.count;i++)add(i);indices=Array.from(readAccessor(doc,bin,p.indices).data)}
    let mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++){let k=i%3;mins[k]=Math.min(mins[k],positions[i]);maxs[k]=Math.max(maxs[k],positions[i]);}let center=mins.map((v,i)=>(v+maxs[i])/2),extent=Math.max(...mins.map((v,i)=>maxs[i]-v));
    let pos=Float32Array.from(positions,(v,i)=>(v-center[i%3])*2/extent);const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Не удалось запустить программный 3D-рендерер.');
    software={weights,ctx,pos,uv:new Float32Array(uvs),norm:new Float32Array(normals),inds:new Uint32Array(indices),tex:pixels,tw:temp.width,th:temp.height};
    yaw=pitch=0;zoom=1;ready=true;poster.hidden=true;canvas.hidden=false;status.textContent='3D-портрет · 180°';document.getElementById('model-label').textContent='3D-портрет · реконструкция по референсу';help.hidden=false;controls.hidden=false;choose.hidden=!new URLSearchParams(location.search).has('edit');error.hidden=true;render();
  }
  function renderSoftware(){
    let g=software,c=canvas,w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),res=Math.min(1,850/Math.max(w,h));w=Math.round(w*res);h=Math.round(h*res);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const {ctx,pos,uv,norm,inds,tex,tw,th}=g;let img=ctx.createImageData(w,h),out=img.data,zbuf=new Float32Array(w*h);zbuf.fill(-1e9);
    let n=pos.length/3,px=new Float32Array(n),py=new Float32Array(n),depth=new Float32Array(n),shade=new Float32Array(n),dist=8.32*Math.max(1,h/w)/zoom,foc=h/(2*Math.tan(15.6*Math.PI/360)),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch+nod),sp=Math.sin(pitch+nod);
    const proj=new Float32Array(3*n),angle=Math.abs(yaw);
    const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
    const mid=.99*smooth(.08,.54,angle)*(1-smooth(.62,.87,angle)),profile=smooth(.87,1.45,angle);
    for(let i=0;i<n;i++){
      if(uv[i*2+1]<.5&&th===2048){
        const X=pos[3*i]*494*Math.sign(yaw),Y=526-pos[3*i+1]*494,Z=1274.8+pos[3*i+2]*494;
        const cheek=791+.819*X+.574*(Z-1275)-12*smooth(478,535,Y);
        proj[3*i]=angle>.87?Z-4:cheek;proj[3*i+1]=1024+Y+(angle>.87?0:6*smooth(375,465,Y));
        proj[3*i+2]=smooth(326,360,Y)*(1-smooth(565,613,Y))*smooth(1290,1375,Z)*(profile+mid*(1-smooth(946,982,cheek)));
      }
      let x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],wgt=software.weights[i],x2=x+wgt*(cy*x+sy*(z+.045)-x),z2=-sy*x+cy*(z+.045),y3=y+wgt*(cp*(y+.19)-sp*z2-.19-y),z3=z+wgt*(sp*(y+.19)+cp*z2-.045-z),radius=Math.sqrt(Math.max(.5,1-2*wgt*(1-wgt)*(1-cy)));x2/=radius;z3=(z3+.045)/radius-.045;let q=1/Math.max(.05,dist-z3);px[i]=w/2+foc*x2*q;py[i]=h/2-foc*y3*q;depth[i]=q;
      let nx=norm[3*i],ny=norm[3*i+1],nz=norm[3*i+2],nx2=cy*nx+sy*nz,nz2=-sy*nx+cy*nz,ny3=cp*ny-sp*nz2,nz3=sp*ny+cp*nz2;nx2=nx+wgt*(nx2-nx);ny3=ny+wgt*(ny3-ny);nz3=nz+wgt*(nz3-nz);shade[i]=.87+.13*Math.max(0,-.35*nx2+.45*ny3+.82*nz3);
    }
    for(let i=0;i<inds.length;i+=3){let a=inds[i],b=inds[i+1],d=inds[i+2],x0=px[a],x1=px[b],x2=px[d],y0=py[a],y1=py[b],y2=py[d];let den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(den)<1e-6)continue;
      let xmin=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xmax=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2))),ymin=Math.max(0,Math.floor(Math.min(y0,y1,y2))),ymax=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));if(xmin>xmax||ymin>ymax)continue;
      for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){let xx=x+.5,yy=y+.5,t0=((y1-y2)*(xx-x2)+(x2-x1)*(yy-y2))/den,t1=((y2-y0)*(xx-x2)+(x0-x2)*(yy-y2))/den,t2=1-t0-t1;if(t0<-.00001||t1<-.00001||t2<-.00001)continue;let q=t0*depth[a]+t1*depth[b]+t2*depth[d],p=y*w+x;if(q<=zbuf[p])continue;zbuf[p]=q;let s0=t0*depth[a]/q,s1=t1*depth[b]/q,s2=t2*depth[d]/q;let u=s0*uv[a*2]+s1*uv[b*2]+s2*uv[d*2],v=s0*uv[a*2+1]+s1*uv[b*2+1]+s2*uv[d*2+1],tx=Math.min(tw-1,Math.max(0,Math.round(u*(tw-1)))),ty=Math.min(th-1,Math.max(0,Math.round(v*(th-1)))),k=(ty*tw+tx)*4,brightness=t0*shade[a]+t1*shade[b]+t2*shade[d],o=p*4;let m=s0*proj[3*a+2]+s1*proj[3*b+2]+s2*proj[3*d+2],idx=k;
      if(m>0)idx=4*(tw*Math.round(s0*proj[3*a+1]+s1*proj[3*b+1]+s2*proj[3*d+1])+Math.round(s0*proj[3*a]+s1*proj[3*b]+s2*proj[3*d]));
      for(let channel=0;channel<3;channel++)out[o+channel]=brightness*((1-m)*tex[k+channel]+m*tex[idx+channel]);out[o+3]=255;}
    }
    ctx.putImageData(img,0,0);degrees.textContent=(Math.round(((yaw/TAU*360)%360+360)%360)%360)+'°';
  }

  async function load(buf){try{initGL()}catch(e){return loadSoftware(buf)}; software=null;const {json:doc,bin}=parseGLB(buf);if(doc.extensionsRequired?.some(e=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(e)))throw Error('Экспортируйте GLB без Draco, Meshopt и KTX2.');let pending=[],mins=[Infinity,Infinity,Infinity],maxs=[-Infinity,-Infinity,-Infinity],texCache=new Map();const getTex=async id=>{if(id===undefined)return whiteTexture;if(!texCache.has(id))texCache.set(id,getTexture(doc,bin,id));return await texCache.get(id)};
    function walk(nodeIndex,parent){const n=doc.nodes[nodeIndex],m=multiply(parent,nodeMatrix(n)),nm=normalMatrix(m);if(n.mesh!==undefined){for(const p of doc.meshes[n.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)continue;const a=p.attributes;if(a.POSITION===undefined||p.extensions?.KHR_draco_mesh_compression)continue;let raw=readAccessor(doc,bin,a.POSITION),pos=raw.data,count=raw.count;const inds=p.indices!==undefined?readAccessor(doc,bin,p.indices).data:Uint32Array.from({length:count},(_,i)=>i);const norm=a.NORMAL!==undefined?readAccessor(doc,bin,a.NORMAL).data:computeNormals(pos,inds),uv=a.TEXCOORD_0!==undefined?readAccessor(doc,bin,a.TEXCOORD_0).data:new Float32Array(count*2),col=new Float32Array(count*4);col.fill(1);if(a.COLOR_0!==undefined){const src=readAccessor(doc,bin,a.COLOR_0);for(let i=0;i<count;i++)for(let j=0;j<src.n;j++)col[i*4+j]=src.data[i*src.n+j]}
      for(let k=0;k<pos.length;k+=3){const [x,y,z]=pos.subarray(k,k+3);pos[k]=m[0]*x+m[4]*y+m[8]*z+m[12];pos[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];pos[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];const [nx,ny,nz]=norm.subarray(k,k+3);const rx=nm[0]*nx+nm[3]*ny+nm[6]*nz,ry=nm[1]*nx+nm[4]*ny+nm[7]*nz,rz=nm[2]*nx+nm[5]*ny+nm[8]*nz,l=Math.hypot(rx,ry,rz)||1;norm[k]=rx/l;norm[k+1]=ry/l;norm[k+2]=rz/l;for(let j=0;j<3;j++){mins[j]=Math.min(mins[j],pos[k+j]);maxs[j]=Math.max(maxs[j],pos[k+j])}}
      const material=doc.materials?.[p.material]||{},pbr=material.pbrMetallicRoughness||{};pending.push({pos,weight:a._HEAD_WEIGHT===undefined?new Float32Array(count).fill(1):readAccessor(doc,bin,a._HEAD_WEIGHT).data,norm,uv,color:col,indices:inds,material,pbr})}}
      for(const c of n.children||[])walk(c,m)}
    const children=new Set((doc.nodes||[]).flatMap(n=>n.children||[]));const roots=doc.scenes?.[doc.scene||0]?.nodes||(doc.nodes||[]).map((_,i)=>i).filter(i=>!children.has(i));for(const i of roots)walk(i,identity());if(!pending.length)throw Error('В GLB нет поддерживаемой треугольной геометрии.');const center=mins.map((v,i)=>(v+maxs[i])/2),extent=Math.max(...mins.map((v,i)=>maxs[i]-v));if(!isFinite(extent)||extent<=0)throw Error('Неверные размеры модели.');for(const g of pending){for(let i=0;i<g.pos.length;i++)g.pos[i]=(g.pos[i]-center[i%3])*2/extent;g.texture=await getTex(g.pbr.baseColorTexture?.index);}
    for(const g of mesh){gl.deleteVertexArray(g.vao);for(const b of g.buffers)gl.deleteBuffer(b);if(g.texture!==whiteTexture)gl.deleteTexture(g.texture)}mesh=pending.map(makeVAO);yaw=pitch=0;zoom=1;ready=true;poster.hidden=true;canvas.hidden=false;status.textContent='3D-портрет · 180°';document.getElementById('model-label').textContent='3D-портрет · реконструкция по референсу';help.hidden=false;controls.hidden=false;choose.hidden=!new URLSearchParams(location.search).has('edit');error.hidden=true;render();}
  let nod=0,nodFrame;
  window.addEventListener('portrait-answer',()=>{
    if(drag||pinned||e.pointerType==="touch"||!ready||motion.matches)return;
    cancelAnimationFrame(nodFrame);
    const start=performance.now();
    function move(now){
      const t=clamp((now-start)/650,0,1);
      nod=.069*Math.sin(Math.PI*t)**2;
      if(t<1)nodFrame=requestAnimationFrame(move);else nod=0;
      render();
    }
    nodFrame=requestAnimationFrame(move);
  });
  function render(){if(!ready)return;if(software)return renderSoftware();const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);const aspect=w/h,model=multiply(rotX(pitch+nod),rotY(yaw)),fov=15.6*Math.PI/180,dist=8.32*Math.max(1,1/aspect)/zoom,view=translate(0,0,-dist),proj=perspective(fov,aspect,.05,30);gl.uniformMatrix4fv(loc.uViewProj,false,multiply(proj,view));gl.uniformMatrix4fv(loc.uModel,false,model);gl.uniform3f(loc.uEye,0,0,dist);gl.uniform1i(loc.uTex,0);for(const g of mesh){const a=g.material.alphaMode||'OPAQUE',mode=a==='MASK'?1:a==='BLEND'?2:0;gl.uniform4fv(loc.uBase,g.pbr.baseColorFactor||[1,1,1,1]);gl.uniform1f(loc.uMetal,g.pbr.metallicFactor??0);gl.uniform1f(loc.uRough,g.pbr.roughnessFactor??.8);gl.uniform1i(loc.uMode,mode);gl.uniform1f(loc.uAlphaCut,g.material.alphaCutoff??.5);gl.uniform1i(loc.uUnlit,g.material.extensions?.KHR_materials_unlit?1:0);if(mode===2){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}else gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,g.texture);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0)}degrees.textContent=(Math.round(((yaw/TAU*360)%360+360)%360)%360)+'°';}
  function stop(){spinning=false;spin.setAttribute('aria-pressed','false');spin.setAttribute('aria-label','Автовращение');spin.title='Автовращение';spin.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 5l12 7-12 7z"/></svg>';if(raf)cancelAnimationFrame(raf);raf=0;previous=0}
  function tick(t){if(!spinning)return;if(previous)yaw=Math.sin(t*.00048)*Math.PI/2;previous=t;render();raf=requestAnimationFrame(tick)}
  spin.onclick=()=>{if(spinning){stop();return}spinning=true;spin.setAttribute('aria-pressed','true');spin.setAttribute('aria-label','Остановить вращение');spin.title='Остановить вращение';spin.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5v14M15 5v14"/></svg>';raf=requestAnimationFrame(tick)};
  document.getElementById('reset').onclick=()=>{stop();yaw=pitch=0;zoom=1;render()};choose.onclick=()=>file.click();file.onchange=async()=>{if(!file.files[0])return;stop();status.textContent='Загрузка модели…';error.hidden=true;try{await load(await file.files[0].arrayBuffer())}catch(e){status.textContent=ready?'3D-портрет · 180°':'Портрет';error.textContent=e.message;error.hidden=false}file.value=''};
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let tx=0,ty=0,followFrame=0;
  function ease(){
    followFrame=0;
    yaw+=(tx-yaw)*.13;
    pitch+=(ty-pitch)*.13;
    const done=Math.abs(tx-yaw)+Math.abs(ty-pitch)<.002;
    if(done){yaw=tx;pitch=ty}
    render();
    if(!done)followFrame=requestAnimationFrame(ease);
  }
  function aim(x=0,y=0){
    tx=x;ty=y;
    if(!followFrame)followFrame=requestAnimationFrame(ease);
  }
  function follow(e){
    if(drag||pinned||e.pointerType==="touch"||!ready||motion.matches||document.querySelector('dialog[open]'))return;
    const r=canvas.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight)return;
    const dx=(e.clientX-r.left-r.width*.5)/r.width;
    const dy=(e.clientY-r.top-r.height*.40)/r.height;
    aim(.235*Math.tanh(dx*2),.085*Math.tanh(dy*2));
  }
  window.addEventListener('pointermove',follow,{passive:true});
  let pinned=false;
  canvas.addEventListener('pointerdown',e=>{
    if(!ready||!e.isPrimary)return;
    cancelAnimationFrame(followFrame);followFrame=0;
    drag={x:e.clientX,angle:yaw};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    pinned=true;yaw=clamp(drag.angle+(e.clientX-drag.x)*Math.PI/canvas.clientWidth,-Math.PI/2,Math.PI/2);
    pitch=0;render();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  function center(){pinned=false;drag=null;aim()}
  canvas.addEventListener('dblclick',center);
  window.addEventListener('portrait-answer',center);
  document.documentElement.addEventListener('pointerleave',()=>{if(!pinned)aim()});
  motion.addEventListener('change',center);
  canvas.addEventListener('keydown',e=>{if(!ready)return;const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'];if(!keys.includes(e.key))return;e.preventDefault();pinned=e.key!=="Home";stop();cancelAnimationFrame(followFrame);followFrame=0;if(e.key==='ArrowLeft')yaw-=Math.PI/12;else if(e.key==='ArrowRight')yaw+=Math.PI/12;else if(e.key==='ArrowUp')pitch=clamp(pitch-.1,-.6,.6);else if(e.key==='ArrowDown')pitch=clamp(pitch+.1,-.6,.6);else if(e.key==='+')zoom=clamp(zoom*1.1,.7,1.5);else if(e.key==='-')zoom=clamp(zoom/1.1,.7,1.5);else{yaw=pitch=0;zoom=1}yaw=clamp(yaw,-Math.PI/2,Math.PI/2);pitch=clamp(pitch,-.16,.16);render()});
  canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas&&!e.ctrlKey)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.7,1.5);render()},{passive:false});new ResizeObserver(()=>render()).observe(document.getElementById('scene'));
  const embedded=document.getElementById('portrait-data'); const modelTask=embedded?Promise.resolve(Uint8Array.from(atob(embedded.textContent.trim()),c=>c.charCodeAt(0)).buffer):fetch('./avatar.glb?v=26').then(r=>{if(!r.ok)throw Error('Модель не найдена');return r.arrayBuffer()}); status.textContent='Загрузка 3D…';modelTask.then(load).catch(e=>{status.textContent='Портрет';console.warn('3D:',e.message);choose.hidden=!new URLSearchParams(location.search).has('edit')});
})();

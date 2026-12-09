(()=>{const dialog=document.getElementById('booking');document.querySelectorAll('[data-consult]').forEach(x=>x.onclick=()=>dialog.showModal());document.getElementById('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});document.getElementById('booking-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),body='Здравствуйте, Елена Геннадьевна!\nХочу записаться на консультацию по банкротству.\n\nИмя: '+f.get('name')+'\nТелефон: '+f.get('phone')+'\nКомментарий: '+f.get('message');location.href='mailto:elena_pushkova@mail.ru?subject='+encodeURIComponent('Запись на консультацию')+'&body='+encodeURIComponent(body);document.getElementById('mail-hint').hidden=false})})();
(()=>{
 const canvas=document.querySelector('#viewer'), ctx=canvas.getContext('2d');
 const panel=canvas.closest('figure'), poster=document.querySelector('#poster');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const frames=[],N=7;
 let current=0,target=0,raf=0,last=0,move=0,offset=0,drag=null,ready=false;
 // Mask only the light grey studio backdrop. Facial pixels stay on their original grid.
 async function load(n){
   const img=new Image();img.src='./frames/'+n+'.webp';await img.decode();
   const layer=document.createElement('canvas'),s=layer.width=layer.height=img.naturalWidth;
   const c=layer.getContext('2d');c.drawImage(img,0,0);
   const pixels=c.getImageData(0,0,s,s),data=pixels.data;
   // Trace the backdrop from the outside so highlights inside the silhouette stay opaque.
   function backdrop(x,y){
     const i=4*(y*s+x);
     const r=data[i],g=data[i+1],b=data[i+2];
     return b>123 && r-b<45 && r-g<28 && g-b<28;
   }
   for(let y=0;y<s*.89;y++){
     const v=y/s;
     for(const side of [1,-1]){
       let x=side===1?0:s-1;
       let foreground=0;
       while(x>=0&&x<s){
         if(backdrop(x,y)){
           data[4*(y*s+x)+3]=0;
           foreground=0;
         }else if(++foreground>4)break;
         x+=side;
       }
     }
     if(v>.51&&v<.66){
       for(let x=Math.floor(.23*s);x<.77*s;x++){
         if((x<.34*s||x>.68*s)&&backdrop(x,y)&&data[4*(y*s+x)+2]<200)
           data[4*(y*s+x)+3]=0;
       }
     }
   }
   c.putImageData(pixels,0,0);
   if(n){
     const fade=c.createLinearGradient(0,s*.753,0,s*.785);
     fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
     c.globalCompositeOperation='destination-out';c.fillStyle=fade;c.fillRect(0,0,s,s);
     c.globalCompositeOperation='destination-over';c.drawImage(frames[0],0,s*.753,s,s*.032,0,s*.753,s,s*.032);
   }
   frames[n]=layer;
 }
 function paint(){
   if(!frames[0])return;
   const w=canvas.width,h=canvas.height,size=Math.min(w*1.16,h*.99);
   const top=h-size, left=(w-size)/2;
   ctx.clearRect(0,0,w,h);
   ctx.save();ctx.translate(left,top);ctx.scale(size/320,size/320);
   ctx.save();ctx.beginPath();ctx.moveTo(-160,215);ctx.lineTo(112,215);ctx.lineTo(120,241);ctx.lineTo(200,241);ctx.lineTo(207,215);ctx.lineTo(480,215);ctx.lineTo(480,321);ctx.lineTo(-160,321);ctx.closePath();ctx.clip();ctx.drawImage(frames[0],0,0,320,320);
   ctx.save();ctx.transform(1,-.38,0,1,0,0);
   ctx.drawImage(frames[0],0,0,2,frames[0].height,-160,0,161,320);ctx.restore();
   ctx.save();ctx.transform(1,.38,0,1,0,-.38*320);
   ctx.drawImage(frames[0],frames[0].width-2,0,2,frames[0].height,319,0,161,320);ctx.restore();ctx.restore();
   ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(320,0);ctx.lineTo(320,215);ctx.lineTo(273,215);ctx.lineTo(250,235);ctx.lineTo(212,235);ctx.lineTo(204,225);ctx.lineTo(203,240);ctx.lineTo(200,252);ctx.lineTo(120,252);ctx.lineTo(117,240);ctx.lineTo(114,225);ctx.lineTo(104,235);ctx.lineTo(55,235);ctx.lineTo(0,215);ctx.closePath();ctx.clip();
   ctx.translate(160+offset,0);ctx.scale(current<0?-1:1,1);
   ctx.drawImage(frames[Math.abs(current)]||frames[0],-160,0,320,320);
   ctx.restore();ctx.restore();
 }
 function resize(){
   const scale=Math.min(2,devicePixelRatio||1);
   canvas.width=Math.round(canvas.clientWidth*scale);canvas.height=Math.round(canvas.clientHeight*scale);paint()
 }
 function tick(t){
   raf=0;
   if(current!==target&&t-last>=30){
     const next=current+Math.sign(target-current);
     if(frames[Math.abs(next)]){current=next;last=t}
     else return;
   }
   offset+=(move-offset)*.23;
   if(Math.abs(move-offset)<.03)offset=move;
   paint();
   if(current!==target||offset!==move)raf=requestAnimationFrame(tick);
 }
 function aim(v,manual=false){
   v=Math.max(-N,Math.min(N,v));
   target=Math.round(v);move=v*.48;
   if(reduced.matches&&manual){current=target;offset=move;paint();return}
   if(!raf)raf=requestAnimationFrame(tick)
 }
 function center(){aim(0,true)}
 function follow(e){
   if(!ready||(reduced.matches&&drag===null)||document.querySelector('dialog[open]'))return;
   const r=panel.getBoundingClientRect();
   if(r.bottom<0||r.top>innerHeight)return;
   if(drag!==null){aim(drag.angle+(e.clientX-drag.x)*14/r.width,true);return}
   if(e.pointerType==='touch')return;
   const dx=e.clientX-r.left-r.width/2;
   const range=dx<0?r.left+r.width/2:r.width/2;
   const value=dx/Math.max(range,1)*N;
   if(Math.abs(value-target)>.57||Math.abs(value)<.42)aim(value);
   else {move=value*.48;if(!raf)raf=requestAnimationFrame(tick)}
 }
 window.addEventListener('pointermove',follow,{passive:true});
 canvas.onpointerdown=e=>{drag={angle:current,x:e.clientX};canvas.setPointerCapture(e.pointerId)};
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.ondblclick=center;
 canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
   e.preventDefault();aim(e.key==='Home'?0:target+(e.key==='ArrowRight'?1:-1),true)
 };
 document.documentElement.addEventListener('pointerleave',center);
 for(const name of ['blur','portrait-answer'])window.addEventListener(name,center);
 reduced.addEventListener('change',center);
 new ResizeObserver(resize).observe(panel);
 load(0).then(()=>{
   canvas.hidden=false;poster.hidden=true;resize();
   return Promise.all(Array.from({length:N},(_,i)=>load(i+1)))
 }).then(()=>{ready=true;center()}).catch(()=>{if(frames[0])center()});
})();

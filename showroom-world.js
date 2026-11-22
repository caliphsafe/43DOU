/* Restores the original showroom's dimensional frames, suspended exhibits,
   steel architecture and travelling camera. No HTML project cards are used. */
import * as T from './vendor/three.module.min.js';
import { ProjectedRenderer } from './showroom-renderer.js';
const canvas=document.getElementById('worldCanvas');
const emit=(type,detail)=>window.dispatchEvent(new CustomEvent('exhibition:'+type,{detail}));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=()=>innerWidth<=720;
let renderer;
try {
 const context=canvas.getContext('webgl2',{alpha:false,antialias:!mobile(),powerPreference:'high-performance'});
 renderer=context?new T.WebGLRenderer({canvas,context,antialias:!mobile(),alpha:false}):new ProjectedRenderer(canvas);
} catch(error){emit('unavailable');console.warn('The gallery could not start.',error)}
if(renderer)start();
function start(){
 const scene=new T.Scene();scene.background=new T.Color('#101820');scene.fog=new T.FogExp2('#101820',.022);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
 const camera=new T.PerspectiveCamera(44,1,.1,230);
 const steel=new T.MeshStandardMaterial({color:'#40505a',metalness:.86,roughness:.26});
 const dark=new T.MeshStandardMaterial({color:'#141f27',metalness:.75,roughness:.32});
 const silver=new T.MeshStandardMaterial({color:'#c3c4b8',metalness:.86,roughness:.22});
 const geometry=new T.BoxGeometry(3.54,4.54,.3);
 const backGeometry=new T.BoxGeometry(3.67,4.67,.13);
 const artGeometry=new T.PlaneGeometry(3.32,4.32,8,10);
 const loader=new T.TextureLoader();
 const panels=new Map(),hits=[],textures=[],resources=[];
 scene.add(new T.HemisphereLight('#dcebf4','#15171b',2.1));
 const key=new T.DirectionalLight('#eee7dc',3.2);key.position.set(-4,9,12);scene.add(key);
 const warm=new T.PointLight('#ef9971',170,24,2);scene.add(warm);
 const cool=new T.PointLight('#9bc5df',150,24,2);scene.add(cool);
 const architecture=new T.Group();scene.add(architecture);
 const floorMat=new T.MeshStandardMaterial({color:'#182630',metalness:.6,roughness:.36,transparent:true,opacity:.72,depthWrite:false});
 const floor=new T.Mesh(new T.PlaneGeometry(300,90),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(55,-2.9,-12);architecture.add(floor);
 const grid=new T.GridHelper(300,150,'#506570','#233641');grid.position.set(50,-2.885,-12);grid.material.transparent=true;grid.material.opacity=.2;architecture.add(grid);
 const beamGeometry=new T.BoxGeometry(.24,.22,17),columnGeometry=new T.BoxGeometry(.4,10,.65);
 for(let x=-15;x<150;x+=10){
  const column=new T.Mesh(columnGeometry,steel);column.position.set(x,1.3,-5.8);architecture.add(column);
  const ceiling=new T.Mesh(beamGeometry,dark);ceiling.position.set(x,6.2,0);architecture.add(ceiling);
  const light=new T.Mesh(new T.BoxGeometry(.05,.025,7.5),new T.MeshBasicMaterial({color:'#c0cfce'}));light.position.set(x,6.06,.8);architecture.add(light);
 }
 const plinth=new T.Mesh(new T.BoxGeometry(165,.28,3.5),dark);plinth.position.set(68,-3.12,-.55);architecture.add(plinth);
 const rail=new T.Mesh(new T.BoxGeometry(165,.018,.04),new T.MeshBasicMaterial({color:'#c49474'}));rail.position.set(68,-2.87,1.23);architecture.add(rail);
 // The first iteration's instanced metal 43DOU sign is retained in the gallery.
 const glyphs={'4':['10001','10001','10001','11111','00001','00001','00001'],'3':['11111','00001','00001','01111','00001','00001','11111'],'D':['11110','10001','10001','10001','10001','10001','11110'],'O':['01110','10001','10001','10001','10001','10001','01110'],'U':['10001','10001','10001','10001','10001','10001','01110']};
 const letters='43DOU'.split(''),n=letters.reduce((s,l)=>s+glyphs[l].join('').split('1').length-1,0),sign=new T.InstancedMesh(new T.BoxGeometry(.18,.18,.22),silver,n),dummy=new T.Object3D();let instance=0;
 letters.forEach((l,i)=>glyphs[l].forEach((row,r)=>[...row].forEach((c,j)=>{if(c==='1'){dummy.position.set(-2.95+i*1.25+j*.21,5-r*.21,-5.4);dummy.updateMatrix();sign.setMatrixAt(instance++,dummy.matrix)}})));scene.add(sign);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=128;shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d');const gradient=sc.createRadialGradient(64,64,2,64,64,62);gradient.addColorStop(0,'#0009');gradient.addColorStop(1,'#0000');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);const shadowTexture=new T.CanvasTexture(shadowCanvas);textures.push(shadowTexture);
 const data=window.SHOWROOM_DATA.exhibits;
 for(const [i,p] of data.entries()){
  const group=new T.Group();group.userData.exhibit=p.id;group.position.set(i*5.15,.3,0);group.rotation.y=(i%2?-.1:.08);scene.add(group);
  const border=new T.Mesh(backGeometry,silver);border.position.z=-.14;group.add(border);
  const shell=new T.Mesh(geometry,steel);group.add(shell);shell.userData.id=p.id;hits.push(shell);
  const surface=new T.MeshBasicMaterial({color:p.surface,toneMapped:false});const art=new T.Mesh(artGeometry,surface);art.position.z=.16;art.renderOrder=10;art.userData.id=p.id;group.add(art);hits.push(art);
  const cap=new T.Mesh(new T.BoxGeometry(3.8,.09,.5),dark);cap.position.set(0,-2.4,0);group.add(cap);
  const stripMat=new T.MeshBasicMaterial({color:'#d0926c'});const strip=new T.Mesh(new T.BoxGeometry(2.8,.022,.06),stripMat);strip.position.set(0,-2.49,.14);group.add(strip);
  for(const side of [-1,1]){const cable=new T.Mesh(new T.CylinderGeometry(.009,.009,3.3,4),silver);cable.position.set(side*1.4,3.9,-.04);group.add(cable)}
  const reflectionMat=new T.MeshBasicMaterial({color:p.surface,transparent:true,opacity:.16,depthWrite:false,toneMapped:false});
  const reflection=new T.Mesh(artGeometry,reflectionMat);reflection.position.set(i*5.15,-6.1,.16);reflection.scale.y=-1;scene.add(reflection);
  const shadow=new T.Mesh(new T.PlaneGeometry(5.7,3.2),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,opacity:.8}));shadow.rotation.x=-Math.PI/2;shadow.position.set(i*5.15,-2.88,0);scene.add(shadow);
  const record={id:p.id,group,art,surface,reflection,reflectionMat,shadow,stripMat,targetX:i*5.15,targetScale:1,slot:i,loaded:false};panels.set(p.id,record);
 }
 let state=window.SHOWROOM.state(),list=state.list,selected=state.index,progress=selected,target=selected,motionPaused=state.paused,blocked=false,dead=false,last=0,px=0,py=0,drag=null,settleTimer,raf;
 const look=new T.Vector3(),lookTarget=new T.Vector3();let distance=13.5,centerY=.3,hover=null;
 const loadLogo=record=>{
  if(record.loaded)return;record.loaded=true;const p=data.find(p=>p.id===record.id);
  loader.load(p.logo,texture=>{
   // One contained logo on a plain brand-compatible field. Canvas is used only
   // to preserve the source mark's proportions within a fixed exhibit surface.
   const c=document.createElement('canvas');c.width=mobile()?512:1024;c.height=Math.round(c.width*4.32/3.32);const ctx=c.getContext('2d');ctx.fillStyle=p.surface;ctx.fillRect(0,0,c.width,c.height);
   const image=texture.image,maxW=c.width*.76,maxH=c.height*.62,s=Math.min(maxW/image.width,maxH/image.height);ctx.drawImage(image,(c.width-image.width*s)/2,(c.height-image.height*s)/2,image.width*s,image.height*s);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(map);record.surface.color.set('white');record.surface.map=map;record.surface.needsUpdate=true;record.reflectionMat.color.set('white');record.reflectionMat.map=map;record.reflectionMat.needsUpdate=true;texture.dispose();canvas.dataset.logosLoaded=String(Number(canvas.dataset.logosLoaded||0)+1);invalidate();
  },undefined,()=>{record.loaded=false;canvas.dataset.logoError=record.id;console.warn('Brand mark could not load:',p.logo)})
 };
 function prefetch(){for(let i=Math.max(0,selected-2);i<=Math.min(list.length-1,selected+3);i++)loadLogo(panels.get(list[i].id))}
 function refreshFilter(){state=window.SHOWROOM.state();list=state.list;selected=state.index;target=selected;progress=selected;
  for(const record of panels.values()){const i=list.findIndex(p=>p.id===record.id);record.slot=i;record.group.visible=record.reflection.visible=record.shadow.visible=i>=0;if(i>=0){record.targetX=i*5.15;record.group.position.x=record.targetX;record.reflection.position.x=record.targetX;record.shadow.position.x=record.targetX}}
  camera.position.x=selected*5.15+.8;look.set(selected*5.15,centerY,0);canvas.dataset.projects=String(list.length);prefetch();invalidate();
 }
 function resize(){
  const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile()?1.35:1.75));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=44;
  const filterBottom=document.getElementById('filters').getBoundingClientRect().bottom+22;
  const infoTop=document.getElementById('projectInfo').getBoundingClientRect().top-20;
  const available=Math.max(140,infoTop-filterBottom),desiredY=(filterBottom+infoTop)/2;
  distance=Math.max(9.8,4.9/(2*Math.tan(T.MathUtils.degToRad(22))*(available/h)*.88));
  camera.setViewOffset(w,h,0,h/2-desiredY,w,h);camera.updateProjectionMatrix();invalidate();
 }
 function invalidate(){if(dead||raf)return;raf=requestAnimationFrame(frame)}
 function setTarget(i){target=Math.max(0,Math.min(list.length-1,i));selected=Math.round(target);prefetch();if(reduced.matches)progress=target;invalidate()}
 window.addEventListener('exhibition:select',e=>{selected=e.detail.index;setTarget(selected);resize()});
 window.addEventListener('exhibition:filter',refreshFilter);
 window.addEventListener('exhibition:motion',e=>{motionPaused=e.detail.paused;invalidate()});
 window.addEventListener('exhibition:pause',()=>{blocked=true});window.addEventListener('exhibition:resume',()=>{blocked=false;invalidate()});
 window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate()});
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function hit(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(hits).find(h=>h.object.parent.visible)?.object.userData.id}
 canvas.addEventListener('pointerdown',e=>{if(blocked||e.button!==0)return;drag={x:e.clientX,y:e.clientY,progress:target,moved:false};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';clearTimeout(settleTimer)});
 canvas.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>8)drag.moved=true;const movement=Math.abs(dx)>=Math.abs(dy)?-dx:-dy;setTarget(drag.progress+movement/(mobile()?innerWidth*.68:360));return}
  px=(e.clientX/innerWidth-.5)*2;py=(e.clientY/innerHeight-.5)*2;
  if(e.pointerType==='mouse'){hover=hit(e);canvas.style.cursor=hover?'pointer':'grab';invalidate()}
 });
 canvas.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);canvas.style.cursor='grab';if(moved){setTarget(Math.round(target));emit('focus',{index:Math.round(target)})}else{const id=hit(e);if(id){const i=list.findIndex(p=>p.id===id);setTarget(i);emit('focus',{index:i});emit('open',{id})}}});
 canvas.addEventListener('pointercancel',()=>{drag=null;setTarget(Math.round(target));emit('focus',{index:Math.round(target)})});
 canvas.addEventListener('wheel',e=>{if(blocked||e.ctrlKey)return;e.preventDefault();const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;setTarget(target+delta*(e.deltaMode===1?.035:.0022));clearTimeout(settleTimer);settleTimer=setTimeout(()=>{setTarget(Math.round(target));emit('focus',{index:Math.round(target)})},170)},{passive:false});
 function frame(ms){raf=null;if(dead||document.hidden||blocked)return;
  if(renderer.software&&ms-last<40){invalidate();return}
  const dt=Math.min(.06,(ms-last)/1000||.016);last=ms;const ease=reduced.matches?1:1-Math.exp(-dt*7.5);progress+=(target-progress)*ease;
  const focus=Math.round(progress);if(focus!==Number(canvas.dataset.focusIndex)){canvas.dataset.focusIndex=String(focus);emit('focus',{index:focus});resize()}
  const parallax=motionPaused||reduced.matches?0:px*.14;
  const tx=progress*5.15+.65+parallax,ty=1.05-(motionPaused?0:py*.05);
  camera.position.x+=(tx-camera.position.x)*ease;camera.position.y+=(ty-camera.position.y)*ease;camera.position.z+=(distance-camera.position.z)*ease;
  lookTarget.set(progress*5.15,centerY,0);look.lerp(lookTarget,ease);camera.lookAt(look);
  warm.position.set(progress*5.15-4.5,4,3);cool.position.set(progress*5.15+5,3.4,0);
  for(const p of list){const r=panels.get(p.id),diff=r.slot-progress,active=Math.abs(diff)<.5;const near=Math.abs(diff)<5;
   r.group.visible=r.reflection.visible=r.shadow.visible=near;if(!near)continue;
   const bob=motionPaused||reduced.matches?0:Math.sin(ms*.0007+r.slot)*.035;
   r.group.position.y=.3+bob;
   const rotation=Math.max(-.28,Math.min(.28,-diff*.15))+(active?-.1:0);r.group.rotation.y+=(rotation-r.group.rotation.y)*ease;
   const s=active?1.025:.96;r.group.scale.lerp(new T.Vector3(s,s,s),ease);r.stripMat.color.set(r.id===hover||active?'#ffc69a':'#6e7777');
   r.reflection.position.y=-5.8-r.group.position.y;r.reflection.rotation.y=r.group.rotation.y;r.reflection.scale.set(s,-s,s);
  }
  renderer.render(scene,camera);
  if(!canvas.dataset.ready){canvas.dataset.ready='true';canvas.dataset.engine=renderer.software?'three-software-projection':'three-webgl';emit('ready')}
  const moving=Math.abs(target-progress)>.001||Math.abs(camera.position.z-distance)>.01||Math.abs(camera.position.x-tx)>.01;
  if(moving||(!motionPaused&&!reduced.matches))invalidate();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;cancelAnimationFrame(raf);emit('unavailable')});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 window.addEventListener('pagehide',()=>{dead=true;cancelAnimationFrame(raf);clearTimeout(settleTimer);renderer.dispose();const geos=new Set(),mats=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())},{once:true});
 resize();camera.position.set(selected*5.15+.65,1.05,distance+1.4);look.set(selected*5.15,centerY,0);refreshFilter();
}

/* Software projection for browsers without WebGL. Shares the actual Three.js
   scene graph, camera matrices, logo textures and raycast interaction. */
import * as T from './vendor/three.module.min.js';
export class ProjectedRenderer {
 constructor(canvas){this.domElement=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas rendering unavailable');this.capabilities={getMaxAnisotropy:()=>1};this.ratio=1;this.width=1;this.height=1;this.software=true}
 setPixelRatio(n){this.ratio=Math.min(n,1.25)}
 setSize(w,h){this.width=w;this.height=h;this.domElement.width=w*this.ratio;this.domElement.height=h*this.ratio}
 dispose(){}
 render(scene,camera){
  const ctx=this.ctx,w=this.width,h=this.height;ctx.setTransform(this.ratio,0,0,this.ratio,0,0);ctx.globalAlpha=1;ctx.fillStyle='#101820';ctx.fillRect(0,0,w,h);
  const bg=ctx.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,w*.8);bg.addColorStop(0,'#263743');bg.addColorStop(1,'#0b1117');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  scene.updateMatrixWorld();camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),draw=[];
  const project=v=>{const q=v.clone().applyMatrix4(vp);return {x:(q.x*.5+.5)*w,y:(.5-q.y*.5)*h,z:q.z}};
  const fog=scene.fog?.color||new T.Color('#101820');
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||obj.isInstancedMesh||!obj.material||obj.material.opacity===0)return;
   // The ground is drawn as a shaded plane and projected grid below; its very
   // large triangles cross the near plane and should not be clipped as objects.
   if(obj.geometry.type==='PlaneGeometry'&&obj.geometry.parameters.width>50)return;
   const exhibit=obj.parent.userData.exhibit;const sortDepth=-new T.Vector3().setFromMatrixPosition(exhibit?obj.parent.matrixWorld:obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z;
   const mat=obj.material,geo=obj.geometry,position=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index;
   const count=idx?idx.count:position.count;
   for(let n=0;n<count;n+=3){
    const ids=[0,1,2].map(j=>idx?idx.getX(n+j):n+j),world=ids.map(i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld));
    const pts=world.map(project);if(pts.some(p=>p.z>1||p.z< -1)||pts.every(p=>p.x< -50)||pts.every(p=>p.x>w+50)||pts.every(p=>p.y< -50)||pts.every(p=>p.y>h+50))continue;
    const area=(pts[1].x-pts[0].x)*(pts[2].y-pts[0].y)-(pts[1].y-pts[0].y)*(pts[2].x-pts[0].x);
    if(area>=0&&mat.side!==T.DoubleSide&&obj.scale.y>0)continue;
    const depth=world.reduce((s,v)=>s+v.distanceTo(camera.position),0)/3;
    const normal=new T.Vector3().subVectors(world[1],world[0]).cross(new T.Vector3().subVectors(world[2],world[0])).normalize();
    const lit=mat.isMeshBasicMaterial?1:.37+Math.max(0,normal.dot(new T.Vector3(-.3,.7,1).normalize()))*.8;
    const color=mat.color.clone().multiplyScalar(lit).lerp(fog,Math.min(.8,1-Math.exp(-.00048*depth*depth)));
    draw.push({pts,depth,sortDepth,exhibit:exhibit?1:0,order:obj.renderOrder||0,color:'#'+color.getHexString(T.SRGBColorSpace),alpha:mat.opacity??1,image:mat.map?.image,uv:uv?ids.map(i=>({u:uv.getX(i),v:uv.getY(i)})):null});
   }
  });
  // Real-world floor grid projected with the same camera, with depth fade.
  ctx.strokeStyle='#647d8b';ctx.lineWidth=.65;const focus=camera.position.x;
  for(let i=-18;i<20;i++){const x=Math.floor(focus/2)*2+i*2;const a=project(new T.Vector3(x,-2.9,5)),b=project(new T.Vector3(x,-2.9,-25));if(a.z<1&&b.z<1){ctx.globalAlpha=.12;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}
  for(let z=4;z> -24;z-=2){const a=project(new T.Vector3(focus-35,-2.9,z)),b=project(new T.Vector3(focus+35,-2.9,z));ctx.globalAlpha=.07+(z+24)/260;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  draw.sort((a,b)=>a.exhibit-b.exhibit||b.sortDepth-a.sortDepth||a.order-b.order||b.depth-a.depth);
  for(const face of draw){const [a,b,c]=face.pts;ctx.globalAlpha=face.alpha;
   if(face.image&&face.uv){
    const image=face.image,iw=image.width,ih=image.height;
    const [u0,u1,u2]=face.uv.map(q=>({x:q.u*iw,y:(1-q.v)*ih}));
    const den=u0.x*(u1.y-u2.y)+u1.x*(u2.y-u0.y)+u2.x*(u0.y-u1.y);if(Math.abs(den)<.00001)continue;
    const A=(a.x*(u1.y-u2.y)+b.x*(u2.y-u0.y)+c.x*(u0.y-u1.y))/den;
    const B=(a.y*(u1.y-u2.y)+b.y*(u2.y-u0.y)+c.y*(u0.y-u1.y))/den;
    const C=(a.x*(u2.x-u1.x)+b.x*(u0.x-u2.x)+c.x*(u1.x-u0.x))/den;
    const D=(a.y*(u2.x-u1.x)+b.y*(u0.x-u2.x)+c.y*(u1.x-u0.x))/den;
    const E=(a.x*(u1.x*u2.y-u2.x*u1.y)+b.x*(u2.x*u0.y-u0.x*u2.y)+c.x*(u0.x*u1.y-u1.x*u0.y))/den;
    const F=(a.y*(u1.x*u2.y-u2.x*u1.y)+b.y*(u2.x*u0.y-u0.x*u2.y)+c.y*(u0.x*u1.y-u1.x*u0.y))/den;
    const mx=(a.x+b.x+c.x)/3,my=(a.y+b.y+c.y)/3;const expand=p=>{const d=Math.hypot(p.x-mx,p.y-my);return {x:p.x+(p.x-mx)/d*.55,y:p.y+(p.y-my)/d*.55}};const [aa,bb,cc]=[a,b,c].map(expand);ctx.save();ctx.beginPath();ctx.moveTo(aa.x,aa.y);ctx.lineTo(bb.x,bb.y);ctx.lineTo(cc.x,cc.y);ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,E,F);ctx.drawImage(image,0,0);ctx.restore();
   }else{ctx.fillStyle=face.color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.fill()}
  }
  ctx.globalAlpha=1;
 }
}

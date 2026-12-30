import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {combOffsets,normalizeHandControls} from './tool-control.js';
import {createHandRig} from './hand-rig.js';
import {createBristleFlex,createFlatBristleFlex,createPaintParticles,createContactShadow} from './brush-motion.js';
import {broadHalfWidth} from './broad-brush.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

function proceduralToolTexture(kind){
 const w=64,h=128,bytes=new Uint8Array(w*h*4),wood=kind==='wood';
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h;
  // Anisotropic grain follows the long axis of the handle or hair. All
  // patterns are generated, with no photograph or third-party texture.
  const bend=.017*Math.sin(v*15)+.009*Math.sin(v*37+u*4);
  const grain=Math.sin((u+bend)*Math.PI*2*(wood?11:25));
  const fine=Math.sin((u+bend*.3)*Math.PI*2*(wood?31:43)+.28*Math.sin(v*17));
  const noise=Math.sin(x*12.9898+y*78.233)*43758.5453,n=noise-Math.floor(noise)-.5;
  const dark=Math.max(0,-grain)*(.6+.4*Math.max(0,-fine));
  const g=wood?1-.24*dark+.045*fine+.035*n:.82+.13*grain+.07*fine+.025*n,i=(y*w+x)*4;
  bytes[i]=clamp(Math.round((wood?190:255)*g),0,255);bytes[i+1]=clamp(Math.round((wood?141:250)*g),0,255);bytes[i+2]=clamp(Math.round((wood?94:238)*g),0,255);bytes[i+3]=255;
 }
 const t=new THREE.DataTexture(bytes,w,h);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}


// All tools use a surface-contact origin. The rest of the tool is above it.
export function createHeldTool(scene){
 const root=new THREE.Group(),yaw=new THREE.Group(),shaft=new THREE.Group();root.name='held-tool';root.add(yaw);yaw.add(shaft);root.visible=false;scene.add(root);
 const hand=createHandRig(shaft),particles=createPaintParticles(scene),shadow=createContactShadow(particles.root);
 const wood=new THREE.MeshStandardMaterial({color:'#e6cfa8',map:proceduralToolTexture('wood'),roughness:.62}),metal=new THREE.MeshStandardMaterial({color:'#bec9cb',metalness:.76,roughness:.28}),rubber=new THREE.MeshStandardMaterial({color:'#292d2b',roughness:.8}),glass=new THREE.MeshPhysicalMaterial({color:'#b9d8d0',roughness:.25,metalness:.1,clearcoat:.7}),ink=new THREE.MeshStandardMaterial({color:'#174f71',roughness:.64}),bristleMat=new THREE.MeshStandardMaterial({color:'#174f71',map:proceduralToolTexture('hair'),roughness:.79,vertexColors:true});
 const groups={};const make=id=>{const g=new THREE.Group();g.name=id;g.visible=false;shaft.add(g);groups[id]=g;return g;};
 function rod(g,a,b,r1,r2,mat,heightSegments=1){const av=new THREE.Vector3(...a),v=new THREE.Vector3(...b).sub(av),o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,v.length(),10,heightSegments),mat);o.position.copy(av).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(o);return o;}
 function sphere(g,x,y,z,r,mat){const o=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),mat);o.position.set(x,y,z);g.add(o);return o;}
 const needle=make('needle');rod(needle,[0,0,0],[0,.48,0],.009,.025,metal);rod(needle,[0,.44,0],[0,1.48,0],.055,.075,wood);
 const drop=make('drop');rod(drop,[0,0,0],[0,.42,0],.018,.052,glass);rod(drop,[0,.42,0],[0,1.17,0],.052,.085,glass);const liquid=rod(drop,[0,.16,0],[0,.95,0],.017,.032,ink),bulb=sphere(drop,0,1.22,0,.13,rubber);bulb.scale.y=1.65;
 const spray=make('spray'),bristles=[];rod(spray,[0,.28,0],[0,.51,0],.063,.052,wood);rod(spray,[0,.48,0],[0,1.62,0],.052,.034,wood);const binding=new THREE.MeshStandardMaterial({color:'#a18a61',roughness:.91});for(let j=0;j<6;j++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.063-j*.0017,.006,6,18),binding);ring.rotation.x=Math.PI/2;ring.position.y=.32+j*.024;spray.add(ring);}
 // Each of the 17 flexing rods is a miniature cluster of 5 curved horsehair
 // fibers (85 strands); roots remain inside the wrapped wooden ferrule.
 for(let i=0;i<17;i++){
  const x=(i-8)*.0105,z=((i%3)-1)*.012;
  const low=new THREE.Vector3(x*1.48,(i%4)*.007,z),high=new THREE.Vector3(x*.55,.347,z*.5),len=high.distanceTo(low);
  const parts=[];
  for(let f=0;f<5;f++){
   const a=f*Math.PI*2/5+i*.7,cx=Math.cos(a)*.0058,cz=Math.sin(a)*.0058;
   const fiber=new THREE.CylinderGeometry(.00165,.00105,len,5,7),pos=fiber.attributes.position,colors=[];
   for(let k=0;k<pos.count;k++){
    const u=(pos.getY(k)+len*.5)/len;
    pos.setX(k,pos.getX(k)+cx*(1.2-.45*u)+.0028*Math.sin(u*Math.PI)*Math.sin(i+f*.6));
    pos.setZ(k,pos.getZ(k)+cz*(1.15-.40*u)+.0023*Math.sin(u*Math.PI)*Math.cos(i*1.7+f));
    const v=.54+.34*(1-u)+.06*Math.sin(i*2+f);colors.push(v,v*.96,v*.91);
   }
   fiber.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));fiber.computeVertexNormals();parts.push(fiber);
  }
  const geo=mergeGeometries(parts,false);for(const part of parts)part.dispose();
  geo.parameters={height:len};const b=new THREE.Mesh(geo,bristleMat);b.name='brush-bristle-'+i;b.position.copy(low).add(high).multiplyScalar(.5);
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),high.clone().sub(low).normalize());
  b.userData.modelPos=b.position.clone();b.userData.modelQuat=b.quaternion.clone();b.userData.rootPoint=high;b.userData.tipPoint=low;b.userData.bundleCount=17;
  b.userData.fiberCount=5;b.userData.flex=createBristleFlex(b,i);spray.add(b);bristles.push(b);
 }
 // Flat broad brush: wide thin hair face, crimped rectangular ferrule,
 // and a flattened wooden handle. Hair width follows the actual stamp.
 const broad=make('broad'),broadHairMat=bristleMat.clone();
 const broadGeo=new THREE.BoxGeometry(2,.36,.084,18,9,1),broadPos=broadGeo.attributes.position;
 const broadColors=[];
 for(let i=0;i<broadPos.count;i++){
  const u=(broadPos.getY(i)+.18)/.36;
  broadPos.setX(i,broadPos.getX(i)*(1-.16*u));
  broadPos.setZ(i,broadPos.getZ(i)*(.24+.76*u));
  const wet=.72+.28*u;broadColors.push(wet,wet,wet);
 }
 broadGeo.setAttribute('color',new THREE.Float32BufferAttribute(broadColors,3));broadGeo.computeVertexNormals();broadHairMat.vertexColors=true;
 const broadHair=new THREE.Mesh(broadGeo,broadHairMat);broadHair.name='broad-brush-hair';broadHair.position.y=.18;broad.add(broadHair);
 const broadFlex=createFlatBristleFlex(broadHair);
 const broadFerrule=new THREE.Mesh(new THREE.BoxGeometry(2,.20,.12),metal);broadFerrule.name='broad-brush-ferrule';broadFerrule.position.y=.445;broad.add(broadFerrule);
 const broadCrimp=new THREE.Mesh(new THREE.BoxGeometry(2,.026,.132),metal);broadCrimp.name='broad-brush-crimp';broadCrimp.position.y=.365;broad.add(broadCrimp);
 const broadNeck=rod(broad,[0,.51,0],[0,.75,0],.079,.082,wood,2);broadNeck.scale.z=.65;
 const broadHandle=rod(broad,[0,.69,0],[0,1.63,0],.082,.041,wood,4);broadHandle.name='broad-brush-handle';broadHandle.scale.z=.66;
 const beadMat=new THREE.MeshStandardMaterial({color:'#174f71',roughness:.22,metalness:0});
 const wetTips=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),beadMat,17);wetTips.name='wet-bristle-beads';wetTips.frustumCulled=false;wetTips.count=0;spray.add(wetTips);
 // Chamfered walnut comb rail; its separate steel pins end at the exact
 // surface-coordinate offsets used by the fluid interaction.
 const comb=make('comb'),railShape=new THREE.Shape();
 railShape.moveTo(-.48,-.05);railShape.lineTo(.48,-.05);railShape.quadraticCurveTo(.50,-.05,.50,-.028);railShape.lineTo(.50,.028);railShape.quadraticCurveTo(.50,.05,.48,.05);railShape.lineTo(-.48,.05);railShape.quadraticCurveTo(-.50,.05,-.50,.028);railShape.lineTo(-.50,-.028);railShape.quadraticCurveTo(-.50,-.05,-.48,-.05);
 const railGeo=new THREE.ExtrudeGeometry(railShape,{depth:.115,steps:1,bevelEnabled:true,bevelThickness:.014,bevelSize:.013,bevelSegments:2,curveSegments:4});railGeo.translate(0,0,-.0575);
 const combWood=wood.clone();combWood.color.set('#b49a70');combWood.roughness=.70;
 const bar=new THREE.Mesh(railGeo,combWood),teeth=[];bar.name='comb-beveled-rail';bar.position.set(0,.46,.28);comb.add(bar);
 const handle=rod(comb,[0,.46,.28],[0,1.13,.68],.063,.048,combWood,3);handle.name='comb-wood-handle';
 const collar=rod(comb,[0,.46,.28],[0,.57,.346],.074,.074,metal,1);collar.name='comb-metal-collar';
 const pinMaterial=new THREE.MeshStandardMaterial({color:'#b2bfc0',metalness:.78,roughness:.39});
 const pinGeo=new THREE.LatheGeometry([new THREE.Vector2(.0018,-.5),new THREE.Vector2(.007,-.438),new THREE.Vector2(.0085,-.37),new THREE.Vector2(.0085,.49),new THREE.Vector2(.001,.5)],9);
 for(let i=0;i<19;i++){const pin=new THREE.Mesh(pinGeo,pinMaterial);pin.name='comb-pin-'+i;comb.add(pin);teeth.push(pin);}
 const pinFrom=new THREE.Vector3(),pinTo=new THREE.Vector3(),pinVec=new THREE.Vector3();
 const air=make('air');rod(air,[0,0,0],[0,1.35,0],.038,.058,wood);rod(air,[0,0,0],[0,.18,0],.043,.045,metal);rod(air,[0,1.24,0],[0,1.40,0],.06,.062,wood);
 const swirl=make('swirl');const curl=new THREE.Mesh(new THREE.TorusGeometry(.15,.021,8,30,Math.PI*1.65),metal);curl.rotation.x=-Math.PI/2;swirl.add(curl);rod(swirl,[0,.025,0],[0,.48,0],.02,.035,metal);rod(swirl,[0,.45,0],[0,1.40,0],.06,.04,wood);
 let showHand=true,trayBounds=null;let active='',profiles={brush:{},comb:{}},lastKey='',basePitch=0,contactNow=false,dipNow=false,chargeNow=1,speedNow=0,pressureNow=.6,flickPulse=0,flickTarget=0,lastX=null,lastZ=null,lastTime=0;
 let settings=normalizeHandControls(),surfaceNow=.258,currentColor='#174f71',trayScaleNow=1;
 const dryInk=new THREE.Color('#66503c'),wetInk=new THREE.Color(),bristleBend=new THREE.Quaternion(),axisX=new THREE.Vector3(1,0,0),axisY=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3(),pivot=new THREE.Vector3(),beadPose=new THREE.Object3D(),beadTip=new THREE.Vector3(),shadowPalm=new THREE.Vector3(),shadowTip=new THREE.Vector3();
 function configure(brush={},combProfile={}){profiles={brush,comb:combProfile};lastKey='';}
 function setControlSettings(next={}){settings=normalizeHandControls({...settings,...next});hand.setControls(settings);particles.setReduced(settings.reduceMotion);if(settings.reduceMotion)flickPulse=flickTarget=0;return {...settings};}
 function update({tool,color,angle=0,tilt=28,contact=false,x,z,radius=.25,tipY,y,surfaceY,trayScale=1,bounds=null,loading=false,loadColor,loadLevel,charge=1,speed,pressure=.6,flick=0,handedness}){
  if(handedness&&handedness!==settings.handedness)setControlSettings({handedness});
  if(active!==tool){for(const [id,g] of Object.entries(groups))g.visible=id===tool;active=tool;flickPulse=flickTarget=0;}
  chargeNow=clamp(Number.isFinite(loadLevel)?loadLevel:Number.isFinite(charge)?charge:1);dipNow=loading;contactNow=contact;pressureNow=clamp(Number.isFinite(pressure)?pressure:.6);
  currentColor=loading?(loadColor??color):color;wetInk.set(currentColor);ink.color.copy(dryInk).lerp(wetInk,loading?1:.12+.88*chargeNow);bristleMat.color.set('#9b815a').lerp(wetInk,.20+.58*chargeNow);bristleMat.roughness=.82-.22*chargeNow;beadMat.color.copy(wetInk);broadHairMat.color.copy(bristleMat.color);broadHairMat.roughness=bristleMat.roughness;
  let now=typeof performance!=='undefined'?performance.now():Date.now();
  speedNow=Number.isFinite(speed)?clamp(speed):lastX===null?0:Math.min(1,Math.hypot(x-lastX,z-lastZ)/Math.max(1,now-lastTime)*120);
  lastX=x;lastZ=z;lastTime=now;if(flick>0)triggerFlick(flick,{visual:false});
  const key=[tool,radius,profiles.brush.shape,profiles.brush.size,profiles.comb.teeth,profiles.comb.spacing,profiles.comb.stagger,profiles.comb.tip,profiles.comb.curve,profiles.comb.wave].join('|');
  if(key!==lastKey){lastKey=key;const bp=profiles.brush,cp=profiles.comb,width=bp.shape==='fan'?2.2:bp.shape==='point'?.48:1;
   bristles.forEach((o,i)=>{o.visible=bp.shape!=='point'||i>=6&&i<=10;const root=o.userData.rootPoint,tip=o.userData.tipPoint.clone();tip.x=root.x+(tip.x-root.x)*width;const v=root.clone().sub(tip).normalize(),len=o.geometry.parameters.height;
    o.quaternion.setFromUnitVectors(axisY,v);o.position.copy(root).addScaledVector(v,-len*.5);o.scale.set(bp.size??1,1,bp.size??1);o.userData.restPos=o.position.clone();o.userData.restQuat=o.quaternion.clone();o.userData.length=len;o.userData.flex.reset();});
   const offsets=combOffsets({teeth:cp.teeth??7,spacing:cp.spacing??.39,stagger:cp.stagger??0,curve:cp.curve??0,wave:cp.wave??0},radius,0);teeth.forEach((o,i)=>{o.visible=i<offsets.length;if(o.visible){pinFrom.set(offsets[i].x,0,offsets[i].y);pinTo.set(offsets[i].x,.46,.28);pinVec.copy(pinTo).sub(pinFrom);
    o.position.copy(pinFrom).addScaledVector(pinVec,.5);const thick=Math.max(.60,Math.min(1.9,(cp.tip??.17)/.17));o.scale.set(thick,pinVec.length(),thick);o.quaternion.setFromUnitVectors(axisY,pinVec.normalize());}});
   bar.scale.x=Math.max(.18,(offsets.at(-1).x-offsets[0].x)+.075);
  }
  if(tool==='broad'){
   const w=broadHalfWidth(radius,pressureNow);broadHair.scale.x=Math.max(.002,w);broadFerrule.scale.x=Math.max(.055,w*.86);broadCrimp.scale.x=broadFerrule.scale.x;
  }
  const lift=tool==='spray'?(contact?.19:.31):tool==='drop'?(contact?.018:.10):(contact?.003:.09);
  const requestedY=Number.isFinite(tipY)?tipY:Number.isFinite(y)?y:null;trayScaleNow=Math.max(.25,Number.isFinite(trayScale)?trayScale:1);trayBounds=bounds;surfaceNow=Number.isFinite(surfaceY)?surfaceY:requestedY!==null&&!loading?(tool==='spray'&&contact&&requestedY<.348?requestedY-.006:Math.max(.12,requestedY-lift)):.258;
  root.position.set(x,requestedY??(.258+lift),z);yaw.rotation.y=-angle;basePitch=tool==='comb'?0:tool==='air'?Math.PI*.31:tilt*Math.PI/180;shaft.rotation.x=basePitch;
  liquid.visible=chargeNow>.015||loading;liquid.scale.y=Math.max(.025,chargeNow);liquid.position.y=.16+.395*chargeNow;hand.setTarget({tool:tool==='broad'?'spray':tool,contact,loading,speed:speedNow,charge:chargeNow,pressure:pressureNow});root.visible=true;updateShadow();
 }
 function triggerFlick(strength=1,opts={}){
  const n=clamp(Number.isFinite(strength)?strength:1);if(!settings.reduceMotion){flickTarget=Math.max(flickTarget,n);hand.flick(n);}
  if(opts.visual===false||settings.reduceMotion||!root.visible||dipNow||!['spray','drop'].includes(active))return 0;
  root.updateMatrixWorld(true);
  const sources=[];if(active==='spray')for(const b of bristles){if(!b.visible)continue;const pos=b.userData.flex.tip(new THREE.Vector3());b.localToWorld(pos);sources.push(pos);}
  const source=sources.length?sources[Math.floor(sources.length/2)]:root.getWorldPosition(new THREE.Vector3());
  const surfaceY=Number.isFinite(opts.surfaceY)?opts.surfaceY:surfaceNow;
  return particles.spawn({source,sources,center:{x:root.position.x,z:root.position.z},surfaceY,strength:n,pressure:opts.pressure??pressureNow,charge:opts.charge??chargeNow,dropCount:opts.dropCount??(active==='drop'?1:Math.min(11,Math.max(3,profiles.brush.drops??7))),targets:opts.targets??[],color:opts.color??currentColor,tool:active});
 }
 function updateWetTips(){
  if(active!=='spray'||chargeNow<.035&&!dipNow){wetTips.count=0;return;}
  let count=0;for(let i=0;i<bristles.length;i++){const b=bristles[i];if(!b.visible||i%2&&chargeNow<.72&&!dipNow)continue;
   b.userData.flex.tip(beadTip);beadTip.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position);beadPose.position.copy(beadTip);beadPose.quaternion.copy(b.quaternion);
   const size=(dipNow?.016:.009+.006*chargeNow)*(1+.07*Math.sin(i*2.1)),elongation=1+.4*flickPulse;
   beadPose.scale.set(size/Math.sqrt(elongation),size*elongation,size/Math.sqrt(elongation));beadPose.updateMatrix();wetTips.setMatrixAt(count++,beadPose.matrix);
  }wetTips.count=count;wetTips.instanceMatrix.needsUpdate=true;
 }
 function updateShadow(){root.updateMatrixWorld(true);root.getWorldPosition(shadowTip);hand.root.getObjectByName('palm').getWorldPosition(shadowPalm);shadow.place({tipPosition:shadowTip,palmPosition:shadowPalm,surfaceY:surfaceNow,contact:contactNow,loading:dipNow,scale:trayScaleNow,bounds:trayBounds,handVisible:showHand});}
 let deformationElapsed=0;
 function tick(dt=1/60,simTime=null){
  dt=clamp(Number.isFinite(dt)?dt:1/60,.001,.08);particles.tick(dt,simTime);if(!root.visible){deformationElapsed=0;return;}deformationElapsed+=dt;const deform=deformationElapsed>=1/35,flexDt=Math.min(.08,deformationElapsed);if(deform)deformationElapsed=0;
  const alpha=1-Math.exp(-dt*23);flickPulse+=(flickTarget-flickPulse)*alpha;flickTarget*=Math.exp(-dt*15);hand.tick(dt);
  if(active==='spray'){
   shaft.rotation.x=basePitch+flickPulse*.18;
   for(const b of bristles){if(!b.userData.restQuat||!b.visible)continue;const amount=(flickPulse*.31+(dipNow?.10:contactNow?.025*pressureNow:0))*(.82+.18*Math.abs(b.position.x)*5);bristleBend.setFromAxisAngle(axisX,amount);b.quaternion.copy(b.userData.restQuat).premultiply(bristleBend);
    pivot.copy(axisY).multiplyScalar(b.userData.length*.5).applyQuaternion(b.userData.restQuat).add(b.userData.restPos);tmp.copy(axisY).multiplyScalar(-b.userData.length*.5).applyQuaternion(b.quaternion);b.position.copy(pivot).add(tmp);
    if(deform)b.userData.flex.tick(flexDt,{flick:flickPulse,pressure:pressureNow,speed:speedNow,contact:contactNow,loading:dipNow,reduced:settings.reduceMotion});
   }updateWetTips();
  }else{shaft.rotation.x=basePitch;wetTips.count=0;if(active==='broad'&&deform)broadFlex.tick(flexDt,{pressure:pressureNow,speed:speedNow,contact:contactNow,loading:dipNow,reduced:settings.reduceMotion});}
  const squeeze=active==='drop'?(contactNow?.045+.085*pressureNow:0)+flickPulse*.09:0;bulb.scale.set(1-squeeze,1.65+squeeze*.35,1-squeeze);updateShadow();
 }
 return {root,hand:hand.root,effectRoot:particles.root,particles,configure,update,tick,flick:triggerFlick,setControlSettings,setHandVisible(value){showHand=value!==false;hand.root.visible=showHand;if(root.visible)updateShadow();else shadow.hide();},get handVisible(){return showHand;},
  setAppearance(theme){const schemes={osmanli:['#b7a68a','#705b42'],iran:['#405e75','#bd9b64'],cin:['#48584c','#ab8a56'],japon:['#465a67','#c1bbaa'],hint:['#a05f50','#cda861'],arabic:['#d6c4a6','#a97c36'],italya:['#726e59','#b2a485'],meksika:['#8c5d4f','#d3b379'],afrika:['#8b6b48','#bda56f'],amerika:['#3f5468','#8793a5']};hand.setAppearance(schemes[theme]??schemes.osmanli);particles.clear();},
  hide(){root.visible=false;shadow.hide();lastX=null;lastZ=null;},get effectsActive(){return particles.count>0;},get controlSettings(){return {...settings};}};
}

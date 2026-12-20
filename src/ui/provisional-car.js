// WCO-426 · Esquema provisional (no es el coche real), extraído de viewer.js.
export function buildProvisionalCar(THREE){
  var partMeshes=[],bodyMats=[],hoodPivot=null;
  var g=new THREE.Group();
  var paint=new THREE.MeshStandardMaterial({color:0x7d868e,roughness:0.42,metalness:0.25});
  var paintLow=new THREE.MeshStandardMaterial({color:0x5b636a,roughness:0.5,metalness:0.2});
  bodyMats=[paint,paintLow];
  // Silueta lateral E87 extrusionada (largo X, alto Y, ancho Z)
  var s=new THREE.Shape();
  s.moveTo(-2.02,0.34);s.lineTo(2.02,0.34);s.quadraticCurveTo(2.18,0.38,2.16,0.62);s.quadraticCurveTo(2.14,0.8,1.95,0.86);
  s.lineTo(1.02,0.95);s.lineTo(0.52,1.36);s.quadraticCurveTo(0.42,1.42,-0.05,1.42);s.lineTo(-1.2,1.42);
  s.quadraticCurveTo(-1.8,1.4,-1.98,1.05);s.quadraticCurveTo(-2.1,0.8,-2.06,0.55);s.quadraticCurveTo(-2.04,0.4,-2.02,0.34);
  var bodyGeo=new THREE.ExtrudeGeometry(s,{depth:1.5,bevelEnabled:true,bevelThickness:0.09,bevelSize:0.08,bevelSegments:3,steps:1});
  var body=new THREE.Mesh(bodyGeo,paint);body.position.z=-0.75;body.castShadow=true;body.receiveShadow=true;g.add(body);
  // zócalo inferior
  var skirt=new THREE.Mesh(new THREE.BoxGeometry(3.7,0.2,1.62),paintLow);skirt.position.set(0,0.3,0);skirt.castShadow=true;g.add(skirt);
  // cristales laterales
  var glassMat=new THREE.MeshPhysicalMaterial({color:0x10161c,roughness:0.08,metalness:0.2,transparent:true,opacity:0.92});
  bodyMats.push(glassMat);
  var gs=new THREE.Shape();
  gs.moveTo(0.42,1.02);gs.lineTo(0.52,1.33);gs.lineTo(-0.1,1.35);gs.lineTo(-1.18,1.35);gs.lineTo(-1.72,1.08);gs.lineTo(-1.55,1.02);gs.lineTo(-0.55,1.02);gs.lineTo(-0.5,1.33);gs.lineTo(-0.42,1.02);gs.lineTo(0.05,1.02);gs.lineTo(0.08,1.33);gs.lineTo(0.14,1.02);gs.closePath();
  [0.845,-0.845].forEach(function(z){var gm=new THREE.Mesh(new THREE.ShapeGeometry(gs),glassMat);gm.position.z=z;if(z<0)gm.rotation.y=Math.PI;g.add(gm);});
  // parabrisas y luneta
  var shield=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.52,1.3),glassMat);shield.position.set(0.56,1.18,0);shield.rotation.z=-0.62;g.add(shield);
  var rearG=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.5,1.28),glassMat);rearG.position.set(-1.85,1.16,0);rearG.rotation.z=0.5;g.add(rearG);
  // riñones + faros
  var dark=new THREE.MeshStandardMaterial({color:0x14181b,roughness:0.5,metalness:0.3});
  [-0.28,0.28].forEach(function(z){var k=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.2,0.34),dark);k.position.set(2.14,0.62,z);g.add(k);});
  var lampMat=new THREE.MeshStandardMaterial({color:0xd9e6f2,roughness:0.15,metalness:0.6,emissive:0x2a3d52,emissiveIntensity:0.5});
  [-0.62,0.62].forEach(function(z){var l=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.42),lampMat);l.position.set(2.13,0.72,z);g.add(l);
    var t=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.1,0.4),new THREE.MeshStandardMaterial({color:0x7d1610,roughness:0.3,emissive:0x3d0803,emissiveIntensity:0.6}));t.position.set(-2.1,0.82,z);g.add(t);});
  // capó articulado
  hoodPivot=new THREE.Group();hoodPivot.position.set(1.0,0.97,0);
  var hood=new THREE.Mesh(new THREE.BoxGeometry(1.02,0.045,1.5),paint);hood.position.set(0.5,0.02,0);hood.castShadow=true;hoodPivot.add(hood);g.add(hoodPivot);
  // ===== motor (bajo el capó) =====
  var eng=new THREE.Group();eng.position.set(0.95,0.52,0);g.add(eng);
  var blockMat=new THREE.MeshStandardMaterial({color:0x2c3136,roughness:0.45,metalness:0.7});
  var aluMat=new THREE.MeshStandardMaterial({color:0x9aa2a8,roughness:0.3,metalness:0.85});
  var block=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.34,0.66),blockMat);block.position.y=0.1;block.castShadow=true;eng.add(block);
  var cover=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.11,0.5),new THREE.MeshStandardMaterial({color:0x191d20,roughness:0.35,metalness:0.3}));cover.position.y=0.33;cover.userData.partId="tapa";eng.add(cover);partMeshes.push(cover);
  for(var i=0;i<4;i++){var stripe=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.02,0.05),aluMat);stripe.position.set(0,0.39,-0.15+i*0.1);eng.add(stripe);}
  var vanos=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.07,20),aluMat);vanos.rotation.z=Math.PI/2;vanos.position.set(0.53,0.3,0.14);vanos.userData.partId="vanos";eng.add(vanos);partMeshes.push(vanos);
  var servo=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.2,14),blockMat);servo.rotation.x=Math.PI/2;servo.position.set(0.15,0.42,-0.1);servo.userData.partId="valvetronic";eng.add(servo);partMeshes.push(servo);
  var airbox=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.2,0.34),dark);airbox.position.set(-0.05,0.3,0.52);airbox.userData.partId="caja";eng.add(airbox);partMeshes.push(airbox);
  var thermo=new THREE.Mesh(new THREE.SphereGeometry(0.06,14,12),aluMat);thermo.position.set(0.55,0.12,-0.25);thermo.userData.partId="termostato";eng.add(thermo);partMeshes.push(thermo);
  var vac=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.06,16),blockMat);vac.rotation.z=Math.PI/2;vac.position.set(-0.52,0.3,0.2);vac.userData.partId="bomba-vacio";eng.add(vac);partMeshes.push(vac);
  var brida=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.12,0.16),dark);brida.position.set(-0.52,0.28,-0.22);brida.userData.partId="brida";eng.add(brida);partMeshes.push(brida);
  // radiador frontal
  var rad=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.42,1.15),aluMat);rad.position.set(2.02,0.6,0);rad.userData.partId="radiador";g.add(rad);partMeshes.push(rad);
  // escape por los bajos
  var curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0.6,0.16,0.25),new THREE.Vector3(0,0.13,0.3),new THREE.Vector3(-1.2,0.13,0.3),new THREE.Vector3(-2.0,0.2,0.3)]);
  var exh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,0.045,10),aluMat);g.add(exh);
  // ruedas + frenos + suspensión
  var tireMat=new THREE.MeshStandardMaterial({color:0x0c0d0e,roughness:0.92});
  var hubMat=new THREE.MeshStandardMaterial({color:0xb9c0c6,roughness:0.25,metalness:0.9});
  [[1.38,0.86],[1.38,-0.86],[-1.38,0.86],[-1.38,-0.86]].forEach(function(wp,idx){
    var wheel=new THREE.Group();wheel.position.set(wp[0],0.34,wp[1]);
    var tire=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.23,28),tireMat);tire.rotation.x=Math.PI/2;tire.castShadow=true;wheel.add(tire);
    var hub=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.24,20),hubMat);hub.rotation.x=Math.PI/2;wheel.add(hub);
    for(var k2=0;k2<5;k2++){var spk=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.05,0.245),hubMat);spk.rotation.z=k2*Math.PI*2/5;wheel.add(spk);}
    g.add(wheel);
    if(idx===0){var disc=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.03,24),new THREE.MeshStandardMaterial({color:0xd4d9dd,roughness:0.2,metalness:0.95}));disc.rotation.x=Math.PI/2;disc.position.set(1.38,0.34,0.99);disc.userData.partId="disco";g.add(disc);partMeshes.push(disc);
      var strut=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.55,10),new THREE.MeshStandardMaterial({color:0x8a9298,roughness:0.3,metalness:0.85}));strut.position.set(1.3,0.62,0.82);strut.rotation.x=0.25;strut.userData.partId="amortiguador";g.add(strut);partMeshes.push(strut);}
  });
  return {group:g,bodyMats:bodyMats,partMeshes:partMeshes,hoodPivot:hoodPivot};
}

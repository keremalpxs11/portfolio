"use strict";
// KAÖ-L01. X kanat açıklığı, Y burun yönü, Z mekiğin üst yüzü.
// Three.js sahne dönüşümleri ve perspektif kamera, Canvas üzerinde yüzey çizimi.
// Böylece WebGL kapalı tarayıcılarda da aynı model kullanılabilir.
const Mekik = (() => {
  const V=THREE.Vector3, tau=Math.PI*2;
  const ice=0x1cc9ff, snow=0xe7eef7, navy=0x122743, steel=0x637890, lead=0x334766;
  const parts=Array.from({length:6},()=>[]);
  function face(id,coords,color,detail=0){
    const points=coords.map(p=>new V(...p));
    const normal=new V().subVectors(points[1],points[0]).cross(new V().subVectors(points[2],points[0])).normalize();
    parts[id].push({points,normal,color,detail});
  }
  // Eliptik kesitler arası paneller
  function hull(id,rows,colors,x0=0,n=12){
    const rings=rows.map(([y,w,h,z=0])=>Array.from({length:n},(_,i)=>{
      const a=(i+.5)*tau/n;
      return [x0+w*Math.sin(a),y,z+h*Math.cos(a)];
    }));
    rings.slice(1).forEach((ring,j)=>{
      const before=rings[j], color=colors[j]??snow;
      for(let i=0;i<n;i++){
        const next=(i+1)%n;
        face(id,[before[i],before[next],ring[next],ring[i]],typeof color==="function"?color(i):color);
      }
    });
    face(id,rings[0],lead);face(id,rings.at(-1),navy);
  }
  function plate(id,points,bottom,top,color,side=lead){
    const hi=points.map(([x,y])=>[x,y,top]),lo=points.map(([x,y])=>[x,y,bottom]);
    face(id,lo,side);face(id,hi,color);
    hi.forEach((p,i)=>{const j=(i+1)%hi.length;face(id,[p,hi[j],lo[j],lo[i]],side)});
  }
  function flat(id,points,z,color,kind=1){
    face(id,points.map(([x,y])=>[x,y,z]),color,kind);
  }
  const shell=i=>[0,10,11].includes(i)?snow:[1,9].includes(i)?0xaec2d7:navy;
  // 0 — burun ve cam
  hull(0,[[3.77,.045,.05],[3.57,.21,.145],[3.47,.245,.18],[3.04,.38,.32],[2.5,.56,.46],[1.9,.68,.55],[1.47,.71,.58]],
    [navy,ice,snow,snow,shell,shell]);
  hull(0,[[3.14,.045,.04,.29],[2.8,.265,.15,.35],[2.42,.423,.24,.398],[2.01,.46,.23,.46],[1.85,.38,.1,.48]],
    [navy,0x193b66,0x215486,navy],0,8);
  for(const k of [-1,1]){
    const pane=[[.025,2.94,.42],[.25,2.76,.452],[.392,2.46,.51],[.34,2.31,.586],[.03,2.34,.655]];
    face(0,pane.map(([x,y,z])=>[x*k,y,z]),0x1aa1dd,1);
    face(0,[[.025*k,2.91,.432],[.25*k,2.76,.46],[.34*k,2.59,.5],[.08*k,2.69,.551]],0x83efff,1);
    face(0,[[k*.54,2.4,.12],[k*.67,1.53,.18],[k*.55,1.53,.36]],lead,1);
  }
  // 1 — gövde
  hull(1,[[1.48,.71,.58],[1.4,.72,.58],[1.28,.74,.6],[.86,.79,.61],[.05,.82,.615],[-.67,.86,.6],[-1.4,.88,.6],[-2.19,.86,.56],[-2.32,.86,.56]],
    [navy,0x91a8c8,shell,shell,shell,shell,shell,lead]);
  for(const k of [-1,1]){
    hull(1,[[1.12,.02,.02,0],[.66,.19,.2],[-.32,.22,.285],[-1.8,.23,.31],[-2.21,.22,.27]], [snow,navy,steel,navy],k*.805,8);
    face(1,[[.61*k,1.26,.34],[.69*k,.82,.35],[.74*k,-1.91,.33],[.63*k,-1.94,.43]],navy,1);
    face(1,[[.64*k,.76,.36],[.68*k,.64,.36],[.72*k,-1.8,.36],[.67*k,-1.8,.4]],ice,1);
    for(let i=0;i<5;i++){
      const y=.91-i*.145;
      face(1,[[.29*k,y,.58],[.51*k,y-.05,.48],[.51*k,y-.12,.48],[.29*k,y-.07,.58]],lead,1);
    }
  }
  flat(1,[[-.19,.95],[.19,.95],[.19,.4],[-.19,.4]],.625,navy,4);
  // 2 ve 3 — kök, hücum kenarı, kanat yüzeyi ve uç şeritleri
  for(let id=2;id<=3;id++){
    const k=id===2?-1:1, side=pts=>pts.map(([x,y])=>[k*x,y]);
    plate(id,side([[.68,.95],[1.35,-.22],[3.22,-1.87],[3.22,-2.33],[1.53,-2.16],[.7,-2.25]]),-.18,.08,navy);
    plate(id,side([[.78,.76],[1.38,-.35],[3.06,-1.9],[3.07,-2.19],[1.5,-2.01],[.78,-2.11]]),.085,.15,snow,steel);
    flat(id,side([[.89,.18],[1.22,-.35],[1.46,-1.94],[.88,-1.99]]),.16,0x9db6cc);
    flat(id,side([[1.32,-.49],[1.41,-.57],[1.57,-2.03],[1.47,-2.02]]),.17,lead);
    flat(id,side([[1.52,-.72],[2.96,-1.99],[2.95,-2.12],[1.64,-1.06]]),.165,0xa0b6d0);
    flat(id,side([[2.38,-1.28],[2.74,-1.61],[2.7,-2.15],[2.33,-2.12]]),.18,navy);
    flat(id,side([[2.77,-1.63],[2.87,-1.74],[2.82,-2.17],[2.73,-2.15]]),.185,ice);
    hull(id,[[-1.54,.016,.017,.11],[-1.88,.08,.1,.09],[-2.38,.085,.09,.07],[-2.45,.04,.05,.07]],[ice,navy,ice],k*3.15,6);
    flat(id,side([[1.61,-1.44],[2.19,-1.44],[2.19,-1.85],[1.61,-1.85]]),.19,k<0?0xd4142d:navy,k<0?3:4);
  }
  // 4 — çift dikey kuyruk
  plate(4,[[-.19,-.5],[.19,-.5],[.48,-1.72],[.41,-2.29],[-.41,-2.29],[-.48,-1.72]],.54,.64,steel,navy);
  for(const k of [-1,1]){
    const panel=coords=>coords.map(([y,z])=>[k*(.22+z*.305),y,z]);
    face(4,panel([[-.51,.62],[-1.77,1.79],[-2.15,1.78],[-2.14,1.28],[-2.45,.58]]),snow);
    face(4,panel([[-1.09,.67],[-1.89,1.49],[-2.12,1.49],[-2.11,1.21],[-2.38,.68]]),navy,1);
    face(4,panel([[-1.54,1.56],[-1.77,1.79],[-2.15,1.78],[-2.15,1.57]]),ice,1);
    flat(4,[[.08*k,-.87],[.125*k,-.9],[.22*k,-2.21],[.11*k,-2.21]],.66,ice);
  }
  // 5 — üç motor
  hull(5,[[-2.32,.87,.54],[-2.52,1.01,.59],[-2.69,.96,.55]],[snow,navy]);
  for(const k of [-1,0,1]){
    const f=k===0?1:.78, z=k===0?.21:-.055;
    hull(5,[[-2.61,.395*f,.37*f,z],[-2.76,.396*f,.37*f,z],[-2.85,.315*f,.32*f,z],[-2.94,.33*f,.335*f,z],
      [-3.31+(1-f),.45*f,.43*f,z],[-3.4+(1-f),.45*f,.43*f,z]],[steel,navy,ice,i=>i%2?lead:navy,steel],k*.751,12);
    for(const [i,rad] of [.39,.306,.212,.138].entries()){
      face(5,Array.from({length:18},(_,j)=>[k*.751+rad*f*Math.sin(j*tau/18),-3.414+(1-f)-i*.006,z+rad*f*Math.cos(j*tau/18)]),[navy,ice,0x1272cc,0xd2feff][i],1);
    }
  }
  const camera=new THREE.PerspectiveCamera(40,1,.1,300);
  const projection=new THREE.Matrix4();
  const rotation=new THREE.Quaternion(),mat=new THREE.Matrix4(),light=new V(-.45,.68,.75).normalize();
  const center=parts.map(list=>new THREE.Box3().setFromPoints(list.flatMap(f=>f.points)).getCenter(new V()));
  const origin=new V();
  function project(v,scale,dist){
    const p=v.clone().applyMatrix4(mat);
    const z=p.z;
    p.applyMatrix4(projection);
    const factor=scale*dist/camera.projectionMatrix.elements[5];
    return {x:p.x*factor,y:-p.y*factor,z};
  }
  function moveCamera(distance){
    camera.position.z=distance;
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }
  function orient(rx,ry,rz,pivot){
    rotation.setFromEuler(new THREE.Euler(rx,ry,rz,"ZXY"));
    mat.makeRotationFromQuaternion(rotation);
    mat.setPosition(pivot.clone().negate().applyQuaternion(rotation));
  }
  function slot(i,scale){
    orient(-.36,.22,-.09,origin);
    moveCamera(22);return project(center[i],scale,22);
  }
  function flag(c,x,y,w){
    c.save();c.translate(x,y);c.scale(w,w);
    c.fillStyle="#df1735";c.fillRect(0,0,1,.667);
    for(const [x,r,col] of [[.389,.19,"white"],[.445,.151,"#df1735"]]){
      c.fillStyle=col;c.beginPath();c.arc(x,.333,r,0,tau);c.fill();
    }
    c.fillStyle="#fff";c.beginPath();
    for(let i=0;i<10;i++){
      const r=i%2?.043:.112;
      c.lineTo(.642+Math.cos(i*tau/10)*r,.33+Math.sin(i*tau/10)*r);
    }
    c.fill();c.restore();
  }
  function decal(c,pts,kind){
    let [a,b,,d]=pts;
    if(a.x>b.x){[a,b,d]=[b,a,pts[2]]}
    c.save();c.transform(b.x-a.x,b.y-a.y,(d.x-a.x)*1.5,(d.y-a.y)*1.5,a.x,a.y);
    if(kind===3)flag(c,0,0,1);
    else{
      c.fillStyle="#0e243e";c.fillRect(0,0,1,.667);c.strokeStyle="#47dbff";c.lineWidth=.038;
      c.beginPath();c.ellipse(.5,.34,.43,.13,-.35,0,tau);c.stroke();
      c.beginPath();c.moveTo(.5,.025);c.lineTo(.72,.55);c.lineTo(.5,.455);c.lineTo(.28,.55);c.fillStyle="white";c.fill();
    }
    c.restore();
  }
  function render(c,ids,x,y,scale,rx,ry,rz,options={}){
    c.save();c.translate(x,y);c.lineJoin="round";
    const pivot=options.single?center[ids[0]]:origin;
    orient(rx,ry,rz,pivot);
    const dist=options.distance||22;
    moveCamera(dist);
    const surfaces=[];
    for(const i of ids){
      const ghost=options.missing?.has(i),hot=options.hot===i;
      for(const f of parts[i]){
        if(ghost&&f.detail)continue;
        const pts=f.points.map(p=>project(p,scale,camera.position.z));
        const z=pts.reduce((s,p)=>s+p.z,0)/pts.length;
        const N=f.normal.clone().applyQuaternion(rotation);
        if(N.z<0)N.negate();
        surfaces.push({f,pts,z:z+(f.detail?.105:0),N,ghost,hot,i});
      }
    }
    surfaces.sort((a,b)=>a.z-b.z);
    for(const {f,pts,N,ghost,hot,z} of surfaces){
      c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);c.closePath();
      if(ghost){
        c.fillStyle=hot?"#31eaff68":"#038fe227";
        c.strokeStyle=hot?"#d0ffff":"#65dfff99";c.lineWidth=hot?1.45:.75;
      }else{
        const intensity=.49+.45*Math.max(0,N.dot(light))+.18*N.z+.055*z;
        const rim=Math.pow(1-N.z,3)*48;
        const channel=(shift,spec)=>Math.round(Math.min(255,((f.color>>shift)&255)*intensity+spec*rim));
        const fill=f.color===ice?"#43edff":'rgb('+channel(16,.5)+','+channel(8,.92)+','+channel(0,1.24)+')';
        c.fillStyle=fill;c.strokeStyle=fill;c.lineWidth=.85;
      }
      c.fill();c.stroke();
      if(!ghost){
        if(f.detail>=3&&N.z>.2){c.save();decal(c,pts,f.detail);c.restore();continue}
        if(!f.detail&&scale>24){c.strokeStyle="rgba(7,34,58,.24)";c.lineWidth=.5;c.stroke()}
      }
    }
    c.restore();
  }
  return {render,slot,flag,all:[0,1,2,3,4,5]};
})();

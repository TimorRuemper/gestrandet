/* ================= Regen ================= */
const RN=1000,rainPos=new Float32Array(RN*6);for(let i=0;i<RN;i++){const x=(Math.random()-.5)*50,y=Math.random()*26,z=(Math.random()-.5)*50;rainPos.set([x,y,z,x+.05,y+.6,z],i*6)}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xcfe3ee,transparent:true,opacity:.42}));rain.frustumCulled=false;scene.add(rain);


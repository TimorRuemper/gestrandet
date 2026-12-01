/* ================= Start ================= */
const tick=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
(async()=>{const L=$('#load');
L.textContent='Texturen werden gemalt …';await tick();buildTextures();initMaterials();torchM.userData.f.material.map=TX.flame;torchM.userData.f.material.needsUpdate=true;
L.textContent='Pflanzen wachsen …';await tick();buildTemplates();
L.textContent='Der Dschungel wächst …';await tick();generate();for(const e of E){const k=chunkOf(e.x,e.z);let a=CE.get(k);if(!a)CE.set(k,a=[]);if(e.t!=='crab')a.push(e)}makeCrabs();
L.textContent='Die Karte wird gezeichnet …';await tick();renderMapBase();
L.textContent='Meer und Himmel …';await tick();buildWorldMeshes();buildGrass();setupComposer();resize();
L.textContent='Fast da …';await tick();player.position.set(SPAWN.x,H(SPAWN.x,SPAWN.z),SPAWN.z);player.rotation.y=Math.atan2(-SPAWN.x,-SPAWN.z);yaw=Math.atan2(SPAWN.x,SPAWN.z);camT.copy(player.position);updChunks(SPAWN.x,SPAWN.z,999);
if(sky){const ang=(9-6)/12*Math.PI;sky.material.uniforms.sunPosition.value.set(Math.cos(ang)*.82,Math.sin(ang),.42).normalize();updEnv(performance.now(),ang,true)}
L.remove();const hs=!!store.get(SAVE),best=+store.get(BEST)||0;$('#go-load').hidden=!hs;$('#best').textContent=best?'Bester Lauf: '+fmtDur(best):'';requestAnimationFrame(frame);
if(store.get(AUTO)&&hs){store.del(AUTO);loadGame()}else{store.del(AUTO);$('#intro').hidden=false}
window.__g={TPL,snap:()=>camT.copy(player.position),updChunks,buildChunk,chunkOf,ENV,explore:()=>explored.fill(1),camera,E,ET,rebuildAll,openMap,setView:(y,p,z)=>{yaw=y;pitch=p;zoom=z},structs,chunks,player,makeStruct,openObj,simulate,give,newGame,saveGame,loadGame,SPAWN,H,get S(){return S},get act(){return act},pick,renderer,get composer(){return composer}};
})();
}

/* ================= Objekttypen ================= */
const D=tn=>(e,o,l)=>bake(TPL[l&&TPL[tn+'L']?tn+'L':tn],o,e.x,e.y,e.z,e.ry,e.s,e.sh,e.tint);
const ET={
palm:{n:'Kokospalme',r:.8,blk:.35,ph:12,lod:2,res:{coco:[3,.4],frond:[4,2]},draw(e,o,l){const T=TPL['palm'+e.v+(l?'L':'')];bake(T,o,e.x,e.y,e.z,e.ry,e.s,1,e.tint);if(e.res.coco>0&&l<2)bake(TPL['coco'+Math.min(3,e.res.coco)],o,e.x,e.y,e.z,e.ry,e.s,1,1,T.top[0],T.top[1],T.top[2])}},
cocog:{n:'Kokosnuss',r:.5,small:1,res:{cnt:[1,0]},draw(e,o){if(e.res.cnt>0)D('cocog')(e,o)}},
pandanus:{n:'Schraubenbaum',r:.9,blk:.3,ph:6,lod:2,res:{leaf:[6,3],fruit:[1,.15]},draw(e,o,l){D('pandanus')(e,o,l);if(e.res.fruit>0&&!l){const t=TPL.pandanus.top;bake(TPL.pfruit,o,e.x,e.y,e.z,e.ry,e.s,1,1,t[0],t[1],t[2])}}},
hibiscus:{n:'Strandeibisch',r:1.3,blk:.3,lod:2,res:{bark:[2,.3],bend:[3,1]},draw:D('hibiscus')},
tree:{n:'Regenwaldbaum',r:.9,blk:.45,lod:2,res:{branch:[3,1]},draw(e,o,l){bake(TPL['tree'+e.v+(l?'L':'')],o,e.x,e.y,e.z,e.ry,e.s,1,e.tint)}},
giant:{n:'Urwaldriese',r:1.9,blk:1.1,lod:2,res:{branch:[2,1]},draw:D('giant')},
sapling:{n:'Jungbaum',r:.6,blk:.12,lod:1,res:{pole:[1,.06]},draw(e,o,l){D(e.res.pole>0?'sapling':'stump')(e,o,l)}},
shrub:{n:'Strandgebüsch',r:1.2,lod:1,res:{branch:[2,1]},draw:D('shrub')},
brush:{n:'Dickicht',r:2,pick:false,lod:1,res:{dense:[1,.004]},draw(e,o,l){if(e.res.dense>0)D('brush')(e,o,l)}},
fern:{n:'Farn',r:.7,res:{frond:[3,1.5]},draw:D('fern')},
fiber:{n:'Faserpflanze',r:.6,res:{fiber:[3,1]},draw:D('fiber')},
bamboo:{n:'Bambushain',r:1.3,blk:.9,lod:2,res:{stalk:[7,.5]},draw(e,o,l){for(let k=0;k<Math.min(e.res.stalk,l?3:7);k++){const a=k*2.4+e.ry,rr=k?.45+(k%3)*.25:0;bake(TPL['bam'+(k%3)],o,e.x+Math.cos(a)*rr,e.y,e.z+Math.sin(a)*rr,a,e.s,1,e.tint)}}},
banana:{n:'Wilde Banane',r:.9,blk:.15,lod:1,res:{bunch:[1,.1],leaf:[4,2]},draw(e,o,l){D('banana')(e,o);if(e.res.bunch>0&&!l)D('bunch')(e,o)}},
liana:{n:'Lianen',r:.8,lod:1,res:{vine:[4,1]},draw:D('liana')},
deadlog:{n:'Umgestürzter Stamm',r:1.6,lod:1,res:{wood:[5,.5]},draw:D('deadlog')},
drift:{n:'Treibholz',r:1,small:1,res:{wood:[2,.3]},draw(e,o){if(e.res.wood>0)D('drift')(e,o)}},
rock:{n:'Felsen',r:1,blk:.8,lod:2,res:{stone:[4,0]},draw:D('rock')},
basalt:{n:'Basaltsäulen',r:1.1,blk:.9,lod:2,res:{core:[3,0]},draw:D('basalt')},
obsid:{n:'Obsidianader',r:.8,small:1,res:{cnt:[2,0]},draw:D('obsid')},
pool:{n:'Gezeitentümpel',r:1.2,small:1,res:{shell:[3,3]},draw:D('pool')},
nest:{n:'Vogelnest',r:.6,small:1,res:{egg:[3,.5]},draw(e,o){D('nest')(e,o);if(e.res.egg>0)D('eggs')(e,o)}},
burrow:{n:'Rattenspuren',r:.8,small:1,res:{},draw:D('burrow')},
clay:{n:'Lehmufer',r:1.1,small:1,res:{clay:[6,.5]},draw:D('clay')},
spring:{n:'Quelle',r:1.4,small:1,res:{},draw:D('spring')},
crab:{n:'Krabbe',r:.5,res:{alive:[1,1]},draw(){}},
grass:{pick:false,lod:-1,res:{},draw:D('grass')},reed:{pick:false,res:{},draw:D('reed')},pebbles:{pick:false,res:{},draw:D('pebbles')},
stream:{n:'Bach',r:2.5},lake:{n:'Kratersee',r:3},sea:{n:'Lagune',r:5}
};
const blkR=e=>{const b=ET[e.t].blk;if(!b)return 0;if(e.t==='sapling'&&!e.res.pole)return 0;if(e.t==='bamboo'&&!e.res.stalk)return 0;return b*e.s};


/* 没有独立工程的物种，使用总览中的原动物、树木、石块和水面构造函数。 */
window.buildHabitat=function(type,renderer){
  const T=THREE,K=ZooKit,A=ZooAnimals;
  const scene=new T.Scene(),g=new T.Group(),rnd=K.rng(921);
  const M=K.createMaterials(renderer);g.userData.M=M;scene.add(g);
  function refine(animal){
    animal.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  }


  const water=false,monkey=type==='monkey',long=type==='giraffe';
  const light=new T.DirectionalLight(0xfff4e1,1.13);light.position.set(-50,115,48);
  const fill=new T.DirectionalLight(0xffeed4,.28);fill.position.set(60,52,-53);
  scene.add(light,fill,new T.HemisphereLight(0xfff9ed,0xb5c5ab,.75));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  light.castShadow=true;
  Object.assign(light.shadow.camera,{left:-87,right:87,top:87,bottom:-87,near:1,far:265});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.0007;light.shadow.normalBias=.15;
  const edge=K.smoothClosed(K.ellipsePoints(0,0,62,49,32,.055,.045),110);
  const mat=water?new T.MeshStandardMaterial({color:new T.Color(0x429c9a).convertSRGBToLinear(),roughness:.55}):M.grass;
  K.shapePlane(g,edge,mat,0);
  const patch=(x,z,w,h,col)=>K.groundPatch(g,x,z,w,h,col,.78,0);
  if(!water){
    patch(0,5,43,28,monkey?0xb7ab80:0xd4b27d);
    patch(-27,11,15,10,0xb6916a);
    patch(25,1,13,11,0xc49365);
  }else{
    K.lilyPads(g,26,26,10,7,8,rnd,M);
    K.lilyPads(g,-28,-20,14,8,14,rnd,M);
    for(let i=0;i<28;i++){
      const ring=new T.Mesh(new T.RingGeometry(1,1.04,36),new T.MeshBasicMaterial({color:0xa8f0ec,opacity:.42,transparent:true,side:T.DoubleSide}));
      ring.position.set(78*rnd()-39,.16,56*rnd()-28);ring.rotation.x=-Math.PI/2;ring.scale.set(2+5*rnd(),2,1);g.add(ring);
    }
  }
  for(let j=0;j<51;j++){
    const t=j*2*Math.PI/51,x=56*Math.cos(t),z=43*Math.sin(t);
    if(z>10&&Math.abs(x)<38&&!water)continue;
    K.rock(g,x,z,3+4*rnd(),2+rnd()*6,3+3*rnd(),j+90,M,{moss:j%2});
    if(z<21)K.shrub(g,x*.9,z*.9,.46+rnd()*.38,rnd,M);
    if(z<-14 && j%3===0){
      const tree=water?K.willow:monkey?K.broadleaf:K.acacia;
      const s=(water ? .32:.45)+rnd()*.34;
      tree(g,x,z,s,rnd,M);
      for(let i=0;i<12;i++){
        const a=i*2.4,dist=19*s*Math.sqrt(i/12);
        const canopy=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({
          color:new T.Color([0x557743,0x769546,0x54834d,0x799f55][i%4]).convertSRGBToLinear(),roughness:.95}));
        canopy.position.set(x+Math.cos(a)*dist,(36+7*Math.cos(i*.36))*s,z+Math.sin(a)*dist);
        canopy.scale.set(10*s,(monkey?10:7)*s,10*s);
        canopy.rotation.y=a;
        canopy.castShadow=canopy.receiveShadow=true;g.add(canopy);
      }
    }
  }
  const cast=(x,z,r)=>K.contactShadow(g,x,z,r,r*.62,.55);
  function add(x,z,s,ry,y,rad,calf=false){
    const animal=A.create(type,g,x,z,{s,ry,y,calf,black:x<0});
    refine(animal);
    if(!water && !monkey){
      const box=new T.Box3().setFromObject(animal);
      animal.position.y+=.35-box.min.y;
    }
    cast(x,z,rad);
  }
  if(type==='elephant'){add(-15,-8,1.29,-.25,.4,27);add(19,19,1.10,-.48,.4,15,true);}
  if(long){add(-11,-9,1.01,-.55,.4,18);add(16,13,.72,-.72,.4,13);}
  if(monkey){
    for(const [x,z,h] of [[-23,-11,34],[17,1,23],[33,-15,34]]){
      K.beam(g,[x,0,z],[x,h,z],1.8,M.woodDark);
      K.box(g,20,1.6,15,M.wood,x,h,z);
      add(x,z,1.12,-.97,h+1,10);
    }
    K.beam(g,[-23,31,-11],[17,20,1],1.3,M.woodDark);
    K.beam(g,[17,20,1],[33,31,-15],1.1,M.woodDark);
    K.beam(g,[-20,.7,20],[16,21,1],1.5,M.wood);
    add(-23,17,1.15,-.73,.3,12);
  }
  const v=long?67:65;
  const camera=new T.OrthographicCamera(-v*1.16,v*1.16,v,-v,1,600);
  const center=water?9:long?22:15;
  camera.position.set(24,center+(water?148:113),165);
  camera.lookAt(0,center,0);
  return {scene,camera};
};

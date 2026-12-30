/* 展示原项目中的独立沙盘。一次只保留一个场景的几何与贴图。 */
(function(){
  'use strict';
  const stage=document.querySelector('#scenes .stage');
  const canvas=stage.querySelector('canvas'),status=stage.querySelector('p'),still=stage.querySelector('img');
  let renderer,scene,camera,version=0;
  const inflight=new Map();
  window.zooReceive=(key,asset)=>{const slot=inflight.get(key);if(slot)slot.asset=asset;};
  function load(key){
    if(inflight.has(key))return inflight.get(key).promise;
    const slot={};inflight.set(key,slot);
    slot.promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=()=>{
        if(key==='10'){slot.asset=window.redForest;delete window.redForest;}
        if(key==='Panda_Meadow'){slot.asset=window.pandaMeadow;delete window.pandaMeadow;}
        script.remove();inflight.delete(key);
        if(slot.asset)resolve(slot.asset);else reject(Error('场景数据缺失'));
      };
      script.onerror=()=>{script.remove();inflight.delete(key);reject(Error('找不到 '+key));};
      script.src=key==='10'?'red-forest.js':key==='Panda_Meadow'?'panda-meadow.js':'guide-scenes/'+key+'.js';
      document.head.append(script);
    });
    return slot.promise;
  }
  function release(){
    version++;
    if(scene){
      const used=new Set();
      scene.traverse(o=>{
        if(o.geometry)used.add(o.geometry);
        if(o.material)for(const mat of [].concat(o.material)){
          used.add(mat);
          for(const v of Object.values(mat))if(v?.isTexture)used.add(v);
        }
      });
      used.forEach(r=>r.dispose());
      renderer.renderLists.dispose();
    }
    scene=camera=null;
    canvas.hidden=true;
    delete canvas.dataset.triangles;
    still.hidden=true;still.removeAttribute('src');
    stage.querySelectorAll('.spot').forEach(s=>s.remove());
  }
  window.closeHabitat=release;
  function draw(){
    if(!scene||!canvas.clientWidth||!canvas.clientHeight)return;
    renderer.setPixelRatio(Math.min(2,Math.max(1.3,devicePixelRatio)));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    renderer.render(scene,camera);
    canvas.dataset.triangles=renderer.info.render.triangles;
  }
  new ResizeObserver(draw).observe(stage);
  canvas.addEventListener('webglcontextrestored',draw);
  async function decode(asset,id){
    const T=window.THREE;
    const image = new Image();
    image.src = asset.texture;
    const data=atob(asset.data);
    const bytes=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
    const buffer=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    await image.decode();
    if(id!==version)return;
    const n=asset.count;
    const q=new Uint16Array(buffer,0,n*3),xyz=new Float32Array(n*3),uv=new Float32Array(n*2);
    const indices=new Uint32Array(buffer,Math.ceil(n*6/4)*4);
    for(let i=1;i<indices.length;i++)indices[i]+=indices[i-1];
    const width=asset.width,height=width/asset.aspect;
    camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,100);
    camera.matrixAutoUpdate=false;
    camera.matrix.set(...asset.camera.flat());camera.updateMatrixWorld(true);
    const m=camera.matrixWorldInverse.elements;
    for(let i=0;i<n;i++){
      const j=i*3;
      const x=xyz[j]=asset.lo[0]+asset.step[0]*q[j];
      const y=xyz[j+1]=asset.lo[1]+asset.step[1]*q[j+1];
      const z=xyz[j+2]=asset.lo[2]+asset.step[2]*q[j+2];
      uv[2*i]=.5+(m[0]*x+m[4]*y+m[8]*z+m[12])/width;
      uv[2*i+1]=.5+(m[1]*x+m[5]*y+m[9]*z+m[13])/height;
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.BufferAttribute(xyz,3));
    mesh.setAttribute('uv',new T.BufferAttribute(uv,2));
    mesh.setIndex(new T.BufferAttribute(indices,1));
    const texture=new T.Texture(image);
    texture.encoding=T.sRGBEncoding;texture.minFilter=T.LinearFilter;
    texture.generateMipmaps=false;texture.needsUpdate=true;
    scene=new T.Scene();
    scene.add(new T.Mesh(mesh,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,alphaTest:.22,toneMapped:false})));
  }

  window.showHabitat=async function(entry,key,play){
    release();
    const id=version, native=key.startsWith('@');
    stage.className='stage '+(native?'native':key==='Panda_Meadow'?'giant':'biome');
    stage.dataset.model=key;
    canvas.setAttribute('aria-label',entry.name+'生态场景');
    status.hidden=false;status.textContent='正在载入场景…';
    let asset;
    try{
      if(!native)asset=await load(key);
      if(id!==version)return;
      stage.style.aspectRatio=asset?.aspect || 1.16;
      if(!renderer){
        renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
        renderer.outputEncoding=THREE.sRGBEncoding;
      }
      if(native)({scene,camera}=window.buildHabitat(key.slice(1),renderer));
      else await decode(asset,id);
      if(id!==version)return;
      canvas.hidden=false;draw();
      status.hidden=true;
    }catch(error){
      if(id!==version)return;
      console.warn(error);
      const url=asset?.texture||(native?'guide-media/'+key.slice(1)+'.png':'');
      if(url){still.src=url;still.hidden=false;}
      status.textContent=url?'静态预览 · 三维暂不可用':'资源未载入，请刷新页面';
    }
    if(entry.calls.length){
      const spots=key===entry.model?entry.spots:[[50,50,88,76]];
      spots.forEach(([x,y,w,h],i)=>{
        const spot=document.createElement('button');
        spot.className='spot';spot.setAttribute('aria-label','听'+entry.name+'的叫声 '+(i+1));
        spot.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
        spot.onclick=()=>play(i);stage.append(spot);
      });
    }
  };
})();

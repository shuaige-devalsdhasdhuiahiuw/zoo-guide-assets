/* 原总览的场馆构造函数、标签和路由共用 key。 */
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const zones = [
    {key:'primates', name:'灵长猛兽区', x:385, y:607, z:10, color:'#bb7544'},
    {key:'panda', name:'熊猫珍稀区', x:1038, y:903, z:10, color:'#447952'},
    {key:'aquatic', name:'水景湖', x:760, y:882, z:10, color:'#37829d'},
    {key:'herbivore', name:'草食动物区', x:456, y:900, z:10, color:'#ac8134'},
    {key:'wetland', name:'鸟禽湿地区', x:1008, y:449, z:15, color:'#337f71'},
    {key:'reptile', name:'两栖爬行区', x:869, y:641, z:10, color:'#756090'}
  ];

  function enter(key) { location.hash = key; }
  function makeLabel(zone) {
    const link = document.createElement('a');
    link.className = 'zone-chip';
    link.href = '#' + zone.key;
    link.textContent = zone.name;
    link.style.setProperty('--accent',zone.color);
    return link;
  }
  function enable2DMap() {
    const frame = byId('mapFrame'), img = new Image();
    frame.classList.add('is-2d');
    // Draw just the first frame, including when the original SVG has CSS animation.
    const poster = document.createElement('canvas');
    poster.setAttribute('role','img');
    poster.setAttribute('aria-label','重庆动物园全景导览图');
    img.onload = () => {
      poster.width = 1920;
      poster.height = Math.round(1920*img.naturalHeight/img.naturalWidth);
      poster.getContext('2d').drawImage(img,0,0,poster.width,poster.height);
    };
    img.src = 'guide-media/park.svg';
    img.alt = '重庆动物园全景导览图';
    frame.prepend(poster);
    byId('map3dCanvas').hidden = true;
    byId('zoneLabels').replaceChildren(...zones.map(makeLabel));
  }
  function initMap3D() {
    if (!window.ZooMap3D || !window.THREE) return enable2DMap();
    ZooMap3D.init({canvas:byId('map3dCanvas'),labels:byId('zoneLabels'),zones,makeLabel,enter});
    if (!ZooMap3D.ready()) enable2DMap();
  }

  const animals = window.zooCatalog;
  const audio = new Audio();
  const prompt = byId('listen').querySelector('span');
  let active, current, nextCall=0, request=0;
  function stopCall(){
    request++;
    audio.pause();
    prompt.textContent='点动物听叫声';
    byId('listen').classList.remove('playing');
  }
  audio.onended = stopCall;
  function playCall(i){
    if (!active) return;
    const ticket=++request;
    audio.src='guide-media/'+active.calls[i%active.calls.length];
    audio.play().then(()=>{
      if(ticket!==request)return;
      prompt.textContent='正在播放 · 点击停止';
      byId('listen').classList.add('playing');
    }).catch(()=>{if(ticket===request)prompt.textContent='播放失败 · 点击重试';});
  }
  byId('listen').onclick=()=>audio.paused ? playCall(nextCall++) : stopCall();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCall();});
  window.addEventListener('pagehide',stopCall);
  const area=id=>zones.find(z=>z.key===id);
  const portrait=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)');
  function layout(){
    const map=byId('pair'), zone=map.dataset.zone;
    if(!zone)return;
    const plan=zooPlans[zone][Number(portrait.matches)];
    map.style.backgroundImage='url("guide-media/'+zone+(portrait.matches?'-mobile':'')+'.svg?v=6")';
    for(const a of map.querySelectorAll('a')){
      const [x,y,shape]=plan[a.dataset.animal];
      a.style.setProperty('--x',x+'%');a.style.setProperty('--y',y+'%');
      a.firstChild.style.clipPath=shape;
    }
  }
  portrait.addEventListener('change',layout);
  const escLink=el=>el?.focus({preventScroll:true});
  function drawMap(zone){
    const map=byId('pair');
    map.replaceChildren();
    map.dataset.zone=zone.key;
    const list=Object.values(animals).filter(e=>e.zone===zone.key);
    map.dataset.count=list.length;
    for(const e of list){
      const a=document.createElement('a');
      a.className='district';a.dataset.animal=e.key;a.href='#'+zone.key+'/'+e.key;
      const img=new Image();img.alt='';img.draggable=false;
      if(e.icon){
        img.src=mediaRoot+e.icon+'.png';
        if(window.artBounds[e.icon])img.style.clipPath=window.artBounds[e.icon];
      }else{
        img.src='guide-media/'+(e.model.startsWith('@')?e.model.slice(1):e.model)+'.png';
        img.className='scene-thumb';
      }
      const title=document.createElement('strong');
      title.textContent=e.hall;
      const label=document.createElement('div');
      label.className='marker';
      label.append(img,title);
      a.setAttribute('aria-label',e.hall+' · '+e.name);
      const region=document.createElement('i');
      region.className='region';
      a.append(region,label);map.append(a);
    }
    layout();
    const originals=byId('unmatched');
    originals.hidden=!['primates','wetland'].includes(zone.key);
    originals.querySelectorAll('a').forEach((el,i)=>el.hidden=zone.key!==['primates','wetland'][i]);
  }
  function openDetail(entry,model){
    const heading=byId('habitat').querySelector('h1');
    heading.textContent=entry.name;
    const zone=area(entry.zone),back=byId('habitat').querySelector('.back');
    back.href='#'+zone.key;back.textContent=zone.name;
    byId('nick').textContent='导览昵称 · '+entry.nick;
    byId('home').textContent=entry.home;
    byId('habit').textContent=entry.habit;
    byId('third').textContent=entry.fact[0];
    byId('fact').textContent=entry.fact[1];
    byId('details').textContent=entry.model.startsWith('@')?'取自总览模型':
      !entry.icon?'导览图取自本馆沙盘':
      ['macaw','turtle','python','bear'].includes(entry.key)?'原画为类别示意 · 具体物种待核对':'';
    byId('habitat').dataset.scene=entry.key;
    byId('habitat').dataset.zone=entry.zone;
    byId('listen').hidden=byId('credit').hidden=!entry.calls.length;
    const variants=byId('variants');
    variants.replaceChildren();
    for(const [id,label] of entry.variants||[]){
      const link=document.createElement('a');
      link.textContent=label;
      link.href='#'+entry.zone+'/'+entry.key+(id===entry.model?'':'/'+id);
      if(model===id)link.setAttribute('aria-current','true');
      variants.append(link);
    }
    escLink(heading);
    showHabitat(entry,model,playCall);
  }
  function route(){
    stopCall();nextCall=0;
    window.ZooMap3D?.clearPreview?.();
    let path=location.hash.slice(1);
    const [former,animal]=path.split('/');
    if(former==='review'||area(former)){
      const owner=Object.hasOwn(animals,animal)?animals[animal].zone:null;
      if(owner&&owner!==former)path=owner+'/'+animal;
      else if(former==='review')path='park';
      else if(animal&&!owner)path=former;
      if(path!==location.hash.slice(1))history.replaceState(null,'','#'+path);
    }
    const [id,key,variant]=path.split('/');
    const zone=area(id);
    active=zone && Object.hasOwn(animals,key) && animals[key].zone===id ? animals[key]:null;
    byId('sandbox').hidden=!!zone;
    byId('gallery').hidden=!zone||!!active;
    byId('habitat').hidden=!active;
    document.title=(active?active.name+' · ':zone?zone.name+' · ':'')+'重庆动物园';
    if(active){
      const model=active.variants?.some(([k])=>k===variant)?variant:active.model;
      openDetail(active,model);
    }else{
      closeHabitat();
      if(zone){
        byId('zoneTitle').textContent=zone.name;
        drawMap(zone);
        const previous=current?.split('/').slice(0,2).join('/');
        const back=Array.from(document.querySelectorAll('.district')).find(el=>el.hash==='#'+previous);
        if(back)back.focus();else escLink(byId('zoneTitle'));
      }else if(current){
        if(window.ZooMap3D?.ready())ZooMap3D.resetView();
        const prev=area(current.split('/')[0]);
        if(prev)escLink(document.querySelector('a[href="#'+prev.key+'"]'));
      }
    }
    current=path;
    if(!zone||active||!document.activeElement?.classList.contains('district'))window.scrollTo(0,0);
  }
  const dialog=byId('artPreview');
  byId('unmatched').querySelectorAll('a').forEach(link=>link.onclick=e=>{
    if(!dialog.showModal)return;
    e.preventDefault();
    const image=dialog.querySelector('img');
    image.src=link.href;image.alt=link.querySelector('img').alt;
    dialog.querySelector('p').textContent=image.alt+' · 具体物种待确认，未绑定模型';
    dialog.showModal();
  });
  window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();route();});
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||dialog.open)return;
    if(active)enter(active.zone);
    else if(area(current.split('/')[0]))enter('park');
  });
  const mediaRoot='guide-media/';
  initMap3D();route();
})();

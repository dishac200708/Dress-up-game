const ASSET='assets/';
// Show the illustrated loading card until the actual game art is ready.
const loadingScreen=document.getElementById('loadingScreen');
const loadingFill=document.getElementById('loadingFill');
const loadingCount=document.getElementById('loadingCount');
const loadingStartedAt=performance.now();
const MIN_LOADING_MS=3200;
function finishLoading(){
 const remaining=Math.max(0,MIN_LOADING_MS-(performance.now()-loadingStartedAt));
 setTimeout(()=>{
  loadingFill.style.width='100%';loadingCount.textContent='100%';
  setTimeout(()=>{loadingScreen.classList.add('finished');setTimeout(()=>loadingScreen.remove(),750);},400);
 },remaining);
}

const inventory={
 skin:[{name:'Skin 1',file:'IMG_1664.PNG'},{name:'Skin 2',file:'IMG_1661.PNG'},{name:'Skin 3',file:'IMG_1662.PNG'},{name:'Skin 4',file:'IMG_1663.PNG'}],
 tops:[{name:'Sage corset',file:'IMG_1666.PNG'},{name:'Blue lace top',file:'IMG_1668.PNG'},{name:'Berry halter',file:'IMG_1671.PNG'},{name:'Pink bow top',file:'IMG_1685.PNG'},{name:'Yellow tank top',file:'IMG_1688.PNG'}],
 bottoms:[{name:'Lace shorts',file:'IMG_1669.PNG'},{name:'Embroidered skirt',file:'IMG_1670.PNG'},{name:'Sage drape',file:'IMG_1665_extra.PNG'},{name:'Purple mini skirt',file:'IMG_1683.PNG'},{name:'Sheer mini skirt',file:'IMG_1687.PNG'}],
 dresses:[{name:'Lace ruffle dress',file:'IMG_1667.PNG'}],
 drip:[{name:'Sleeves',file:'IMG_1672.PNG',group:'sleeves'},{name:'Striped stockings',file:'IMG_1674.PNG'},{name:'Ribbon tie',file:'IMG_1675.PNG'},{name:'Pearls',file:'IMG_1676.PNG'},{name:'Tiny charm',file:'IMG_1677.PNG'},{name:'Detail',file:'IMG_1679.PNG'},{name:'Lace detail',file:'IMG_1680.PNG'},{name:'Pink bow',file:'IMG_1681.PNG'},{name:'Sheer frilly cardigan',file:'IMG_1689.PNG',group:'outerwear'},{name:'Pink & gold bangles',file:'IMG_1690.PNG'},{name:'Flower necklace',file:'IMG_1678_extra.PNG'},{name:'Fishnets',file:'IMG_1682.PNG'}]
};
const selected={skin:0,tops:null,bottoms:null,dresses:null,drip:[]};
// Colourable garments. The pink bow top has two independent fabric zones.
const customizable={
 'IMG_1672.PNG':{name:'Sleeves',zones:[{key:'fabric',label:'Colour',default:'#a27d7e'}]},
 'IMG_1674.PNG':{name:'Striped stockings',zones:[{key:'dark',label:'Dark stripes',default:'#232323'},{key:'light',label:'Light stripes',default:'#e0e0e0'}]},
 'IMG_1675.PNG':{name:'Ribbon tie',zones:[{key:'fabric',label:'Colour',default:'#6e323c'}]},
 'IMG_1676.PNG':{name:'Pearls',zones:[{key:'fabric',label:'Colour',default:'#d8d6d6'}]},
 'IMG_1677.PNG':{name:'Tiny charm',zones:[{key:'fabric',label:'Colour',default:'#4a3a3a'}]},
 'IMG_1679.PNG':{name:'Detail',zones:[{key:'fabric',label:'Colour',default:'#55515a'}]},
 'IMG_1680.PNG':{name:'Lace detail',zones:[{key:'fabric',label:'Colour',default:'#c98d90'}]},
 'IMG_1681.PNG':{name:'Pink bow',zones:[{key:'fabric',label:'Colour',default:'#e56b7c'}]},
 'IMG_1689.PNG':{name:'Sheer frilly cardigan',zones:[{key:'fabric',label:'Colour',default:'#efcfd0'}]},
 'IMG_1690.PNG':{name:'Pink & gold bangles',zones:[{key:'fabric',label:'Colour',default:'#e59a62'}]},
 'IMG_1678_extra.PNG':{name:'Flower necklace',zones:[{key:'fabric',label:'Colour',default:'#86a3a3'}]},
 'IMG_1682.PNG':{name:'Fishnets',zones:[{key:'fabric',label:'Colour',default:'#453f41'}]},
 'IMG_1666.PNG':{name:'Sage corset',zones:[{key:'fabric',label:'Fabric',default:'#667862'}]},
 'IMG_1668.PNG':{name:'Blue lace top',zones:[{key:'blue',label:'Blue fabric',default:'#a1cbd0'}]},
 'IMG_1671.PNG':{name:'Berry halter',zones:[{key:'fabric',label:'Fabric',default:'#9b4b79'}]},
 'IMG_1685.PNG':{name:'Pink bow top',zones:[{key:'pink',label:'Pink fabric',default:'#d64b87'},{key:'black',label:'Black fabric',default:'#272326'}]},
 'IMG_1688.PNG':{name:'Yellow tank top',zones:[{key:'fabric',label:'Fabric',default:'#f3d581'}]},
 'IMG_1669.PNG':{name:'Lace shorts',zones:[{key:'fabric',label:'Fabric',default:'#343337'}]},
 'IMG_1670.PNG':{name:'Embroidered skirt',zones:[{key:'fabric',label:'Fabric',default:'#6e493f'}]},
 'IMG_1665_extra.PNG':{name:'Sage drape',zones:[{key:'fabric',label:'Fabric',default:'#697762'}]},
 'IMG_1683.PNG':{name:'Purple mini skirt',zones:[{key:'fabric',label:'Fabric',default:'#704457'}]},
 'IMG_1687.PNG':{name:'Sheer mini skirt',zones:[{key:'fabric',label:'Fabric',default:'#ec91a4'}]}
};
const customColors={};
let lastPicked=null; // file -> {zoneKey: #rrggbb}; no entry means untouched original
// Pixel-based recolouring: modify actual PNG pixels, not CSS filters or overlays.
// The original PNG supplies alpha and texture; the mask selects fabric regions.
function recoloredSource(file){return customColors[file]&&Object.keys(customColors[file]).length?customColors[file]:null;}
function embedded(path){return RECOLOUR_DATA[path]||path;}
function maskPath(file,zone){return ASSET+'masks/'+file+'_'+zone+'.png';}
const recolourCache=new Map();
const sourceCache=new Map();
function cachedImage(path){
 if(!sourceCache.has(path))sourceCache.set(path,loadForCanvas(path));
 return sourceCache.get(path);
}
function hexRGB(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
async function tintedGarment(file,colors){
 const key=file+JSON.stringify(colors);
 if(recolourCache.has(key))return recolourCache.get(key);
 const work=(async()=>{
  const original=await cachedImage(embedded(ASSET+file));
  const w=original.naturalWidth,h=original.naturalHeight;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(original,0,0);
  const pixels=ctx.getImageData(0,0,w,h);const data=pixels.data;
  for(const [zone,hex] of Object.entries(colors)){
   const mask=await cachedImage(embedded(maskPath(file,zone)));
   const mc=document.createElement('canvas');mc.width=w;mc.height=h;
   const mx=mc.getContext('2d',{willReadFrequently:true});mx.drawImage(mask,0,0,w,h);
   const md=mx.getImageData(0,0,w,h).data;
   // Soften the picked colour a little so neon choices don't swamp the drawing.
   const picked=hexRGB(hex),grey=picked[0]*.2126+picked[1]*.7152+picked[2]*.0722;
   const [r,g,b]=picked.map(c=>(c*.82+grey*.18)*.94);
   const lum=i=>data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;
   // Average brightness of this zone, so shading is measured relative to it.
   let total=0,weight=0;
   for(let i=0;i<data.length;i+=4){const a=md[i+3]*data[i+3];if(a){total+=lum(i)*a;weight+=a;}}
   const mean=weight?total/weight:128;
   for(let i=0;i<data.length;i+=4){
    if(!data[i+3]||md[i+3]<4)continue;
    const blend=Math.min(1,md[i+3]/255*2.4);
    // Darker than average: deepen the colour (lines, folds, lace).
    // Lighter than average: lift it towards white (highlights).
    const d=(lum(i)-mean)/(mean+40);
    const shade=c=>d<0?c*(1+Math.max(-.8,d*1.25)):c+(255-c)*Math.min(.75,d*.9);
    data[i]=data[i]*(1-blend)+shade(r)*blend;
    data[i+1]=data[i+1]*(1-blend)+shade(g)*blend;
    data[i+2]=data[i+2]*(1-blend)+shade(b)*blend;
    // Original alpha is deliberately never modified.
   }
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
 })();
 recolourCache.set(key,work);
 if(recolourCache.size>45)recolourCache.delete(recolourCache.keys().next().value);
 return work;
}
// The screen shows the same recoloured canvas that gets saved.
let renderId=0;
async function render(){
 const id=++renderId;
 const slots=await Promise.all(currentFiles().map(async file=>{
  const slot=document.createElement('div');slot.className='garmentSlot';
  const colors=recoloredSource(file);
  if(colors){
   try{
    const tinted=await tintedGarment(file,{...colors});
    const copy=document.createElement('canvas');copy.width=tinted.width;copy.height=tinted.height;
    copy.getContext('2d').drawImage(tinted,0,0);
    slot.append(copy);return slot;
   }catch(err){console.error('Recolour failed:',err);}
  }
  slot.append(img(file));return slot;
 }));
 if(id===renderId)layers.replaceChildren(...slots); // ignore out-of-date renders
}
const layers=document.getElementById('dollLayers');
const popup=document.getElementById('wardrobePopup');
const choices=document.getElementById('choices');
const title=document.getElementById('popupTitle');
function img(file,thumbnail=false){const el=document.createElement('img');el.src=ASSET+(thumbnail?'thumbs/':'')+file;el.alt='';el.draggable=false;return el;}
function currentFiles(){
 // Back-to-front order: skin, hosiery, clothing, then decorative accessories.
 // Use this same order for the screen AND the exported PNG.
 const hosiery=selected.drip.filter(i=>['Fishnets','Striped stockings'].includes(inventory.drip[i].name)).map(i=>inventory.drip[i].file);
 const otherAccessories=selected.drip.filter(i=>!['Fishnets','Striped stockings'].includes(inventory.drip[i].name)).map(i=>inventory.drip[i].file);
 const clothing=selected.dresses===null?[selected.tops===null?null:inventory.tops[selected.tops].file,selected.bottoms===null?null:inventory.bottoms[selected.bottoms].file]:[inventory.dresses[selected.dresses].file];
 return [inventory.skin[selected.skin].file,...hosiery,...clothing,...otherAccessories].filter(Boolean);
}

function removeItem(category,index){
 if(category==='drip')selected.drip=selected.drip.filter(i=>i!==index);
 else if(category!=='skin')selected[category]=null;
 render();
 if(!popup.hidden)openCategory(popup.dataset.category);
}
function wornList(){
 const bar=document.getElementById('wornItems');bar.replaceChildren();
 const worn=[];
 for(const category of ['tops','bottoms','dresses']){
  const i=selected[category];if(i!==null)worn.push({category,index:i,name:inventory[category][i].name});
 }
 selected.drip.forEach(i=>worn.push({category:'drip',index:i,name:inventory.drip[i].name}));
 if(!worn.length){bar.textContent='Nothing selected yet ♡';return;}
 const label=document.createElement('span');label.textContent='Wearing: ';bar.append(label);
 worn.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='wornChip';b.textContent=item.name+' ×';b.setAttribute('aria-label','Remove '+item.name);b.addEventListener('click',()=>removeItem(item.category,item.index));bar.append(b);});
}
function openCategory(category){
 popup.hidden=false;popup.dataset.category=category;
 title.textContent='♡ '+({skin:'Skin tones',tops:'Tops',bottoms:'Bottoms',dresses:'Dresses',drip:'Drip'}[category])+' ♡';
 choices.replaceChildren();
 inventory[category].forEach((item,index)=>{
  const card=document.createElement('div');card.className='choiceCard';
  const btn=document.createElement('button');btn.className='choice';btn.type='button';
  const thumb=document.createElement('div');thumb.className='thumb';thumb.append(img(item.file,true));
  const label=document.createElement('span');label.textContent=item.name;
  btn.append(thumb,label);
  const active=category==='drip'?selected.drip.includes(index):selected[category]===index;
  btn.classList.toggle('selected',active);
  btn.setAttribute('aria-pressed',String(active));
  btn.addEventListener('click',()=>{
   lastPicked=item.file;
   if(category==='skin')selected.skin=index;
   else if(category==='drip'){
    if(selected.drip.includes(index))selected.drip=selected.drip.filter(i=>i!==index);
    else {const group=item.group;if(group)selected.drip=selected.drip.filter(i=>inventory.drip[i].group!==group);selected.drip.push(index);}
   }else if(selected[category]===index){selected[category]=null;}
   else if(category==='dresses'){selected.dresses=index;selected.tops=null;selected.bottoms=null;}
   else {selected[category]=index;selected.dresses=null;}
   render();openCategory(category);
  });
  card.append(btn);
  if(active&&category!=='skin'){
   const remove=document.createElement('button');remove.type='button';remove.className='removeChoice';remove.textContent='×';remove.title='Remove '+item.name;remove.setAttribute('aria-label','Remove '+item.name);
   remove.addEventListener('click',()=>removeItem(category,index));card.append(remove);
  }
  choices.append(card);
  if(active && customizable[item.file] && category!=='skin'){
   card.classList.add('hasColorControls');card.dataset.file=item.file;
   const custom=document.createElement('div');custom.className='colorCustom';
   for(const zone of customizable[item.file].zones){
    const line=document.createElement('div');line.className='colorZone';
    const caption=document.createElement('span');caption.textContent=zone.label;
    const picker=document.createElement('input');picker.type='color';
    picker.value=customColors[item.file]?.[zone.key]||zone.default;
    picker.setAttribute('aria-label',item.name+' '+zone.label+' colour');
    let updateTimer;
    const applyColor=()=>{
     if(!customColors[item.file])customColors[item.file]={};
     customColors[item.file][zone.key]=picker.value;
     clearTimeout(updateTimer);
     updateTimer=setTimeout(()=>{render();},45);
    };
    picker.addEventListener('input',applyColor);
    picker.addEventListener('change',()=>{applyColor();clearTimeout(updateTimer);render();});
    const reset=document.createElement('button');reset.type='button';reset.textContent='Original';
    reset.addEventListener('click',()=>{
     if(customColors[item.file]){
      delete customColors[item.file][zone.key];
      if(!Object.keys(customColors[item.file]).length)delete customColors[item.file];
     }
     picker.value=zone.default;render();
    });
    line.append(caption,picker,reset);custom.append(line);
   }
   card.append(custom);
  }
 });
 wornList();
 const activeCard=choices.querySelector(`.hasColorControls[data-file="${lastPicked}"]`)||choices.querySelector('.hasColorControls');
 if(activeCard)requestAnimationFrame(()=>activeCard.scrollIntoView({block:'nearest',inline:'nearest'}));
}
document.querySelectorAll('.hotspot').forEach(btn=>btn.addEventListener('click',()=>openCategory(btn.dataset.category)));
document.getElementById('closePopup').addEventListener('click',()=>popup.hidden=true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')popup.hidden=true;});
document.getElementById('resetBtn').addEventListener('click',()=>{selected.tops=null;selected.bottoms=null;selected.dresses=null;selected.drip=[];render();popup.hidden=true;toast('Outfit cleared ♡');});
let toastTimeout;function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('visible'),2000);}
const save=document.createElement('button');save.id='exportLook';save.textContent='♡ save look';save.title='Save the dressed doll as a PNG';save.style.cssText='position:absolute;left:33%;top:89%;z-index:5;background:#f5dbe5ed;border:2px solid #90556c;border-radius:18px;padding:5px 12px;color:#723d5c;font:italic 14px Georgia,serif;cursor:pointer';document.getElementById('stage').append(save);
// Export the composed illustration at its native resolution. Load all layers before drawing.
async function loadForCanvas(src){
 const image=new Image();image.src=src;
 await new Promise((resolve,reject)=>{if(image.complete&&image.naturalWidth){resolve();return;}image.onload=resolve;image.onerror=()=>reject(new Error('Image failed to load: '+src));});
 return image;
}
let saving=false;
async function saveLook(){
 if(saving)return;
 saving=true;save.disabled=true;save.textContent='saving…';
 try{
  const files=currentFiles();
  const images=await Promise.all(files.map(file=>loadForCanvas(embedded(ASSET+file))));
  const canvas=document.createElement('canvas');canvas.width=images[0].naturalWidth;canvas.height=images[0].naturalHeight;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<images.length;i++){
   const file=files[i],colors=recoloredSource(file);
   if(colors){const tinted=await tintedGarment(file,{...colors});ctx.drawImage(tinted,0,0,canvas.width,canvas.height);}
   else ctx.drawImage(images[i],0,0,canvas.width,canvas.height);
  }
  const blob=await new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG export unavailable')),'image/png');}catch(err){reject(err);}});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download='wardrobe-my-look.png';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  toast('Your look is downloading ♡');
 }catch(err){
  console.error('Save failed:',err);
  toast(location.protocol==='file:'?'Open with VS Code Live Server to save ♡':'Save failed — please try again');
 }finally{saving=false;save.disabled=false;save.textContent='♡ save look';}
}
// Lightweight decorative sparkles that never intercept clicks.
const sparkleLayer=document.getElementById('sparkles');
[[11,27],[26,16],[37,48],[53,25],[61,68],[78,13],[91,43],[83,81],[16,77],[46,87],[70,51],[31,62]].forEach(([x,y],i)=>{
 const star=document.createElement('span');star.className='sparkle';star.textContent=i%3===0?'✧':'✦';
 star.style.left=x+'%';star.style.top=y+'%';star.style.setProperty('--delay',(-i*.48)+'s');star.style.setProperty('--duration',(3.4+(i%4)*.6)+'s');sparkleLayer.append(star);
});
save.addEventListener('click',saveLook);document.getElementById('saveBtn').addEventListener('click',saveLook);
render();

// Sparkling cursor trail, positioned relative to the scaled illustrated stage.
// Rate-limited to stay smooth on laptops and automatically disabled for reduced motion.
if (window.matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
 const stage=document.getElementById('stage');
 let lastGlitter=0;
 stage.addEventListener('pointermove',event=>{
  const now=performance.now();
  if(now-lastGlitter<38)return;
  lastGlitter=now;
  const rect=stage.getBoundingClientRect();
  const star=document.createElement('span');
  star.className='cursor-glitter';
  star.textContent=Math.random()>.5?'✧':'✦';
  star.style.left=(event.clientX-rect.left)+'px';
  star.style.top=(event.clientY-rect.top)+'px';
  star.style.fontSize=(9+Math.random()*10)+'px';
  star.style.setProperty('--dx',(Math.random()*30-15)+'px');
  star.style.setProperty('--dy',(-12-Math.random()*22)+'px');
  stage.append(star);
  star.addEventListener('animationend',()=>star.remove(),{once:true});
 },{passive:true});
}

// Preload all original drawings (including thumbnails) so browsing feels immediate.
(async function prepareWardrobe(){
 const filenames=['IMG_1660.PNG',...new Set(Object.values(inventory).flat().map(item=>item.file))];
 const sources=[...filenames.map(file=>ASSET+file),...filenames.slice(1).map(file=>ASSET+'thumbs/'+file)];
 let loaded=0;
 await Promise.all(sources.map(src=>new Promise(resolve=>{
  const image=new Image();
  let counted=false;const done=()=>{if(counted)return;counted=true;loaded++;const pct=Math.round(loaded/sources.length*100);loadingFill.style.width=pct+'%';loadingCount.textContent=pct+'%';resolve();};
  image.onload=done;image.onerror=done;image.src=src;
  if(image.complete)done();
 })));
 finishLoading();
})().catch(()=>finishLoading());

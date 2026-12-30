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
 drip:[{name:'Pink sleeves',file:'IMG_1672.PNG',group:'sleeves'},{name:'Dark sleeves',file:'IMG_1673.PNG',group:'sleeves'},{name:'Striped stockings',file:'IMG_1674.PNG'},{name:'Ribbon tie',file:'IMG_1675.PNG'},{name:'Pearls',file:'IMG_1676.PNG'},{name:'Tiny charm',file:'IMG_1677.PNG'},{name:'Detail',file:'IMG_1679.PNG'},{name:'Lace detail',file:'IMG_1680.PNG'},{name:'Pink bow',file:'IMG_1681.PNG'},{name:'Sheer frilly cardigan',file:'IMG_1689.PNG',group:'outerwear'},{name:'Pink & gold bangles',file:'IMG_1690.PNG'},{name:'Flower necklace',file:'IMG_1678_extra.PNG'},{name:'Fishnets',file:'IMG_1682.PNG'}]
};
const selected={skin:0,tops:null,bottoms:null,dresses:null,drip:[]};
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
function render(){layers.replaceChildren(...currentFiles().map(file=>img(file)));}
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
 });
 wornList();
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
  const images=await Promise.all(files.map(file=>loadForCanvas(ASSET+file)));
  const canvas=document.createElement('canvas');canvas.width=images[0].naturalWidth;canvas.height=images[0].naturalHeight;
  const ctx=canvas.getContext('2d');
  images.forEach(image=>ctx.drawImage(image,0,0,canvas.width,canvas.height));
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

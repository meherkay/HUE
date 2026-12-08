// HUE — Week 3. All data stays in this browser.
const $ = selector => document.querySelector(selector);
const swatches = [...document.querySelectorAll('.swatch')];
const key = 'off-hue-v3';
const defaults = {colors:['#D6ED39','#592638','#F3B5CD','#273E8C','#D8CFB9'], locks:[false,false,false,false,false], count:1, intensity:'Unexpected', mode:'Poster', text:'HUE', ratio:60, archive:[]};
let state = JSON.parse(JSON.stringify(defaults));
try { const saved = JSON.parse(localStorage.getItem(key)); if(saved) state = {...state,...saved}; } catch(error) { console.warn('Could not load saved data',error); }
function persist(){ try { localStorage.setItem(key,JSON.stringify(state)); } catch(error){ notify('Browser storage unavailable; changes may not survive refresh.'); console.warn(error); } }
function notify(message){ $('#status').textContent=message; }
const random=(min,max)=>min+Math.random()*(max-min);
function hslToHex(h,s,l){
  h=((h%360)+360)%360; s/=100; l/=100;
  const a=s*Math.min(l,1-l);
  const channel=n=>{const k=(n+h/30)%12; return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};
  return ('#'+channel(0)+channel(8)+channel(4)).toUpperCase();
}
function generate(){
  if(state.locks.every(Boolean)){notify('Unlock at least one colour first.');return;}
  const base=random(0,360);
  const recipes={Subtle:[[0,25,45],[25,40,75],[45,25,85],[15,30,30],[60,15,92]],Unexpected:[[0,85,60],[150,55,25],[35,65,80],[220,70,42],[80,20,85]],Extreme:[[0,95,55],[180,90,45],[95,90,65],[265,80,25],[45,90,80]]};
  state.colors=recipes[state.intensity].map(([offset,s,l],i)=>state.locks[i]?state.colors[i]:hslToHex(base+offset+random(-18,18),Math.min(100,s+random(-8,8)),Math.max(5,Math.min(95,l+random(-7,7)))));
  state.count++; render(); persist(); notify('New palette generated.'); console.log('Generated palette',state.colors);
}
function luminance(hex){const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
function render(){
  state.colors.forEach((c,i)=>{document.documentElement.style.setProperty('--c'+(i+1),c);swatches[i].querySelector('code').textContent=c;const b=swatches[i].querySelector('button');b.textContent=state.locks[i]?'Locked':'Lock';b.setAttribute('aria-pressed',String(state.locks[i]));});
  $('#specimen').textContent='Specimen '+String(state.count).padStart(3,'0');
  $('#intensity').value=state.intensity; $('#preview-type').value=state.mode; $('#preview-text').value=state.text; $('#proportion').value=state.ratio;
  $('#ratio').textContent=state.ratio+'%'; document.documentElement.style.setProperty('--ratio',state.ratio+'%');
  $('#composition').dataset.mode=state.mode; $('#preview-label').textContent=String(['Poster','Editorial','Abstract'].indexOf(state.mode)+1).padStart(2,'0')+' / '+state.mode;
  const title=$('.poster-text strong');title.textContent=state.text; 
  $('#preview-text').disabled=state.mode==='Abstract';
  const a=luminance(state.colors[0]),b=luminance(state.colors[1]);const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  $('#contrast-result').textContent=ratio.toFixed(2)+':1 — '+(ratio>=4.5?'WCAG AA for normal text':ratio>=3?'WCAG AA for large text only':'Below AA for normal and large text');
  renderArchive();
}
async function copy(text){try{await navigator.clipboard.writeText(text);notify('Copied '+text);console.log('Copied',text);}catch(error){notify('Clipboard unavailable. Select and copy the HEX code manually.');}}
function renderArchive(){
  const list=$('#archive-list');list.replaceChildren();$('.empty').hidden=state.archive.length>0; $('nav a[href="#archive"]').textContent='Archive ('+state.archive.length+')';
  state.archive.forEach((item,i)=>{
    const article=document.createElement('article');article.className='archive-item';
    const strip=document.createElement('div');strip.className='archive-strip';item.colors.forEach(c=>{const span=document.createElement('span');span.style.background=c;strip.append(span);});
    const heading=document.createElement('h3');heading.textContent=item.name;
    const codes=document.createElement('p');codes.className='mono';codes.textContent=item.colors.join(' / ');
    article.append(strip,heading,codes);
    const action=(label,fn)=>{const button=document.createElement('button');button.textContent=label;button.addEventListener('click',fn);article.append(button);};
    action('Open',()=>{state.colors=[...item.colors];state.locks=[false,false,false,false,false];render();persist();location.hash='studio';console.log('Opened',item.name);});
    action('Copy all',()=>copy(item.colors.join(', ')));
    action('Delete',()=>{if(!confirm('Delete '+item.name+'?'))return;state.archive.splice(i,1);render();persist();console.log('Deleted',item.name);});
    list.append(article);
  });
}
$('#generate').addEventListener('click',generate);
swatches.forEach((swatch,i)=>{const [lock,copyButton]=swatch.querySelectorAll('button');lock.addEventListener('click',()=>{state.locks[i]=!state.locks[i];render();persist();console.log('Lock',i,state.locks[i]);});copyButton.addEventListener('click',()=>copy(state.colors[i]));});
[['intensity','intensity','change'],['preview-type','mode','change'],['preview-text','text','input'],['proportion','ratio','input']].forEach(([id,field,event])=>$('#'+id).addEventListener(event,e=>{state[field]=field==='ratio'?Number(e.target.value):e.target.value;render();persist();}));
// Randomly rearrange all unlocked colours, with no unlocked position left unchanged.
$('#swap').addEventListener('click',()=>{
 const indices=state.colors.map((_,i)=>i).filter(i=>!state.locks[i]);
 if(indices.length<2){notify('Unlock at least two colours to shuffle.');return;}
 for(let i=indices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]];}
 const previous=[...state.colors];
 indices.forEach((index,i)=>{state.colors[index]=previous[indices[(i+1)%indices.length]];});
 render();persist();notify('Palette shuffled.');console.log('Shuffled palette',state.colors);
});
$('#save').addEventListener('click',()=>{const name=prompt('Name your palette:','Specimen '+String(state.count).padStart(3,'0'));if(name===null)return;state.archive.push({name:name.trim()||'Untitled palette',colors:[...state.colors]});render();persist();notify('Palette saved to archive.');console.log('Saved palette',name);});
render();console.log('HUE — Week 3 loaded');

const cover=document.querySelector('.cover');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let fadePending=false;
function fadeCover(){
 const progress=Math.max(0,Math.min(1,-cover.getBoundingClientRect().top/Math.max(1,cover.offsetHeight)));
 cover.style.opacity=reducedMotion.matches?'1':String(1-progress);
 fadePending=false;
}
window.addEventListener('scroll',()=>{if(!fadePending){fadePending=true;requestAnimationFrame(fadeCover);}},{passive:true});
window.addEventListener('resize',fadeCover);fadeCover();

const API='PASTE_YOUR_WEB_APP_URL_HERE';
const $=id=>document.getElementById(id),ICON={Electronics:'📱','Personal Items':'👜','Documents / ID':'🪪','School Supplies':'✏️',Clothing:'👕',Others:'📦'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toISOString().slice(0,10),fmt=d=>new Date(d).toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'});
let S={items:[],claims:[],notes:[],users:[]},me=null,tok=null,busy=false,page='home',claimId=null;
try{tok=localStorage.getItem('tii_tok')}catch(e){}
const setTok=t=>{tok=t;try{t?localStorage.setItem('tii_tok',t):localStorage.removeItem('tii_tok')}catch(e){}};
async function api(action,body={}){
 if(API.startsWith('PASTE'))throw new Error('Set your Web App URL at the top of script.js first.');
 let j;try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token:tok,...body})});j=await r.json()}
 catch(e){throw new Error('Cannot reach the server. Check your internet and the Web App URL.')}
 if(j.error){if(j.error==='auth'){setTok(null);me=null;view(false);throw new Error('Your session ended. Please log in again.')}throw new Error(j.error)}return j}
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;t.setAttribute('role','status');document.body.appendChild(t);setTimeout(()=>t.remove(),3000)}
async function run(btn,fn,ok){if(btn)btn.disabled=true;busy=true;try{await fn();if(ok)toast(ok)}catch(e){toast(e.message)}finally{if(btn)btn.disabled=false;busy=false}}
const item=id=>S.items.find(i=>i.id===id);
function view(on){$('authView').classList.toggle('hidden',on);$('appView').classList.toggle('hidden',!on);$('nav').classList.toggle('hidden',!on);$('userLabel').textContent=on&&me?`${me.name} (${me.role})`:'';
 if(on&&me){$('adminNav').classList.toggle('hidden',me.role!=='Admin');$('welcomeTitle').textContent='Hello, '+me.name.split(' ')[0]}}
async function sync(){const d=await api('data');me=d.me;S=d;render(page)}
async function enter(){if(!tok)return view(false);try{await sync();view(true);show('home')}catch(e){view(false);$('authMsg').textContent=e.message}}
function show(p){page=p;document.querySelectorAll('#appView>section').forEach(s=>s.classList.toggle('hidden',s.id!==p+'Page'));
 document.querySelectorAll('#nav [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===p));render(p)}
const pic=i=>`https://drive.google.com/thumbnail?id=${encodeURIComponent(i.photo)}&sz=w600`;
function card(i,act=true){const mine=i.by===me.id,open=i.status==='Open';
 return `<article class="item"><div class="thumb">${i.photo?`<img src="${pic(i)}" alt="${esc(i.name)}" loading="lazy">`:ICON[i.cat]||'📦'}</div><div class="ib"><div><span class="tag ${i.type}">${i.type}</span><span class="tag ${i.status}">${i.status}</span></div><h3>${esc(i.name)}</h3><p>${esc(i.cat)} · ${esc(i.loc)} · ${fmt(i.date)}</p><p>${esc(i.desc)}</p>${act&&open&&!mine?`<div class="actions"><button class="small" data-claim="${i.id}">${i.type==='Found'?'This is mine':'I found this'}</button></div>`:''}</div></article>`}
const list=(a,e)=>a.length?a.join(''):`<div class="empty">${e}</div>`;
function render(p){if(!me)return;
 if(p==='home'){const it=S.items,c=t=>it.filter(i=>i.type===t).length;
  $('stats').innerHTML=[[it.length,'Total reports'],[c('Lost'),'Lost items'],[c('Found'),'Found items'],[it.filter(i=>i.status==='Returned').length,'Returned to owners']].map(x=>`<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  $('recentItems').innerHTML=list(it.slice(0,6).map(i=>card(i)),'No reports yet. Submit the first one.')}
 if(p==='browse'){const q=$('searchInput').value.toLowerCase(),c=$('categoryFilter').value,t=$('typeFilter').value;
  $('browseItems').innerHTML=list(S.items.filter(i=>(!c||i.cat===c)&&(!t||i.type===t)&&(`${i.name} ${i.desc} ${i.loc}`.toLowerCase().includes(q))).map(i=>card(i)),'No items match your search. Try fewer words or another category.')}
 if(p==='returned'){const r=S.items.filter(i=>i.status==='Returned');$('retCount').textContent=r.length?`${r.length} item${r.length>1?'s':''} reunited with their owners.`:'';$('returnedItems').innerHTML=list(r.map(i=>card(i,false)),'No items have been returned yet. Approved claims will appear here.')}
 if(p==='report'&&!$('itemDate').value)$('itemDate').value=today();
 if(p==='claims'){const cl=S.claims.filter(c=>c.by===me.id);
  $('myClaims').innerHTML=list(cl.map(c=>{const i=item(c.item)||{name:'Removed item'};return `<div class="row"><div><b>${esc(i.name)}</b><br><span class="muted">${esc(c.proof)}</span></div><div class="actions"><span class="tag ${c.status}">${c.status}</span>${c.status==='Approved'?`<button class="small" data-slip="${c.id}">Print claim slip</button>`:''}</div></div>`}),'You haven’t claimed any items yet. Browse items to find yours.');
  $('myReports').innerHTML=list(S.items.filter(i=>i.by===me.id).map(i=>`<div class="row"><div><b>${esc(i.name)}</b><br><span class="muted">${i.type} · ${esc(i.loc)} · ${fmt(i.date)}</span></div><div class="actions"><span class="tag ${i.status}">${i.status}</span><button class="small danger" data-del="${i.id}">Delete</button></div></div>`),'You haven’t submitted any reports yet.')}
 if(p==='notifications'){const n=S.notes;
  $('myNotifications').innerHTML=list(n.map(x=>`<div class="row note ${x.read==='true'?'':'unread'}"><div>${esc(x.text)}<br><small class="muted">${fmt(x.date)}</small></div></div>`),'No notifications yet.');
  if(n.some(x=>x.read!=='true')){n.forEach(x=>x.read='true');api('markRead').catch(()=>{})}}
 if(p==='admin'&&me.role==='Admin'){const pc=S.claims.filter(c=>c.status==='Pending').length;
  $('adminStats').innerHTML=[[S.items.length,'Reports'],[S.items.filter(i=>i.status==='Open').length,'Open items'],[pc,'Pending claims'],[S.users.length,'Users']].map(x=>`<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
  $('adminItems').innerHTML=list(S.items.map(i=>`<div class="row"><div><b>${esc(i.name)}</b> <span class="tag ${i.type}">${i.type}</span><br><span class="muted">${esc(i.byName)} · ${esc(i.loc)} · ${fmt(i.date)}</span></div><div class="actions"><select data-status="${i.id}" aria-label="Status">${['Open','Returned'].map(s=>`<option${s===i.status?' selected':''}>${s}</option>`).join('')}</select><button class="small danger" data-del="${i.id}">Delete</button></div></div>`),'No reports.');
  $('adminClaims').innerHTML=list(S.claims.map(c=>`<div class="row"><div><b>${esc((item(c.item)||{name:'Removed item'}).name)}</b> · ${esc(c.byName)}<br><span class="muted">${esc(c.proof)}</span></div><div class="actions"><span class="tag ${c.status}">${c.status}</span>${c.status==='Pending'?`<button class="small" data-ok="${c.id}">Approve</button><button class="small danger" data-no="${c.id}">Reject</button>`:''}</div></div>`),'No claim requests.');
  $('adminUsers').innerHTML=`<table><tr><th>Name</th><th>Email</th><th>Role</th></tr>${S.users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td></tr>`).join('')}</table>`}
 const un=S.notes.filter(x=>x.read!=='true').length;$('dot').textContent=un;$('dot').classList.toggle('hidden',!un)}
const err=(el,m)=>$(el).textContent=m;
$('showRegister').onclick=()=>{$('loginForm').classList.add('hidden');$('registerForm').classList.remove('hidden');$('authTitle').textContent='Create your account';err('authMsg','')};
$('showLogin').onclick=()=>{$('registerForm').classList.add('hidden');$('loginForm').classList.remove('hidden');$('authTitle').textContent='Welcome back';err('authMsg','')};
async function auth(btn,action,body){err('authMsg','Please wait…');btn.disabled=true;try{const r=await api(action,body);setTok(r.token);err('authMsg','');await enter()}catch(e){err('authMsg',e.message)}finally{btn.disabled=false}}
$('loginBtn').onclick=e=>auth(e.target,'login',{email:$('loginEmail').value,pass:$('loginPass').value});
$('registerBtn').onclick=e=>auth(e.target,'register',{name:$('regName').value,email:$('regEmail').value,pass:$('regPass').value,role:$('regRole').value});
$('logout').onclick=async()=>{try{await api('logout')}catch(e){}setTok(null);me=null;view(false)};
$('nav').onclick=e=>{const b=e.target.closest('[data-page]');if(b)show(b.dataset.page)};
['searchInput','categoryFilter','typeFilter'].forEach(id=>$(id).oninput=()=>render('browse'));
function shrink(file){return new Promise(res=>{if(!file)return res('');const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.7))};im.onerror=()=>res('');im.src=r.result};r.onerror=()=>res('');r.readAsDataURL(file)})}
$('submitReport').onclick=e=>{const v=id=>$(id).value.trim(),f=['itemName','itemDate','itemLocation','itemDescription'];
 if(f.some(id=>!v(id)))return err('reportMsg','Fill in all fields marked with *.');err('reportMsg','');
 run(e.target,async()=>{const photo=await shrink($('itemPhoto').files[0]);
  await api('addItem',{type:v('itemType'),name:v('itemName'),cat:v('itemCategory'),date:v('itemDate'),loc:v('itemLocation'),desc:v('itemDescription'),photo});
  f.forEach(id=>$(id).value='');$('itemPhoto').value='';await sync();show('browse')},'Report submitted')};
document.body.addEventListener('click',e=>{const t=e.target,d=k=>t.dataset[k];
 if(d('claim')){claimId=d('claim');$('dlgItem').textContent=item(claimId).name;$('dlgProof').value='';$('dlg').showModal()}
 if(d('del')&&confirm('Delete this report?'))run(t,async()=>{await api('deleteItem',{id:d('del')});await sync()},'Report deleted');
 if(d('ok')||d('no'))run(t,async()=>{await api('decide',{id:d('ok')||d('no'),ok:!!d('ok')});await sync()},d('ok')?'Claim approved':'Claim rejected');
 if(d('slip')){const c=S.claims.find(c=>c.id===d('slip')),i=item(c.item)||{name:'Removed item',loc:'-',type:'-',cat:'-'};
  $('slipBody').innerHTML=`<div class="slip"><h2>Tanauan Institute Incorporated</h2><p class="sub">Lost &amp; Found Claim Slip · Slip no. ${esc(c.id.toUpperCase())}</p><table><tr><td>Item</td><td>${esc(i.name)}</td></tr><tr><td>Category</td><td>${esc(i.cat)}</td></tr><tr><td>Reported as</td><td>${esc(i.type)} at ${esc(i.loc)}</td></tr><tr><td>Claimed by</td><td>${esc(c.byName)} (${esc(c.byRole)})</td></tr><tr><td>Email</td><td>${esc(c.byEmail)}</td></tr><tr><td>Claim approved</td><td>${fmt(c.decided||c.date)}</td></tr></table><p>Present this slip and a valid school ID at the school office to receive the item.</p><div class="sig"><div>Claimant’s signature</div><div>Office staff signature</div><div>Date received</div></div></div>`;$('slip').showModal()}});
$('slipPrint').onclick=()=>window.print();$('slipClose').onclick=()=>$('slip').close();$('dlgNo').onclick=()=>$('dlg').close();
$('dlgOk').onclick=e=>{const p=$('dlgProof').value.trim();if(!p)return $('dlgProof').focus();
 run(e.target,async()=>{await api('addClaim',{item:claimId,proof:p});$('dlg').close();await sync();show('claims')},'Claim sent for review')};
document.body.addEventListener('change',e=>{const id=e.target.dataset.status;if(id)run(null,async()=>{await api('setStatus',{id,status:e.target.value});await sync()},'Status updated')});
setInterval(()=>{if(!me||document.hidden||busy||document.activeElement.tagName==='SELECT'||document.querySelector('dialog[open]'))return;sync().catch(()=>{})},15000);
enter();

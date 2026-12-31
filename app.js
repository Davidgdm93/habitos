{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
/* fechas: el día cambia a las 3:00 */
const pad=n=>String(n).padStart(2,'0'),K=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),P=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)},
 add=(k,n)=>{const d=P(k);d.setDate(d.getDate()+n);return K(d)},diff=(a,b)=>Math.round((P(b)-P(a))/864e5),monday=k=>add(k,-((P(k).getDay()+6)%7)),
 today=()=>{const d=new Date();d.setHours(d.getHours()-3);return K(d)},fmt=(k,o)=>P(k).toLocaleDateString('es-ES',o),cap=s=>s[0].toUpperCase()+s.slice(1),
 mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m},hm=n=>{n=(Math.round(n)%1440+1440)%1440;return pad(n/60|0)+':'+pad(n%60)},dur=n=>(n/60|0)+' h'+(n%60?' '+pad(n%60):''),L7=['L','M','X','J','V','S','D'];
/* datos */
const CFG={sleep:450,wake:'08:00',early:'07:00',fza:4,est:5,lecMin:15,estMin:30,custom:{},off:{}};
const st={server:{},pend:{},fly:{}},LS='habitos27';let db=null,offline=false,busy=false,timer=0;
try{const o=JSON.parse(localStorage.getItem(LS));if(o){st.server=o.server||{};st.pend=o.pend||{}}}catch{}
const obj=x=>x&&typeof x=='object'&&!Array.isArray(x),merge=(a,b)=>{const o={...a};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?merge(o[k],b[k]):b[k];return o};
const lay=(a,b)=>!b?a:b.__del?undefined:merge(a||{},b),get=p=>lay(lay(st.server[p],st.fly[p]),st.pend[p]);
const paths=c=>[...new Set([...Object.keys(st.server),...Object.keys(st.fly),...Object.keys(st.pend)])].filter(p=>p.startsWith(c)&&get(p)).sort();
const keep=()=>{try{localStorage.setItem(LS,JSON.stringify({server:st.server,pend:merge(st.fly,st.pend)}))}catch{if(APP)setTimeout(()=>toast('No se ha podido guardar'))}};
let memo={};const day=k=>get('days/'+k)||{},cfg=()=>memo.cfg??=merge(CFG,get('config/main')||{});
function save(path,patch){st.pend[path]=st.pend[path]&&!patch.__del?merge(st.pend[path].__del?{}:st.pend[path],patch):patch;memo={};keep();render();clearTimeout(timer);timer=setTimeout(flush,350)}
async function flush(){if(APP){for(const p in st.pend){const v=get(p);if(v)st.server[p]=v;else delete st.server[p]}st.pend={};memo={};keep();ghSoon();return}if(!db||busy)return;busy=true;
 for(const p of Object.keys(st.pend)){const x=st.pend[p];st.fly[p]=x;delete st.pend[p];
  try{const r=db.doc(p);if(x.__del){await r.delete();delete st.server[p]}else{const s=await r.get();if(!s.exists&&s.metadata?.fromCache)throw{code:'unavailable'};if(s.exists)await r.update(x);else await r.set(x);st.server[p]=merge(s.exists?s.data():{},x)}
   delete st.fly[p];offline=false}
  catch(e){const q=st.pend[p];st.pend[p]=q?(q.__del?q:merge(x.__del?{}:x,q)):x;delete st.fly[p];offline=true;busy=false;memo={};keep();render();clearTimeout(timer);timer=setTimeout(flush,15e3);return}}
 busy=false;memo={};keep();render();if(Object.keys(st.pend).length)flush()}
/* hábitos */
const M=[['resp','Respiración consciente',5],['ojos','Ejercicios de ojos',2],['ejer','Ejercicios',3],['te','Té verde o negro',4],['sol','Luz solar, si hay',1],['skin','Cara y skin care',5],['mov','Estiramientos y movilidad',10]],
 N=[['ducha','Ducha, si no la hiciste antes',10],['skin','Skin care',5],['diario','Cuaderno: cómo ha ido y mañana',5],['med','Meditación',10],['lec','Lectura',15]],
 MD=['resp','ojos','ejer','te','skin','mov1','mov2'],ND=['ducha','skin','diario','med'],NMIN=45;
const BASE=[['man','Rutina de mañana','man'],['pam','Primera hora sin pantallas','man'],['sue','Dormir lo que toca','man'],['aer','Aeróbico','dia'],['fza','Fuerza','dia'],['lec','Lectura','dia'],['est','Estudio o inglés','dia'],['pau','Pausa consciente','dia'],['noc','Rutina de noche','noc'],['ppm','Última hora sin pantallas','noc']].map(([id,name,when])=>({id,name,when}));
const habits=()=>memo.h??=[...BASE.map(h=>({...h,goal:h.id=='fza'?cfg().fza:h.id=='est'?cfg().est:7})),...Object.entries(cfg().custom).filter(([,c])=>c).map(([id,c])=>({id,name:c.name,when:c.when,goal:c.goal,since:c.since,own:1}))];
const active=(h,k)=>!(cfg().off[h.id]&&k>=cfg().off[h.id])&&!(h.since&&k<h.since);
const slept=s=>s&&s.bed&&s.up?(mins(s.up)-mins(s.bed)+1440)%1440:0;
const lecOk=d=>(d.lec||0)>=cfg().lecMin;
function frac(h,k){const d=day(k);switch(h.id){case'man':return MD.filter(x=>d.m?.[x]).length/MD.length;case'noc':return(ND.filter(x=>d.n?.[x]).length+(lecOk(d)?1:0))/5;case'lec':return Math.min(1,(d.lec||0)/cfg().lecMin);case'est':return Math.min(1,(d.est||0)/cfg().estMin);case'sue':{const m=slept(d.sleep);return m?Math.min(1,m/cfg().sleep):0}default:return h.own?(d.c?.[h.id]?1:0):d[h.id]?1:0}}
const done=(h,k)=>frac(h,k)>=1,real=d=>Object.keys(d).some(x=>!['wake','mode'].includes(x)&&(obj(d[x])?Object.values(d[x]).some(Boolean):d[x]));
const start=()=>memo.s??=(paths('days/').map(p=>p.slice(5)).find(k=>k<=today()&&real(day(k)))||today());
/* los hábitos semanales solo exigen un día cuando ya no queda margen */
function need(h,k){if(!active(h,k))return false;if(h.goal>=7)return true;const m=monday(k),from=start()>m?start():m,len=diff(from,add(m,7)),goal=Math.min(len,Math.ceil(h.goal*len/7));let n=0;for(let x=from;x<k;x=add(x,1))if(done(h,x))n++;return n<goal&&goal-n>=diff(k,add(m,7))}
function ev(k){return(memo.e??={})[k]??=(()=>{const it=habits().filter(h=>active(h,k)).map(h=>({h,f:frac(h,k),d:done(h,k),r:need(h,k)})),c=it.filter(i=>i.d||i.r),n=c.filter(i=>i.d).length;return{it,n,t:c.length,p:c.length?n/c.length:0,f:c.length?c.reduce((a,i)=>a+i.f,0)/c.length:0,ok:c.length>0&&n==c.length}})()}
const inRange=k=>k>=start()&&k<=today(),weekN=(h,k)=>{let n=0;for(let i=0,m=monday(k);i<7;i++)if(done(h,add(m,i)))n++;return n};
/* widget: un resumen sin nombres en un gist oculto del propio usuario. Solo en la app instalada y si se conecta */
const GK='habitos27-gh',GF='habitos.json',CODE={man:'a',pam:'b',sue:'c',aer:'d',fza:'e',lec:'f',est:'g',pau:'h',noc:'i',ppm:'j'};
let gh=null,gt=0,gb=false;try{gh=JSON.parse(localStorage.getItem(GK))}catch{}
const ghKeep=()=>{try{gh?localStorage.setItem(GK,JSON.stringify(gh)):localStorage.removeItem(GK)}catch{}};
function brief(){const T=today(),m=monday(T),wk=o=>Array.from({length:7},(_,i)=>add(m,o*7+i));let z=0;
 return JSON.stringify({v:1,w:m,s:Math.min(6,Math.max(0,diff(m,start()))),h:habits().filter(h=>active(h,T)).map(h=>[CODE[h.id]||'z'+ ++z,h.goal,wk(0).map(x=>x<=T&&done(h,x)?1:0).join(''),...(h.own?[{man:'m',dia:'d',noc:'n'}[h.when]]:[])]),k:[-7,-6,-5,-4,-3,-2,-1].map(o=>{const p=rate(wk(o)).p;return p==null?null:Math.round(p*100)})})}
async function api(path,method,body,t){const r=await fetch('https://api.github.com/'+path,{method,cache:'no-store',keepalive:!!body,signal:AbortSignal.timeout(15e3),headers:{authorization:'Bearer '+(t||gh.t),accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)});if(!r.ok)throw Object.assign(Error('github'),{s:r.status});return r.json()}
const pack=b=>({description:'Hábitos',files:{[GF]:{content:b}}});
async function ghPush(){clearTimeout(gt);if(!gh||gb)return;const b=brief();if(b==gh.last&&!gh.err)return;gb=true;let again=0;
 try{await api('gists/'+gh.id,'PATCH',pack(b));if(gh){Object.assign(gh,{last:b,at:Date.now(),err:0});ghKeep();if(brief()!=b)again=500}}
 catch(e){if(gh){const bad=[401,404].includes(e.s);if(bad&&gh.err!=e.s)toast('El widget se ha desconectado. Míralo en Ajustes.');gh.err=bad?e.s:1;ghKeep();if(!bad&&!document.hidden)again=15e3}}
 gb=false;if($('ghS')&&gh)$('ghS').textContent=ghSay();if(again){clearTimeout(gt);gt=setTimeout(ghPush,again)}}
const ghSoon=()=>{if(gh){clearTimeout(gt);gt=setTimeout(ghPush,800)}};
const ghSay=()=>gh.err>1?'GitHub ya no acepta el permiso. Desconecta y vuelve a conectar.':gh.err||brief()!=gh.last?'Hay cambios sin enviar. Se enviarán cuando haya conexión.':'Todo enviado. Último envío: '+new Date(gh.at).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'.';
/* lo pendiente de hoy no resta */
function rate(ks,id){let a=0,b=0;for(const k of ks)if(inRange(k))for(const i of ev(k).it)if((!id||i.h.id==id)&&(i.d||(i.r&&k<today()))){b++;if(i.d)a++}return{a,b,p:b?a/b:null}}
const pct=r=>r.p==null?'–':Math.round(r.p*100)+' %';
/* sueño */
const wake=k=>day(k).wake||cfg().wake,bed=k=>hm(mins(wake(add(k,1)))-cfg().sleep),short=k=>(day(k).mode||(mins(wake(k))<mins(cfg().early)?'corta':'completa'))=='corta';
const plan=k=>{const b=mins(bed(k));return{off:hm(b-60),go:hm(b-NMIN),bed:hm(b)}};
const onTime=k=>{const s=day(k).sleep;if(!s?.bed)return false;const x=(mins(s.bed)-mins(bed(add(k,-1)))+2160)%1440-720;return x<=15};
/* estado de la vista */
let lastOpen='',lastK='',lastTab='';const APP=!window.claude,standalone=navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
let ui={tab:'hoy',k:null,open:null,seg:'semana',off:0,h:null},T=today(),pop='',sheet=null;
const cur=()=>ui.k||T,isNow=()=>cur()==T;
function phase(){const h=new Date(),m=h.getHours()*60+h.getMinutes();if(m<180)return'noc';if(m<720)return'man';const b=mins(bed(T)),nb=b<720?b+1440:b;return m>=nb-90?'noc':'dia'}
const TICK='<svg viewBox="0 0 16 16"><path d="m3 8.500 3.300 3.300L13 5"/></svg>',CH='<svg class="chev" viewBox="0 0 9 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m2 2 5 5-5 5"/></svg>';
const IC={resp:'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6',ojos:'M2 12s3.5-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',ejer:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',te:'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8ZM17 9h1.500a2.500 2.500 0 0 1 0 5H17M8 2v2.500M12 2v2.500',sol:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M5 19l1.400-1.400M17.600 6.400 19 5',skin:'M12 3s6.500 6.800 6.500 11.200a6.500 6.500 0 0 1-13 0C5.500 9.800 12 3 12 3Z',mov:'M13.800 4a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0M4 10.500l8-2 8-2M12 8.500V14l-4 7M12 14l5 6.500',tel:'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 4l18 17',sue:'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z',aer:'M3 12h4l2.500-6 4.500 12 2.500-6H21',fza:'M7 7v10M17 7v10M4 9.500v5M20 9.500v5M7 12h10',est:'M12 4 2 9l10 5 10-5-10-5ZM6 11.500V16c2 2.500 10 2.500 12 0v-4.500',lec:'M12 6.500C10 5 7 4.500 3.500 4.500v14c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14C17 4.500 14 5 12 6.500Zm0 0v14',pau:'M12 20c-5 0-8-3-9-8 3 0 5 1 6 2 0-4 1.500-7 3-9 1.500 2 3 5 3 9 1-1 3-2 6-2-1 5-4 8-9 8Z',ducha:'M5 21V6a3 3 0 0 1 6 0M7.500 10a3.800 3.800 0 0 1 7 0ZM9 13.500v1M13 13.500v1M9 18v1M13 18v1',diario:'M7 3h11v18H7zM7 8H5M7 12H5M7 16H5M11 8h4M11 12h4',own:'m12 3 2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-2.900-5.400 2.900 1.100-6.100-4.500-4.300 6.100-.8Z'};
Object.assign(IC,{mov1:IC.mov,mov2:IC.mov,med:IC.pau,pam:IC.tel,ppm:IC.tel});const tl=v=>`<span class="tl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[v]||IC.own}"/></svg></span>`;
const step=(a,v,name,on,m,sub)=>`<button class="row ${pop==a+v?'pop':''}" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${tl(v)}<span class="tx"><b>${esc(name)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${m?`<span class="min num">${m} min</span>`:''}<span class="ck"><i>${TICK}</i></span></button>`;
const habitRow=(v,name,on,sub,sh,extra='')=>`<div class="row"><button class="main" data-a="open" data-v="${sh}">${tl(v)}<span class="tx"><b>${esc(name)}</b><small>${esc(sub)}</small></span></button>${extra}<button class="ck ${pop=='hab'+v?'pop':''}" data-a="hab" data-v="${v}" aria-pressed="${!!on}" aria-label="${esc(name)}"><i>${TICK}</i></button></div>`;
/* semanal: sin fallos sueltos, solo lo que llevas de la meta */
const wsay=(h,k)=>{const n=weekN(h,k);return n>=h.goal?`${n} de ${h.goal}, semana cumplida`:need(h,k)&&!done(h,k)?`${n} de ${h.goal}. Hoy toca para llegar`:k==today()&&!done(h,k)?`${n} de ${h.goal}. Hoy es opcional`:`${n} de ${h.goal} esta semana`};
const wbar=(h,ks)=>{const n=ks.filter(k=>done(h,k)).length,T=today(),from=start()>ks[0]?start():ks[0],len=Math.max(0,diff(from,ks[6])+1),want=Math.max(n,Math.min(len,Math.ceil(h.goal*len/7)))||h.goal,left=ks.filter(k=>k>T||(k==T&&!done(h,k))).length,lost=len?Math.max(0,want-n-left):0;
 return`<span class="wb ${hcol(h)}" role="img" aria-label="${n} de ${h.goal} esta semana${lost?', no se llegó a la meta':''}">${Array.from({length:want},(_,i)=>`<b class="${i<n?'y':i>=want-lost?'n':''}"></b>`).join('')}</span>`};
const wdots=h=>{const n=weekN(h,cur());return`<span class="dots" role="img" aria-label="${n} de ${h.goal} esta semana">${Array.from({length:h.goal},(_,i)=>`<i class="${i<n?'y':''}"></i>`).join('')}</span>`};
function mSteps(k){const m=day(k).m||{};if(!short(k))return[M.map(s=>[s[0],s[1],s[2],s[0]=='mov'?m.mov1&&m.mov2:m[s[0]]]),[]];
 return[[['resp',M[0][1],5,m.resp],['mov1','Movilidad básica',5,m.mov1],['skin',M[5][1],5,m.skin]],[...M.slice(1,5).map(s=>[s[0],s[1],s[2],m[s[0]]]),['mov2','Completar la movilidad',5,m.mov2]]]}
function moment(w,k){const d=day(k),H=Object.fromEntries(habits().filter(h=>active(h,k)).map(h=>[h.id,h])),own=habits().filter(h=>h.own&&h.when==w&&active(h,k)),o=[];
 const ownRows=()=>own.map(h=>h.goal<7?`<div class="row">${step('hab',h.id,h.name,done(h,k),0,wsay(h,k))}</div>`:step('hab',h.id,h.name,done(h,k))).join('');
 if(w=='man'){
  if(H.sue){const s=d.sleep,m=slept(s);o.push(`<button class="row" data-a="open" data-v="sleep" ${m>=cfg().sleep?'aria-pressed="true"':''}>${tl('sue')}<span class="tx"><b>${m?'He dormido '+dur(m):'¿Cómo has dormido?'}</b><small>${m?s.bed+' a '+s.up:'Anota la noche'}</small></span>${m>=cfg().sleep?`<span class="ck"><i>${TICK}</i></span>`:CH}</button>`)}
  if(H.man){const s=short(k),[a,b]=mSteps(k),left=b.filter(x=>!x[3]),lm=left.reduce((n,x)=>n+x[2],0);
   o.push(`<div class="seg" role="group" aria-label="Rutina">${[['completa','Completa, 30 min'],['corta','Corta, 15 min']].map(([v,t])=>`<button data-a="mode" data-v="${v}" aria-pressed="${s==(v=='corta')}">${t}</button>`).join('')}</div>`,...a.map(x=>step('m',x[0],x[1],x[3],x[2])));
   if(a.some(x=>!x[3]&&x[0]!='sol'))o.push(`<button class="lnk" data-a="all" data-v="m">Marcar la rutina hecha</button>`);
   if(s&&left.length)o.push(`<p class="sub" style="padding:8px 0">Quedan ${lm} min para recuperar en Día.</p>`)}
  if(H.pam)o.push(step('hab','pam','Primera hora sin pantallas',d.pam,0,'Solo calendario y correo'));o.push(ownRows())}
 if(w=='dia'){
  if(H.aer)o.push(habitRow('aer','Aeróbico',d.aer,d.aer&&d.aerWhat?d.aerWhat:'Todos los días','aer'));
  if(H.fza)o.push(habitRow('fza','Fuerza',d.fza,d.fza&&d.fzaWhat?d.fzaWhat:wsay(H.fza,k),'fza',wdots(H.fza)));
  if(H.est)o.push(habitRow('est','Estudio o inglés',done(H.est,k),d.est?`${d.estWhat||'Estudio'}, ${d.est} min`:wsay(H.est,k),'est',wdots(H.est)));
  if(H.lec){const b=d.lecB&&get('books/'+d.lecB);o.push(habitRow('lec','Lectura',done(H.lec,k),d.lec?d.lec+' min'+(b?', '+b.title:''):'O en la rutina de noche','lec'))}
  if(H.pau)o.push(step('hab','pau','Pausa consciente',d.pau,0,'Parar, respirar, agradecer'));o.push(ownRows());
  if(H.man&&short(k)){const b=mSteps(k)[1];o.push(`<div class="c-man"><h3>Recuperar de la mañana</h3>${b.map(x=>step('m',x[0],x[1],x[3],x[2])).join('')}</div>`)}}
 if(w=='noc'){const p=plan(k);
  o.push(`<div class="plan"><div><span>Pantallas fuera</span><b class="num" data-t="off" data-k="${k}">${p.off}</b></div><div><span>Rutina</span><b class="num" data-t="go" data-k="${k}">${p.go}</b></div><div><span>A dormir</span><b class="num" data-t="bed" data-k="${k}">${p.bed}</b></div></div><div class="wk"><label for="w-${k}">Mañana me levanto</label>${tin(k,1)}</div>`);
  if(H.noc){const n=d.n||{};o.push(...N.map(s=>step('n',s[0],s[1],s[0]=='lec'?lecOk(d):n[s[0]],s[0]=='lec'?cfg().lecMin:s[2],s[0]=='lec'&&lecOk(d)?'Hecha hoy, '+d.lec+' min':'')));
   if(ND.some(x=>!n[x])||!lecOk(d))o.push(`<button class="lnk" data-a="all" data-v="n">Marcar la rutina hecha</button>`)}
  if(H.ppm)o.push(step('hab','ppm','Última hora sin pantallas',d.ppm,0,'Solo calendario y correo'));o.push(ownRows());
  if(k==T){const b=day(add(k,1)).sleep?.bed;o.push(`<div style="padding-top:12px">${b?`<button class="btn soft" data-a="gobed" data-v="x">Acostado a las ${esc(b)}. Deshacer</button>`:`<button class="btn" data-a="gobed" data-v="">Me voy a dormir</button>`}</div>`)}}
 return o.join('')}
const tin=(k,n)=>{const t=add(k,n);return`<input type="time" id="w-${k}" class="${day(t).wake?'':'dflt'}" data-c="wake" data-k="${t}" value="${wake(t)}">`};
function count(w,k){let a=0,t=0;const e=ev(k).it.filter(i=>i.h.when==w);if(w=='dia'&&e.length==0)return[0,0];for(const i of e){if(!i.d&&!i.r)continue;t++;if(i.d)a++}return[a,t]}
function drawHoy(){const k=cur(),e=ev(k),ph=isNow()?phase():'dia',open=ui.open??ph,p=plan(k),left=diff(k,'2027-01-01');
 $('sky').className='sky '+({man:'am',dia:'dia',noc:'noche'})[ph];
 $('hT').textContent=cap(fmt(k,{weekday:'long',day:'numeric'}));$('hS').textContent=(left>0&&isNow()?cap(fmt(k,{month:'long'}))+`. ${left==1?'Falta 1 día':'Faltan '+left+' días'} para 2027`:cap(fmt(k,{month:'long',year:'numeric'})));
 if($('hN').textContent!=e.n&&lastK==k){$('hN').classList.remove('up');void $('hN').offsetWidth;$('hN').classList.add('up')}lastK=k;$('sun').classList.toggle('full',e.ok);$('hN').textContent=e.n;$('hD').textContent=`de ${e.t} hábitos`;$('arcF').style.strokeDasharray=`${e.f} 2`;$('arcF').style.opacity=e.f?1:0;$('sun').style.transform=`rotate(${e.f*180}deg)`;
 const nx=e.it.find(i=>i.r&&!i.d&&i.h.when==ph&&i.h.id!='sue');
 $('hX').textContent=!isNow()?(e.ok?'Día completo':''):e.ok?'Día completo':ph=='noc'?`A dormir a las ${p.bed}`:nx?`Ahora: ${nx.h.name.toLowerCase()}`:`Esta noche, a dormir a las ${p.bed}`;
 const m=monday(k);$('week').innerHTML=L7.map((l,i)=>{const x=add(m,i),v=ev(x),f=x>T;return`<button data-a="day" data-v="${x}" ${f?'disabled':''} ${x==k?'aria-current="date"':''} class="${!f&&v.ok?'full':''}" style="--p:${f?0:v.p*100}" aria-label="${fmt(x,{weekday:'long',day:'numeric',month:'long'})}, ${v.n} de ${v.t}">${l}<i class="num">${P(x).getDate()}</i></button>`}).join('');
 $('moms').innerHTML=(isNow()?'':`<button class="lnk" data-a="day" data-v="">Volver a hoy</button>`)+[['man','Mañana'],['dia','Día'],['noc','Noche']].map(([w,t])=>{const[a,n]=count(w,k),ok=n&&a==n,o=open==w;return`<section class="mom c-${w}"><button class="mh ${ok?'ok':''}" data-a="mom" data-v="${w}" aria-expanded="${o}"><h2>${t}</h2><span class="num">${ok?'Hecho':n?a+' de '+n:''}</span><svg viewBox="0 0 14 14"><path d="m5 2 5 5-5 5"/></svg></button>${o?`<div class="mb ${lastOpen==k+w?'':'new'}">${moment(w,k)}</div>`:''}</section>`}).join('');
 lastOpen=k+open;$('sync').hidden=!offline;pop='';$('inst').innerHTML=APP&&!standalone&&!ui.skip?`<div class="inst"><b>Instala Hábitos</b><ol><li>En Safari, pulsa el botón de compartir.</li><li>Elige «Añadir a pantalla de inicio».</li><li>Ábrela siempre desde su icono.</li></ol><button class="lnk" data-a="skip">Seguir en el navegador</button></div>`:''}
function drawSueno(){const p=plan(T),g=cfg().sleep,m=add(T,-6),ks=Array.from({length:7},(_,i)=>add(m,i)),v=ks.map(k=>slept(day(k).sleep)),max=Math.max(600,...v),nights=ks.filter((k,i)=>v[i]),avg=nights.length?v.reduce((a,b)=>a+b,0)/nights.length:0;
 $('sueno').innerHTML=`<div class="sky noche"><div class="wrap"><div class="top"><h1>Sueño</h1></div><div class="sleep"><p>Hoy, a dormir a las</p><b class="num" data-t="bed" data-k="${T}">${p.bed}</b><p>Pantallas fuera <span data-t="off" data-k="${T}">${p.off}</span>, rutina <span data-t="go" data-k="${T}">${p.go}</span></p></div></div></div>
 <div class="lift"><div class="wrap c-noc"><h2 class="hh" style="font-size:22px;margin:12px 0 2px">Próximos despertares</h2><p class="sub">Pon tus horas y te digo cuándo acostarte para dormir ${dur(g)}.</p>
 ${Array.from({length:7},(_,i)=>{const k=add(T,i);return`<div class="wk" style="border-bottom:1px solid var(--line)"><label for="w-${k}"><span style="display:block;font-weight:500">${i?cap(fmt(add(k,1),{weekday:'long',day:'numeric'})):'Mañana'}</span><span class="sub">Acostarse a las <span class="num" data-t="bed" data-k="${k}">${bed(k)}</span></span></label>${tin(k,1)}</div>`}).join('')}
 <h2 style="font-size:22px;margin:30px 0 0">Últimas 7 noches</h2>
 <div class="sb">${ks.map((k,i)=>`<button data-a="sleepday" data-v="${k}" aria-label="${fmt(k,{weekday:'long',day:'numeric'})}: ${v[i]?dur(v[i]):'sin anotar'}"><span class="num">${v[i]?(v[i]/60|0)+':'+pad(v[i]%60):''}</span><span class="b">${v[i]?`<i class="${v[i]>=g?'y':''}" style="height:${v[i]/max*100}%"></i>`:''}</span><span>${L7[(P(k).getDay()+6)%7]} ${P(k).getDate()}</span></button>`).join('')}<hr style="bottom:calc(22px + (100% - 42px)*${g/max})"></div>
 <p class="sub">La línea es tu meta de ${dur(g)}. Toca una noche para anotarla.</p>
 <div class="stats"><div><b class="num">${nights.length?dur(Math.round(avg)):'–'}</b><span>de media</span></div><div><b class="num">${v.filter(x=>x>=g).length} de ${nights.length}</b><span>noches con la meta</span></div><div><b class="num">${nights.filter(onTime).length} de ${nights.length}</b><span>acostado a la hora</span></div></div></div></div>`}
const COL=['#c2452d','#0f5c4c','#1f3f8f','#b5471b','#4a3a8c','#1d1d22','#8a5a00','#0c6b86'],col=t=>COL[[...String(t)].reduce((a,c)=>(a*31+c.charCodeAt())>>>0,7)%COL.length],cover=b=>`<span class="cv" style="background:${col(b.title)}"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></span>`;
const books=()=>paths('books/').map(p=>({id:p.slice(6),...get(p)})),bmin=id=>paths('days/').reduce((a,p)=>{const d=get(p);return a+(d.lecB==id?d.lec||0:0)},0);
function drawLec(){const B=books(),R=B.filter(b=>b.status=='leyendo'),W=B.filter(b=>b.status=='pendiente'),F=B.filter(b=>b.status=='terminado').sort((a,b)=>(b.end||'').localeCompare(a.end||'')),y=T.slice(0,4),d=day(T),wk=Array.from({length:7},(_,i)=>day(add(monday(T),i)).lec||0).reduce((a,b)=>a+b,0);
 $('lectura').innerHTML=`<div class="sky vino"><div class="wrap"><div class="top"><h1>Lectura</h1><button class="ico" data-a="book" data-v="" aria-label="Añadir libro"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></div>
 ${!B.length?`<div class="empty"><h2>¿Qué estás leyendo?</h2><p>Añade tu libro y apunta cada noche los minutos y la página.</p><button class="btn" data-a="book" data-v="">Añadir un libro</button></div>`:!R.length?'<p style="margin-top:10px">Elige tu próximo libro.</p>':''}
 ${R.map(b=>`<div class="now"><button data-a="book" data-v="${esc(b.id)}" aria-label="Editar ${esc(b.title)}">${cover(b)}</button><div><h2>${esc(b.title)}</h2><p class="sub">${esc(b.author)}</p>${b.pages?`<div class="bar"><i style="width:${Math.min(100,(b.page||0)/b.pages*100)}%"></i></div><p class="sub num">Página ${+b.page||0} de ${+b.pages}</p>`:`<p class="sub" style="margin-top:8px">${b.page?'Página '+ +b.page:''}</p>`}</div></div>`).join('')}</div></div><div class="lift"><div class="wrap page2">
 ${B.length?`<button class="btn" style="margin-top:10px" data-a="open" data-v="lec">${d.lec?`Hoy llevas ${d.lec} min`:'Apuntar la lectura de hoy'}</button>`:''}
 <div class="stats"><div><b class="num">${F.filter(b=>(b.end||'').startsWith(y)).length}</b><span>libros en ${y}</span></div><div><b class="num">${wk}</b><span>min esta semana</span></div><div><b class="num">${streak('lec').cur}</b><span>racha, en días</span></div></div>
 ${[['Quiero leer',W],['Terminados',F]].map(([t,l])=>l.length?`<h2 class="hh">${t}</h2><div class="shelf">${l.map(b=>`<button data-a="book" data-v="${esc(b.id)}">${cover(b)}<small>${b.rate?'★'.repeat(b.rate):b.status=='terminado'&&b.end?cap(fmt(b.end,{month:'short',year:'numeric'})):''}</small></button>`).join('')}</div>`:'').join('')}</div></div>`}
function streak(id){let c=0,b=0;for(let k=start();k<=T;k=add(k,1)){let ok,skip=false;if(id){const i=ev(k).it.find(i=>i.h.id==id);if(!i||(!i.d&&!i.r))skip=true;ok=i?.d}else ok=ev(k).ok;if(skip)continue;if(ok)c++;else if(k<T)c=0;b=Math.max(b,c)}return{cur:c,best:b}}
const hcol=h=>'c-'+(h?.id=='sue'?'noc':h?.when||'dia');
function drawPro(){const s=ui.seg;let ks=[],pk=[],title='',vis='',o=ui.off,H=habits(),sel=H.find(h=>h.id==ui.h),y=+T.slice(0,4),nxt=o<0;
 const val=k=>{const e=ev(k);if(!sel)return e.p;return frac(sel,k)};
 if(s=='semana'){const m=add(monday(T),o*7);ks=Array.from({length:7},(_,i)=>add(m,i));pk=ks.map(k=>add(k,-7));title=o==0?'Esta semana':fmt(m,{day:'numeric',month:'short'})+' – '+fmt(ks[6],{day:'numeric',month:'short'});
  vis=`<div class="mx"><span></span>${L7.map(l=>`<span class="hd">${l}</span>`).join('')}<span></span>${H.filter(h=>ks.some(k=>active(h,k))).map(h=>{const n=ks.filter(k=>done(h,k)).length;return`<span class="nm">${esc(h.name)}</span>${h.goal<7?wbar(h,ks):ks.map(k=>{const D=done(h,k),R=k<T&&inRange(k)&&need(h,k);return`<i class="${hcol(h)} ${D?'y':R?'n':'o'}" role="img" title="${fmt(k,{weekday:'long'})}: ${D?'hecho':R?'no hecho':'sin marcar'}" aria-label="${fmt(k,{weekday:'long'})}: ${D?'hecho':R?'no hecho':'sin marcar'}"></i>`}).join('')}<span class="q num">${n}/${h.goal}</span>`}).join('')}</div>`}
 if(s=='mes'){const f=P(T.slice(0,8)+'01');f.setMonth(f.getMonth()+o);const a=K(f),n=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),pf=new Date(f.getFullYear(),f.getMonth()-1,1,12),pn=new Date(f.getFullYear(),f.getMonth(),0).getDate();ks=Array.from({length:n},(_,i)=>add(a,i));pk=Array.from({length:pn},(_,i)=>add(K(pf),i));title=cap(fmt(a,{month:'long',year:'numeric'}));
  vis=`<div class="cal">${L7.map(l=>`<span>${l}</span>`).join('')}${'<b></b>'.repeat((f.getDay()+6)%7)}${ks.map(k=>{const v=inRange(k)?val(k):0;return`<button data-a="day" data-v="${k}" ${k>T?'disabled':''} class="${v>=1?'full':''}" style="--p:${v*100}" aria-label="${fmt(k,{day:'numeric',month:'long'})}: ${Math.round(v*100)} %"><i class="num">${P(k).getDate()}</i></button>`}).join('')}</div>`}
 if(s=='año'){const Y=Math.max(2027,y)+o;nxt=o<0;title=''+Y;const all=Y=>Array.from({length:diff(Y+'-01-01',Y+1+'-01-01')},(_,i)=>add(Y+'-01-01',i));ks=all(Y);pk=all(Y-1);
  vis=`<div class="yr ${hcol(sel)}" style="--c:var(--${sel?{man:'am',dia:'dia',noc:'noche'}[sel.id=='sue'?'noc':sel.when]:'ac'})">${Array.from({length:12},(_,m)=>{const a=`${Y}-${pad(m+1)}-01`,L=ks.filter(k=>k.startsWith(a.slice(0,7)));return`<button data-a="month" data-v="${a}" aria-label="${fmt(a,{month:'long'})}: ${pct(rate(L,ui.h))}"><span>${cap(fmt(a,{month:'short'})).slice(0,3)}</span>${L.map(k=>inRange(k)?`<i class="${k==T?'t':''}" style="--p:${val(k)*100}"></i>`:`<i class="f ${k==T?'t':''}"></i>`).join('')}</button>`}).join('')}</div>`}
 const id=s=='semana'?null:ui.h,r=rate(ks,id),pr=rate(pk,id),dl=r.p!=null&&pr.p!=null?Math.round((r.p-pr.p)*100):null,sk=streak(id),pf=ks.filter(k=>inRange(k)&&ev(k).ok).length;
 $('progreso').innerHTML=`<div class="sky mar"><div class="wrap"><div class="top"><h1>Progreso</h1></div><div class="seg" role="group" aria-label="Periodo">${['semana','mes','año'].map(x=>`<button data-a="seg" data-v="${x}" aria-pressed="${s==x}">${cap(x)}</button>`).join('')}</div>
 <div class="nav"><button class="ico" data-a="nav" data-v="-1" aria-label="Anterior"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><b>${title}</b><button class="ico" data-a="nav" data-v="1" aria-label="Siguiente" ${nxt?'':'disabled'}><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div>
 <div class="big"><b class="num">${pct(r)}</b><span class="sub">${id?esc(sel?.name):r.b?`${r.a} de ${r.b} cumplidos`:'Aún sin datos'}${dl!=null?`<br>${dl==0?'Igual que':dl>0?`${dl} puntos más que`:`${-dl} puntos menos que`} ${{semana:'la semana anterior',mes:'el mes anterior',año:'el año anterior'}[s]}`:''}</span></div></div></div><div class="lift"><div class="wrap page2" style="padding-top:10px">
 ${vis}<div class="stats"><div><b class="num">${pf}</b><span>días completos</span></div><div><b class="num">${sk.cur}</b><span>racha actual</span></div><div><b class="num">${sk.best}</b><span>mejor racha</span></div></div>
 ${s=='semana'?'':`<h2 class="hh">Por hábito</h2><p class="sub">Toca uno para verlo solo en el ${s=='mes'?'calendario':'año'}.</p><div class="bars">${H.filter(h=>ks.some(k=>active(h,k))).map(h=>{const q=rate(ks,h.id);return`<button class="${hcol(h)}" data-a="pick" data-v="${h.id}" aria-pressed="${ui.h==h.id}"><span>${esc(h.name)}</span><span class="num">${pct(q)}</span><span class="bar"><i style="width:${(q.p||0)*100}%"></i></span></button>`}).join('')}</div>`}</div></div>`}
const DRAW={hoy:drawHoy,sueno:drawSueno,lectura:drawLec,progreso:drawPro};let late=false;
function patch(){document.querySelectorAll('[data-t]').forEach(e=>e.textContent=plan(e.dataset.k)[e.dataset.t])}
function render(){const a=document.activeElement;if(a?.matches?.('main input[type=time]')){late=true;patch();return}late=false;
 const f=a?.dataset?.a&&a.closest('main')?`[data-a="${a.dataset.a}"][data-v="${CSS.escape(a.dataset.v??'')}"]`:'';
 for(const t in DRAW)$(t).hidden=t!=ui.tab;document.querySelectorAll('.tabs a').forEach(x=>x.hash=='#'+ui.tab?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
 DRAW[ui.tab]();if(lastTab!=ui.tab){lastTab=ui.tab;const x=$(ui.tab);x.classList.remove('tabin');void x.offsetWidth;x.classList.add('tabin')}
 $('sb').style.background={hoy:{am:'#0b3b2c',dia:'#7a2c0c',noche:'#07182b'}[$('sky').className.split(' ')[1]],sueno:'#07182b',lectura:'#5c1430',progreso:'#101216'}[ui.tab];if(f)document.querySelector('main '+f)?.focus({preventScroll:true})}
/* hojas */
const seg=(a,o,v)=>`<div class="seg" role="group">${o.map(([x,t])=>`<button data-a="${a}" data-v="${x}" aria-pressed="${x==v}">${t}</button>`).join('')}</div>`,chips=(a,o,v)=>`<div class="chips">${o.map(x=>`<button data-a="${a}" data-v="${esc(x[0])}" aria-pressed="${x[0]==v}">${esc(x[1])}</button>`).join('')}</div>`;
const stp=(k,t,v)=>`<div class="wk"><span>${t}</span><span class="step"><button data-a="cfg" data-v="${k}:-1" aria-label="Menos">−</button><b class="num">${v}</b><button data-a="cfg" data-v="${k}:1" aria-label="Más">+</button></span></div>`;
const rng=(c,v)=>`<p class="mm num"><span id="rv">${v}</span> <small>min</small></p><input type="range" id="rg" min="0" max="120" step="5" value="${v}" data-c="${c}" aria-label="Minutos">`;
const SHEET={
 sleep(k){const s=day(k).sleep||{},b=s.bed||bed(add(k,-1)),u=s.up||wake(k);return['La noche al '+fmt(k,{weekday:'long',day:'numeric'}),`<div class="wk"><label for="sB" style="margin:0">Me acosté</label><input type="time" id="sB" value="${b}" data-c="dur"></div><div class="wk"><label for="sU" style="margin:0">Me levanté</label><input type="time" id="sU" value="${u}" data-c="dur"></div><p class="mm num" id="sD">${dur(slept({bed:b,up:u}))}</p><button class="btn" data-a="sleepsave">Guardar</button>${s.up?'<button class="btn soft" style="margin-top:8px" data-a="sleepdel">Borrar</button>':''}`]},
 aer:k=>['Aeróbico',`<p class="sub" style="margin-bottom:10px">¿Qué has hecho?</p>`+chips('aerW',['Andar','Correr','Bici','Nadar','Deporte','Otro'].map(x=>[x,x]),day(k).aer&&day(k).aerWhat)],
 fza:k=>['Fuerza',`<p class="sub" style="margin-bottom:10px">¿Qué has hecho?</p>`+chips('fzaW',['Gimnasio','En casa','En el hotel','Similar'].map(x=>[x,x]),day(k).fza&&day(k).fzaWhat)],
 est(k){const d=day(k);return['Estudio o inglés',seg('estW',[['Estudio','Estudio'],['Inglés','Inglés']],d.estWhat||'Estudio')+rng('est',d.est||0)+`<p class="sub">Cuenta a partir de ${cfg().estMin} min.</p>`]},
 lec(k){const d=day(k),R=books().filter(b=>b.status=='leyendo'||b.id==d.lecB),b=d.lecB&&get('books/'+d.lecB)||(R.length==1?R[0]:null),id=d.lecB||(R.length==1?R[0].id:'');return['Lectura',rng('lec',d.lec||0)+(R.length?`<label>Libro</label>${chips('lecW',R.map(b=>[b.id,b.title]),id)}`:`<button class="lnk" data-a="book" data-v="">Añadir el libro que lees</button>`)+(b?`<label for="pg">Página por la que vas</label><input type="number" inputmode="numeric" min="0" id="pg" value="${+b.page||''}" data-c="page" data-k="${esc(id)}">`:'')]},
 book(id){const b=id?get('books/'+id)||{}:{status:books().some(b=>b.status=='leyendo')?'pendiente':'leyendo'};sheet.st??=b.status;sheet.rate??=b.rate||0;return[id?'Editar libro':'Nuevo libro',`<label for="bT">Título</label><input type="text" id="bT" maxlength="160" value="${esc(b.title)}"><label for="bA">Autor</label><input type="text" id="bA" maxlength="120" value="${esc(b.author)}"><div class="two"><div><label for="bP">Páginas</label><input type="number" inputmode="numeric" min="0" id="bP" value="${+b.pages||''}"></div><div><label for="bG">Voy por la</label><input type="number" inputmode="numeric" min="0" id="bG" value="${+b.page||''}"></div></div><label>Estado</label><div id="bS">${seg('bst',[['pendiente','Quiero leer'],['leyendo','Leyendo'],['terminado','Terminado']],sheet.st)}</div><label>Valoración</label><div class="stars" id="bR">${stars()}</div><label for="bN">Qué me llevo de él</label><textarea id="bN" maxlength="4000">${esc(b.note)}</textarea>${id?`<p class="sub" style="margin:10px 0">${bmin(id)} min de lectura apuntados</p>`:''}<button class="btn" style="margin-top:14px" data-a="booksave">Guardar</button>${id?`<button class="btn soft" style="margin-top:8px;color:var(--bad)" data-a="bookdel">Eliminar libro</button>`:''}`]},
 settings(){const c=cfg();return['Ajustes',`<h3>Sueño</h3>${stp('sleep','Dormir',dur(c.sleep))}<div class="wk"><label for="cW" style="margin:0">Despertar habitual</label><input type="time" id="cW" value="${c.wake}" data-c="cfgt" data-k="wake"></div><div class="wk"><label for="cE" style="margin:0">Madrugón, antes de las</label><input type="time" id="cE" value="${c.early}" data-c="cfgt" data-k="early"></div><p class="sub">Los días de madrugón la rutina corta se elige sola.</p><h3>Metas</h3>${stp('fza','Fuerza por semana',c.fza+' días')}${stp('est','Estudio por semana',c.est+' días')}${stp('estMin','Estudio al día',c.estMin+' min')}${stp('lecMin','Lectura al día',c.lecMin+' min')}<h3>Tus hábitos</h3>${habits().map(h=>`<label class="sw"><span>${esc(h.name)}</span><input type="checkbox" id="on-${h.id}" data-c="toggle" data-k="${h.id}" ${c.off[h.id]?'':'checked'}></label>`).join('')}<button class="lnk" data-a="open" data-v="habit">Añadir un hábito</button>${APP?ghView():''}${APP?`<h3>Copia de seguridad</h3><p class="sub">Tus datos completos solo están en este iPhone. Guarda una copia de vez en cuando.</p><div class="two" style="margin-top:10px"><button class="btn soft" data-a="backup">Guardar copia</button><button class="btn soft" data-a="restore">Recuperar</button></div><input type="file" id="bk" accept=".json,application/json" data-c="bk" hidden><p class="sub" style="margin-top:18px">Versión 1.3.0</p>`:''}`]},
 habit(){sheet.when??='dia';sheet.goal??=7;return['Nuevo hábito',`<label for="hNm">Nombre</label><input type="text" id="hNm" maxlength="60"><label>Momento</label><div id="hW">${seg('hw',[['man','Mañana'],['dia','Día'],['noc','Noche']],sheet.when)}</div><div class="wk"><span>Días por semana</span><span class="step"><button data-a="hg" data-v="-1" aria-label="Menos">−</button><b class="num" id="hG">${sheet.goal}</b><button data-a="hg" data-v="1" aria-label="Más">+</button></span></div><button class="btn" data-a="habitsave">Añadir</button>`]}};
const ghView=()=>`<h3>Widget</h3>`+(gh?`<p class="sub" id="ghS" role="status">${ghSay()}</p><button class="btn soft" style="margin-top:10px" data-a="ghcopy">Copiar código del widget</button><button class="lnk" data-a="ghoff">Desconectar</button>`:`<p class="sub">Guarda en un enlace oculto de tu GitHub qué días cumples, sin nombres de hábitos ni horas.</p><a class="lnk" style="display:inline-flex;align-items:center" target="_blank" rel="noopener" href="https://github.com/settings/tokens/new?scopes=gist&description=Habitos">1. Crear el permiso en GitHub</a><label for="gT">2. Pegar aquí el permiso</label><input type="password" id="gT" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_…"><button class="btn soft" style="margin-top:10px" data-a="ghon">Conectar</button>`);
const stars=()=>[1,2,3,4,5].map(n=>`<button data-a="rate" data-v="${n}" aria-pressed="${n<=sheet.rate}" aria-label="${n} de 5">★</button>`).join('');
function openS(kind,arg,vals){sheet={...(vals?.s||{}),kind,arg};drawS();if(vals)for(const i in vals.v)if($(i))$(i).value=vals.v[i];if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0}
function drawS(){if(!sheet)return;const[t,h]=SHEET[sheet.kind](sheet.arg),y=$('dlg').scrollTop;$('sh').className='sh '+(sheet.kind=='sleep'?'c-noc':'');$('sh').innerHTML=`<header><h2 id="dT">${esc(t)}</h2><button class="lnk" data-a="close">${['book','sleep','habit'].includes(sheet.kind)?'Cancelar':'Listo'}</button></header>${h}`;$('dlg').scrollTop=y}
$('dlg').addEventListener('close',()=>{sheet=null;render()});$('dlg').addEventListener('click',e=>{if(e.target==$('dlg'))$('dlg').close()});
let tt=0,undo=null;function toast(m,u){($('dlg').open?$('dlg'):document.body).append($('toast'));$('toast').innerHTML=`<span>${esc(m)}</span>${u?'<button data-a="undo">Deshacer</button>':''}`;$('toast').style.paddingRight=u?'':'20px';undo=u;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,5e3)}
const sd=(k,p)=>save('days/'+k,p);
const oneBook=()=>{const r=books().filter(b=>b.status=='leyendo');return r.length==1?r[0].id:null};
const setLec=(k,on)=>sd(k,{lec:on?Math.max(cfg().lecMin,day(k).lec||0):0,...(on&&!day(k).lecB?{lecB:oneBook()}:{})});
const A={
 mom(v){ui.open=(ui.open??(isNow()?phase():'dia'))==v?'':v;render()},
 day(v){ui={...ui,tab:'hoy',k:v&&v!=T?v:null,open:null};if(location.hash!='#hoy')location.hash='hoy';render();scrollTo(0,0)},
 m(v){const k=cur(),m=day(k).m||{};pop='m'+v;sd(k,{m:v=='mov'?(o=>({mov1:o,mov2:o}))(!(m.mov1&&m.mov2)):{[v]:!m[v]}})},
 n(v){const k=cur();pop='n'+v;v=='lec'?setLec(k,!lecOk(day(k))):sd(k,{n:{[v]:!day(k).n?.[v]}})},
 mode(v){sd(cur(),{mode:v})},
 all(v){const k=cur(),d=day(k),was=v=='m'?{m:Object.fromEntries([...MD,'sol'].map(x=>[x,!!d.m?.[x]]))}:{n:Object.fromEntries(ND.map(x=>[x,!!d.n?.[x]])),lec:d.lec||0,lecB:d.lecB||null};
  if(v=='m')sd(k,{m:Object.fromEntries((short(k)?['resp','mov1','skin']:MD).map(x=>[x,true]))});else{sd(k,{n:Object.fromEntries(ND.map(x=>[x,true]))});if(!lecOk(d))setLec(k,true)}toast(v=='m'&&short(k)?'Rutina corta hecha':'Rutina hecha',()=>sd(k,was))},
 hab(v){const k=cur(),d=day(k),h=habits().find(h=>h.id==v);pop='hab'+v;if(v=='lec')setLec(k,!done(h,k));else if(v=='est')sd(k,{est:done(h,k)?0:Math.max(cfg().estMin,d.est||0)});else if(h.own)sd(k,{c:{[v]:!d.c?.[v]}});else sd(k,{[v]:!d[v]})},
 open(v){openS(v,ui.tab=='hoy'?cur():T)},settings(){openS('settings')},close(){$('dlg').close()},book(v){openS('book',v)},sleepday(v){openS('sleep',v)},
 gobed(v){const n=new Date(),t=add(T,1);sd(t,{sleep:{bed:v?null:pad(n.getHours())+':'+pad(n.getMinutes())}});if(!v)toast('Buenas noches')},
 sleepsave(){if(!$('sB').value||!$('sU').value)return toast('Faltan las horas');sd(sheet.arg,{sleep:{bed:$('sB').value,up:$('sU').value}});$('dlg').close()},sleepdel(){sd(sheet.arg,{sleep:{bed:null,up:null}});$('dlg').close()},
 aerW(v){sd(sheet.arg,{aer:true,aerWhat:v});$('dlg').close()},fzaW(v){sd(sheet.arg,{fza:true,fzaWhat:v});$('dlg').close()},
 estW(v){sd(sheet.arg,{estWhat:v});drawS()},lecW(v){sd(sheet.arg,{lecB:v});drawS()},
 bst(v){sheet.st=v;$('bS').innerHTML=seg('bst',[['pendiente','Quiero leer'],['leyendo','Leyendo'],['terminado','Terminado']],v)},rate(v){sheet.rate=sheet.rate==v?0:+v;$('bR').innerHTML=stars()},
 booksave(){const t=$('bT').value.trim();if(!t){$('bT').focus();return toast('Falta el título')}const id=sheet.arg||'b'+Date.now().toString(36),old=get('books/'+id)||{},pages=+$('bP').value||0;save('books/'+id,{title:t,author:$('bA').value.trim(),pages,page:sheet.st=='terminado'&&pages?pages:+$('bG').value||0,status:sheet.st,rate:sheet.rate,note:$('bN').value.trim(),end:sheet.st=='terminado'?old.end||T:null});$('dlg').close()},
 bookdel(){const id=sheet.arg,b=get('books/'+id);save('books/'+id,{__del:true});$('dlg').close();toast('Libro eliminado',()=>{delete st.pend['books/'+id];save('books/'+id,b)})},
 cfg(v){const[k,s]=v.split(':'),c=cfg(),L={sleep:[15,360,600],fza:[1,1,7],est:[1,1,7],estMin:[5,5,120],lecMin:[5,5,120]}[k];save('config/main',{[k]:Math.min(L[2],Math.max(L[1],c[k]+s*L[0]))});drawS()},
 hw(v){sheet.when=v;$('hW').innerHTML=seg('hw',[['man','Mañana'],['dia','Día'],['noc','Noche']],v)},hg(v){sheet.goal=Math.min(7,Math.max(1,sheet.goal+ +v));$('hG').textContent=sheet.goal},
 habitsave(){const n=$('hNm').value.trim();if(!n)return $('hNm').focus();save('config/main',{custom:{['x'+Date.now().toString(36)]:{name:n,when:sheet.when,goal:sheet.goal,since:T}}});$('dlg').close();toast('Hábito añadido')},
 seg(v){ui.seg=v;ui.off=0;render()},nav(v){ui.off+=+v;render()},pick(v){ui.h=ui.h==v?null:v;render()},
 month(v){const a=P(v),b=P(T);ui.seg='mes';ui.off=Math.min(0,(a.getFullYear()-b.getFullYear())*12+a.getMonth()-b.getMonth());render();scrollTo(0,0)},
 skip(){ui.skip=true;render()},
 async backup(){flush();const n='habitos-'+T+'.json',f=new File([JSON.stringify({app:'habitos',v:1,data:st.server})],n,{type:'application/json'});try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=n;a.click()}}catch(e){if(e.name!='AbortError')toast('No se ha podido guardar la copia')}},
 restore(){$('bk').click()},
 async ghon(){const t=$('gT').value.trim();if(!t){$('gT').focus();return toast('Falta el permiso')}if(gb)return;gb=true;toast('Conectando…');
  try{flush();const b=brief(),old=(await api('gists?per_page=100','GET',null,t)).find(g=>!g.public&&g.files?.[GF]),g=old?await api('gists/'+old.id,'PATCH',pack(b),t):await api('gists','POST',{...pack(b),public:false},t);
   gh={t,id:g.id,last:b,at:Date.now(),err:0};ghKeep();if(sheet?.kind=='settings')drawS();toast('Widget conectado')}
  catch(e){toast(e.s==401?'GitHub no reconoce ese permiso':e.s?'Al permiso le falta la opción gist':'Sin conexión con GitHub')}gb=false},
 async ghcopy(){try{await navigator.clipboard.writeText(gh.id);toast('Código copiado')}catch{toast('Código: '+gh.id)}},
 ghoff(){gh=null;clearTimeout(gt);ghKeep();drawS();toast('Widget desconectado')},
 undo(){undo?.();$('toast').hidden=true}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.v??'')});
document.addEventListener('input',e=>{const t=e.target,c=t.dataset.c;if(c=='est'||c=='lec')$('rv').textContent=t.value;if(c=='dur'&&$('sB').value&&$('sU').value)$('sD').textContent=dur(slept({bed:$('sB').value,up:$('sU').value}))});
document.addEventListener('change',e=>{const t=e.target,c=t.dataset.c,k=t.dataset.k;
 if(c=='wake')sd(k,{wake:t.value||null});if(c=='est')sd(sheet.arg,{est:+t.value,estWhat:day(sheet.arg).estWhat||'Estudio'});if(c=='lec')sd(sheet.arg,{lec:+t.value,...(!day(sheet.arg).lecB?{lecB:oneBook()}:{})});
 if(c=='bk'&&t.files[0])t.files[0].text().then(x=>{const o=JSON.parse(x);if(o.app!='habitos'||!obj(o.data)||!Object.entries(o.data).every(([p,v])=>/^(days|books|config)\/[\w-]+$/.test(p)&&obj(v)))throw 0;const old=st.server;st.server=o.data;st.pend={};memo={};keep();$('dlg').close();toast('Copia recuperada',()=>{st.server=old;memo={};keep();render()})}).catch(()=>toast('Ese archivo no es una copia de Hábitos'));
 if(c=='page')save('books/'+k,{page:+t.value||0});if(c=='cfgt'&&t.value)save('config/main',{[k]:t.value});if(c=='toggle')save('config/main',{off:{[k]:t.checked?null:T}})});
document.addEventListener('focusout',()=>setTimeout(()=>late&&render()));
function route(){const h=location.hash.slice(1);if(DRAW[h]&&h!=ui.tab){ui.tab=h;render();scrollTo(0,0)}}addEventListener('hashchange',route);
const tick=()=>{const t=today();if(t!=T){T=t;ui.k=null;ui.open=null;memo={}}render()};setInterval(tick,6e4);document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();flush();return}if(Object.keys(st.pend).length)flush();ghPush()});addEventListener('online',flush);
/* gestos: deslizar para cambiar de día y para cerrar la hoja */
let g=null;$('hoy').addEventListener('touchstart',e=>{g=e.touches.length==1&&!e.target.closest('input')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$('hoy').addEventListener('touchend',e=>{if(!g)return;const x=e.changedTouches[0].clientX-g[0],y=e.changedTouches[0].clientY-g[1];g=null;if(Math.abs(x)<70||Math.abs(x)<2*Math.abs(y))return;const k=add(cur(),x<0?1:-1);if(k>T)return;ui.k=k==T?null:k;ui.open=null;render();const m=$('moms');m.style.setProperty('--d',x<0?1:-1);m.classList.remove('sl');void m.offsetWidth;m.classList.add('sl')},{passive:true});
let dy=null;const D=$('dlg');D.addEventListener('touchstart',e=>{dy=e.target.closest('header')?e.touches[0].clientY:null},{passive:true});D.addEventListener('touchmove',e=>{if(dy!=null)D.style.transform=`translateY(${Math.max(0,e.touches[0].clientY-dy)}px)`},{passive:true});
D.addEventListener('touchend',e=>{if(dy==null)return;const y=e.changedTouches[0].clientY-dy;dy=null;D.style.transform='';if(y>90)D.close()});
/* arranque */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({ui,s:sheet&&{...sheet},v:sheet?Object.fromEntries([...$('sh').querySelectorAll('input[id],textarea[id]')].filter(e=>e.type!='checkbox').map(e=>[e.id,e.value])):null}));
const boot=d=>{if(d?.ui){ui={...ui,...d.ui};render();if(d.s)openS(d.s.kind,d.s.arg,d)}};
render();route();if(hot?.ready)hot.ready(boot);else boot(hot?.data);
(async()=>{db=await(window.claude?.use?.('db')??null);if(!db){if(APP){navigator.storage?.persist?.();flush()}else offline=true;render();return}
 const wait=setTimeout(()=>{offline=true;render()},1e4);
 const err=()=>{clearTimeout(wait);offline=true;render()};
 for(const c of['days','books','config'])db.collection(c).onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(wait);offline=false;for(const p in st.server)if(p.startsWith(c+'/'))delete st.server[p]}
  for(const d of s.docs)st.server[c+'/'+d.id]=d.data();memo={};keep();render()},err);
 flush()})();
if('serviceWorker'in navigator){const sw=navigator.serviceWorker;let had=!!sw.controller,fresh=false;
 const swap=()=>{if(fresh&&!$('dlg').open){fresh=false;if(Object.keys(st.pend).length)flush();location.reload()}};
 sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}had=true});$('dlg').addEventListener('close',swap);
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{})}
}

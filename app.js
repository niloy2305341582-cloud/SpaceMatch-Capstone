/* =========================================================
   SpaceMatch · app.js
   1. Data & helpers   2. Marketplace (search, match, booking, owner)
   3. Theme            4. Accounts (demo, browser-only)
   5. Screens & routing (landing / auth / app)   6. 3D city
   ========================================================= */

/* ---------- 1. Data & helpers ---------- */
const seed=[
{id:1,name:'Uttara Corner Food Stall',location:'Uttara',rent:12000,size:120,business:'Food Stall',facilities:['Electricity','Water','Washroom'],owner:'Demo Owner',desc:'A compact street-facing commercial unit with good pedestrian access. Suitable for a small food stall or takeaway counter.',v:'v1'},
{id:2,name:'Mirpur Market Retail Unit',location:'Mirpur',rent:10000,size:100,business:'Retail Shop',facilities:['Electricity','Water'],owner:'Demo Owner',desc:'A practical retail unit inside a busy local market. Suitable for small retail and daily-use products.',v:'v2'},
{id:3,name:'Dhanmondi Food Kiosk',location:'Dhanmondi',rent:18000,size:150,business:'Food Stall',facilities:['Water','Washroom','Parking'],owner:'Demo Owner',desc:'A larger kiosk-style space in a busy commercial area. Electricity is not included in this sample listing.',v:'v3'},
{id:4,name:'Uttara Mini Retail Space',location:'Uttara',rent:14000,size:140,business:'Retail Shop',facilities:['Electricity','Water','Parking'],owner:'Demo Owner',desc:'A bright, flexible retail space with parking access and basic facilities.',v:'v4'},
{id:5,name:'Banani Compact Business Kiosk',location:'Banani',rent:15000,size:110,business:'Kiosk',facilities:['Electricity','Washroom'],owner:'Demo Owner',desc:'A small kiosk for a service counter, accessories, or compact business concept.',v:'v5'},
{id:6,name:'Mohammadpur Studio Shop',location:'Mohammadpur',rent:9000,size:90,business:'Salon',facilities:['Electricity','Water','Washroom'],owner:'Demo Owner',desc:'An affordable small unit for a compact salon or personal-care service.',v:'v6'}];
function load(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return Array.isArray(v)?v:fallback}catch(e){return fallback}}
let spaces=seed.concat(load('sm_spaces',[]).filter(s=>s&&s.owner==='You'));
let bookings=load('sm_bookings',[]),activeId=null,req={};
const users=load('sm_users',[]);
let current=null;
const root=document.documentElement;
const $=id=>document.getElementById(id),money=n=>'৳'+Number(n).toLocaleString('en-BD');
function save(){try{localStorage.setItem('sm_spaces',JSON.stringify(spaces.filter(s=>s.owner==='You')));localStorage.setItem('sm_bookings',JSON.stringify(bookings))}catch(e){}}
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.remove('show'),2600)}

/* ---------- 2. Marketplace ---------- */
function hasReq(r){return !!(r.location||r.business||r.budget||r.size||r.fac.length)}
function issues(s,r){const o=[];if(r.budget&&s.rent>r.budget)o.push('Over budget by '+money(s.rent-r.budget));const m=r.fac.filter(x=>!s.facilities.includes(x));if(m.length)o.push('Missing '+m.join(', '));return o}
function flagsHtml(a){return a.length?`<div class="flags">${a.map(x=>`<span class="flag">${safe(x)}</span>`).join('')}</div>`:''}
function requirements(){return {location:$('location').value,business:$('business').value,budget:+$('budget').value||0,size:+$('size').value||0,fac:[...document.querySelectorAll('.facilities input:checked')].map(x=>x.value)}}
function score(s,r){let l=r.location?(s.location===r.location?1:.25):1,b=r.budget?Math.max(0,Math.min(1,1-Math.max(0,s.rent-r.budget)/r.budget)):1,t=r.business?(s.business===r.business?1:.35):1,z=r.size?Math.max(0,1-Math.abs(s.size-r.size)/Math.max(s.size,r.size)):1,f=r.fac.length?r.fac.filter(x=>s.facilities.includes(x)).length/r.fac.length:1;return Math.round((l*.25+b*.25+t*.20+z*.15+f*.15)*100)}
// Bookings of the logged-in renter (older demo bookings without a user stay visible)
function myBookings(){return bookings.filter(b=>!b.userId||(current&&b.userId===current.id))}
// Listings of the logged-in owner
function myListings(){return spaces.filter(s=>s.owner==='You'&&(!s.ownerId||(current&&s.ownerId===current.id)))}
function render(){req=requirements();let active=hasReq(req),list=spaces.filter(s=>s.available!==false).map(s=>({...s,match:score(s,req),issues:issues(s,req)}));let sort=$('sort').value;if(sort==='rent')list.sort((a,b)=>a.rent-b.rent);else if(sort==='size')list.sort((a,b)=>a.size-b.size);else list.sort((a,b)=>((a.issues.length>0)-(b.issues.length>0))||b.match-a.match);
$('cards').innerHTML=list.map(s=>`<article class="card" data-id="${s.id}"><div class="visual ${s.v||'v6'}"><span>${safe(s.business)}</span>${active?`<b>${s.match}% match</b>`:''}</div><div class="card-body"><h3>${safe(s.name)}</h3><p class="loc">⌖ ${safe(s.location)} · Available now</p><div class="meta">▦ ${s.size} sq ft &nbsp; · &nbsp; ⚡ ${s.facilities.includes('Electricity')?'Electricity available':'Other facilities'}</div>${flagsHtml(s.issues)}<div class="price-row"><div class="price">${money(s.rent)} <small>/ month</small></div><span>View details →</span></div></div></article>`).join('');
const avail=spaces.filter(s=>s.available!==false).length;$('spaceCount').textContent=avail;let fit=list.filter(s=>!s.issues.length).length;$('resultSummary').textContent=!active?`${list.length} available spaces. Add your requirements above to see how well each one matches.`:fit===list.length?`${list.length} available spaces ranked by compatibility with your requirements.`:`${fit} of ${list.length} spaces fit your budget and must-have facilities. The others are marked below.`;renderOwner();renderBookings()}
function view(name){if(current&&((name==='owner'&&current.role!=='owner')||(name==='bookings'&&current.role==='owner')))name='explore';document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));$(name).classList.add('active');document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===name));$('crumb').textContent=name==='explore'?'Explore spaces':name==='bookings'?'My bookings':'Owner dashboard'}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>view(b.dataset.view));
$('jump').onclick=()=>$('search').scrollIntoView({behavior:'smooth'});$('recommend').onclick=()=>{render();toast(hasReq(req)?'Recommendations ranked using your selected preferences.':'Choose at least one requirement to see match scores.')};$('sort').onchange=render;
['location','business','budget','size'].forEach(id=>$(id).onchange=render);document.querySelectorAll('.facilities input').forEach(x=>x.onchange=render);
$('cards').onclick=e=>{let c=e.target.closest('[data-id]');if(!c)return;let s=spaces.find(x=>x.id==c.dataset.id);activeId=s.id;let sc=score(s,req);$('detail').innerHTML=`<div class="visual ${s.v||'v6'}" style="height:155px;border-radius:9px"></div><small>SPACE DETAILS</small><h2>${safe(s.name)}</h2><p>⌖ ${safe(s.location)} · Listed by ${safe(s.ownerName||s.owner)}</p><div class="detail-stats"><div><small>Monthly rent</small><b>${money(s.rent)}</b></div><div><small>Space size</small><b>${s.size} sq ft</b></div><div><small>Compatibility</small><b>${hasReq(req)?sc+'%':'—'}</b></div></div><p>${safe(s.desc||'Commercial space available for rent.')}</p><div class="tags">${s.facilities.map(x=>`<span>✓ ${safe(x)}</span>`).join('')}</div>${flagsHtml(issues(s,req))}<button class="primary" id="bookNow">Request this space →</button>`;$('detailModal').classList.add('show')};
$('detail').onclick=e=>{if(e.target.id!=='bookNow')return;if(current&&current.role==='owner'){toast('Space owner accounts cannot send requests. Log in as a renter to try this.');return}let s=spaces.find(x=>x.id===activeId);if(myBookings().some(b=>b.spaceId===s.id&&b.status==='Pending')){toast('You already have a pending request.');return}bookings.push({id:Date.now(),spaceId:s.id,userId:current?current.id:null,name:s.name,location:s.location,rent:s.rent,status:'Pending',date:new Date().toLocaleDateString()});save();$('detailModal').classList.remove('show');toast('Booking request sent to the owner.');render()};
function renderBookings(){const mine=myBookings();$('bookingCount').textContent=mine.length;$('bookingList').innerHTML=mine.length?mine.slice().reverse().map(b=>`<div class="booking"><div><b>${safe(b.name)}</b><br><small>${safe(b.location)} · ${money(b.rent)}/month · Requested ${safe(b.date)}</small></div><span class="status">${safe(b.status)}</span></div>`).join(''):`<div class="empty"><h3>No booking requests yet</h3><p>Explore spaces and send a request to see it here.</p><button class="primary" data-go="explore">Explore spaces →</button></div>`}
function renderOwner(){let mine=myListings(),ids=mine.map(s=>s.id);$('mineCount').textContent=mine.length;$('requestCount').textContent=bookings.filter(b=>ids.includes(b.spaceId)).length;$('ownerList').innerHTML=`<table class="owner-table"><tr><th>SPACE</th><th>LOCATION</th><th>RENT / MONTH</th><th>SIZE</th><th>STATUS</th></tr>${mine.length?mine.map(s=>`<tr><td><b>${safe(s.name)}</b></td><td>${safe(s.location)}</td><td>${money(s.rent)}</td><td>${s.size} sq ft</td><td><span class="available">Available</span></td></tr>`).join(''):'<tr><td colspan="5">No personal listings yet. Add your first space.</td></tr>'}</table>`}
$('addOpen').onclick=()=>$('addModal').classList.add('show');$('addForm').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),fac=String(f.get('facilities')||'').split(',').map(x=>x.trim()).filter(Boolean);spaces.push({id:Date.now(),name:f.get('name'),location:f.get('location'),business:f.get('business'),rent:+f.get('rent'),size:+f.get('size'),facilities:fac,owner:'You',ownerId:current?current.id:null,ownerName:current?current.name:'You',desc:f.get('description')||'Newly added commercial space.',v:'v6'});save();e.target.reset();$('addModal').classList.remove('show');render();toast('Your demo listing has been added.')};
document.querySelectorAll('.backdrop').forEach(x=>x.onclick=e=>{if(e.target===x)x.classList.remove('show')});

/* ---------- 3. Light / Dark theme ---------- */
function applyTheme(t,persist){root.setAttribute('data-theme',t);const dark=t==='dark',label=dark?'Switch to light mode':'Switch to dark mode';document.querySelectorAll('.theme-toggle').forEach(b=>{b.setAttribute('aria-checked',String(dark));b.setAttribute('aria-label',label);b.title=label});const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=dark?'#0a0f1e':'#f5f6f8';if(persist){try{localStorage.setItem('sm_theme',t)}catch(e){}}}
function toggleTheme(){root.classList.add('theme-anim');applyTheme(root.getAttribute('data-theme')==='dark'?'light':'dark',true);setTimeout(()=>root.classList.remove('theme-anim'),350)}
document.querySelectorAll('.theme-toggle').forEach(b=>b.onclick=toggleTheme);
applyTheme(root.getAttribute('data-theme')==='dark'?'dark':'light',false);
try{const mq=matchMedia('(prefers-color-scheme: dark)'),follow=e=>{let saved=null;try{saved=localStorage.getItem('sm_theme')}catch(_){}if(!saved)applyTheme(e.matches?'dark':'light',false)};mq.addEventListener?mq.addEventListener('change',follow):mq.addListener(follow)}catch(e){}

/* ---------- 4. Accounts (DEMO: stored in this browser only, not secure) ---------- */
function hashPw(p){let h=5381;for(const c of p)h=((h<<5)+h+c.charCodeAt(0))|0;return 'h'+(h>>>0).toString(36)}
function saveUsers(){try{localStorage.setItem('sm_users',JSON.stringify(users))}catch(e){}}
function initials(n){return String(n).trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'U'}
function firstName(){return current?current.name.split(' ')[0]:''}
try{const sid=localStorage.getItem('sm_session');current=users.find(u=>u.id===sid)||null}catch(e){}
function setSession(u){current=u;try{u?localStorage.setItem('sm_session',u.id):localStorage.removeItem('sm_session')}catch(e){}applyUser()}
function applyUser(){root.setAttribute('data-auth',current?'in':'out');if(current)root.setAttribute('data-role',current.role);else root.removeAttribute('data-role');if(!current)return;const ini=initials(current.name),owner=current.role==='owner',roleTxt=owner?'Space owner account':'Renter account';$('sideAvatar').textContent=ini;$('hdrAvatar').textContent=ini;$('lpAvatar').textContent=ini;$('lpAvatar').title='Signed in as '+current.name;$('sideName').textContent=current.name;$('sideRole').textContent=owner?'Space owner':'Renter account';$('menuName').textContent=current.name;$('menuEmail').textContent=current.email;$('menuRole').textContent=roleTxt}
const emailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
function authError(msg,field){const el=$('authError');document.querySelectorAll('.auth-form [aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));if(!msg){el.hidden=true;return}el.textContent=msg;el.hidden=false;if(field){field.setAttribute('aria-invalid','true');field.focus()}}
function afterLogin(isNew){$('loginForm').reset();$('signupForm').reset();authError('');go('#/app');view(current.role==='owner'?'owner':'explore');render();toast(isNew?`Welcome to SpaceMatch, ${firstName()}!`:`Welcome back, ${firstName()}!`)}
$('loginForm').onsubmit=e=>{e.preventDefault();const f=e.target,email=f.email.value.trim().toLowerCase(),pw=f.password.value;if(!emailOk(email))return authError('Enter a valid email address.',f.email);if(!pw)return authError('Enter your password.',f.password);const u=users.find(x=>x.email===email);if(!u||u.pw!==hashPw(pw))return authError('Email or password is incorrect.',f.password);setSession(u);afterLogin(false)};
$('signupForm').onsubmit=e=>{e.preventDefault();const f=e.target,name=f.name.value.trim(),email=f.email.value.trim().toLowerCase(),pw=f.password.value,role=f.role.value;if(name.length<2)return authError('Enter your full name.',f.name);if(!emailOk(email))return authError('Enter a valid email address.',f.email);if(pw.length<6)return authError('Password must be at least 6 characters.',f.password);if(users.some(x=>x.email===email))return authError('An account with this email already exists. Log in instead.',f.email);const u={id:'u'+Date.now(),name,email,pw:hashPw(pw),role,created:new Date().toISOString()};users.push(u);saveUsers();setSession(u);afterLogin(true)};
document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{const role=b.dataset.demo,email=`demo.${role}@spacematch.app`;let u=users.find(x=>x.email===email);if(!u){u={id:'demo-'+role,name:role==='owner'?'Demo Owner':'Demo Renter',email,pw:hashPw('demo123'),role,created:new Date().toISOString()};users.push(u);saveUsers()}setSession(u);afterLogin(false)});
document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,show=i.type==='password';i.type=show?'text':'password';b.setAttribute('aria-label',show?'Hide password':'Show password');b.classList.toggle('on',show)});
function logout(){closeMenu();setSession(null);go('#/');toast('You have been logged out.')}
$('logoutBtn').onclick=logout;$('sideLogout').onclick=logout;$('lpLogout').onclick=logout;
// Account menu in the header
function closeMenu(){$('acctMenu').hidden=true;$('acctBtn').setAttribute('aria-expanded','false')}
$('acctBtn').onclick=e=>{e.stopPropagation();const open=$('acctMenu').hidden;$('acctMenu').hidden=!open;$('acctBtn').setAttribute('aria-expanded',String(open))};
document.addEventListener('click',e=>{if(!e.target.closest('.acct'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();document.querySelectorAll('.backdrop.show').forEach(x=>x.classList.remove('show'))}});

/* ---------- 5. Screens & routing ----------
   #/        landing (first look)
   #/login   log in      #/signup  sign up
   #/app     the marketplace (needs an account)
   Browser back/forward works between them. */
function setAuthMode(mode){const card=$('authCard'),signup=mode==='signup';card.dataset.mode=mode;$('loginForm').hidden=signup;$('signupForm').hidden=!signup;$('tabLogin').setAttribute('aria-selected',String(!signup));$('tabSignup').setAttribute('aria-selected',String(signup));$('authTitle').textContent=signup?'Create your account':'Welcome back';$('authSub').textContent=signup?'Start finding, or listing, the right space in seconds.':'Log in to continue to SpaceMatch.';$('authSwitch').innerHTML=signup?'Already have an account? <button class="link" type="button" data-route="#/login">Log in</button>':'New to SpaceMatch? <button class="link" type="button" data-route="#/signup">Create an account</button>';authError('');document.title=(signup?'Sign up':'Log in')+' | SpaceMatch'}
function showScreen(name){const prev=root.getAttribute('data-screen');root.setAttribute('data-screen',name);if(prev!==name)window.scrollTo(0,0);if(name==='landing'){document.title='SpaceMatch | The right space, the right match';const l=$('landing');if(prev!==name||!l.classList.contains('play')){l.classList.remove('play');void l.offsetWidth;l.classList.add('play')}}if(name==='app')document.title='SpaceMatch | Marketplace';if(name==='auth')setTimeout(()=>{const f=$(($('authCard').dataset.mode==='signup')?'signupForm':'loginForm');if(f&&!('ontouchstart' in window))f.querySelector('input').focus({preventScroll:true})},50)}
function route(){let h=location.hash||'';if(h.indexOf('#/')!==0)h=current?'#/app':'#/';if(h==='#/login'||h==='#/signup'){if(current)return go('#/app',true);setAuthMode(h==='#/signup'?'signup':'login');return showScreen('auth')}if(h==='#/app'){if(!current)return go('#/login',true);return showScreen('app')}showScreen('landing')}
function go(h,replace){if(replace){history.replaceState(null,'',h);route()}else if(location.hash===h)route();else location.hash=h}
window.addEventListener('hashchange',route);
// One click handler for every link-like button
document.body.addEventListener('click',e=>{
  const x=e.target.closest('[data-close]');if(x)$(x.dataset.close).classList.remove('show');
  const g=e.target.closest('[data-go]');if(g)view(g.dataset.go);
  const r=e.target.closest('[data-route]');if(r){if(r.dataset.pick){const radio=document.querySelector(`#signupForm input[value="${r.dataset.pick}"]`);if(radio)radio.checked=true}closeMenu();go(r.dataset.route)}
  const s=e.target.closest('[data-scroll]');if(s){const id=s.dataset.scroll;id==='top'?window.scrollTo({top:0,behavior:'smooth'}):$(id).scrollIntoView({behavior:'smooth'})}
  const f=e.target.closest('[data-feature]');if(f)openFeature(f.dataset.feature);
});
// Feature cards on the landing page
function openFeature(k){if(k==='theme')return toggleTheme();if(!current){toast('Create a free account, or try the demo, to use this feature.');return go('#/signup')}go('#/app');if((k==='owner'&&current.role!=='owner')||(k==='bookings'&&current.role==='owner')){view('explore');return toast(k==='owner'?'Owner dashboard is for space owner accounts.':'Booking requests are for renter accounts.')}if(k==='bookings'||k==='owner')return view(k);view('explore');setTimeout(()=>{(k==='results'?document.querySelector('.results-head'):$('search')).scrollIntoView({behavior:'smooth'})},120)}
// Landing nav gets a border once you scroll
window.addEventListener('scroll',()=>$('lNav').classList.toggle('scrolled',window.scrollY>8),{passive:true});

/* ---------- 6. 3D city (pure CSS, built here) ---------- */
const CITY=[
{x:30,y:30,w:80,d:70,h:120,c:'blue',tag:'98% match',accent:true},
{x:140,y:30,w:60,d:55,h:70,c:'orange'},
{x:230,y:25,w:80,d:90,h:160,c:'purple',tag:'৳12,000 / month'},
{x:30,y:140,w:60,d:70,h:60,c:'green'},
{x:120,y:125,w:85,d:80,h:95,c:'pink'},
{x:235,y:150,w:75,d:60,h:50,c:'orange'},
{x:25,y:245,w:90,d:65,h:40,c:'purple'},
{x:140,y:235,w:60,d:75,h:135,c:'green',tag:'⚡ Electricity'},
{x:225,y:245,w:85,d:65,h:80,c:'blue'}];
document.querySelectorAll('.city').forEach(el=>{const tags=el.dataset.tags==='1';el.innerHTML=CITY.map((b,i)=>`<div class="box c-${b.c}" style="--x:${b.x}px;--y:${b.y}px;--w:${b.w}px;--d:${b.d}px;--h:${b.h}px;--i:${i}"><i class="f-top"></i><i class="f-front"></i><i class="f-back"></i><i class="f-left"></i><i class="f-right"></i>${tags&&b.tag?`<div class="tag3d${b.accent?' accent':''}"><span>${b.tag}</span></div>`:''}</div>`).join('')});
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero=$('landingHero');
// Hero title words animate in one after another
document.querySelectorAll('.lp-w').forEach((w,i)=>w.style.setProperty('--i',i));
if(!reduceMotion){
  // Soft spotlight follows the pointer in the hero
  hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--sx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');hero.style.setProperty('--sy',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')});
  // 3D city in the market section tilts toward the pointer
  const world=$('landingWorld'),mk=$('marketVis');mk.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=mk.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;world.style.setProperty('--rx',(58-y*12).toFixed(2)+'deg');world.style.setProperty('--rz',(-45+x*18).toFixed(2)+'deg')});mk.addEventListener('pointerleave',()=>{world.style.setProperty('--rx','58deg');world.style.setProperty('--rz','-45deg')});
  // Feature cards tilt and glow under the pointer
  document.querySelectorAll('.lp-bc').forEach(c=>{c.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--tx',((x-.5)*6).toFixed(2)+'deg');c.style.setProperty('--ty',((.5-y)*6).toFixed(2)+'deg');c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%')});c.addEventListener('pointerleave',()=>{c.style.setProperty('--tx','0deg');c.style.setProperty('--ty','0deg')})});
  // Product mockup: tilted at first, flattens as it scrolls into view
  const stage=$('lpStage');let ticking=false;const tilt=()=>{ticking=false;if(root.getAttribute('data-screen')!=='landing')return;const r=stage.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,(vh-r.top)/(vh*0.85)));stage.style.setProperty('--tilt',(18*(1-p)).toFixed(2)+'deg')};addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(tilt)}},{passive:true});tilt();
} else $('lpStage').style.setProperty('--tilt','0deg');

/* ---------- 7. Landing: AI search typing ---------- */
const QUERIES=[
{q:'A food stall in Uttara, around 140 sq ft, under ৳15,000 with electricity',chips:['📍 Uttara','🏪 Food Stall','▦ ~140 sq ft','৳ ≤ 15,000','⚡ Electricity']},
{q:'Retail shop in Mirpur under ৳12,000 with water',chips:['📍 Mirpur','🛍️ Retail Shop','৳ ≤ 12,000','◉ Water']},
{q:'Salon space in Mohammadpur with a washroom',chips:['📍 Mohammadpur','💇 Salon','♧ Washroom']}];
if(!reduceMotion){const typed=$('typed'),chips=$('typedChips');let qi=0;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async function loop(){while(true){const {q,chips:c}=QUERIES[qi];chips.innerHTML='';typed.textContent='';for(const ch of q){while(root.getAttribute('data-screen')!=='landing'||document.hidden)await sleep(500);typed.textContent+=ch;await sleep(34+Math.random()*36)}await sleep(300);for(const t of c){const s=document.createElement('span');s.textContent=t;chips.appendChild(s);await sleep(220)}await sleep(3400);qi=(qi+1)%QUERIES.length}})()}
else $('typedChips').innerHTML=QUERIES[0].chips.map(c=>`<span>${c}</span>`).join('');

/* ---------- Landing: "How it works" follows your scroll ---------- */
const steps=[...document.querySelectorAll('.lp-step')],panels=[...document.querySelectorAll('.lp-panel')];
// On small screens each step shows its own copy of the picture
steps.forEach((st,i)=>{const slot=st.querySelector('.lp-step-vis'),p=panels[i];if(slot&&p){const c=p.cloneNode(true);c.classList.add('is-active');slot.appendChild(c)}});
function setStep(i){steps.forEach((s,k)=>s.classList.toggle('is-active',k===i));panels.forEach((p,k)=>p.classList.toggle('is-active',k===i))}
if('IntersectionObserver' in window){const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)setStep(+e.target.dataset.step)}),{rootMargin:'-45% 0px -45% 0px'});steps.forEach(s=>so.observe(s))}

/* ---------- Landing: renter / owner tabs ---------- */
function setAud(k){const box=document.querySelector('.lp-aud');box.dataset.aud=k;box.querySelectorAll('[data-aud]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.aud===k)));box.querySelectorAll('.lp-aud-panel').forEach(p=>p.classList.toggle('is-active',p.dataset.audp===k))}
document.querySelectorAll('.lp-tabs [data-aud]').forEach(b=>b.onclick=()=>setAud(b.dataset.aud));
document.querySelectorAll('[data-aud-go]').forEach(b=>b.addEventListener('click',()=>setAud(b.dataset.audGo)));

/* ---------- 8. Landing: live demo matcher (same score() as the app) ---------- */
function runDemo(){const f=$('demoForm'),r={location:f.location.value,business:f.business.value,budget:+f.budget.value,size:+f.size.value,fac:[...f.querySelectorAll('input[name=fac]:checked')].map(x=>x.value)};$('demoBudgetOut').textContent=money(r.budget);$('demoSizeOut').textContent=r.size+' sq ft';const list=spaces.filter(s=>s.available!==false).map(s=>({...s,match:score(s,r),issues:issues(s,r)})).sort((a,b)=>((a.issues.length>0)-(b.issues.length>0))||b.match-a.match);const fit=list.filter(s=>!s.issues.length).length;$('demoSummary').textContent=`${fit} of ${list.length} spaces fit · ranked by compatibility`;$('demoList').innerHTML=list.slice(0,3).map((s,i)=>`<li class="lp-res${i===0&&!s.issues.length?' top':''}"><span class="lp-rank">${i+1}</span><span class="lp-ring" style="--p:${s.match}"><b>${s.match}%</b></span><div class="lp-res-name"><b>${safe(s.name)}</b><small>${safe(s.location)} · ${safe(s.business)} · ${s.size} sq ft</small>${flagsHtml(s.issues)}</div><strong>${money(s.rent)}</strong></li>`).join('')}
$('demoForm').addEventListener('input',runDemo);$('demoForm').addEventListener('change',runDemo);

/* ---------- 9. Landing: reveal sections on scroll ---------- */
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});document.querySelectorAll('.reveal').forEach(el=>io.observe(el))}else document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));

/* ---------- Start ---------- */
applyUser();
render();
runDemo();
if(current)view(current.role==='owner'?'owner':'explore');
route();
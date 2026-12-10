/* =========================================================
   SpaceMatch · app.js
   1. Data & helpers   2. Marketplace (search, match, booking, owner)
   3. Theme            4. Accounts (demo, browser-only)
   5. Screens & routing (landing / auth / app)   6. 3D city
   ========================================================= */

/* ---------- 1. Data & helpers ---------- */
const seed=[
{id:1,name:'Uttara Corner Food Stall',location:'Uttara',rent:12000,size:120,business:'Food Stall',facilities:['Electricity','Water','Washroom'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'A compact street-facing commercial unit with good pedestrian access. Suitable for a small food stall or takeaway counter.',v:'v1'},
{id:2,name:'Mirpur Market Retail Unit',location:'Mirpur',rent:10000,size:100,business:'Retail Shop',facilities:['Electricity','Water'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'A practical retail unit inside a busy local market. Suitable for small retail and daily-use products.',v:'v2'},
{id:3,name:'Dhanmondi Food Kiosk',location:'Dhanmondi',rent:18000,size:150,business:'Food Stall',facilities:['Water','Washroom','Parking'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'A larger kiosk-style space in a busy commercial area. Electricity is not included in this sample listing.',v:'v3'},
{id:4,name:'Uttara Mini Retail Space',location:'Uttara',rent:14000,size:140,business:'Retail Shop',facilities:['Electricity','Water','Parking'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'A bright, flexible retail space with parking access and basic facilities.',v:'v4'},
{id:5,name:'Banani Compact Business Kiosk',location:'Banani',rent:15000,size:110,business:'Kiosk',facilities:['Electricity','Washroom'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'A small kiosk for a service counter, accessories, or compact business concept.',v:'v5'},
{id:6,name:'Mohammadpur Studio Shop',location:'Mohammadpur',rent:9000,size:90,business:'Salon',facilities:['Electricity','Water','Washroom'],owner:'Demo Owner',ownerId:'demo-owner',ownerName:'Demo Owner',desc:'An affordable small unit for a compact salon or personal-care service.',v:'v6'}];
function loadObj(key){try{const v=JSON.parse(localStorage.getItem(key));return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch(e){return {}}}
function load(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return Array.isArray(v)?v:fallback}catch(e){return fallback}}
// All listings are saved together (seed + owner listings), so edits, photos and statuses survive a reload
let spaces=(()=>{try{const v=JSON.parse(localStorage.getItem('sm_spaces_v2'));if(Array.isArray(v))return v}catch(e){}const s=seed.map(x=>({...x})).concat(load('sm_spaces',[]).filter(x=>x&&x.owner==='You'));try{const av=JSON.parse(localStorage.getItem('sm_avail')||'{}');s.forEach(x=>{if(av[x.id]===false)x.available=false})}catch(e){}return s})();
let bookings=load('sm_bookings',[]),activeId=null,req={};
// Old listings typed facilities by hand ("electricity"); match them to the standard names so filters work
const FACS=['Electricity','Water','Parking','Washroom'];spaces.forEach(s=>{s.facilities=(s.facilities||[]).map(f=>FACS.find(x=>x.toLowerCase()===String(f).trim().toLowerCase())||String(f).trim())});

const users=load('sm_users',[]);
let current=null;
const root=document.documentElement;
const $=id=>document.getElementById(id),money=n=>'৳'+Number(n).toLocaleString('en-BD');
function save(){try{localStorage.setItem('sm_spaces_v2',JSON.stringify(spaces));localStorage.setItem('sm_bookings',JSON.stringify(bookings));return true}catch(e){return false}}
// Shown in search only when not booked and not paused by the owner
const isListed=s=>s.available!==false&&!s.paused&&!(s.ownerId&&users.some(u=>u.id===s.ownerId&&u.suspended));
const photoAttr=s=>s.photos&&s.photos.length?` style="background-image:url(${s.photos[0]})"`:'';
const photoCls=s=>s.photos&&s.photos.length?' has-photo':'';
function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.remove('show'),2600)}

/* ---------- 2. Marketplace ---------- */
function hasReq(r){return !!(r.location||r.business||r.budget||r.size||r.fac.length||r.daily)}
function issues(s,r){const o=[];if(r.budget&&s.rent>r.budget)o.push('Over budget by '+money(s.rent-r.budget));if(r.daily&&!s.daily)o.push('Monthly only');const m=r.fac.filter(x=>!s.facilities.includes(x));if(m.length)o.push('Missing '+m.join(', '));return o}
function flagsHtml(a){return a.length?`<div class="flags">${a.map(x=>`<span class="flag">${safe(x)}</span>`).join('')}</div>`:''}
function requirements(){return {location:$('location').value,business:$('business').value,budget:+$('budget').value||0,size:+$('size').value||0,fac:[...document.querySelectorAll('.facilities input:not(#dailyOnly):checked')].map(x=>x.value),daily:!!($('dailyOnly')&&$('dailyOnly').checked)}}
function score(s,r){let l=r.location?(s.location===r.location?1:.25):1,b=r.budget?Math.max(0,Math.min(1,1-Math.max(0,s.rent-r.budget)/r.budget)):1,t=r.business?(s.business===r.business?1:.35):1,z=r.size?Math.max(0,1-Math.abs(s.size-r.size)/Math.max(s.size,r.size)):1,f=r.fac.length?r.fac.filter(x=>s.facilities.includes(x)).length/r.fac.length:1;return Math.round((l*.25+b*.25+t*.20+z*.15+f*.15)*100)}
function render(){req=requirements();let active=hasReq(req),list=spaces.filter(isListed).map(s=>({...s,match:score(s,req),issues:issues(s,req)}));let sort=$('sort').value;if(sort==='rent')list.sort((a,b)=>a.rent-b.rent);else if(sort==='size')list.sort((a,b)=>b.size-a.size);else list.sort((a,b)=>((a.issues.length>0)-(b.issues.length>0))||b.match-a.match);
const total=list.length,strict=active&&strictOn;if(strict)list=list.filter(s=>!misses(s,req).length);const hidden=total-list.length;renderChips(req);
$('cards').innerHTML=list.map((s,i)=>cardHtml(s,active,i)).join('');lastList=list;renderRecent();renderSaved();renderMap();$('locCount').textContent=new Set(spaces.filter(isListed).map(s=>s.location)).size;
const avail=spaces.filter(isListed).length;$('spaceCount').textContent=avail;let fit=list.filter(s=>!s.issues.length).length;$('resultSummary').textContent=!active?`${list.length} available spaces. Add your requirements above to see how well each one matches.`:strict?(list.length?`${list.length} of ${total} spaces meet every requirement${hidden?`. ${hidden} hidden by exact matching`:''}.`:`No space meets every requirement yet.`):fit===list.length?`${list.length} available spaces ranked by compatibility with your requirements.`:`${fit} of ${list.length} spaces fit your budget and must-have facilities. The others are marked below.`;
if(!list.length){const near=spaces.filter(isListed).map(s=>({s,m:score(s,req)})).sort((a,b)=>b.m-a.m)[0];$('cards').innerHTML=`<div class="empty-res"><div class="er-icon">⌕</div><h3>${strict?'No exact matches':'No spaces available right now'}</h3><p>${strict?`None of the ${total} available spaces meets all ${chipList(req).length} requirements.${near?` The closest is <b>${safe(near.s.name)}</b> at ${near.m}% match.`:''}`:'All listings are booked or paused at the moment. Check back soon.'}</p>${strict?`<div class="er-actions"><button class="primary" type="button" id="erShowAll">Show close matches</button><button class="outline" type="button" data-clear-filter="all">Clear all filters</button></div>`:''}</div>`}renderOwner();renderBookings();pruneCompare();checkWaitlist();checkAlerts();renderSearchChip();renderMyEvents();if(curView==='events')renderEvents()}
function view(name){const leaving=typeof curView!=='undefined'&&curView==='explore';if(current&&((name==='owner'&&current.role!=='owner')||((name==='bookings'||name==='saved')&&current.role!=='renter')||(name==='admin'&&current.role!=='admin')))name='explore';document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));$(name).classList.add('active');document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===name));$('crumb').textContent=T({explore:'nav_explore',bookings:'nav_bookings',owner:'nav_owner',profile:'pf_h',admin:'nav_admin',saved:'sv_h',events:'nav_events'}[name]);if(leaving&&name!=='explore')resetSearch();curView=name;if(name==='events')renderEvents();if(name==='saved')renderSaved();if(name==='admin')renderAdmin();if(name==='bookings')markSeen();if(name==='profile')renderProfile();updateTray();window.scrollTo(0,0)}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>view(b.dataset.view));
$('jump').onclick=()=>$('search').scrollIntoView({behavior:'smooth'});$('recommend').onclick=()=>{withSkeleton(render);toast(hasReq(req)?'Recommendations ranked using your selected preferences.':'Choose at least one requirement to see match scores.')};$('sort').onchange=render;
['location','business','budget','size'].forEach(id=>$(id).onchange=render);['budget','size'].forEach(id=>$(id).addEventListener('input',()=>{clearTimeout(render.t);render.t=setTimeout(render,350)}));document.querySelectorAll('.facilities input').forEach(x=>x.onchange=render);
document.querySelectorAll('.backdrop').forEach(x=>x.onclick=e=>{if(e.target===x)x.classList.remove('show')});




/* ---------- Card template (Explore, Saved, Similar) ---------- */
function cardHtml(s,active,i=0){const val=priceInfo(s),why=active?whyLine(s,req):'',off=!isListed(s);
  return `<article class="card${off?' is-off':''}" data-id="${s.id}" style="--i:${Math.min(i,8)}"><div class="visual ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}><span>${safe(s.business)}</span>${active&&!off?`<b>${s.match??score(s,req)}% ${T('match')}</b>`:''}${heartBtn(s.id)}${off?'':cmpBtn(s.id)}${off?`<em class="off-tag">${spaceStatus(s)==='Booked'?'Booked':'Not available'}</em>`:''}</div><div class="card-body"><h3>${safe(s.name)}</h3><p class="loc">⌖ ${safe(s.location)} · ${off?T('unavail'):T('avail_now')}${isVerified(s.ownerId)?' · <span class="vtick" title="Verified owner">✓ Verified owner</span>':''}${avgRating(s.id)?` · <span class="rate">★ ${avgRating(s.id).toFixed(1)}</span>`:''}</p><div class="meta">▦ ${s.size} sq ft &nbsp; · &nbsp; ⚡ ${s.facilities.includes('Electricity')?'Electricity available':'Other facilities'}${val&&val.diff<=-10?' &nbsp; <span class="val-tag">💰 Good value</span>':''}${s.daily?` &nbsp; <span class="day-tag">📅 ${money(s.dayRate)}/day</span>`:''}</div>${why}${flagsHtml(s.issues||[])}<div class="price-row"><div class="price">${money(s.rent)} <small>${T('per_month')}</small></div><span>${T('view_details')}</span></div></div></article>`}

/* ---------- 13. Why this match ----------
   Plain-language reasons behind each score: what fits (✓) and what doesn't (✕). */
function reasons(s,r){const o=[];
  if(r.location)o.push([s.location===r.location,s.location===r.location?`In ${r.location}`:`In ${s.location}, not ${r.location}`]);
  if(r.budget){const d=r.budget-s.rent;o.push([d>=0,d>0?`${money(d)} under budget`:d===0?'Exactly on budget':`${money(-d)} over budget`])}
  if(r.business)o.push([s.business===r.business,s.business===r.business?`Suits a ${r.business.toLowerCase()}`:`Listed for ${s.business.toLowerCase()}`]);
  if(r.size){const d=s.size-r.size;o.push([d>=0,d>=0?`${s.size} sq ft${d?` (+${d})`:''}`:`${-d} sq ft smaller than needed`])}
  r.fac.forEach(f=>o.push([s.facilities.includes(f),s.facilities.includes(f)?`Has ${f.toLowerCase()}`:`No ${f.toLowerCase()}`]));
  if(r.daily)o.push([!!s.daily,s.daily?`Daily from ${money(s.dayRate)}`:'Monthly only']);
  return o}
function whyLine(s,r){const rs=reasons(s,r);if(!rs.length)return '';const pick=[...rs.filter(x=>!x[0]),...rs.filter(x=>x[0])].slice(0,3).sort((a,b)=>b[0]-a[0]);
  return `<p class="why">${pick.map(([ok,t])=>`<span class="${ok?'y':'n'}">${ok?'✓':'✕'} ${safe(t)}</span>`).join('')}</p>`}
function whyBlock(s,r){const rs=reasons(s,r);if(!rs.length)return '';const sc=score(s,r);
  return `<div class="why-box"><div class="wb-head"><b>Why ${sc}% match</b><small>Based on the requirements you entered</small></div><ul>${rs.map(([ok,t])=>`<li class="${ok?'y':'n'}"><i>${ok?'✓':'✕'}</i>${safe(t)}</li>`).join('')}</ul></div>`}

/* ---------- 15. Price insight ----------
   Rent per sq ft compared with the average of other spaces in the same area
   (or the whole city if the area has no other listings). */
function priceInfo(s){const per=s.rent/s.size,peers=spaces.filter(x=>x.id!==s.id&&x.location===s.location);const pool=peers.length?peers:spaces.filter(x=>x.id!==s.id);if(!pool.length)return null;
  const avg=pool.reduce((a,x)=>a+x.rent/x.size,0)/pool.length;return {per,avg,diff:Math.round((per-avg)/avg*100),area:peers.length?s.location:'Dhaka'}}
function priceBlock(s){const p=priceInfo(s);if(!p)return '';const d=p.diff,cls=d<=-5?'good':d>=5?'high':'fair';
  const pos=Math.max(4,Math.min(96,50+d));
  return `<div class="price-box ${cls}"><div><b>${d<=-5?`${-d}% below`:d>=5?`${d}% above`:'About the same as'} the ${safe(p.area)} average</b><small>${money(Math.round(p.per))} per sq ft · area average ${money(Math.round(p.avg))} per sq ft</small></div><div class="pb-bar" aria-hidden="true"><i style="left:${pos}%"></i></div><div class="pb-scale"><span>Lower</span><span>Average</span><span>Higher</span></div></div>`}

/* ---------- 14. Similar spaces ---------- */
function similarTo(s){return spaces.filter(x=>x.id!==s.id&&isListed(x)).map(x=>({x,k:(x.business===s.business?3:0)+(x.location===s.location?2:0)+(1-Math.min(1,Math.abs(x.rent-s.rent)/s.rent))*2})).sort((a,b)=>b.k-a.k).slice(0,3).map(o=>o.x)}
function similarBlock(s){const l=similarTo(s);if(!l.length)return '';
  return `<div class="sim"><b class="sim-h">Similar spaces</b>${l.map(x=>`<button type="button" class="sim-item" data-open="${x.id}"><span class="sim-th ot-th ${x.v||'v6'}${photoCls(x)}"${photoAttr(x)}></span><span class="sim-t"><b>${safe(x.name)}</b><small>${safe(x.location)} · ${x.size} sq ft</small></span><span class="sim-p">${money(x.rent)}</span></button>`).join('')}</div>`}

/* ---------- 1. Saved spaces (♡) ----------
   Renters save spaces from a card or the details window.
   Saved per account in sm_saved and listed on the Saved page. */
let savedMap=loadObj('sm_saved');
const mySaved=()=>current?(savedMap[current.id]||[]):[];
const isSaved=id=>mySaved().includes(id);
function heartBtn(id){if(!current||current.role!=='renter')return '';const on=isSaved(id);return `<button type="button" class="heart${on?' on':''}" data-save="${id}" aria-pressed="${on}" aria-label="${on?'Remove from saved':'Save this space'}" title="${on?'Saved':'Save'}">${on?'♥':'♡'}</button>`}
function toggleSave(id){if(!current)return;const l=savedMap[current.id]||(savedMap[current.id]=[]),i=l.indexOf(id);if(i>-1)l.splice(i,1);else l.unshift(id);
  try{localStorage.setItem('sm_saved',JSON.stringify(savedMap))}catch(e){}
  document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>{const on=i===-1;b.classList.toggle('on',on);b.classList.add('pop');setTimeout(()=>b.classList.remove('pop'),300);b.setAttribute('aria-pressed',on);if(b.classList.contains('big'))b.innerHTML=on?'♥ Saved':'♡ Save';else b.textContent=on?'♥':'♡'});
  renderSaved();toast(i===-1?'Saved. Find it any time under Saved.':'Removed from saved.')}
function renderSaved(){const c=$('savedCount');if(!c)return;const ids=mySaved(),list=ids.map(id=>spaces.find(s=>s.id===id)).filter(Boolean);c.textContent=list.length;c.hidden=!list.length;
  if(!$('saved').classList.contains('active'))return;
  $('savedSearches').innerHTML=savedSearchesHtml();$('savedGrid').innerHTML=list.length?list.map((s,i)=>cardHtml({...s,issues:[]},hasReq(req),i)).join(''):`<div class="empty"><h3>No saved spaces yet</h3><p>Tap ♡ on any space to keep it here and compare later.</p><button class="primary" data-go="explore">Explore spaces →</button></div>`;
  $('savedSub').textContent=list.length?`${list.length} saved space${list.length>1?'s':''}. ${list.filter(s=>!isListed(s)).length?'Some are no longer available.':'All are still available.'}`:'Spaces you save will appear here.'}

/* ---------- 10. Recently viewed ---------- */
let recentMap=loadObj('sm_recent');
function addRecent(id){if(!current)return;const l=(recentMap[current.id]||[]).filter(x=>x!==id);l.unshift(id);recentMap[current.id]=l.slice(0,8);try{localStorage.setItem('sm_recent',JSON.stringify(recentMap))}catch(e){}renderRecent()}
function renderRecent(){const box=$('recent');if(!box)return;const l=(current&&recentMap[current.id]||[]).map(id=>spaces.find(s=>s.id===id)).filter(s=>s&&isListed(s)).slice(0,6);box.hidden=!l.length;if(!l.length)return;
  $('recentRow').innerHTML=l.map(s=>`<button type="button" class="rc-item" data-open="${s.id}"><span class="rc-th ot-th ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}></span><span><b>${safe(s.name)}</b><small>${money(s.rent)} · ${safe(s.location)}</small></span></button>`).join('')}

/* ---------- 11. Share a listing ---------- */
const spaceLink=id=>location.href.split('#')[0]+'#/space/'+id;
function shareBlock(s){return `<div class="share"><button type="button" class="outline sm" data-share-copy="${s.id}">🔗 Copy link</button><a class="outline sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${s.name}, ${s.location}: ${money(s.rent)}/month on SpaceMatch ${spaceLink(s.id)}`)}">WhatsApp</a></div>`}
function copyText(t){const done=()=>toast('Link copied. Anyone with a SpaceMatch account can open it.');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(done,()=>fallbackCopy(t,done));else fallbackCopy(t,done)}
function fallbackCopy(t,done){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){toast('Copy this link: '+t)}a.remove()}

/* ---------- 7. Loading skeleton ---------- */
function withSkeleton(fn){const c=$('cards');c.innerHTML=Array.from({length:4},()=>'<div class="card sk" aria-hidden="true"><div class="sk-vis"></div><div class="card-body"><i></i><i></i><i></i></div></div>').join('');c.setAttribute('aria-busy','true');setTimeout(()=>{c.removeAttribute('aria-busy');fn()},420)}

document.addEventListener('click',e=>{const sv=e.target.closest('[data-save]');if(sv){e.preventDefault();e.stopPropagation();toggleSave(+sv.dataset.save||sv.dataset.save);return}
  const op=e.target.closest('[data-open]');if(op){const s=spaces.find(x=>x.id==op.dataset.open);if(s)openDetail(s);return}
  const sc=e.target.closest('[data-share-copy]');if(sc){copyText(spaceLink(sc.dataset.shareCopy));return}
  const sg=e.target.closest('#savedGrid .card');if(sg){const s=spaces.find(x=>x.id==sg.dataset.id);if(s)openDetail(s)}},true);


/* ---------- 2. Notifications ----------
   Saved per user in sm_notifs. Created when a request is sent, accepted,
   declined or cancelled, when a message arrives, when a review is posted
   and when a report is resolved. Shown under the bell in the header. */
let notifs=load('sm_notifs',[]);
const saveNotifs=()=>{try{localStorage.setItem('sm_notifs',JSON.stringify(notifs.slice(-200)))}catch(e){}};
function notify(userId,icon,text,go){if(!userId)return;notifs.push({id:'n'+Date.now()+Math.random().toString(36).slice(2,6),userId,icon,text,go,date:Date.now(),read:false});saveNotifs();renderNotifs()}
function renderNotifs(){const btn=$('bellBtn');if(!btn||!current)return;const mine=notifs.filter(n=>n.userId===current.id).sort((a,b)=>b.date-a.date),un=mine.filter(n=>!n.read).length;
  const c=$('bellCount');c.textContent=un>9?'9+':un;c.hidden=!un;btn.setAttribute('aria-label',un?`Notifications, ${un} unread`:'Notifications');
  $('notifList').innerHTML=mine.length?mine.slice(0,20).map(n=>`<button type="button" class="nt-item${n.read?'':' unread'}" data-notif="${n.id}"><span class="nt-ic">${n.icon}</span><span class="nt-t">${safe(n.text)}<small>${timeAgo(n.date)}</small></span></button>`).join(''):'<div class="nt-empty"><span>🔔</span><b>You\'re all caught up</b><small>Updates on requests, messages and reviews appear here.</small></div>';
  $('notifAll').hidden=!un}
function openNotifs(open){const p=$('notifPanel');p.hidden=!open;$('bellBtn').setAttribute('aria-expanded',open);if(open)closeMenu()}
$('bellBtn').onclick=e=>{e.stopPropagation();openNotifs($('notifPanel').hidden)};
$('notifAll').onclick=e=>{e.stopPropagation();notifs.forEach(n=>{if(current&&n.userId===current.id)n.read=true});saveNotifs();renderNotifs()};
$('notifList').onclick=e=>{const it=e.target.closest('[data-notif]');if(!it)return;const n=notifs.find(x=>x.id===it.dataset.notif);if(n){n.read=true;saveNotifs();renderNotifs();openNotifs(false);if(n.go)view(n.go)}};
document.addEventListener('click',e=>{if(!e.target.closest('#notifPanel,#bellBtn')&&$('notifPanel')&&!$('notifPanel').hidden)openNotifs(false)});

/* ---------- 3. Messages (owner ↔ renter) ----------
   Each booking request has its own conversation (b.msgs).
   The renter's first message from the request form starts the thread. */
let chatId=null;
function bookingOwner(b){if(b.type==='event'){const e=events.find(x=>x.id===b.eventId);return e?{id:e.ownerId,name:e.ownerName}:{id:null,name:'the organiser'}}const s=spaces.find(x=>x.id===b.spaceId);return s?{id:s.ownerId,name:s.ownerName||s.owner||'the owner'}:{id:null,name:'the owner'}}
const thread=b=>{const t=b.msgs?b.msgs.slice():[];if(b.message)t.unshift({from:b.userId,name:b.renterName,text:b.message,date:new Date(b.date).getTime(),first:true});return t};
function chatBtn(b){const n=(b.msgs||[]).length+(b.message?1:0);return `<button class="outline sm chat-btn" type="button" data-chat="${b.id}">💬 Messages${n?` <b>${n}</b>`:''}</button>`}
function openChat(id){const b=bookings.find(x=>x.id==id);if(!b)return;chatId=b.id;const bo=bookingOwner(b),other=current.id===b.userId?bo.name:b.renterName;
  $('chatTitle').innerHTML=`<button type="button" class="name-link" data-user="${current.id===b.userId?(bo.id||''):b.userId}" data-uname="${safe(other)}">${safe(other)}</button>`;$('chatSub').textContent=`${b.name} · ${b.status}`;renderChat();$('chatModal').classList.add('show');setTimeout(()=>$('chatInput').focus(),60)}
function renderChat(){const b=bookings.find(x=>x.id===chatId);if(!b)return;const t=thread(b);
  $('chatLog').innerHTML=t.length?t.map(m=>`<div class="msg${m.from===current.id?' me':''}"><p>${safe(m.text)}</p><small>${m.from===current.id?'You':safe(m.name)} · ${timeAgo(m.date)}${m.first?' · with the request':''}</small></div>`).join(''):'<p class="chat-empty">No messages yet. Say hello and ask anything about the space.</p>';
  const log=$('chatLog');log.scrollTop=log.scrollHeight}
$('chatForm').onsubmit=e=>{e.preventDefault();const b=bookings.find(x=>x.id===chatId),inp=$('chatInput'),text=inp.value.trim();if(!b||!text)return;
  (b.msgs||(b.msgs=[])).push({from:current.id,name:current.name,text:text.slice(0,500),date:Date.now()});
  const to=current.id===b.userId?bookingOwner(b).id:b.userId;
  notify(to,'💬',`${current.name}: “${text.length>60?text.slice(0,57)+'…':text}”`,current.id===b.userId?'owner':'bookings');
  if(!save()){b.msgs.pop();return toast('Could not send. Browser storage may be full.')}inp.value='';renderChat();render()};
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('chatForm').requestSubmit()}});

/* ---------- 5. Ratings & reviews ----------
   Only renters whose request was accepted can review that space, once.
   No sample reviews are added: listings show reviews only after real use. */
let reviews=load('sm_reviews',[]);
const saveReviews=()=>{try{localStorage.setItem('sm_reviews',JSON.stringify(reviews));return true}catch(e){return false}};
const spaceReviews=id=>reviews.filter(r=>r.spaceId===id).sort((a,b)=>b.date-a.date);
function avgRating(id){const l=spaceReviews(id);return l.length?l.reduce((a,r)=>a+r.rating,0)/l.length:0}
const stars=n=>'★★★★★'.slice(0,Math.round(n))+'☆☆☆☆☆'.slice(0,5-Math.round(n));
function reviewBtn(b){const r=reviews.find(x=>x.spaceId===b.spaceId&&x.userId===current.id);return r?`<span class="rv-done">★ You rated this ${r.rating}/5</span>`:`<button class="primary sm" type="button" data-review="${b.id}">★ Rate this space</button>`}
function reviewsBlock(s){const l=spaceReviews(s.id);if(!l.length)return '';const a=avgRating(s.id);
  return `<div class="rv-box"><div class="rv-head"><b>${a.toFixed(1)}</b><span class="rv-stars" aria-label="${a.toFixed(1)} out of 5">${stars(a)}</span><small>${l.length} review${l.length>1?'s':''} from renters who booked</small></div>${l.slice(0,3).map(r=>`<div class="rv"><div>${avHtml(userById(r.userId)||{name:r.name},'mini-av')}<button type="button" class="name-link" data-user="${r.userId}"><b>${safe(r.name)}</b></button><span class="rv-stars sm">${stars(r.rating)}</span><small>${timeAgo(r.date)}</small></div><p>${safe(r.text)}</p></div>`).join('')}</div>`}
let rvBooking=null,rvStars=0;
function openReview(id){rvBooking=bookings.find(x=>x.id==id);if(!rvBooking)return;rvStars=0;$('rvSpace').textContent=rvBooking.name;$('rvForm').reset();$('rvErr').hidden=true;paintStars(0);$('reviewModal').classList.add('show')}
function paintStars(n){document.querySelectorAll('#rvStarBtns button').forEach((b,i)=>{b.classList.toggle('on',i<n);b.setAttribute('aria-checked',String(i+1===rvStars))});$('rvStarLbl').textContent=['Tap a star to rate','Poor','Fair','Good','Very good','Excellent'][n]}
$('rvStarBtns').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;rvStars=+b.dataset.v;paintStars(rvStars);$('rvErr').hidden=true});
$('rvStarBtns').addEventListener('mouseover',e=>{const b=e.target.closest('button');if(b)paintStars(+b.dataset.v)});
$('rvStarBtns').addEventListener('mouseleave',()=>paintStars(rvStars));
$('rvForm').onsubmit=e=>{e.preventDefault();const t=$('rvForm').text.value.trim(),err=$('rvErr');
  if(!rvStars){err.textContent='Choose a star rating.';err.hidden=false;return}
  if(t.length<10){err.textContent='Write a short review (at least 10 characters).';err.hidden=false;return}
  const s=spaces.find(x=>x.id===rvBooking.spaceId);reviews.push({id:'v'+Date.now(),spaceId:rvBooking.spaceId,userId:current.id,name:current.name,rating:rvStars,text:t.slice(0,400),date:Date.now()});
  if(!saveReviews()){reviews.pop();err.textContent='Could not save. Browser storage may be full.';err.hidden=false;return}
  if(s)notify(s.ownerId,'★',`${current.name} rated ${s.name} ${rvStars}/5.`,'owner');
  $('reviewModal').classList.remove('show');render();toast('Thanks! Your review is now on the listing.')};

/* ---------- 6. Owner analytics ----------
   Views are counted when someone other than the owner opens a listing.
   Saves come from renters' saved lists; requests from bookings. */
let views=loadObj('sm_views');
function countView(s){if(!current||s.ownerId===current.id||current.role==='admin')return;views[s.id]=(views[s.id]||0)+1;try{localStorage.setItem('sm_views',JSON.stringify(views))}catch(e){}}
function renderAnalytics(){const box=$('analytics');if(!box||!current||current.role!=='owner')return;const mine=myListings();
  const row=s=>{const v=views[s.id]||0,sv=Object.values(savedMap).filter(l=>l.includes(s.id)).length,rq=bookings.filter(b=>b.spaceId===s.id),ac=rq.filter(b=>b.status==='Accepted').length;return {s,v,sv,rq:rq.length,ac,conv:v?Math.round(rq.length/v*100):0}};
  const rows=mine.map(row),T=k=>rows.reduce((a,r)=>a+r[k],0),decided=bookings.filter(b=>mine.some(s=>s.id===b.spaceId)&&(b.status==='Accepted'||b.status==='Declined')),acc=decided.length?Math.round(decided.filter(b=>b.status==='Accepted').length/decided.length*100):null;
  const max=Math.max(1,...rows.map(r=>r.v));
  box.innerHTML=`<div class="an-head"><div><h2>Listing performance</h2><p>How renters are engaging with your spaces.</p></div></div>
  <div class="an-tiles"><div><small>Total views</small><strong>${T('v')}</strong></div><div><small>Saved by renters</small><strong>${T('sv')}</strong></div><div><small>Requests received</small><strong>${T('rq')}</strong></div><div><small>Acceptance rate</small><strong>${acc===null?'—':acc+'%'}</strong></div></div>
  ${rows.length?`<div class="an-list">${rows.sort((a,b)=>b.v-a.v).map(r=>`<div class="an-row"><div class="an-name"><b>${safe(r.s.name)}</b><small>${r.sv} saved · ${r.rq} request${r.rq===1?'':'s'}${r.v?` · ${r.conv}% of views requested`:''}</small></div><div class="an-bar" title="${r.v} views"><i style="width:${r.v/max*100}%"></i></div><span class="an-v">${r.v}<small> views</small></span></div>`).join('')}</div>`:'<p class="an-empty">Add a listing to see how renters engage with it.</p>'}`}

/* ---------- 9. Guided tour ----------
   Shown once per account the first time it opens the app.
   Replay any time from the account menu → "Take the tour". */
const TOURS={renter:[['.nl-box','Describe what you need','Type in English, Banglish or Bangla, e.g. “Mirpur e 12 hajar er moddhe dokan”. SpaceMatch fills in the filters for you.'],['#recommend','Or set filters yourself','Pick an area, budget, size and must-have facilities, then get AI recommendations.'],['#cards .card','Compare, save and request','Each card shows the match score and why. Use ♡ to save, ＋ Compare to compare, and open a card to send a request.'],['.nav[data-view="bookings"]','Track your requests','Owner replies, messages and visit plans appear in My bookings. The 🔔 bell tells you when something changes.']],
  owner:[['#addOpen','Add your space','List a shop, stall or kiosk with photos and facilities. It appears in search right away.'],['.rq-panel','Answer booking requests','Accept or decline requests and message renters. Accepting a request marks the space as booked.'],['#analytics','See what works','Views, saves and requests for each listing help you price and describe spaces better.'],['#bellBtn','Stay up to date','New requests, messages and reviews show up under the bell.']],
  admin:[['#admStats','Platform at a glance','Open reports, live listings, pending requests and accounts.'],['#admTabs','Moderate','Review reports, hide or restore listings, and suspend accounts that break the rules.']]};
let tour=null;
function startTour(force){if(!current)return;const key='sm_toured',done=loadObj(key);if(!force&&done[current.id])return;done[current.id]=1;try{localStorage.setItem(key,JSON.stringify(done))}catch(e){}
  const steps=(TOURS[current.role]||[]).filter(s=>document.querySelector(s[0]));if(!steps.length)return;tour={steps,i:0};$('tour').hidden=false;showStep()}
function showStep(){const t=tour,[sel,title,text]=t.steps[t.i],el=document.querySelector(sel);if(!el)return endTour();
  el.scrollIntoView({block:'center',behavior:'instant'});
  requestAnimationFrame(()=>{const r=el.getBoundingClientRect(),pad=8,sp=$('tourSpot');sp.style.cssText=`top:${r.top-pad}px;left:${r.left-pad}px;width:${r.width+pad*2}px;height:${r.height+pad*2}px`;
    $('tourStep').textContent=`${t.i+1} of ${t.steps.length}`;$('tourTitle').textContent=title;$('tourText').textContent=text;$('tourBack').hidden=!t.i;$('tourNext').textContent=t.i===t.steps.length-1?'Got it':'Next →';
    const card=$('tourCard'),cw=Math.min(340,innerWidth-24),below=r.bottom+16+190<innerHeight;card.style.width=cw+'px';card.style.left=Math.max(12,Math.min(innerWidth-cw-12,r.left))+'px';card.style.top=(below?r.bottom+16:Math.max(12,r.top-16-card.offsetHeight))+'px';$('tourNext').focus()})}
function endTour(){tour=null;$('tour').hidden=true}
$('tourNext').onclick=()=>{if(tour.i<tour.steps.length-1){tour.i++;showStep()}else endTour()};
$('tourBack').onclick=()=>{if(tour.i>0){tour.i--;showStep()}};
$('tourSkip').onclick=endTour;
addEventListener('resize',()=>{if(tour)showStep()});
document.addEventListener('keydown',e=>{if(tour&&e.key==='Escape')endTour()});
$('tourReplay').onclick=()=>{closeMenu();view(homeView());setTimeout(()=>startTour(true),150)};

document.addEventListener('click',e=>{const c=e.target.closest('[data-chat]');if(c){openChat(c.dataset.chat);return}const r=e.target.closest('[data-review]');if(r)openReview(r.dataset.review)});


/* ---------- 4. Map view ----------
   A schematic, theme-aware map of Dhaka drawn in SVG (no map service
   or API key needed). Each space gets a pin in its area, coloured by
   match score. Click a pin for a summary; the side list filters by area. */
let lastList=[],mapMode=false,curView='explore';
const AREAS={Uttara:[300,95],Mirpur:[195,245],Banani:[372,262],Mohammadpur:[180,395],Dhanmondi:[275,452]};
const OTHER_AREAS={Gulshan:[430,300],Bashundhara:[478,205],Farmgate:[300,350],Badda:[488,345],Motijheel:[410,505],'Old Dhaka':[320,570],Airport:[350,150]};
function renderMap(){if(!mapMode)return;const svg=$('mapSvg'),active=hasReq(req),groups={};lastList.forEach(s=>(groups[s.location]=groups[s.location]||[]).push(s));
  const pin=(s,x,y)=>{const m=s.match??score(s,req),cls=!active?'p0':m>=85?'p3':m>=65?'p2':'p1';return `<g class="pin ${cls}" data-pin="${s.id}" tabindex="0" role="button" aria-label="${safe(s.name)}, ${money(s.rent)} a month" transform="translate(${x} ${y})"><path d="M0 0 C-9 -12 -14 -18 -14 -25 a14 14 0 1 1 28 0 c0 7 -5 13 -14 25z"/><text y="-21" text-anchor="middle">${s.rent>=1000?Math.round(s.rent/1000)+'k':s.rent}</text></g>`};
  let pins='';Object.entries(groups).forEach(([loc,l])=>{const [cx,cy]=AREAS[loc]||[300,320];l.forEach((s,i)=>{const a=i/l.length*Math.PI*2-Math.PI/2,r=l.length>1?30:0;pins+=pin(s,Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r+12))})});
  svg.innerHTML=`<defs><pattern id="mgrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" class="m-grid"/></pattern></defs>
  <rect width="600" height="640" class="m-bg"/><rect width="600" height="640" fill="url(#mgrid)"/>
  <path class="m-land" d="M150 40 C260 20 420 30 520 70 C560 200 560 380 520 470 C480 560 400 600 300 610 C220 612 160 580 140 520 C120 420 110 300 120 200 C125 120 135 70 150 40Z"/>
  <path class="m-river" d="M105 20 C125 120 95 220 110 320 C122 400 120 470 150 540 C190 600 300 620 420 615 C480 612 540 600 590 590"/>
  <path class="m-lake" d="M392 248 C410 240 430 252 425 275 C420 300 400 320 395 300 C392 285 380 262 392 248Z"/>
  <path class="m-road main" d="M300 40 L320 150 L330 260 L300 350 L330 450 L400 510"/><path class="m-road" d="M195 245 L300 350 L410 300 L488 345"/><path class="m-road" d="M180 395 L300 350"/><path class="m-road" d="M275 452 L330 450 L320 570"/><path class="m-road" d="M330 260 L430 300 L478 205"/>
  <text x="96" y="300" class="m-water-l" transform="rotate(-84 96 300)">Turag</text><text x="230" y="612" class="m-water-l">Buriganga</text>
  ${Object.entries(OTHER_AREAS).map(([n,[x,y]])=>`<text x="${x}" y="${y}" class="m-area dim" text-anchor="middle">${n}</text>`).join('')}
  ${Object.entries(AREAS).map(([n,[x,y]])=>`<circle cx="${x}" cy="${y+2}" r="${groups[n]?46:30}" class="m-zone${groups[n]?' on':''}"/><text x="${x}" y="${y+66}" class="m-area" text-anchor="middle">${n}</text>`).join('')}
  ${pins}`;
  $('mapAreas').innerHTML=Object.keys(AREAS).map(n=>{const c=(groups[n]||[]).length;return `<button type="button" class="ma-row" data-area="${n}" ${c?'':'disabled'}><span>${n}</span><b>${c}</b></button>`}).join('')+(active?`<div class="ma-legend"><span><i class="p3"></i>85%+</span><span><i class="p2"></i>65–84%</span><span><i class="p1"></i>below 65%</span></div>`:'');
  $('mapPop').hidden=true}
function showPop(id){const s=spaces.find(x=>x.id==id),g=document.querySelector(`[data-pin="${id}"]`);if(!s||!g)return;const wrap=$('mapView').querySelector('.map-wrap').getBoundingClientRect(),r=g.getBoundingClientRect(),p=$('mapPop'),m=s.match??score(s,req);
  p.innerHTML=`<button class="mp-x" type="button" aria-label="Close">×</button>${(s.photos||[]).length?`<span class="mp-th" style="background-image:url(${s.photos[0]})"></span>`:''}<b>${safe(s.name)}</b><small>${safe(s.location)} · ${s.size} sq ft${hasReq(req)?` · ${m}% ${T('match')}`:''}</small><div class="mp-row"><strong>${money(s.rent)}<em>${T('per_month')}</em></strong><button class="primary sm" type="button" data-open="${s.id}">${T('view_details')}</button></div>`;
  p.hidden=false;const pw=p.offsetWidth,ph=p.offsetHeight;let x=r.left-wrap.left+r.width/2-pw/2,y=r.top-wrap.top-ph-8;if(y<8)y=r.bottom-wrap.top+8;p.style.left=Math.max(8,Math.min(wrap.width-pw-8,x))+'px';p.style.top=y+'px';
  document.querySelectorAll('.pin.sel').forEach(x=>x.classList.remove('sel'));g.classList.add('sel')}
function setMode(m){mapMode=m==='map';document.querySelectorAll('.view-toggle [data-mode]').forEach(b=>{const on=b.dataset.mode===m;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('mapView').hidden=!mapMode;document.querySelector('#explore .results').hidden=mapMode;renderMap()}
document.querySelectorAll('.view-toggle [data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('mapSvg').addEventListener('click',e=>{const g=e.target.closest('[data-pin]');if(g)showPop(g.dataset.pin);else $('mapPop').hidden=true});
$('mapSvg').addEventListener('keydown',e=>{const g=e.target.closest('[data-pin]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showPop(g.dataset.pin)}});
$('mapPop').addEventListener('click',e=>{if(e.target.closest('.mp-x'))$('mapPop').hidden=true});
$('mapAreas').addEventListener('click',e=>{const b=e.target.closest('[data-area]');if(b){$('location').value=b.dataset.area;render()}});

/* ---------- 8. Language: English / বাংলা ----------
   Switches the main interface labels (navigation, search, filters,
   headings, cards, menus). Listing content written by owners stays in
   the language it was written in. Choice saved in sm_lang. */
const BN={f_daily:'দিন হিসেবে',nav_events:'ইভেন্ট ও মেলা',ev_h:'ইভেন্ট ও পপ-আপ',nav_explore:'স্পেস খুঁজুন',nav_bookings:'আমার বুকিং',nav_saved:'সংরক্ষিত',nav_owner:'মালিকের ড্যাশবোর্ড',nav_admin:'অ্যাডমিন প্যানেল',workspace:'ওয়ার্কস্পেস',tip_t:'✦ স্মার্ট ম্যাচিং',tip_p:'আপনার কী দরকার বলুন। SpaceMatch উপযুক্ততা অনুযায়ী স্পেস সাজিয়ে দেয়।',
  hero_k:'✦ স্পেস খোঁজার স্মার্ট উপায়',hero_h:'সঠিক জায়গাটি খুঁজুন।<br><em>জায়গা করে দিন</em> আপনার আইডিয়ার জন্য।',hero_p:'আপনার এলাকা, বাজেট, ব্যবসা আর প্রয়োজন অনুযায়ী বাণিজ্যিক ও অস্থায়ী স্পেস খুঁজে নিন।',hero_btn:'আমার স্পেস খুঁজুন →',
  st_avail:'খালি স্পেস',st_loc:'এলাকা',st_ai:'স্মার্ট সুপারিশ',s_k:'আপনার জন্য খোঁজ',s_h:'কেমন স্পেস দরকার?',s_req:'০১ &nbsp; আপনার চাহিদা',nl_ph:'নিজের ভাষায় লিখুন, যেমন: মিরপুরে ১২ হাজারের মধ্যে দোকান, পানি লাগবে',search:'খুঁজুন',try:'উদাহরণ:',or_manual:'অথবা নিজে ফিল্টার বেছে নিন',
  f_loc:'পছন্দের এলাকা',f_bus:'ব্যবসার ধরন',f_rent:'সর্বোচ্চ মাসিক ভাড়া (৳)',f_size:'প্রয়োজনীয় আয়তন (বর্গফুট)',f_fac:'অবশ্যই যা লাগবে',f_go:'✦ AI সুপারিশ দেখুন',r_k:'আপনার প্রয়োজন অনুযায়ী',r_h:'প্রস্তাবিত স্পেস',exact:'শুধু পুরোপুরি মিল',sort:'সাজান',so_match:'সেরা মিল',so_rent:'কম ভাড়া',so_size:'বড় আয়তন',list:'তালিকা',map:'ম্যাপ',recent:'সম্প্রতি দেখা',
  rw:'ভাড়াটিয়ার ওয়ার্কস্পেস',bk_h:'আমার বুকিং অনুরোধ',bk_p:'প্রতিটি অনুরোধ আর মালিকের উত্তর এখানে দেখুন।',ow:'মালিকের ওয়ার্কস্পেস',ow_p:'বুকিং অনুরোধ দেখুন আর লিস্টিং পরিচালনা করুন।',sv_h:'সংরক্ষিত স্পেস',adm_k:'প্রশাসন',adm_p:'রিপোর্ট দেখুন, লিস্টিং মডারেট করুন আর অ্যাকাউন্ট পরিচালনা করুন।',acc:'অ্যাকাউন্ট',pf_h:'আমার প্রোফাইল',pf_p:'ব্যক্তিগত তথ্য আর পাসওয়ার্ড পরিবর্তন করুন।',
  m_tour:'ট্যুর দেখুন',m_home:'হোম পেজ',m_reset:'ডেমো ডেটা রিসেট',m_out:'লগ আউট',nt_h:'নোটিফিকেশন',nt_all:'সব পড়া হয়েছে',how:'ম্যাচিং কীভাবে কাজ করে',demo:'● ডেমো পরিবেশ',m_areas:'এলাকা',m_note:'স্কিম্যাটিক ম্যাপ। পিন স্পেসের এলাকা দেখায়, সঠিক ঠিকানা নয়।',
  view_details:'বিস্তারিত →',per_month:'/ মাস',match:'মিল',avail_now:'এখন খালি',unavail:'এখন খালি নেই'};
const EN={nav_events:'Events & pop-ups',view_details:'View details →',per_month:'/ month',match:'match',avail_now:'Available now',unavail:'Currently unavailable',nav_explore:'Explore spaces',nav_bookings:'My bookings',nav_owner:'Owner dashboard',nav_admin:'Admin panel',pf_h:'My profile',sv_h:'Saved spaces'};
let lang=localStorage.getItem('sm_lang')==='bn'?'bn':'en';
function T(k){return lang==='bn'&&BN[k]?BN[k]:(EN[k]||k)}
function applyLang(){root.lang=lang==='bn'?'bn':'en';root.dataset.lang=lang;
  document.querySelectorAll('[data-i18n]').forEach(el=>{if(el.dataset.en===undefined)el.dataset.en=el.innerHTML;el.innerHTML=lang==='bn'&&BN[el.dataset.i18n]?BN[el.dataset.i18n]:el.dataset.en});
  document.querySelectorAll('[data-i18n-html]').forEach(el=>{if(el.dataset.en===undefined)el.dataset.en=el.innerHTML;el.innerHTML=lang==='bn'?BN[el.dataset.i18nHtml]:el.dataset.en});
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{if(el.dataset.enPh===undefined)el.dataset.enPh=el.placeholder;el.placeholder=lang==='bn'?BN[el.dataset.i18nPh]:el.dataset.enPh});
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  if(current){$('crumb').textContent=T({explore:'nav_explore',bookings:'nav_bookings',owner:'nav_owner',profile:'pf_h',admin:'nav_admin',saved:'sv_h',events:'nav_events'}[curView]||'nav_explore');render()}}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('sm_lang',lang)}catch(e){}applyLang();toast(lang==='bn'?'ভাষা: বাংলা। লিস্টিংয়ের বিবরণ মালিকের লেখা ভাষায় থাকবে।':'Language: English')});


/* ---------- Profile photos & public profiles ----------
   Users upload a profile photo (resized to 256px, saved with the account).
   Anyone signed in can open another user's public profile from a listing,
   request, booking, chat, review or the admin list. Email and phone are
   shown only when the two people share an accepted booking (or to admins). */
const userById=id=>users.find(u=>u.id===id);
function avHtml(u,cls){u=u||{name:'User'};return u.avatar?`<span class="${cls} has-img" style="background-image:url(${u.avatar})" aria-hidden="true"></span>`:`<span class="${cls}" aria-hidden="true">${safe(initials(u.name||'User'))}</span>`}
function paintAv(el,u){if(!el)return;if(u&&u.avatar){el.style.backgroundImage=`url(${u.avatar})`;el.classList.add('has-img');el.textContent=''}else{el.style.backgroundImage='';el.classList.remove('has-img');el.textContent=initials(u?u.name:'U')}}
$('pfPhotoInput').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!/^image\//.test(f.type))return toast('Choose an image file (JPG or PNG).');if(f.size>8*1024*1024)return toast('That image is too large. Choose one under 8 MB.');
  try{const url=await squareAvatar(f);const old=current.avatar;current.avatar=url;if(!saveUsers()){current.avatar=old;return toast('Could not save the photo. Browser storage may be full.')}applyUser();renderProfile();render();toast('Profile photo updated.')}catch(err){toast('Could not read that image. Try another one.')}});
$('pfPhotoRm').onclick=()=>{delete current.avatar;saveUsers();applyUser();renderProfile();render();toast('Profile photo removed.')};
$('pfDetails').bio.addEventListener('input',e=>{$('pfBioCount').textContent=`${e.target.value.length} / 200`});
// Centre-crop to a square and resize to 256px so it stays small in storage
function squareAvatar(file){return new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,256,256);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);rej()};img.src=url})}
function sharedBooking(a,b){return bookings.some(x=>x.status==='Accepted'&&((x.userId===a&&spaces.some(s=>s.id===x.spaceId&&s.ownerId===b))||(x.userId===b&&spaces.some(s=>s.id===x.spaceId&&s.ownerId===a))))}
function openUser(id,fallbackName){let u=userById(id);const known=!!u;
  if(!u){const bk=bookings.find(x=>x.userId===id),sp=spaces.find(x=>x.ownerId===id);u={id,name:fallbackName||(sp&&sp.ownerName)||(bk&&bk.renterName)||'SpaceMatch user',role:sp?'owner':'renter'}}
  const me=current&&current.id===u.id,canContact=me||(current&&current.role==='admin')||(current&&sharedBooking(current.id,u.id));
  const owner=u.role==='owner',mine=spaces.filter(s=>s.ownerId===u.id),live=mine.filter(isListed),rv=reviews.filter(r=>mine.some(s=>s.id===r.spaceId)),avg=rv.length?rv.reduce((a,r)=>a+r.rating,0)/rv.length:0;
  const reqs=bookings.filter(b=>mine.some(s=>s.id===b.spaceId)),decided=reqs.filter(b=>b.status==='Accepted'||b.status==='Declined'),resp=reqs.length?Math.round(decided.length/reqs.length*100):null;
  const rb=bookings.filter(b=>b.userId===u.id),written=reviews.filter(r=>r.userId===u.id);
  const stats=owner?[[live.length,'Live listings'],[avg?avg.toFixed(1)+' ★':'—','Rating'],[resp===null?'—':resp+'%','Replied']]:u.role==='admin'?[['🛡','Team'],['—',''],['—','']]:[[rb.length,'Requests'],[rb.filter(b=>b.status==='Accepted').length,'Bookings'],[written.length,'Reviews']];
  $('upBody').innerHTML=`<div class="up-cover" aria-hidden="true"></div>${avHtml(u,'up-av')}<h2 id="upName">${safe(u.name)}${me?' <em class="you">You</em>':''}</h2>${isVerified(u.id)||trusted(u)?`<div class="up-badges">${isVerified(u.id)?'<span class="vbadge">✓ Verified owner</span>':''}${trusted(u)?'<span class="tbadge">★ Complete profile</span>':''}</div>`:''}
  <p class="up-role">${u.role==='admin'?'SpaceMatch team':owner?'Space owner':'Renter'}${u.business?` · ${safe(u.business)}`:''}${u.suspended?' · <span class="st st-hidden">Suspended</span>':''}</p>
  ${u.bio?`<p class="up-bio">${safe(u.bio)}</p>`:!known?'<p class="up-bio muted">This person hasn\'t set up a full profile yet.</p>':''}
  ${u.role!=='admin'?`<div class="pf-stats up-stats">${stats.map(([n,l])=>`<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>`:''}
  <dl class="pf-meta up-meta"><div><dt>Member since</dt><dd>${u.created?fmtDate(u.created):'—'}</dd></div>
  ${canContact?`<div><dt>Email</dt><dd>${safe(u.email||'—')}</dd></div><div><dt>Phone</dt><dd>${safe(u.phone||'Not added')}</dd></div>`:''}</dl>
  ${!canContact?'<p class="up-lock">🔒 Contact details are shared after a booking is accepted. Use Messages on a request to talk before then.</p>':''}
  ${owner&&live.length?`<div class="up-list"><b>Listings by ${safe(u.name.split(' ')[0])}</b>${live.map(s=>`<button type="button" class="sim-item" data-open="${s.id}" data-close="userModal"><span class="sim-th ot-th ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}></span><span class="sim-t"><b>${safe(s.name)}</b><small>${safe(s.location)} · ${s.size} sq ft${avgRating(s.id)?` · ★ ${avgRating(s.id).toFixed(1)}`:''}</small></span><span class="sim-p">${money(s.rent)}</span></button>`).join('')}</div>`:''}
  ${me?'<button class="outline up-edit" type="button" data-go="profile" data-close="userModal">Edit my profile</button>':''}`;
  $('userModal').classList.add('show')}
document.addEventListener('click',e=>{const l=e.target.closest('[data-user]');if(!l||!l.dataset.user)return;e.preventDefault();e.stopPropagation();openUser(l.dataset.user,l.dataset.uname)},true);


/* ---------- 3. Make an offer (price negotiation) ----------
   A renter can offer a lower rent with the request or later from
   My bookings. The other side accepts, declines or counters; each
   offer is kept in b.offers. An accepted offer becomes the booking rent. */
function offerBlock(b,side){const o=b.offers||[];if(!o.length)return '';const last=o[o.length-1],st=b.offerState,mineTurn=st==='open'&&last.by!==side&&b.status==='Pending',list=b.listRent||b.rent;
  const hist=o.map(x=>`<li class="${x.by}"><b>${x.by===side?'You':x.by==='owner'?'Owner':'Renter'}</b> offered ${money(x.amount)}<small>${timeAgo(x.date)}</small></li>`).join('');
  const head=st==='agreed'?`<b class="ok">✓ Price agreed: ${money(b.rent)}/month</b><small>Listed at ${money(list)} · you save ${money(list-b.rent)} a month</small>`
    :st==='declined'?`<b>Offer declined</b><small>The listed rent of ${money(list)} applies.</small>`
    :mineTurn?`<b>${last.by==='owner'?'The owner':'The renter'} offered ${money(last.amount)}/month</b><small>Listed at ${money(list)} · ${Math.round((1-last.amount/list)*100)}% below</small>`
    :`<b>Your offer: ${money(last.amount)}/month</b><small>Waiting for ${side==='renter'?'the owner':'the renter'} to respond · listed at ${money(list)}</small>`;
  return `<div class="offer-box ${st}"><div class="ob-head"><span class="ob-ic">💸</span><div>${head}</div></div>${o.length>1?`<ul class="ob-hist">${hist}</ul>`:''}${mineTurn?`<div class="ob-acts"><button class="primary sm" type="button" data-offer-accept="${b.id}">Accept ${money(last.amount)}</button><button class="outline sm" type="button" data-offer-counter="${b.id}">Counter-offer</button><button class="link" type="button" data-offer-decline="${b.id}">Decline</button></div>`:''}</div>`}
const sideOf=b=>current&&current.id===b.userId?'renter':'owner';
const otherId=b=>{const s=spaces.find(x=>x.id===b.spaceId);return sideOf(b)==='renter'?(s&&s.ownerId):b.userId};
let offerFor=null,offerMode='new';
function openOffer(id,mode){const b=bookings.find(x=>x.id==id);if(!b)return;offerFor=b;offerMode=mode;const o=b.offers||[],last=o[o.length-1],list=b.listRent||b.rent;
  $('ofTitle').textContent=mode==='counter'?'Make a counter-offer':'Make an offer';$('ofSpace').textContent=`${b.name} · listed at ${money(list)}/month`;
  $('ofHint').textContent=mode==='counter'?(sideOf(b)==='owner'?`Between ${money(last.amount+500)} and ${money(list-500)}.`:`Between ${money(Math.ceil(list*.5))} and ${money(last.amount-500)}.`):`At least ${money(Math.ceil(list*.5))} and below ${money(list)}.`;
  $('ofForm').reset();$('ofErr').hidden=true;$('offerModal').classList.add('show');setTimeout(()=>$('ofForm').amount.focus(),60)}
$('ofForm').onsubmit=e=>{e.preventDefault();const b=offerFor,a=Math.round(+$('ofForm').amount.value),err=$('ofErr'),list=b.listRent||b.rent,o=b.offers||(b.offers=[]),last=o[o.length-1],side=sideOf(b);
  let lo=Math.ceil(list*.5),hi=list-1;if(offerMode==='counter'){if(side==='owner'){lo=last.amount+1;hi=list-1}else{hi=last.amount-1}}
  if(!a||a<lo||a>hi){err.textContent=`Enter an amount between ${money(lo)} and ${money(hi)}.`;err.hidden=false;return}
  b.listRent=list;o.push({by:side,amount:a,date:Date.now()});b.offerState='open';
  notify(otherId(b),'💸',`${current.name} ${offerMode==='counter'?'countered with':'offered'} ${money(a)}/month for ${b.name}.`,side==='renter'?'owner':'bookings');
  save();$('offerModal').classList.remove('show');render();toast(offerMode==='counter'?'Counter-offer sent.':'Offer sent to the owner.')};
function acceptOffer(id){const b=bookings.find(x=>x.id==id),last=b.offers[b.offers.length-1];b.listRent=b.listRent||b.rent;b.rent=last.amount;b.offerState='agreed';
  notify(otherId(b),'🤝',`${current.name} accepted ${money(last.amount)}/month for ${b.name}.`,sideOf(b)==='renter'?'owner':'bookings');save();render();toast(`Price agreed at ${money(last.amount)}/month.`)}
function declineOffer(id){const b=bookings.find(x=>x.id==id);b.offerState='declined';notify(otherId(b),'✕',`${current.name} declined the offer for ${b.name}. The listed rent applies.`,sideOf(b)==='renter'?'owner':'bookings');save();render();toast('Offer declined.')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-offer-new],[data-offer-counter],[data-offer-accept],[data-offer-decline]');if(!t)return;const d=t.dataset;
  if(d.offerNew)openOffer(d.offerNew,'new');else if(d.offerCounter)openOffer(d.offerCounter,'counter');else if(d.offerAccept)acceptOffer(d.offerAccept);else if(d.offerDecline)declineOffer(d.offerDecline)});

/* ---------- 4. Waitlist & saved-search alerts ----------
   Waitlist: renters ask to be told when a booked or paused space opens up.
   Saved searches: renters save their requirements; when a new listing
   meets all of them, they get a notification. Checked after every update. */
let waitlist=loadObj('sm_waitlist'),searches=loadObj('sm_searches');
const saveWL=()=>{try{localStorage.setItem('sm_waitlist',JSON.stringify(waitlist))}catch(e){}};
const saveSS=()=>{try{localStorage.setItem('sm_searches',JSON.stringify(searches))}catch(e){}};
const onWaitlist=id=>current&&(waitlist[id]||[]).includes(current.id);
function toggleWaitlist(id){const l=waitlist[id]||(waitlist[id]=[]),i=l.indexOf(current.id);if(i>-1)l.splice(i,1);else l.push(current.id);if(!l.length)delete waitlist[id];saveWL();
  const s=spaces.find(x=>x.id==id);if(s&&$('detailModal').classList.contains('show'))openDetail(s);toast(i>-1?'You left the waitlist.':'You\'re on the waitlist. We\'ll notify you when it\'s available.')}
function checkWaitlist(){let ch=false;Object.keys(waitlist).forEach(id=>{const s=spaces.find(x=>x.id==id);if(!s){delete waitlist[id];ch=true;return}if(isListed(s)){waitlist[id].forEach(u=>notify(u,'⏳',`Good news: ${s.name} is available again.`,'explore'));delete waitlist[id];ch=true}});if(ch)saveWL()}
const reqLabel=r=>[r.location,r.business,r.budget?'up to '+money(r.budget):'',r.size?r.size+'+ sq ft':'',...r.fac,r.daily?'by the day':''].filter(Boolean).join(' · ');
const matchesAll=s=>r=>isListed(s)&&!misses(s,r).length;
function saveSearch(){const r=requirements();if(!hasReq(r))return toast('Add at least one requirement first.');const l=searches[current.id]||(searches[current.id]=[]);
  if(l.some(x=>reqLabel(x.req)===reqLabel(r)))return toast('You already saved this search.');if(l.length>=5)return toast('You can save up to 5 searches. Remove one from the Saved page.');
  l.push({id:'s'+Date.now(),req:r,date:Date.now(),seen:spaces.filter(s=>matchesAll(s)(r)).map(s=>s.id)});saveSS();renderSearchChip();renderSaved();toast('Search saved. We\'ll notify you when a new space matches.')}
function checkAlerts(){let ch=false;Object.entries(searches).forEach(([uid,l])=>l.forEach(x=>{spaces.filter(s=>matchesAll(s)(x.req)&&!x.seen.includes(s.id)).forEach(s=>{x.seen.push(s.id);ch=true;notify(uid,'🔎',`New match for “${reqLabel(x.req)}”: ${s.name}, ${money(s.rent)}/month.`,'explore')})}));if(ch)saveSS()}
function renderSearchChip(){const b=$('saveSearchBtn');if(!b)return;const show=current&&current.role==='renter'&&hasReq(requirements());b.hidden=!show;if(!show)return;const done=(searches[current.id]||[]).some(x=>reqLabel(x.req)===reqLabel(requirements()));b.disabled=done;b.textContent=done?'✓ Search saved':'🔔 Save this search'}
function applySearch(x){const r=x.req;$('location').value=r.location||'';$('business').value=r.business||'';$('budget').value=r.budget||'';$('size').value=r.size||'';document.querySelectorAll('.facilities input').forEach(c=>c.checked=r.fac.includes(c.value));$('dailyOnly').checked=!!r.daily;view('explore');render();setTimeout(()=>document.querySelector('.results-head').scrollIntoView({behavior:'smooth'}),100)}
function savedSearchesHtml(){const l=current&&searches[current.id]||[];if(!l.length)return '';return `<div class="ss-box"><div class="ss-head"><b>Saved searches</b><small>We'll notify you when a new space matches all of these.</small></div>${l.map(x=>{const n=spaces.filter(s=>matchesAll(s)(x.req)).length;return `<div class="ss-row"><button type="button" class="ss-apply" data-ss-apply="${x.id}"><span>🔎 ${safe(reqLabel(x.req))}</span><small>${n} matching now</small></button><button type="button" class="ss-del" data-ss-del="${x.id}" aria-label="Delete saved search">×</button></div>`}).join('')}</div>`}
document.addEventListener('click',e=>{const w=e.target.closest('[data-waitlist]');if(w){toggleWaitlist(w.dataset.waitlist);return}
  if(e.target.closest('#saveSearchBtn')){saveSearch();return}
  const a=e.target.closest('[data-ss-apply]');if(a){const x=(searches[current.id]||[]).find(y=>y.id===a.dataset.ssApply);if(x)applySearch(x);return}
  const d=e.target.closest('[data-ss-del]');if(d){searches[current.id]=(searches[current.id]||[]).filter(y=>y.id!==d.dataset.ssDel);saveSS();renderSaved();renderSearchChip();toast('Saved search removed.')}});

/* ---------- 7. Verified owners ----------
   Owners submit their trade licence number and the last 4 digits of
   their NID from My profile. An admin approves or rejects it under
   Admin → Verification. Approved owners get a ✓ Verified badge. */
const isVerified=id=>{const u=userById(id);return !!(u&&u.verify&&u.verify.status==='verified')};
function renderVerify(){const box=$('pfVerify');if(!current||current.role!=='owner'){box.hidden=true;return}box.hidden=false;const v=current.verify||{};
  box.innerHTML=v.status==='verified'?`<div class="vf-state ok"><span>✓</span><div><b>You're a verified owner</b><small>Your listings show a ✓ Verified badge. Approved ${timeAgo(v.decidedAt)}.</small></div></div>`
   :v.status==='pending'?`<div class="vf-state wait"><span>⏳</span><div><b>Verification under review</b><small>Submitted ${timeAgo(v.date)}. We usually review within 1–2 business days.</small></div></div>`
   :`${v.status==='rejected'?`<div class="vf-state bad"><span>✕</span><div><b>Verification not approved</b><small>${safe(v.reason||'Please check your details and try again.')}</small></div></div>`:''}
   <form class="vf-form" id="vfForm" novalidate><div class="pf-form-head"><h2>Get verified</h2><p>Verified owners get a ✓ badge on every listing, so renters trust them faster.</p></div>
   <div class="two"><label class="field">Trade licence number<input name="lic" maxlength="30" placeholder="e.g. TRAD/DNCC/012345/2025" required></label><label class="field">NID last 4 digits<input name="nid" maxlength="4" inputmode="numeric" placeholder="e.g. 4821" required></label></div>
   <label class="vf-check"><input type="checkbox" name="ok"> I confirm these details belong to me and my business.</label>
   <p class="req-err" id="vfErr" role="alert" hidden></p><p class="vf-note">🔒 We only keep the licence number and the last 4 NID digits for this check.</p>
   <div class="pf-actions"><button class="primary" type="submit">Submit for verification</button></div></form>`;
  const f=$('vfForm');if(f)f.onsubmit=e=>{e.preventDefault();const err=$('vfErr'),lic=f.lic.value.trim(),nid=bnDigits(f.nid.value.trim());
    if(lic.length<6)return formErr(err,'Enter your trade licence number.',f.lic,f);if(!/^\d{4}$/.test(nid))return formErr(err,'Enter the last 4 digits of your NID.',f.nid,f);if(!f.ok.checked)return formErr(err,'Please confirm the details are yours.',null,f);
    current.verify={status:'pending',lic,nid,date:Date.now()};saveUsers();users.filter(u=>u.role==='admin').forEach(a=>notify(a.id,'🪪',`${current.name} requested owner verification.`,'admin'));renderProfile();toast('Submitted. We\'ll let you know once it\'s reviewed.')}}
function decideVerify(uid,ok){const u=userById(uid);if(!u||!u.verify)return;
  const done=reason=>{u.verify.status=ok?'verified':'rejected';u.verify.decidedAt=Date.now();u.verify.reason=reason||'';saveUsers();notify(u.id,ok?'✓':'✕',ok?'You\'re now a verified owner. Your listings show a ✓ Verified badge.':`Your verification wasn't approved: ${reason}`,'profile');render();renderAdmin();toast(ok?`${u.name} is verified.`:'Verification rejected.')};
  if(ok)return done();askConfirm({kicker:'REJECT VERIFICATION',title:`Reject ${u.name}'s verification?`,text:'They will be told the licence details could not be confirmed and can submit again.',ok:'Reject',danger:true},()=>done('The licence details could not be confirmed. Please check and submit again.'))}
function verifyPaneHtml(){const l=users.filter(u=>u.verify).sort((a,b)=>(a.verify.status==='pending'?0:1)-(b.verify.status==='pending'?0:1)||b.verify.date-a.verify.date);
  return l.length?l.map(u=>`<article class="rq-card adm-rep ${u.verify.status==='pending'?'is-open':'is-done'}"><div class="ar-top">${avHtml(u,'mini-av')}<b><button type="button" class="name-link" data-user="${u.id}">${safe(u.name)}</button></b>${u.verify.status==='pending'?'<span class="st st-review">Pending</span>':u.verify.status==='verified'?'<span class="st st-accepted">Verified</span>':'<span class="st st-hidden">Rejected</span>'}<small>${timeAgo(u.verify.date)}</small></div>
    <p class="ar-by">Trade licence <b>${safe(u.verify.lic)}</b> · NID ending <b>${safe(u.verify.nid)}</b> · ${spaces.filter(s=>s.ownerId===u.id).length} listings · ${safe(u.email)}</p>
    ${u.verify.status==='pending'?`<div class="rq-actions"><button class="primary sm" type="button" data-vf-ok="${u.id}">Approve</button><button class="outline sm danger-o" type="button" data-vf-no="${u.id}">Reject</button></div>`:''}</article>`).join('')
    :'<div class="rq-empty"><span>🪪</span><b>No verification requests</b><small>Owners can request verification from their profile.</small></div>'}
document.addEventListener('click',e=>{const a=e.target.closest('[data-vf-ok]'),r=e.target.closest('[data-vf-no]');if(a)decideVerify(a.dataset.vfOk,true);if(r)decideVerify(r.dataset.vfNo,false)});

/* ---------- 8. Profile completeness ---------- */
function completeness(u){const items=[['photo','Add a profile photo',!!u.avatar],['phone','Add your phone number',!!u.phone],['bio','Write a short “About you”',!!(u.bio&&u.bio.length>=10)],['business','Add your business name',!!u.business]];
  if(u.role==='owner')items.push(['verify','Get verified',!!(u.verify&&u.verify.status==='verified')]);const done=items.filter(x=>x[2]).length;return {items,pct:Math.round(done/items.length*100)}}
const trusted=u=>u&&u.role!=='admin'&&completeness(u).pct===100;
function renderCompleteness(){const box=$('pfComplete');if(!current||current.role==='admin'){box.hidden=true;return}const {items,pct}=completeness(current);box.hidden=false;
  box.innerHTML=`<div class="pc-head"><b>${pct===100?'★ Profile complete':'Profile strength'}</b><span>${pct}%</span></div><div class="pc-bar"><i style="width:${pct}%"></i></div>${pct<100?`<ul class="pc-list">${items.filter(x=>!x[2]).map(([k,t])=>`<li><button type="button" class="link" data-pc="${k}">＋ ${t}</button></li>`).join('')}</ul><small class="pc-tip">Complete profiles get a ★ badge and more replies.</small>`:'<small class="pc-tip">Your public profile shows a ★ Complete profile badge.</small>'}`}
document.addEventListener('click',e=>{const p=e.target.closest('[data-pc]');if(!p)return;const k=p.dataset.pc;
  if(k==='photo')$('pfPhotoInput').click();else if(k==='verify'){const f=$('vfForm');if(f){f.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>f.lic.focus(),300)}else $('pfVerify').scrollIntoView({behavior:'smooth'})}
  else{const fld=$('pfDetails')[k];fld.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>fld.focus(),300)}});


/* ---------- 9. Pop-up / daily booking calendar ----------
   For short-term use (melas, Eid bazars, weekend stalls, events) owners can
   also rent a space by the day at a daily rate. Renters pick free days on a
   calendar; accepted days are blocked for others, and the space stays listed
   for other dates. A monthly booking blocks the whole calendar. */
const DAILY_SEED={1:700,5:900,6:450};
(function seedDaily(){if(localStorage.getItem('sm_daily_seed'))return;spaces.forEach(s=>{if(DAILY_SEED[s.id]&&s.ownerId==='demo-owner'&&s.dayRate===undefined){s.daily=true;s.dayRate=DAILY_SEED[s.id]}});try{localStorage.setItem('sm_daily_seed','1')}catch(e){}save()})();
const PURPOSES=['Pop-up shop','Mela / fair','Eid bazar','Weekend stall','Event or sampling'];
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromIso=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const shortDay=s=>fromIso(s).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
function dayList(days){const d=days.slice().sort();if(d.length<=3)return d.map(shortDay).join(', ');return `${shortDay(d[0])} – ${shortDay(d[d.length-1])}`}
function dailyMeta(b){return `<span class="day-meta">📅 ${b.days.length} day${b.days.length>1?'s':''}: ${dayList(b.days)}</span><span>💳 ${money(b.total)} total</span>${b.purpose?`<span>🎪 ${safe(b.purpose)}</span>`:''}`}
// Days that can't be picked: accepted day bookings, or everything if booked monthly
function takenDays(s){const t=new Set();bookings.filter(b=>b.spaceId===s.id&&b.type==='daily'&&b.status==='Accepted').forEach(b=>b.days.forEach(d=>t.add(d)));return t}
function myPendingDays(s){const t=new Set();if(current)bookings.filter(b=>b.spaceId===s.id&&b.type==='daily'&&b.status==='Pending'&&b.userId===current.id).forEach(b=>b.days.forEach(d=>t.add(d)));return t}
let cal={month:null,sel:new Set(),space:null};
function initDayPane(s){const p=$('dayPane');if(!p)return;cal={month:new Date(new Date().getFullYear(),new Date().getMonth(),1),sel:new Set(),space:s,ro:p.dataset.ro==='1'};if(cal.ro){p.hidden=false;renderCal()}}
function renderCal(){const s=cal.space,p=$('dayPane');if(!p||!s)return;const taken=takenDays(s),mine=myPendingDays(s),today=iso(new Date()),m=cal.month,first=new Date(m.getFullYear(),m.getMonth(),1),startDow=(first.getDay()+6)%7,dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),maxD=iso(new Date(Date.now()+90*864e5));
  const monthOff=s.available===false;let cells='';for(let i=0;i<startDow;i++)cells+='<span class="cd empty"></span>';
  for(let d=1;d<=dim;d++){const k=iso(new Date(m.getFullYear(),m.getMonth(),d)),dow=(startDow+d-1)%7,past=k<today,far=k>maxD,tk=monthOff||taken.has(k),mp=mine.has(k),sel=cal.sel.has(k),wk=dow===4||dow===5;
    const cls=['cd',past||far?'past':'',tk?'taken':'',mp?'mine':'',sel?'sel':'',wk?'wk':'',k===today?'today':''].filter(Boolean).join(' ');
    const dis=cal.ro||past||far||tk||mp;cells+=`<button type="button" class="${cls}" data-day="${k}" ${dis?'disabled':''} aria-pressed="${sel}" aria-label="${fromIso(k).toDateString()}${tk?', booked':mp?', you requested':''}">${d}</button>`}
  const n=cal.sel.size,total=n*s.dayRate,canPrev=m>new Date(new Date().getFullYear(),new Date().getMonth(),1),canNext=m<new Date(new Date().getFullYear(),new Date().getMonth()+2,1);
  p.innerHTML=`<div class="cal"><div class="cal-head"><button type="button" class="cal-nav" data-cal="-1" ${canPrev?'':'disabled'} aria-label="Previous month">‹</button><b>${m.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button type="button" class="cal-nav" data-cal="1" ${canNext?'':'disabled'} aria-label="Next month">›</button></div>
  <div class="cal-dow">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>`<span class="${i===4||i===5?'wk':''}">${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div>
  <div class="cal-legend"><span><i class="lg-free"></i>Free</span><span><i class="lg-sel"></i>Selected</span><span><i class="lg-taken"></i>Booked</span>${mine.size?'<span><i class="lg-mine"></i>Your request</span>':''}<span><i class="lg-wk"></i>Weekend (Fri–Sat)</span></div></div>
  ${cal.ro?`<p class="cal-ro">${taken.size?`${taken.size} day${taken.size>1?'s':''} booked by renters this period.`:'No days booked yet. Renters pick free days here.'} Daily rate ${money(s.dayRate)}.</p>`
  :`<div class="cal-quick"><span>Quick pick:</span><button type="button" data-quick="weekend">This weekend</button><button type="button" data-quick="nextweekend">Next weekend</button><button type="button" data-quick="week">Next 7 days</button>${n?'<button type="button" data-quick="clear">Clear</button>':''}</div>
  <form id="dayForm" class="req-form day-form" novalidate><div class="day-sum"><div><b>${n?`${n} day${n>1?'s':''} selected`:'Pick the days you need'}</b><small>${n?dayList([...cal.sel]):'Up to 14 days, within the next 3 months.'}</small></div><strong>${money(total)}</strong></div>
  <label>What's it for?<select name="purpose">${PURPOSES.map(x=>`<option>${x}</option>`).join('')}</select></label>
  <label><span>Message to the owner <em class="opt">optional</em></span><textarea name="message" rows="2" maxlength="300" placeholder="e.g. Eid bazar clothing stall, I'll bring my own table and lights."></textarea></label>
  <p class="req-err" role="alert" hidden></p><button class="primary" type="submit" ${n?'':'disabled'}>Request ${n||''} day${n===1?'':'s'}${n?` · ${money(total)}`:''} →</button></form>`}`}
function pickRange(days){const s=cal.space,taken=takenDays(s),mine=myPendingDays(s),today=iso(new Date());cal.sel=new Set(days.filter(k=>k>=today&&!taken.has(k)&&!mine.has(k)&&s.available!==false));if(days.length&&!cal.sel.size)toast('Those days are already booked. Try other dates.');const f=fromIso(days[0]||today);cal.month=new Date(f.getFullYear(),f.getMonth(),1);renderCal()}
function nextFriSat(offset){const d=new Date();d.setHours(0,0,0,0);let add=(5-d.getDay()+7)%7;if(d.getDay()===6)add=-1;d.setDate(d.getDate()+add+offset*7);const fri=new Date(d),sat=new Date(d);sat.setDate(fri.getDate()+1);return [iso(fri),iso(sat)]}
$('detail').addEventListener('click',e=>{const md=e.target.closest('[data-bmode]');if(md){const day=md.dataset.bmode==='day';document.querySelectorAll('[data-bmode]').forEach(b=>{b.classList.toggle('on',b===md);b.setAttribute('aria-selected',String(b===md))});$('dayPane').hidden=!day;$('monthPane').hidden=day;if(day)renderCal();return}
  const dy=e.target.closest('[data-day]');if(dy&&!dy.disabled){const k=dy.dataset.day;if(cal.sel.has(k))cal.sel.delete(k);else{if(cal.sel.size>=14)return toast('You can book up to 14 days in one request.');cal.sel.add(k)}renderCal();return}
  const cn=e.target.closest('[data-cal]');if(cn&&!cn.disabled){cal.month=new Date(cal.month.getFullYear(),cal.month.getMonth()+ +cn.dataset.cal,1);renderCal();return}
  const q=e.target.closest('[data-quick]');if(q){const t=q.dataset.quick;if(t==='clear'){cal.sel.clear();renderCal()}else if(t==='weekend')pickRange(nextFriSat(0));else if(t==='nextweekend')pickRange(nextFriSat(1));else{const a=[];for(let i=1;i<=7;i++)a.push(iso(new Date(Date.now()+i*864e5)));pickRange(a)}}});
$('detail').addEventListener('submit',e=>{if(e.target.id!=='dayForm')return;e.preventDefault();const f=e.target,s=cal.space,err=f.querySelector('.req-err'),days=[...cal.sel].sort(),taken=takenDays(s);
  if(!days.length){err.textContent='Pick at least one day.';err.hidden=false;return}if(days.some(d=>taken.has(d))||s.available===false){err.textContent='Some of those days were just booked. Please pick again.';err.hidden=false;cal.sel.clear();renderCal();return}
  const total=days.length*s.dayRate;bookings.push({id:Date.now(),type:'daily',spaceId:s.id,userId:current.id,renterName:current.name,renterEmail:current.email,name:s.name,location:s.location,rent:s.dayRate,dayRate:s.dayRate,days,total,purpose:f.purpose.value,start:days[0],duration:0,message:f.message.value.trim(),status:'Pending',date:new Date().toISOString()});
  notify(s.ownerId,'📅',`${current.name} requested ${days.length} day${days.length>1?'s':''} at ${s.name} (${dayList(days)}).`,'owner');
  if(!save()){bookings.pop();err.textContent='Could not save. Browser storage may be full.';err.hidden=false;return}
  render();cal.sel.clear();renderCal();toast(`Request sent for ${days.length} day${days.length>1?'s':''}. The owner will reply soon.`)});


/* ---------- 10. Move-in cost calculator ----------
   "How much do I pay in the first month?" = first month's rent + advance
   (N months) + security deposit + estimated electricity and water.
   Owners set their terms on the listing; if they haven't, typical Dhaka
   values are shown and labelled as estimates. Renters can adjust them. */
const TYP={advance:2,depositMonths:1,elec:s=>Math.round(s.size*6/50)*50||500,water:s=>s.facilities.includes('Water')?300:0};
function costTerms(s){return {advance:s.advance??TYP.advance,deposit:s.deposit??Math.round(s.rent*TYP.depositMonths),elec:s.elec??(s.facilities.includes('Electricity')?TYP.elec(s):0),water:s.water??TYP.water(s),set:s.advance!=null||s.deposit!=null||s.elec!=null||s.water!=null}}
function costBox(s){const t=costTerms(s);return `<div class="cost-box" data-cost="${s.id}"><div class="cb-head"><div><b>🧮 Move-in cost</b><small>${t.set?'Based on the owner\'s terms. Adjust to plan your budget.':'Owner hasn\'t set terms yet, so typical Dhaka values are shown.'}</small></div><strong class="cb-total"></strong></div>
  <div class="cb-rows"><div class="cb-row"><span>First month's rent</span><b>${money(s.rent)}</b></div>
  <div class="cb-row"><span>Advance <select class="cb-in" data-k="advance" aria-label="Advance months">${[0,1,2,3,4,5,6].map(n=>`<option value="${n}" ${n===t.advance?'selected':''}>${n} month${n===1?'':'s'}</option>`).join('')}</select></span><b data-v="advance"></b></div>
  <div class="cb-row"><span>Security deposit <em>refundable</em></span><span class="cb-money">৳<input class="cb-in" data-k="deposit" type="number" min="0" step="500" value="${t.deposit}" aria-label="Security deposit"></span></div>
  <div class="cb-row"><span>Electricity <em>estimate / month</em></span><span class="cb-money">৳<input class="cb-in" data-k="elec" type="number" min="0" step="50" value="${t.elec}" aria-label="Electricity estimate"></span></div>
  <div class="cb-row"><span>Water <em>estimate / month</em></span><span class="cb-money">৳<input class="cb-in" data-k="water" type="number" min="0" step="50" value="${t.water}" aria-label="Water estimate"></span></div></div>
  <div class="cb-foot"><span>After that, about <b class="cb-monthly"></b> a month</span><small>Advance is usually adjusted against later rent; the deposit is returned when you leave.</small></div></div>`}
function calcCost(box){const s=spaces.find(x=>x.id==box.dataset.cost);if(!s)return;const v=k=>Math.max(0,+(box.querySelector(`[data-k="${k}"]`).value)||0);
  const adv=v('advance')*s.rent,total=s.rent+adv+v('deposit')+v('elec')+v('water'),monthly=s.rent+v('elec')+v('water');
  box.querySelector('[data-v="advance"]').textContent=money(adv);box.querySelector('.cb-total').textContent=money(total);box.querySelector('.cb-monthly').textContent=money(monthly)}
$('detail').addEventListener('input',e=>{const b=e.target.closest('.cost-box');if(b)calcCost(b)});
$('detail').addEventListener('change',e=>{const b=e.target.closest('.cost-box');if(b)calcCost(b)});
new MutationObserver(()=>document.querySelectorAll('#detail .cost-box').forEach(b=>{if(!b.dataset.done){b.dataset.done=1;calcCost(b)}})).observe($('detail'),{childList:true,subtree:true});
function s0ok(f){const bad=[['deposit','Security deposit'],['elec','Electricity estimate'],['water','Water estimate']].find(([k])=>f[k].value!==''&&+f[k].value<0);if(bad){lfErr(`${bad[1]} can't be negative.`);f[bad[0]].focus();return false}return true}

/* ---------- 11. Events & occasion posts ----------
   Owners post a space for a fixed period around an occasion (Pohela
   Boishakh mela, winter pitha festival, book fair, Eid bazar, weekend
   market…) with dates, daily hours, a price per stall and the number of
   stalls. Renters apply for one or more stalls; accepted applications
   fill the stalls, and the event shows as full when none are left. */
const OCCASIONS={'Pohela Boishakh mela':'🎉','Eid bazar':'🌙','Winter pitha festival':'🍥','Book fair':'📚','Wedding season':'💍','Weekend market':'🛍','Food festival':'🍢','Other event':'🎪'};
let events=load('sm_events',[]);
const saveEvents=()=>{try{localStorage.setItem('sm_events',JSON.stringify(events));return true}catch(e){return false}};
(function seedEvents(){if(localStorage.getItem('sm_events_seed'))return;const d=n=>iso(new Date(Date.now()+n*864e5));
  events.push({id:'e1',ownerId:'demo-owner',ownerName:'Demo Owner',title:'Winter Pitha Utsab',occasion:'Winter pitha festival',location:'Uttara',address:'Sector 7 park road, beside the community field',start:d(15),end:d(18),open:'15:00',close:'22:00',price:6000,slots:8,deadline:d(10),desc:'Evening pitha and snacks festival with live music. Each stall is 8×8 ft with a table, one light point and shared water. Ideal for home bakers and food startups.',created:Date.now()},
    {id:'e2',ownerId:'demo-owner',ownerName:'Demo Owner',title:'Pohela Boishakh Mela 1434',occasion:'Pohela Boishakh mela',location:'Dhanmondi',address:'Road 8, open ground near the lake',start:'2027-04-13',end:'2027-04-14',open:'09:00',close:'20:00',price:4500,slots:20,deadline:'2027-04-05',desc:'Two-day Bangla New Year mela. Stalls for crafts, clothing, sweets and street food. Security and cleaning included; bring your own decoration.',created:Date.now()});
  saveEvents();try{localStorage.setItem('sm_events_seed','1')}catch(e){}})();
let evFilter='all',evEditId=null;
const myEvents=()=>current?events.filter(e=>e.ownerId===current.id):[];
const filled=e=>bookings.filter(b=>b.type==='event'&&b.eventId===e.id&&b.status==='Accepted').reduce((a,b)=>a+b.slots,0);
const left=e=>Math.max(0,e.slots-filled(e));
const evState=e=>{const t=iso(new Date());return e.closed?'Closed':e.end<t?'Ended':left(e)===0?'Full':e.deadline&&e.deadline<t?'Applications closed':'Open'};
const fmtRange=e=>e.start===e.end?shortDay(e.start):`${shortDay(e.start)} – ${shortDay(e.end)}`;
const fmtTime=t=>{const [h,m]=t.split(':').map(Number);return `${(h%12)||12}${m?':'+String(m).padStart(2,'0'):''}${h<12?'am':'pm'}`};
const evDays=e=>Math.round((fromIso(e.end)-fromIso(e.start))/864e5)+1;
function startsIn(e){const n=Math.round((fromIso(e.start)-fromIso(iso(new Date())))/864e5);return n>1?`Starts in ${n} days`:n===1?'Starts tomorrow':n===0?'Starts today':fromIso(e.end)>=fromIso(iso(new Date()))?'Happening now':'Ended'}
function eventMeta(b){const e=events.find(x=>x.id===b.eventId);return e?`<span class="day-meta">🎪 ${fmtRange(e)} · ${fmtTime(e.open)}–${fmtTime(e.close)}</span><span>🧾 ${b.slots} stall${b.slots>1?'s':''} · ${money(b.total)}</span>${b.business?`<span>🏷 ${safe(b.business)}</span>`:''}`:'<span>Event removed</span>'}
function evCard(e,i){const st=evState(e),l=left(e),pct=Math.round(filled(e)/e.slots*100),mine=current&&e.ownerId===current.id,applied=current&&bookings.some(b=>b.type==='event'&&b.eventId===e.id&&b.userId===current.id&&b.status!=='Cancelled'&&b.status!=='Declined');
  return `<article class="ev-card st-${st.split(' ')[0].toLowerCase()}" data-ev="${e.id}" style="--i:${Math.min(i,8)}" tabindex="0"><div class="ev-cover oc-${Object.keys(OCCASIONS).indexOf(e.occasion)}"><span class="ev-emoji">${OCCASIONS[e.occasion]||'🎪'}</span><span class="ev-oc">${safe(e.occasion)}</span><span class="ev-when">${st==='Open'?startsIn(e):st}</span></div>
  <div class="ev-body"><h3>${safe(e.title)}</h3><p class="loc">⌖ ${safe(e.location)} · ${fmtRange(e)} · ${fmtTime(e.open)}–${fmtTime(e.close)}</p>
  <div class="ev-slots"><div class="ev-bar"><i style="width:${pct}%"></i></div><small>${st==='Full'?'All stalls booked':`${l} of ${e.slots} stalls left`}</small></div>
  <div class="price-row"><div class="price">${money(e.price)} <small>/ stall · ${evDays(e)} day${evDays(e)>1?'s':''}</small></div><span>${mine?'Your event':applied?'✓ Applied':'View →'}</span></div></div></article>`}
function renderEvents(){const box=$('evGrid');if(!box)return;const t=iso(new Date());let list=events.filter(e=>e.end>=t||(current&&e.ownerId===current.id));if(evFilter!=='all')list=list.filter(e=>e.occasion===evFilter);list.sort((a,b)=>a.start.localeCompare(b.start));
  $('evChips').innerHTML=['all',...Object.keys(OCCASIONS).filter(o=>events.some(e=>e.occasion===o))].map(o=>`<button type="button" class="${evFilter===o?'on':''}" data-evf="${safe(o)}">${o==='all'?'All events':OCCASIONS[o]+' '+safe(o)}</button>`).join('');
  $('evPost').hidden=!(current&&current.role==='owner');
  box.innerHTML=list.length?list.map(evCard).join(''):`<div class="empty-res"><div class="er-icon">🎪</div><h3>No upcoming events${evFilter!=='all'?' for this occasion':''}</h3><p>${current&&current.role==='owner'?'Post your space for a mela, fair or festival and let renters apply for stalls.':'Owners post spaces for melas, fairs and festivals here. Check back soon.'}</p>${current&&current.role==='owner'?'<div class="er-actions"><button class="primary" type="button" data-ev-new>+ Post an event</button></div>':''}</div>`}
function openEvent(id){const e=events.find(x=>x.id===id);if(!e)return;const st=evState(e),l=left(e),mine=current&&e.ownerId===current.id,apps=bookings.filter(b=>b.type==='event'&&b.eventId===e.id),myApp=current&&apps.find(b=>b.userId===current.id&&b.status!=='Cancelled');
  let act='';
  if(mine)act=`<div class="ev-own"><div class="ev-own-stats"><div><b>${apps.filter(b=>b.status==='Pending').length}</b><small>New applications</small></div><div><b>${filled(e)}/${e.slots}</b><small>Stalls filled</small></div><div><b>${money(filled(e)*e.price)}</b><small>Confirmed income</small></div></div><div class="req-actions"><button class="outline" type="button" data-go="owner" data-close="eventModal">Review applications</button><button class="outline" type="button" data-ev-edit="${e.id}">Edit</button>${e.closed?`<button class="primary" type="button" data-ev-reopen="${e.id}">Reopen</button>`:`<button class="outline danger-o" type="button" data-ev-close="${e.id}">Close applications</button>`}</div></div>`;
  else if(!current||current.role!=='renter')act='<p class="req-note"><span>ℹ️</span><div>Log in as a renter to apply for a stall.</div></p>';
  else if(myApp)act=`<div class="req-note ${myApp.status==='Accepted'?'ok':''}"><span>${myApp.status==='Accepted'?'🎉':'⏳'}</span><div><b>${myApp.status==='Accepted'?`You have ${myApp.slots} stall${myApp.slots>1?'s':''} at this event.`:myApp.status==='Declined'?'Your application was declined.':'Your application was sent.'}</b><br>${myApp.status==='Pending'?'The organiser will reply soon. Track it in My bookings.':myApp.status==='Accepted'?`Total ${money(myApp.total)}. See details in My bookings.`:safe(myApp.note||'')}<br><button class="link" type="button" data-go="bookings" data-close="eventModal">Open My bookings →</button></div></div>`;
  else if(st!=='Open')act=`<p class="req-note"><span>🔒</span><div>${st==='Full'?'All stalls are booked.':st==='Ended'?'This event has ended.':'Applications are closed for this event.'}</div></p>`;
  else act=`<form id="evApply" class="req-form" novalidate><h3>Apply for a stall</h3><div class="two"><label>Stalls<select name="slots">${Array.from({length:Math.min(3,l)},(_,i)=>`<option value="${i+1}">${i+1} stall${i?'s':''} · ${money(e.price*(i+1))}</option>`).join('')}</select></label><label>What will you sell?<input name="business" maxlength="60" placeholder="e.g. Handmade pitha, clothing"></label></div><label><span>Message to the organiser <em class="opt">optional</em></span><textarea name="message" rows="2" maxlength="300" placeholder="Anything they should know, e.g. you need an extra light point."></textarea></label><p class="req-err" role="alert" hidden></p><button class="primary" type="submit">Send application →</button></form>`;
  $('evBody').innerHTML=`<div class="ev-cover big oc-${Object.keys(OCCASIONS).indexOf(e.occasion)}"><span class="ev-emoji">${OCCASIONS[e.occasion]||'🎪'}</span><span class="ev-oc">${safe(e.occasion)}</span><span class="ev-when">${st==='Open'?startsIn(e):st}</span></div>
  <h2 id="evTitle">${safe(e.title)}</h2><p class="ev-by">Organised by <button type="button" class="name-link owner-chip" data-user="${e.ownerId}">${avHtml(userById(e.ownerId)||{name:e.ownerName},'mini-av')}${safe(e.ownerName)}</button>${isVerified(e.ownerId)?' <span class="vbadge">✓ Verified</span>':''}</p>
  <div class="ev-facts"><div><small>Dates</small><b>${fmtRange(e)}</b><em>${evDays(e)} day${evDays(e)>1?'s':''}</em></div><div><small>Hours</small><b>${fmtTime(e.open)} – ${fmtTime(e.close)}</b><em>every day</em></div><div><small>Price</small><b>${money(e.price)}</b><em>per stall, whole event</em></div><div><small>Stalls</small><b>${l} left</b><em>of ${e.slots}</em></div></div>
  <p class="ev-addr">⌖ <b>${safe(e.location)}</b>${e.address?` · ${safe(e.address)}`:''}</p>${e.deadline?`<p class="ev-dl">⏰ Apply by <b>${shortDay(e.deadline)}</b></p>`:''}<p class="ev-desc">${safe(e.desc)}</p>${act}`;
  $('eventModal').dataset.cur=e.id;$('eventModal').classList.add('show')}
$('evBody').addEventListener('submit',e=>{if(e.target.id!=='evApply')return;e.preventDefault();const f=e.target,ev=events.find(x=>x.id===$('eventModal').dataset.cur),err=f.querySelector('.req-err'),n=+f.slots.value;
  if(evState(ev)!=='Open'||n>left(ev)){err.textContent='Sorry, there are not enough stalls left.';err.hidden=false;return}
  if(f.business.value.trim().length<3){err.textContent='Tell the organiser what you will sell (at least 3 characters).';err.hidden=false;f.business.focus();return}
  bookings.push({id:Date.now(),type:'event',eventId:ev.id,spaceId:null,userId:current.id,renterName:current.name,renterEmail:current.email,name:ev.title,location:ev.location,rent:ev.price,slots:n,total:n*ev.price,business:f.business.value.trim(),message:f.message.value.trim(),start:ev.start,duration:0,status:'Pending',date:new Date().toISOString()});
  if(!save()){bookings.pop();err.textContent='Could not save. Browser storage may be full.';err.hidden=false;return}
  notify(ev.ownerId,'🎪',`${current.name} applied for ${n} stall${n>1?'s':''} at ${ev.title}.`,'owner');render();openEvent(ev.id);toast('Application sent. The organiser will reply soon.')});
function acceptEventApp(b){const ev=events.find(x=>x.id===b.eventId);if(!ev)return toast('This event no longer exists.');if(b.slots>left(ev))return toast(`Only ${left(ev)} stall${left(ev)===1?'':'s'} left. Decline this application or add stalls to the event.`);
  askConfirm({kicker:'ACCEPT APPLICATION',title:`Give ${b.renterName} ${b.slots} stall${b.slots>1?'s':''}?`,text:`${left(ev)-b.slots} of ${ev.slots} stalls will be left at ${ev.title}.`,ok:'Accept application',note:true},note=>{
    const now=new Date().toISOString();b.status='Accepted';b.decidedAt=now;b.note=note;b.unseen=true;notify(b.userId,'🎉',`You got ${b.slots} stall${b.slots>1?'s':''} at ${ev.title}.`,'bookings');
    if(left(ev)===0)bookings.filter(x=>x.type==='event'&&x.eventId===ev.id&&x.status==='Pending').forEach(o=>{o.status='Declined';o.decidedAt=now;o.note='All stalls at this event are now booked.';o.unseen=true;notify(o.userId,'✕',`${ev.title} is now full.`,'bookings')});
    save();render();toast(left(ev)?`Accepted. ${left(ev)} stall${left(ev)>1?'s':''} left.`:'Accepted. The event is now full.')})}
function renderMyEvents(){const box=$('myEvents');if(!box)return;if(!current||current.role!=='owner'){box.hidden=true;return}const l=myEvents().sort((a,b)=>a.start.localeCompare(b.start));box.hidden=false;
  box.innerHTML=`<div class="me-head"><div><h2>Your events</h2><p>Post your space for a mela, festival or fair and rent it stall by stall.</p></div><button class="primary sm" type="button" data-ev-new>+ Post an event</button></div>${l.length?`<div class="me-list">${l.map(e=>{const p=bookings.filter(b=>b.type==='event'&&b.eventId===e.id&&b.status==='Pending').length,st=evState(e);return `<button type="button" class="me-row" data-ev="${e.id}"><span class="me-ic oc-${Object.keys(OCCASIONS).indexOf(e.occasion)}">${OCCASIONS[e.occasion]||'🎪'}</span><span class="me-t"><b>${safe(e.title)}</b><small>${fmtRange(e)} · ${safe(e.location)} · ${filled(e)}/${e.slots} stalls filled</small></span>${p?`<span class="st st-pending">${p} new</span>`:''}<span class="st ${st==='Open'?'st-accepted':st==='Full'?'st-booked':'st-cancelled'}">${st}</span></button>`}).join('')}</div>`:'<p class="an-empty">No events yet.</p>'}`}
function openEvForm(id){const e=id?events.find(x=>x.id===id):null,f=$('evForm');f.reset();evEditId=e?e.id:null;$('evFormTitle').textContent=e?'Edit event':'Post an event';$('evErr').hidden=true;
  f.occasion.innerHTML=Object.keys(OCCASIONS).map(o=>`<option>${o}</option>`).join('');f.start.min=f.end.min=f.deadline.min=iso(new Date());
  if(e){['title','occasion','location','address','start','end','open','close','price','slots','deadline'].forEach(k=>f[k].value=e[k]??'');f.desc.value=e.desc||''}else{f.open.value='10:00';f.close.value='21:00';f.start.value=iso(new Date(Date.now()+14*864e5));f.end.value=iso(new Date(Date.now()+16*864e5));f.deadline.value=iso(new Date(Date.now()+10*864e5))}
  $('eventModal').classList.remove('show');$('evFormModal').classList.add('show');setTimeout(()=>f.title.focus(),60)}
$('evForm').onsubmit=e=>{e.preventDefault();const f=e.target,err=$('evErr'),t=iso(new Date()),v=k=>f[k].value.trim(),fail=(m,k)=>{err.textContent=m;err.hidden=false;if(k)f[k].focus()};
  if(v('title').length<5)return fail('Give the event a title (at least 5 characters).','title');if(!v('location'))return fail('Choose the area.','location');
  if(!v('start')||(!evEditId&&v('start')<t))return fail('Choose a start date from today onward.','start');if(!v('end')||v('end')<v('start'))return fail('The end date must be on or after the start date.','end');
  if((fromIso(v('end'))-fromIso(v('start')))/864e5>30)return fail('An event can run for up to 31 days.','end');if(!v('open')||!v('close')||v('close')<=v('open'))return fail('Closing time must be after opening time.','close');
  if(!(+v('price')>=100))return fail('Enter a price per stall (at least ৳100).','price');const ex=evEditId?filled(events.find(x=>x.id===evEditId)):0;if(!(+v('slots')>=1&&+v('slots')<=200)||+v('slots')<ex)return fail(ex?`Stalls must be between ${ex} (already booked) and 200.`:'Enter between 1 and 200 stalls.','slots');
  if(v('deadline')&&v('deadline')>v('start'))return fail('The application deadline must be on or before the start date.','deadline');if(v('desc').length<20)return fail('Describe the event and what each stall includes (at least 20 characters).','desc');
  const data={title:v('title'),occasion:f.occasion.value,location:f.location.value,address:v('address'),start:v('start'),end:v('end'),open:v('open'),close:v('close'),price:Math.round(+v('price')),slots:Math.round(+v('slots')),deadline:v('deadline'),desc:v('desc')};
  let ev;if(evEditId){ev=events.find(x=>x.id===evEditId);Object.assign(ev,data)}else{ev={id:'e'+Date.now(),ownerId:current.id,ownerName:current.name,created:Date.now(),...data};events.push(ev)}
  if(!saveEvents())return fail('Could not save. Browser storage may be full.');$('evFormModal').classList.remove('show');render();renderEvents();toast(evEditId?'Event updated.':'Event posted. Renters can now apply for stalls.');openEvent(ev.id)};
document.addEventListener('click',e=>{const t=e.target;const c=t.closest('[data-ev]');if(c&&!t.closest('[data-user]')){openEvent(c.dataset.ev);return}
  if(t.closest('[data-ev-new]')){openEvForm();return}const ed=t.closest('[data-ev-edit]');if(ed){openEvForm(ed.dataset.evEdit);return}
  const cl=t.closest('[data-ev-close]');if(cl){const ev=events.find(x=>x.id===cl.dataset.evClose);ev.closed=true;saveEvents();render();openEvent(ev.id);toast('Applications closed.');return}
  const ro=t.closest('[data-ev-reopen]');if(ro){const ev=events.find(x=>x.id===ro.dataset.evReopen);ev.closed=false;saveEvents();render();openEvent(ev.id);toast('Applications reopened.');return}
  const fl=t.closest('[data-evf]');if(fl){evFilter=fl.dataset.evf;renderEvents()}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.ev-card')){e.preventDefault();openEvent(e.target.dataset.ev)}});


/* ---------- Fresh search when you come back ----------
   Leaving Explore (another page, the home page, or logging out) clears the
   smart-search box, the "Understood" note and all filters, so returning to
   Explore starts a new search. Preferences such as "Exact matches only",
   sort order and list/map view are kept. Saved searches are unaffected. */
function resetSearch(){const inp=$('nlInput');if(!inp)return;const had=inp.value||hasReq(requirements());
  inp.value='';$('nlResult').hidden=true;['location','business','budget','size'].forEach(id=>$(id).value='');document.querySelectorAll('.facilities input').forEach(c=>c.checked=false);
  if(had){req=requirements();try{render()}catch(e){}}}


/* ---------- Landing: working hero search + live event tickets ----------
   The hero box is a real search: what the visitor types is run through the
   smart search after they log in (or straight away if already logged in).
   The ticket stack in "Pop-ups & events" is drawn from the real events. */
const lpQ=$('lpQ');
lpQ.addEventListener('focus',()=>$('lpSearch').classList.add('typing'));
lpQ.addEventListener('blur',()=>{if(!lpQ.value)$('lpSearch').classList.remove('typing')});
$('lpSearch').onsubmit=e=>{e.preventDefault();const q=lpQ.value.trim()||$('typed').textContent.trim();
  if(current){go('#/app');view('explore');setTimeout(()=>{$('nlInput').value=q;runSmartSearch(q)},120);return}
  try{sessionStorage.setItem('sm_pending_q',q)}catch(err){}go('#/login');setTimeout(()=>toast('Log in or create a free account to see your matches.'),150)};
function runPendingQuery(){let q=null;try{q=sessionStorage.getItem('sm_pending_q');sessionStorage.removeItem('sm_pending_q')}catch(e){}if(!q||!current)return false;view('explore');setTimeout(()=>{$('nlInput').value=q;runSmartSearch(q)},250);return true}
function renderTickets(){const box=$('lpTickets');if(!box)return;const t=iso(new Date()),l=events.filter(e=>e.end>=t&&!e.closed).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,3);
  box.innerHTML=l.map((e,i)=>`<div class="lp-ticket oc-${Object.keys(OCCASIONS).indexOf(e.occasion)}" style="--r:${[-4,3,-1][i]}deg;--d:${i}"><div class="lt-main"><span class="lt-emoji">${OCCASIONS[e.occasion]||'🎪'}</span><div><small>${safe(e.occasion)}</small><b>${safe(e.title)}</b><em>⌖ ${safe(e.location)} · ${fmtRange(e)}</em></div></div><div class="lt-stub"><b>${money(e.price)}</b><small>per stall</small><em>${left(e)} left</em></div></div>`).join('')}
renderTickets();
document.addEventListener('click',e=>{if(e.target.closest('[data-pop-go]')){if(current){go('#/app');setTimeout(()=>view('events'),80)}else{try{sessionStorage.setItem('sm_pending_view','events')}catch(err){}go('#/signup')}}});

/* ---------- 2a. Exact-match filter ----------
   Off (default): every space is shown, ranked by match score,
   with problems flagged on the card.
   On: only spaces that meet every requirement are shown.
   Each requirement appears as a chip that can be removed on its own. */
let strictOn=localStorage.getItem('sm_strict')==='1';
// Requirements a space does not meet (used by the exact-match filter)
function misses(s,r){const o=[];if(r.daily&&!s.daily)o.push('daily');if(r.location&&s.location!==r.location)o.push('location');if(r.business&&s.business!==r.business)o.push('business');if(r.budget&&s.rent>r.budget)o.push('budget');if(r.size&&s.size<r.size)o.push('size');r.fac.forEach(f=>{if(!s.facilities.includes(f))o.push(f)});return o}
function chipList(r){const c=[];if(r.daily)c.push(['daily','📅 By the day']);if(r.location)c.push(['location','⌖ '+r.location]);if(r.business)c.push(['business',r.business]);if(r.budget)c.push(['budget','Up to '+money(r.budget)]);if(r.size)c.push(['size',r.size+'+ sq ft']);r.fac.forEach(f=>c.push(['fac:'+f,f]));return c}
function renderChips(r){const box=$('activeFilters'),c=chipList(r);box.hidden=!c.length;if(!c.length)return;
  box.innerHTML=`<span class="af-label">${strictOn?'Showing exact matches for':'Ranking by'}</span>${c.map(([k,l])=>`<button type="button" class="af-chip" data-clear-filter="${k}" aria-label="Remove ${safe(l)}">${safe(l)}<i aria-hidden="true">×</i></button>`).join('')}<button type="button" class="link af-clear" data-clear-filter="all">Clear all</button>`}
function clearFilter(k){if(k==='all'){['location','business','budget','size'].forEach(id=>$(id).value='');document.querySelectorAll('.facilities input').forEach(x=>x.checked=false)}
  else if(k.startsWith('fac:')){const x=document.querySelector(`.facilities input[value="${k.slice(4)}"]`);if(x)x.checked=false}
  else if(k==='daily')$('dailyOnly').checked=false;else $(k).value='';$('nlResult').hidden=true;render()}
function setStrict(on){strictOn=on;try{localStorage.setItem('sm_strict',on?'1':'0')}catch(e){}const t=$('strictToggle');t.setAttribute('aria-checked',on);t.classList.toggle('on',on)}
setStrict(strictOn);
$('strictToggle').onclick=()=>{setStrict(!strictOn);render();if(!hasReq(requirements()))toast(strictOn?'Exact matching is on. Add requirements above to filter spaces.':'Exact matching is off.')};
document.addEventListener('click',e=>{const c=e.target.closest('[data-clear-filter]');if(c){clearFilter(c.dataset.clearFilter);return}if(e.target.closest('#erShowAll')){setStrict(false);render()}});


/* ---------- 2e. Smart search (natural language) ----------
   Turns a sentence in English, Banglish or Bangla into filters, e.g.
   "Mirpur e 12 hajar er moddhe dokan, pani lagbe"
   → Mirpur · Retail Shop · up to ৳12,000 · Water.
   Rule-based keyword and number parsing, no external AI service. */
const NL={
  location:{Uttara:['uttara','uttora','উত্তরা'],Mirpur:['mirpur','মিরপুর'],Dhanmondi:['dhanmondi','dhanmandi','dhanmondhi','ধানমন্ডি','ধানমণ্ডি'],Banani:['banani','বনানী'],Mohammadpur:['mohammadpur','mohammodpur','muhammadpur','মোহাম্মদপুর','মোহাম্মাদপুর']},
  // Areas with no listings yet: recognised so we can say so
  otherAreas:{Gulshan:['gulshan','গুলশান'],Bashundhara:['bashundhara','বসুন্ধরা'],Motijheel:['motijheel','মতিঝিল'],Badda:['badda','বাড্ডা'],Farmgate:['farmgate','ফার্মগেট'],'Old Dhaka':['old dhaka','puran dhaka','পুরান ঢাকা']},
  business:{'Food Stall':['food','stall','tea','cha ','snack','fuchka','restaurant','cafe','khabar','hotel','খাবার','চা','স্টল','রেস্টুরেন্ট'],
    'Salon':['salon','saloon','parlour','parlor','barber','beauty','সেলুন','পার্লার'],
    'Office':['office','workspace','work space','অফিস'],
    'Kiosk':['kiosk','counter','booth','কিয়স্ক','কাউন্টার'],
    'Retail Shop':['retail','shop','dokan','dokaan','store','boutique','clothing','grocery','দোকান','শপ']},
  fac:{Electricity:['electric','current','bidyut','biddut','power','বিদ্যুৎ','বিদ্যুত','কারেন্ট'],Water:['water','pani','পানি'],Parking:['parking','car park','পার্কিং'],Washroom:['washroom','toilet','bathroom','wc','restroom','টয়লেট','ওয়াশরুম','বাথরুম']}};
const bnDigits=s=>s.replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d));
const findKey=(map,t)=>Object.keys(map).find(k=>map[k].some(w=>t.includes(w)));
function parseQuery(raw){let t=' '+bnDigits(raw.toLowerCase()).replace(/(\d),(?=\d)/g,'$1').replace(/[,،।!?]/g,' ').replace(/৳|tk\.?|taka|টাকা/g,' ৳ ').replace(/\s+/g,' ')+' ';
  const out={location:'',business:'',budget:0,size:0,fac:[],unknownArea:''};
  // Size first, so its number isn't read as rent
  const sz=t.match(/(\d+(?:\.\d+)?)\s*(?:sq\.?\s*ft|sqft|sft|square\s*f(?:ee|oo)?t|sq\s*feet|ft2|বর্গফুট|স্কয়ার\s*ফিট|স্কয়ার ফুট)/);
  if(sz){out.size=Math.round(+sz[1]);t=t.replace(sz[0],' ')}
  // Rent: 15k, 15 hajar, 15 thousand, 1.5 lakh, 15000, ৳15,000
  const num=String.raw`(\d+(?:\.\d+)?)\s*(k|hajar|hazar|thousand|হাজার|lakh|lac|লাখ)?`;
  let best=null;for(const m of t.matchAll(new RegExp(num,'g'))){let v=+m[1],u=m[2]||'';if(/lakh|lac|লাখ/.test(u))v*=100000;else if(u)v*=1000;if(v>=1000&&v<=1000000&&(!best||v>best))best=v}
  if(best)out.budget=Math.round(best);
  out.location=findKey(NL.location,t)||'';if(!out.location)out.unknownArea=findKey(NL.otherAreas,t)||'';
  out.business=findKey(NL.business,t)||'';
  out.fac=Object.keys(NL.fac).filter(k=>NL.fac[k].some(w=>t.includes(w)));
  out.daily=['pop-up','popup','pop up','daily','per day','by the day','mela','fair','eid','weekend','event','din hishebe','দিন','মেলা','ঈদ','উইকেন্ড'].some(w=>t.includes(w));
  return out}
function runSmartSearch(q){q=q.trim();const box=$('nlResult');if(!q){box.hidden=true;return}
  const p=parseQuery(q),got=[];
  ['location','business','budget','size'].forEach(id=>$(id).value='');document.querySelectorAll('.facilities input').forEach(x=>x.checked=p.fac.includes(x.value));
  if(p.location){$('location').value=p.location;got.push('⌖ '+p.location)}
  if(p.business){$('business').value=p.business;got.push(p.business)}
  if(p.budget){$('budget').value=p.budget;got.push('Up to '+money(p.budget))}
  if(p.size){$('size').value=p.size;got.push(p.size+'+ sq ft')}
  p.fac.forEach(f=>got.push(f));$('dailyOnly').checked=p.daily;if(p.daily)got.push('📅 By the day');
  withSkeleton(render);
  const area=p.unknownArea?`<p class="nl-warn">There are no listings in ${p.unknownArea} yet, so all areas are shown.</p>`:'';
  box.hidden=false;box.classList.toggle('none',!got.length);
  box.innerHTML=got.length?`<span class="nl-ok">✓ Understood</span>${got.map(g=>`<span class="nl-tag">${safe(g)}</span>`).join('')}${area}`
    :`<span class="nl-miss">Couldn't pick out any requirements.</span> Try naming an area, a business type, a budget or facilities, e.g. “salon in Banani under 15k”.${area}`;
  if(got.length)setTimeout(()=>document.querySelector('.results-head').scrollIntoView({behavior:'smooth',block:'start'}),250)}
$('nlForm').onsubmit=e=>{e.preventDefault();runSmartSearch($('nlInput').value)};
document.querySelectorAll('[data-nl]').forEach(b=>b.onclick=()=>{$('nlInput').value=b.dataset.nl;runSmartSearch(b.dataset.nl)});
// Editing filters by hand clears the "Understood" note
document.querySelectorAll('#search .filters select,#search .filters input,.facilities input').forEach(x=>x.addEventListener('change',()=>{$('nlResult').hidden=true}));


/* ---------- 2f. Report a listing ----------
   Any logged-in user except the owner can report a listing from its
   details window (wrong price, already rented, misleading photos, scam…).
   One report per person per listing. Reports are saved in sm_reports
   with status "Open" for the admin panel to review. Owners see an
   "Under review" label, but not who reported it. */
const REPORT_REASONS=[
  ['inaccurate','Wrong price or details','Rent, size or facilities differ from the listing.'],
  ['unavailable','Already rented or unavailable','The space is no longer on the market.'],
  ['photos','Misleading photos','Photos don\'t show the real space.'],
  ['scam','Suspected scam','Asked for advance payment, fake owner, or similar.'],
  ['inappropriate','Inappropriate content','Offensive, illegal or unrelated listing.'],
  ['other','Something else','Tell us what\'s wrong below.']];
let reports=load('sm_reports',[]);
const saveReports=()=>{try{localStorage.setItem('sm_reports',JSON.stringify(reports));return true}catch(e){return false}};
const openReports=id=>reports.filter(r=>r.spaceId===id&&r.status==='Open').length;
const myReport=id=>current&&reports.find(r=>r.spaceId===id&&r.reporterId===current.id);
function reportRow(s){if(!current||s.ownerId===current.id||current.role==='admin')return '';const r=myReport(s.id);
  return r?`<div class="report-row done"><span>⚑</span>You reported this listing ${timeAgo(r.date)} (${r.ref}). ${r.status==='Open'?'Our team is reviewing it.':'This report has been reviewed.'}</div>`
    :`<div class="report-row"><button class="link report-link" type="button" data-report="${s.id}">⚑ Report this listing</button></div>`}
function openReport(id){const s=spaces.find(x=>x.id==id);if(!s||!current)return;
  if(myReport(s.id))return toast('You have already reported this listing.');
  const f=$('reportForm');f.reset();f.dataset.id=s.id;$('rpSpace').textContent=`${s.name} · ${s.location}`;
  $('rpReasons').innerHTML=REPORT_REASONS.map(([k,t,d])=>`<label class="rp-opt"><input type="radio" name="reason" value="${k}"><span><b>${t}</b><small>${d}</small></span></label>`).join('');
  $('rpErr').hidden=true;$('rpCount').textContent='0 / 500';$('rpStep1').hidden=false;$('rpDone').hidden=true;
  $('reportModal').classList.add('show');setTimeout(()=>f.querySelector('input[name=reason]').focus(),50)}
$('reportForm').details.addEventListener('input',e=>{$('rpCount').textContent=`${e.target.value.length} / 500`;$('rpErr').hidden=true});
$('reportForm').addEventListener('change',e=>{if(e.target.name==='reason'){$('rpErr').hidden=true;$('rpDetailsLbl').classList.toggle('need',['scam','other'].includes(e.target.value))}});
$('reportForm').onsubmit=e=>{e.preventDefault();const f=e.target,s=spaces.find(x=>x.id==f.dataset.id),box=$('rpErr'),reason=(f.querySelector('input[name=reason]:checked')||{}).value,details=f.details.value.trim();
  if(!s)return;
  if(!reason){box.textContent='Choose a reason for your report.';box.hidden=false;return}
  if(['scam','other'].includes(reason)&&details.length<10){box.textContent='Please describe the problem in a few words (at least 10 characters).';box.hidden=false;f.details.focus();return}
  const ref='R-'+(1040+reports.length+1);
  reports.push({id:'r'+Date.now(),ref,spaceId:s.id,spaceName:s.name,ownerId:s.ownerId||null,reporterId:current.id,reporterName:current.name,reporterEmail:current.email,reason,reasonLabel:REPORT_REASONS.find(r=>r[0]===reason)[1],details,status:'Open',date:Date.now()});
  if(!saveReports()){reports.pop();box.textContent='Could not save your report. Browser storage may be full.';box.hidden=false;return}
  $('rpRef').textContent=ref;$('rpStep1').hidden=true;$('rpDone').hidden=false;
  if($('detailModal').classList.contains('show')&&activeId==s.id)openDetail(s);render()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-report]');if(b)openReport(b.dataset.report)});


/* ---------- 2g. Admin panel (moderation) ----------
   Admin accounts (demo: "Demo admin") review reported listings,
   hide or restore any listing, and suspend or reactivate accounts.
   Suspended users can't log in, and their listings leave search.
   Everything is saved in localStorage like the rest of the demo. */
const homeView=()=>!current?'explore':current.role==='owner'?'owner':current.role==='admin'?'admin':'explore';
let adminTab='reports',adminRepFilter='Open';
const RES_TXT={Dismissed:'Dismissed, no action needed',Actioned:'Listing hidden from search'};
function renderAdmin(){if(!current||current.role!=='admin')return;
  const open=reports.filter(r=>r.status==='Open'),live=spaces.filter(isListed).length,pend=bookings.filter(b=>b.status==='Pending').length;
  $('admStats').innerHTML=[[open.length,'Open reports',open.length?'warn':''],[`${live}<em>/${spaces.length}</em>`,'Listings live',''],[pend,'Pending requests',''],[users.length,'Accounts','']].map(([n,l,c])=>`<div class="${c}"><strong>${n}</strong><small>${l}</small></div>`).join('');
  const nb=$('adminNavCount');nb.textContent=open.length;nb.hidden=!open.length;
  $('admTabRep').textContent=open.length;$('admTabVer').textContent=users.filter(u=>u.verify&&u.verify.status==='pending').length;$('admVerify').innerHTML=verifyPaneHtml();$('admTabList').textContent=spaces.length;$('admTabUsers').textContent=users.length;
  document.querySelectorAll('#admTabs [data-at]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.at===adminTab)));
  document.querySelectorAll('.adm-pane').forEach(p=>p.hidden=p.dataset.pane!==adminTab);
  // Reports
  document.querySelectorAll('#admRepFilter [data-rf]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.rf===adminRepFilter)));
  $('rfOpen').textContent=open.length;$('rfDone').textContent=reports.length-open.length;$('rfAll').textContent=reports.length;
  const rl=reports.filter(r=>adminRepFilter==='all'||(adminRepFilter==='Open'?r.status==='Open':r.status!=='Open')).sort((a,b)=>b.date-a.date);
  $('admReports').innerHTML=rl.length?rl.map(reportCard).join(''):`<div class="rq-empty"><span>${adminRepFilter==='Open'?'✅':'📭'}</span><b>${adminRepFilter==='Open'?'No open reports':'Nothing here yet'}</b><small>${adminRepFilter==='Open'?'Reports from renters will appear here for review.':'Reports you resolve will be listed here.'}</small></div>`;
  // Listings
  $('admListings').innerHTML=`<table class="owner-table adm-table"><tr><th>SPACE</th><th>OWNER</th><th>RENT</th><th>STATUS</th><th>REPORTS</th><th class="td-act">ACTIONS</th></tr>${spaces.map(s=>{const st=spaceStatus(s),o=users.find(u=>u.id===s.ownerId),susp=o&&o.suspended,n=openReports(s.id),all=reports.filter(r=>r.spaceId===s.id).length;
    return `<tr><td><div class="ot-space"><span class="ot-th ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}></span><div><b>${safe(s.name)}</b><small>${safe(s.business)} · ${safe(s.location)}</small></div></div></td><td>${safe(s.ownerName||s.owner||'—')}${susp?' <span class="st st-hidden">Suspended</span>':''}</td><td>${money(s.rent)}</td><td>${st==='Hidden'?'<span class="st st-hidden">Hidden</span>':st==='Booked'?'<span class="st st-booked">Booked</span>':st==='Paused'?'<span class="st st-cancelled">Paused by owner</span>':susp?'<span class="st st-cancelled">Not shown</span>':'<span class="available">Live</span>'}</td><td>${n?`<span class="st st-review">${n} open</span>`:all?`<span class="muted-s">${all} resolved</span>`:'<span class="muted-s">—</span>'}</td><td class="td-act"><div class="ot-acts"><button class="outline sm" type="button" data-adm-view="${s.id}">View</button>${s.adminHidden?`<button class="outline sm" type="button" data-adm-restore="${s.id}">Restore</button>`:`<button class="outline sm danger-o" type="button" data-adm-hide="${s.id}">Hide</button>`}</div></td></tr>`}).join('')}</table>`;
  // Users
  $('admUsers').innerHTML=`<table class="owner-table adm-table"><tr><th>ACCOUNT</th><th>ROLE</th><th>JOINED</th><th>ACTIVITY</th><th>STATUS</th><th class="td-act">ACTIONS</th></tr>${users.map(u=>{const act=u.role==='owner'?`${spaces.filter(s=>s.ownerId===u.id).length} listings`:u.role==='renter'?`${bookings.filter(b=>b.userId===u.id).length} requests · ${reports.filter(r=>r.reporterId===u.id).length} reports`:'—';
    return `<tr><td><div class="ot-space">${avHtml(u,'adm-av')}<div><b><button type="button" class="name-link" data-user="${u.id}">${safe(u.name)}</button>${u.id===current.id?' <em class="you">You</em>':''}</b><small>${safe(u.email)}</small></div></div></td><td><span class="role-tag r-${u.role}">${u.role==='admin'?'Admin':u.role==='owner'?'Owner':'Renter'}</span></td><td>${u.created?fmtDate(u.created):'—'}</td><td>${act}</td><td>${u.suspended?'<span class="st st-hidden">Suspended</span>':'<span class="available">Active</span>'}</td><td class="td-act"><div class="ot-acts">${u.role==='admin'?'<span class="muted-s">—</span>':u.suspended?`<button class="outline sm" type="button" data-adm-unsus="${u.id}">Reactivate</button>`:`<button class="outline sm danger-o" type="button" data-adm-sus="${u.id}">Suspend</button>`}</div></td></tr>`}).join('')}</table>`}
function reportCard(r){const s=spaces.find(x=>x.id===r.spaceId),same=reports.filter(x=>x.spaceId===r.spaceId&&x.status==='Open').length,open=r.status==='Open';
  return `<article class="rq-card adm-rep ${open?'is-open':'is-done'}"><div class="ar-top"><span class="ar-ref">${r.ref}</span><span class="ar-reason r-${r.reason}">${safe(r.reasonLabel)}</span>${open?'<span class="st st-review">Open</span>':`<span class="st ${r.status==='Actioned'?'st-hidden':'st-accepted'}">${r.status==='Actioned'?'Action taken':'Dismissed'}</span>`}<small>${timeAgo(r.date)}</small></div>
  <h3>${safe(s?s.name:r.spaceName)}${s?` <span>· ${safe(s.location)} · ${money(s.rent)}/month · Owner: ${safe(s.ownerName||s.owner)}</span>`:' <span>· listing deleted</span>'}</h3>
  ${r.details?`<blockquote>“${safe(r.details)}”</blockquote>`:'<p class="ar-nodet">No extra details given.</p>'}
  <p class="ar-by">Reported by <b>${safe(r.reporterName)}</b> · ${safe(r.reporterEmail||'')}${same>1&&open?` · <span class="ar-many">⚑ ${same} open reports on this listing</span>`:''}</p>
  ${open?`<div class="rq-actions">${s?`<button class="outline sm" type="button" data-adm-view="${s.id}">View listing</button>`:''}<button class="outline sm" type="button" data-adm-dismiss="${r.id}">Dismiss</button>${s&&!s.adminHidden?`<button class="primary sm danger-btn" type="button" data-adm-hide="${s.id}" data-rep="${r.id}">Hide listing</button>`:''}</div>`:`<p class="ar-res">✓ ${RES_TXT[r.status]||'Resolved'}${r.resolvedAt?` · ${timeAgo(r.resolvedAt)}`:''}</p>`}</article>`}
function resolveReports(spaceId,status){reports.forEach(r=>{if(r.spaceId===spaceId&&r.status==='Open'){r.status=status;r.resolvedAt=Date.now();r.resolvedBy=current.name}})}
function adminHide(id){const s=spaces.find(x=>x.id==id);if(!s)return;const n=openReports(s.id);
  askConfirm({kicker:'HIDE LISTING',title:`Hide ${s.name}?`,text:`It will be removed from search and the owner will be told it was hidden after review.${n?` ${n} open report${n>1?'s':''} on it will be marked as resolved.`:''}`,ok:'Hide listing',danger:true},()=>{s.adminHidden=true;s.paused=true;reports.filter(r=>r.spaceId===s.id&&r.status==='Open').forEach(r=>notify(r.reporterId,'🛡',`Thanks for your report on ${s.name}. We've removed it from search.`,'explore'));resolveReports(s.id,'Actioned');notify(s.ownerId,'⚠',`${s.name} was hidden after a report review.`,'owner');save();saveReports();render();renderAdmin();toast(`${s.name} is hidden from search.`)})}
function adminRestore(id){const s=spaces.find(x=>x.id==id);if(!s)return;s.adminHidden=false;s.paused=false;save();render();renderAdmin();toast(`${s.name} is live again.`)}
function adminDismiss(rid){const r=reports.find(x=>x.id===rid);if(!r)return;r.status='Dismissed';r.resolvedAt=Date.now();r.resolvedBy=current.name;notify(r.reporterId,'🛡',`We reviewed your report on ${r.spaceName}. No action was needed.`,'explore');saveReports();render();renderAdmin();toast(`${r.ref} dismissed.`)}
function adminSuspend(uid,on){const u=users.find(x=>x.id===uid);if(!u||u.role==='admin')return;
  const doIt=()=>{u.suspended=on;saveUsers();render();renderAdmin();toast(on?`${u.name}'s account is suspended.`:`${u.name}'s account is active again.`)};
  if(!on)return doIt();
  askConfirm({kicker:'SUSPEND ACCOUNT',title:`Suspend ${u.name}?`,text:`They won't be able to log in${u.role==='owner'?', and their listings will be hidden from search':''}. You can reactivate the account at any time.`,ok:'Suspend account',danger:true},doIt)}
$('admin').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.at){adminTab=d.at;renderAdmin()}else if(d.rf){adminRepFilter=d.rf;renderAdmin()}
  else if(d.admView)openDetail(spaces.find(x=>x.id==d.admView));else if(d.admHide)adminHide(d.admHide);else if(d.admRestore)adminRestore(d.admRestore);
  else if(d.admDismiss)adminDismiss(d.admDismiss);else if(d.admSus)adminSuspend(d.admSus,true);else if(d.admUnsus)adminSuspend(d.admUnsus,false)});

/* ---------- 2d. Compare spaces ----------
   Pick up to 3 listings from the cards (or the details window).
   A tray at the bottom shows the picks; "Compare" opens a side-by-side
   table with rent, size, rent per sq ft, facilities and match score.
   The best value in each row is highlighted. Picks are kept on reload. */
const CMP_MAX=3;
let cmp=load('sm_compare',[]).filter(id=>spaces.some(s=>s.id===id));
const saveCmp=()=>{try{localStorage.setItem('sm_compare',JSON.stringify(cmp))}catch(e){}};
function cmpBtn(id,big){const on=cmp.includes(id);return `<button type="button" class="cmp-btn${big?' big':''}${on?' on':''}" data-cmp="${id}" aria-pressed="${on}" title="${on?'Remove from compare':'Add to compare'}">${on?'✓ Comparing':'＋ Compare'}</button>`}
function toggleCompare(id){const i=cmp.indexOf(id);
  if(i>-1)cmp.splice(i,1);
  else{if(cmp.length>=CMP_MAX)return toast(`You can compare up to ${CMP_MAX} spaces. Remove one first.`);cmp.push(id)}
  saveCmp();syncCompare();
  if(i===-1&&cmp.length===1)toast('Added to compare. Pick one or two more spaces.')}
// Booked, paused or deleted spaces leave the comparison
function pruneCompare(){const n=cmp.length;cmp=cmp.filter(id=>{const s=spaces.find(x=>x.id===id);return s&&isListed(s)});if(cmp.length!==n)saveCmp();syncCompare()}
function syncCompare(){document.querySelectorAll('[data-cmp]').forEach(b=>{const id=+b.dataset.cmp||b.dataset.cmp,on=cmp.includes(id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.title=on?'Remove from compare':'Add to compare';b.textContent=on?'✓ Comparing':'＋ Compare'});updateTray();if($('cmpModal').classList.contains('show')){if(cmp.length<2)$('cmpModal').classList.remove('show');else renderCompare()}}
function updateTray(){const t=$('cmpTray'),show=cmp.length>0&&$('explore').classList.contains('active')&&root.dataset.screen==='app';t.hidden=!show;document.body.classList.toggle('has-tray',show);if(!show)return;
  const picks=cmp.map(id=>spaces.find(s=>s.id===id));
  $('cmpSlots').innerHTML=picks.map(s=>`<span class="cmp-chip"><i class="visual ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}></i><b>${safe(s.name)}</b><button type="button" data-uncmp="${s.id}" aria-label="Remove ${safe(s.name)}">×</button></span>`).join('')+Array.from({length:CMP_MAX-picks.length},()=>'<span class="cmp-chip empty">Add a space</span>').join('');
  $('cmpCount').textContent=`${cmp.length} of ${CMP_MAX} selected`;$('cmpGo').disabled=cmp.length<2;$('cmpGo').textContent=cmp.length<2?'Pick 1 more':`Compare ${cmp.length} spaces →`}
function renderCompare(){const list=cmp.map(id=>spaces.find(s=>s.id===id)).filter(Boolean),active=hasReq(req);
  const rows=list.map(s=>({s,match:score(s,req),per:s.rent/s.size,iss:issues(s,req)}));
  // index of the best value (only when values differ)
  const best=(vals,low)=>{const t=low?Math.min(...vals):Math.max(...vals);return vals.every(v=>v===t)?-1:vals.indexOf(t)};
  const bRent=best(rows.map(r=>r.s.rent),1),bSize=best(rows.map(r=>r.s.size)),bPer=best(rows.map(r=>Math.round(r.per*10)),1),bMatch=active?best(rows.map(r=>r.match)):-1,bFac=best(rows.map(r=>r.s.facilities.filter(f=>FACS.includes(f)).length));
  const cell=(i,b,html)=>`<td class="${i===b?'best':''}">${html}${i===b?'<em class="best-tag">Best</em>':''}</td>`;
  const row=(label,fn,cls='')=>`<tr class="${cls}"><th scope="row">${label}</th>${rows.map(fn).join('')}</tr>`;
  let h=`<table class="cmp-table" style="min-width:${(innerWidth<700?100:160)+170*rows.length}px"><thead><tr><th scope="col"><span class="sr">Space</span></th>${rows.map(({s})=>`<th scope="col"><div class="cmp-head"><button type="button" class="cmp-rm" data-uncmp="${s.id}" aria-label="Remove ${safe(s.name)}">×</button><div class="visual ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}><span>${safe(s.business)}</span></div><b>${safe(s.name)}</b><small>⌖ ${safe(s.location)}</small></div></th>`).join('')}</tr></thead><tbody>`;
  if(active)h+=row('Match score',(r,i)=>cell(i,bMatch,`<span class="cmp-score" style="--p:${r.match}">${r.match}%</span>`),'hl');
  h+=row('Monthly rent',(r,i)=>cell(i,bRent,`<strong>${money(r.s.rent)}</strong>`));
  h+=row('Size',(r,i)=>cell(i,bSize,`${r.s.size} sq ft`));
  h+=row('Rent per sq ft',(r,i)=>cell(i,bPer,`${money(Math.round(r.per))}`));
  h+=row('Business type',r=>`<td>${safe(r.s.business)}</td>`);
  h+=row('Facilities',(r,i)=>cell(i,bFac,`${r.s.facilities.filter(f=>FACS.includes(f)).length} of ${FACS.length}`));
  FACS.forEach(f=>{h+=row(`<span class="cmp-sub">${f}</span>`,r=>`<td>${r.s.facilities.includes(f)?'<span class="yes" aria-label="Yes">✓</span>':'<span class="no-f" aria-label="No">✕</span>'}</td>`,'sub')});
  if(active)h+=row('Your requirements',r=>`<td>${r.iss.length?r.iss.map(x=>`<span class="flag">${safe(x)}</span>`).join(''):'<span class="fit-ok">✓ Fits</span>'}</td>`);
  h+=row('Listed by',r=>`<td>${safe(r.s.ownerName||r.s.owner)}</td>`);
  h+=`<tr class="act"><th scope="row"></th>${rows.map(({s})=>`<td><button type="button" class="outline" data-cmp-open="${s.id}">View details</button></td>`).join('')}</tr></tbody></table>`;
  $('cmpTable').innerHTML=h;
  // Plain-language summary
  const nm=i=>`<b>${safe(rows[i].s.name)}</b>`,notes=[];
  if(bMatch>-1)notes.push(`${nm(bMatch)} is the best match for your requirements (${rows[bMatch].match}%).`);
  if(bRent>-1)notes.push(`${nm(bRent)} has the lowest rent, ${money(Math.abs(Math.max(...rows.map(r=>r.s.rent))-rows[bRent].s.rent))} a month less than the most expensive.`);
  if(bPer>-1&&bPer!==bRent)notes.push(`${nm(bPer)} gives the most space for the money.`);
  if(bSize>-1)notes.push(`${nm(bSize)} is the largest at ${rows[bSize].s.size} sq ft.`);
  if(!active)notes.push('Add your requirements in the search to see match scores here.');
  $('cmpSummary').innerHTML=notes.map(n=>`<li>${n}</li>`).join('')}
function openCompare(){if(cmp.length<2)return toast('Pick at least 2 spaces to compare.');req=requirements();renderCompare();$('cmpModal').classList.add('show')}
document.addEventListener('click',e=>{const a=e.target.closest('[data-cmp]');if(a){e.preventDefault();toggleCompare(+a.dataset.cmp||a.dataset.cmp);return}
  const r=e.target.closest('[data-uncmp]');if(r){toggleCompare(+r.dataset.uncmp||r.dataset.uncmp);return}
  const o=e.target.closest('[data-cmp-open]');if(o){$('cmpModal').classList.remove('show');openDetail(spaces.find(x=>x.id==o.dataset.cmpOpen))}});
$('cmpGo').onclick=openCompare;
$('cmpClear').onclick=()=>{cmp=[];saveCmp();syncCompare();toast('Comparison cleared.')};

/* ---------- 2b. Booking flow (FR 19–21) ----------
   Renter sends a request (start date, duration, message)
   → owner sees it under Booking requests
   → Accept: space becomes Booked and leaves search; other pending
     requests for that space are declined automatically
   → Decline: renter sees the reply (with an optional message)
   Renters can cancel a request while it is still pending. */
const STATUS={Pending:'st-pending',Accepted:'st-accepted',Declined:'st-declined',Cancelled:'st-cancelled'};
let reqFilter='Pending',confirmCb=null;
const pad=n=>String(n).padStart(2,'0');
const isoDay=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayISO=()=>isoDay(new Date());
const inDaysISO=n=>{const d=new Date();d.setDate(d.getDate()+n);return isoDay(d)};
function fmtDate(d){if(!d)return '—';const x=new Date(/^\d{4}-\d{2}-\d{2}$/.test(d)?d+'T00:00':d);return isNaN(x)?String(d):x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
function timeAgo(d){const t=new Date(d).getTime();if(isNaN(t))return String(d);const s=Math.max(0,Math.round((Date.now()-t)/1000));if(s<60)return 'just now';const m=Math.round(s/60);if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');const dd=Math.round(h/24);return dd<7?dd+(dd===1?' day ago':' days ago'):fmtDate(d)}
const statusPill=s=>`<span class="st ${STATUS[s]||'st-pending'}">${safe(s)}</span>`;
const months=n=>n?n+(n==1?' month':' months'):'—';
function myBookings(){return bookings.filter(b=>!b.userId||(current&&b.userId===current.id))}
function myListings(){return spaces.filter(s=>current&&(s.ownerId===current.id||(s.owner==='You'&&!s.ownerId)))}
function requestsForMe(){const ids=myListings().map(s=>s.id),evs=myEvents().map(e=>e.id);return bookings.filter(b=>b.type==='event'?evs.includes(b.eventId):ids.includes(b.spaceId))}
const newestFirst=(a,b)=>new Date(b.date)-new Date(a.date);

// A couple of sample requests so the demo owner's inbox isn't empty on first visit
(function seedRequests(){let done=false;try{done=localStorage.getItem('sm_seeded')==='1'}catch(e){}if(done)return;const ago=h=>new Date(Date.now()-h*36e5).toISOString();
bookings.push(
{id:1001,spaceId:2,userId:'sample-rahim',renterName:'Rahim Uddin',renterEmail:'rahim.uddin@example.com',name:'Mirpur Market Retail Unit',location:'Mirpur',rent:10000,start:inDaysISO(10),duration:6,message:'I run a small mobile accessories shop and want to move closer to the market entrance.',status:'Pending',date:ago(3)},
{id:1002,spaceId:5,userId:'sample-nusrat',renterName:'Nusrat Jahan',renterEmail:'nusrat.jahan@example.com',name:'Banani Compact Business Kiosk',location:'Banani',rent:15000,start:inDaysISO(14),duration:3,message:'Looking for a kiosk for a coffee and pastry counter. Can start next month.',status:'Pending',date:ago(26)});
save();try{localStorage.setItem('sm_seeded','1')}catch(e){}})();

/* Space details + request form */
function openDetail(s){activeId=s.id;addRecent(s.id);countView(s);const sc=score(s,req),pending=current&&myBookings().find(b=>b.spaceId===s.id&&b.status==='Pending');let action='';
if(current&&current.role==='admin')action=`<div class="req-note"><span>🛡</span><div>You're viewing this listing as an administrator.<br><button class="link" type="button" data-go="admin" data-close="detailModal">Open admin panel →</button></div></div>`;
else if(current&&current.role==='owner')action=s.ownerId===current.id?`<div class="req-note"><span>🏠</span><div>This is one of your listings.<br><button class="link" type="button" data-edit="${s.id}" data-close="detailModal">Edit listing →</button></div></div>${costBox(s)}${s.daily?'<div id="dayPane" data-ro="1"></div>':''}`:`<p class="req-note">Booking requests are sent from renter accounts.</p>`;
else if(current&&current.role==='renter'&&!isListed(s)){const on=onWaitlist(s.id);action=`<div class="req-note wl"><span>⏳</span><div><b>${spaceStatus(s)==='Booked'?'This space is booked right now.':'This space isn\'t available right now.'}</b><br>${on?'You\'ll get a notification as soon as it\'s available again.':'Join the waitlist and we\'ll notify you when it opens up.'}<br><button class="${on?'outline':'primary'} sm wl-btn" type="button" data-waitlist="${s.id}">${on?'✓ On the waitlist · Leave':'🔔 Notify me when available'}</button></div></div>`}
else if(pending)action=`<div class="req-note ok"><span>✓</span><div>You requested this space ${timeAgo(pending.date)}. The owner hasn't replied yet.<br><button class="link" type="button" data-go="bookings" data-close="detailModal">View in My bookings →</button></div></div>`;
else action=`${s.daily?`<div class="mode-seg" role="tablist" aria-label="Booking type"><button type="button" role="tab" class="on" data-bmode="month" aria-selected="true">🗓 Monthly · ${money(s.rent)}</button><button type="button" role="tab" data-bmode="day" aria-selected="false">📅 By the day · ${money(s.dayRate)}</button></div><div id="dayPane" hidden></div>`:''}<div id="monthPane">${costBox(s)}<button class="primary" id="bookNow" type="button">Request this space →</button>
<form id="reqForm" class="req-form" novalidate hidden>
  <div class="req-form-head"><b>Send a booking request</b><small>The owner reviews it and replies in My bookings.</small></div>
  <div class="two"><label>Preferred start date<input type="date" name="start" min="${todayISO()}" required></label>
  <label>Rental duration<select name="duration"><option value="1">1 month</option><option value="3" selected>3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label></div>
  <label class="offer-field"><span>Make an offer <em class="opt">optional</em></span><div class="offer-in"><span>৳</span><input type="number" name="offer" min="0" step="500" inputmode="numeric" placeholder="${s.rent.toLocaleString('en-US')}"><small>Listed at ${money(s.rent)}. Leave empty to request at the listed rent.</small></div></label>
  <div class="two visit"><label><span>Visit before renting <em class="opt">optional</em></span><input type="date" name="visit" min="${todayISO()}"></label>
  <label>Visit time<select name="slot"><option value="Morning (10am–12pm)">Morning (10am–12pm)</option><option value="Afternoon (2pm–4pm)">Afternoon (2pm–4pm)</option><option value="Evening (5pm–7pm)">Evening (5pm–7pm)</option></select></label></div>
  <label><span>Message to the owner <em class="opt">optional</em></span><textarea name="message" rows="3" maxlength="400" placeholder="Tell the owner about your business, e.g. a small tea and snack stall."></textarea></label>
  <p class="req-err" role="alert" hidden></p>
  <div class="req-sum"><span>Monthly rent</span><b>${money(s.rent)}</b><span>Estimated total</span><b class="req-total">${money(s.rent*3)}</b></div>
  <div class="req-actions"><button class="outline" type="button" id="reqBack">Back</button><button class="primary" type="submit">Send request</button></div>
</form></div>`;
const ph=s.photos||[],gallery=ph.length?`<div class="gal"><div class="gal-main" id="galMain" style="background-image:url(${ph[0]})"></div>${ph.length>1?`<div class="gal-thumbs">${ph.map((p,i)=>`<button type="button" class="gal-t${i?'':' on'}" data-gal="${i}" style="background-image:url(${p})" aria-label="Show photo ${i+1}"></button>`).join('')}</div>`:''}</div>`:`<div class="visual ${s.v||'v6'}" style="height:155px;border-radius:9px"></div>`;
$('detail').innerHTML=`${gallery}<small>SPACE DETAILS</small><h2>${safe(s.name)}</h2><p>⌖ ${safe(s.location)} · Listed by ${s.ownerId?`<button type="button" class="name-link owner-chip" data-user="${s.ownerId}">${avHtml(userById(s.ownerId)||{name:s.ownerName||s.owner},'mini-av')}${safe(s.ownerName||s.owner)}</button>${isVerified(s.ownerId)?' <span class="vbadge" title="Owner identity checked by SpaceMatch">✓ Verified</span>':''}`:safe(s.ownerName||s.owner)}</p><div class="detail-stats"><div><small>Monthly rent</small><b>${money(s.rent)}</b></div><div><small>Space size</small><b>${s.size} sq ft</b></div><div><small>Compatibility</small><b>${hasReq(req)?sc+'%':'—'}</b></div></div><p>${safe(s.desc||'Commercial space available for rent.')}</p><div class="tags">${s.facilities.map(x=>`<span>✓ ${safe(x)}</span>`).join('')}</div>${flagsHtml(issues(s,req))}${hasReq(req)?whyBlock(s,req):''}${priceBlock(s)}<div class="cmp-detail">${isListed(s)?cmpBtn(s.id,true):''}${current&&current.role==='renter'?heartBtn(s.id).replace('class="heart','class="heart big').replace(/>[♡♥]</,isSaved(s.id)?'>♥ Saved<':'>♡ Save<'):''}${shareBlock(s)}</div>${action}${reviewsBlock(s)}${similarBlock(s)}${reportRow(s)}`;
initDayPane(s);$('detailModal').classList.add('show')}
$('cards').onclick=e=>{if(e.target.closest('[data-cmp],[data-save]'))return;const c=e.target.closest('[data-id]');if(c)openDetail(spaces.find(x=>x.id==c.dataset.id))};
$('detail').addEventListener('click',e=>{
  if(e.target.id==='bookNow'){const f=$('reqForm');e.target.hidden=true;f.hidden=false;if(!f.start.value)f.start.value=inDaysISO(7);f.scrollIntoView({block:'nearest',behavior:'smooth'})}
  if(e.target.id==='reqBack'){$('reqForm').hidden=true;$('bookNow').hidden=false}
  const g=e.target.closest('[data-gal]');if(g){const s=spaces.find(x=>x.id===activeId);$('galMain').style.backgroundImage=`url(${s.photos[+g.dataset.gal]})`;$('detail').querySelectorAll('.gal-t').forEach(t=>t.classList.toggle('on',t===g))}
});
$('detail').addEventListener('change',e=>{if(e.target.name==='duration'){const s=spaces.find(x=>x.id===activeId);$('detail').querySelector('.req-total').textContent=money(s.rent*+e.target.value)}});
$('detail').addEventListener('submit',e=>{if(e.target.id!=='reqForm')return;e.preventDefault();const f=e.target,err=f.querySelector('.req-err'),s=spaces.find(x=>x.id===activeId);
  if(!f.start.value||f.start.value<todayISO()){err.textContent='Please choose a start date from today onward.';err.hidden=false;f.start.focus();return}if(f.offer&&f.offer.value){const o=+f.offer.value;if(!(o>=Math.ceil(s.rent*.5)&&o<s.rent)){err.textContent=`An offer must be below ${money(s.rent)} and at least ${money(Math.ceil(s.rent*.5))}.`;err.hidden=false;f.offer.focus();return}}if(f.visit&&f.visit.value&&(f.visit.value<todayISO()||f.visit.value>f.start.value)){err.textContent='Plan the visit between today and your start date.';err.hidden=false;f.visit.focus();return}
  if(s.available===false){err.textContent='Sorry, this space was just booked by someone else.';err.hidden=false;return}
  bookings.push({id:Date.now(),spaceId:s.id,userId:current.id,renterName:current.name,renterEmail:current.email,name:s.name,location:s.location,rent:s.rent,start:f.start.value,duration:+f.duration.value,message:f.message.value.trim(),visit:f.visit.value?{date:f.visit.value,slot:f.slot.value}:null,listRent:s.rent,offers:f.offer&&f.offer.value?[{by:'renter',amount:+f.offer.value,date:Date.now()}]:[],offerState:f.offer&&f.offer.value?'open':null,status:'Pending',date:new Date().toISOString()});notify(s.ownerId,'📩',`${current.name} requested ${s.name}.`,'owner');
  save();$('detailModal').classList.remove('show');render();toast("Request sent to the owner. You'll see their reply in My bookings.")});

/* Confirm dialog (used for accept, decline, cancel, reset) */
function askConfirm({kicker='CONFIRM',title,text,ok='Confirm',danger=false,note=false},cb){$('cfKicker').textContent=kicker;$('cfTitle').textContent=title;$('cfText').textContent=text;$('cfOk').textContent=ok;$('cfOk').classList.toggle('danger-btn',danger);$('cfNoteWrap').hidden=!note;$('cfNote').value='';confirmCb=cb;$('confirmModal').classList.add('show');setTimeout(()=>(note?$('cfNote'):$('cfOk')).focus(),60)}
$('cfOk').onclick=()=>{const cb=confirmCb,note=$('cfNote').value.trim();confirmCb=null;$('confirmModal').classList.remove('show');if(cb)cb(note)};

/* Owner actions */
function acceptRequest(id){const b=bookings.find(x=>x.id===id);if(b.type==='event')return acceptEventApp(b);const s=spaces.find(x=>x.id===b.spaceId),isDay=b.type==='daily',others=bookings.filter(x=>x.spaceId===b.spaceId&&x.id!==id&&x.status==='Pending'&&(!isDay||(x.type==='daily'&&x.days.some(d=>b.days.includes(d)))));
  askConfirm({kicker:'ACCEPT REQUEST',title:`Accept ${b.renterName||'this renter'}'s request?`,text:`${isDay?`${b.days.length} day${b.days.length>1?'s':''} (${dayList(b.days)}) will be blocked on the calendar. The space stays listed for other dates.`:`${s?s.name:b.name} will be marked as booked and removed from search.`}${others.length?` ${others.length} other pending request${others.length>1?'s':''} ${isDay?'for the same days':'for this space'} will be declined automatically.`:''}`,ok:'Accept request',note:true},note=>{
    const now=new Date().toISOString();b.status='Accepted';b.decidedAt=now;b.note=note;b.unseen=true;if(s&&!isDay)s.available=false;notify(b.userId,'🎉',`Your request for ${b.name} was accepted.`,'bookings');
    others.forEach(o=>{o.status='Declined';o.decidedAt=now;o.note=isDay?'Those days were booked by another renter.':'This space has been booked by another renter.';o.unseen=true;notify(o.userId,'✕',`${o.name} was booked by another renter.`,'bookings')});
    save();render();toast(isDay?`Request accepted. ${b.days.length} day${b.days.length>1?'s':''} blocked on the calendar.`:`Request accepted. ${s?s.name:b.name} is now booked.`)})}
function declineRequest(id){const b=bookings.find(x=>x.id===id);
  askConfirm({kicker:'DECLINE REQUEST',title:`Decline ${b.renterName||'this renter'}'s request?`,text:'The renter will see that their request was declined. You can add a short reason.',ok:'Decline request',danger:true,note:true},note=>{
    b.status='Declined';b.decidedAt=new Date().toISOString();b.note=note;b.unseen=true;notify(b.userId,'✕',`Your request for ${b.name} was declined.`,'bookings');save();render();toast('Request declined.')})}
function relist(id){const s=spaces.find(x=>x.id===id);askConfirm({kicker:'MAKE AVAILABLE',title:`Make ${s.name} available again?`,text:'It will show up in search results again so new renters can request it.',ok:'Make available'},()=>{s.available=true;save();render();toast(`${s.name} is available again.`)})}
/* Renter action */
function cancelRequest(id){const b=bookings.find(x=>x.id===id);askConfirm({kicker:'CANCEL REQUEST',title:'Cancel this request?',text:`Your request for ${b.name} will be withdrawn. You can send a new one later.`,ok:'Cancel request',danger:true},()=>{b.status='Cancelled';b.decidedAt=new Date().toISOString();const sp=bookingOwner(b);if(sp.id)notify(sp.id,'↩',`${b.renterName} cancelled their request for ${b.name}.`,'owner');save();render();toast('Request cancelled.')})}
document.addEventListener('click',e=>{const t=e.target.closest('[data-accept],[data-decline],[data-cancel],[data-relist]');if(!t)return;
  if(t.dataset.accept)acceptRequest(+t.dataset.accept);else if(t.dataset.decline)declineRequest(+t.dataset.decline);else if(t.dataset.cancel)cancelRequest(+t.dataset.cancel);else relist(+t.dataset.relist)});
$('reqFilter').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;reqFilter=b.dataset.f;renderOwner()});

/* Renter: My bookings */
function stepsHtml(b){const done=b.status!=='Pending',ok=b.status==='Accepted',end=b.status==='Accepted'?'Booked':b.status==='Cancelled'?'Cancelled':b.status==='Declined'?'Declined':'Booked';
  return `<ol class="bk-steps"><li class="done">Requested</li><li class="${done?'done':'now'}">Owner review</li><li class="${ok?'done ok':done?'done bad':''}">${end}</li></ol>`}
function bookingCard(b){const reply=b.status==='Accepted'?`<div class="bk-reply ok">🎉 <div><b>The owner accepted your request.</b> The space is booked for you from ${fmtDate(b.start)}.${b.note?`<em>“${safe(b.note)}”</em>`:''}</div></div>`
  :b.status==='Declined'?`<div class="bk-reply bad">✕ <div><b>Request declined.</b> ${b.note?`<em>“${safe(b.note)}”</em>`:'The owner chose another renter or the space is no longer available.'}</div></div>`
  :b.status==='Cancelled'?`<div class="bk-reply">You cancelled this request.</div>`:'';
  return `<article class="bk${b.unseen?' is-new':''}">
  <div class="bk-top"><div><b>${safe(b.name)}</b><small>${safe(b.location)} · ${b.type==='event'?`${money(b.total)} · ${b.slots} stall${b.slots>1?'s':''}`:b.type==='daily'?`${money(b.total)} total · pop-up`:`${money(b.rent)}/month`}${(()=>{const sp=spaces.find(x=>x.id===b.spaceId);return sp&&sp.ownerId?` · Owner: <button type="button" class="name-link" data-user="${sp.ownerId}">${safe(sp.ownerName||'Owner')}</button>`:''})()}</small></div>${b.unseen?'<span class="bk-newtag">New update</span>':''}${statusPill(b.status)}</div>
  <div class="bk-meta">${b.type==='event'?eventMeta(b):b.type==='daily'?dailyMeta(b):`<span>📅 Starts ${fmtDate(b.start)}</span><span>⏱ ${months(b.duration)}</span>`}${b.visit?`<span>👀 Visit ${fmtDate(b.visit.date)}, ${safe(b.visit.slot)}</span>`:''}<span>Requested ${timeAgo(b.date)}</span></div>
  ${b.message?`<p class="bk-msg">“${safe(b.message)}”</p>`:''}${offerBlock(b,'renter')}
  ${stepsHtml(b)}${reply}
  ${b.status==='Pending'?`<div class="bk-actions"><span class="bk-wait">Waiting for the owner to reply</span>${!b.offerState||b.offerState==='declined'?`<button class="outline sm" type="button" data-offer-new="${b.id}">💸 Make an offer</button>`:''}${chatBtn(b)}<button class="outline sm" type="button" data-cancel="${b.id}">Cancel request</button></div>`:`<div class="bk-actions">${b.status==='Accepted'?reviewBtn(b):''}${b.status!=='Cancelled'?chatBtn(b):''}</div>`}
</article>`}
function renderBookings(){const mine=myBookings().slice().sort(newestFirst),updates=mine.filter(b=>b.unseen).length,c=$('bookingCount');
  c.textContent=updates||mine.length;c.classList.toggle('alert',updates>0);c.title=updates?updates+' new update'+(updates>1?'s':''):'';
  const n=k=>mine.filter(b=>b.status===k).length;
  $('bkSummary').innerHTML=mine.length?`<span>${mine.length} request${mine.length>1?'s':''}</span><span class="st st-pending">${n('Pending')} pending</span><span class="st st-accepted">${n('Accepted')} accepted</span><span class="st st-declined">${n('Declined')} declined</span>`:'';
  $('bookingList').innerHTML=mine.length?mine.map(bookingCard).join(''):`<div class="empty"><h3>No booking requests yet</h3><p>Find a space you like and send a request. The owner's reply will show up here.</p><button class="primary" data-go="explore">Explore spaces →</button></div>`}
function markSeen(){renderBookings();let ch=false;myBookings().forEach(b=>{if(b.unseen){b.unseen=false;ch=true}});if(ch){save();const c=$('bookingCount');c.classList.remove('alert');c.textContent=myBookings().length}}

/* Owner: dashboard */
function requestCard(b){const s=spaces.find(x=>x.id===b.spaceId);
  return `<article class="rq${b.status==='Pending'?' is-pending':''}">
  ${avHtml(userById(b.userId)||{name:b.renterName||'Renter'},'rq-av')}
  <div class="rq-body">
    <div class="rq-top"><div><button type="button" class="name-link" data-user="${b.userId}" data-uname="${safe(b.renterName||'Renter')}"><b>${safe(b.renterName||'Renter')}</b></button><small>${safe(b.renterEmail||'')}</small></div>${statusPill(b.status)}</div>
    <p class="rq-space">${b.type==='event'?'Applied for':'Wants'} <b>${safe(s?s.name:b.name)}</b> · ${safe(b.location)} · ${b.type==='event'?`${b.slots} stall${b.slots>1?'s':''} · ${money(b.total)}`:b.type==='daily'?`${money(b.total)} for ${b.days.length} day${b.days.length>1?'s':''}`:`${money(b.rent)}/month`}${b.listRent&&b.rent<b.listRent?` <span class="agreed">agreed, listed ${money(b.listRent)}</span>`:''}</p>
    <div class="bk-meta">${b.type==='event'?eventMeta(b):b.type==='daily'?dailyMeta(b):`<span>📅 Starts ${fmtDate(b.start)}</span><span>⏱ ${months(b.duration)}</span>`}${b.visit?`<span class="visit-tag">👀 Wants to visit ${fmtDate(b.visit.date)}, ${safe(b.visit.slot)}</span>`:''}<span>Received ${timeAgo(b.date)}</span></div>
    ${b.message?`<p class="bk-msg">“${safe(b.message)}”</p>`:''}${offerBlock(b,'owner')}
    ${b.status==='Pending'?`<div class="rq-actions"><button class="primary sm" type="button" data-accept="${b.id}">Accept</button><button class="outline sm" type="button" data-decline="${b.id}">Decline</button>${chatBtn(b)}</div>`
      :`${b.status==='Accepted'?`<div class="rq-actions">${chatBtn(b)}</div>`:''}<p class="rq-done">${b.status==='Accepted'?'✓ Accepted':b.status==='Declined'?'Declined':'Cancelled by the renter'} ${b.decidedAt?timeAgo(b.decidedAt):''}${b.note?` · “${safe(b.note)}”`:''}</p>`}
  </div>
</article>`}
function renderOwner(){renderAnalytics();const mine=myListings(),reqs=requestsForMe().slice().sort(newestFirst),cnt=k=>reqs.filter(b=>b.status===k).length,pend=cnt('Pending');
  $('mineCount').textContent=mine.length;$('pendingCount').textContent=pend;$('bookedCount').textContent=mine.filter(s=>s.available===false).length;
  const nb=$('ownerNavCount');nb.textContent=pend;nb.hidden=!pend;
  $('fPending').textContent=pend;$('fAccepted').textContent=cnt('Accepted');$('fDeclined').textContent=cnt('Declined');$('fAll').textContent=reqs.length;
  document.querySelectorAll('#reqFilter [data-f]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.f===reqFilter)));
  const list=reqFilter==='all'?reqs:reqs.filter(b=>b.status===reqFilter);
  const emptyTxt={Pending:['You\'re all caught up','New booking requests from renters will appear here.'],Accepted:['No accepted requests yet','Requests you accept will be listed here.'],Declined:['No declined requests','Requests you decline will be listed here.'],all:['No booking requests yet','When renters request your spaces, they will show up here.']}[reqFilter];
  $('reqList').innerHTML=list.length?list.map(requestCard).join(''):`<div class="rq-empty"><span>📭</span><b>${emptyTxt[0]}</b><small>${emptyTxt[1]}</small></div>`;
  const pendFor=id=>reqs.filter(b=>b.spaceId===id&&b.status==='Pending').length;
  const hid=mine.filter(s=>s.adminHidden).length,rep=mine.filter(s=>openReports(s.id)&&!s.adminHidden).length,rn=$('reportNotice');rn.hidden=!rep&&!hid;rn.classList.toggle('bad',!!hid);if(hid)rn.innerHTML=`<span>⚠</span><div><b>${hid===1?'One listing was':hid+' listings were'} hidden after review</b><small>Our team found a problem after a renter's report, so it no longer appears in search. Update the details and contact support@spacematch.app to have it restored.</small></div>`;else if(rep)rn.innerHTML=`<span>⚑</span><div><b>${rep===1?'One of your listings is':rep+' of your listings are'} under review</b><small>A renter reported a problem. Check that the price, size, facilities and photos are accurate. Our team will contact you if anything needs to change.</small></div>`;
  $('ownerList').innerHTML=`<table class="owner-table"><tr><th>SPACE</th><th>LOCATION</th><th>RENT / MONTH</th><th>SIZE</th><th>STATUS</th><th class="td-act">ACTIONS</th></tr>${mine.length?mine.map(s=>{const st=spaceStatus(s),p=pendFor(s.id);return `<tr><td><div class="ot-space"><span class="ot-th ${s.v||'v6'}${photoCls(s)}"${photoAttr(s)}></span><div><b>${safe(s.name)}</b><small>${safe(s.business)} · ${(s.photos||[]).length} photo${(s.photos||[]).length===1?'':'s'}</small></div></div></td><td>${safe(s.location)}</td><td>${money(s.rent)}</td><td>${s.size} sq ft</td><td>${st==='Hidden'?'<span class="st st-hidden" title="Hidden after a report review">Hidden by SpaceMatch</span>':st==='Booked'?'<span class="st st-booked">Booked</span>':st==='Paused'?'<span class="st st-cancelled">Paused</span>':'<span class="available">Available</span>'}${st==='Available'&&p?` <span class="st st-pending">${p} pending</span>`:''}${openReports(s.id)&&st!=='Hidden'?` <span class="st st-review" title="A renter reported this listing. Our team is reviewing it.">⚑ Under review</span>`:''}</td><td class="td-act"><div class="ot-acts"><button class="outline sm" type="button" data-edit="${s.id}">Edit</button>${st==='Hidden'?`<button class="outline sm" type="button" data-pause="${s.id}" title="Hidden after a report review">🔒 Locked</button>`:st==='Booked'?`<button class="outline sm" type="button" data-relist="${s.id}">Make available</button>`:`<button class="outline sm" type="button" data-pause="${s.id}">${st==='Paused'?'Resume':'Pause'}</button>`}<button class="icon-del" type="button" data-delete="${s.id}" aria-label="Delete ${safe(s.name)}" title="Delete listing"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg></button></div></td></tr>`}).join(''):'<tr><td colspan="6">No listings yet. Add your first space to start receiving requests.</td></tr>'}</table>`}


/* ---------- 2c. Listing management (FR 10–12) ----------
   Owners add or edit a listing (facility checkboxes, up to 3 photos),
   pause/resume it, or delete it. Photos are resized in the browser
   before saving so they fit in demo storage. */
let lfPhotos=[],lfEditId=null;
function spaceStatus(s){return s.adminHidden?'Hidden':s.available===false?'Booked':s.paused?'Paused':'Available'}
function lfErr(m){const e=$('lfErr');e.textContent=m||'';e.hidden=!m}
function renderPhotos(){$('lfGrid').innerHTML=lfPhotos.map((p,i)=>`<div class="lf-ph" style="background-image:url(${p})">${i===0?'<em>Cover</em>':''}<button type="button" class="lf-rm" data-rm="${i}" aria-label="Remove photo ${i+1}">×</button></div>`).join('')+(lfPhotos.length<3?`<label class="lf-add" for="lfFile"><span>＋</span>${lfPhotos.length?'Add another':'Add photos'}</label>`:'')}
function openListingForm(s){const f=$('addForm');f.reset();lfEditId=s?s.id:null;lfPhotos=s&&s.photos?s.photos.slice():[];lfErr('');
  $('lfTitle').textContent=s?'Edit space':'Add a new space';
  $('lfSub').textContent=s?'Update the details. Changes show up for renters right away.':'Fill in the details renters care about most. You can edit them any time.';
  $('lfSubmit').textContent=s?'Save changes':'Publish listing';
  f.daily.checked=!!(s&&s.daily);f.dayRate.value=s&&s.dayRate||'';$('lfDayRow').hidden=!f.daily.checked;
  if(s){f.name.value=s.name;f.location.value=s.location;f.business.value=s.business;f.rent.value=s.rent;f.size.value=s.size;f.description.value=s.desc||'';f.advance.value=s.advance??2;f.deposit.value=s.deposit??'';f.elec.value=s.elec??'';f.water.value=s.water??'';
    f.querySelectorAll('[name=fac]').forEach(c=>c.checked=(s.facilities||[]).some(x=>String(x).trim().toLowerCase()===c.value.toLowerCase()))}
  renderPhotos();$('addModal').classList.add('show');setTimeout(()=>f.name.focus(),60)}
$('addOpen').onclick=()=>openListingForm();
// Resize a photo to max 900px and JPEG-compress it
function shrink(file,max=900,q=.72){return new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',q))};img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('bad image'))};img.src=url})}
$('lfFile').addEventListener('change',async e=>{const files=[...e.target.files];e.target.value='';lfErr('');
  if(lfPhotos.length+files.length>3)lfErr('You can add up to 3 photos. Extra ones were skipped.');
  for(const file of files.slice(0,3-lfPhotos.length)){if(!file.type.startsWith('image/')){lfErr('Only image files (JPG, PNG, WebP) can be added.');continue}if(file.size>15e6){lfErr('That photo is larger than 15 MB. Please choose a smaller one.');continue}
    try{lfPhotos.push(await shrink(file))}catch(_){lfErr("That photo couldn't be read. Try a JPG or PNG.")}}
  renderPhotos()});
$('lfGrid').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b){lfPhotos.splice(+b.dataset.rm,1);renderPhotos()}});
$('addForm').daily.addEventListener('change',e=>{$('lfDayRow').hidden=!e.target.checked;if(e.target.checked)setTimeout(()=>$('addForm').dayRate.focus(),50)});
$('addForm').onsubmit=e=>{e.preventDefault();const f=e.target,name=f.name.value.trim(),rent=+f.rent.value,size=+f.size.value;
  if(name.length<3){lfErr('Give the space a name (at least 3 characters).');return f.name.focus()}
  if(!f.location.value){lfErr('Choose the area where the space is.');return f.location.focus()}
  if(!(rent>=500)){lfErr('Enter the monthly rent in taka (at least ৳500).');return f.rent.focus()}
  if(!(size>=10)){lfErr('Enter the size in square feet (at least 10).');return f.size.focus()}
  if(!s0ok(f))return;
  if(f.daily.checked&&!(+f.dayRate.value>=100)){lfErr('Enter a daily rate in taka (at least ৳100).');return f.dayRate.focus()}
  const data={name,location:f.location.value,business:f.business.value,rent,size,facilities:[...f.querySelectorAll('[name=fac]:checked')].map(c=>c.value),desc:f.description.value.trim()||'Commercial space available for rent.',photos:lfPhotos.slice(),daily:f.daily.checked,dayRate:f.daily.checked?Math.round(+f.dayRate.value):0,advance:+f.advance.value,deposit:f.deposit.value===''?null:Math.round(+f.deposit.value),elec:f.elec.value===''?null:Math.round(+f.elec.value),water:f.water.value===''?null:Math.round(+f.water.value)};
  let s,before=null;
  if(lfEditId){s=spaces.find(x=>x.id===lfEditId);before={...s};Object.assign(s,data)}
  else{s={id:Date.now(),...data,owner:'You',ownerId:current?current.id:null,ownerName:current?current.name:'You',available:true,paused:false,v:['v1','v2','v3','v4','v5','v6'][spaces.length%6]};spaces.push(s)}
  if(save())toast(lfEditId?'Changes saved.':'Your listing is live. Renters can find it now.');
  else{s.photos=before?before.photos||[]:[];save();toast("Saved, but the photos didn't fit in this browser's demo storage.")}
  $('addModal').classList.remove('show');render()};
function togglePause(id){const s=spaces.find(x=>x.id===id);if(s.adminHidden)return toast('This listing was hidden after a report review. Contact support@spacematch.app to restore it.');if(s.paused){s.paused=false;save();render();return toast(`${s.name} is visible to renters again.`)}
  const p=bookings.filter(b=>b.spaceId===id&&b.status==='Pending').length;
  askConfirm({kicker:'PAUSE LISTING',title:`Pause ${s.name}?`,text:`It will be hidden from search until you resume it.${p?` You still have ${p} pending request${p>1?'s':''} to answer.`:''}`,ok:'Pause listing'},()=>{s.paused=true;save();render();toast(`${s.name} is paused and hidden from search.`)})}
function deleteListing(id){const s=spaces.find(x=>x.id===id),pend=bookings.filter(b=>b.spaceId===id&&b.status==='Pending');
  askConfirm({kicker:'DELETE LISTING',title:`Delete ${s.name}?`,text:`This can't be undone.${pend.length?` ${pend.length} pending request${pend.length>1?'s':''} will be declined automatically.`:''}`,ok:'Delete listing',danger:true},()=>{
    const now=new Date().toISOString();pend.forEach(b=>{b.status='Declined';b.decidedAt=now;b.note='The owner removed this listing.';b.unseen=true});
    spaces=spaces.filter(x=>x.id!==id);save();render();toast('Listing deleted.')})}
document.addEventListener('click',e=>{const t=e.target.closest('[data-edit],[data-pause],[data-delete]');if(!t)return;
  if(t.dataset.edit)openListingForm(spaces.find(x=>x.id===+t.dataset.edit));else if(t.dataset.pause)togglePause(+t.dataset.pause);else deleteListing(+t.dataset.delete)});

/* Reset demo data (handy before a presentation) */
$('resetDemo').onclick=()=>{closeMenu();askConfirm({kicker:'RESET DEMO',title:'Reset all demo data?',text:'Listings, photos, booking requests, reports and statuses in this browser go back to the original sample data. Accounts stay as they are.',ok:'Reset data',danger:true},()=>{try{['sm_bookings','sm_avail','sm_seeded','sm_spaces_v2','sm_spaces','sm_reports','sm_compare'].forEach(k=>localStorage.removeItem(k))}catch(e){}location.reload()})};


/* ---------- 3. Light / Dark theme ---------- */
function applyTheme(t,persist){root.setAttribute('data-theme',t);const dark=t==='dark',label=dark?'Switch to light mode':'Switch to dark mode';document.querySelectorAll('.theme-toggle').forEach(b=>{b.setAttribute('aria-checked',String(dark));b.setAttribute('aria-label',label);b.title=label});const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=dark?'#0a0f1e':'#f5f6f8';if(persist){try{localStorage.setItem('sm_theme',t)}catch(e){}}}
function toggleTheme(){root.classList.add('theme-anim');applyTheme(root.getAttribute('data-theme')==='dark'?'light':'dark',true);setTimeout(()=>root.classList.remove('theme-anim'),350)}
document.querySelectorAll('.theme-toggle').forEach(b=>b.onclick=toggleTheme);
applyTheme(root.getAttribute('data-theme')==='dark'?'dark':'light',false);
try{const mq=matchMedia('(prefers-color-scheme: dark)'),follow=e=>{let saved=null;try{saved=localStorage.getItem('sm_theme')}catch(_){}if(!saved)applyTheme(e.matches?'dark':'light',false)};mq.addEventListener?mq.addEventListener('change',follow):mq.addListener(follow)}catch(e){}

/* ---------- 4. Accounts (DEMO: stored in this browser only, not secure) ---------- */
function hashPw(p){let h=5381;for(const c of p)h=((h<<5)+h+c.charCodeAt(0))|0;return 'h'+(h>>>0).toString(36)}
function saveUsers(){try{localStorage.setItem('sm_users',JSON.stringify(users));return true}catch(e){return false}}
function initials(n){return String(n).trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'U'}
function firstName(){return current?current.name.split(' ')[0]:''}
try{const sid=localStorage.getItem('sm_session');current=users.find(u=>u.id===sid)||null}catch(e){}if(current&&current.suspended){current=null;try{localStorage.removeItem('sm_session')}catch(e){}}
function setSession(u){current=u;try{u?localStorage.setItem('sm_session',u.id):localStorage.removeItem('sm_session')}catch(e){}applyUser()}
function applyUser(){root.setAttribute('data-auth',current?'in':'out');if(current)root.setAttribute('data-role',current.role);else root.removeAttribute('data-role');if(!current)return;const ini=initials(current.name),owner=current.role==='owner',admin=current.role==='admin',roleTxt=admin?'Administrator':owner?'Space owner account':'Renter account';['sideAvatar','hdrAvatar','lpAvatar'].forEach(id=>paintAv($(id),current));$('lpAvatar').title='Signed in as '+current.name;$('sideName').textContent=current.name;$('sideRole').textContent=admin?'Administrator':owner?'Space owner':'Renter account';$('menuName').textContent=current.name;$('menuEmail').textContent=current.email;$('menuRole').textContent=roleTxt;renderNotifs()}
const emailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
function authError(msg,field){const el=$('authError');document.querySelectorAll('.auth-form [aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));if(!msg){el.hidden=true;return}el.textContent=msg;el.hidden=false;if(field){field.setAttribute('aria-invalid','true');field.focus()}}
function afterLogin(isNew){$('loginForm').reset();$('signupForm').reset();authError('');go('#/app');view(homeView());render();let pend=null;try{pend=sessionStorage.getItem('sm_pending');sessionStorage.removeItem('sm_pending')}catch(e){}const ps=pend&&spaces.find(x=>x.id==pend);let pv=null;try{pv=sessionStorage.getItem('sm_pending_view');sessionStorage.removeItem('sm_pending_view')}catch(e){}if(ps)setTimeout(()=>openDetail(ps),300);else if(runPendingQuery()){}else if(pv){setTimeout(()=>view(pv),120)}else setTimeout(()=>startTour(),700);toast(isNew?`Welcome to SpaceMatch, ${firstName()}!`:`Welcome back, ${firstName()}!`)}
$('loginForm').onsubmit=e=>{e.preventDefault();const f=e.target,email=f.email.value.trim().toLowerCase(),pw=f.password.value;if(!emailOk(email))return authError('Enter a valid email address.',f.email);if(!pw)return authError('Enter your password.',f.password);const u=users.find(x=>x.email===email);if(!u||u.pw!==hashPw(pw))return authError('Email or password is incorrect.',f.password);if(u.suspended)return authError('This account has been suspended. Contact support@spacematch.app for help.');setSession(u);afterLogin(false)};
$('signupForm').onsubmit=e=>{e.preventDefault();const f=e.target,name=f.name.value.trim(),email=f.email.value.trim().toLowerCase(),pw=f.password.value,role=f.role.value;if(name.length<2)return authError('Enter your full name.',f.name);if(!emailOk(email))return authError('Enter a valid email address.',f.email);if(pw.length<6)return authError('Password must be at least 6 characters.',f.password);if(users.some(x=>x.email===email))return authError('An account with this email already exists. Log in instead.',f.email);const u={id:'u'+Date.now(),name,email,pw:hashPw(pw),role,created:new Date().toISOString()};users.push(u);saveUsers();setSession(u);afterLogin(true)};
document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{const role=b.dataset.demo,email=`demo.${role}@spacematch.app`;let u=users.find(x=>x.email===email);if(u&&u.suspended){u.suspended=false;saveUsers()}if(!u){u={id:'demo-'+role,name:{owner:'Demo Owner',renter:'Demo Renter',admin:'Demo Admin'}[role],email,pw:hashPw('demo123'),role,created:new Date().toISOString()};users.push(u);saveUsers()}setSession(u);afterLogin(false)});
document.querySelectorAll('.eye').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,show=i.type==='password';i.type=show?'text':'password';b.setAttribute('aria-label',show?'Hide password':'Show password');b.classList.toggle('on',show)});
function logout(){closeMenu();resetSearch();setSession(null);go('#/');toast('You have been logged out.')}
$('logoutBtn').onclick=logout;$('sideLogout').onclick=logout;$('lpLogout').onclick=logout;
// Account menu in the header
function closeMenu(){$('acctMenu').hidden=true;$('acctBtn').setAttribute('aria-expanded','false')}
$('acctBtn').onclick=e=>{e.stopPropagation();const open=$('acctMenu').hidden;$('acctMenu').hidden=!open;$('acctBtn').setAttribute('aria-expanded',String(open))};
document.addEventListener('click',e=>{if(!e.target.closest('.acct'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();document.querySelectorAll('.backdrop.show').forEach(x=>x.classList.remove('show'))}});


/* ---------- 4b. Profile (FR 3) ----------
   Edit name, email, phone and business name, and change the password.
   A new name/email is also updated on the user's bookings and listings,
   so owners and renters always see the latest details. */
const phoneOk=p=>/^(?:\+?88)?01[3-9]\d{8}$/.test(p.replace(/[\s-]/g,''));
const pfF=$('pfDetails'),pwF=$('pfPassword');
function renderProfile(){if(!current)return;const u=current,owner=u.role==='owner';
  paintAv($('pfAvatar'),u);$('pfPhotoRm').hidden=!u.avatar;pfF.bio.value=u.bio||'';$('pfBioCount').textContent=`${(u.bio||'').length} / 200`;$('pfViewPublic').dataset.user=u.id;renderCompleteness();renderVerify();$('pfName').textContent=u.name;$('pfEmail').textContent=u.email;
  $('pfRole').textContent=u.role==='admin'?'Administrator':owner?'Space owner account':'Renter account';
  $('pfSince').textContent=u.created?fmtDate(u.created):'—';$('pfPhoneShow').textContent=u.phone||'Not added';$('pfBizShow').textContent=u.business||'Not added';
  let stats;
  if(u.role==='admin')stats=[[reports.filter(r=>r.status==='Open').length,'Open reports'],[reports.filter(r=>r.status!=='Open').length,'Resolved'],[users.length,'Users']];
  else if(owner){const mine=myListings(),reqs=requestsForMe();stats=[[mine.length,'Listings'],[mine.filter(s=>s.available===false).length,'Booked'],[reqs.length,'Requests']]}
  else{const mb=bookings.filter(b=>b.userId===u.id);stats=[[mb.length,'Requests'],[mb.filter(b=>b.status==='Pending').length,'Pending'],[mb.filter(b=>b.status==='Accepted').length,'Accepted']]}
  $('pfStats').innerHTML=stats.map(([n,l])=>`<div><b>${n}</b><small>${l}</small></div>`).join('');
  pfF.name.value=u.name;pfF.email.value=u.email;pfF.phone.value=u.phone||'';pfF.business.value=u.business||'';
  $('pfDetailsSave').disabled=true;$('pfDetailsErr').hidden=true;pfF.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'))}
function pfDirty(){const u=current,f=pfF;return f.name.value.trim()!==u.name||f.email.value.trim().toLowerCase()!==u.email||f.phone.value.trim()!==(u.phone||'')||f.business.value.trim()!==(u.business||'')||f.bio.value.trim()!==(u.bio||'')}
function formErr(box,msg,field,form){box.textContent=msg;box.hidden=false;form.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));if(field){field.setAttribute('aria-invalid','true');field.focus()}}
pfF.addEventListener('input',()=>{$('pfDetailsSave').disabled=!pfDirty()});
pfF.addEventListener('reset',e=>{e.preventDefault();renderProfile()});
pfF.onsubmit=e=>{e.preventDefault();const f=pfF,box=$('pfDetailsErr'),name=f.name.value.trim(),email=f.email.value.trim().toLowerCase(),phone=f.phone.value.trim(),business=f.business.value.trim();box.hidden=true;
  if(name.length<2)return formErr(box,'Enter your full name (at least 2 characters).',f.name,f);
  if(!emailOk(email))return formErr(box,'Enter a valid email address.',f.email,f);
  if(users.some(x=>x.id!==current.id&&x.email===email))return formErr(box,'Another account already uses this email.',f.email,f);
  if(phone&&!phoneOk(phone))return formErr(box,'Enter a valid Bangladeshi mobile number, e.g. 01712345678.',f.phone,f);
  Object.assign(current,{name,email,phone,business,bio:f.bio.value.trim().slice(0,200)});
  bookings.forEach(b=>{if(b.userId===current.id){b.renterName=name;b.renterEmail=email}});
  spaces.forEach(s=>{if(s.ownerId===current.id)s.ownerName=name});
  saveUsers();save();applyUser();renderProfile();render();toast('Profile updated.')};
// Password strength: length, mixed case, numbers, symbols
function pwStrength(p){if(!p)return 0;if(p.length<6)return 1;let s=1;if(p.length>=10)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p)&&/[^A-Za-z0-9]/.test(p))s++;else if(/\d/.test(p)||/[^A-Za-z0-9]/.test(p))s+=.5;return Math.min(4,Math.round(s))}
pwF.next.addEventListener('input',()=>{const lv=pwStrength(pwF.next.value);$('pwMeter').dataset.level=lv;$('pwLabel').textContent=['Enter a new password','Too weak','Fair','Good','Strong'][lv]});
pwF.onsubmit=e=>{e.preventDefault();const f=pwF,box=$('pfPwErr');box.hidden=true;
  if(!f.current.value)return formErr(box,'Enter your current password.',f.current,f);
  if(hashPw(f.current.value)!==current.pw)return formErr(box,'Your current password is incorrect.',f.current,f);
  if(f.next.value.length<6)return formErr(box,'Your new password must be at least 6 characters.',f.next,f);
  if(f.next.value===f.current.value)return formErr(box,'Choose a new password that is different from the current one.',f.next,f);
  if(f.confirm.value!==f.next.value)return formErr(box,"The two new passwords don't match.",f.confirm,f);
  current.pw=hashPw(f.next.value);saveUsers();f.reset();f.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));
  f.querySelectorAll('.pw-wrap input').forEach(i=>i.type='password');f.querySelectorAll('.eye').forEach(b=>b.classList.remove('on'));
  $('pwMeter').dataset.level=0;$('pwLabel').textContent='Enter a new password';toast('Password updated. Use it next time you log in.')};

/* ---------- 5. Screens & routing ----------
   #/        landing (first look)
   #/login   log in      #/signup  sign up
   #/app     the marketplace (needs an account)
   Browser back/forward works between them. */
function setAuthMode(mode){const card=$('authCard'),signup=mode==='signup';card.dataset.mode=mode;$('loginForm').hidden=signup;$('signupForm').hidden=!signup;$('tabLogin').setAttribute('aria-selected',String(!signup));$('tabSignup').setAttribute('aria-selected',String(signup));$('authTitle').textContent=signup?'Create your account':'Welcome back';$('authSub').textContent=signup?'Start finding, or listing, the right space in seconds.':'Log in to continue to SpaceMatch.';$('authSwitch').innerHTML=signup?'Already have an account? <button class="link" type="button" data-route="#/login">Log in</button>':'New to SpaceMatch? <button class="link" type="button" data-route="#/signup">Create an account</button>';authError('');document.title=(signup?'Sign up':'Log in')+' | SpaceMatch'}
function showScreen(name){const prev=root.getAttribute('data-screen');if(prev==='app'&&name!=='app')resetSearch();root.setAttribute('data-screen',name);updateTray();if(prev!==name)window.scrollTo(0,0);if(name==='landing'){document.title='SpaceMatch | The right space, the right match';const l=$('landing');if(prev!==name||!l.classList.contains('play')){l.classList.remove('play');void l.offsetWidth;l.classList.add('play')}}if(name==='app')document.title='SpaceMatch | Marketplace';if(name==='auth')setTimeout(()=>{const f=$(($('authCard').dataset.mode==='signup')?'signupForm':'loginForm');if(f&&!('ontouchstart' in window))f.querySelector('input').focus({preventScroll:true})},50)}
function route(){let h=location.hash||'';const sm=h.match(/^#\/space\/(\d+)$/);if(sm){if(!current){try{sessionStorage.setItem('sm_pending',sm[1])}catch(e){}return go('#/login',true)}history.replaceState(null,'','#/app');showScreen('app');view('explore');const s=spaces.find(x=>x.id==sm[1]);if(s)setTimeout(()=>openDetail(s),50);else toast('That listing is no longer available.');return}if(h.indexOf('#/')!==0)h=current?'#/app':'#/';if(h==='#/login'||h==='#/signup'){if(current)return go('#/app',true);setAuthMode(h==='#/signup'?'signup':'login');return showScreen('auth')}if(h==='#/app'){if(!current)return go('#/login',true);return showScreen('app')}showScreen('landing')}
function go(h,replace){if(replace){history.replaceState(null,'',h);route()}else if(location.hash===h)route();else location.hash=h}
window.addEventListener('hashchange',route);
// One click handler for every link-like button
document.body.addEventListener('click',e=>{
  const x=e.target.closest('[data-close]');if(x)$(x.dataset.close).classList.remove('show');
  const g=e.target.closest('[data-go]');if(g){closeMenu();view(g.dataset.go)}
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
{q:'Mirpur e 12 hajar er moddhe dokan, pani lagbe',chips:['📍 Mirpur','🛍️ Retail Shop','৳ ≤ 12,000','◉ Water']},
{q:'বৈশাখী মেলায় দুই দিনের জন্য স্টল',chips:['🎉 Mela stall','📅 By the day']},
{q:'Salon space in Mohammadpur with a washroom',chips:['📍 Mohammadpur','💇 Salon','♧ Washroom']}];
if(!reduceMotion){const typed=$('typed'),chips=$('typedChips');let qi=0;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async function loop(){while(true){const {q,chips:c}=QUERIES[qi];chips.innerHTML='';typed.textContent='';for(const ch of q){while(root.getAttribute('data-screen')!=='landing'||document.hidden||$('lpSearch').classList.contains('typing'))await sleep(500);typed.textContent+=ch;await sleep(34+Math.random()*36)}await sleep(300);for(const t of c){const s=document.createElement('span');s.textContent=t;chips.appendChild(s);await sleep(220)}await sleep(3400);qi=(qi+1)%QUERIES.length}})()}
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
function runDemo(){const f=$('demoForm'),r={location:f.location.value,business:f.business.value,budget:+f.budget.value,size:+f.size.value,fac:[...f.querySelectorAll('input[name=fac]:checked')].map(x=>x.value)};$('demoBudgetOut').textContent=money(r.budget);$('demoSizeOut').textContent=r.size+' sq ft';const list=spaces.filter(isListed).map(s=>({...s,match:score(s,r),issues:issues(s,r)})).sort((a,b)=>((a.issues.length>0)-(b.issues.length>0))||b.match-a.match);const fit=list.filter(s=>!s.issues.length).length;$('demoSummary').textContent=`${fit} of ${list.length} spaces fit · ranked by compatibility`;$('demoList').innerHTML=list.slice(0,3).map((s,i)=>`<li class="lp-res${i===0&&!s.issues.length?' top':''}"><span class="lp-rank">${i+1}</span><span class="lp-ring" style="--p:${s.match}"><b>${s.match}%</b></span><div class="lp-res-name"><b>${safe(s.name)}</b><small>${safe(s.location)} · ${safe(s.business)} · ${s.size} sq ft</small>${demoNote(s,r)}</div><strong>${money(s.rent)}</strong></li>`).join('')}
// Landing demo: neutral wording instead of warning chips
function demoNote(s,r){const miss=reasons(s,r).find(x=>!x[0]);return miss?`<span class="lp-note">${safe(miss[1])}</span>`:'<span class="lp-okline">✓ Fits everything you asked for</span>'}
function softIssue(t){return t.replace(/^Over budget by (.+)$/,'$1 above your budget').replace(/^Missing (.+)$/,'No $1 listed')}
$('demoForm').addEventListener('input',runDemo);$('demoForm').addEventListener('change',runDemo);

/* ---------- 9. Landing: reveal sections on scroll ---------- */
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});document.querySelectorAll('.reveal').forEach(el=>io.observe(el))}else document.querySelectorAll('.reveal').forEach(el=>el.classList.add('in'));

/* ---------- Start ---------- */
applyUser();
render();
runDemo();
applyLang();if(current)view(homeView());
route();
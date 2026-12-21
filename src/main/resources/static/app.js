'use strict';
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),file=location.protocol==='file:';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const day=(ago=0)=>{let d=new Date();d.setDate(d.getDate()-ago);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const clock=s=>Number.isFinite(s)&&s>0?Math.floor(Math.round(s)/60)+':'+String(Math.round(s)%60).padStart(2,'0'):'–:––';
const sum=arr=>arr.reduce((s,r)=>s+r.distance,0);
const avg=arr=>sum(arr)?arr.reduce((s,r)=>s+r.duration*60,0)/sum(arr):0;
function sample(){
 return [[0,5.2,32,'Lake loop'],[2,8,59.5,'Saturday long run'],[4,5,28.5,'Tempo session'],[6,3.2,22,'Easy recovery'],[8,6,41,'Evening run'],[11,4,28,'Campus loop'],[14,7,49,'Long run'],[16,3.5,24,'Easy miles'],[19,5,32,'Progression run'],[23,6,39,'Trail run'],[26,4,27,'Morning run']].map(([n,d,t,notes],i)=>({id:'sample'+i,date:day(n),distance:d,duration:t,notes,source:'Sample'}))
}
let token=file?null:sessionStorage.token,user=token?sessionStorage.runner:'Rahul',runs=[],goal,page='Overview',live=null,timer,toastTimer,plan=[],planName='',watch,weather='';
const storage=(()=>{try{return window.localStorage}catch{return {getItem:()=>null,setItem:()=>{}}}})();
const key=()=>token?'runner:'+user:'demo';
function loadLocal(){
 goal=JSON.parse(storage.getItem(key()+':goal')||'null')||{km:5,pace:380,week:30,voice:false,ai:false};
 if(!token)runs=JSON.parse(storage.getItem('demo:runs')||'null')||sample()
}
async function api(path,method='GET',body){
 const response=await fetch(path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(22000)});
 if(!response.ok)throw Error(response.status===401||response.status===403?'Check your login or sign in again.':response.status===400?'Check the values and try again.':'Request failed. Check your server and connection.');
 const text=await response.text();return text?JSON.parse(text):null
}
function validatedRun(run){
 if(run.route){
  try{
   const pts=JSON.parse(run.route);
   if(!Array.isArray(pts)||!pts.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])))run.route=null
  }catch{run.route=null}
 }
 return run
}
async function refresh(){
 if(token){
  let all=[],i=0,result;
  do{result=await api('/runs?size=50&page='+i++);all.push(...result.content)}while(!result.last&&i<result.totalPages);
  runs=all.map(validatedRun)
 }else storage.setItem('demo:runs',JSON.stringify(runs));
}
function notify(msg){
 clearTimeout(toastTimer);
 if(modal.open){$('#error').textContent=msg;return}
 const o=$('output');o.hidden=false;o.textContent=msg;toastTimer=setTimeout(()=>o.hidden=true,4400)
}
function popup(title,html,save,label='Save'){
 modal.innerHTML=`<div class="row"><h2>${title}</h2><button class="light" onclick="modal.close()" aria-label="Close">×</button></div><form>${html}<p class="error" id="error"></p>${save?`<button style="width:100%" class="spaced">${label}</button>`:''}</form>`;
 $('form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{await save(Object.fromEntries(new FormData(e.target)));modal.close();render()}catch(err){notify(err.message)}finally{button.disabled=false}};
 modal.showModal()
}
const input=(label,name,value='',type='number',extra='')=>`<label>${label}<input required name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="0.01" step="any"':''} ${extra}></label>`;
function scene(){
 let seed=18;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const trees=(base,color)=>Array.from({length:165},(_,i)=>{let x=i*5,y=base+26*Math.sin(x/90+base)+8*rnd(),h=7+rnd()*29;
 return `<path fill="${color}" d="M${x} ${y-h}l${-h*.32} ${h}h${h*.64}Z M${x-3} ${y-1}h7v150h-7Z"/>`}).join('');
 return `<svg viewBox="0 0 800 340" preserveAspectRatio="xMaxYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#6eb4a0"/><stop offset=".65" stop-color="#ecedb0"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0H800V340H0Z"/><circle cx="655" cy="85" r="48" fill="#fff8bc"/>
 <path fill="#8bb89b" d="M0 120L422 34 528 119 562 91 660 153 735 87 800 53V340H0Z"/>
 <path fill="#578e78" d="M0 150L404 102 510 149 540 140 612 183 697 144 730 145 800 100V340H0Z"/>
 <path fill="#307563" d="M0 180L437 133 609 213 800 154V340H0Z"/>
 ${trees(236,'#20584b')}${trees(290,'#103f34')}
 <path fill="#9cce78" d="M800 209Q722 202 607 240T351 286L400 340H800Z"/>
 <path fill="#418460" d="M800 245Q625 246 480 340H800Z"/>
 <path fill="#f8efbc" d="M736 214Q498 263 680 265T618 340H526Q824 267 663 271T736 214"/>
 <path fill="#123f31" d="M800 272Q743 278 669 340H800Z"/>
 <g fill="#113e32">${[758,785,798,484,504].map((x,i)=>`<path transform="translate(${x} ${280+i*7}) scale(${1+i%3*.35})" d="M0-80l-12 32h6l-13 26h9L-24 2h21v12h6V2h21L10-22h9L6-48h6Z"/>`).join('')}</g></svg>`
}
function metrics(items){return '<div class="metrics">'+items.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')+'</div>'}
function entries(list){
 return list.map(r=>`<button class="entry" onclick="edit(${runs.indexOf(r)})"><svg viewBox="0 0 64 52"><path d="${r.route?line(JSON.parse(r.route),54,43,5):['M12 33L17 15 31 20 42 8 55 19 48 37 34 32 26 42Z','M16 42Q5 12 22 13L43 17Q63 25 45 37L29 28Z','M9 33L20 14 35 20 42 11 53 22 36 43Z'][runs.indexOf(r)%3]}" fill="none" stroke="#298059" stroke-width="3" stroke-linejoin="round"/></svg><div><b>${esc(r.notes||'Run')}</b><br><small>${dateLabel(r.date)} · ${clock(r.duration*60)} ${r.source?'· '+esc(r.source.split('/')[0]):''}</small></div><div><b>${r.distance.toFixed(2)} km</b><br><small>${clock(r.duration*60/r.distance)} /km</small></div>  ›</button>`).join('')||'<p>No runs yet. Record a run or add one manually.</p>'
}
function overview(){
 const week=runs.filter(r=>r.date>=day(6)&&r.date<=day()),km=sum(week),pct=Math.round(km/goal.week*100);
 let bars=Array.from({length:7},(_,i)=>sum(week.filter(r=>r.date===day(6-i))));
 return `<div class="row"><div><div class="eyebrow">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}${token?'':' · Demo data'}</div><h1>Hi, ${esc(user)}.</h1></div><button class="light" onclick="edit()">＋ Log run</button></div>
 <div class="grid"><section class="hero">${scene()}<div><div class="eyebrow">Your next run</div><h2>${goal.km} km run</h2><p>${clock(goal.pace)} /km &nbsp; · &nbsp; ${clock(goal.km*goal.pace)} target time</p><div class="actions"><button class="primary" onclick="go('Record')">▶ &nbsp; Start run</button><button class="outline" onclick="begin(true)">Try simulation</button></div></div></section>
 <section><div class="row"><h2>Weekly goal</h2><button class="link" onclick="go('Goals')">Edit ↗</button></div><div class="ring" style="background:conic-gradient(#21885c ${Math.min(pct,100)}%,#eaf1e7 0)"><div><b>${pct}%</b><small>${km.toFixed(1)} / ${goal.week} km</small></div></div><p class="center">${km>=goal.week?'Goal reached!':(goal.week-km).toFixed(1)+' km to go'} · Last 7 days</p></section>
 <section><div class="row"><h2>Recent runs</h2><button class="link" onclick="go('History')">View all →</button></div>${entries(runs.slice(0,3))}</section>
 <section><h2>Last 7 days</h2>${metrics([['Distance',km.toFixed(1)+' km'],['Runs',week.length],['Pace /km',clock(avg(week))]])}<div class="bars">${bars.map((v,i)=>`<div class="bar">${v?v.toFixed(1):'–'}<i style="height:${110*v/Math.max(1,...bars)}px"></i>${new Date(day(6-i)+'T12:00:00').toLocaleDateString('en',{weekday:'short'}).slice(0,2)}</div>`).join('')}</div></section></div>`
}
function historyView(){
 main.innerHTML=`<div class="row"><h1>Run history</h1><button onclick="edit()">＋ Log run</button></div><section class="spaced"><div class="row"><label>From<input id="from" type="date"></label><label>Through<input id="to" type="date"></label><button class="light" onclick="historyView()">Clear dates</button></div><div id="results"></div></section>`;
 function filter(){
  let list=runs.filter(r=>r.date>= $('#from').value&&(!$('#to').value||r.date<=$('#to').value));
  $('#results').innerHTML=metrics([['Runs',list.length],['Total km',sum(list).toFixed(2)],['Longest km',Math.max(0,...list.map(r=>r.distance)).toFixed(2)],['Pace /km',clock(avg(list))]])+entries(list)
 }
 $('#from').onchange=$('#to').onchange=filter;filter()
}
async function persist(data,old,simulation=false){
 if(token&&!simulation){
  let saved=await api('/runs'+(old?'/'+old.id:''),old?'PUT':'POST',data);
  if(old)Object.assign(old,saved);else runs.unshift(saved)
 }else{
  if(old)Object.assign(old,data);else runs.unshift({...data,id:crypto.randomUUID(),source:simulation?'Simulation':null})
  await refresh()
 }
}
function exportTrack(i){
 const pts=JSON.parse(runs[i].route);
 const track=pts.map(([lat,lon,z])=>`<trkpt lat="${Number(lat)}" lon="${Number(lon)}">${Number.isFinite(z)?'<ele>'+z+'</ele>':''}</trkpt>`).join('');
 const xml=`<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="RunLog" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>${track}</trkseg></trk></gpx>`;
 const url=URL.createObjectURL(new Blob([xml],{type:'application/gpx+xml'}));
 const link=document.createElement('a');link.href=url;link.download='RunLog-'+runs[i].date+'.gpx';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function edit(i){
 let old=runs[i];
 popup(old?'Run details':'Log a run',(old?.route?draw(JSON.parse(old.route))+`<button class="light" type="button" onclick="exportTrack(${i})">Export GPX</button>`:'')+input('Date','date',old?.date||day(),'date',`max="${day()}"`)+input('Distance in km','distance',old?.distance)+input('Duration in minutes','duration',old?.duration)+`<label>Run name or notes<textarea name="notes" maxlength="300">${esc(old?.notes)}</textarea></label>${old?'<button class="danger" id="remove" type="button">Delete run</button>':''}`,async d=>persist({...d,distance:+d.distance,duration:+d.duration},old));
 if(old)$('#remove').onclick=async()=>{if(!confirm('Delete this run permanently?'))return;try{if(token)await api('/runs/'+old.id,'DELETE');runs.splice(i,1);if(!token)await refresh();modal.close();render()}catch(e){notify(e.message)}}
}
function goals(){
 main.innerHTML=`<h1>Goals & coach</h1><div class="grid"><section><h2>Training targets</h2><form>${input('Distance per run · km','km',goal.km,'number','max="500"')+input('Target pace · min:sec per km','pace',clock(goal.pace),'text','pattern="[0-9]{1,2}:[0-5][0-9]"')+input('Rolling 7-day goal · km','week',goal.week)}<label><input type="checkbox" name="voice" ${goal.voice?'checked':''}> Read coaching cues aloud</label>${token?`<label><input type="checkbox" name="ai" ${goal.ai?'checked':''}> Enable AI cues</label><small>Sends numeric session, target and recent non-Strava pace data to OpenAI through your server. Local cues work without a key.</small>`:''}<p class="spaced">Targets are saved in this browser.</p><button class="spaced">Save goals</button></form></section><section class="dark"><div class="eyebrow">Pace check</div>${metrics([['Last 5 runs /km',clock(avg(runs.slice(0,5)))],['Target /km',clock(goal.pace)]])}<p>${runs.length?Math.abs(Math.round(avg(runs.slice(0,5))-goal.pace))+' sec/km '+(avg(runs.slice(0,5))>goal.pace?'faster':'slower')+' than your recent pace.':'Log a run to compare your target.'}</p><p>At this pace, your target finish time is ${clock(goal.km*goal.pace)}.</p><button class="primary spaced" onclick="go('Record')">Set up run →</button></section></div>`;
 $('form').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target)),[m,s]=d.pace.split(':').map(Number);if(m*60+s<60)return notify('Use a pace of at least 1:00 /km.');goal={km:+d.km,week:+d.week,pace:m*60+s,voice:!!d.voice,ai:!!d.ai};storage.setItem(key()+':goal',JSON.stringify(goal));render();notify('Goals saved')}
}
function auth(register=false){
 if(file)return popup('Standalone demo','<p>Open the Spring Boot version to sign in, use Strava or enable AI. Your demo history stays in this browser.</p><button type="button" class="light spaced" onclick="resetDemo()">Reset demo history</button>');
 if(token)return popup('Your account',`<p>Signed in as ${esc(user)}</p><div class="actions"><button type="button" onclick="strava()">Strava sync</button><button type="button" onclick="watchLive()">Watch live</button><button type="button" class="light" onclick="logout()">Sign out</button></div>`);
 popup(register?'Create account':'Sign in',input('Username','username','','text','minlength="3" maxlength="30"')+(register?input('Email','email','','email'):'')+input('Password','password','','password','minlength="8"')+`<button type="button" class="link spaced" onclick="auth(${!register})">${register?'Already registered? Sign in':'Create account'}</button>`,async d=>{
  d.username=d.username.trim().toLowerCase();if(register)await api('/users','POST',d);
  const login=await api('/auth/login','POST',{username:d.username,password:d.password});
  token=sessionStorage.token=login.token;user=sessionStorage.runner=d.username;runs=[];loadLocal();page='Overview';
  try{await refresh()}catch(e){logout();throw e}
 },register?'Register':'Sign in')
}
function resetDemo(){if(confirm('Replace demo history with sample runs?')){runs=sample();refresh();modal.close();render()}}
function logout(){sessionStorage.removeItem('runner');sessionStorage.removeItem('token');location.replace(location.pathname)}
async function strava(){
 try{
  const state=await api('/strava');
  popup('Strava',!state.configured?'<p>Configure the Strava client, callback and token key on the server first.</p>':state.linked?`<p>Import runs in batches of 100 activities. Existing imports are skipped.</p><div class="actions"><button type="button" id="sync">Sync recent runs</button><button type="button" class="light" id="forget">Forget tokens</button></div><p id="info"></p>`:'<p>Authorize access to your activities to import runs.</p><button type="button" class="spaced" id="connect">Connect Strava</button>');
  if($('#connect'))$('#connect').onclick=async()=>{location.assign((await api('/strava/start','POST')).url)};
  if($('#forget'))$('#forget').onclick=async()=>{await api('/strava','DELETE');strava()};
  let next=1;
  if($('#sync'))$('#sync').onclick=async e=>{const btn=e.target;btn.disabled=true;try{const res=await api('/strava/sync?page='+next,'POST');await refresh();render();$('#info').textContent=res.added+' runs added.';next=res.next;btn.textContent=next?'Import older activities':'Up to date'}finally{btn.disabled=!next}}
 }catch(e){notify(e.message)}
}
function go(p){if(live&&p!=='Record')return notify('Finish or discard your run first.');page=p;render();scrollTo(0,0)}
function render(){
 runs.sort((a,b)=>b.date.localeCompare(a.date));
 $('nav').innerHTML=['Overview','Record','History','Goals'].map(p=>`<button onclick="go('${p}')" class="${p===page?'on':''}">${p}</button>`).join('');
 $('#account').textContent=token?user+' ▾':file?'Demo mode':'Sign in';
 $('#account').onclick=()=>live?notify('Finish your run first.'):auth();
 if(page==='Overview')main.innerHTML=overview();
 if(page==='Goals')goals();
 if(page==='History')historyView();
 if(page==='Record')live?liveView():setup()
}
window.onunhandledrejection=e=>notify(e.reason.message);
async function init(){
 loadLocal();const params=new URLSearchParams(location.search);
 if(token){
  main.textContent='Loading runs…';
  try{await refresh()}catch(e){main.innerHTML='<p>Unable to load runs. Check your connection or sign in again.</p><button onclick="logout()">Return to demo</button>';return}
  if(params.has('state')){
   history.replaceState(null,'',location.pathname);
   if(params.has('code'))try{await api('/strava/finish','POST',{state:params.get('state'),code:params.get('code')});await strava()}catch{notify('Could not link Strava. Please reconnect.')}
   else notify('Strava authorization cancelled.')
  }
 }
 render()
}
// Coordinates are [latitude, longitude, elevation, cumulative metres].
function metres(a,b){
 const rad=Math.PI/180;
 const h=Math.sin((b[0]-a[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2;
 return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))
}
function line(points,w,h,pad,bounds=points){
 if(!points.length)return '';
 const cos=Math.cos(points[0][0]*Math.PI/180);
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(let [lat,lon] of bounds){x0=Math.min(x0,lon*cos);x1=Math.max(x1,lon*cos);y0=Math.min(y0,lat);y1=Math.max(y1,lat)}
 let scale=Math.min(w/Math.max(x1-x0,.00001),h/Math.max(y1-y0,.00001));
 return points.map(([lat,lon],i)=>(i?'L':'M')+(pad+w/2+(lon*cos-(x0+x1)/2)*scale).toFixed(2)+' '+(pad+h/2+((y0+y1)/2-lat)*scale).toFixed(2)).join('')
}
function draw(points,base=[]){
 const bounds=base.concat(points),path=line(points,460,220,20,bounds),end=path.split(/[ML]/).at(-1).split(' ');
 return `<svg class="route" viewBox="0 0 500 260" aria-label="Route trace, north up"><defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 25V0H25" fill="none" stroke="#cddfce"/></pattern></defs><rect width="500" height="260" fill="url(#grid)"/><path d="${line(base,460,220,20,bounds)}" fill="none" stroke="#8fae98" stroke-width="5" stroke-dasharray="6 5"/><path d="${path}" fill="none" stroke="#087557" stroke-width="5" stroke-linejoin="round"/>${points.length?`<circle cx="${end[0]}" cy="${end[1]}" r="8" fill="#c1f66a" stroke="#143d30" stroke-width="4"/>`:''}<text x="12" y="22" fill="#416b50">↑ N</text></svg>`
}
function setup(){
 main.innerHTML=`<h1>Record a run</h1><div class="grid"><section><div class="eyebrow">Outdoor run</div>${metrics([['Goal',goal.km+' km'],['Pace /km',clock(goal.pace)],['Target time',clock(goal.km*goal.pace)]])}<p>Allow precise location and keep this screen open. GPS requires HTTPS or localhost. Saving a run includes its route.</p><div class="actions"><button onclick="begin(false)">▶ Start GPS</button><button class="light" onclick="begin(true)">Try simulation</button><button class="link" onclick="go('Goals')">Edit goals</button></div><p>Simulation runs at 20× speed. ${token?'Simulations are discarded.':'Demo runs stay on this device.'}</p><button class="light spaced" onclick="getWeather()">Check local weather</button><p id="weather">${esc(weather)||'Uses your location with Open-Meteo.'}</p></section>
 <section><h2>Route & elevation</h2><p>Optional · Load a GPX track for hill alerts up to 300 m ahead. Simulation uses a sample route.</p><label>Load route<input id="gpx" type="file" accept=".gpx"></label><div id="preview">${plan.length?draw([],plan)+esc(planName)+' · '+(plan.at(-1)[3]/1000).toFixed(1)+' km':''}</div>${plan.length?'<button class="light spaced" onclick="plan=[];setup()">Remove route</button>':''}</section></div>`;
 $('#gpx').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>5000000)throw Error('Choose a GPX file smaller than 5 MB.');
  const xml=new DOMParser().parseFromString(await f.text(),'application/xml');
  let pts=Array.from(xml.querySelectorAll('trkpt,rtept'),n=>[parseFloat(n.getAttribute('lat')),parseFloat(n.getAttribute('lon')),parseFloat(n.querySelector('ele')?.textContent)]);
  if(pts.length<2||pts.some(([a,b])=>!(Math.abs(a)<=90&&Math.abs(b)<=180)))throw Error('Invalid GPX track.');
  if(pts.some(p=>!Number.isFinite(p[2]))){
   if(!confirm('Elevation missing. Send up to 100 route coordinates to Open-Meteo for elevation?'))return;
   const sampled=pts.filter((_,i)=>i%Math.ceil(pts.length/99)===0||i===pts.length-1);
   const res=await fetch('https://api.open-meteo.com/v1/elevation?latitude='+sampled.map(p=>p[0]).join(',')+'&longitude='+sampled.map(p=>p[1]).join(','));
   let heights=(await res.json()).elevation;
   if(!heights||heights.some(x=>!Number.isFinite(x)))throw Error('Elevation unavailable. Use GPX with embedded elevation.');
   sampled.forEach((p,i)=>p[2]=heights[i]);pts=sampled
  }
  pts.forEach((p,i)=>p[3]=i?pts[i-1][3]+metres(pts[i-1],p):0);
  plan=pts;planName=f.name;if(!live&&page==='Record')setup()
 }
}
function getWeather(){
 $('#weather').textContent='Checking location…';
 navigator.geolocation.getCurrentPosition(async({coords:c})=>{
  try{
   let q='?latitude='+c.latitude.toFixed(3)+'&longitude='+c.longitude.toFixed(3);
   if(token){let w=await api('/weather/current'+q);weather=w.temperature+' °C · Feels like '+w.apparentTemperature+' °C · '+w.windSpeed+' km/h wind'}
   else{let w=(await (await fetch('https://api.open-meteo.com/v1/forecast'+q+'&current=temperature_2m,wind_speed_10m')).json()).current;weather=w.temperature_2m+' °C · '+w.wind_speed_10m+' km/h wind'}
  }catch{weather='Weather unavailable. Try again later.'}
  if($('#weather'))$('#weather').textContent=weather
 },()=>notify('Location unavailable. Check browser permissions.'),{timeout:12000})
}
function demoRoute(){
 let route=[];
 for(let i=0;i<=500;i++){
  const a=i/500*2*Math.PI,r=.007*(1+.15*Math.sin(5*a)+.09*Math.sin(8*a));
  const pt=[13.35+r*Math.sin(a),74.79+r*Math.cos(a),75+15*Math.sin(a*5)];
  pt[3]=i?route[i-1][3]+metres(route[i-1],pt):0;route.push(pt)
 }
 return route
}
function terrain(route,point){
 if(!route.length||!point)return {text:route.length?'Waiting for position':'No planned route',rise:0};
 let best=Infinity,index=0;
 route.forEach((p,i)=>{const d=metres(p,point);if(d<best){index=i;best=d}});
 if(best>90)return {text:'Off route · hill alerts paused',rise:0};
 const start=route[index];let rise=0,distance=0;
 for(let i=index+1;i<route.length&&route[i][3]-start[3]<=300;i++){
  let change=route[i][2]-start[2];if(Math.abs(change)>Math.abs(rise)){rise=change;distance=route[i][3]-start[3]}
 }
 return {rise,text:Math.abs(rise)>=5?`${rise>0?'Climb':'Descent'} · ${Math.abs(Math.round(rise))} m over ${Math.round(distance)} m`:index>=route.length-2?'End of route':'No major change ahead'}
}
let mirror;
async function connectMirror(current){
 try{
  const ticket=await api('/live/ticket','POST');
  if(current?live!==current:!modal.open)return;
  const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live/socket');
  mirror=socket;
  socket.onopen=()=>socket.send(ticket.key);
  socket.onmessage=e=>{
   const box=$('#mirror');
   if(current||!box)return;
   if(e.data==='end'){box.textContent='Session ended.';return}
   const [m,t,paused]=e.data.split(',').map(Number);
   box.innerHTML=metrics([['km',(m/1000).toFixed(2)],['Time',clock(t)],['Pace /km',clock(m?t*1000/m:0)]])+(paused?'Paused':'Live');
  };
  socket.onclose=()=>{if(!current&&$('#mirror'))$('#mirror').textContent='Connection closed. Reopen to reconnect.'};
 }catch{if(!current)notify('Live connection unavailable.')}
}
function watchLive(){
 popup('Live session','<p>Start GPS on another device signed into this account. Only distance, time and pause status are shared.</p><div id="mirror" class="spaced">Waiting for updates…</div>');
 modal.addEventListener('close',()=>mirror?.close(),{once:true});
 connectMirror(null)
}
function begin(sim){
 if(!sim&&(!navigator.geolocation||!isSecureContext))return notify('Open via HTTPS or localhost to enable GPS.');
 live={sim,base:sim?demoRoute():plan,points:[],distance:0,seconds:0,start:performance.now(),elapsed:0,paused:false,last:null,previousCue:-Infinity,signal:sim?'Simulation · 20×':'Acquiring GPS…',date:day()};
 go('Record');if(!sim){startWatch();if(token)connectMirror(live)}timer=setInterval(tick,1000);tick()
}
function startWatch(){
 watch=navigator.geolocation.watchPosition(({coords:c,timestamp:t})=>{
  if(!live||live.paused)return;
  if(c.accuracy>35){live.signal='Weak GPS · waiting for accuracy';return}
  const pt=[c.latitude,c.longitude,c.altitude],last=live.last;
  if(last){
   let d=metres(last.pt,pt),dt=(t-last.t)/1000;
   if(dt<=0||d<Math.max(4,c.accuracy*.45))return;
   if(dt<=30&&d/dt>12)return;
   if(dt<=30)live.distance+=d
  }
  live.last={pt,t};live.points.push(pt);live.signal='GPS ±'+Math.round(c.accuracy)+' m'
 },err=>{if(live&&!live.sim){live.signal=err.code===1?'GPS denied · enable location and resume':'Waiting for GPS';if(err.code===1&&!live.paused)pauseRun()}},{enableHighAccuracy:true,maximumAge:0,timeout:15000})
}
function stopWatch(){if(watch!=null)navigator.geolocation.clearWatch(watch);watch=null}
function pauseRun(){
 if(!live.paused){tick();live.elapsed=live.seconds;stopWatch();live.paused=true;live.last=null;window.speechSynthesis?.cancel()}
 else{live.start=performance.now();live.paused=false;if(!live.sim)startWatch()}
 liveView();tick()
}
function liveView(){
 main.innerHTML=`<div class="row"><h1>${live.paused?'Paused':live.sim?'Simulated run':'Live run'}</h1><button class="light" onclick="toggleVoice()" id="voice">Voice ${goal.voice?'on':'off'}</button></div><div class="grid"><section class="dark"><div class="eyebrow" id="signal"></div><b class="big" id="distance"></b> km<div id="numbers"></div><div class="actions"><button class="primary" id="pause" onclick="pauseRun()">${live.paused?'Resume':'Pause'}</button><button class="outline" onclick="finish()">Finish</button><button class="outline" onclick="if(confirm('Discard this session?'))end()">Discard</button></div></section><section><h2>Route trace</h2><div id="trace"></div><h3 id="hill"></h3></section></div><div class="cue"><div class="eyebrow" id="mode">Pace coach</div><p id="cue"></p></div>`;
 if(live.cue)showCue(live.cue,live.mode,false)
}
function toggleVoice(){goal.voice=!goal.voice;$('#voice').textContent='Voice '+(goal.voice?'on':'off');if(goal.voice)speak(live.cue||'Voice on');else window.speechSynthesis?.cancel()}
function speak(msg){if(!window.speechSynthesis)return notify('Voice is unavailable in this browser.');speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(msg))}
function showCue(msg,mode,voice=true){live.cue=msg;live.mode=mode;$('#mode').textContent=mode;$('#cue').textContent=msg;if(goal.voice&&voice)speak(msg)}
function advice(km,pace,hill,recent){
 if(km>=goal.km)return 'Distance goal reached. Ease down when ready.';
 if(hill.rise>=5)return 'Climb ahead. Shorten your stride and keep the effort steady.';
 if(hill.rise<=-5)return 'Downhill ahead. Keep your steps controlled.';
 if(km<.1)return 'Settle into a comfortable rhythm. Target '+clock(goal.pace)+' per kilometre.';
 if(pace<goal.pace-12)return 'You’re ahead of target. Ease back toward '+clock(goal.pace)+' per kilometre.';
 if(pace>goal.pace+12)return recent&&goal.pace<recent-20?'Your target is faster than recent runs. Keep it comfortable.':'Behind target. Gradually pick up the pace if comfortable.';
 return 'On pace. Hold this rhythm for the next stretch.'
}
function tick(){
 const s=live;if(!s)return;
 if(!s.paused)s.seconds=s.elapsed+(performance.now()-s.start)/1000*(s.sim?20:1);
 if(s.sim){
  const len=s.base.at(-1)[3];s.distance=Math.min(len,s.seconds*1000/390);
  s.points=s.base.filter(p=>p[3]<=s.distance);
  if(s.distance>=len){s.paused=true;s.elapsed=s.seconds=len*390/1000;$('#pause').disabled=true;$('#pause').textContent='Complete';$('#signal').textContent='Simulation complete';}
 }
 if(!s.sim&&mirror?.readyState===1)mirror.send([Math.round(s.distance),Math.round(s.seconds),Number(s.paused)].join(','));
 let km=s.distance/1000,pace=km?s.seconds/km:0;
 $('#signal').textContent=s.sim&&s.paused&&s.distance>=s.base.at(-1)[3]?'Simulation complete · Finish to review':s.signal;
 $('#distance').textContent=km.toFixed(2);
 $('#numbers').innerHTML=metrics([['Time',s.seconds<.5?'0:00':clock(s.seconds)],['Avg /km',clock(pace)],['Goal',goal.km+' km']]);
 $('#trace').innerHTML=draw(s.points,s.base);
 let hill=terrain(s.base,s.points.at(-1));$('#hill').textContent=hill.text;
 if(s.paused)return;
 let recent=avg(runs.filter(r=>!r.source?.startsWith('Strava')).slice(0,5));
 let cue=advice(km,pace,hill,recent);
 if(s.seconds-s.previousCue>=60||cue!==s.rule){
  s.previousCue=s.seconds;s.rule=cue;
  showCue(cue,'Local pace coach');
  if(goal.ai&&token&&!s.sim&&km>.1&&km<goal.km&&Math.abs(hill.rise)<5){
   let at=s.seconds;
   api('/coach','POST',{distance:km,seconds:s.seconds,targetSecondsPerKm:goal.pace,goalKm:goal.km,recentSecondsPerKm:recent,upcomingRiseMetres:hill.rise})
    .then(res=>{if(res.cue&&live===s&&!s.paused&&at===s.previousCue)showCue(res.cue,'AI coach')}).catch(()=>{})
  }
 }
}
function end(){if(mirror?.readyState===1)mirror.send("end");mirror?.close();clearInterval(timer);stopWatch();window.speechSynthesis?.cancel();live=null;modal.close();go('Overview')}
function finish(){
 if(!live.paused)pauseRun();
 const s=live,km=s.distance/1000;
 if(km<.01)return notify('Record at least 10 metres or discard this run.');
 const summary=metrics([['Distance',km.toFixed(2)+' km'],['Time',clock(s.seconds)],['Pace /km',clock(s.seconds/km)]]);
 if(s.sim&&token)return popup('Simulation complete',summary+'<p>Practice sessions stay out of your account.</p><button type="button" class="spaced" onclick="end()">Done</button>');
 popup('Finish run',summary+input('Run name','notes',s.sim?'Simulation':'Outdoor run','text','maxlength="150"')+'<label><input name="trace" type="checkbox" checked> Include route coordinates</label>',async d=>{
  const stride=Math.ceil(s.points.length/4000);
  await persist({date:s.date,distance:km,duration:s.seconds/60,notes:d.notes,route:d.trace?JSON.stringify(s.points.filter((_,i)=>i%stride===0)):null},null,s.sim);
  end();notify('Run saved')
 },'Save run')
}
window.onbeforeunload=e=>{if(live){e.preventDefault();e.returnValue=''}};
init();

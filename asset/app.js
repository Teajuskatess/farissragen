const $=id=>document.getElementById(id);
const P=[['fajr','Subuh'],['dzuhur','Zuhur'],['asr','Asar'],['maghrib','Magrib'],['isha','Isya']];
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('ws_'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('ws_'+k,JSON.stringify(v))}catch{}};
const pad=n=>String(n).padStart(2,'0');
const dkey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let loc=load('loc',{lat:-7.83,lon:110.39,city:'Tamanan, Banguntapan'});
// jadwal awal (contoh), diganti data Aladhan saat online
let T=load('times',{day:'',t:['03:56','11:41','15:07','17:58','19:14']});
let log=load('log',{}), ngaji=load('ngaji',{});
const at=(i,off=0)=>{const d=new Date(),[h,m]=T.t[i].split(':').map(Number);d.setDate(d.getDate()+off);d.setHours(h,m,0,0);return d};

function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(toast.x);toast.x=setTimeout(()=>$('toast').classList.remove('on'),2500)}

async function fetchTimes(){
  const d=new Date();
  try{
    const r=await fetch(`https://api.aladhan.com/v1/timings/${pad(d.getDate())}-${pad(d.getMonth()+1)}-${d.getFullYear()}?latitude=${loc.lat}&longitude=${loc.lon}&method=20`);
    const x=(await r.json()).data.timings;
    T={day:dkey(),t:[x.Fajr,x.Dhuhr,x.Asr,x.Maghrib,x.Isha].map(s=>s.slice(0,5))};save('times',T);render();
  }catch{toast('Offline: memakai jadwal tersimpan')}
}
function locate(){
  if(!navigator.geolocation)return toast('GPS tidak didukung');
  navigator.geolocation.getCurrentPosition(async p=>{
    loc={lat:p.coords.latitude,lon:p.coords.longitude,city:'Lokasi Anda'};
    try{const g=await(await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${loc.lat}&lon=${loc.lon}`)).json(),a=g.address||{};
      loc.city=[a.village||a.suburb,a.city_district||a.municipality||a.town||a.city||a.county].filter(Boolean).join(', ')||loc.city}catch{}
    save('loc',loc);$('city').textContent=loc.city;fetchTimes();
  },()=>toast('Izin lokasi belum diberikan'),{timeout:10000});
}

const nextIdx=()=>{const n=new Date(),i=P.findIndex((_,i)=>at(i)>n);return i<0?0:i};
// sholat terakhir yang sudah masuk waktunya
function lastPrayer(){const n=new Date();for(let i=4;i>=0;i--)if(at(i)<=n)return{i,day:dkey()};const y=new Date();y.setDate(y.getDate()-1);return{i:4,day:dkey(y)}}
const LABEL={ontime:'✓ Tepat waktu',late:'◷ Terlambat',miss:'✕ Terlewat'};
const mark=(day,i,v)=>{(log[day]??={})[P[i][0]]=v;save('log',log);render();if(v==='ontime')confetti()};
function confetti(){const host=$('dlg').open?$('dlg'):document.body;for(let i=0;i<36;i++){const e=document.createElement('i');e.className='bit';e.style.cssText=`left:50%;top:50%;background:${['#fdbc55','#ff86b5','#35ace0','#8cbc4f','#a758c6'][i%5]}`;host.append(e);
  const x=(Math.random()-.5)*innerWidth,y=-Math.random()*300-60;e.animate([{transform:'none',opacity:1},{transform:`translate(${x}px,${y}px) rotate(300deg)`,opacity:1,offset:.5},{transform:`translate(${x*1.2}px,${y+500}px) rotate(700deg)`,opacity:0}],{duration:1400,easing:'ease-out'}).onfinish=()=>e.remove()}}
function streak(){let n=0,d=new Date();const ok=()=>Object.values(log[dkey(d)]||{}).some(v=>v!=='miss');if(!ok())d.setDate(d.getDate()-1);while(ok()){n++;d.setDate(d.getDate()-1)}return n}

function render(){
  const n=nextIdx();
  $('times').innerHTML=P.map(([k,nm],i)=>`<div class="t ${i===n?'on':''}" style="--i:${i}"><svg><use href="#l-${k}"/></svg><b>${T.t[i]}</b><span>${nm}</span></div>`).join('');
  const l=lastPrayer(),v=(log[l.day]||{})[P[l.i][0]];
  $('absT').textContent='Absen '+P[l.i][1];$('absIc').setAttribute('href','#l-'+P[l.i][0]);
  $('pill').textContent=LABEL[v]||'Belum absen';
  $('pill').className='pill '+(v==='ontime'?'':v==='late'?'late':'none');
  const today=Object.values(log[dkey()]||{}),pg=ngaji[dkey()]||0;
  $('streak').textContent=streak();
  $('xp').textContent='+'+today.reduce((s,v)=>s+(v==='ontime'?15:v==='late'?5:0),0);
  $('pages').textContent=pg+'/5 hlm';$('ring').style.setProperty('--p',Math.min(100,pg*20)+'%');
}

let lastKey='';
function tick(){
  const now=new Date(),i=nextIdx();let target=at(i);if(target<=now)target=at(i,1);
  const s=Math.max(0,Math.floor((target-now)/1000));
  $('count').textContent=[s/3600,s%3600/60,s%60].map(v=>pad(Math.floor(v))).join(':');
  const c=$('count');c.classList.remove('tik');void c.offsetWidth;c.classList.add('tik');
  $('sub').textContent='Waktu tersisa sebelum '+P[i][1];
  const night=now>=at(3)||now<at(0);
  $('sun').setAttribute('display',night?'none':'inline');$('moon').setAttribute('display',night?'inline':'none');
  $('s1').setAttribute('stop-color',night?'#070f2b':'#0e3d74');$('s2').setAttribute('stop-color',night?'#1d3566':'#2b86cf');
  const key=dkey()+i+lastPrayer().i;if(key!==lastKey){lastKey=key;render()}
  if(T.day&&T.day!==dkey()&&!tick.f){tick.f=1;fetchTimes().finally(()=>setTimeout(()=>tick.f=0,60000))}
  P.forEach((p,j)=>{
    const left=Math.round((at(j)-now)/1000);
    if(left===600&&window.Notification&&Notification.permission==='granted'){
      const o={body:`Waktu ${p[1]} pukul ${T.t[j]}`,icon:'asset/icon-192.png'},t=p[1]+' 10 menit lagi';
      navigator.serviceWorker?.ready.then(r=>r.showNotification(t,o)).catch(()=>toast(t))}
    if(left===-300&&load('silent',true))$('silent').style.display='flex';
    if(left===-900)$('silent').style.display='none';
  });
  $('sc').textContent=now.toTimeString().slice(0,8);
}

// ===== lembar menu =====
let cleanup=null;
function open(title,html){stop();$('dt').textContent=title;$('db').innerHTML=html;const d=$('dlg');if(!d.open){d.classList.remove('out');d.classList.add('fresh');d.showModal();setTimeout(()=>d.classList.remove('fresh'),900)}}
function stop(){$('db').classList.remove('playing');cleanup&&cleanup();cleanup=null}
$('dlg').addEventListener('close',()=>{stop();setNav('home')});
$('close').onclick=()=>{const d=$('dlg');d.classList.add('out');setTimeout(()=>{d.close();d.classList.remove('out')},280)};
$('silent').onclick=()=>$('silent').style.display='none';

const views={
  pelacak(){const l=lastPrayer();open('Pelacak Sholat',`<div class="card">${P.map(([k,nm],i)=>{
      const v=(log[l.day]||{})[k],due=l.day!==dkey()||at(i)<=new Date();
      return `<div class="row">${nm}<div class="chips">${due?[['ontime','Tepat'],['late','Telat'],['miss','Lewat']].map(([a,b])=>`<button class="btn ${v===a?'sel':'alt'}" data-i="${i}" data-v="${a}">${b}</button>`).join(''):'<small>belum masuk</small>'}</div></div>`}).join('')}</div>`);
    $('db').querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{mark(l.day,+b.dataset.i,b.dataset.v);views.pelacak()})},
  jadwal(){open('Jadwal Hari Ini',`<div class="card">${P.map(([,nm],i)=>`<div class="row">${nm}<span>${T.t[i]}</span></div>`).join('')}</div><p class="center card">${esc(loc.city)} · metode Kemenag RI</p>`)},
  kiblat(){
    const r=Math.PI/180,p=loc.lat*r,q=21.4225*r,dl=(39.8262-loc.lon)*r;
    const deg=(Math.atan2(Math.sin(dl)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(dl))/r+360)%360;
    open('Arah Kiblat',`<svg class="compass" viewBox="0 0 200 200"><g id="dial"><circle cx="100" cy="100" r="92" fill="#f6fbfa" stroke="#08aede" stroke-width="12"/><text x="100" y="30" text-anchor="middle" font-weight="900" fill="#eb4d5c">U</text><g transform="rotate(${deg} 100 100)"><path d="M100 36 112 100H88Z" fill="#f5a623"/><rect x="90" y="40" width="20" height="20" fill="#27333a"/><rect x="90" y="45" width="20" height="4" fill="#ffd84d"/></g><circle cx="100" cy="100" r="8" fill="#27333a"/></g></svg><h3 class="center">${Math.round(deg)}° dari Utara</h3><p class="center" id="kh">Hadapkan bagian atas HP ke ikon Ka'bah.</p><p class="center"><button class="btn" id="kb">Aktifkan kompas</button></p>`);
    const on=e=>{const h=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?360-e.alpha:null);if(h==null)return;$('dial').setAttribute('transform',`rotate(${-h} 100 100)`);
      $('kh').textContent=Math.abs((deg-h+540)%360-180)<5?'Anda menghadap kiblat ✓':'Putar HP perlahan…'};
    const start=async()=>{try{await DeviceOrientationEvent.requestPermission?.()}catch{}addEventListener('deviceorientationabsolute',on);addEventListener('deviceorientation',on)};
    $('kb').onclick=start;
    cleanup=()=>{removeEventListener('deviceorientationabsolute',on);removeEventListener('deviceorientation',on)}},
  lofi(){open('Lo-fi Tenang',`<p class="card center">Nada lembut untuk menemani belajar.</p><div class="center card"><button class="btn" id="play">▶ Putar</button><div class="eq">${[0,1,2,3,4,5,6].map(i=>`<b style="animation-delay:-${i*.23}s"></b>`).join('')}</div></div>`);
    let ctx,timer;const off=()=>{clearInterval(timer);ctx&&ctx.close();ctx=null};cleanup=off;
    $('play').onclick=()=>{if(ctx){off();$('db').classList.remove('playing');return $('play').textContent='▶ Putar'}
      ctx=new (window.AudioContext||window.webkitAudioContext)();let n=0;const chords=[[220,262,330],[175,220,262],[196,247,294],[165,196,247]];
      const play=()=>chords[n++%4].forEach(f=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+1);g.gain.linearRampToValueAtTime(0,t+4);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+4)});
      play();timer=setInterval(play,3500);$('db').classList.add('playing');$('play').textContent='❚❚ Berhenti'}},
  doa(){open('Doa Harian',[['Sebelum makan','بِسْمِ اللهِ','Dengan nama Allah.'],['Sesudah makan','الْحَمْدُ لِلّٰهِ الَّذِيْ أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِيْنَ','Segala puji bagi Allah yang memberi kami makan, minum, dan menjadikan kami muslim.'],['Sebelum tidur','بِاسْمِكَ اللّٰهُمَّ أَحْيَا وَأَمُوْتُ','Dengan nama-Mu ya Allah, aku hidup dan aku mati.'],['Untuk orang tua','رَبِّ اغْفِرْ لِيْ وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا','Ya Tuhanku, ampunilah aku dan kedua orang tuaku, sayangilah mereka sebagaimana mereka mendidikku sewaktu kecil.'],['Kebaikan dunia akhirat','رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ','Ya Tuhan kami, berilah kami kebaikan di dunia dan akhirat, dan lindungi kami dari azab neraka.']].map(([a,b,c])=>`<div class="card"><h3>${a}</h3><p class="arab">${b}</p><p>${c}</p></div>`).join(''))},
  zikir(){let c=load('zikir',0);open('Zikir',`<button class="tasbih" id="tb">${c}</button><p class="center"><button class="btn alt" id="rs">Ulang dari 0</button></p>`);
    const set=v=>{c=v;save('zikir',c);const t=$('tb');t.textContent=c;t.classList.remove('hit');void t.offsetWidth;t.classList.add('hit')};$('tb').onclick=()=>{set(c+1);if(c%33===0)navigator.vibrate?.(200)};$('rs').onclick=()=>set(0)},
  catatan(){open('Catatan',`<textarea id="note" placeholder="Tulis catatan…">${esc(load('note',''))}</textarea>`);$('note').oninput=e=>save('note',e.target.value)},
  komunitas(){open('Komunitas',`<div class="card"><h3>Ajak teman sholat bersama</h3><p>Bagikan aplikasi ini ke teman atau grup rohis.</p><p><button class="btn" id="sh">Bagikan</button></p></div>`);
    $('sh').onclick=async()=>{try{navigator.share?await navigator.share({title:'Waktu Sholat',url:location.href}):(await navigator.clipboard.writeText(location.href),toast('Tautan disalin'))}catch{}}},
  ngaji(){const k=dkey(),v=ngaji[k]||0;open('Ngaji Hari Ini',`<div class="card center"><h3>${v} / 5 halaman</h3><p><button class="btn alt" data-n="-1">− 1</button> <button class="btn" data-n="1">+ 1 halaman</button></p></div>`);
    $('db').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{ngaji[k]=Math.max(0,v+ +b.dataset.n);save('ngaji',ngaji);render();views.ngaji()})},
  atur(){open('Pengaturan',`<div class="card"><div class="row">Lokasi<button class="btn" id="a1">Perbarui GPS</button></div><div class="row">Notifikasi<button class="btn" id="a2">Aktifkan</button></div><div class="row">Layar hening saat sholat<button class="btn" id="a3">${load('silent',true)?'Nyala':'Mati'}</button></div></div><p class="card">Notifikasi hanya muncul selama aplikasi terbuka.</p>`);
    $('a1').onclick=locate;
    $('a2').onclick=async()=>{if(!window.Notification)return toast('Tidak didukung');toast(await Notification.requestPermission()==='granted'?'Notifikasi aktif':'Izin ditolak')};
    $('a3').onclick=()=>{save('silent',!load('silent',true));views.atur()}},
  lainnya(){views.atur()},
  async scan(){open('Pindai QR',`<video id="vid" playsinline muted></video><p class="card center" id="qr">Arahkan kamera ke kode QR.</p>`);
    let stream,timer,dead=false;cleanup=()=>{dead=true;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop())};
    try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(dead)return s.getTracks().forEach(t=>t.stop());
      stream=s;const v=$('vid');v.srcObject=s;await v.play();
      if(!('BarcodeDetector'in window))return $('qr').textContent='Browser ini belum bisa membaca QR.';
      const det=new BarcodeDetector({formats:['qr_code']});timer=setInterval(async()=>{const r=await det.detect(v).catch(()=>[]);if(r[0])$('qr').textContent=r[0].rawValue},500)
    }catch{if(!dead)$('qr').textContent='Kamera tidak bisa diakses.'}}
};

$('menu').innerHTML=[['pelacak','Pelacak'],['kiblat','Kiblat'],['lofi','Lo-fi'],['doa','Doa'],['zikir','Zikir'],['catatan','Catatan'],['komunitas','Komunitas'],['lainnya','Lainnya']]
  .map(([k,n],x)=>`<button data-open="${k}" style="--i:${x}"><svg><use href="#m-${k}"/></svg>${n}</button>`).join('');
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>views[b.dataset.open]());
function setNav(k){document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===k&&k!=='scan'))}
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{const k=b.dataset.nav;if(k==='home')return scrollTo({top:0,behavior:'smooth'});setNav(k);views[k]()});
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.page').forEach(s=>s.classList.toggle('on',s.id===b.dataset.page))});
$('ubah').onclick=()=>views.pelacak();
$('locBtn').onclick=locate;

$('city').textContent=loc.city;
render();tick();setInterval(tick,1000);fetchTimes();locate();

// ===== SPLASH =====
$('spName').innerHTML=[...'Waktu Sholat'].map((c,i)=>`<span style="animation-delay:${.5+i*.06}s">${c}</span>`).join('');
for(let i=0;i<28;i++){const e=document.createElement('i');e.style.cssText=`left:${Math.random()*100}%;top:${Math.random()*60}%;animation-delay:-${Math.random()*2}s`;$('splash').append(e)}
document.querySelectorAll('.st').forEach((e,i)=>e.style.setProperty('--i',i));
let started=false,prompt_=null;
function start(){if(started)return;started=true;$('splash').classList.add('done');document.body.classList.add('intro');setTimeout(()=>document.body.classList.remove('intro'),2600);setTimeout(offerInstall,2800)}
setTimeout(start,2400);$('splash').onclick=start;

// ===== PWA =====
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
function offerInstall(){if(standalone||!started||load('later',false)||!(prompt_||ios))return;
  if(ios){$('itext').textContent='Ketuk Bagikan, lalu "Tambah ke Layar Utama"';$('doInstall').hidden=true}$('install').classList.add('on')}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;offerInstall()});
$('doInstall').onclick=async()=>{if(!prompt_)return;prompt_.prompt();await prompt_.userChoice;prompt_=null;$('install').classList.remove('on')};
$('later').onclick=()=>{save('later',true);$('install').classList.remove('on')};
addEventListener('appinstalled',()=>{$('install').classList.remove('on');confetti();toast('Aplikasi terpasang')});
navigator.serviceWorker?.register('sholat-sw.js').catch(()=>{});

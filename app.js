
// ---------- constants ----------
const FEED_M = {breast:'親餵', bm:'瓶餵母乳', formula:'配方奶'};
const PC = [['meco','黑綠(胎便)','#2f3a24'],['yellow','黃','#e8c547'],['gold','金黃','#d39a17'],['yg','黃綠','#a8b832'],['green','綠','#6b8e23'],['dg','深綠','#2e6b34'],['brown','褐','#8b5a2b'],['pale','淡黃/灰白','#e9e2c4',1],['blood','帶血/紅','#b22222',1],['black','黑(非胎便)','#1d1a17',1]];
const PT = [['water','水狀'],['loose','稀糊'],['paste','糊狀'],['sticky','黏稠'],['soft','軟條'],['hard','硬/顆粒']];
const PA = [['x','滲便'],['s','少'],['m','中'],['l','多']];
const OT = [['temp','體溫','🌡️','°C'],['weight','體重','⚖️','kg'],['height','身長','📏','cm'],['spit','吐奶','🤮',''],['sleep','睡眠','😴','小時'],['bath','洗澡','🛁',''],['pd3','益生菌+D3','💊',''],['med','藥/維他命','💉',''],['note','備註','📝','']];
const PW = [['l','偏輕'],['m','適中'],['h','偏重'],['x','很重']];
const FT = [['bm','母乳'],['fm','一般奶粉'],['hm','水解奶粉']];
const LVN = ['正常','注意','異常'];
const NEXT_A=3.5, NEXT_B=4; // hours, for a full feed
// from this baby's own records: 100-130 ml all lead to ~3.8 h; only small feeds (<100 ml) come earlier
function nextWindow(e){const n=nf(e),ml=n.bm+n.fm+n.hm,tg=num(S.cfg.target)||120;
  const SMALL=100; let a=NEXT_A; if(ml>0&&ml<SMALL)a=3;
  return {a,b:a+0.5,ml,tg,early:a<NEXT_A}}
// WHO weight-for-age (kg), months 0-12: P3,P15,P50,P85,P97
const WHO={
 boy:[[2.5,2.9,3.3,3.9,4.3],[3.4,3.9,4.5,5.1,5.7],[4.4,4.9,5.6,6.3,7.0],[5.1,5.6,6.4,7.2,7.9],[5.6,6.2,7.0,7.8,8.6],[6.1,6.7,7.5,8.4,9.2],[6.4,7.1,7.9,8.8,9.7],[6.7,7.4,8.3,9.2,10.2],[6.9,7.7,8.6,9.6,10.5],[7.1,7.9,8.9,9.9,10.9],[7.4,8.1,9.2,10.2,11.2],[7.6,8.4,9.4,10.5,11.5],[7.7,8.6,9.6,10.8,11.8]],
 girl:[[2.4,2.8,3.2,3.7,4.2],[3.2,3.6,4.2,4.8,5.4],[4.0,4.5,5.1,5.9,6.5],[4.6,5.1,5.8,6.7,7.4],[5.1,5.6,6.4,7.3,8.1],[5.5,6.1,6.9,7.8,8.7],[5.8,6.4,7.3,8.3,9.2],[6.1,6.7,7.6,8.7,9.6],[6.3,7.0,7.9,9.0,10.0],[6.6,7.3,8.2,9.3,10.4],[6.8,7.5,8.5,9.6,10.7],[7.0,7.7,8.7,9.9,11.0],[7.1,7.9,8.9,10.2,11.3]]};
const ML_CHIPS = [30,40,60,80,100,120,150];
const lab = (arr,k)=>{const x=arr.find(a=>a[0]===k);return x?x[1]:''};

// ---------- state ----------
const S = {days:{}, cfg:{name:'',birth:'',dry:'',sex:'',target:''}, view:keyOf(new Date()), mode:'init', slow:false, canWrite:true, db:null, fetched:{}, draft:null, sheet:null};
const LS_KEY='babylog-v1';

// ---------- utils ----------
function pad(n){return String(n).padStart(2,'0')}
function keyOf(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function hm(t){const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())}
function parseKey(k){const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)}
function addDays(k,n){const d=parseKey(k);d.setDate(d.getDate()+n);return keyOf(d)}
function md(k){const d=parseKey(k);return (d.getMonth()+1)+'/'+d.getDate()}
const WK='日一二三四五六';
function dayLabel(k){const d=parseKey(k);const t=keyOf(new Date());const rel=k===t?'今天':k===addDays(t,-1)?'昨天':'週'+WK[d.getDay()];return {main:(d.getMonth()+1)+'月'+d.getDate()+'日',rel}}
function ageDay(k){if(!S.cfg.birth)return null;const n=Math.round((parseKey(k)-parseKey(S.cfg.birth))/864e5);return n>=0?n+1:null}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function num(v){const n=parseFloat(v);return isFinite(n)?n:null}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove('on'),1800)}
function parseDay(data){const out={};const e=(data&&data.entries)||{};for(const id in e){if(!e[id])continue;try{const o=JSON.parse(e[id]);if(o&&o.t)out[id]=o}catch(_){}}return out}
function entriesOf(k){return Object.values(S.days[k]||{}).sort((a,b)=>a.t-b.t)}
function allEntries(){let a=[];for(const k in S.days)a=a.concat(Object.values(S.days[k]));return a.sort((x,y)=>x.t-y.t)}
function dry(){return num(S.cfg.dry)}

// normalize a feed entry (old entries used m/ml for a single type)
function nf(e){
  if(e.m){const o={b:false,L:0,R:0,bm:0,fm:0,hm:0,hasBm:false,hasFm:false,hasHm:false};
    if(e.m==='breast'){o.b=true;o.L=e.L||0;o.R=e.R||0} else if(e.m==='bm'){o.bm=e.ml||0;o.hasBm=true} else {o.fm=e.ml||0;o.hasFm=true}
    return o}
  return {b:!!e.b,L:e.L||0,R:e.R||0,bm:e.bm||0,fm:e.fm||0,hm:e.hm||0,hasBm:e.bm!=null,hasFm:e.fm!=null,hasHm:e.hm!=null};
}

function feedTypes(e){const n=nf(e),t=[];if(n.b||n.hasBm)t.push('bm');if(n.hasFm)t.push('fm');if(n.hasHm)t.push('hm');return t}
function recentTypes(t){const set=new Set();for(const e of allEntries()){if(e.k==='feed'&&e.t<=t&&e.t>=t-6*36e5)feedTypes(e).forEach(x=>set.add(x))}return ['bm','fm','hm'].filter(x=>set.has(x))}
function mlSplit(s,sep,short){
  const L=short?['母','一般','水解']:['母乳','一般奶粉','水解奶粉'];
  const p=[[L[0],s.bmMl],[L[1],s.fmMl],[L[2],s.hmMl]].filter(x=>x[1]>0);
  return p.length>1?p.map(x=>x[0]+' '+x[1]).join(sep):'';
}
// stool rating: lv -1 none, 0 normal, 1 watch, 2 abnormal. Sources: HPA Taiwan stool colour card; AAP/NHS/pediatric hospital guidance.
function rate(e){
  const ft=Array.isArray(e.ft)?e.ft:[];
  const pt=e.pt==='mucus'?'':(e.pt||''), mu=!!e.mu||e.pt==='mucus', c=e.pc||'';
  if(!c&&!pt&&!mu)return {lv:-1,msgs:[],ctx:''};
  const hasBm=ft.includes('bm'),hasFm=ft.includes('fm'),hasHm=ft.includes('hm'),onlyBm=hasBm&&!hasFm&&!hasHm;
  const age=ageDay(keyOf(new Date(e.t||Date.now())));
  const is=[],add=(lv,m)=>is.push({lv,m});
  if(c==='pale')add(2,'淡黃、灰白或陶土色的便便，可能是膽道閉鎖等肝膽問題的警訊（任何月齡都一樣）。請拍照、對照兒童健康手冊的九色卡，並盡快就醫。國健署諮詢專線 0800-870-870。');
  if(c==='blood')add(2,'大便帶血或呈紅色，可能是肛裂、牛奶蛋白過敏或感染。請當天聯絡小兒科，血量多、混在大便裡或寶寶精神不好要盡快就醫。'+(hasHm?'水解奶粉通常是為了腸胃或過敏而喝，請務必告訴醫師。':''));
  if(c==='black')add(2,'出生頭幾天之後出現黑色便，可能是消化道出血的舊血，請盡快就醫。');
  if(c==='meco'){
    if(age!=null&&age>3)add(1,'已經超過出生頭幾天，仍是黑綠色胎便色，建議請醫師看看。');
    else if(age==null)add(0,'黑綠色胎便只在出生頭 2–3 天正常，之後出現請告訴醫師。在 ⚙️ 設定填生日就能自動判斷。');
    else add(0,'出生頭 2–3 天的黑綠色胎便屬正常。');
  }
  if((c==='green'||c==='yg'||c==='dg')&&(pt==='water'||mu))add(1,'綠色合併水狀、泡沫或黏液時，若次數突然變多、發燒或吃奶變差，請就醫。');
  if(pt==='water'){
    if(onlyBm)add(0,'純母乳寶寶偏稀、接近水狀的便便也可能正常；若突然變多變水、發燒或尿量變少，請就醫。');
    else add(1,'水狀便可能是腹瀉。寶寶還小，容易脫水：超過 24 小時、發燒、精神差或尿布變少，請盡快就醫。');
  }
  if(pt==='hard')add(1,'硬、顆粒狀（像羊便便）是便秘跡象。持續、用力哭鬧或超過 3 天沒大便，請諮詢醫師，不要自行用偏方或瀉藥。');
  if(mu)add(1,'偶爾少量黏液不必太擔心；大量、連續多次，或合併血、腹瀉，可能是感染或過敏，請告訴醫師。'+(hasHm?'喝水解奶粉還常出現黏液較少見，建議告訴醫師。':''));
  const lv=is.reduce((a,x)=>Math.max(a,x.lv),0);
  let ctx='';
  if(onlyBm)ctx='純母乳的便便常是黃或黃綠色、偏稀軟，帶芝麻般小顆粒，次數也不一定。';
  else if(hasHm)ctx='喝水解奶粉的寶寶，便便偏綠、深綠或偏軟都很常見。';
  else if(hasFm&&hasBm)ctx='母乳混一般奶粉，便便會介於兩者之間，顏色與軟硬每次不同都常見。';
  else if(hasFm)ctx='喝一般奶粉的便便多為黃、黃褐或偏綠，質地較稠、像花生醬。';
  return {lv,msgs:is.map(x=>x.m),ctx};
}
function pwTxt(s){return PW.filter(x=>s.pw[x[0]]>0).map(x=>x[1]+' '+s.pw[x[0]]).join('<br>')}
function nextInfo(){
  const feeds=allEntries().filter(e=>e.k==='feed'&&e.t<=Date.now()+6e4),last=feeds[feeds.length-1];
  if(!last)return null;
  const w=nextWindow(last),hh=x=>Math.floor(x)+(x%1?'個半':'');
  return {last,w,A:last.t+w.a*36e5,B:last.t+w.b*36e5,F:last.t+4*36e5,span:`${hh(w.a)}–${hh(w.b)}小時`,ml:w.ml};
}
function shareText(){
  const n=nextInfo(),name=S.cfg.name||'寶寶';if(!n)return '';
  const now=new Date();
  return [`🍼 ${name}下一餐`,`約 ${hm(n.A)}–${hm(n.B)}（${n.span}）`,`上一餐：${hm(n.last.t)}${n.ml?' 喝 '+n.ml+' ml':''}`,`最晚：${hm(n.F)}（4 小時）`,`（${now.getMonth()+1}/${now.getDate()} ${hm(now)} 更新）`].join('\n');
}
function shareCanvas(){
  const n=nextInfo(),name=S.cfg.name||'寶寶',W=1080,H=1080,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d'),F='-apple-system,"Noto Sans TC","PingFang TC",sans-serif';
  g.fillStyle='#f6f3ee';g.fillRect(0,0,W,H);
  g.fillStyle='#fff';g.beginPath();g.roundRect(60,60,W-120,H-120,48);g.fill();
  g.textAlign='center';g.fillStyle='#8a8178';g.font=`600 56px ${F}`;g.fillText(`🍼 ${name}下一餐`,W/2,230);
  g.fillStyle='#3d7bd9';g.font=`800 150px ${F}`;g.fillText(`${hm(n.A)}–${hm(n.B)}`,W/2,450);
  g.fillStyle='#8a8178';g.font=`500 52px ${F}`;g.fillText(`（${n.span}）`,W/2,540);
  g.fillStyle='#2b2622';g.font=`600 60px ${F}`;g.fillText(`上一餐 ${hm(n.last.t)}${n.ml?'　喝 '+n.ml+' ml':''}`,W/2,700);
  g.fillStyle='#c0392b';g.fillText(`最晚 ${hm(n.F)}（4 小時）`,W/2,800);
  const now=new Date();g.fillStyle='#b0a79c';g.font=`400 40px ${F}`;g.fillText(`${now.getMonth()+1}/${now.getDate()} ${hm(now)} 更新`,W/2,940);
  return c;
}
function sleepMin(e){if(e.open)return Math.max(0,(Date.now()-e.t)/6e4);return e.min!=null?Number(e.min)||0:(num(e.v)!=null?Math.round(num(e.v)*60):0)}
function openSleep(){return allEntries().filter(e=>e.k==='other'&&e.o==='sleep'&&e.open).pop()}
function sleepCard(k){
  const os=openSleep(),sl=sleepOn(k),isT=k===keyOf(new Date());
  const right=os?`<div class="sr"><b class="zz">睡著中 ${durTxt(sleepMin(os))}</b><small>${hm(os.t)} 起・${isT?'今日':''}共 ${durTxt(sl.min)}</small></div>`
    :`<div class="sr"><b>${sl.min?'共 '+durTxt(sl.min):'—'}</b><small>${isT?'今日':''}睡眠${sl.n?'・'+sl.n+' 段':''}</small></div>`;
  return `<div class="slp"><button class="sb ${os?'act':''}" data-a="sleepstart" ${os?'disabled':''}>😴<br>睡覺</button><button class="sb wake" data-a="sleepend" ${os?'':'disabled'}>☀️<br>醒來</button>${right}</div>`;
}
function updateSleepCard(){const el=document.getElementById('sleepcard');if(el)el.innerHTML=sleepCard(S.view)}
function sleepSpan(d){const a=new Date((d._date||'')+'T'+(d._time||'00:00')).getTime(),b=new Date((d._edate||'')+'T'+(d._etime||'00:00')).getTime();return isFinite(a)&&isFinite(b)?(b-a)/6e4:NaN}
function sleepDurTxt(d){const m=sleepSpan(d);return isFinite(m)&&m>0?durTxt(m):'結束要晚於開始'}
function durTxt(m){m=Math.round(m);const h=Math.floor(m/60),r=m%60;return (h?h+' 小時':'')+(r?(h?' ':'')+r+' 分':'')||'0 分'}
function sleepOn(k){const a=parseKey(k).getTime(),b=a+864e5;let tot=0,n=0;
  for(const e of allEntries()){if(e.k!=='other'||e.o!=='sleep')continue;const s0=e.t,s1=e.t+sleepMin(e)*6e4,ov=Math.min(b,s1)-Math.max(a,s0);if(ov>0){tot+=ov/6e4;n++}}
  return {min:tot,n}}
function badge(lv){return lv==null||lv<0?'':`<span class="bdg b${lv}">${LVN[lv]}</span>`}
function ratingBox(d){
  const t=new Date((d._date||keyOf(new Date()))+'T'+(d._time||'12:00')).getTime();
  const r=rate({...d,t:isFinite(t)?t:Date.now()});
  if(r.lv<0)return '';
  const body=(r.msgs.length?r.msgs.map(m=>`<div>${esc(m)}</div>`).join(''):'<div>在常見的正常範圍內。</div>')+(r.ctx?`<div class="ctx">${esc(r.ctx)}</div>`:'');
  return `<div class="rt lv${r.lv}"><b>${['✅ 正常','⚠️ 注意','🚨 異常'][r.lv]}</b>${body}<small>依據國健署嬰兒大便辨識卡與 AAP／NHS 等衛教資料整理，僅供參考，不能取代醫師診斷。拿不準就拍照給醫師看。</small></div>`;
}
function pdOf(k){return entriesOf(k).filter(e=>e.k==='other'&&e.o==='pd3').pop()}
function last24(){const n=Date.now();return allEntries().filter(e=>e.t>n-864e5&&e.t<=n+6e4)}
function ageMonths(t){if(!S.cfg.birth)return null;return (t-parseKey(S.cfg.birth).getTime())/(30.4375*864e5)}
function whoAt(sex,m){const T=WHO[sex];if(!T||m<0||m>12)return null;const i=Math.min(11,Math.floor(m)),f=m-i;return T[i].map((v,j)=>v+(T[i+1][j]-v)*f)}
function pctBand(sex,t,w){const p=whoAt(sex,ageMonths(t));if(!p)return '';
  const L=['第 3 百分位以下','第 3–15 百分位','第 15–50 百分位','第 50–85 百分位','第 85–97 百分位','第 97 百分位以上'];
  let i=0;while(i<5&&w>=p[i])i++;return L[i]}
function weightChart(){
  const sex=S.cfg.sex, ws=allEntries().filter(e=>e.k==='other'&&e.o==='weight'&&num(e.v)!=null);
  if(!S.cfg.birth||!WHO[sex])return `<div class="hint">在 ⚙️ 設定填好<b>出生日期</b>和<b>性別</b>，這裡就會畫出 WHO 成長曲線。</div>`;
  const pts=ws.map(e=>[ageMonths(e.t),num(e.v),e]).filter(p=>p[0]>=-0.05&&p[0]<=12);
  const maxM=Math.min(12,Math.max(3,Math.ceil((pts.length?Math.max(...pts.map(p=>p[0])):ageMonths(Date.now()))+1)));
  const T=WHO[sex], W=340,H=230,l=30,r=10,tp=10,b=24;
  const yMax=Math.ceil(Math.max(T[maxM][4],...pts.map(p=>p[1]))+0.3), yMin=Math.floor(Math.min(T[0][0],...pts.map(p=>p[1])));
  const X=m=>l+(m/maxM)*(W-l-r), Y=v=>tp+(1-(v-yMin)/(yMax-yMin))*(H-tp-b);
  const line=j=>{let d='';for(let m=0;m<=maxM;m+=0.25){const p=whoAt(sex,m);d+=(d?'L':'M')+X(m).toFixed(1)+','+Y(p[j]).toFixed(1)}return d};
  const band=(a,c)=>{let up='',dn=[];for(let m=0;m<=maxM;m+=0.25){const p=whoAt(sex,m);up+=(up?'L':'M')+X(m).toFixed(1)+','+Y(p[c]).toFixed(1);dn.unshift('L'+X(m).toFixed(1)+','+Y(p[a]).toFixed(1))}return up+dn.join('')+'Z'};
  let g='';
  for(let v=yMin;v<=yMax;v++)g+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l-5}" y="${Y(v)+4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`;
  for(let m=0;m<=maxM;m++)g+=`<text x="${X(m)}" y="${H-8}" font-size="10" text-anchor="middle" fill="var(--mute)">${m}</text>`;
  const ln=(j,lb)=>{const p=whoAt(sex,maxM);return `<path d="${line(j)}" fill="none" stroke="var(--feed)" stroke-opacity="${j===2?.8:.35}" stroke-width="${j===2?1.6:1}" ${j===2?'':'stroke-dasharray="3 3"'}/><text x="${W-r-2}" y="${Y(p[j])-3}" font-size="9" text-anchor="end" fill="var(--mute)">${lb}</text>`};
  const dots=pts.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="var(--danger)" stroke="var(--card)" stroke-width="1.5"/>`).join('')+(pts.length>1?`<path d="${pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="var(--danger)" stroke-width="1.5"/>`:'');
  const lw=ws[ws.length-1];
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
    <path d="${band(0,4)}" fill="var(--feed)" fill-opacity=".07"/><path d="${band(1,3)}" fill="var(--feed)" fill-opacity=".1"/>
    ${g}${ln(0,'3')}${ln(1,'15')}${ln(2,'50')}${ln(3,'85')}${ln(4,'97')}${dots}</svg>
    ${lw?`<div class="hint">最近體重 <b style="color:var(--ink)">${esc(lw.v)} kg</b>（${md(keyOf(new Date(lw.t)))}），約落在 <b style="color:var(--ink)">${pctBand(sex,lw.t,num(lw.v))||'—'}</b>。</div>`:'<div class="hint">還沒有體重紀錄。用「➕其他 → 體重」記錄，出生體重可以把日期改成生日來補記。</div>'}
    <div class="hint" style="font-size:11.5px">橫軸為月齡。曲線為 WHO 0–12 個月${sex==='boy'?'男':'女'}嬰體重標準（約略值）。百分位是參考，醫師更看重長期是否沿著同一條線成長。</div>`;
}
function visitSummary(){
  const today=keyOf(new Date()); let days=[];
  for(let i=1;i<=7;i++){const k=addDays(today,-i);const l=entriesOf(k);if(l.some(e=>e.k==='feed'))days.push([k,l])}
  if(!days.length)return '最近 7 天（不含今天）還沒有足夠的餵奶紀錄。';
  const n=days.length, all=days.flatMap(d=>d[1]);
  const s=summary(all), feeds=all.filter(e=>e.k==='feed').map(e=>{const x=nf(e);return x.bm+x.fm+x.hm}).filter(v=>v>0);
  const ft=all.filter(e=>e.k==='feed').map(e=>e.t).sort((a,b)=>a-b); const gaps=[];for(let i=1;i<ft.length;i++){const g=(ft[i]-ft[i-1])/36e5;if(g>0.5&&g<12)gaps.push(g)}
  const r1=v=>Math.round(v*10)/10, avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const spit=all.filter(e=>e.k==='other'&&e.o==='spit').length, pd=days.filter(d=>d[1].some(e=>e.k==='other'&&e.o==='pd3')).length;
  const ws=allEntries().filter(e=>e.k==='other'&&e.o==='weight'&&num(e.v)!=null);
  const age=ageDay(today), L=[];
  L.push(`【${S.cfg.name||'寶寶'} 回診摘要】${age?'出生第 '+age+' 天':''}`);
  L.push(`統計期間：${md(days[n-1][0])}–${md(days[0][0])}（${n} 天平均）`);
  L.push('');
  L.push(`🍼 每天奶量：${Math.round(s.ml/n)} ml（每天 ${r1(s.feeds/n)} 餐）`);
  if(feeds.length)L.push(`　每餐平均 ${Math.round(avg(feeds))} ml（${Math.min(...feeds)}–${Math.max(...feeds)} ml）`);
  if(gaps.length)L.push(`　餵奶間隔平均 ${r1(avg(gaps))} 小時`);
  if(mlSplit(s,'、'))L.push(`　奶種合計：${mlSplit(s,'、')} ml`);
  else if(s.hmMl===s.ml&&s.ml)L.push('　奶種：水解奶粉');
  if(s.breast)L.push(`　親餵 ${r1(s.breast/n)} 次/天`);
  {const sm=days.map(d=>sleepOn(d[0]).min),has=sm.filter(x=>x>0);if(has.length)L.push(`😴 睡眠：每天約 ${durTxt(has.reduce((a,b)=>a+b,0)/has.length)}（${has.length} 天有紀錄）`)}
  L.push(`💧 尿尿：每天 ${r1(s.pee/n)} 次`);
  L.push(`💩 大便：每天 ${r1(s.poop/n)} 次${s.bad?`，異常 ${s.bad} 次`:''}${s.watch?`，注意 ${s.watch} 次`:''}`);
  const colors={},types={};for(const e of all)if(e.k==='diaper'&&e.poop){if(e.pc)colors[e.pc]=(colors[e.pc]||0)+1;if(e.pt)types[e.pt]=(types[e.pt]||0)+1}
  const top=(o,A)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>lab(A,k)+' '+v).join('、');
  if(Object.keys(colors).length)L.push(`　顏色：${top(colors,PC)}`);
  if(Object.keys(types).length)L.push(`　性狀：${top(types,PT)}`);
  {const ts=all.filter(e=>e.k==='other'&&e.o==='temp'&&num(e.v)!=null);
   if(ts.length){const vs=ts.map(e=>num(e.v)),mx=Math.max(...vs),mn=Math.min(...vs),hot=ts.filter(e=>num(e.v)>=38),top=ts.find(e=>num(e.v)===mx);
     L.push(hot.length?`🌡️ 體溫：量 ${ts.length} 次，最高 ${mx.toFixed(1)}°C（${md(keyOf(new Date(top.t)))} ${hm(top.t)}）；38°C 以上共 ${hot.length} 次`:`🌡️ 體溫：量 ${ts.length} 次，${mn.toFixed(1)}–${mx.toFixed(1)}°C，無發燒`)}}
  if(spit)L.push(`🤮 吐奶：共 ${spit} 次（每天 ${r1(spit/n)} 次）`);
  L.push(`💊 益生菌＋D3：${pd}/${n} 天有吃`);
  if(ws.length){const lw=ws[ws.length-1];L.push(`⚖️ 體重：${lw.v} kg（${md(keyOf(new Date(lw.t)))}）${WHO[S.cfg.sex]?'，約 '+pctBand(S.cfg.sex,lw.t,num(lw.v)):''}`);
    const pv=ws.filter(e=>e.t<lw.t-6*864e5).pop()||(ws.length>1?ws[0]:null);
    if(pv){const dd=(lw.t-pv.t)/864e5;if(dd>=1)L.push(`　比 ${md(keyOf(new Date(pv.t)))} 增加 ${Math.round((num(lw.v)-num(pv.v))*1000)} g，平均每天 ${Math.round((num(lw.v)-num(pv.v))*1000/dd)} g`)}}
  return L.join('\n');
}
function summary(list){
  const s={feeds:0,ml:0,bmMl:0,fmMl:0,hmMl:0,breast:0,bmin:0,pee:0,poop:0,net:0,netN:0,warn:false,bad:0,watch:0,pw:{l:0,m:0,h:0,x:0}};
  for(const e of list){
    if(e.k==='feed'){const n=nf(e);s.feeds++; if(n.b){s.breast++;s.bmin+=n.L+n.R} s.bmMl+=n.bm; s.fmMl+=n.fm; s.hmMl+=n.hm; s.ml+=n.bm+n.fm+n.hm}
    if(e.k==='diaper'){if(e.pee){s.pee++;if(e.pw&&s.pw[e.pw]!=null)s.pw[e.pw]++} if(e.poop){s.poop++; const r=rate(e);if(r.lv===2){s.bad++;s.warn=true}else if(r.lv===1)s.watch++}
      const w=num(e.w),d=dry(); if(e.pee&&!e.poop&&w!=null&&d!=null&&w>d){s.net+=w-d;s.netN++}}
  }
  return s;
}

function describe(e){
  if(e.k==='feed'){
    const n=nf(e), names=[], parts=[], cnt=(n.b?1:0)+(n.hasBm?1:0)+(n.hasFm?1:0)+(n.hasHm?1:0);
    if(n.b){names.push('親餵');const lr=[n.L?'左 '+n.L:'',n.R?'右 '+n.R:''].filter(Boolean).join('・');if(lr)parts.push(lr+' 分')}
    if(n.hasBm){names.push(cnt>1?'母乳':'瓶餵母乳');parts.push((cnt>1?'母乳 ':'')+n.bm+' ml')}
    if(n.hasFm){names.push(cnt>1?'一般':'一般奶粉');parts.push((cnt>1?'一般 ':'')+n.fm+' ml')}
    if(n.hasHm){names.push(cnt>1?'水解':'水解奶粉');parts.push((cnt>1?'水解 ':'')+n.hm+' ml')}
    if((n.hasBm?1:0)+(n.hasFm?1:0)+(n.hasHm?1:0)>1)parts.push('共 '+(n.bm+n.fm+n.hm)+' ml');
    return {ic:'🍼',tt:names.join('＋')||'喝奶',dd:[parts.join('・'),e.note].filter(Boolean).join('　')};
  }
  if(e.k==='diaper'){
    const ic=(e.pee?'💧':'')+(e.poop?'💩':'');
    const tt=e.pee&&e.poop?'尿尿＋大便':e.pee?'尿尿':'大便';
    const parts=[];
    const w=num(e.w),d=dry();
    if(e.pee&&e.pw)parts.push('尿量'+lab(PW,e.pw));
    if(w!=null) parts.push('尿布 '+w+' g'+(d!=null&&w>d?'（淨 '+Math.round((w-d)*10)/10+' g）':''));
    let warn=false,lv=-1;
    if(e.poop){const c=PC.find(x=>x[0]===e.pc);const r=rate(e);lv=r.lv;warn=lv>=1;
      const mu=e.mu||e.pt==='mucus';
      const p=[c?c[1]:'',lab(PT,e.pt==='mucus'?'':e.pt),mu?'有黏液':'',e.pa?(e.pa==='x'?'滲便':lab(PA,e.pa)+'量'):''].filter(Boolean).join(' '); if(p)parts.push(p);
      if(e.ft&&e.ft.length)parts.push('喝：'+e.ft.map(x=>lab(FT,x)).join('＋'))}
    if(e.note)parts.push(e.note);
    return {ic,tt,dd:parts.join('・'),warn,lv};
  }
  if(e.o==='sleep'&&e.open)return {ic:'😴',tt:'睡眠中',dd:[hm(e.t)+' 起・已睡 '+durTxt(sleepMin(e)),e.note].filter(Boolean).join('　')};
  if(e.o==='sleep'){const m=sleepMin(e);return {ic:'😴',tt:'睡眠 '+durTxt(m),dd:[hm(e.t)+'–'+hm(e.t+m*6e4),e.note].filter(Boolean).join('　')}}
  const o=OT.find(x=>x[0]===e.o)||OT[7];
  return {ic:o[2],tt:o[1]+(e.v!=null&&e.v!==''?' '+e.v+(o[3]?' '+o[3]:''):''),dd:e.note||''};
}

// ---------- storage (Google Apps Script) ----------
const GS=(typeof google!=='undefined'&&google.script&&google.script.run)?google.script.run:null;
function call(fn,...args){return new Promise((res,rej)=>GS.withSuccessHandler(res).withFailureHandler(rej)[fn](...args))}
const wq={}; let pending=0;
function enqueue(path,fn){pending++;const p=(wq[path]||Promise.resolve()).catch(()=>{}).then(fn).finally(()=>{pending--});wq[path]=p;return p}
function saveLocal(){try{const o={cfg:S.cfg,days:{}};for(const k in S.days){o.days[k]={};for(const id in S.days[k])o.days[k][id]=JSON.stringify(S.days[k][id])}localStorage.setItem(LS_KEY,JSON.stringify(o))}catch(_){}}
function loadLocal(){try{const o=JSON.parse(localStorage.getItem(LS_KEY)||'null');if(!o)return;S.cfg={...S.cfg,...(o.cfg||{})};for(const k in o.days||{})S.days[k]=parseDay({entries:o.days[k]})}catch(_){}}
const CACHE_KEY='babylog-cache-v1';
function saveCache(){if(!GS)return;try{const o={cfg:S.cfg,days:{}};for(const k in S.days){if(S.fetched[k]==='old')continue;o.days[k]={};for(const id in S.days[k])o.days[k][id]=JSON.stringify(S.days[k][id])}localStorage.setItem(CACHE_KEY,JSON.stringify(o))}catch(_){}}
function loadCache(){try{const o=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');if(!o)return false;S.cfg={...S.cfg,...(o.cfg||{})};for(const k in o.days||{})S.days[k]=parseDay({entries:o.days[k]});return true}catch(_){return false}}
function sumText(e){const d=describe(e);return d.tt+(d.dd?' '+d.dd:'')}

async function putEntry(k,entry){
  S.days[k]=S.days[k]||{}; S.days[k][entry.id]=entry; render();
  if(!GS){saveLocal();return}
  saveCache();
  await enqueue('e',()=>call('putEntry',k,entry.id,JSON.stringify(entry),sumText(entry)));
}
async function dropEntry(k,id){
  if(S.days[k])delete S.days[k][id]; render();
  if(!GS){saveLocal();return}
  saveCache();
  await enqueue('e',()=>call('putEntry',k,id,'',''));
}
async function saveCfg(){
  render();
  if(!GS){saveLocal();return}
  await enqueue('c',()=>call('saveCfg',{name:S.cfg.name||'',birth:S.cfg.birth||'',dry:S.cfg.dry||'',sex:S.cfg.sex||'',target:S.cfg.target||''}));
}
function writeFail(e){
  console.error(e);
  toast('沒存成功，請檢查網路後再試');
}
function applyAll(r){
  if(pending>0)return false;
  const keep={};for(const k in S.days)if(!(k in r.days)&&S.fetched[k]==='old')keep[k]=S.days[k];
  S.days=keep;for(const k in r.days)S.days[k]=parseDay({entries:r.days[k]});
  if(r.cfg)S.cfg={name:r.cfg.name||'',birth:r.cfg.birth||'',dry:r.cfg.dry||'',sex:r.cfg.sex||'',target:r.cfg.target||''};
  return true;
}
let lastSync=0;
async function sync(){
  if(!GS||document.hidden)return;
  try{const r=await call('loadAll',60);if(applyAll(r)){S.mode='cloud';S.slow=false;S.syncing=false;lastSync=Date.now();saveCache();render()}}
  catch(e){console.error(e);S.syncing=false;S.mode=(S.mode==='cloud'||S.mode==='cached')?S.mode:'cloud-error';render()}
}

// ---------- main render ----------
// ---------- 快速記 ----------
function qLast(e){if(!e)return '<span class="ql"><b>—</b><i>還沒有紀錄</i></span>';const m=Math.max(0,Math.floor((Date.now()-e.t)/6e4));return `<span class="ql"><b>${hm(e.t)}</b><i>${m>=60?Math.floor(m/60)+' 小時 ':''}${m%60} 分前</i></span>`}
function renderQuick(){
  const os=openSleep(),now=Date.now();
  const feeds=allEntries().filter(e=>e.k==='feed'&&e.t<=now+6e4),lf=feeds[feeds.length-1];
  const ago=t=>{const m=Math.max(0,Math.floor((now-t)/6e4));return (m>=60?Math.floor(m/60)+' 小時 ':'')+(m%60)+' 分前'};
  const lastOf=f=>{const x=allEntries().filter(f).pop();return x?`${hm(x.t)}・${ago(x.t)}`:'—'};
  const tg=num(S.cfg.target)||130;
  let banner='';
  if(S.mode==='cloud-error')banner='<div class="banner">讀不到試算表，按了也存不進去。請確認網路與登入帳號。</div>';
  else if(S.slow)banner='<div class="banner">連線較慢，資料可能不是最新的。</div>';
  const keepUndo=(document.getElementById('qundo')||{}).innerHTML||'';
  document.getElementById('app').innerHTML=`
  <div class="qtop"><b>${esc(S.cfg.name||'寶寶')}・快速記</b><span>${hm(now)}${S.syncing?'・同步中…':''}</span></div>${banner}
  <div class="qgrid">
    <button class="qb q-feed" data-a="qfeed"><span class="qi">🍼</span><span class="qt">喝奶</span>${qLast(lf)}${lf?(()=>{const n=nf(lf),ml=n.bm+n.fm+n.hm;return `<span class="qml">喝了 ${ml?ml+' ml':(n.b?'親餵':'—')}</span>`})():''}${(()=>{const n=nextInfo();if(!n)return '';const now=Date.now(),st=now<n.A?'':now<n.F?' soon':' over';return `<span class="qnext${st}">${st===' over'?'已超過 4 小時':'<small>下一餐</small>'+hm(n.A)+'–'+hm(n.B)}</span>`})()}<small>按下記 ${tg} ml</small></button>
    <button class="qb q-pee" data-a="qpee"><span class="qi">💧</span><span class="qt">尿尿</span>${qLast(allEntries().filter(e=>e.k==='diaper'&&e.pee).pop())}</button>
    <button class="qb q-poop" data-a="qpoop"><span class="qi">💩</span><span class="qt">大便</span>${qLast(allEntries().filter(e=>e.k==='diaper'&&e.poop).pop())}</button>
    <button class="qb ${os?'q-wake':'q-sleep'}" data-a="${os?'sleepend':'sleepstart'}"><span class="qi">${os?'☀️':'😴'}</span><span class="qt">${os?'起床':'睡覺'}</span>${os?`<span class="ql"><b>${durTxt(sleepMin(os))}</b><i>${hm(os.t)} 起</i></span>`:`<span class="ql"><b>${durTxt(sleepOn(keyOf(new Date())).min)}</b><i>今日共</i></span>`}</button>
  </div>
  <div id="qundo">${keepUndo}</div>`;
}
let qUndoTimer=null;
function qShowUndo(k,entry,label){
  const el=document.getElementById('qundo');if(!el)return;
  el.innerHTML=`<div class="qundo"><span>✓ 已記錄 ${hm(entry.t)} ${label}</span><button data-a="qundo" data-k="${k}" data-id="${esc(entry.id)}">復原</button></div>`;
  clearTimeout(qUndoTimer);qUndoTimer=setTimeout(()=>{const e2=document.getElementById('qundo');if(e2)e2.innerHTML=''},6000);
}
async function qRecord(kind){
  if(!S.canWrite)return;
  const t=Date.now(),k=keyOf(new Date(t)),id=uid(),tg=num(S.cfg.target)||130;
  const entry=kind==='feed'?{id,k:'feed',t,hm:tg,q:1}:kind==='pee'?{id,k:'diaper',t,pee:true,poop:false,q:1}:{id,k:'diaper',t,pee:false,poop:true,ft:['hm'],q:1};
  const label=kind==='feed'?'喝奶 '+tg+' ml':kind==='pee'?'尿尿':'大便';
  try{const p=putEntry(k,entry);qShowUndo(k,entry,label);try{navigator.vibrate&&navigator.vibrate(40)}catch(_){}await p}catch(err){writeFail(err)}
}
function render(){try{render_()}catch(err){console.error(err);const d=document.getElementById('app');d.innerHTML='<div style="background:#c0392b;color:#fff;padding:10px 12px;border-radius:10px;font-size:13px;word-break:break-all">畫面出錯了，請截圖給 Claude：<br>'+String(err&&err.stack||err).replace(/</g,'&lt;').slice(0,600)+'</div>'}}
function render_(){
  if(S.quick){renderQuick();return}
  const k=S.view, today=keyOf(new Date());
  if(GS && (S.mode==='cloud'||S.mode==='cached') && !S.days[k] && !S.fetched[k] && k<addDays(keyOf(new Date()),-59)){S.fetched[k]='old'; call('loadDay',k).then(e=>{S.days[k]=parseDay({entries:e});render()}).catch(()=>{})}
  const list=entriesOf(k), isToday=k===today, sm=summary(list), s24=isToday?summary(last24()):null, dl=dayLabel(k), age=ageDay(k);
  const pd=list.filter(e=>e.k==='other'&&e.o==='pd3').pop();
  const name=S.cfg.name||'寶寶';
  let banner='';
  if(S.mode==='local') banner='<div class="banner">目前是本機測試模式，紀錄只存在這個瀏覽器裡。</div>';
  else if(S.mode==='cloud-error') banner='<div class="banner">讀不到試算表。請確認你登入的是被分享的 Google 帳號，再重新整理。</div>';
  else if(S.slow&&S.mode==='cached') banner='<div class="banner">還沒連上試算表，先顯示上次的資料。</div>';
  else if(S.slow) banner='<div class="banner">連線較慢，畫面上的資料可能不是最新的。</div>';
  if(!S.canWrite) banner+='<div class="banner">你目前只能查看，無法新增紀錄。</div>';

  // weight latest
  const wts=allEntries().filter(e=>e.k==='other'&&e.o==='weight'&&num(e.v)!=null);
  const lw=wts.length?wts[wts.length-1]:null;

  let rows=list.slice().reverse().map(e=>{const d=describe(e);return `<button class="row" data-edit="${esc(e.id)}" data-day="${k}"><div class="tm">${hm(e.t)}</div><div class="ic">${d.ic}</div><div class="bd"><div class="tt">${esc(d.tt)}${badge(d.lv)}${e.q?'<span class="bdg bq">待補</span>':''}</div>${d.dd?`<div class="dd ${d.warn?'warn':''}">${d.warn?'⚠️ ':''}${esc(d.dd)}</div>`:''}</div></button>`}).join('');
  if(!rows) rows=`<div class="empty">${S.mode==='init'||S.mode==='cloud-loading'?'載入中…':'這天還沒有紀錄，點下方按鈕開始記'}</div>`;

  document.getElementById('app').innerHTML=`
  <div class="top">
    <div><h1>${esc(name)}的日誌</h1><div class="sub">${age?'出生第 '+age+' 天':'<span style="opacity:.8">在設定填生日可顯示天數</span>'}${lw?'・最近體重 '+esc(lw.v)+' kg':''}${S.syncing?'<span class="syncing">・同步中…</span>':''}</div></div>
    <div style="display:flex;gap:8px"><button class="iconbtn" data-a="stats" aria-label="統計">📊</button><button class="iconbtn" data-a="settings" aria-label="設定">⚙️</button></div>
  </div>
  ${banner}
  <div class="datenav">
    <button data-a="prev" aria-label="前一天">‹</button>
    <div class="d"><label class="dl">${dl.main} <span class="cal">📅</span><input type="date" class="dpick" value="${k}" max="${today}"></label><small>${dl.rel}${k!==today?' ・ <span data-a="today" style="color:var(--feed)">回今天</span>':''}</small></div>
    <button data-a="next" aria-label="後一天" ${k>=today?'disabled':''}>›</button>
  </div>
  <div class="since" id="since"></div>
  <button class="daily ${pd?'done':''}" data-a="pd3">${pd?`<span class="ck">✓</span><span>益生菌＋D3</span><small>${hm(pd.t)} 已吃</small>`:`<span class="ck"></span><span>益生菌＋D3</span><small>${isToday?'今天還沒吃，點一下記錄':'這天沒有紀錄'}</small>`}</button>
  <div id="sleepcard">${sleepCard(k)}</div>
  <div class="tilecap">${isToday?'今天（從 0 點起）':dl.main+' 全天'}</div>
  <div class="tiles">
    <div class="tile feed"><div class="l">🍼 喝奶</div><div class="n">${sm.feeds}<small>次</small></div><div class="x">${sm.ml?'<b>'+sm.ml+' ml</b>':''}${mlSplit(sm,'<br>',true)?'<br>'+mlSplit(sm,'<br>',true):''}${sm.breast?(sm.ml?'<br>':'')+'親餵 '+sm.breast+' 次':''}${!sm.ml&&!sm.breast?'—':''}</div></div>
    <div class="tile pee"><div class="l">💧 尿尿</div><div class="n">${sm.pee}<small>次</small></div><div class="x">${pwTxt(sm)||(sm.netN?'淨尿 '+Math.round(sm.net)+' g':'—')}</div></div>
    <div class="tile poop"><div class="l">💩 大便</div><div class="n">${sm.poop}<small>次</small></div><div class="x" ${sm.bad?'style="color:var(--danger)"':sm.watch?'style="color:var(--pee)"':''}>${sm.bad?'🚨 異常 '+sm.bad+' 次':sm.watch?'⚠️ 注意 '+sm.watch+' 次':sm.poop?'✓ 皆正常':'—'}</div></div>
    <div class="tile temp"><div class="l">🌡️ 體溫</div>${(()=>{const ts=list.filter(e=>e.k==='other'&&e.o==='temp'&&num(e.v)!=null);return ts.length?`<div class="tl">${ts.map(e=>`<div class="${num(e.v)>=38?'hot':''}"><span>${hm(e.t)}</span><b>${num(e.v).toFixed(1)}°</b></div>`).join('')}</div>`:'<div class="x">—</div>'})()}</div>
  </div>
  ${s24?`<div class="d24"><b>過去 24 小時</b><span>🍼 ${s24.feeds} 次${s24.ml?'・'+s24.ml+' ml':''}</span><span>💧 ${s24.pee}</span><span>💩 ${s24.poop}</span></div>`:''}
  <div class="secthead"><h2>時間軸</h2><button class="linkbtn" data-a="copy">📋 複製給 LINE</button></div>
  <div class="list">${rows}</div>`;
  updateSince();
  document.querySelectorAll('#bar button').forEach(b=>b.disabled=!S.canWrite);
}

function updateSince(){
  const el=document.getElementById('since'); if(!el)return;
  const feeds=allEntries().filter(e=>e.k==='feed'&&e.t<=Date.now()+6e4);
  const last=feeds[feeds.length-1];
  if(!last){el.innerHTML='<div><div class="lbl">距離上次餵奶</div><div class="big">—</div></div><div class="det">還沒有餵奶紀錄</div>';return}
  const m=Math.max(0,Math.floor((Date.now()-last.t)/6e4));
  const h=Math.floor(m/60), mm=m%60;
  const d=describe(last);
  const sameDay=keyOf(new Date(last.t))===keyOf(new Date());
  const w=nextWindow(last), A=last.t+w.a*36e5, B=last.t+w.b*36e5, F=last.t+4*36e5, now=Date.now();
  const st=now<A?'':now<F?'soon':'over';
  const tg=num(S.cfg.target)||130;
  const why=(w.early?`<span class="why">小餐（這餐 ${w.ml} ml），可能更早餓</span>`:'')+`<span class="base">基準設為 <b>${tg} ml</b>，低於可能提早。<span class="nw">奶量增加記得改基準<button class="tgbtn" data-a="target">改基準</button></span></span>`;
  const four=w.early?`　<span class="four">4 小時：${hm(F)}</span>`:'';
  const hh=x=>Math.floor(x)+(x%1?'個半':''), span=`${hh(w.a)}–${hh(w.b)}小時`;
  const nx=st===''?`下一餐約 <b>${hm(A)}–${hm(B)}</b> <span class="rel">（${span}）</span>${four}${why}`:st==='soon'?`<b>該準備喝奶囉！</b>（${hm(A)}–${hm(B)}，${span}）${four}${why}`:`<b>已超過 4 小時</b>（${hm(F)}）${why}`;
  el.className='since '+st;
  el.innerHTML=`<div class="sinceTop"><div><div class="lbl">距離上次餵奶</div><div class="big">${h?h+' 小時 ':''}${mm} 分</div></div><div class="det">${sameDay?'':md(keyOf(new Date(last.t)))+' '}${hm(last.t)}<br>${esc(d.tt)} ${esc(d.dd.split('　')[0])}</div></div><div class="next">⏰ ${nx}</div><button class="sharebtn" data-a="share">📤 傳給家人</button>`;
}

// ---------- sheet ----------
const ov=document.getElementById('ov'), sheet=document.getElementById('sheet');
function openSheet(type,entry,dayKey){
  S.sheet=type;
  if(type==='entry'){
    const now=new Date();
    const k=dayKey||S.view;
    const t = entry ? new Date(entry.t) : (k===keyOf(now)?now:new Date(parseKey(k).setHours(now.getHours(),now.getMinutes())));
    S.draft = entry ? (entry.k==='feed'?feedDraft(entry,entry.id,entry.note):{...entry}) : null;
    if(S.draft) S.draft._old={k,id:entry.id};
    S.draft = S.draft || newDraft(arguments[3]);
    if(S.draft.o==='sleep'&&(S.draft.min==null||S.draft.open)){S.draft.min=Math.round(sleepMin(S.draft));if(S.draft.open)S.draft._wasOpen=1;delete S.draft.open}
    if(!entry&&S.draft.k==='diaper')S.draft.ft=['hm'];
    const t2=S.draft._sleepNew?new Date(t.getTime()-S.draft.min*6e4):t; delete S.draft._sleepNew;
    S.draft._date=keyOf(t2); S.draft._time=pad(t2.getHours())+':'+pad(t2.getMinutes());
  }
  renderSheet(); ov.classList.add('on');
}
function newDraft(kind){
  const id=uid();
  if(kind==='feed')return feedDraft(null,id,'');
  if(kind==='pee')return {id,k:'diaper',pee:true,poop:false,w:'',note:''};
  if(kind==='poop')return {id,k:'diaper',pee:false,poop:true,w:'',pc:'',pt:'',pa:'',note:''};
  if(kind==='sleep')return {id,k:'other',o:'sleep',min:60,note:'',_sleepNew:1};
  if(kind==='temp'){const lt=allEntries().filter(e=>e.k==='other'&&e.o==='temp'&&num(e.v)!=null).pop();return {id,k:'other',o:'temp',v:lt?String(lt.v):'36.8',note:''}}
  return {id,k:'other',o:'note',v:'',note:''};
}
function feedDraft(src,id,note){
  if(!src){const lf=allEntries().filter(e=>e.k==='feed').pop();const n=lf?nf(lf):null;const tot=n?(n.bm+n.fm+n.hm):0;
    return {id,k:'feed',on:{b:false,bm:false,fm:false,hm:true},L:10,R:10,bm:60,fm:60,hm:tot>0?tot:60,note:''}}
  const n=nf(src);
  return {id,k:'feed',on:{b:n.b,bm:n.hasBm,fm:n.hasFm,hm:n.hasHm},L:n.L||10,R:n.R||10,bm:n.hasBm?n.bm:60,fm:n.hasFm?n.fm:60,hm:n.hasHm?n.hm:60,note:note||''};
}
function closeSheet(){ov.classList.remove('on');S.sheet=null;S.draft=null}

function timeBlock(d,label){
  return `<div class="fld"><span class="lab">${label||'時間'}</span><div class="timerow">
    <input class="inp" type="date" data-f="_date" value="${d._date}" style="flex:1.2">
    <input class="inp" type="time" data-f="_time" value="${d._time}" style="flex:1">
  </div><div class="chips" style="margin-top:8px">
    <button class="chip sm" data-a="tnow" data-v="0">現在</button><button class="chip sm" data-a="tnow" data-v="10">10 分前</button><button class="chip sm" data-a="tnow" data-v="30">30 分前</button><button class="chip sm" data-a="tnow" data-v="60">1 小時前</button>
  </div></div>`;
}
function noteBlock(d,ph){return `<div class="fld"><label>備註</label><input class="inp w100" data-f="note" value="${esc(d.note||'')}" placeholder="${ph||'選填'}"></div>`}
function actionsBlock(d){return `<div class="actions">${d._old?'<button class="btn del" data-a="del">刪除</button>':''}<button class="btn" data-a="save">${d._old?'更新':'儲存'}</button></div>`}

function renderSheet(){
  const d=S.draft;
  if(S.sheet==='entry'){
    let h='';
    if(d.k==='feed'){
      h+=`<h3>🍼 喝奶<button data-a="close">取消</button></h3>${timeBlock(d)}
      <div class="fld"><span class="lab">這次喝了哪些（可複選）</span><div class="tog t4">
        <button class="p0 ${d.on.b?'on':''}" data-a="feedon" data-f="b">🤱<br>親餵</button>
        <button class="p0 ${d.on.bm?'on':''}" data-a="feedon" data-f="bm">🍼<br>瓶餵母乳</button>
        <button class="p0 ${d.on.fm?'on':''}" data-a="feedon" data-f="fm">🥛<br>一般奶粉</button>
        <button class="p0 ${d.on.hm?'on':''}" data-a="feedon" data-f="hm">🧪<br>水解奶粉</button>
      </div></div>`;
      if(d.on.b){
        h+=`<div class="fld"><span class="lab">親餵時間（分鐘）</span><div class="lr">
          ${['L','R'].map(s=>`<div class="stepper"><div class="lab" style="font-size:13px;color:var(--mute)">${s==='L'?'左邊':'右邊'}</div><div class="v">${d[s]||0}<small>分</small></div><div class="btns"><button data-a="step" data-f="${s}" data-v="-1">−</button><button data-a="step" data-f="${s}" data-v="1">+</button></div></div>`).join('')}
        </div><div class="chips" style="margin-top:8px">${[0,5,10,15,20].map(n=>`<button class="chip sm" data-a="both" data-v="${n}">兩邊各 ${n}</button>`).join('')}</div></div>`;
      }
      for(const [f,name] of [['bm','瓶餵母乳'],['fm','一般奶粉'],['hm','水解奶粉']]){ if(!d.on[f])continue;
        h+=`<div class="fld"><span class="lab">${name}（ml）</span><div class="stepper"><button data-a="step" data-f="${f}" data-v="-10">−</button><div class="v">${d[f]||0}<small>ml</small></div><button data-a="step" data-f="${f}" data-v="10">+</button></div>
        <div class="chips" style="margin-top:8px">${ML_CHIPS.map(n=>`<button class="chip sm ${d[f]===n?'on':''}" data-a="set" data-f="${f}" data-v="${n}" data-n="1">${n}</button>`).join('')}</div></div>`;
      }
      if((d.on.bm?1:0)+(d.on.fm?1:0)+(d.on.hm?1:0)>1) h+=`<div class="hint" style="margin:-6px 0 14px;text-align:right">合計 <b style="color:var(--ink)">${(d.on.bm?d.bm||0:0)+(d.on.fm?d.fm||0:0)+(d.on.hm?d.hm||0:0)} ml</b></div>`;
      if(!d.on.b&&!d.on.bm&&!d.on.fm&&!d.on.hm) h+=`<div class="hint" style="margin-bottom:14px">請至少選一種</div>`;
      h+=noteBlock(d,'例：喝完打嗝、有點吐')+actionsBlock(d);
    } else if(d.k==='diaper'){
      const w=num(d.w), dr=dry();
      h+=`<h3>${d.poop&&!d.pee?'💩 大便':d.pee&&!d.poop?'💧 尿尿':'🧷 換尿布'}<button data-a="close">取消</button></h3>${timeBlock(d)}
      <div class="fld"><div class="tog"><button class="p1 ${d.pee?'on':''}" data-a="tog" data-f="pee">💧 有尿</button><button class="p2 ${d.poop?'on':''}" data-a="tog" data-f="poop">💩 有便</button></div></div>
      ${d.pee?`<div class="fld"><span class="lab">尿量（用手摸尿布的感覺）</span><div class="chips">${PW.map(x=>`<button class="chip ${d.pw===x[0]?'on':''}" data-a="set" data-f="pw" data-v="${x[0]}">${x[1]}</button>`).join('')}</div><div class="hint">偏輕＝只有一點濕　適中＝一般　偏重＝沉甸甸　很重＝快滿或會漏</div></div>`:''}`;
      if(d.poop){
        h+=`<div class="fld"><span class="lab">最近喝的奶（不同的奶，便便會不一樣）</span><div class="chips">${FT.map(x=>`<button class="chip ${(d.ft||[]).includes(x[0])?'on':''}" data-a="ft" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>
        <div class="fld"><span class="lab">顏色</span><div class="sw">${PC.map(x=>`<button data-a="set" data-f="pc" data-v="${x[0]}" class="${d.pc===x[0]?'on':''}"><i style="background:${x[2]}"></i>${x[1]}</button>`).join('')}</div></div>
        <div class="fld"><span class="lab">性狀</span><div class="chips">${PT.map(x=>`<button class="chip ${d.pt===x[0]?'on':''}" data-a="set" data-f="pt" data-v="${x[0]}">${x[1]}</button>`).join('')}<button class="chip ${d.mu?'on':''}" data-a="mu">有黏液</button></div></div>
        ${ratingBox(d)}
        <div class="fld"><span class="lab">份量</span><div class="seg">${PA.map(x=>`<button data-a="set" data-f="pa" data-v="${x[0]}" class="${d.pa===x[0]?'on':''}">${x[1]}</button>`).join('')}</div></div>`;
      }
      h+=noteBlock(d)+actionsBlock(d);
    } else if(d.o==='sleep'){
      if(d._edate==null){const st=new Date((d._date||'')+'T'+(d._time||'00:00')).getTime(),en=new Date((isFinite(st)?st:Date.now())+(Number(d.min)||0)*6e4);d._edate=keyOf(en);d._etime=pad(en.getHours())+':'+pad(en.getMinutes())}
      h+=`<h3>😴 睡眠<button data-a="close">取消</button></h3>${timeBlock(d,'開始時間')}
      <div class="fld"><span class="lab">結束時間</span><div class="timerow">
        <input class="inp" type="date" data-f="_edate" value="${d._edate}" style="flex:1.2">
        <input class="inp" type="time" data-f="_etime" value="${d._etime}" style="flex:1">
      </div><div class="chips" style="margin-top:8px"><button class="chip sm" data-a="enow">現在醒來</button>${d._wasOpen?'<button class="chip sm" data-a="keepopen">還在睡（只改開始時間）</button>':''}</div></div>
      <div class="hint" style="margin:-4px 0 14px">共 <b id="sdur" style="color:var(--ink)">${sleepDurTxt(d)}</b></div>
      ${noteBlock(d,'例：包巾、抱睡、小睡')}${actionsBlock(d)}`;
    } else if(d.o==='temp'){
      const v=num(d.v);
      h+=`<h3>🌡️ 體溫<button data-a="close">取消</button></h3>${timeBlock(d)}
      <div class="fld"><span class="lab">體溫（°C）</span><div class="stepper"><button data-a="tstep" data-v="-0.1">−</button><div class="v">${v!=null?v.toFixed(1):'—'}<small>°C</small></div><button data-a="tstep" data-v="0.1">+</button></div>
      <div class="chips" style="margin-top:8px">${['36.5','36.8','37.0','37.2','37.5','38.0'].map(x=>`<button class="chip sm ${v!=null&&v.toFixed(1)===x?'on':''}" data-a="set" data-f="v" data-v="${x}">${x}</button>`).join('')}</div>
      ${v!=null&&v>=38?'<div class="alert">⚠️ 3 個月以下的寶寶體溫 38°C 以上，建議盡快就醫或聯絡小兒科。</div>':''}</div>
      ${noteBlock(d,'例：耳溫、洗完澡後量')}${actionsBlock(d)}`;
    } else {
      const o=OT.find(x=>x[0]===d.o)||OT[0];
      h+=`<h3>➕ 其他紀錄<button data-a="close">取消</button></h3>${timeBlock(d)}
      <div class="fld"><span class="lab">項目</span><div class="chips">${OT.filter(x=>x[0]!=='temp'&&x[0]!=='sleep').map(x=>`<button class="chip ${d.o===x[0]?'on':''}" data-a="set" data-f="o" data-v="${x[0]}">${x[2]} ${x[1]}</button>`).join('')}</div></div>
      ${o[3]?`<div class="fld"><label>${o[1]}（${o[3]}）</label><input class="inp w100" type="number" inputmode="decimal" step="any" data-f="v" value="${esc(d.v??'')}" placeholder="${o[0]==='temp'?'例：37.2':o[0]==='weight'?'例：3.45':o[0]==='height'?'例：52':'例：2.5'}"></div>`:''}
      ${noteBlock(d,o[0]==='med'?'例：維他命D 1滴':o[0]==='spit'?'例：量多、噴射狀':'選填')}${actionsBlock(d)}`;
    }
    sheet.innerHTML=h; return;
  }
  if(S.sheet==='settings'){
    sheet.innerHTML=`<h3>⚙️ 設定<button data-a="close">完成</button></h3>
    <div class="fld"><label>寶寶名字／小名</label><input class="inp w100" data-c="name" value="${esc(S.cfg.name||'')}" placeholder="寶寶"></div>
    <div class="fld"><label>出生日期</label><input class="inp w100" type="date" data-c="birth" value="${esc(S.cfg.birth||'')}"></div>
    <div class="fld"><label>性別（用於成長曲線）</label><select class="inp w100" data-c="sex"><option value="">未設定</option><option value="boy" ${S.cfg.sex==='boy'?'selected':''}>男</option><option value="girl" ${S.cfg.sex==='girl'?'selected':''}>女</option></select></div>
    <div class="fld"><label>乾尿布重量（g）</label><input class="inp w100" type="number" inputmode="decimal" data-c="dry" value="${esc(S.cfg.dry||'')}" placeholder="秤一片新尿布，例：22"><div class="hint">填了之後，尿尿紀錄會自動算出淨尿量（1 g ≈ 1 ml）。換尿布品牌或尺寸時記得更新。</div></div>
    <div class="actions"><button class="btn" data-a="savecfg">儲存設定</button></div>
    <div class="fld" style="margin-top:22px"><span class="lab">資料</span><div class="actions" style="margin:0"><button class="btn sec" data-a="csv">📋 複製全部紀錄（CSV）</button></div><div class="actions" style="margin:10px 0 0"><button class="btn sec" data-a="import">📥 匯入舊資料（搬家用）</button></div><div class="hint">可貼到 Excel 或 Google 試算表。${S.mode==='local'?'目前資料只存在這台裝置。':'資料存在雲端，用同一個連結開就能看到。'}</div></div>`;
    return;
  }
  if(S.sheet==='stats'){
    const end=S.view, rows=[]; let max=1;
    for(let i=0;i<7;i++){const k=addDays(end,-i);const sm=summary(entriesOf(k));rows.push([k,sm]);if(sm.ml>max)max=sm.ml}
    sheet.innerHTML=`<h3>📊 近 7 天<button data-a="close">關閉</button></h3>
    <table class="st"><tr><th>日期</th><th>餵奶</th><th>奶量</th><th>親餵</th><th>尿</th><th>便</th></tr>
    ${rows.map(([k,s])=>`<tr><td>${md(k)}${ageDay(k)?`<div style="font-size:11px;color:var(--mute)">第${ageDay(k)}天</div>`:''}</td><td>${s.feeds||'—'}</td><td>${s.ml?s.ml:'—'}${mlSplit(s,' ',true)?`<div style="font-size:11px;color:var(--mute)">${mlSplit(s,' ',true)}</div>`:''}<div class="mlbar" style="width:${Math.round(s.ml/max*100)}%;margin-left:auto"></div></td><td>${s.bmin?s.bmin+'分':'—'}</td><td>${s.pee||'—'}</td><td>${s.poop||'—'}${s.bad?' 🚨':s.watch?' ⚠️':''}</td></tr>`).join('')}
    </table>
    <div class="actions" style="margin-top:14px"><button class="btn sec" data-a="visit">🩺 回診摘要</button></div>
    <div class="fld" style="margin-top:18px"><span class="lab">體重成長曲線</span>${weightChart()}</div>
    ${(()=>{const w=allEntries().filter(e=>e.k==='other'&&e.o==='weight'&&num(e.v)!=null).slice(-6).reverse();return w.length?`<div class="fld" style="margin-top:18px"><span class="lab">體重紀錄</span>${w.map(e=>`<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)"><span>${md(keyOf(new Date(e.t)))}</span><b>${esc(e.v)} kg</b></div>`).join('')}</div>`:''})()}
    <div class="hint" style="margin-top:12px">奶量只算瓶餵（母乳＋配方），親餵以分鐘計。</div>`;
    return;
  }
  if(S.sheet==='target'){
    sheet.innerHTML=`<h3>🍼 改基準奶量<button data-a="close">取消</button></h3>
    <div class="fld"><span class="lab">一餐的基準奶量</span><div class="stepper"><button data-a="tgstep" data-v="-10">−</button><div class="v">${S._tg}<small>ml</small></div><button data-a="tgstep" data-v="10">+</button></div></div>
    <div class="actions"><button class="btn" data-a="tgsave">儲存</button></div>`;
    return;
  }
  if(S.sheet==='import'){
    sheet.innerHTML=`<h3>📥 匯入舊資料<button data-a="close">取消</button></h3>
    <div class="hint" style="margin:0 0 8px">在舊的 Claude 版按「⚙️ → 📦 搬家用」，一段一段複製過來，每段貼上後按匯入。重複匯入不會產生重複紀錄。</div>
    <textarea class="cp" id="imp" placeholder="貼在這裡"></textarea>
    <div class="actions"><button class="btn" data-a="doimport">匯入</button></div>`;
    return;
  }
  if(S.sheet==='share'){
    const t=shareText();
    const sub=S._shsub||'';
    const btns=sub==='img'?`<button class="sbtn pri" data-a="shimg" data-v="share">📤 分享（LINE 等）</button><button class="sbtn" data-a="shimg" data-v="dl">⬇️ 下載圖片</button><button class="sbtn ghost" data-a="shsub" data-v="">← 返回</button>`
      :sub==='txt'?`<a class="sbtn line" href="https://line.me/R/msg/text/?${encodeURIComponent(t)}" target="_blank" rel="noopener">💬 用 LINE 傳</a><button class="sbtn" data-a="shcopy">📋 複製文字</button><button class="sbtn ghost" data-a="shsub" data-v="">← 返回</button>`
      :`<button class="sbtn pri" data-a="shsub" data-v="img">🖼️ 圖片分享</button><button class="sbtn" data-a="shsub" data-v="txt">💬 文字分享</button>`;
    sheet.innerHTML=`<h3>📤 傳給家人<button data-a="close">關閉</button></h3>
    <div class="shwrap"><img id="shimg" alt="" class="shimg"></div>
    <div class="sgrid">${btns}</div>
    <textarea class="cp" id="shtxt" readonly style="display:none;height:150px;margin-top:10px">${esc(t)}</textarea>
    <p class="hint shhint">傳不出去的話，直接截圖上面這張卡片也可以。</p>`;
    try{document.getElementById('shimg').src=S._shimg||(S._shimg=shareCanvas().toDataURL('image/png'))}catch(_){}
    return;
  }
  if(S.sheet==='visit'){
    S._copy=visitSummary();
    sheet.innerHTML=`<h3>🩺 回診摘要<button data-a="close">關閉</button></h3><textarea class="cp" readonly style="height:340px">${esc(S._copy)}</textarea>
    <div class="actions"><button class="btn" data-a="copyvisit">📋 複製</button></div><div class="hint">取最近 7 天（不含今天）有餵奶紀錄的日子平均。看診時可以直接給醫師看。</div>`;
    return;
  }
  if(S.sheet==='copybox'){
    sheet.innerHTML=`<h3>📋 長按全選複製<button data-a="close">關閉</button></h3><textarea class="cp" readonly>${esc(S._copy||'')}</textarea>`;
    setTimeout(()=>{const t=sheet.querySelector('textarea');t&&t.select()},50);
  }
}

// ---------- copy ----------
function dayText(k){
  const list=entriesOf(k), s=summary(list), age=ageDay(k);
  const lines=[`【${S.cfg.name||'寶寶'} ${md(k)}${age?'（第'+age+'天）':''}】`];
  lines.push(`🍼 喝奶 ${s.feeds} 次${s.ml?'，瓶餵共 '+s.ml+' ml':''}${mlSplit(s,'、')?'（'+mlSplit(s,'、')+'）':''}${s.breast?'，親餵 '+s.breast+' 次共 '+s.bmin+' 分':''}`);
  lines.push(`💧 尿尿 ${s.pee} 次${s.netN?'（淨尿約 '+Math.round(s.net)+' g）':''}　💩 大便 ${s.poop} 次`);
  lines.push('—');
  for(const e of list){const d=describe(e);lines.push(`${hm(e.t)} ${d.ic} ${d.tt}${d.dd?' '+d.dd:''}${d.lv>=1?(d.lv===2?' 🚨異常':' ⚠️注意'):''}`)}
  return lines.join('\n');
}
async function copyText(txt){
  try{await navigator.clipboard.writeText(txt);toast('已複製，可以貼到 LINE 了')}
  catch(_){S._copy=txt;openSheet('copybox')}
}
function csvAll(){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const H=['日期','時間','類型','項目','母乳ml','一般奶粉ml','水解奶粉ml','親餵左分','親餵右分','尿','便','尿布重g','尿量','便色','性狀','黏液','份量','最近喝的奶','判定','數值','備註'];
  const out=[H.join(',')];
  for(const e of allEntries()){
    const dt=new Date(e.t);
    const o={'日期':keyOf(dt),'時間':hm(e.t),'備註':e.note};
    if(e.k==='feed'){const n=nf(e);Object.assign(o,{'類型':'餵奶','項目':describe(e).tt,'母乳ml':n.hasBm?n.bm:'','一般奶粉ml':n.hasFm?n.fm:'','水解奶粉ml':n.hasHm?n.hm:'','親餵左分':n.b?n.L:'','親餵右分':n.b?n.R:''})}
    else if(e.k==='diaper'){const r=e.poop?rate(e):{lv:-1};Object.assign(o,{'類型':'尿布','尿':e.pee?'1':'','便':e.poop?'1':'','尿布重g':e.w,'尿量':lab(PW,e.pw),'便色':lab(PC,e.pc),'性狀':lab(PT,e.pt==='mucus'?'':e.pt),'黏液':(e.mu||e.pt==='mucus')?'1':'','份量':lab(PA,e.pa),'最近喝的奶':(e.ft||[]).map(x=>lab(FT,x)).join('+'),'判定':r.lv>=0?LVN[r.lv]:''})}
    else Object.assign(o,{'類型':'其他','項目':lab(OT,e.o),'數值':e.v});
    out.push(H.map(h=>q(o[h])).join(','));
  }
  return out.join('\n');
}

// ---------- events ----------
document.getElementById('bar').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(!b||!S.canWrite)return;openSheet('entry',null,S.view,b.dataset.open)});
document.getElementById('app').addEventListener('change',e=>{
  if(e.target.classList.contains('dpick')&&e.target.value){const t=keyOf(new Date());S.view=e.target.value>t?t:e.target.value;render()}
});
document.getElementById('app').addEventListener('click',e=>{
  const ed=e.target.closest('[data-edit]');
  if(ed){const k=ed.dataset.day;const en=(S.days[k]||{})[ed.dataset.edit];if(en&&S.canWrite)openSheet('entry',en,k);return}
  const a=e.target.closest('[data-a]'); if(!a)return;
  const act=a.dataset.a, today=keyOf(new Date());
  if(act==='prev'){S.view=addDays(S.view,-1);render()}
  else if(act==='next'){if(S.view<today){S.view=addDays(S.view,1);render()}}
  else if(act==='today'){S.view=today;render()}
  else if(act==='settings')openSheet('settings');
  else if(act==='share'){if(nextInfo()){S._shsub='';S._shimg=null;openSheet('share')}else toast('還沒有餵奶紀錄')}
  else if(act==='target'){S._tg=num(S.cfg.target)||130;openSheet('target')}
  else if(act==='stats')openSheet('stats');
  else if(act==='copy')copyText(dayText(S.view));
  else if(act==='qfeed')qRecord('feed');
  else if(act==='qpee')qRecord('pee');
  else if(act==='qpoop')qRecord('poop');
  else if(act==='qundo'){const kk=a.dataset.k,id=a.dataset.id;clearTimeout(qUndoTimer);document.getElementById('qundo').innerHTML='';dropEntry(kk,id).then(()=>toast('已復原')).catch(writeFail)}
  else if(act==='sleepstart'){if(!S.canWrite||openSleep())return;const t=Date.now();putEntry(keyOf(new Date(t)),{id:uid(),k:'other',o:'sleep',open:true,t}).then(()=>toast('😴 開始睡覺 '+hm(t))).catch(writeFail)}
  else if(act==='sleepend'){const os=openSleep();if(!os||!S.canWrite)return;const m=Math.max(1,Math.round((Date.now()-os.t)/6e4));const e2={...os,min:m,v:String(Math.round(m/6)/10)};delete e2.open;putEntry(keyOf(new Date(os.t)),e2).then(()=>toast('☀️ 醒來了，睡了 '+durTxt(m))).catch(writeFail)}
  else if(act==='pd3'){
    if(pdOf(S.view)){const en=pdOf(S.view);if(S.canWrite)openSheet('entry',en,S.view);return}
    if(!S.canWrite||S.view!==today)return;
    const t=Date.now();putEntry(today,{id:uid(),k:'other',o:'pd3',t}).then(()=>toast('已記錄 益生菌＋D3 '+hm(t))).catch(writeFail);
  }
});
ov.addEventListener('click',e=>{if(e.target===ov)closeSheet()});
sheet.addEventListener('input',e=>{
  const f=e.target.dataset.f; if(f&&S.draft){S.draft[f]=e.target.value;
    if(S.draft.o==='sleep'){const el=document.getElementById('sdur');if(el)el.textContent=sleepDurTxt(S.draft)}
    if(f==='w'){const w=num(e.target.value),dr=dry();const h=document.getElementById('nethint');if(h)h.textContent=w!=null&&dr!=null&&w>dr?'淨重約 '+Math.round((w-dr)*10)/10+' g（≈ ml）':''}}
});
sheet.addEventListener('click',async e=>{
  const a=e.target.closest('[data-a]'); if(!a)return;
  const act=a.dataset.a, d=S.draft;
  if(act==='close'){closeSheet();return}
  if(act==='set'){d[a.dataset.f]=a.dataset.n?Number(a.dataset.v):(d[a.dataset.f]===a.dataset.v&&a.dataset.f!=='m'&&a.dataset.f!=='o'?'':a.dataset.v);renderSheet();return}
  if(act==='step'){const f=a.dataset.f;d[f]=Math.max(0,(Number(d[f])||0)+Number(a.dataset.v));renderSheet();return}
  if(act==='both'){d.L=d.R=Number(a.dataset.v);renderSheet();return}
  if(act==='ft'){d.ft=d.ft||[];const v=a.dataset.v;d.ft=d.ft.includes(v)?d.ft.filter(x=>x!==v):d.ft.concat(v);d._ftm=true;renderSheet();return}
  if(act==='mu'){d.mu=!d.mu;renderSheet();return}
  if(act==='keepopen'){const t=new Date(d._date+'T'+(d._time||'00:00')).getTime();if(!isFinite(t)){toast('時間格式不對');return}
    const e2={id:d.id,k:'other',o:'sleep',open:true,t};if(d.note)e2.note=d.note;const old=d._old,nk=keyOf(new Date(t));closeSheet();
    try{if(old&&old.k!==nk)await dropEntry(old.k,old.id);await putEntry(nk,e2);toast('已更新開始時間')}catch(err){writeFail(err)}return}
  if(act==='enow'){const n=new Date();d._edate=keyOf(n);d._etime=pad(n.getHours())+':'+pad(n.getMinutes());renderSheet();return}
  if(act==='sstep'){d.min=Math.max(0,(Number(d.min)||0)+Number(a.dataset.v));renderSheet();return}
  if(act==='tstep'){const v=(num(d.v)??36.8)+Number(a.dataset.v);d.v=(Math.round(v*10)/10).toFixed(1);renderSheet();return}
  if(act==='feedon'){d.on[a.dataset.f]=!d.on[a.dataset.f];renderSheet();return}
  if(act==='tog'){d[a.dataset.f]=!d[a.dataset.f];if(d.poop){d.pc=d.pc||'';d.pt=d.pt||'';d.pa=d.pa||''}renderSheet();return}
  if(act==='tnow'){const t=new Date(Date.now()-Number(a.dataset.v)*6e4);d._date=keyOf(t);d._time=pad(t.getHours())+':'+pad(t.getMinutes());renderSheet();return}
  if(act==='save'){
    if(d.k==='diaper'&&!d.pee&&!d.poop){toast('請選「有尿」或「有便」');return}
    const t=new Date(d._date+'T'+(d._time||'00:00')).getTime();
    if(!isFinite(t)){toast('時間格式不對');return}
    if(d.k==='feed'&&!d.on.b&&!d.on.bm&&!d.on.fm&&!d.on.hm){toast('請至少選一種');return}
    if(d.o==='sleep'){const m=Math.round(sleepSpan(d));if(!(m>0)){toast('結束時間要晚於開始時間');return}d.min=m;d.v=String(Math.round(m/6)/10);delete d._edate;delete d._etime;delete d._wasOpen}
    let entry={...d,t}; delete entry._date;delete entry._time;delete entry._old;
    if(entry.k==='feed'){entry={id:d.id,k:'feed',t,note:d.note};
      if(d.on.b){entry.b=true;entry.L=Number(d.L)||0;entry.R=Number(d.R)||0}
      if(d.on.bm)entry.bm=Number(d.bm)||0;
      if(d.on.fm)entry.fm=Number(d.fm)||0;
      if(d.on.hm)entry.hm=Number(d.hm)||0;}
    if(entry.k==='diaper'&&!entry.poop){delete entry.pc;delete entry.pt;delete entry.pa;delete entry.mu;delete entry.ft}
    if(entry.k==='diaper'&&!entry.pee)delete entry.pw;
    if(entry.pw==='')delete entry.pw;
    if(entry.k==='diaper'&&entry.poop&&entry.pt==='mucus'){entry.pt='';entry.mu=true}
    delete entry._ftm;if(!entry.mu)delete entry.mu;delete entry.q;
    if(entry.k==='other'){const o=OT.find(x=>x[0]===entry.o);if(!o||!o[3])delete entry.v}
    for(const f of ['note','w','v'])if(entry[f]===''||entry[f]==null)delete entry[f];
    const old=d._old, nk=keyOf(new Date(t));
    closeSheet();
    try{
      if(old&&old.k!==nk)await dropEntry(old.k,old.id);
      await putEntry(nk,entry);
      if(nk!==S.view){S.view=nk;render()}
      toast(old?'已更新':'已記錄 '+hm(t));
    }catch(err){writeFail(err)}
    return;
  }
  if(act==='del'){
    if(!a.dataset.sure){a.dataset.sure=1;a.textContent='確定刪除';return}
    const old=d._old; closeSheet();
    try{await dropEntry(old.k,old.id);toast('已刪除')}catch(err){writeFail(err)}
    return;
  }
  if(act==='savecfg'){
    sheet.querySelectorAll('[data-c]').forEach(i=>S.cfg[i.dataset.c]=i.value.trim());
    closeSheet();
    try{await saveCfg();toast('設定已儲存')}catch(err){writeFail(err)}
    return;
  }
  if(act==='csv'){copyText(csvAll());return}
  if(act==='visit'){openSheet('visit');return}
  if(act==='shcopy'){const t=shareText();try{await navigator.clipboard.writeText(t);toast('已複製，可以貼到 LINE')}catch(_){const ta=document.getElementById('shtxt');ta.style.display='block';ta.select();toast('請長按下面的文字複製')}return}
  if(act==='shsub'){S._shsub=a.dataset.v;renderSheet();return}
  if(act==='shimg'){
    const mode=a.dataset.v,url=S._shimg||shareCanvas().toDataURL('image/png'),fn='下次餵奶_'+hm(nextInfo().A).replace(':','')+'.png';
    const ok=window.top!==window&&await new Promise(res=>{const h=e=>{if(e.data&&e.data.type==='fagao-share-ok'){removeEventListener('message',h);res(true)}};addEventListener('message',h);setTimeout(()=>{removeEventListener('message',h);res(false)},700);try{window.top.postMessage({type:'fagao-share',mode,dataUrl:url,filename:fn},'*')}catch(_){res(false)}});
    if(ok){if(mode==='dl')toast('已下載圖片');return}
    try{if(mode==='share'){const b=await (await fetch(url)).blob();const f=new File([b],fn,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}
      else{const l=document.createElement('a');l.href=url;l.download=fn;document.body.appendChild(l);l.click();l.remove()}}catch(e){if(e&&e.name==='AbortError')return}
    toast('這裡不能'+(mode==='dl'?'下載':'分享')+'，請從主畫面的「發糕日誌」圖示開啟，或直接截圖卡片');
    return;
  }
  if(act==='import'){openSheet('import');return}
  if(act==='doimport'){
    const raw=document.getElementById('imp').value.trim().replace(/^\uFEFF/,'');let o;try{o=JSON.parse(raw)}catch(_){toast(raw.length?'內容不完整（只收到 '+raw.length+' 字），請重新複製這一段':'還沒貼上內容');return}
    const list=[];for(const k in o.days||{})for(const id in o.days[k]){const j=o.days[k][id];if(!j)continue;let e;try{e=JSON.parse(j)}catch(_){continue}if(!e.t)continue;list.push({id,day:keyOf(new Date(e.t)),json:j,summary:sumText(e)})}
    if(!list.length){toast('沒有可匯入的紀錄');return}
    a.disabled=true;a.textContent='匯入中…（'+list.length+' 筆）';
    try{
      const n=GS?await call('importRows',list):0;
      if(o.cfg&&GS&&!S.cfg.name&&!S.cfg.birth){S.cfg={...S.cfg,...o.cfg};await saveCfg()}
      closeSheet();toast('匯入 '+n+' 筆，可以貼下一段');await sync();
    }catch(err){a.disabled=false;a.textContent='匯入';writeFail(err)}
    return;
  }
  if(act==='tgstep'){S._tg=Math.max(10,S._tg+Number(a.dataset.v));renderSheet();return}
  if(act==='tgsave'){S.cfg.target=String(S._tg);closeSheet();try{await saveCfg();toast('基準改為 '+S._tg+' ml')}catch(err){writeFail(err)}return}
  if(act==='copyvisit'){const t=S._copy;try{await navigator.clipboard.writeText(t);toast('已複製')}catch(_){toast('請長按上面文字全選複製')}return}
});
setInterval(()=>{if(S.quick)render();else{updateSince();updateSleepCard()}},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){const t=keyOf(new Date());if(S._lastToday&&S._lastToday!==t&&S.view===S._lastToday)S.view=t;S._lastToday=t;render()}});
S._lastToday=keyOf(new Date());

// ---------- boot ----------
if(location.hash==='#quick'){S.quick=true;document.body.classList.add('quick')}
try{if(GS&&google.script.url)google.script.url.getLocation(l=>{if(l&&l.parameter&&l.parameter.mode==='quick'){S.quick=true;document.body.classList.add('quick');render()}})}catch(_){}
render();
if(!GS){S.mode='local';loadLocal();render()}
else{
  S.syncing=true;
  S.mode=loadCache()?'cached':'cloud-loading';render();
  const timer=setTimeout(()=>{if(S.mode!=='cloud'){S.slow=true;render()}},10000);
  sync().finally(()=>clearTimeout(timer));
  setInterval(()=>{if(S.quick||Date.now()-lastSync>55000)sync()},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastSync>15000)sync()});
}

const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const qs=JSON.parse($('#questions').textContent), byId=qs.reduce((out,q)=>{out[q.id]=q;return out},{});
const pictures=JSON.parse($('#figures').textContent);
$('#questions').remove();$('#figures').remove();
const chapterNames={9:'重积分',10:'曲线积分、曲面积分与向量场',11:'中值定理、洛必达法则与泰勒公式',12:'无穷级数'};
const chapterNos={9:'第九章',10:'第十章',11:'第十一章',12:'第十二章'};
const chapters=[9,10,11,12], gates=[1,3,7,14,30,60];
const units=[...new Set(qs.map(q=>q.section))].map(k=>({code:k,name:qs.find(q=>q.section===k).section_title,chapter:parseInt(k),list:qs.filter(q=>q.section===k)}));
const tags=[...new Set([].concat(...qs.map(q=>q.tags)))];
const ref=q=>q.section.endsWith('.R')?q.section_title:q.section;
const nameOf=q=>q.section.endsWith('.R')?q.section_title:q.section+' '+q.section_title;
const numUnit=k=>k.endsWith('.R')?'总习题':k;
const day=(t=Date.now(),shift=0)=>{const d=new Date(t);d.setDate(d.getDate()+shift);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const pad=n=>('0'+n).slice(-2);
function datecn(t,year=false){const d=new Date(t);return (year?d.getFullYear()+'年':'')+(d.getMonth()+1)+'月'+d.getDate()+'日'}
function clock(sec){const n=Math.max(0,Math.ceil(sec));return (n>=3600?Math.floor(n/3600)+':':'')+pad(Math.floor(n/60)%60)+':'+pad(n%60)}
function duration(sec){return sec<60?Math.floor(sec)+' 秒':Math.floor(sec/60)+' 分 '+Math.floor(sec%60)+' 秒'}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
function mix(array){
 const a=array.slice();for(let j=a.length-1;j>0;j--){const i=Math.floor(Math.random()*(j+1));[a[j],a[i]]=[a[i],a[j]]}return a
}
function ratio(n,m){return m?Math.round(n/m*100):0}
function cap(v,l,h){return Math.max(l,Math.min(h,v))}
function expr(tex,block=false){
 try{
   return katex.renderToString(tex.trim(),{displayMode:block,throwOnError:true,strict:'ignore',trust:false,output:'htmlAndMathml',maxExpand:800,maxSize:20})
 }catch(e){return '<code class="tex-error">'+esc(tex)+'</code>'}
}
function rich(s){
 return s.split('\n').map(line=>{
  const solo=line.match(/^\$([^$]+)\$[。.]?$/);
  if(solo && (solo[1].length>=17 || /\\(?:sum|int|lim|begin|displaystyle)/.test(solo[1])))return '<div class="display">'+expr(solo[1].replace(/\\displaystyle\s*/g,''),true)+'</div>';
  return '<p>'+line.split('$').map((v,i)=>i%2===1?expr(v):esc(v)).join('')+'</p>'
 }).join('')
}
// A small, deliberately limited arithmetic parser. No code evaluation.
function numeric(input){
 try{
  const fail=()=>{throw Error('format')};
  if(typeof input!=='string'||!input.trim()||input.length>350)return null;
  let s=input.trim().normalize('NFKC').toLowerCase().replace(/[−–—]/g,'-').replace(/×|·|⋅|\\times|\\cdot/g,'*').replace(/÷|\\div/g,'/').replace(/\\left|\\right|\\displaystyle|\\,|\\!|\\;|\$/g,'').replace(/\\pi|π/g,'pi').replace(/\\sqrt|√/g,'sqrt').replace(/\\(sin|cos|ln|exp|tan)/g,'$1').replace(/^(?:s|v|i|m|w|\\phi|φ|答案|结果)\s*=\s*/i,'').replace(/^=\s*/,'');
  if(/\d\s+\d/.test(s)&&!s.includes('frac'))fail();
  s=s.replace(/\s/g,'');
  for(let k=0;k<5&&s.includes('frac');k++){
   s=s.replace(/\\(?:t|d)?frac(\{[^{}]*\}|pi|[0-9])(\{[^{}]*\}|pi|[0-9])/g,(_,a,b)=>'(('+a.slice(a[0]==='{'?1:0,a[0]==='{'?-1:undefined)+')/('+b.slice(b[0]==='{'?1:0,b[0]==='{'?-1:undefined)+'))')
  }
  s=s.replace(/\{/g,'(').replace(/\}/g,')').replace(/[\u3002]$/,'').replace(/\*\*/g,'^');
  const toks=s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]\d+)?|sqrt|pi|sin|cos|tan|ln|exp|e|[()+\-*/^]/g)||[];
  if(!toks.length||s!==toks.join('')||toks.length>220)fail();
  let pos=0;
  const take=t=>toks[pos]===t?(pos++,true):false;
  function primary(){
    if(take('(')){const z=sum();if(!take(')'))fail();return z}
    if(take('pi'))return Math.PI;if(take('e'))return Math.E;
    const t=toks[pos++];
    if(!t)fail();
    if(/^[0-9.]/.test(t)){const v=Number(t);if(!Number.isFinite(v))fail();return v}
    if(['sin','cos','tan','ln','sqrt','exp'].includes(t)){
     if(!toks[pos]||(!/^[0-9.(]/.test(toks[pos])&&toks[pos]!=='pi'))fail();
     const a=primary();if(t==='tan'&&Math.abs(Math.cos(a))<1e-14)fail();
     const x=(t==='ln'?Math.log:Math[t])(a);if(!Number.isFinite(x))fail();return x
    }
    fail()
  }
  function signed(){
   if(take('-'))return -signed();if(take('+'))return signed();
   let x=primary();if(take('^')){const y=signed();if(Math.abs(y)>500||x===0&&y===0)fail();x=x**y;if(!Number.isFinite(x))fail()}return x
  }
  function product(){
   let v=signed(),lastDiv=false;
   while(pos<toks.length){
     if(take('*')){v*=signed();lastDiv=false}
     else if(take('/')){let b=signed();if(!b)fail();v/=b;lastDiv=true}
     else if(/^(?:\(|sqrt|pi|sin|cos|tan|ln|exp|e)$/.test(toks[pos])){
       if(lastDiv)fail();v*=signed();
     }else break;
     if(!Number.isFinite(v))fail()
   }return v
  }
  function sum(){let v=product();while(true){if(take('+'))v+=product();else if(take('-'))v-=product();else break}return v}
  const value=sum();
  if(pos!==toks.length||!Number.isFinite(value))fail();
  return value
 }catch(e){return null}
}
function autoAnswer(q,a){
 if(q.kind==='choice')return Number.isInteger(a.choice)?a.choice===q.value:null;
 if(q.kind==='number'){const f=numeric(a.text);return f==null?null:Math.abs(f-q.value)<=1e-6*Math.max(1,Math.abs(q.value))}
 return null
}
const KEY='shijie.calc.ac26.v1', COURSE='AC26', native=window.StudyDevice||null;
const defaults=()=>({theme:'light',size:1,goal:10,quick:false,expand:true});
const fresh=()=>({v:1,course:COURSE,prefs:defaults(),meta:{},runs:[],log:[],changed:0});
let noStore=false,invalidStore=false,conflict=false;
function sane(raw){
 if(!raw||raw.v!==1||raw.course!==COURSE||!Array.isArray(raw.runs)||!Array.isArray(raw.log)||!raw.meta||typeof raw.meta!=='object'||Array.isArray(raw.meta)||!raw.prefs)throw Error('题库或版本不匹配');
 const a=fresh(),check=v=>{if(!v)throw Error('备份中有不完整的记录')};
 const validId=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(byId,k);
 const time=v=>Number.isSafeInteger(v)&&v>=0&&v<1e14;
 const uid=v=>typeof v==='string'&&/^[a-z0-9]{3,28}$/.test(v);
 const p=raw.prefs;
 a.changed=time(raw.changed)?raw.changed:0;
 a.prefs={theme:['light','dark','system'].includes(p.theme)?p.theme:'light',size:[.92,1,1.13,1.26].includes(p.size)?p.size:1,goal:[5,10,15,20,30].includes(p.goal)?p.goal:10,quick:p.quick===true,expand:p.expand!==false};
 for(const [id,m] of Object.entries(raw.meta)){
   check(validId(id)&&m&&typeof m==='object');
   a.meta[id]={fav:m.fav===true,note:typeof m.note==='string'?m.note.slice(0,4000):'',t:time(m.t)?m.t:0}
 }
 const seen=new Set();
 for(const e of raw.log){
   check(Array.isArray(e)&&validId(e[0])&&uid(e[1])&&time(e[2])&&[1,-1].includes(e[3])&&!seen.has(e[0]+e[1]));
   seen.add(e[0]+e[1]);a.log.push([e[0],e[1],e[2],e[3],e[4]===true])
 }
 a.log.sort((a,b)=>a[2]-b[2]);
 check(raw.runs.length<=30);
 const ids=new Set();
 for(const r of raw.runs){
  check(r&&uid(r.uid)&&!ids.has(r.uid)&&['free','exam','review','quick','unit','browse'].includes(r.mode)&&Array.isArray(r.ids)&&r.ids.length&&r.ids.length<=186&&new Set(r.ids).size===r.ids.length&&r.ids.every(validId));
  ids.add(r.uid);check(typeof r.title==='string'&&time(r.start)&&time(r.elapsed)&&time(r.end)&&time(r.deadline)&&time(r.touch)&&r.data&&Number.isInteger(r.at)&&r.at>=0&&r.at<r.ids.length);
  if(r.mode==='exam')check(r.deadline>0);
  const run={uid:r.uid,ids:r.ids,mode:r.mode,title:r.title.slice(0,115),start:r.start,elapsed:r.elapsed,end:r.end,deadline:r.deadline,touch:r.touch,at:r.at,submitted:!!r.submitted,data:{}};
  for(const [id,b] of Object.entries(r.data)){
    check(validId(id)&&r.ids.includes(id)&&b&&typeof b==='object');
    const z={grade:[-1,1].includes(b.grade)?b.grade:0,text:typeof b.text==='string'?b.text.slice(0,4000):'',flag:!!b.flag,paper:!!b.paper,open:!!b.open,full:!!b.full,hint:Number.isInteger(b.hint)?cap(b.hint,0,byId[id].steps.length):0,auto:!!b.auto};
    if(Number.isInteger(b.choice)){check(byId[id].choices&&b.choice>=0&&b.choice<byId[id].choices.length);z.choice=b.choice}
    if(b.ink){
      check(Array.isArray(b.ink)&&b.ink.length<=160);
      z.ink=b.ink.map(st=>{check(Array.isArray(st)&&st.length>=3&&st.length<=5001&&st.length%2===1&&[0,1,2].includes(st[0])&&st.every(n=>Number.isInteger(n)&&n>=0&&n<=1400));return st.slice()})
    }
    run.data[id]=z
  }
  if(run.end&&run.mode==='exam')check(run.submitted);
  a.runs.push(run)
 }
 return a
}
function load(){
 let txt;try{txt=localStorage.getItem(KEY)}catch(e){noStore=true}
 if(txt)try{return sane(JSON.parse(txt))}catch(e){invalidStore=true}
 return fresh()
}
let db=load(), saveTimer=0, written=db.changed;
function persist(quiet=false){
 clearTimeout(saveTimer);saveTimer=0;
 if(invalidStore||conflict)return false;
 try{
  db.changed=Math.max(Date.now(),written+1);
  localStorage.setItem(KEY,JSON.stringify(db));
  written=db.changed;noStore=false;return true
 }catch(e){noStore=true;if(!quiet)toast('无法保存到本地，请尽快导出学习记录');return false}
}
function later(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist(),300)}
let stats, today;
function recalc(){
 today=day();let d={},daily={};
 for(const [id,run,t,g] of db.log){
   const s=d[id]||(d[id]={count:0,streak:0,wrongs:0,correct:0});
   s.last=t;s.count++;s.grade=g;
   if(g===1){s.streak++;s.correct++}else{s.streak=0;s.wrongs++}
   s.due=day(t,g===1?gates[Math.min(gates.length-1,s.streak-1)]:0);
   const k=day(t);if(!daily[k])daily[k]={total:0,ok:0};daily[k].total++;daily[k].ok+=g===1?1:0
 }
 const records=Object.values(d);
 stats={info:d,daily,done:records.length,master:records.filter(r=>r.grade===1).length,wrong:records.filter(r=>r.grade<0).length,due:records.filter(r=>r.due<=today).length,fav:qs.filter(q=>meta(q.id).fav).length,notes:qs.filter(q=>meta(q.id).note).length};
 stats.today=daily[today]||{total:0,ok:0};
}
function info(id){return stats.info[id]||{grade:0,count:0,wrongs:0,correct:0,streak:0,due:'',last:0}}
function meta(id){return db.meta[id]||{fav:false,note:'',t:0}}
function updateMeta(id,k,v){
 db.meta[id]=Object.assign(meta(id),{[k]:v,t:Date.now()});
 persist();recalc()
}
function mark(r,id,grade,auto=false){
 const a=r.data[id]||(r.data[id]={});
 if(a.grade===grade)return;
 a.grade=grade;a.auto=auto;
 db.log=db.log.filter(e=>e[0]!==id||e[1]!==r.uid);
 if(grade)db.log.push([id,r.uid,Date.now(),grade,auto]);
}
function dueList(){return qs.filter(q=>info(q.id).due&&info(q.id).due<=day()).sort((a,b)=>info(a.id).grade-info(b.id).grade||info(a.id).due.localeCompare(info(b.id).due))}
const statusName=g=>g===1?'已掌握':g===-1?'待巩固':'未练习';
function countFor(list){
 const n=list.length,d=list.filter(q=>info(q.id).grade!==0).length,m=list.filter(q=>info(q.id).grade===1).length;
 return {total:n,done:d,master:m,wrong:d-m,percent:ratio(d,n)}
}
const untriedFirst=list=>[...mix(list.filter(q=>info(q.id).grade===0)),...mix(list.filter(q=>info(q.id).grade<0)),...mix(list.filter(q=>info(q.id).grade>0))];
const latest=()=>db.runs.find(r=>!r.end);
const findRun=k=>db.runs.find(r=>r.uid===k);
function match(q,raw){
 const key=raw.trim().toLowerCase();
 if(!key)return true;
 const page=key.match(/^(pdf|p|书页|第)\s*(\d+)\s*页?$/);
 if(page)return (page[1]==='pdf'?q.pdf_page:q.page)===+page[2];
 if(/^\d{1,2}$/.test(key))return q.page===+key;
 if(/^\d+\.\d/.test(key))return q.section===key||q.section.startsWith(key+'.');
 const txt=[q.title,q.question,chapterNames[q.chapter],chapterNos[q.chapter],q.section,q.section_title,q.number,q.id,q.tags.join(' '),meta(q.id).note].join(' ').toLowerCase();
 return key.split(/\s+/).every(s=>txt.includes(s))
}
recalc();

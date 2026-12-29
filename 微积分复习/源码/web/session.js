const currentQ=r=>byId[r.ids[r.at]];
const activeRun=()=>findRun(app.rid);
const dataFor=(r,id=r.ids[r.at])=>r.data[id]||(r.data[id]={grade:0,text:'',hint:0});
const isExam=r=>r.mode==='exam'&&!r.submitted;
const hasAnswer=a=>!!(a&&(a.paper||a.grade||Number.isInteger(a.choice)||(a.text||'').trim()||(a.ink||[]).length));
function counts(r){
 const all=Object.values(r.data),correct=all.filter(a=>a.grade===1).length,
 wrong=all.filter(a=>a.grade===-1).length,graded=correct+wrong;
 return {correct,wrong,graded,remaining:r.ids.length-graded,answered:all.filter(hasAnswer).length,flags:all.filter(a=>a.flag).length}
}
let lastClock=0,clockSave=0;
function syncClock(){
 const r=activeRun(),now=Date.now();
 if(app.page!=='practice'||!r||r.end||document.hidden)return;
 if(lastClock&&r.mode!=='exam')r.elapsed+=cap(now-lastClock,0,60000);
 lastClock=now
}
function pauseTimer(){
 const r=activeRun();
 if(r&&app.page==='practice'&&!r.end){
   syncClock();r.touch=Date.now();persist()
 }
 lastClock=0
}
function tickClocks(){
 if(app.page!=='practice')return;
 const r=activeRun(),el=$('#clock');
 if(!r||!el)return;
 if(!r.end)syncClock();
 const t=Date.now(),exam=isExam(r),ms=exam?r.deadline-t:r.elapsed;
 el.textContent=clock(exam?ms/1000:Math.floor(ms/1000));
 el.parentElement.classList.toggle('urgent',exam&&ms<60000);
 if(exam&&ms<=0&&!r.end){
   if(app.modal)dismiss();
   submitExam(r,true);return
 }
 if(!r.end&&!document.hidden&&t-clockSave>=15000){persist(true);clockSave=t}
}
function startingIndex(list){
 const k=list.findIndex(q=>!info(q.id).grade);
 return Math.max(0,k)
}
function enterRun(r,detail=false){
 if(!['practice','result'].includes(app.page)){
  app.from=app.page;app.scroll=scrollY
 }
 app.rid=r.uid;lastClock=0;
 if(!r.end){
  r.touch=Date.now();
  db.runs=[r,...db.runs.filter(x=>x.uid!==r.uid)];
  persist()
 }
 show(r.end&&!detail?'result':'practice')
}
function start(list,mode,title,index=0,minutes=0){
 if(!list.length){toast('暂时没有可练习的题目');return}
 const now=Date.now();
 const r={uid:now.toString(36)+Math.random().toString(36).slice(2,8),mode,title,
  ids:list.map(q=>q.id),at:cap(index,0,list.length-1),start:now,elapsed:0,deadline:minutes?now+minutes*60000:0,end:0,touch:now,submitted:false,data:{}};
 function create(){
   if(db.runs.length>=30){
     const done=db.runs.slice().reverse().find(v=>v.end)||db.runs[db.runs.length-1];
     db.runs.splice(db.runs.indexOf(done),1)
   }
   if(minutes){r.start=r.touch=Date.now();r.deadline=r.start+minutes*60000}
   enterRun(r)
 }
 if(db.runs.length>=30&&db.runs.every(v=>!v.end)){
   ask('已有 30 组未结束的练习','新建时将移除最早一组的作答详情和草稿，已核对的成绩仍会计入统计。','继续新建',create)
 }else create()
}
function resumeRun(uid){
 const r=findRun(uid);if(!r)return toast('未找到这组记录');
 enterRun(r)
}
function continueStudy(){
 const r=latest();if(r)return enterRun(r);
 const q=qs.find(q=>!info(q.id).grade);
 if(q)return startUnit(q.section);
 start(untriedFirst(qs).slice(0,db.prefs.goal),'quick','综合巩固')
}
function startUnit(key){
 const unit=units.find(u=>u.code===key);
 if(unit)start(unit.list,'unit',nameOf(unit.list[0]),startingIndex(unit.list))
}
function leaveStudy(){
 if(app.page==='practice'&&activeRun()&&activeRun().end)return show('result');
 if(app.page==='practice')pauseTimer();
 app.rid='';show(app.from||'home');window.scrollTo(0,app.scroll||0)
}
function jump(n){
 const r=activeRun();if(!r||n<0||n>=r.ids.length)return;
 syncClock();r.at=n;
 if(!r.end){r.touch=Date.now();persist()}
 show('practice')
}
function findNext(r,fn){
 for(let step=1;step<=r.ids.length;step++){
   const n=(r.at+step)%r.ids.length;
   if(fn(r.data[r.ids[n]]||{}))return n
 }return -1
}
function nextQuestion(){
 const r=activeRun();
 if(r.end)return r.at+1===r.ids.length?show('result'):jump(r.at+1);
 if(r.submitted){
   const idx=findNext(r,a=>!a.grade);
   if(idx<0)return finishRun(r);
   if(idx===r.at)return toast('请先对照解析标记掌握情况');
   return jump(idx)
 }
 if(r.at+1<r.ids.length)return jump(r.at+1);
 if(isExam(r))return requestFinish(r);
 const n=findNext(r,a=>!a.grade);
 if(n>=0&&n!==r.at)return jump(n);
 return requestFinish(r)
}
function finishRun(r){
 if(!r.end){pauseTimer();r.end=r.touch=Date.now();persist()}
 show('result')
}
function requestFinish(r){
 if(r.end)return show('result');
 const c=counts(r);
 if(isExam(r)){
  const n=r.ids.length-c.answered;
  return ask('确认交卷？',`共 ${r.ids.length} 道题，已作答 ${c.answered} 道。${n?'剩余 '+n+' 道空白题会记为待巩固。':''}交卷后无法再修改作答，可逐题核对主观题。`,'确认交卷',()=>submitExam(r,false))
 }
 if(c.remaining){
   if(r.submitted){
     const n=findNext(r,a=>!a.grade);
     if(n!==r.at)return jump(n);
     return toast('请先核对本题，或点返回后再继续')
   }
   return ask('结束本组练习？',`还有 ${c.remaining} 道题未核对，这些题不会计入练习次数。想下次接着做，可以点左上角返回保留进度。`,'结束练习',()=>finishRun(r))
 }
 finishRun(r)
}
function submitExam(r,timeout){
 if(!isExam(r)||r.end)return;
 const t=Math.min(Date.now(),r.deadline);r.elapsed=Math.max(0,t-r.start);r.submitted=true;
 for(const id of r.ids){
   const a=dataFor(r,id),q=byId[id],verdict=autoAnswer(q,a);
   if(!hasAnswer(a))mark(r,id,-1,true);
   else if(verdict!=null)mark(r,id,verdict?1:-1,true);
   a.open=true;a.full=!a.grade
 }
 const n=r.ids.findIndex(id=>!r.data[id].grade);
 if(n<0)finishRun(r);
 else {r.at=n;r.touch=Date.now();persist();show('practice')}
 toast((timeout?'时间到，已交卷':'已交卷')+(n>=0?'。请逐题核对，标记掌握情况。':''),3500)
}
function reveal(){
 const r=activeRun(),q=currentQ(r),a=dataFor(r);
 if(r.end||isExam(r)||a.open)return;
 const verdict=autoAnswer(q,a);
 a.open=true;a.full=db.prefs.expand;
 if(verdict!==null)mark(r,q.id,verdict?1:-1,true);
 persist();show('practice',true);see('#answerCard')
}
function rate(g){
 const r=activeRun(),a=dataFor(r);
 if(r.end||!a.open||isExam(r))return;
 mark(r,currentQ(r).id,g,false);persist();recalc();
 if(db.prefs.quick&&counts(r).remaining){
   if(r.submitted)return nextQuestion();
   return jump(findNext(r,b=>!b.grade))
 }
 show('practice',true);
 toast(g===1?'已掌握 · 下次复习 '+info(currentQ(r).id).due.slice(5).replace('-','/'):'已加入错题本')
}
function hintStep(){
 const r=activeRun(),a=dataFor(r),q=currentQ(r);
 if(isExam(r)||a.open||r.end)return;
 a.hint=Math.min(q.steps.length,(a.hint||0)+1);
 persist();show('practice',true);see('#hintEnd')
}
function see(sel){
 requestAnimationFrame(()=>{
   const el=$(sel);
   if(el)el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 })
}
function sheetBody(r,report=false){
 const exam=isExam(r),c=counts(r),all=r.ids.length;
 const labels=exam?[['filled','已答'],['','未答']]:[['ok','已掌握'],['fail','待巩固'],['','未核对']];
 return `<div class="sheet-caption between"><h3>答题卡</h3><span>${exam?'已答 '+c.answered:'已核对 '+c.graded} / ${all}</span></div>
 <div class="grid-key">${labels.map(([k,t])=>`<span><i class="${k}"></i>${t}</span>`).join('')}</div>
 <div class="numbers">${r.ids.map((id,i)=>{
   const a=r.data[id]||{},n=i+1,g=a.grade;
   const v=exam&&hasAnswer(a)?'filled':g===1?'ok':g===-1?'fail':'';
   const flag=a.flag;
   return btn('jump',n+(flag?'<i></i>':''),`gridnum ${v} ${i===r.at&&!report?'now':''}`,i,`aria-label="第 ${n} 题 ${exam?(v?'已答':'未答'):statusName(g)}${flag?' 已标记':''}"`)
 }).join('')}</div>
 ${!report&&c.flags?btn('nextFlag',ic('flag',15)+'下一道标记题 · '+c.flags,'textbtn nextflag'):''}`
}
function studyHead(r){
 return `<div class="study-head"><div>
 <div class="inline">${ib('leave','back',r.end?'返回报告':'返回并保留进度')}<b class="study-title">${esc(r.title)}</b></div>
 <div class="at"><b>${r.at+1}</b><span> / ${r.ids.length}</span></div>
 <div class="study-tools"><span class="timer">${ic(isExam(r)?'timer':'clock',17)}<span id="clock">00:00</span></span>${ib('grid','grid','答题卡','','mobile-grid')}
 ${btn('finish',r.end?'报告':isExam(r)?'交卷':r.submitted?'核对':'结束','textbtn')}</div></div>
 ${bar(r.at+1,r.ids.length)}</div>`
}
function inputArea(q,a,lock,exam){
 if(q.kind==='choice'){
  return `<div class="choices">${q.choices.map((s,i)=>{
   const on=a.choice===i;
   const c=lock&&i===q.value?'ok':lock&&on?'fail':on?'chosen':'';
   return btn('pick',`<span class="letter">${String.fromCharCode(65+i)}</span><div class="prose">${rich(s)}</div>${c==='ok'?ic('check'):c==='fail'?ic('close'):''}`,'choice '+c,i,`aria-pressed="${on}" ${lock?'disabled':''}`)
  }).join('')}</div>`
 }
 const number=q.kind==='number';
 if(lock){
  const s=(a.text||'').trim();
  return `<div class="response"><span>我的作答</span>${s?`<div class="written">${esc(s)}</div>`:a.paper?'已在纸上作答':a.ink&&a.ink.length?'已在草稿纸作答':'未填写'}</div>`
 }
 const placeholder=number?'输入最终结果，或在纸上计算':'写下你的思路，或在纸上完成推导';
 return `<div class="input-group">
 <textarea id="draft" class="draft ${number?'numeric':''}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="我的作答" rows="${number?2:4}" maxlength="4000" placeholder="${placeholder}">${esc(a.text||'')}</textarea>
 <div class="input-help between">${number?btn('formats','输入格式'+ic('info',14),'textbtn small'):'<span>对照详解自评</span>'}
 ${btn('paper',`<i>${a.paper?ic('check',12):''}</i>已在纸上作答`,'paper '+(a.paper?'on':''),'',`aria-pressed="${!!a.paper}"`)}</div>
 </div>`
}
function stepList(q,n){
 return `<ol class="steps">${q.steps.slice(0,n).map((s,i)=>`<li ${i===n-1?'id="hintEnd"':''}><span class="step-badge">${i+1}</span><div class="prose">${rich(s)}</div></li>`).join('')}</ol>`
}
function ratingButtons(a){
 return `<div class="rating">${btn('rate',ic('wrong',18)+'待巩固','btn negative '+(a.grade===-1?'active':''),-1,`aria-pressed="${a.grade===-1}"`)}${btn('rate',ic('check',18)+'已掌握','btn positive '+(a.grade===1?'active':''),1,`aria-pressed="${a.grade===1}"`)}</div>`
}
function solution(r,q,a){
 const full=a.full||r.end||r.submitted,howMany=full?q.steps.length:a.hint||0;
 const verdict=a.grade?`<span class="verdict ${a.grade>0?'success':'failure'}">${ic(a.grade>0?'done':'wrong',17)}${a.auto?(a.grade>0?'结果正确':hasWrittenAnswer(a)?'结果不符':'未作答'):statusName(a.grade)}</span>`:'';
 const note=meta(q.id).note;
 let msg=r.end&&!a.grade?'本次未核对':a.auto?'仅核对最终结果。请自行检查推导，必要时可改判。':!a.grade&&q.kind==='number'&&a.text.trim()?'未能识别这个表达式，请对照答案自评。':!a.grade?'对照参考答案和解析，标记本题的掌握情况。':'';
 if(r.end&&a.grade)msg=a.auto?'本题由系统核对结果。':'本题由你对照解析自评。';
 return `<section id="answerCard" class="card solution">
 <div class="between"><h2>参考答案</h2>${verdict}</div>
 <div class="prose answer">${rich(q.answer)}</div>
 ${msg?`<p class="helper">${msg}</p>`:''}
 ${r.end?'':ratingButtons(a)}
 <div class="solution-line"></div>
 <div class="between step-title"><h2>分步解析 <small>共 ${q.steps.length} 步</small></h2>${r.end||r.submitted?'':btn('full',full?'收起'+ic('up',16):'全部展开'+ic('down',15),'textbtn')}</div>
 ${q.figure?`<button type="button" data-act="enlarge" data-k="${q.id}" class="figure"><img alt="${esc(q.title)}示意图" src="${pictures[q.figure]}"><span>${ic('expand',15)}放大</span></button>`:''}
 ${howMany?stepList(q,howMany):''}
 ${howMany<q.steps.length?btn('oneMore',ic('plus',16)+(howMany?'下一步':'逐步看解析'),'btn subtle'):''}
 ${full&&q.note?`<div class="tip-box"><b>${ic('bulb',17)}解题提醒</b><div class="prose">${rich(q.note)}</div></div>`:''}
 ${!r.end&&howMany===q.steps.length&&!a.grade?`<div class="review-after"><p class="helper">读完推导后，为本题做个自评。</p>${ratingButtons(a)}</div>`:''}
 <div class="tagline">${q.tags.map(t=>btn('tag',esc(t),'tag',t)).join('')}</div>
 ${note?`<div class="my-note"><div class="between"><b>我的笔记</b>${btn('editNote','编辑','textbtn small',q.id)}</div><div class="written">${esc(note)}</div></div>`:''}</section>`
}
function hasWrittenAnswer(a){
 return !!(a.paper||Number.isInteger(a.choice)||(a.text||'').trim()||(a.ink||[]).length)
}
function lowerBar(r,a,lock,exam){
 const first=r.at===0,last=r.at===r.ids.length-1,c=counts(r);
 let next=last?(exam?'交卷':r.end?'看报告':'结束练习'):'下一题';
 if(!exam&&!r.end&&c.remaining===0)next='看报告';
 if(!exam&&!r.end&&last&&c.remaining>(a.grade?0:1))next='继续核对';
 if(r.submitted&&!r.end&&c.remaining)next='下一题';
 const end=next==='看报告'||next==='交卷'||next==='结束练习';
 return `<div class="action-footer"><div class="footer-inner">
 ${btn('prev',ic('left',17)+'<span>上一题</span>','btn prev','','aria-label="上一题" '+(first?'disabled':''))}
 ${!lock&&!exam?btn('reveal',ic('eye',18)+'核对答案','btn primary reveal'):''}
 ${btn(end?'finish':'next',next+(end?'':ic('right',17)),'btn next '+(lock||exam?'primary':''))}</div></div>`
}
function practicePage(r){
 const q=currentQ(r),a=dataFor(r),exam=isExam(r),lock=!!r.end||(!exam&&(a.open||r.submitted)),flag=a.flag;
 const qType=q.kind==='choice'?'单选题':q.kind==='number'?'数值题':'解答题';
 return `${studyHead(r)}<main class="study">
 <div class="work">
 ${exam?'<div class="mode-note">'+ic('timer',16)+'限时自测中，交卷后查看解析。离开后继续计时。</div>':r.submitted&&!r.end?`<div class="mode-note">${ic('check',16)}已交卷，还有 ${counts(r).remaining} 题需要自评。</div>`:r.end?`<div class="mode-note">${ic('book',16)}正在回顾已结束的练习。${btn('redoOne','再练本题','textbtn small')}</div>`:''}
 <section class="card problem">
 <div class="problem-line between"><div class="source"><span class="kind">${qType}</span><span>${ref(q)} · ${q.number}</span></div>
 <div class="inline">${!r.end?ib('flag','flag',flag?'取消标记':'标记本题','',flag?'accent':'',flag):''}${star(q)}</div></div>
 <div class="sourcepage">原册第 ${q.page} 页 <em>·</em> PDF 第 ${q.pdf_page} 页</div>
 <div class="prose question">${rich(q.question)}</div>
 ${inputArea(q,a,lock,exam)}
 <div class="aux">
 ${!lock&&!exam?btn('hint',ic('bulb',17)+(a.hint?'再看一步':'提示一步'),'toolbtn','',''+(a.hint>=q.steps.length?'disabled':'')):''}
 ${!r.end||(a.ink||[]).length?btn('scratch',ic('pen',16)+'草稿纸'+(a.ink&&a.ink.length?'<i></i>':''),'toolbtn'):''}
 ${!exam?btn('editNote',ic('note',16)+'笔记'+(meta(q.id).note?'<i></i>':''),'toolbtn',q.id):''}
 ${q.figure&&!exam&&!lock?btn('enlarge',ic('image',16)+'看图','toolbtn',q.id):''}
 </div></section>
 ${lock?solution(r,q,a):!exam&&a.hint?`<section class="card steps-card"><div class="between"><h2>分步提示</h2><span>${a.hint} / ${q.steps.length}</span></div>${stepList(q,a.hint)}${a.hint<q.steps.length?btn('hint',ic('plus',16)+'再看一步','btn subtle'):btn('reveal','核对答案','btn primary')}</section>`:''}
 </div>
 <aside class="card sheet">${sheetBody(r)}</aside>
 ${lowerBar(r,a,lock,exam)}</main>`
}
function reportPage(r){
 const c=counts(r),total=r.ids.length,flags=c.flags;
 return `<div class="study-head"><div><div class="inline">${ib('leave','back','返回')}<b>练习报告</b></div>${btn('go',ic('home',17)+'首页','textbtn','home')}</div></div>
 <main class="report">
 <section class="card report-summary"><span class="quick-icon mint">${ic('done',30)}</span>
 <h1>${esc(r.title)}</h1>
 <p>${datecn(r.start,true)} · 用时 ${duration(r.elapsed/1000)}</p>
 <div class="report-metrics">${[['本组题目',total],['已掌握',c.correct],['待巩固',c.wrong],['未核对',c.remaining]].map(([k,n])=>`<div><b>${n}</b><small>${k}</small></div>`).join('')}</div>
 <div class="report-bar"><i style="width:${c.correct/total*100}%"></i><i style="width:${c.wrong/total*100}%"></i></div>
 <p>已核对 ${c.graded} 题${c.graded?'，通过率 '+ratio(c.correct,c.graded)+'%':''}。${flags?'标记了 '+flags+' 道题。':''}</p>
 <div class="report-actions">${c.wrong?btn('repeat','重练错题 '+c.wrong,'btn primary','wrong'):''}${c.remaining?btn('repeat','继续未核对题','btn '+(c.wrong?'':'primary'),'remaining'):''}${flags?btn('repeat','重练标记题','btn','flag'):''}${btn('repeat','再练本组','btn '+(!c.wrong&&!c.remaining?'primary':''),'all')}</div>
 </section>
 <section class="card report-sheet">${sheetBody(r,true)}<p class="helper">点题号回看作答和完整解析。</p>${btn('handout',ic('download',16)+'导出本组 Markdown 复习册','textbtn small')}</section>
 </main>`
}

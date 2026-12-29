const root=$('#root'),layer=$('#layer');
const pageNames={home:'学习首页',bank:'章节题库',due:'今日复习',wrong:'错题本',fav:'收藏夹',notes:'笔记本',stats:'学习统计',settings:'我的设置',practice:'练习',result:'练习报告'};
const routes=[['home','home'],['bank','book'],['due','retry'],['wrong','wrong'],['fav','star'],['notes','note'],['stats','stats'],['settings','settings']];
const app={page:'home',rid:'',showChapter:9,from:'home',filter:{},bankView:'chapters',wrongTab:0,modal:'',scroll:0,limit:24,homeList:false};
let toastId=0,limitTimer=0;
function toast(t,ms=2400){
 const el=$('#toast');el.textContent=t;el.classList.add('on');
 clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('on'),ms)
}
function htmlButton(action,text,cls='btn',arg='',extra=''){
 return `<button type="button" class="${cls}" data-act="${action}" data-k="${esc(arg)}" ${extra}>${text}</button>`
}
const btn=htmlButton;
const ib=(action,icon,tip,key='',cls='',filled=false)=>btn(action,ic(icon,20,filled),'iconbtn '+cls,key,`aria-label="${esc(tip)}" title="${esc(tip)}"`);
const badge=(k,n=stats[k])=>n?`<small class="nav-count">${n}</small>`:'';
const bar=(n,d,style='')=>`<span class="bar ${style}" role="progressbar" aria-valuenow="${ratio(n,d)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${d?100*n/d:0}%"></i></span>`;
function isDark(){return db.prefs.theme==='dark'||(db.prefs.theme==='system'&&matchMedia('(prefers-color-scheme:dark)').matches)}
function applyPrefs(){
 const dark=isDark();
 document.documentElement.classList.toggle('dark',dark);
 document.documentElement.style.setProperty('--size',db.prefs.size);
 $('#theme-color').setAttribute('content',dark?'#151620':'#f6f7fb');
 if(native&&native.theme)try{native.theme(dark)}catch(e){}
}
function warning(){
 if(conflict||invalidStore)return `<div class="alert storage">${conflict?'另一窗口已更新进度。请刷新后继续。':'本地记录异常，暂停保存。可在设置中导入备份。'} ${conflict?btn('refresh','刷新','textbtn'):btn('go','设置','textbtn','settings')}</div>`;
 if(noStore)return `<div class="alert storage">当前无法保存进度，离开前请先导出备份。${btn('export','导出','textbtn')}</div>`;
 return ''
}
function brand(){
 return btn('go',`<img src="${ICON_SRC}" width="39" height="39" alt=""><b>拾阶</b><span>微积分</span>`,'brand','home','aria-label="拾阶微积分 首页"')
}
function sidebar(){
 const counts={due:stats.due,wrong:stats.wrong,fav:stats.fav,notes:stats.notes};
 function route([v,k]){
   return btn('go',ic(k)+`<span>${pageNames[v]}</span>`+badge(v,counts[v]||0),'route '+(v===app.page?'current':''),v,v===app.page?'aria-current="page"':'')
 }
 const cnt=stats.today.total,g=db.prefs.goal;
 return `<aside class="rail">${brand()}
 <nav aria-label="主导航">
 <div class="nav-label">学习</div>
 ${routes.slice(0,3).map(route).join('')}
 <div class="nav-label">我的题集</div>
 ${routes.slice(3,6).map(route).join('')}
 <div class="rail-line"></div>${route(routes[6])}
 </nav>
 <div class="rail-bottom">
 ${btn('goal',`<div class="between"><strong>今日目标</strong>${ic('target',17)}</div><div class="goal-number"><b>${cnt}</b> / ${g} 题</div>${bar(Math.min(cnt,g),g)}`,'goal-box')}
 ${route(routes[7])}
 </div></aside>`
}
function mobileBar(){
 return `<nav class="bottomnav" aria-label="底部导航">${[
 ['home','home','首页'],['bank','book','题库'],['wrong','wrong','错题'],['fav','star','收藏'],['settings','more','我的']
 ].map(([v,k,t])=>{
   const on=app.page===v||(v==='settings'&&['stats','notes'].includes(app.page));
   return btn('go',ic(k,21)+`<span>${t}</span>`,'mobitem '+(on?'current':''),v,on?'aria-current="page"':'')
 }).join('')}</nav>`
}
function header(){
 const d=new Date(),weekday='星期'+'日一二三四五六'[d.getDay()];
 return `<header class="top"><div class="titlebar">${app.page==='home'?brand():''}<h1>${pageNames[app.page]}</h1>${app.page==='home'?`<span class="date">${datecn(d)} · ${weekday}</span>`:''}</div>
 <div class="toptools">${btn('search',ic('search',18)+'<span>搜索题目或知识点</span><kbd>Ctrl K</kbd>','top-search','','aria-label="搜索题目或知识点"')}
 ${ib('theme',isDark()?'sun':'moon',isDark()?'切换为浅色':'切换为深色')}
 </div></header>`
}
function show(page,keep=false){
 if(app.modal)dismiss();
 app.page=page;document.body.classList.toggle('studying',page==='practice'||page==='result');
 document.title=(pageNames[page]||'高等微积分')+' · 拾阶微积分';
 recalc();applyPrefs();
 const oldY=scrollY;
 if(['practice','result'].includes(page)){
   const r=findRun(app.rid);
   if(!r)return show('home');
   root.innerHTML=warning()+(page==='practice'?practicePage(r):reportPage(r));
   tickClocks();
 }else{
   const content=page==='home'?homePage():page==='settings'?settingsPage():page==='stats'?statsPage():listPage();
   root.innerHTML=`<div class="frame">${sidebar()}<div class="main-col"><main class="workspace ${page}-page">${header()}${warning()}${content}</main></div>${mobileBar()}</div>`;
 }
 window.scrollTo(0,keep?oldY:0);
 fitMath();
}
function resetFilter(){
 app.filter={ch:'',unit:'',tag:'',status:'',query:''};app.limit=24;app.wrongTab=0
}
function go(page){
 if(app.page==='practice')pauseTimer();
 if(app.page!==page||page==='bank'){
    resetFilter();app.bankView='chapters';app.showChapter=9
 }
 show(page);
}
function ring(n,total){
 const pct=ratio(n,total),filled=total?n/total:0;
 return `<div class="ring">
 <svg viewBox="0 0 116 116"><circle cx="58" cy="58" r="49" fill="none" stroke="var(--track)" stroke-width="10"/>
 <circle cx="58" cy="58" r="49" fill="none" stroke="var(--primary)" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.max(.03,filled*100)} 100" transform="rotate(-90 58 58)"/></svg>
 <div><b>${pct}<span>%</span></b><small>已练习</small></div></div>`
}
function hero(){
 const r=latest(),lastName=r?r.title:'',fresh=qs.find(q=>!info(q.id).grade);
 const h=r?r.mode==='exam'?(r.submitted?'继续核对':r.deadline<=Date.now()?'查看自测':'继续自测'):'继续练习':fresh?'开始练习':'再练一组';
 let description=r?`${esc(lastName)} · 第 ${r.at+1}/${r.ids.length} 题`:`4 章<span class="sep">·</span>31 个单元<span class="sep">·</span>186 道题`;
 return `<div class="home-grid"><div class="hero">
 <img class="surface" alt="" src="${HERO_SRC}">
 <div class="hero-copy"><div class="term">${ic('cap',18)}汕头大学 <span></span> 2026 秋</div>
 <h2>高等微积分</h2><div class="hero-desc">${description}</div>
 ${btn('continue',h+ic('arrow',18),'btn primary large')}</div></div>
 <section class="card overview">
 <div class="between"><h2>学习进度</h2>${btn('go','查看统计'+ic('right',14),'textbtn small','stats')}</div>
 <div class="ring-box">${ring(stats.done,qs.length)}<div class="legend">
 ${[['good','已掌握',stats.master],['bad','待巩固',stats.wrong],['unseen','未练习',qs.length-stats.done]].map(([k,t,n])=>`<div class="legend-row"><span class="dot ${k}"></span>${t}<b>${n}</b></div>`).join('')}
 </div></div></section></div>`
}
function miniPlot(c){
 let plot='';
 if(c===9){
  for(let i=-3;i<4;i++){
   plot+=`<path d="M${6+(i+3)*3} ${23+(i+3)*1.5}q8-20 18-12 M${7+(i+3)*3} ${23-(i+3)*2}q10 -5 17 9"/>`
  }
 }else if(c===10){
  for(let i=0;i<4;i++)plot+=`<ellipse cx="${11+i*7}" cy="${27-i*4}" rx="6" ry="11" transform="rotate(-32 ${11+i*7} ${27-i*4})"/>`;
  plot+='<path d="M5 31 38 12m-5-1 5 1-2 5"/>'
 }else if(c===11){
  plot='<path d="M5 33Q12 9 22 22T39 9M6 13L38 31" stroke-width="1.9"/><circle cx="22" cy="22" r="3" fill="currentColor"/><path d="M22 22v14H5" stroke-dasharray="2 3"/>'
 }else{
  for(let i=0;i<3;i++)plot+=`<path d="M4 ${22+i*4}q6 -23 13 -4t13 -4q4 -11 10 0" transform="translate(0 ${i})" opacity="${1-.19*i}" stroke-width="1.65"/>`
 }
 return `<span class="mini ch${c}"><svg viewBox="0 0 44 44" width="38" height="38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.12" stroke-linejoin="round" stroke-linecap="round">${plot}</svg></span>`
}
function shortcuts(){
 const shortcuts=[['shuffle','随机练习','优先抽取未练题','purple','config','free'],['target','专项练习','按知识点选题','mint','config','topic'],['timer','限时自测','组卷计时作答','orange','config','exam']];
 return `<div class="shortcuts">${shortcuts.map(([i,title,desc,cl,action,key])=>btn(action,`<span class="quick-icon ${cl}">${ic(i,23)}</span><span><strong>${title}</strong><small>${desc}</small></span>${ic('right',16)}`,'shortcut card',key)).join('')}</div>`
}
function chapterRow(c,full=false){
 const list=qs.filter(q=>q.chapter===c),u=units.filter(x=>x.chapter===c),count=countFor(list),open=full&&app.showChapter===c;
 const body=`${miniPlot(c)}<div class="intro"><h3><span class="chapter-name">${chapterNos[c]}</span>${chapterNames[c]}</h3><span>${u.length} 个单元 <em>·</em> ${count.total} 题${count.done?`<span class="mobile-done"> · 已练 ${count.done}</span>`:''}</span></div>
 <div class="rowprog">${bar(count.done,count.total)}<span>${count.done} <i>/</i> ${count.total}</span></div>
 ${ic(full?(open?'up':'down'):'right',17)}`;
 return `<div class="chwrap ${open?'expanded':''}">${btn(full?'expandChapter':'openChapter',body,'chapter',c,full?`aria-expanded="${open}"`:'')}
 ${open?`<div class="unit-list">
 <div class="unit-heading"><span>${count.master} 题已掌握 · ${count.wrong} 题待巩固</span>${btn('startChapter','整章练习'+ic('arrow',15),'textbtn',c)}</div>
 ${u.map(v=>{
    const f=countFor(v.list),total=f.total;
    return `<div class="unit">${btn('browseUnit',`<span>${numUnit(v.code)}</span><div>${v.name}<small>已练 ${f.done} / ${total} 题</small></div>`,'unit-label',v.code)}
    ${btn('startUnit','练习'+ic('right',14),'btn subtle sm',v.code)}</div>`
 }).join('')}</div>`:''}</div>`
}
function homePage(){
 const due=stats.due;
 return hero()+shortcuts()+`<div class="phone-goal">${btn('goal',`${ic('cal',17)}今日目标 <strong>${stats.today.total} / ${db.prefs.goal}</strong>`,'inline') }${btn('go',`今日复习 <b>${due}</b>${ic('right',14)}`,'inline','due')}</div>
 ${due?`<div class="review-tip"><div>${ic('retry',20)}今天有 <b>${due}</b> 道题待复习</div>${btn('dueRun','开始复习'+ic('arrow',16),'textbtn')}</div>`:''}
 <div class="section-heading"><h2>按章练习</h2>${btn('go','全部章节'+ic('right',14),'textbtn small','bank')}</div>
 <section class="card chapters">${chapters.map(c=>chapterRow(c)).join('')}</section>
 ${db.runs.length?`<div class="section-heading"><h2>最近学习</h2>${btn('go','全部记录'+ic('right',14),'textbtn small','stats')}</div>${recent(3)}`:''}`
}
function options(choices,value){
 return choices.map(([k,name])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(name)}</option>`).join('')
}
function field(k,label,choices,value){
 return `<label class="selectwrap"><select aria-label="${label}" id="${k}">${options(choices,value)}</select>${ic('down',15)}</label>`
}
function segmented(items,act,cur){
 return `<div class="segmented">${items.map(([k,s])=>btn(act,s,String(k)===String(cur)?'selected':'',k,`aria-pressed="${String(k)===String(cur)}"`)).join('')}</div>`
}
function listBase(){
 switch(app.page){
  case 'wrong':return qs.filter(q=>{let s=info(q.id);return app.wrongTab?s.grade>0&&s.wrongs:s.grade<0}).sort((a,b)=>info(b.id).last-info(a.id).last);
  case 'due':return app.wrongTab?qs.filter(q=>info(q.id).due>today).sort((a,b)=>info(a.id).due.localeCompare(info(b.id).due)):dueList();
  case 'fav':return qs.filter(q=>meta(q.id).fav).sort((a,b)=>meta(b.id).t-meta(a.id).t);
  case 'notes':return qs.filter(q=>meta(q.id).note).sort((a,b)=>meta(b.id).t-meta(a.id).t);
  default:return qs
 }
}
function filtered(){
 const f=app.filter;
 return listBase().filter(q=>(!f.ch||q.chapter===+f.ch)&&(!f.unit||q.section===f.unit)&&(!f.tag||q.tags.includes(f.tag))&&
 (!f.status||(+f.status===info(q.id).grade||f.status==='auto'&&q.kind!=='manual'||f.status==='figure'&&q.figure))&&match(q,f.query))
}
function empty(icon,title,description,act='go',label='去题库练习',key='bank'){
 return `<section class="empty card"><span class="quick-icon purple">${ic(icon,27)}</span><h3>${title}</h3><p>${description}</p>${btn(act,label,'btn subtle',key)}</section>`
}
function searchFields(){
 const f=app.filter,u=units.filter(v=>!f.ch||v.chapter===+f.ch);
 const scope=qs.filter(q=>(!f.ch||q.chapter===+f.ch)&&(!f.unit||q.section===f.unit));
 const items=tags.filter(t=>scope.some(q=>q.tags.includes(t))).map(t=>[t,t]);
 return `<div class="filters card"><div class="searchfield">${ic('search',19)}<input id="query" type="search" maxlength="120" aria-label="搜索题库" value="${esc(f.query)}" placeholder="搜题名、知识点、原册页码或笔记">${btn('clearFilter','重置','textbtn small')}</div>
 <div class="drop-row">
 ${field('ch','按章节筛选',[['','全部章节'],...chapters.map(c=>[c,chapterNos[c]+' '+chapterNames[c]])],f.ch)}
 ${field('unit','按单元筛选',[['','全部单元'],...u.map(x=>[x.code,nameOf(x.list[0])])],f.unit)}
 ${field('tag','按知识点筛选',[['','全部知识点'],...items],f.tag)}
 ${field('status','按状态筛选',[['','全部状态'],['0','未练习'],['1','已掌握'],['-1','待巩固'],['auto','可自动核对'],['figure','带配图']],f.status)}
 </div></div>`
}
function star(q){
 const f=meta(q.id).fav;
 return ib('fav','star',f?'取消收藏':'收藏题目',q.id,f?'gold':'',f)
}
function statusPill(g,alt='未练习'){
 return `<span class="pill ${g===1?'success':g===-1?'failure':''}">${g?statusName(g):alt}</span>`
}
function listResults(){
 const list=filtered(),p=app.page;
 if(!list.length){
  if(Object.values(app.filter).some(Boolean))return empty('search','没有符合条件的题目','换个关键词，或清除筛选再试。','clearFilter','清除筛选');
  if(p==='wrong')return app.wrongTab?empty('done','还没有已攻克的错题','错题重做通过后，会自动移到这里。'):empty('done','暂时没有待巩固的题','答错或标为待巩固的题会收进错题本。');
  if(p==='fav')return empty('star','还没有收藏','遇到想反复练的题，点题目右上角的星标。');
  if(p==='notes')return empty('note','还没有笔记','在练习中点「笔记」，记下关键步骤或易错点。');
  if(p==='due')return empty('cal',app.wrongTab?'暂无后续安排':'今天没有待复习的题','练习后会按掌握情况安排下次复习。')
 }
 const rows=list.slice(0,app.limit).map(q=>{
   const s=info(q.id),m=meta(q.id),note=p==='notes'?`<p class="note-sample">${esc(m.note)}</p>`:'';
   let extra=p==='due'?' · '+(s.due<today?'已到期':s.due===today?'今天':s.due.slice(5).replace('-','/')):p==='wrong'?' · 曾错 '+s.wrongs+' 次':'';
   return `<div class="qrow">${btn('openQ',`<span class="qmeta">${ref(q)}<em>·</em>原册第 ${q.page} 页<em>·</em>${q.number}${extra}</span><strong>${esc(q.title)}</strong>${note}<span class="qtags">${statusPill(s.grade)}${q.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</span>`,'qrow-link',q.id)}
   <div class="q-actions">${p==='notes'?ib('editNote','note','编辑笔记',q.id):''}${star(q)}${ib('openQ','right','进入练习',q.id)}</div></div>`
 }).join('');
 return `<div class="list-actions between"><span>共 <b>${list.length}</b> 题</span><div class="inline">${ib('handout','download','导出 Markdown 复习册')}${btn('listShuffle',ic('shuffle',16)+'打乱','btn sm') }${btn('listStart',ic('arrow',16)+(p==='wrong'?'重练':'开始练习'),'btn sm primary')}</div></div>
 <div class="card list">${rows}</div>${list.length>app.limit?btn('more','再看 '+Math.min(list.length-app.limit,24)+' 题'+ic('down',15),'btn more-rows'):''}`
}
function listPage(){
 const p=app.page;
 let top='';
 if(p==='bank'){
  top=`<div class="tabline between">${segmented([['chapters','章节目录'],['all','全部题目']],'bankView',app.bankView)}<span class="muted">31 个单元 · 186 题</span></div>`;
  if(app.bankView==='chapters')return top+`<section class="card chapters">${chapters.map(c=>chapterRow(c,true)).join('')}</section>`
 }else if(p==='wrong'){
  const n=qs.filter(q=>info(q.id).grade===1&&info(q.id).wrongs).length;
  top=`<div class="tabline">${segmented([[0,'待巩固 '+stats.wrong],[1,'已攻克 '+n]],'wrongTab',app.wrongTab)}</div>`
 }else if(p==='due'){
  top=`<div class="tabline">${segmented([[0,'今天复习 '+stats.due],[1,'后续安排 '+(stats.done-stats.due)]],'wrongTab',app.wrongTab)}</div>
  <p class="helper">错题当天重练。连续答对后，依次间隔 1、3、7、14、30 和 60 天复习。</p>`
 }
 return top+((listBase().length||p==='bank'||Object.values(app.filter).some(Boolean))?searchFields():'')+`<div id="results">${listResults()}</div>`
}
function recent(limit=30){
 if(!db.runs.length)return empty('clock','还没有练习记录','从第一题开始，进度将保存在本机。','continue','开始练习');
 return `<div class="card runs">${db.runs.slice(0,limit).map(r=>{
   const c=counts(r),d=new Date(r.touch),exam=r.mode==='exam'&&!r.submitted;
   return btn('resume',`<span class="quick-icon ${r.end?'mint':'purple'}">${ic(r.end?'done':r.mode==='exam'?'timer':'book')}</span><div class="intro"><h3>${esc(r.title)}</h3><span>${datecn(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}<em>·</em>${exam?'已答 '+c.answered:'已核对 '+c.graded} / ${r.ids.length}</span></div><span class="run-link">${r.end?'看报告':exam&&Date.now()>r.deadline?'已到时':'继续'}${ic('right',15)}</span>`,'run-link-row',r.uid)
 }).join('')}</div>`
}
function statsPage(){
 let streak=0,k=stats.today.total?0:1;
 while(stats.daily[day(Date.now(),-k)]){streak++;k++}
 const days=Array.from({length:7},(_,i)=>day(Date.now(),i-6)),weekly=days.map(d=>stats.daily[d]||{total:0,ok:0}),high=Math.max(1,...weekly.map(d=>d.total));
 const total=db.log.length, correct=db.log.filter(e=>e[3]===1).length;
 const cards=[['累计作答',total,'次'],['通过率',total?ratio(correct,total):'–','%'],['连续学习',streak,'天'],['今日目标',stats.today.total,' / '+db.prefs.goal]];
 return `<div class="metric-cards">${cards.map(([t,n,z])=>`<section class="card"><span>${t}</span><b>${n}<small>${z}</small></b></section>`).join('')}</div>
 <section class="card weekcard"><div class="between"><h2>近 7 天练习</h2><span>共 ${weekly.reduce((s,d)=>s+d.total,0)} 次</span></div>
 <div class="week">${weekly.map((v,i)=>`<div class="weekday"><div><b>${v.total}</b><div class="daybar" style="height:${v.total/high*105+3}px"></div></div><span>${i===6?'今天':days[i].slice(5).replace('-','/')}</span></div>`).join('')}</div><p class="helper">每次核对计 1 次，含重练和自评。同组同题改判只保留最后一次。</p></section>
 <div class="section-heading"><h2>分章掌握情况</h2><span>已掌握 / 总题数</span></div>
 <section class="card chapters">${chapters.map(c=>{
   const v=countFor(qs.filter(q=>q.chapter===c));
   return btn('openChapter',`${miniPlot(c)}<div class="intro"><h3>${chapterNames[c]}</h3>${bar(v.master,v.total)}</div><b class="fraction">${v.master} / ${v.total}</b>${ic('right',16)}`,'chapter progress-row',c)
 }).join('')}</section>
 <div class="section-heading"><h2>练习记录</h2><span>最近 30 组</span></div>${recent()}`
}
function settingsPage(){
 const p=db.prefs;
 function item(title,body,detail=''){
  return `<div class="setting-row"><div><b>${title}</b>${detail?`<small>${detail}</small>`:''}</div>${body}</div>`
 }
 return `<div class="setting-links">
 ${[['stats','学习统计','stats'],['notes','笔记本','note'],['due','今日复习','retry']].map(([k,t,i])=>btn('go',ic(i,21)+t+ic('right',16),'card',k)).join('')}</div>
 <div class="section-heading"><h2>练习偏好</h2></div>
 <section class="card setting-card">
 ${item('每日目标',btn('goal',p.goal+' 题'+ic('right',16),'textbtn'))}
 ${item('外观',segmented([['light','浅色'],['dark','深色'],['system','跟随系统']],'appearance',p.theme))}
 ${item('题目和解析字号',segmented([[.92,'小'],[1,'中'],[1.13,'大'],[1.26,'特大']],'fontSize',p.size))}
 ${item('核对后展开完整解析',btn('expandDefault','<i></i>','switch '+(p.expand?'active':''),'',`role="switch" aria-label="核对后展开完整解析" aria-checked="${p.expand}"`),'关闭后可以逐步查看推导，考前自测交卷后始终显示详解。')}
 ${item('自评后自动下一题',btn('quick','<i></i>','switch '+(p.quick?'active':''),'',`role="switch" aria-label="自评后自动下一题" aria-checked="${p.quick}"`),'自动核对的题会停在本题，方便检查。')}
 </section>
 <div class="section-heading"><h2>学习记录</h2></div>
 <section class="card setting-card">
 ${item('Markdown 复习册',btn('handout',ic('book',16)+'生成','btn sm subtle'),'按错题、收藏或笔记整理，附完整分步解析。')}
 ${item('导出备份',btn('export',ic('download',16)+'导出','btn sm subtle'),'进度、笔记、草稿和设置打包为 JSON，可用于换设备。')}
 ${item('导入备份',btn('import',ic('upload',16)+'导入','btn sm'),'确认后将替换本机记录。建议先导出当前进度。')}
 ${item('清空本机记录',btn('reset','清空','textbtn destructive'),'仅影响本软件，需要再次确认。')}
 </section>
 <div class="section-heading"><h2>关于拾阶</h2></div>
 <section class="card about"><div class="inline"><img src="${ICON_SRC}" width="38" height="38" alt=""><b>拾阶微积分</b><span>1.0 · 离线版</span></div>
 <p>题目整理自汕头大学《高等微积分习题册》2026 秋版。含 186 题、768 个解析步骤、32 张配图。解析和练习选项供自学核对，原册页码可用于回查。</p>
 <p>52 道数值题和 24 道选择题可核对结果，推导过程请自行检查。其余 110 道题请对照详解自评。练习记录仅保存在本机，不自动同步。</p>
 <p>保留最近 30 组练习的答题详情和草稿，早期作答计入累计统计。请定期备份，尤其在清理浏览器数据、移动网页或卸载应用之前。</p>
 <p>使用 KaTeX 渲染公式。若公式过长，可左右滑动阅读或点开放大。</p>
 <p class="keyhelp">练习时按 ← / → 切换题目，按空格核对答案，数字键 1–4 选项，Esc 返回。</p>
 </section>`
}

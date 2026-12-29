function browse(filter={}){
 if(app.page==='practice')pauseTimer();
 resetFilter();Object.assign(app.filter,filter);app.bankView='all';show('bank')
}
function changePref(k,v){
 db.prefs[k]=v;persist();show(app.page,true)
}
function action(act,key,el){
 const r=activeRun(),p=app.page;
 if(p==='practice'&&r&&isExam(r)&&Date.now()>=r.deadline){
    tickClocks();return
 }
 switch(act){
  case 'accept':{const cb=onAccept;dismiss();if(cb)cb();break}
  case 'close':dismiss();break;
  case 'refresh':location.reload();break;
  case 'go':go(key);break;
  case 'goal':pickGoal();break;
  case 'setGoal':changePref('goal',+key);break;
  case 'appearance':changePref('theme',key);break;
  case 'theme':changePref('theme',isDark()?'light':'dark');break;
  case 'fontSize':changePref('size',+key);break;
  case 'expandDefault':changePref('expand',!db.prefs.expand);break;
  case 'quick':changePref('quick',!db.prefs.quick);break;
  case 'continue':continueStudy();break;
  case 'resume':resumeRun(key);break;
  case 'config':modeConfig(key);break;
  case 'create':launchConfig();break;
  case 'export':exportDb();break;
  case 'handout':makeHandout();break;
  case 'saveMd':saveHandout();break;
  case 'import':importDb();break;
  case 'reset':resetAll();break;
  case 'search':
    browse();$('#query').focus();break;
  case 'openChapter':
    resetFilter();app.showChapter=+key;app.bankView='chapters';show('bank');see('.expanded');break;
  case 'expandChapter':
    app.showChapter=app.showChapter===+key?0:+key;show('bank',true);
    if(app.showChapter)see('.expanded');break;
  case 'startChapter':{
    const arr=qs.filter(q=>q.chapter===+key);
    start(arr,'unit',chapterNos[key]+'练习',startingIndex(arr));break
  }
  case 'startUnit':startUnit(key);break;
  case 'browseUnit':browse({unit:key,ch:String(parseInt(key))});break;
  case 'dueRun':start(dueList(),'review','今日复习');break;
  case 'bankView':resetFilter();app.bankView=key;show('bank');break;
  case 'wrongTab':resetFilter();app.wrongTab=+key;show(p);break;
  case 'clearFilter':{const k=app.wrongTab;resetFilter();app.wrongTab=k;show(p);break}
  case 'more':app.limit+=24;$('#results').innerHTML=listResults();break;
  case 'openQ':case 'listStart':case 'listShuffle':{
    const arr=act==='listShuffle'?mix(filtered()):filtered();
    const i=act==='openQ'?arr.findIndex(q=>q.id===key):0;
    const title=app.filter.unit&&arr.length?nameOf(arr[0]):app.filter.tag||pageNames[p];
    start(arr,'browse',title,i);break
  }
  case 'fav':{
    const flag=!meta(key).fav;updateMeta(key,'fav',flag);
    if(p==='practice')el.outerHTML=star(byId[key]);else show(p,true);
    toast(flag?'已加入收藏夹':'已取消收藏');break
  }
  case 'editNote':if(!r||p!=='practice'||!isExam(r))openNote(key);break;
  case 'leave':leaveStudy();break;
  case 'jump':jump(+key);break;
  case 'grid':
    modal('grid','本组练习',sheetBody(r),'grid-modal');
    requestAnimationFrame(()=>{const now=$('.grid-modal .now');if(now)now.scrollIntoView({block:'center'})});break;
  case 'flag':{
    const a=dataFor(r);a.flag=!a.flag;persist();show('practice',true);
    toast(a.flag?'已在答题卡标记':'已取消标记');break
  }
  case 'nextFlag':jump(findNext(r,a=>a.flag));break;
  case 'prev':jump(r.at-1);break;
  case 'next':nextQuestion();break;
  case 'finish':requestFinish(r);break;
  case 'reveal':reveal();break;
  case 'rate':rate(+key);break;
  case 'hint':hintStep();break;
  case 'oneMore':{
    const a=dataFor(r);a.hint=(a.hint||0)+1;
    if(a.hint>=currentQ(r).steps.length)a.full=true;
    persist();show(p,true);see('#hintEnd');break
  }
  case 'full':{
    const a=dataFor(r);a.full=!a.full;
    if(!a.full)a.hint=0;
    persist();show(p,true);see('.step-title');break
  }
  case 'pick':{
    const a=dataFor(r);if(a.open||r.end||r.submitted)break;
    if(a.choice===+key)delete a.choice;else a.choice=+key;
    persist();show('practice',true);break
  }
  case 'paper':{
    const a=dataFor(r);a.paper=!a.paper;persist();show('practice',true);break
  }
  case 'scratch':openScratch();break;
  case 'formats':inputHelp();break;
  case 'enlarge':openFigure(key);break;
  case 'zoom':zoom(+key);break;
  case 'tag':browse({tag:key});break;
  case 'redoOne':start([currentQ(r)],'quick','单题重练');break;
  case 'repeat':{
    const arr=r.ids.filter(id=>{
     const a=r.data[id]||{};
     return key==='all'||key==='flag'&&a.flag||key==='wrong'&&a.grade===-1||key==='remaining'&&!a.grade
    }).map(id=>byId[id]);
    start(arr,'review',{flag:'标记题重练',wrong:'错题重练',remaining:'继续练习',all:'本组重练'}[key]);break
  }
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');
 if(el&&!el.disabled){action(el.dataset.act,el.dataset.k,el);return}
 if(e.target.classList.contains('veil'))return dismiss();
 const m=e.target.closest('.prose .katex');
 if(m&&!el&&!app.modal)openFormula(m)
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='query'){
   app.filter.query=el.value;app.limit=24;
   $('#results').innerHTML=listResults()
 }
 if(el.id==='findTag'){
   const list=tags.filter(t=>t.includes(el.value.trim()));
   $('#setTag').innerHTML=options(list.map(t=>[t,t+' · '+qs.filter(q=>q.tags.includes(t)).length+' 题']),list[0]);
   updateConfig()
 }
 if(el.id==='draft'){
   const r=activeRun();
   if(!r||r.end||r.submitted)return;
   if(isExam(r)&&Date.now()>=r.deadline)return tickClocks();
   dataFor(r).text=el.value;r.touch=Date.now();later();
   const s=$('.sheet');if(isExam(r)&&s){s.innerHTML=sheetBody(r);fitMath()}
 }
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.closest('.drop-row')){
   const f=app.filter;
   f[el.id]=el.value;app.limit=24;
   if(el.id==='ch'){f.unit='';f.tag=''}
   if(el.id==='unit')f.tag='';
   show(app.page,true)
 }else if(el.tagName==='SELECT'&&el.closest('.formset[data-mode]'))updateConfig();
 if(el.id==='mdOrder'){
   $('#mdPics').disabled=el.value==='plain';$('#mdPics').parentNode.classList.toggle('muted',el.value==='plain')
 }
 if(el.id==='restoreFile'&&el.files[0]){
  const f=el.files[0];
  if(f.size>12582912)return toast('备份过大，无法导入');
  const reader=new FileReader();
  reader.onload=()=>window.receiveBackup(reader.result);
  reader.onerror=()=>toast('文件读取失败');reader.readAsText(f,'utf-8')
 }
});
window.handleBack=()=>{
 if(app.modal){dismiss();return true}
 if(['result','practice'].includes(app.page)){leaveStudy();return true}
 if(app.page==='bank'&&app.bankView==='all'){go('bank');return true}
 if(app.page!=='home'){go('home');return true}
 return false
};
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.defaultPrevented)return;
 if(e.key==='Escape'){
    e.preventDefault();window.handleBack();return
 }
 if(app.modal){
    if(e.key==='Tab'){
     const items=$$('#layer button:not(:disabled),#layer select,#layer input,#layer textarea');
     if(items.length&&e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus()}
     else if(items.length&&!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus()}
    }
    return
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.body.classList.contains('studying')){
    e.preventDefault();action('search');return
 }
 if(e.altKey||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(app.page!=='practice')return;
 const r=activeRun(),q=currentQ(r);
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();
   const n=r.at+(e.key==='ArrowLeft'?-1:1);
   if(n>=0&&n<r.ids.length)jump(n)
 }else if(e.key===' '&&!e.target.closest('button')&&$('.reveal')){e.preventDefault();reveal()}
 else if(/^[1-4]$/.test(e.key)&&q.choices&&q.choices.length>=+e.key&&!e.repeat){e.preventDefault();action('pick',String(+e.key-1))}
});
window.flushProgress=()=>{if(app.page==='practice')pauseTimer();else if(saveTimer)persist(true)};
window.addEventListener('pagehide',window.flushProgress);
window.addEventListener('storage',e=>{
 if((e.key===KEY||e.key===null)&&(!e.newValue||e.newValue!==JSON.stringify(db))){
   conflict=true;clearTimeout(saveTimer);
   if(app.modal)dismiss();
   show(app.page,true);toast('另一窗口已修改进度，请刷新后再练习',4000)
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)window.flushProgress();
 else{
  lastClock=0;if(app.page==='practice')tickClocks();
  else if(today!==day()&&!app.modal)show(app.page,true)
 }
});
let resizeId=0;
window.addEventListener('resize',()=>{clearTimeout(resizeId);resizeId=setTimeout(fitMath,130)});
if(window.matchMedia){
 const mode=matchMedia('(prefers-color-scheme:dark)');
 const update=()=>{if(db.prefs.theme==='system'){applyPrefs();if(!app.modal)show(app.page,true)}};
 if(mode.addEventListener)mode.addEventListener('change',update);else mode.addListener(update)
}
setInterval(()=>{
 if(app.page==='practice')tickClocks();
 else if(!document.hidden&&!app.modal&&today!==day())show(app.page,true)
},1000);
resetFilter();show('home');
if(document.fonts)document.fonts.ready.then(fitMath);

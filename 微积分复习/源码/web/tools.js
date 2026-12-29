let onAccept=null,onClose=null,returnFocus=null;
function dismiss(){
 if(!app.modal)return;
 const cb=onClose;onAccept=null;onClose=null;
 layer.innerHTML='';app.modal='';document.body.classList.remove('modal-on');
 root.removeAttribute('inert');root.removeAttribute('aria-hidden');
 if(returnFocus&&returnFocus.isConnected)try{returnFocus.focus({preventScroll:true})}catch(e){}
 returnFocus=null;
 if(cb)cb()
}
function modal(id,title,content,cls='',cb=null){
 if(app.modal)dismiss();
 returnFocus=document.activeElement;app.modal=id;
 layer.innerHTML=`<div class="veil"><section class="modal ${cls}" role="dialog" aria-modal="true" aria-labelledby="dialogTitle"><div class="modal-head between"><h2 id="dialogTitle">${esc(title)}</h2>${ib('close','close','关闭')}</div><div class="modal-body">${content}</div></section></div>`;
 document.body.classList.add('modal-on');
 const el=$('.modal-head button');
 if(el)el.focus({preventScroll:true});
 root.setAttribute('inert','');root.setAttribute('aria-hidden','true');onClose=cb;fitMath()
}
function ask(title,body,label,callback,danger=false){
 modal('confirm',title,`<p class="ask-msg">${esc(body)}</p><div class="dialog-actions">${btn('close','取消','btn') }${btn('accept',esc(label),'btn '+(danger?'danger':'primary'))}</div>`,'small-modal');
 onAccept=callback
}
function pickGoal(){
 modal('goal','每日练习目标',`<p class="helper">每次核对计 1 题，重练也计入当日目标。</p>
 <div class="goal-sel">${[5,10,15,20,30].map(n=>btn('setGoal',n+' 题','btn '+(db.prefs.goal===n?'subtle active':''),n)).join('')}</div>`,'small-modal')
}
function modeConfig(k){
 const topic=k==='topic',exam=k==='exam';
 let title=topic?'专项练习':exam?'限时自测':'随机练习';
 const chaptersIn=[['','全册 186 题'],...chapters.map(c=>[c,chapterNos[c]+' '+chapterNames[c]])];
 const ts=tags.map(t=>[t,t+' · '+qs.filter(q=>q.tags.includes(t)).length+' 题']);
 modal('config',title,`<div class="formset" data-mode="${k}">
 ${topic?`<label for="findTag">选择知识点</label><input class="plain-field" type="search" placeholder="输入关键词筛选 104 个知识点" id="findTag">${field('setTag','选择知识点',ts,ts[0][0])}`:`<label for="setChapter">练习范围</label>${field('setChapter','选择章节',chaptersIn,'')}`}
 <label for="setNumber">题量</label>${field('setNumber','选择题量',[5,10,15,20,30].map(n=>[n,n+' 题']).concat([['all','全部题目']]),topic?'all':10)}
 ${exam?`<label for="setTime">限时</label>${field('setTime','设置时长',[5,10,15,30,45,60,90,120,150].map(n=>[n,n+' 分钟']),30)}<p class="helper">开始后倒计时不会暂停。交卷后自动核对可识别的结果，主观题需要自评。纸上作答请勾选「已在纸上作答」。</p>`:
 `<label for="setOrder">选题顺序</label>${field('setOrder','选题顺序',[['first','未练优先'],['random','完全随机'],['seq','原册顺序']],'first')}`}
 <div id="run-preview"></div></div>`)
 updateConfig()
}
function configData(){
 const mode=$('.formset').dataset.mode,exam=mode==='exam',k=mode==='topic'?$('#setTag').value:$('#setChapter').value;
 const list=mode==='topic'?qs.filter(q=>q.tags.includes(k)):qs.filter(q=>!k||q.chapter===+k);
 const n=$('#setNumber').value;
 return {mode,k,list,exam,count:n==='all'?list.length:Math.min(+n,list.length)}
}
function updateConfig(){
 const c=configData();
 $('#run-preview').innerHTML=btn('create',c.count?'开始'+(c.exam?'自测':'练习')+' · '+c.count+' 题'+ic('arrow',18):'没有找到相关知识点','btn primary wide','',c.count?'':'disabled')
}
function launchConfig(){
 const {mode,k,list,exam,count}=configData(),minutes=exam?+$('#setTime').value:0;
 if(!count)return;
 const order=exam?'random':$('#setOrder').value;
 const pick=order==='random'?mix(list):order==='seq'?list:untriedFirst(list);
 const t=mode==='topic'?k+'专项':(k?chapterNos[+k]:'全册')+(exam?'自测':'随机练习');
 dismiss();start(pick.slice(0,count),exam?'exam':'free',t,0,minutes)
}
function openNote(id){
 const q=byId[id];if(!q)return;
 const old=meta(id).note;
 modal('note','我的笔记',`<p class="helper">${ref(q)} · 原册第 ${q.page} 页 · ${q.number}</p>
 <textarea id="notepad" maxlength="4000" aria-label="我的笔记" rows="7" placeholder="记录这道题的切入点、易错处或另一种解法…">${esc(old)}</textarea>
 <div class="between"><span class="muted" id="note-saved">${old?'已保存':'自动保存到本机'}</span>${btn('close','完成','btn primary')}</div>`,'',()=>{
   persist();recalc();
   if(app.page==='practice'||app.page==='notes'||app.page==='bank')show(app.page,true)
 });
 const ta=$('#notepad');ta.focus();ta.setSelectionRange(old.length,old.length);
 ta.addEventListener('input',()=>{
    const note=ta.value.trim();
    db.meta[id]=Object.assign(meta(id),{note,t:Date.now()});
    clearTimeout(saveTimer);$('#note-saved').textContent=note?'正在保存…':'笔记已清空';
    saveTimer=setTimeout(()=>{
       const ok=persist();
       if($('#note-saved'))$('#note-saved').textContent=ok?(note?'已保存':'笔记已清空'):'请导出备份'
    },250)
 })
}
function inputHelp(){
 modal('formats','数值输入格式',`<div class="readable"><p>只输入最终值，可写小数、分数和常用表达式。示例</p>
 <div class="math-guide">${[['3/4','\\frac34'],['2*pi/3','\\frac{2\\pi}3'],['sqrt(2)','\\sqrt2'],['e^(-2)','e^{-2}'],['ln(2)/2','\\frac{\\ln 2}{2}']].map(([x,y])=>`<div><code>${x}</code>${expr(y)}</div>`).join('')}</div>
 <p>支持 π、√、幂、sin、cos 和 tan，角度用弧度。分母有乘积时请加括号，如 1/(2*pi)。</p>
 <p>误差容许值为百万分之一乘以 1 与标准值绝对值中的较大者。未识别的输入可以自评。</p></div>`)
}
function openFigure(id){
 const q=byId[id];if(!q||!q.figure)return;
 modal('figure','解题示意图',`<div class="pannable"><img alt="${esc(q.title)}" src="${pictures[q.figure]}"></div><div class="zoomtools">${ib('zoom','minus','缩小','-1')}<span id="magnification">100%</span>${ib('zoom','plus','放大',1)}</div>`,'big-modal')
}
function openFormula(k){
 const math=k.querySelector('annotation');
 if(!math||app.modal)return;
 modal('formula','查看公式',`<div class="pannable math-pan"><div>${expr(math.textContent,true)}</div></div><div class="zoomtools">${ib('zoom','minus','缩小','-1')}<span id="magnification">100%</span>${ib('zoom','plus','放大',1)}</div>`,'big-modal')
}
function zoom(d){
 const area=$('.pannable'),el=$('#magnification'),pct=cap(parseInt(el.textContent)+25*d,50,400);
 if(app.modal==='formula')area.firstElementChild.style.fontSize=pct*.21+'px';
 else area.firstElementChild.style.width=pct+'%';
 el.textContent=pct+'%'
}
function fitMath(){
 const rootNode=app.modal?layer:root;
 rootNode.querySelectorAll('.display').forEach(d=>{
   const k=d.querySelector('.katex');if(!k)return;
   d.classList.remove('wrap-equation','long');
   k.style.fontSize='';let w=k.scrollWidth;
   if(w>d.clientWidth*1.12&&k.querySelectorAll('.katex-html > .katex-base').length>=2){
      d.classList.add('wrap-equation');w=k.scrollWidth
   }
   if(w>d.clientWidth-6&&d.clientWidth>0){
     const px=parseFloat(getComputedStyle(k).fontSize);
     k.style.fontSize=Math.max(Math.min(px,16),px*(d.clientWidth-8)/w)+'px'
   }
   let tip=d.nextElementSibling;
   if(tip&&!tip.classList.contains('pan-tip'))tip=null;
   if(d.scrollWidth>d.clientWidth+2){
      d.classList.add('long');
      if(!tip)d.insertAdjacentHTML('afterend','<div class="pan-tip">↔ 左右滑动查看完整公式，轻点可放大</div>')
   }else if(tip)tip.remove()
 });
 const cur=$('.sheet .gridnum.now'),nums=$('.sheet .numbers');
 if(nums&&cur&&(cur.offsetTop>=nums.scrollTop+nums.clientHeight-27||cur.offsetTop<nums.scrollTop))nums.scrollTop=Math.max(0,cur.offsetTop-nums.clientHeight/2)
}
function openScratch(){
 const r=activeRun(),a=dataFor(r),readonly=!!r.end;
 const strokes=a.ink||(a.ink=[]);
 const prompt=currentQ(r).question;
 modal('scratch','草稿纸',`<div class="scratch-q prose">${rich(prompt)}</div>
 <div class="canvas-frame"><canvas width="1500" height="1200" id="drawing" aria-label="手写草稿纸"></canvas></div>
 <div class="penbar">${readonly?'<span>历史草稿</span>':ib('pen','pen','紫色笔',0,'ink0 active')+ib('pen','pen','橙色笔',1,'ink1')+ib('pen','eraser','橡皮',2,'ink2')+ib('undo','undo','撤销')+ib('clearInk','trash','清空草稿')}
 ${btn('close','完成','btn sm primary')}</div>`,'pad-modal',()=>{
   if(!readonly){persist();show('practice',true)}
 });
 const cv=$('#drawing'),ctx=cv.getContext('2d');
 ctx.scale(1.5,1.5);ctx.lineJoin='round';ctx.lineCap='round';
 let pen=0,stroke=null,pid=null;
 function paint(st,last=false){
  const tool=st[0],start=last?Math.max(1,st.length-4):1;
  ctx.globalCompositeOperation=tool===2?'destination-out':'source-over';
  ctx.strokeStyle=tool===0?(isDark()?'#b7afff':'#423caf'):'#ea813a';
  ctx.lineWidth=tool===2?44:4;
  ctx.beginPath();ctx.moveTo(st[start],st[start+1]);
  for(let i=start+2;i<st.length;i+=2)ctx.lineTo(st[i],st[i+1]);
  if(st.length===3)ctx.lineTo(st[1]+.1,st[2]+.1);
  ctx.stroke()
 }
 function render(){ctx.clearRect(0,0,1000,800);strokes.forEach(s=>paint(s))}
 render();
 if(readonly)return;
 function add(e){
   const rec=cv.getBoundingClientRect(),x=cap(Math.round((e.clientX-rec.left)*1000/rec.width),0,1000),y=cap(Math.round((e.clientY-rec.top)*800/rec.height),0,800);
   if(stroke.length>4999)return;
   const n=stroke.length;
   if(n>=3&&Math.abs(x-stroke[n-2])+Math.abs(y-stroke[n-1])<2)return;
   stroke.push(x,y);paint(stroke,true)
 }
 cv.addEventListener('pointerdown',e=>{
   if(pid!=null||e.button!==0)return;
   e.preventDefault();
   if(strokes.length>=160)return toast('已画 160 笔，请先撤销或清空草稿');
   pid=e.pointerId;cv.setPointerCapture(pid);stroke=[pen];strokes.push(stroke);add(e)
 });
 cv.addEventListener('pointermove',e=>{if(e.pointerId===pid)add(e)});
 function end(e){if(pid===e.pointerId){pid=null;stroke=null;later()}}
 for(const k of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(k,end);
 $('.penbar').addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el||pid!=null)return;
  if(el.dataset.act==='pen'){
    pen=+el.dataset.k;
    $$('.penbar [data-act="pen"]').forEach(t=>t.classList.toggle('active',t===el))
  }
  if(el.dataset.act==='undo'){strokes.pop();render();later()}
  if(el.dataset.act==='clearInk'&&strokes.length){
    if(el.dataset.armed==='1'){
      strokes.length=0;render();later();el.dataset.armed='';el.classList.remove('destructive')
    }else{
      el.dataset.armed='1';el.classList.add('destructive');toast('再点一次清空本题草稿',1800);
      setTimeout(()=>{el.dataset.armed='';el.classList.remove('destructive')},2000)
    }
  }
 })
}
function exportDb(){
 if(app.page==='practice')pauseTimer();
 let content=JSON.stringify(db);
 if(invalidStore){try{content=localStorage.getItem(KEY)||content}catch(e){}}
 if(native&&native.exportData){
  try{native.exportData(content)}catch(e){toast('无法打开文件选择器，请重试')}
  return
 }
 const d=new Date();downloadText(content,'application/json','拾阶微积分-'+day()+'-'+pad(d.getHours())+pad(d.getMinutes())+'.json')
}
function importDb(){
 if(native&&native.importData){
  try{native.importData()}catch(e){toast('无法打开文件选择器，请重试')}
  return
 }
 const inp=$('#restoreFile');inp.value='';inp.click()
}
function replaceDb(value){
 clearTimeout(saveTimer);
 const prev={db,invalidStore,conflict,written};
 db=value;invalidStore=conflict=false;
 if(!persist(true)){
  db=prev.db;invalidStore=prev.invalidStore;conflict=prev.conflict;written=prev.written;
  toast('无法写入本机，原记录未变更。请检查可用空间。',4000);return false
 }
 app.rid='';resetFilter();show('home');return true
}
window.deviceMessage=s=>toast(String(s).slice(0,120),3200);
window.receiveBackup=s=>{
 try{
  if(typeof s!=='string'||s.length>12582912)throw Error('文件过大');
  const next=sane(JSON.parse(s.replace(/^\ufeff/,'')));
  const n=Object.values(next.meta);
  ask('导入学习记录？',`备份含 ${next.log.length} 次作答、${n.filter(m=>m.fav).length} 道收藏和 ${n.filter(m=>m.note).length} 条笔记。导入会替换本机的进度、草稿和设置。`,'替换并导入',()=>{if(replaceDb(next))toast('已导入学习记录')},true)
 }catch(e){toast('无法导入。请选择本软件导出的完整 JSON 备份。',4000)}
};
function resetAll(){
 ask('清空本机记录？','所有作答、草稿、收藏、笔记和设置都将移除。请确认已导出需要保留的内容。','继续',()=>{
  ask('最后确认','清空后只能通过以前导出的备份恢复。','清空全部记录',()=>{if(replaceDb(fresh()))toast('已清空本机记录')},true)
 },true)
}
function studySources(){
 const wrong=qs.filter(q=>info(q.id).grade===-1);
 const sets={
   wrong:['待巩固的错题',wrong],
   fav:['我的收藏',qs.filter(q=>meta(q.id).fav)],
   notes:['有笔记的题目',qs.filter(q=>meta(q.id).note)],
   due:['今日复习',dueList()],
   bank:['全册',qs]
 };
 if(app.page==='result'){
   const r=activeRun();const items=r.ids.map(k=>byId[k]);
   return Object.assign({set:['本组题目',items],mistakes:['本组答错的题',items.filter(q=>(r.data[q.id]||{}).grade<0)]},sets)
 }
 if(['bank','wrong','fav','due','notes'].includes(app.page))return Object.assign({set:['当前筛选结果',filtered()]},sets);
 return sets
}
function makeHandout(){
 const opts=Object.entries(studySources()).filter(([k,[t,arr]])=>arr.length).map(([k,[t,arr]])=>[k,t+' · '+arr.length+' 题']);
 modal('handout','导出 Markdown 复习册',`<div class="formset">
 <label for="mdSource">导出范围</label>${field('mdSource','选择导出范围',opts,opts[0][0])}
 <label for="mdOrder">内容</label>${field('mdOrder','导出内容',[['end','先列题目，文末附详解'],['each','每道题后紧跟详解'],['plain','只导出练习题']],'end')}
 <label class="md-check"><input id="mdNotes" type="checkbox" checked>附上我的笔记</label>
 <label class="md-check"><input id="mdPics" type="checkbox" checked>详解中嵌入配图</label>
 <p class="helper">公式使用 LaTeX。部分 Markdown 阅读器会隐藏内嵌 SVG 图片。复习册不包含手写草稿，迁移进度请用 JSON 备份。</p>
 ${btn('saveMd',ic('download',17)+'保存为 .md','btn primary wide')}</div>`)
}
function mdText(raw){
 return raw.split('\n').map(line=>{
   const m=line.match(/^\$([^$]+)\$[。.]?$/);
   return m&&m[1].length>14?'$$\n'+m[1]+'\n$$':line
 }).join('\n\n')
}
function markdownFor(label,list,order,notes=true,pics=true){
 const head=`# 高等微积分 · ${label}\n\n拾阶微积分　|　2026 秋　|　${day()}　|　共 ${list.length} 题`;
 let prompts=[],keys=[],illustrations=[];
 list.forEach((q,i)=>{
   const loc=`第 ${i+1} 题　${ref(q)}　${q.number}`;
   const line=`原册第 ${q.page} 页 · PDF 第 ${q.pdf_page} 页 · ${q.id}`;
   let input=`### ${loc}\n\n${line}\n\n${mdText(q.question)}`;
   if(q.choices)input+='\n\n'+q.choices.map((v,k)=>String.fromCharCode(65+k)+'. '+v).join('　　');
   const note=meta(q.id).note;
   let user='';
   if(notes&&note){
     const tick=String.fromCharCode(96);
     const fence=tick.repeat(Math.max(3,...(note.match(/\x60+/g)||[]).map(z=>z.length+1)));
     user=`\n\n**我的笔记**\n\n${fence}text\n${note}\n${fence}`
   }
   let key=`**参考答案**\n\n${q.choices&&!q.answer.startsWith('选 ')?'选 '+String.fromCharCode(q.value+65)+'。 ':''}${mdText(q.answer)}`;
   if(pics&&q.figure&&order!=='plain'){
     key+=`\n\n![${q.title}][fig-${q.id}]`;illustrations.push(`[fig-${q.id}]: ${pictures[q.figure]}`)
   }
   key+='\n\n'+q.steps.map((s,n)=>'**第 '+(n+1)+' 步**\n\n'+mdText(s)).join('\n\n');
   if(q.note)key+='\n\n**解题提醒**\n\n'+mdText(q.note);
   key+=user;
   if(order==='each')input+='\n\n'+key;
   else if(order==='end')keys.push('### '+loc+'\n\n'+key);
   else input+=user;
   prompts.push(input)
 });
 const lines=[head,order==='each'?'## 题目与详解':'## 自主练习',...prompts];
 if(keys.length)lines.push('## 答案与分步解析',...keys);
 if(illustrations.length)lines.push(...illustrations);
 return lines.join('\n\n')+'\n'
}
function saveHandout(){
 const [label,list]=studySources()[$('#mdSource').value],order=$('#mdOrder').value;
 const md=markdownFor(label,list,order,$('#mdNotes').checked,$('#mdPics').checked);
 dismiss();
 if(native&&native.exportMarkdown){try{native.exportMarkdown(md)}catch(e){toast('无法打开文件选择器，请重试')}}
 else downloadText(md,'text/markdown','拾阶微积分-'+label+'-'+day()+'.md')
}
function downloadText(content,type,name){
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 link.download=name;link.href=url;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),25000);toast('已请求下载，请确认文件保存成功')
}

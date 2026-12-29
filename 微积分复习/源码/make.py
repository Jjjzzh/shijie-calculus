"""生成不依赖网络的单文件 HTML。默认读取本地高等微积分 SQLite 题库。"""
from pathlib import Path
import json, hashlib, base64, math, re, sqlite3, sys
here=Path(__file__).resolve().parent
output=here.parent
root=output.parent
web=here/'web'
def read(p):return Path(p).read_text(encoding='utf-8-sig')
def b64(b):return base64.b64encode(b).decode('ascii')
def js(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c').replace('\u2028',r'\u2028').replace('\u2029',r'\u2029')
def rules():
    pi=math.pi
    values={
        '01-05':6/55,'01-06':64/15,'01-07':13/6,'01-08':4/3,'01-09':17/6,
        '02-03':pi*(1-1/math.e),'02-04':pi/4*(2*math.log(2)-1),'02-06':6*pi,
        '03-02':1.5,'03-03':math.log(2)/2-5/16,'03-04':0,'03-06':1/8,
        '04-04':.125,'04-05':pi/10,'04-06':32*pi/3,'05-01':14,
        '07-01':pi*(pi-2)/8,'07-03':0,'07-04':250*pi/3,
        '08-02':math.sqrt(2),'08-04':math.sqrt(3)/2*(1-math.exp(-2)),
        '09-04':-56/15,'09-06':13,'09-07':14,
        '10-01':13*pi/3,'10-02':pi/2*(1+math.sqrt(2)),'10-03':4*math.sqrt(61),'10-05':2*pi/15*(6*math.sqrt(3)+1),
        '11-02':3*pi/2,'11-03':.5,'11-04':.125,
        '12-01':-pi,'12-02':0,'12-03':pi*pi/4,'12-04':-7/6+math.sin(2)/4,
        '13-03':81*pi,'13-04':2/15,'14-02':-20*pi,'16-01':0,'16-03':2/15,
        '17-03':2*pi,'18-02':12,'18-03':pi/(8*math.sqrt(2)),'18-11':3,'18-12':1.5,
        '21-04':0,'21-05':1/6,'22-03':1/6,'23-03':-2/9,'23-06':0,'31-02':0,'31-07':3
    }
    out={k:dict(kind='number',value=v) for k,v in values.items()}
    def choice(k,choices,solution):
        assert k not in out
        out[k]=dict(kind='choice',choices=choices,value=solution)
    for i,j in [(1,0),(2,1),(3,0)]:choice(f'24-{i:02d}',['正确','错误'],j)
    for key in ['23-05','23-07','23-08']+[f'24-{i:02d}' for i in range(4,17) if i!=6]:
        choice(key,['收敛','发散'],1 if key in ('23-05','23-07','24-04','24-09','24-14','24-16') else 0)
    choice('24-06',[r'任意 $\alpha>0$ 都收敛',r'仅在 $\alpha>1$ 时收敛',r'仅在 $0<\alpha<1$ 时收敛','任意正参数下都发散'],1)
    for j,k in enumerate([1,0,0,1,2],1):
        choice(f'25-{j:02d}',['绝对收敛','条件收敛','发散']+([r'收敛性与 $\alpha$ 的取值有关'] if j==5 else []),k)
    return out
def extract():
    db=sqlite3.connect((root/'data/高等微积分.sqlite3').as_uri()+'?mode=ro',uri=True)
    db.row_factory=sqlite3.Row
    questions=[]
    figures={}
    grades=rules()
    for row in db.execute('SELECT * FROM bank ORDER BY id'):
        item=dict(row)
        k=item['id']
        del item['solution']
        item['steps']=[a[0] for a in db.execute('SELECT explanation FROM steps WHERE id=? ORDER BY step',(k,))]
        item['tags']=[a[0] for a in db.execute('SELECT tag FROM topics WHERE id=? ORDER BY rowid',(k,))]
        item.update(grades.get(k[5:],dict(kind='manual')))
        if item['kind']=='choice':
            item['question']=item['question'].split('选项为 A')[0].strip()
            if k.startswith('AC26-24-') and int(k[-2:])<=3:
                assert item['answer'].startswith(item['choices'][item['value']])
            if k.startswith('AC26-25-') and not k.endswith('05'):
                assert item['choices'][item['value']] in item['answer']
            if item['choices']==['收敛','发散']:
                assert item['answer'].startswith(item['choices'][item['value']]),k
        if item['figure']:
            p=root/'题库/高等微积分-2026秋'/item['figure']
            source=read(p)
            source=source[source.index('<svg '):]
            source=re.sub(r'<metadata>.*?</metadata>|<!--.*?-->','',source,flags=re.S)
            assert not re.search(r'<script|href="(?!#)',source,re.I)
            item['figure']=p.stem
            figures[p.stem]='data:image/svg+xml;base64,'+b64(source.encode())
        questions.append(item)
    db.close()
    assert len(questions)==186 and len(figures)==32 and sum(len(q['steps']) for q in questions)==768
    assert all(k in {q['id'][5:] for q in questions} for k in grades)
    (here/'questions.json').write_text(js(questions),'utf-8')
    (here/'figures.json').write_text(js(figures),'utf-8')
    print('打包',len(questions),'题、',len(figures),'图、',len(grades),'道可核对结果的题')
def vendor():
    s=root/'tmp/node_modules/katex'
    d=here/'katex'
    d.mkdir(exist_ok=True)
    css=read(s/'dist/katex.min.css')
    def fonts(m):
        name=m.group(1)
        return 'src:url(data:font/woff2;base64,'+b64((s/'dist/fonts'/name).read_bytes())+') format("woff2")'
    css,cnt=re.subn(r'src:url\(fonts/([^)]*?\.woff2)\)[^;}]*',fonts,css)
    assert cnt and 'url(fonts/' not in css
    (d/'fonts.css').write_text(css,encoding='utf8')
    for x,y in [(s/'dist/katex.min.js',d/'katex.min.js'),(s/'LICENSE',d/'LICENSE.txt')]:y.write_bytes(x.read_bytes())
    print('已嵌入',cnt,'个 KaTeX 字体')
def build():
    if '--refresh' in sys.argv or not (here/'questions.json').exists():extract()
    if not (here/'katex/fonts.css').exists():vendor()
    if '--data' in sys.argv:return
    shell=read(web/'index.html')
    assets={
     'APPICON':'data:image/svg+xml;base64,'+b64((web/'icon.svg').read_bytes()),
     'STYLES':read(here/'katex/fonts.css')+'\n'+read(web/'style.css'),
     'KATEX':read(here/'katex/katex.min.js').replace('</script',r'<\/script'),
     'LICENSE':read(here/'katex/LICENSE.txt'),
     'QUESTIONS':read(here/'questions.json'),
     'FIGURES':read(here/'figures.json'),
     'HERO':'data:image/svg+xml;base64,'+b64((web/'hero.svg').read_bytes()),
     'CODE':'\n'.join(read(web/f) for f in ['icons.js','engine.js','app.js','session.js','tools.js','events.js'])
    }
    for tag,val in assets.items():
        key='@@'+tag+'@@'
        assert key in shell,tag
        shell=shell.replace(key,val)
    assert '@@CODE@@' not in shell
    path=output/'拾阶微积分.html'
    path.write_bytes(shell.encode('utf8'))
    print(path.name,len(path.read_bytes()),hashlib.sha256(path.read_bytes()).hexdigest())
if __name__=='__main__':build()

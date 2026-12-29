"""Assemble and verify the offline study bundle, without user records or signing material."""
import hashlib, json, re, zipfile, sqlite3
from pathlib import Path
from posixpath import normpath,join,dirname

root=Path(__file__).resolve().parents[2]
folder=Path(__file__).resolve().parent.parent
mdroot=root/'题库'/'高等微积分-2026秋'
app='拾阶微积分'
page=folder/(app+'.html')
apk=folder/(app+'.apk')
database=root/'data/高等微积分.sqlite3'
html=page.read_text('utf8')
assert not re.search(r'@@[A-Z]+@@',html)
with zipfile.ZipFile(apk) as z:
    assert z.testzip() is None and z.read('assets/index.html')==page.read_bytes()
    assert z.read('classes.dex').startswith(b'dex\n')
    assert not any(name.endswith(('.p12','.jks','.dpapi','.json')) for name in z.namelist())
def data(tag):
    return json.loads(re.search('<script type="application/json" id="'+tag+'">(.*?)</script>',html,re.S)[1])
q=data('questions')
fig=data('figures')
assert len(q)==186 and len(fig)==32
assert sum(len(x['steps']) for x in q)==768
assert len({item['id'] for item in q})==186
assert len({item['section'] for item in q})==31
assert len({tag for item in q for tag in item['tags']})==104
assert [sum(x['kind']==t for x in q) for t in ('manual','number','choice')]==[110,52,24]
con=sqlite3.connect(database.as_uri()+'?mode=ro',uri=True)
con.row_factory=sqlite3.Row
assert con.execute('PRAGMA integrity_check').fetchone()[0]=='ok'
for item in q:
    k=item['id']
    row=con.execute('SELECT * FROM bank WHERE id=?',(k,)).fetchone()
    for field in ['id','number','page','pdf_page','section','section_title','chapter','answer','title','note']:
        assert item[field]==row[field],(k,field)
    assert (row['question'].split('选项为 A')[0].strip() if item['kind']=='choice' else row['question'])==item['question']
    assert row['solution']=='\n'.join(item['steps'])
    assert {r[0] for r in con.execute('SELECT tag FROM topics WHERE id=?',(k,))}==set(item['tags'])
    assert not item['figure'] or (item['figure'] in fig and Path(row['figure']).stem==item['figure'])
con.close()
files={page.name:page.read_bytes(),apk.name:apk.read_bytes(),'数据/'+database.name:database.read_bytes()}
guide=(folder/'使用说明.md').read_text('utf8')
files['使用说明.md']=guide.replace('../题库/高等微积分-2026秋/','Markdown题库/').encode('utf8')
for file in sorted(mdroot.rglob('*')):
    if file.is_file() and file.suffix in ('.md','.svg'):
        files['Markdown题库/'+file.relative_to(mdroot).as_posix()]=file.read_bytes()
assert len(files)==227
refs=0
for name,blob in files.items():
    if name.endswith('.md'):
        for ref in re.findall(r'\]\(([^()\n]+\.(?:md|svg|html|apk))(?:#[^)]*)?\)',blob.decode('utf8')):
            key=normpath(join(dirname(name),ref))
            assert key in files,(name,ref,key)
            refs+=1
assert refs>900
out=folder/(app+'-离线复习包.zip')
tmp=out.with_suffix('.partial')
with zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for rel,body in files.items():
        assert '..' not in Path(rel).parts
        z.writestr(app+'/'+rel,body)
with zipfile.ZipFile(tmp) as z:
    assert z.testzip() is None and len(z.namelist())==len(files)
    for rel,body in files.items():
        assert z.read(app+'/'+rel)==body
tmp.replace(out)
print('验证通过',len(files),'文件',refs,'处文档链接')
for f in (page,apk,out):
    print(f.name,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())

"""Build a self-contained APK using local Android command-line tools. No Gradle or Maven."""
from pathlib import Path
import ctypes, os, shutil, subprocess, secrets, sys, tempfile, zipfile, hashlib
import make

here = Path(__file__).resolve().parent
target = here.parent
temp_root = target.parent / 'tmp' / 'calc-app'
sdk = Path(os.getenv('CALC_SDK') or os.getenv('ANDROID_HOME') or str(temp_root/'sdk')).resolve()
jdk = os.getenv('CALC_JDK') or os.getenv('JAVA_HOME')
if not jdk and shutil.which('javac'):
    jdk = Path(shutil.which('javac')).resolve().parent.parent
if not jdk:
    raise RuntimeError('请设置 CALC_JDK 或 JAVA_HOME 指向 JDK 21。')
jhome = Path(jdk).resolve()
java = jhome/'bin/java.exe'
compile_java = jhome/'bin/javac.exe'
keytool = jhome/'bin/keytool.exe'
bt = sdk/'android-16'
if not bt.is_dir():bt = sdk/'build-tools/36.0.0'
platform = sdk/'android-36/android.jar'
if not platform.is_file():platform = sdk/'platforms/android-36/android.jar'
signer = bt/'lib/apksigner.jar'

# Protect the key password with this Windows profile's DPAPI. Never package either file.
def protect(data, decrypt=False):
    from ctypes import c_ubyte,c_ulong,POINTER,byref,Structure,windll
    class Blob(Structure):
        _fields_ = [('size',c_ulong),('ptr',POINTER(c_ubyte))]
    raw = (c_ubyte*len(data)).from_buffer_copy(data)
    source, output = Blob(len(data),raw),Blob()
    func = windll.crypt32.CryptUnprotectData if decrypt else windll.crypt32.CryptProtectData
    ok = func(byref(source),None,None,None,None,1,byref(output))
    if not ok:raise ctypes.WinError()
    try:return ctypes.string_at(output.ptr,output.size)
    finally:windll.kernel32.LocalFree(output.ptr)

def run(*cmd, cwd=None, env=None, capture=False):
    r=subprocess.run([str(i) for i in cmd],cwd=cwd,env=env,stdout=subprocess.PIPE if capture else None, check=True)
    if capture:return r.stdout.decode('utf8','replace')

def keypair():
    base=Path(os.environ['LOCALAPPDATA'])/'ShijieCalc'/'signing'
    base.mkdir(parents=True,exist_ok=True)
    path=base/'cn.shijie.calculus.p12'
    note=base/'unlock.dpapi'
    if path.exists() and not note.is_file():raise RuntimeError('签名密码文件缺失，请恢复原文件。')
    if not note.exists():
        with note.open('xb') as f:f.write(protect(secrets.token_urlsafe(35).encode('ascii')))
    pwd=protect(note.read_bytes(),True).decode('ascii')
    env=dict(os.environ,CALC_SIGN_PASS=pwd)
    if not path.is_file():
        run(keytool,'-genkeypair','-storetype','PKCS12','-keystore',path,'-alias','shijie',
            '-keyalg','RSA','-keysize','3072','-validity','15000',
            '-dname','CN=Shijie Calculus, O=Personal Study, C=CN',
            '-storepass:env','CALC_SIGN_PASS','-keypass:env','CALC_SIGN_PASS',env=env)
    return path,env

def build():
    for tool in [java,compile_java,keytool,bt/'aapt2.exe',platform,signer,bt/'lib/d8.jar']:
        if not tool.is_file():raise FileNotFoundError(tool)
    make.build()
    temp_root.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='apk-',dir=temp_root) as folder:
        work=Path(folder).resolve()
        def call(*args,**kwargs):return run(*args,cwd=work,**kwargs)
        for sub in ['classes','dex','assets']:(work/sub).mkdir()
        for sub in ['res','src']:shutil.copytree(here/'android'/sub,work/sub)
        shutil.copy2(here/'android/AndroidManifest.xml',work/'AndroidManifest.xml')
        html=target/'拾阶微积分.html'
        shutil.copy2(html,work/'assets/index.html')
        # Run native resource tools with ASCII relative arguments on Windows.
        shutil.copyfile(platform,work/'android.jar')
        aapt2=bt/'aapt2.exe'
        call(aapt2,'compile','--dir','res','-o','res.zip')
        call(aapt2,'link','-o','app-base.apk','-I','android.jar','--manifest','AndroidManifest.xml','-A','assets','res.zip')
        call(compile_java,'-encoding','UTF-8','-Xlint:-options','-source','8','-target','8',
            '-classpath','android.jar','-d','classes','src/MainActivity.java')
        with zipfile.ZipFile(work/'classes.jar','w') as jar:
            for p in sorted((work/'classes').rglob('*.class')):jar.write(p,p.relative_to(work/'classes').as_posix())
        call(java,'-Xmx512m','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8','--release','--min-api','26',
            '--lib','android.jar','--output','dex','classes.jar')
        with zipfile.ZipFile(work/'app-base.apk','a',zipfile.ZIP_DEFLATED) as app:
            app.write(work/'dex/classes.dex','classes.dex')
        call(bt/'zipalign.exe','-f','-P','16','4','app-base.apk','aligned.apk')
        key,env=keypair()
        call(java,'-jar',signer,'sign','--ks',key,'--ks-key-alias','shijie','--ks-pass','env:CALC_SIGN_PASS',
            '--v4-signing-enabled','false','--out','signed.apk','aligned.apk',env=env)
        result=call(java,'-jar',signer,'verify','--verbose','--print-certs','signed.apk',capture=True)
        print(result)
        call(bt/'zipalign.exe','-c','-P','16','4','signed.apk')
        badges=call(bt/'aapt.exe','dump','badging','signed.apk',capture=True)
        print('\n'.join(b for b in badges.splitlines() if b.startswith(('package:', 'sdkVersion:', 'targetSdkVersion:', 'launchable-activity:', 'application-label:', 'uses-permission:'))))
        assert "package: name='cn.shijie.calculus'" in badges and 'uses-permission:' not in badges
        with zipfile.ZipFile(work/'signed.apk') as app:
            assert not app.testzip()
            assert html.read_bytes()==app.read('assets/index.html')
            assert app.read('classes.dex').startswith(b'dex\n')
        out=target/'拾阶微积分.apk'
        (work/'signed.apk').replace(out)
        print(out.name, out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
if __name__=='__main__':build()

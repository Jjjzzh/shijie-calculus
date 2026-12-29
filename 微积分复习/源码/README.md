# 拾阶微积分 · 构建与校验

应用包名为 `cn.shijie.calculus`，版本 1.0。全部用户状态写入本地 Web Storage，键名为 `shijie.calc.ac26.v1`。APP 不申请网络权限，安卓文件读写通过系统文件选择器完成。静态资源通过 WebView 的本地请求拦截器提供，不连接远端服务器。

## 本地构建

从仓库根目录运行以下 PowerShell 命令。脚本按自身位置定位源代码。普通构建直接使用已保存的题目、图片和 KaTeX 资源。

```powershell
python -B 微积分复习/源码/make.py
python -B 微积分复习/源码/build_apk.py
```

第一条只重建 HTML。第二条会先重建 HTML，然后编译 Android 原生外壳，打包、对齐、签名并验证 APK。使用 Python 3.10 以上的标准库即可。要重新读取 `data/高等微积分.sqlite3` 和 Markdown 配套 SVG，可运行 `python -B 微积分复习/源码/make.py --refresh`。

安卓版使用 Windows JDK 21、Android SDK Platform 36 和 Build Tools 36.0.0。请设置 `ANDROID_HOME` 和 `JAVA_HOME`，或在当前终端设置 `CALC_SDK` 和 `CALC_JDK` 指向标准 SDK 和 JDK 的根目录。脚本不会联网下载依赖。

要核对发布文件与题库是否一致并生成离线压缩包，可在仓库根目录运行 `python -B 微积分复习/源码/package.py`。

## 签名与版本

本项目在当前 Windows 用户的 `%LOCALAPPDATA%\ShijieCalc\signing` 下保存专用签名文件和经 Windows DPAPI 保护的密码。对同包名应用做覆盖更新时，应保留原签名和可解密该密码的 Windows 配置文件。该目录未打包进应用和复习包。请勿公开密钥或将其放入源码仓库。

在新设备或不同 Windows 用户下首次构建会创建新的签名。新签名无法直接覆盖上一个签名的安装包。更换安装包前请从应用导出 JSON 备份。

## 文件分工

| 文件 | 用途 |
| --- | --- |
| `questions.json`、`figures.json` | 题库快照和本地 SVG，题号在应用和 Markdown 中保持一致 |
| `web/engine.js` | 数值表达式解析、数据校验、进度和复习间隔 |
| `web/app.js`、`web/session.js` | 题集、学习统计、练习和自测 |
| `web/tools.js`、`web/events.js` | 手写、备份、Markdown 导出和交互 |
| `web/style.css`、`web/index.html` | 响应式界面和单文件模板 |
| `android/` | 系统返回、主题、沉浸区边距和文档读写 |
| `katex/` | 离线公式字体、渲染器和原许可证 |
| `plot.py` | 使用参数曲面生成首页插画 |

## 验证记录

- 逐条核对 54 个正文书页的题号、186 个条目、768 步解析、32 个配图和 104 个知识点。数值、符号和一致性复核覆盖 171 题，其余 15 题采用人工推导核对。
- 在离线 Chrome 验证 14 种视口宽度。在 320、390、1280 像素下分别渲染所有题目和解析，检查公式、配图和横向溢出。
- 用等值表达式检验 52 道数值题，对 24 道选择题逐个遍历选项。另测自评、改判、错题消除、限时交卷、复习日跨月跨年、刷新、多窗口、保存失败及异常备份。
- 在 Android 8.0 与 15 模拟器安装并离线作答。Android 15 测试跨端 JSON 备份和整册 Markdown 导出。未在实体手机上测试。
- 构建时使用 apksigner 验证 v2、v3 签名，检查包名、最低版本、目标版本、权限，以及 APK 内置页面和交付 HTML 逐字节一致。

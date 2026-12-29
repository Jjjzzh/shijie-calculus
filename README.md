<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/cover-dark.png">
  <img src="docs/assets/cover.png" width="100%" alt="拾阶微积分 · 186 道习题、768 步解析、32 张配图">
</picture>

<p align="center"><strong>高等微积分 · 2026 秋</strong> ｜ 离线刷题</p>

<p align="center">
  <a href="https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus.apk"><img src="docs/assets/get-android.png" width="120" alt="下载安卓版 APK"></a>&nbsp;&nbsp;<a href="https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus.html"><img src="docs/assets/get-html.png" width="120" alt="下载离线网页 HTML"></a>
  <a href="https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus-Bundle.zip"><img src="docs/assets/get-bundle.png" width="120" alt="下载完整复习包 ZIP"></a>&nbsp;&nbsp;<a href="https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus-Markdown.zip"><img src="docs/assets/get-markdown.png" width="120" alt="下载 Markdown 题库"></a>
</p>

<p align="center">
  <a href="题库/高等微积分-2026秋/README.md" title="按章节浏览题库">目录</a> · <a href="题库/高等微积分-2026秋/全册详解.md" title="阅读全册详解">详解</a> · <a href="题库/高等微积分-2026秋/知识点索引.md" title="知识点索引">知识点</a> · <a href="微积分复习/使用说明.md" title="使用说明">指南</a> · <a href="https://github.com/Jjjzzh/shijie-calculus/releases/latest" title="查看最新版和下载文件">版本</a>
</p>

<img src="docs/assets/showcase.png" width="100%" alt="电脑端的二重积分解题页和手机端的深色学习首页，进度为演示数据">

## 开始练习

**在电脑上**，下载 [单文件 HTML](https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus.html)，用 Chrome 或 Edge 打开。公式字体和插图已内置，断网也能用。

**在安卓手机上**，下载 [APK](https://github.com/Jjjzzh/shijie-calculus/releases/latest/download/Shijie-Calculus.apk) 安装。支持 Android 8.0 及以上，需要可用的系统 WebView。应用无需登录，不申请网络权限。

**直接在 GitHub 阅读**，可以从 [第一题](题库/高等微积分-2026秋/题目/AC26-01-01.md) 开始，也可以打开 [自主练习](题库/高等微积分-2026秋/自主练习.md) 先独立完成，再查 [答案速查](题库/高等微积分-2026秋/答案速查.md)。

## 从一道二重积分开始

设区域 $D$ 由直线 $y=x$ 和抛物线 $y^2=4x$ 围成。要把 $\iint_D f(x,y)\,\mathrm{d}\sigma$ 写成两种积分次序，你会先找哪两个点？

<details>
<summary><strong>看第一步</strong>　求出两条边界的交点</summary>

把 $x=y$ 代入 $y^2=4x$，得 $y^2=4y$。移项并提取公因式得到 $y(y-4)=0$，所以 $y=0$ 或 $y=4$。再由 $x=y$ 得到交点 $(0,0)$ 和 $(4,4)$。

现在固定一个 $y$，画一条水平线。它从哪条边界进入区域，又从哪条边界离开？

[查看积分区域图和完整六步推导 →](题库/高等微积分-2026秋/题目/AC26-01-01.md)

</details>

在软件里点 **提示一步**，每次只看下一步。点 **核对答案**，默认展开从条件到结论的完整解析。52 道数值题和 24 道选择题可核对最终结果，其余 110 道题请对照推导自评。

## 做完一题，再决定下一步

<p align="center">
  <img src="docs/assets/steps.png" width="31%" alt="分步解析，含计算步骤和区域图">&nbsp;&nbsp;
  <img src="docs/assets/wrong.png" width="31%" alt="错题本，分为待巩固和已攻克">&nbsp;&nbsp;
  <img src="docs/assets/stats.png" width="31%" alt="深色模式下的学习统计">
</p>
<p align="center"><sub>分步解析　·　错题重练　·　学习统计　｜　截图中的进度为演示数据</sub></p>

- **按需选题**　按章节、知识点和练习状态筛选。输入 `9.2` 找单元，`p1` 和 `pdf3` 都能定位到原册第一页。
- **独立作答**　使用手写草稿纸、标记和笔记。限时自测时，交卷后再查看解析。
- **复习错题**　答错的题当天进入复习列表。连续答对后，复习间隔依次延长至 1、3、7、14、30、60 天。
- **整理讲义**　把错题、收藏或笔记导出为 Markdown，选择题后附详解或文末统一附详解。

进度保存在本机。换设备时，在「我的设置」导出 JSON 备份，再到另一台设备导入。导入会替换该设备已有的进度。建议先备份两边的记录。

## 题库目录

| 章节 | 单元 | 题量 | 从本章第一题开始 |
| --- | ---: | ---: | --- |
| 第九章　重积分 | 7 | 41 | [二重积分的计算法](题库/高等微积分-2026秋/题目/AC26-01-01.md) |
| 第十章　曲线积分、曲面积分与向量场 | 11 | 58 | [对弧长的曲线积分](题库/高等微积分-2026秋/题目/AC26-08-01.md) |
| 第十一章　中值定理、洛必达法则与泰勒公式 | 4 | 13 | [柯西中值定理](题库/高等微积分-2026秋/题目/AC26-19-01.md) |
| 第十二章　无穷级数 | 9 | 74 | [常数项级数](题库/高等微积分-2026秋/题目/AC26-23-01.md) |
| **全册** | **31** | **186** | [104 个知识点](题库/高等微积分-2026秋/知识点索引.md) |

<details>
<summary><strong>更多截图</strong>　学习首页和数值核对</summary>

<img src="docs/assets/desktop.png" width="100%" alt="拾阶微积分电脑版学习首页">

<p align="center"><img src="docs/assets/answer.png" width="325" alt="输入分数后核对答案与图形"></p>

</details>

## 项目文件

[应用源码与构建方法](微积分复习/源码/README.md) · [SQLite 题库](data/高等微积分.sqlite3) · [KaTeX 许可证](微积分复习/源码/katex/LICENSE.txt)

题目按汕头大学数学系大学数学教研室编《高等微积分习题册》2026 秋版整理，保留原册页码和题号。解析、配图和补充练习选项供自学核对。个别题意存在歧义，详见[原题说明](题库/高等微积分-2026秋/README.md#原题说明)。如发现错误，欢迎在 [Issues](https://github.com/Jjjzzh/shijie-calculus/issues) 中注明题号和有疑问的步骤。

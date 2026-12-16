# 构建与验证

## 来源

内置题目、参考库和评分器固定在 [TraceOne 的 b0e0649 提交](https://github.com/wangchao0708/TraceOne/tree/b0e0649a5032902d3656e17bc3977d5412bade2d)。[构建脚本](../source/build/build.py) 保存了关键文件的 Git 标识，构建时会核对。评分器的数据加载方式经过调整，题目和评分逻辑沿用上游版本。

[第三方说明](../THIRD_PARTY.md) 列出了 ModelTrace、输入框交互代码和题目分类的来源及许可。内置参考样本的采集环境为 Codex Low，比较网页结果时应留意环境差异。

## 构建

从仓库根目录运行。构建需要 Python 3.10 或更新版本，评分回归使用 Node.js 24。

~~~
cd source
python -X utf8 build/build.py
node --check TraceOne-Work-Tester-v1.4.8.user.js
node build/score-compare.mjs
~~~

构建会生成单文件油猴脚本。评分回归会将结果与上游评分器逐字段比较。

## 浏览器回归

在 source 目录安装 Playwright 后运行。测试使用 Windows 上的 Edge、模拟页面和模拟篡改猴接口，不发送真实模型请求。

~~~
npm install --no-save --package-lock=false playwright@1.62.1
node build/browser-test/verify.mjs
~~~

回归覆盖双标签页启动、任务恢复、单次提交、草稿保护、型号和强度核对、历史与导出等流程。实机记录见[测试记录](../TEST-RESULTS.md)。

## 权限与更新

脚本使用 GM_openInTab 打开测试页，使用 GM_getValue 和 GM_setValue 保存本地设置、任务和历史，使用 GM_setClipboard 复制内容。GM_xmlhttpRequest 仅声明连接 api.github.com，用于用户主动检查上游参考库。

[更新模块](../source/build/bank.js) 核对同一提交的文件标识。兼容的数据通过公开样本自检后才会保存。题目或评分器发生变化时，脚本会提示升级。文件标识可核对内容，无法提供独立的作者签名。

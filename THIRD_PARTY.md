# 代码和数据来源

本目录基于 TraceOne Work Tester v1.1.0 的源码包整理。以下版本信息来自该包的构建声明与[上游说明](source/TraceOne-Web-Tester/licenses/NOTICE.md)。

- [TraceOne](https://github.com/wangchao0708/TraceOne/tree/b0e0649a5032902d3656e17bc3977d5412bade2d) 提供评分器、题目与参考库。保留 [TraceOne MIT 声明](source/TraceOne-Web-Tester/licenses/TraceOne-LICENSE) 和 [原版许可证](source/TraceOne-Web-Tester/LICENSE)。
- [ModelTrace](https://github.com/xqy2006/ModelTrace) 提供上游特征提取和参考数据基础。保留 [xqy2006 的 MIT 声明](source/TraceOne-Web-Tester/licenses/ModelTrace-LICENSE)。
- 输入框交互部分改编自 [PaulSec/prompt-queue-extension](https://github.com/PaulSec/prompt-queue-extension/tree/463757cf6a3104f1cc5cc333d6c0a6280035dd28)，保留 [Paul 的 MIT 声明](source/TraceOne-Web-Tester/licenses/Prompt-Queue-Sender-LICENSE)。
- 依上游说明，品牌题分类取材于 Tapan Parikh 的 [How Language Models Learn Taste: Brand Preference in LLMs](https://arxiv.org/abs/2610.28272v1) 表 2，适用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。TraceOne 筛选并重新排列分类，添加数字范围和任务类型。本版沿用上游题目。

本版扩展了网页交互、独立标签页、评分流程控制、本地存档与导出。构建脚本在生成单文件时嵌入上游署名和许可，并改用内置参考库加载器。上游说明中的部分相对链接指向原始项目的目录，不代表所有上游组件都在这个发行包中。

## v1.4.0 的来源核对与更新

内置原题、题目脚本、评分器及两份数据的 Git 文件标识已逐个与上游提交 `b0e0649a5032902d3656e17bc3977d5412bade2d` 核对。完整标识在 [构建脚本](source/build/build.py) 的 `pinned` 表中，构建时会重新核对本地文件。生成脚本时仅替换评分器的数据加载方式并移除模块导出声明。

[更新模块](source/build/bank.js) 只查询 `wangchao0708/TraceOne`，以同一个提交的文件树核对题目和评分器，并仅接受两份通过校验的 JSON 数据。更新后的参考库与内置版本可能不同。新历史记录的 `reference` 字段会保留数据和评分器各自的 Git 提交编号。文件标识用于核对内容，不代表独立的作者签名。

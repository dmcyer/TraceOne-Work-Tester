# TraceOne Work Tester v1.4.8

2026-12-16

- Resume a live child task when the page starts after the parent has moved it to ready or approved; reuse its owner instead of treating the task as expired.
- Let the parent resend a live startup task over BroadcastChannel when a reloaded child asks for it, including when userscript storage is isolated across tabs.
- Add a local browser regression that starts the child with an already-approved task and confirms exactly one submission.

---

# TraceOne Work Tester v1.4.7

2026-12-16

- Send startup lease heartbeats to the child tab over BroadcastChannel so its authorization copy stays alive when Tampermonkey storage is isolated across tabs.
- Report when child startup has stopped or authorization expired instead of leaving the initial authorization status visible.
- Add an isolated-storage browser regression with delayed Work readiness.

---

# TraceOne Work Tester v1.4.6

2026-12-16

- Renew the parent task lease while the child Work tab initializes, with a three-minute maximum startup window. Preserve the full reply timeout after submission.
- Add a browser regression that simulates child startup beyond the initial 60-second lease.

---

# TraceOne Work Tester v1.4.5

2026-12-16

- Guard the child tab's URL cleanup after reporting readiness, so a rejected `history.replaceState` cannot stop the one-click worker before its page checks.
- Show child progress before URL cleanup and add a browser regression that makes `history.replaceState` throw after readiness.

---

# TraceOne Work Tester v1.4.4

2026-12-16

- Added Tampermonkey cross-tab value-change listeners as a fallback for the one-click task handshake. The child page still requires a matching live task from its opener; the URL fragment alone never authorizes a send.
- Added a browser regression that isolates task-key reads across tabs and verifies the listener fallback. No prompt or real model request is sent by this regression.
- Edge v1.4.4 one-click live test opened a child tab but timed out before submission; no model request was sent. See `TEST-RESULTS.md`.

---

# TraceOne Work Tester v1.4.3

2026-12-16

- Added a per-run BroadcastChannel handshake as a fallback when Tampermonkey does not expose a new task across tabs. The child still requires a matching live task from its opener; the URL fragment alone never authorizes a send.
- Show the child startup state and report missing authorization to the parent. Cancellation, send-once state, result and error messages can return over the channel.
- Added a browser regression that isolates the one-click task key between tabs. No prompt or real model request is sent by this regression.

---

# TraceOne Work Tester v1.4.2

2026-12-16

- Open the one-click test tab in the foreground so browser background timer throttling cannot stall the pre-send checks. On success the origin tab resumes when the safe-to-close test tab closes; failures leave the test page visible.
- Add a browser regression assertion for foreground launch. No prompt or real model request is sent by this regression.

---

# TraceOne Work Tester v1.4.1

2026-12-16

- Hardened one-click startup against delayed cross-tab storage visibility and ChatGPT page hydration. The child tab now waits briefly for the matching stored authorization and reports a clear no-send error if it is not ready.
- Removed reliance on Tampermonkey's tab `closed` flag, which can disagree with a background tab that is still open. Extended the pre-send window to cover the bounded startup and composer checks.
- Added browser regression coverage for delayed task visibility and a stale `closed` flag. No prompt or model request is sent by these regression cases.

---

# TraceOne Work Tester v1.4.0

2026-12-15

- 新增参考库来源、评分器版本、手动检查更新和恢复内置库。默认不联网检查更新。
- 新增 `GM_xmlhttpRequest` 与 `api.github.com` 授权，下载兼容的数据并进行完整性检查和公开样本自检。题目或评分器变化时提醒升级脚本。
- 结果显示参考库版本，新历史记录及导出文件保留数据和评分器的提交编号。保留原有历史和设置。

---

# TraceOne Work Tester v1.3.0

2026-12-15

- 右下角增加“一键检测 · 发 1 次”。独立标签页按当前显示型号检测，评分后回传结果。增加 GM_openInTab 权限。保留原有手动流程。
- 新增停止检测。提交前再次检查任务状态、网页型号及强度。失败时不会自动重发。
- 本地历史扩展到 500 条。支持分页展开、单条 JSON、全部 JSON 和 CSV。上限处暂停写入，保留旧记录。
- 新记录包含脚本版本、记录编号、判定说明和可采集的耗时等。可选择是否保存逐项答案。评分算法、参考库和原题保持不变。

---

# TraceOne Work Tester v1.2.2

2026-12-15 整理发布。保留 12 月 14 日的 v1.2.2 脚本，更新测试、使用说明和交付包。

## 自 v1.2.0 起的变化

- 增加“分析本页原题回复”。适配缺少消息角色标记、原题被折叠、回答分散在多个元素中的 Work 页面。核对原题后，支持通过唯一回答复制按钮确定读取范围。
- 分析框移入独立编辑区域，避免网页全局粘贴快捷键把回答插入聊天输入框。
- 补充连续提交保护、独立粘贴和分段回答的测试，随包提供原版评分逐字段对照脚本。题目、评分器判定逻辑和两份参考库保持不变。

---

# TraceOne Work Tester v1.2.0

2026-12-14，基于提供的 v1.1.0 源码。

## 交互

- 识别“选择 ChatGPT 模型”按钮中的型号和推理强度。支持含强度后缀、下线日期说明和不同分隔符的选项。
- 支持直接模型菜单和工作模式下的二级“选择模型”菜单。选择后关闭强度菜单，重新读取网页显示。档位发生变化时提示核对。
- “使用当前模型”可同步评分目标。选择不同目标时，使用“切换网页模型”操作网页控件。发送前再次验证页面型号和强度。
- 支持带工作模式标签的可编辑区域、普通文本框和多段落富文本。优先派发粘贴事件，并复核空行和原题全文。
- 支持从“开始语音”动态切换出的“发送”按钮，以及表单外的独立按钮。仅在新对话、完整原题和唯一可用的发送控件同时满足时点击一次。保留手动填写和复制入口。

## 评分与记录

- 继续调用原版 identifyCodex，包括 Astra 6.3 扩展和 48 对分类器。题目、阈值、算法和两个指纹库均逐字节核对。
- 新增本题自动分析和取消等待逻辑，保留手工粘贴、公开样本及复制摘要。单次发送后的自动分析依赖网页提供可识别的消息角色。
- 延用历史存储键。自动分析摘要同时显示发送时的网页型号、强度、参考目标及预测。公开样本和无效输入不计入历史。
- 页面诊断仅记录结构化控件状态。构建指定 UTF-8 和统一换行，可从任意工作目录调用构建脚本。

## 验证

新增二级模型菜单、带下线说明的型号、动态发送按钮、重复点击、切换会话、附件、发送中途型号变化、原题绑定、自动评分和历史兼容性回归。详见 TEST-RESULTS.md。

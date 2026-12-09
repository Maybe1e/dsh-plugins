# 安装说明 / Installation Guide

本指南面向**人类用户或 AI 代理**:把本仓库的两个插件安装到另一台 DSH 实例上。步骤自含,按顺序执行即可;每步都给了"怎么算成功"。

> 适用版本:DSH **0.2.2-rc.5** 开发与验证。目标实例版本差异较大时,先查看 DSH 官方升级指南与安装后的插件行诊断。

## 0. 前提检查 / Prerequisites

- [ ] 目标机器已安装 DSH,并能打开其 Web GUI(或 Desktop 应用)。
- [ ] 你具备安装插件的通道:能操作 Web GUI 的 Plugins 页面;或有一个带 `plugin_manager` 工具的 DSH 代理会话。
- [ ] 本包完整:`prompt-snippets/` 与 `hardware-monitor/` 各自包含 `package.json`、`cordis.patch.yml`、`client.js`、`index.js`、`icon.svg`、`locale/`、`docs/`、`README.md`。
- [ ] 校验 hardware-monitor 是修复版:`hardware-monitor/index.js` 中能搜到 `disposeMetrics` 与 `disposeRestart`(旧版缺失会导致热重载后路由冲突,见常见问题)。

## 1. 解压到持久目录 / Unzip to a persistent directory

安装方式是**链接**插件目录(不复制内容),因此**安装后该目录必须保持原路径、不可移动或删除**,否则插件失效。

- 示例:解压到 `D:\dsh-plugins\` 或 `~/dsh-plugins/`,得到 `…/prompt-snippets/` 与 `…/hardware-monitor/` 两个目录。
- 成功标志:两个目录内各有上面列出的文件。

## 2. 安装两个插件 / Install both plugins

两个插件相互独立,顺序不限,各自安装一次。

**通道 A — Web GUI(人工,或具备浏览器操作能力的代理):**

1. 打开 DSH Web GUI,进入 Plugins 页面。
2. 选择「添加插件 / Add plugin」,定位到 `prompt-snippets/` 目录(含 `package.json` + `cordis.patch.yml` 的那一层),确认安装。
3. 同法安装 `hardware-monitor/`。
4. 成功标志:Plugins 页面出现两行且均为启用状态、无失败诊断。

**通道 B — 带 `plugin_manager` 工具的代理会话:**

1. 依次调用 `install_bundle`,`target` 为插件目录的**绝对路径**:
   - `install_bundle` → `target=<绝对路径>/prompt-snippets`
   - `install_bundle` → `target=<绝对路径>/hardware-monitor`
2. 成功标志:返回 `application: "applied"` 且 `warnings` 为空。这两个插件没有构建脚本;若返回 `pendingBuilds`,按工具提示处理后再继续。

## 3. 可选配置(仅 hardware-monitor)/ Optional configuration

默认值来自插件自带的 `cordis.patch.yml`(`pollIntervalMs: 3000`、`enabled: true`),**不改可跳过**。

如需覆盖或启用重启功能,在 **profile 目录**的 `cordis.patch.yml`(通常为 `~/.dsh/profiles/<profile名>/cordis.patch.yml`)中为本插件写 config 块:

```yaml
- id: hardware-monitor
  name: '@local/hardware-monitor'
  config:
    pollIntervalMs: 3000
    enabled: true
    restartScriptPath: ''   # 仅 Windows:重启启动脚本(.cmd)路径;为空 = 重启接口返回 503
```

- 配置修改在插件重载或 DSH 重启后生效。
- `prompt-snippets` 无配置项。
- **安全**:`restartScriptPath` 指向的脚本会以 DSH 进程权限被启动,只填你信任的脚本;不要留空字符串以外的占位路径。

## 4. 验证清单 / Verification checklist

逐项执行,全部通过即安装成功:

1. **插件行状态**:Plugins 页面两行均启用、无失败诊断。(代理会话可用 `plugin_manager list_plugins` 查看,期望 `fiberPhase: "active"`。)
2. **hardware-monitor Host 侧**:请求 `GET http://127.0.0.1:<DSH端口>/api/hardware-monitor/metrics`(端口即 DSH Web GUI 地址);间隔 5 秒请求两次,两次返回的 `timestamp` 应不同(证明轮询存活)。若实例的 Web 服务带鉴权返回 401/认证页,改在已登录的浏览器控制台执行:`fetch('/api/hardware-monitor/metrics').then(r => r.json()).then(console.log)`。
3. **hardware-monitor UI**:界面右下角出现悬浮面板(折叠胶囊或展开面板),数字约每 3 秒变化。
4. **prompt-snippets UI**:输入框工具栏左侧出现星号按钮;点击打开菜单(含三条示例 Prompt);点击任意一条:内容进入草稿光标处、菜单立即关闭、焦点回到输入框。
5. **(可选)重启按钮**:仅 Windows 且已配置 `restartScriptPath` 时验证;按钮需第二次点击确认才会真正重启。

## 5. 常见问题 / Troubleshooting

| 现象 | 原因与处理 |
| --- | --- |
| 插件行 failed,诊断含 `webserver: duplicate exact route "/api/hardware-monitor/metrics"` | 旧版 hardware-monitor(缺路由清理函数)在热重载时泄漏了路由。确认 `index.js` 含 `disposeMetrics` / `disposeRestart`(本包已含修复版),然后重启 DSH 进程。 |
| 插件行 failed,其他诊断 | 多为版本不匹配:核对 DSH 版本与本包兼容范围,读诊断原文,对照 DSH 官方升级指南排查。 |
| 面板 / 按钮不显示 | 打开浏览器控制台查 `slot entry crashed` 类错误;核对 DSH 版本与插件使用的插槽接口是否仍存在。 |
| metrics 接口返回认证错误 | 该 DSH 实例的 Web 服务启用了鉴权;在已登录的浏览器会话中验证(见验证清单第 2 条),接口本身只监听本地。 |
| 移动目录后插件失效 | 安装是目录链接;移动后需在 Plugins 页面重新安装(或更新 profile 依赖指向新路径)。 |

## 6. 卸载 / Uninstall

在 Plugins 页面移除或禁用插件,然后删除插件目录及 profile `cordis.patch.yml` 中对应的 config 块。两个插件不写入 DSH 会话数据;prompt-snippets 只写浏览器 `localStorage`(键 `dsh.prompt-snippets.v1`),hardware-monitor 只写 `localStorage` 偏好(`hm-style`、`hm-collapsed`),清理浏览器存储即可完全移除痕迹。
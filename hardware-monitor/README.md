# hardware-monitor / 硬件监控

DeepSeek Harness 界面右下角的悬浮硬件监控面板:实时显示 CPU、内存、GPU(利用率 / 显存 / 温度)。

![hardware-monitor panel](../screenshots/hardware-monitor-panel.png)

## 功能 / Features

- **悬浮面板**:注册在 `shell.overlay` 插槽、固定右下角;折叠态为 CPU/MEM 百分比胶囊(点击展开),折叠状态记在 `localStorage`(`hm-collapsed`)。
- **指标展示**:展开后 CPU、内存、GPU 利用率、显存均为「标签 + 数值 + 进度条」行(内存与显存附已用/总量副行);GPU 温度以阈值着色数值(绿/黄/红)并列于 GPU 行(NVIDIA,经 `nvidia-smi`);面板底部显示机器名。
- **LLM 网关行(可选)**:配置 `llmBaseUrl` 后显示本地 LLM 网关状态(unknown / offline / loading / loaded / unloaded,带状态色)与 UNLOAD 按钮(二次确认卸载已加载模型);未配置时整行隐藏。
- **数据链路**:Host 侧按 `pollIntervalMs`(默认 3 秒)周期采集并经 `GET /api/hardware-monitor/metrics` 提供;客户端每 3 秒轮询,页面隐藏时自动暂停轮询。
- **重启按钮**:面板上的 `R` 按钮(需第二次点击确认)可重启 DSH;仅 Windows 可用,且必须配置 `restartScriptPath`(见下),未配置时重启接口返回 503。
- **主题适配**:面板颜色走宿主主题 token,自动支持浅色/深色。

## 配置 / Configuration

默认值在本插件自带的 `cordis.patch.yml` 中;如需覆盖,在 **profile 目录**的 `cordis.patch.yml` 中为本插件添加 config 块:

| 配置项 | 默认 | 说明 |
| --- | --- | --- |
| `pollIntervalMs` | `3000` | Host 侧采集间隔(毫秒);客户端 UI 固定每 3 秒刷新 |
| `enabled` | `true` | 是否启动周期采集 |
| `restartScriptPath` | `''`(禁用) | Windows 重启启动脚本(.cmd)路径;为空时重启接口返回 503 |
| `llmBaseUrl` | `''`(禁用) | 本地 LLM 网关基地址(提供 `/v1/status` 与 `/v1/unload`);为空时 LLM 行隐藏、释放接口返回 503 |

```yaml
- id: hardware-monitor
  name: '@local/hardware-monitor'
  config:
    pollIntervalMs: 3000
    enabled: true
    restartScriptPath: 'C:\path\to\restart-launcher.cmd'
    llmBaseUrl: ''   # 本地 LLM 网关基地址;为空 = 隐藏 LLM 行
```

> **安全提示**:`restartScriptPath` 指向的脚本会以 DSH 进程的权限经 `Win32_Process.Create` 启动,只配置你信任的脚本;脚本本身应是极简启动器(可再调用 ps1/cmd 完成重启,使其在 DSH 退出后存活)。

## 接口 / API

- `GET /api/hardware-monitor/metrics` — JSON:`timestamp`、`cpu`(usage / cores / model / loadAvg)、`memory`(total / free / used / usagePercent)、`gpu[]`(name / utilization / memoryUsed / memoryTotal / temperature)、`platform`、`hostname`。
- `POST /api/hardware-monitor/restart` — 触发重启(需配置 `restartScriptPath`)。
- `GET /api/hardware-monitor/llm-status` — 网关状态 JSON;未配置 `llmBaseUrl` 时返回 `{ configured: false }`。
- `POST /api/hardware-monitor/release-llm` — 请求网关卸载已加载模型(需配置 `llmBaseUrl`)。
- 两个接口由 DSH 内置 web server 提供(本地监听);部分实例的 Web 服务带鉴权,脚本化调用时注意。

## 平台说明 / Platform notes

- Windows:CPU 经 `Win32_Processor`(失败时回退差值采样);GPU 经 `nvidia-smi`。
- Linux:温度经 `sensors` 或 `/sys/class/thermal`(可用时)。
- macOS:温度需要 `osx-cpu-temp`(可选)。
- 某些指标可能需要管理员权限或特定工具;AMD GPU 支持有限。

## 隐私 / Privacy

- 数据全部在本机采集与展示;插件无网络请求、无遥测。
- 面板底部会显示机器名(hostname);截图分享前请自行遮挡。

## 安装 / 兼容性 / 许可

安装见 [INSTALL.md](../INSTALL.md);基于 DSH 0.2.2-rc.5 开发与验证,使用 `shell.overlay` 插槽与 Host `webServer` / `timer` 服务;升级后异常请参考官方升级指南。[MIT](../LICENSE)
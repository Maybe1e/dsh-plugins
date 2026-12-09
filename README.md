# DSH Plugins

A collection of [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugins.

| Plugin | 简介 |
| --- | --- |
| [prompt-snippets](prompt-snippets/) | Composer toolbar button that inserts saved prompt templates into the message draft at the caret. 输入框工具栏按钮,一键把保存的 Prompt 模板插入草稿。 |
| [hardware-monitor](hardware-monitor/) | Floating panel showing CPU / memory / GPU / temperature in real time. 右下角悬浮面板,实时监控 CPU、内存、GPU 与温度。 |

## Install / 安装

Each plugin is a DSH bundle installed from a local directory. In the DSH Web GUI open **Plugins → Add plugin** and select the plugin's directory, then make sure it is enabled. 每个插件都是一个 DSH bundle:在 Web 界面「插件 → 添加插件」中选择插件目录安装,并确认已启用。

Full step-by-step guide (human or AI-agent executable), verification checklist, and troubleshooting: **[INSTALL.md](INSTALL.md)**. 完整安装步骤(人或 AI 代理均可执行)、验证清单与排错见 [INSTALL.md](INSTALL.md)。

## Docs / 文档

- [INSTALL.md](INSTALL.md) — installation guide / 安装说明
- [prompt-snippets/README.md](prompt-snippets/README.md) · [hardware-monitor/README.md](hardware-monitor/README.md) — per-plugin docs / 各插件详细文档

## prompt-snippets / 常用 Prompt

Adds a compact sparkle button at the left of the composer tool row. Clicking it opens a menu of saved prompts; picking an entry inserts its content into the message draft at the caret (a blank line separates it from existing text when the caret sits at the end) and returns focus to the editor.

- **Manage mode**: add, edit, and delete snippets; each snippet has a title and content. 「管理」模式下可添加、编辑、删除 Prompt。
- **Starter templates**: ships with three editable examples (agent closed-loop development, code review, concise answers). 首次使用自带三条可修改的示例模板。
- **Storage**: the snippet library lives in this browser's `localStorage` (`dsh.prompt-snippets.v1`); it stays on this machine and syncs across open tabs. 数据保存在本机浏览器 localStorage,跨标签页同步,不跨设备。
- The button is disabled while a message is being sent. 发送消息期间按钮自动禁用。

![prompt-snippets menu](screenshots/prompt-snippets-menu.png)

## hardware-monitor / 硬件监控

A floating panel at the bottom-right corner (`shell.overlay`). The collapsed pill shows CPU and memory percentages; expanding it shows per-metric bars plus GPU utilization, VRAM, and temperature (NVIDIA via `nvidia-smi`). The footer shows the machine hostname. 右下角悬浮面板:折叠胶囊显示 CPU/内存百分比,展开后显示各项指标条与 GPU 利用率、显存、温度(NVIDIA,nvidia-smi)。

A **Restart** button (confirmed with a second click) can restart the DSH app. It is Windows-only and requires a launcher script path in the config (see below); without it the endpoint answers 503. 面板上的「重启」按钮(二次确认)可重启 DSH,仅 Windows 可用,且必须配置 `restartScriptPath`,否则接口返回 503。

### Configuration / 配置

In the profile's `cordis.patch.yml`:

```yaml
- id: hardware-monitor
  name: '@local/hardware-monitor'
  config:
    pollIntervalMs: 3000        # data poll interval (ms) / 数据刷新间隔(毫秒)
    enabled: true               # start monitoring / 是否启用监控
    restartScriptPath: ''       # Windows-only: launcher .cmd the Restart button runs / 重启按钮执行的启动脚本(仅 Windows)
```

### Platform notes / 平台说明

- Windows: CPU via `Win32_Processor`, GPU via `nvidia-smi`.
- Linux: `sensors` or `/sys/class/thermal` where available.
- macOS: temperature needs `osx-cpu-temp` (optional).
- Some metrics may require administrator rights or specific tools.

![hardware-monitor panel](screenshots/hardware-monitor-panel.png)

## Compatibility / 兼容性

Both plugins are built and verified against **DSH 0.2.2-rc.5** (Desktop profile). They use DSH client slots (`conversation.input.left`, `shell.overlay`), client services (locale), and host services (`webServer`, `timer`). A future DSH release may change those surfaces; if a plugin misbehaves after an update, consult the DSH upgrade guide and the plugin's console diagnostics. 两个插件基于 DSH 0.2.2-rc.5 开发验证;DSH 升级后若出现异常,请参考官方升级指南排查。

## License

MIT — see [LICENSE](LICENSE).
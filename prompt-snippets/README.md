# prompt-snippets / 常用 Prompt

DeepSeek Harness 输入框工具栏上的一个按钮:一键把保存的 Prompt 模板插入草稿光标处。

![prompt-snippets menu](../screenshots/prompt-snippets-menu.png)

## 功能 / Features

- **一键插入**:输入框工具栏左侧的星号按钮打开 Prompt 菜单;点选条目即把内容插入草稿光标处。光标位于草稿文末时自动以空行分隔;插入后键盘焦点回到输入框,菜单立即关闭。
- **内置管理**:「管理」模式下可添加 / 编辑 / 删除 Prompt(每条 = 标题 + 内容);删除有二次确认,未保存的编辑在退出时会询问是否放弃。
- **示例模板**:首次使用自动写入三条可修改的示例(闭环开发、代码审查、简洁回答)。
- **轻量存储**:Prompt 库保存在本浏览器 `localStorage`(`dsh.prompt-snippets.v1`),仅本机、跨标签页自动同步,无任何网络请求。
- **细节**:发送消息期间按钮与条目自动禁用;样式跟随宿主主题(浅色/深色);中英双语界面。

## 安装 / Install

见仓库根目录 [INSTALL.md](../INSTALL.md)。简言之:**Plugins → Add plugin** 选择本目录并启用;或代理会话中 `install_bundle` 指向本目录的绝对路径。

## 使用 / Usage

1. 点击输入框工具栏左侧的星号按钮,打开菜单。
2. 点击任意 Prompt:内容插入草稿光标处,菜单关闭。
3. 菜单底部「管理」进入管理模式:「添加 Prompt」新建、点击条目编辑、垃圾桶图标删除(二次确认)。

## 兼容性 / Compatibility

- 基于 **DSH 0.2.2-rc.5**(Desktop profile)开发与验证。
- 使用输入框工具行插槽 `conversation.input.left` 与输入接口 `InputActions`(captureInsertion / insertText / setDraft / focus)、locale 服务、宿主主题 token。
- DSH 升级后若行为异常,请参考官方升级指南与插件行诊断排查。

## 许可 / License

[MIT](../LICENSE)
# Prompt snippets / 常用 Prompt

A compact button at the left of the composer tool row opens a menu of saved prompts. Clicking an entry inserts its content into the message draft at the caret; a blank line separates it from existing text.

输入框工具栏左侧的按钮打开 Prompt 菜单,点击条目即把内容插入草稿光标处;光标位于草稿文末时自动以空行分隔,插入后键盘焦点回到输入框。

## Usage / 用法

- Click the button, then click a snippet to insert it. 点击按钮后点选一条即可插入。
- 「管理」mode adds, edits, and deletes snippets; the edit form has title and content fields. 「管理」模式下可添加、编辑、删除 Prompt。
- The library ships with three starter templates (agent closed-loop development, code review, concise answers) and is fully editable. 首次使用自带三条示例模板,均可修改或删除。
- Storage is this browser's `localStorage` (`dsh.prompt-snippets.v1`); snippets stay on this machine and are not synced across devices. 数据保存在本机浏览器 localStorage,不跨设备同步。
- The button is disabled while a message is being sent. 发送消息期间按钮自动禁用。
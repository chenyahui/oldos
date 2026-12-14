# Macintosh · 1984

用 Chrome 或 Safari 打开 [index.html](index.html)，无需构建或联网。桌面按浏览器窗口缩放，保留初代 Macintosh 的黑白网点、英文菜单和单键鼠标操作。

- 在 Finder 的 Special 菜单中选择 Shut Down 或 Restart，自动开机时会显示 Happy Mac 和 Welcome to Macintosh。
- 双击 MacWrite 或 MacPaint 创建文稿或图画。双击 Welcome 或 Mountains 打开示例。用 File 菜单中的 Save 或 ⌘S / Ctrl+S 保存。新文件放在 Write/Paint 磁盘中，向下滚动可查看。
- 拖动窗口标题栏移动窗口，点击左上角方框关闭。Finder 和 MacWrite 支持拖动右下角调整大小。
- 将图标拖到 Trash，双击 Trash 内的项目可恢复。Special 菜单的 Empty Trash 会永久清除废纸篓。
- 苹果菜单提供计算器、闹钟、便笺、剪贴簿和控制面板。闹钟仅在其窗口打开时工作，以对话框提醒。剪贴簿用于查看示例画作。
- 文件、便笺与桌面图案保存在当前浏览器的 localStorage 中。清理网站数据会丢失保存内容。

这是界面模拟，未运行原版系统或应用。磁盘容量为示意值，应用只实现部分功能。图标为手绘 SVG，字体使用 [Chicago Kare](https://github.com/KingDuane/Chicago-Kare)，许可见 Chicago-LICENSE.txt。

默认直接进入桌面。关机和重启都会先关机再自动开机，完整播放开机动画后停在锁屏界面。点击 Unlock或按回车键进入桌面。开关机只影响当前模拟页面。源码入口需要上级目录的 `power.js` 和 `power.css`。提示音为合成音效，浏览器可能限制自动播放。

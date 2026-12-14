# Mac OS X Leopard 网页桌面

用 Chrome 或 Safari 打开 [index.html](index.html)。所有桌面素材都在 assets 中，无需安装或构建。默认使用英文菜单和打开主目录的 Finder。桌面浏览器全屏效果最佳。

- 单击 Dock 的 Dashboard 图标，或在苹果菜单中选择 Dashboard。可查看本地时钟、翻月、使用计算器和编辑便签。点天气城市或温标可切换离线示例数据。大屏下拖动小组件可调整位置。按 Esc 或点击空白处退出。F12 在浏览器未拦截时也可切换。
- 在苹果菜单中选择 Restart… 或 Shut Down…，确认前请先保存工作。
- 双击硬盘、文件夹和文件。选中项目后按空格快速查看，Esc 退出。Finder 工具栏可切换图标、列表、分栏和 Cover Flow。
- 单击 Dock 启动或恢复应用。点黄色按钮或双击标题栏，窗口会以神灯效果收进 Dock，恢复时反向展开。系统开启减少动态效果时会跳过动画。点绿色按钮缩放。点右上角放大镜搜索应用或文件。
- TextEdit 通过 Save 或 ⌘S 保存纯文本。在 Documents 中可以重新打开，右键可以移至废纸篓。双击废纸篓内的文稿可恢复。文稿、便笺、日历事件、地址簿和手动保存的邮件草稿保存在当前浏览器的 localStorage。清除网站数据会删除这些内容。
- Terminal 输入 help 查看模拟命令。iTunes 可以播放本地音频，Preview 和 iPhoto 可以打开本地图片。Mail 可把草稿交给本机邮件客户端。Safari 使用 iframe，部分站点只能在单独的浏览器标签页中访问。
- 系统信息、磁盘容量和文件系统是模拟数据。部分菜单、视图和应用仅提供常用操作。字体、图标和窗口渲染会与 10.5 实机有所差异。

## 参考与素材来源

- [512 Pixels 壁纸存档](https://512pixels.net/projects/default-mac-wallpapers-in-5k/) 的 Leopard Aurora 壁纸，已缩放。
- [OSX4Lin](https://github.com/digitalsurvival/osx4lin) 的 Mac4Lin 图标，包括 Finder、目录和设备。
- [Internet Archive 的 Mac OS X 10.4 Application Icons](https://archive.org/details/mac-os-x-10.4-application-icons) 中的部分应用图标，已转换为 PNG。它们与 10.5 的图标存在差异。
- [Ars Technica 的 Mac OS X 10.5 评测](https://arstechnica.com/gadgets/2007/10/mac-os-x-10-5/)。

图标、壁纸及商标归各自权利人所有。

使用源码入口时，请保留上级目录的共享脚本 `webview.js`。

默认直接进入桌面。关机和重启都会先关机再自动开机，完整播放开机动画后停在锁屏界面。点击 Leopard 头像或按回车键进入桌面。开关机只影响当前模拟页面。源码入口需要上级目录的 `power.js` 和 `power.css`。提示音为合成音效，浏览器可能限制自动播放。

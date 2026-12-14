# iPhone 4 拟物桌面

双击 iPhone4.html 可离线运行。修改源码时打开 index.html，运行 `node build.mjs` 可重新生成单文件版。

- 打开即显示锁屏。短按顶部电源键播放合成机械锁声并熄屏，再按电源键或 Home 唤醒。长按电源键约 1 秒显示红色关机滑块。向右拖到底会关机，自动播放开机动画后回到锁屏。点「取消」或按 Home 返回原界面。
- 用鼠标或手指将锁屏箭头拖到最右侧解锁。回到主屏幕时，图标从四周飞入。按下方圆形 Home 键或 Esc 返回。左右滑动、点击分页点或使用方向键翻页。
- 解锁后，从状态栏向下拖出通知中心。天气跟随天气应用的城市和温标，天气优先显示本次已取得的实况，股票为离线示例。可查看当天日期、未完成的提醒、已启用的闹钟及本机信息摘要。点击分组右侧的 × 再点「清除」，只在本次会话中隐藏当前通知。上推底部把手、单击把手或按 Home 收起。
- 长按主屏幕或 Dock 图标约半秒进入抖动模式。拖动可排序，停在左右边缘约半秒可跨页，拖入或拖出 Dock 时与目标图标互换。按 Home 或 Esc 完成。布局保存在当前浏览器。
- 长按进入抖动模式后，把应用拖到另一个图标中央，停到边框亮起再松手即可新建文件夹或加入已有文件夹。每组最多 12 个应用。抖动时可点文件夹名称改名，拖动应用排序，拖出面板可移回桌面。只剩一个应用时文件夹自动解散。轻点外部或按 Home 收起。
- 快速双击 Home 打开最近使用的应用栏，横向滑动或用鼠标拖动查看更多。长按图标后点红色减号可从最近列表移除。按 Home 或点击上方返回。仅记录本次会话的应用，切换到其他应用后重新打开时不保证保留原来的页面状态。
- 在备忘录、信息等可编辑文本中长按约半秒显示圆形放大镜，拖动定位光标，松开收起。
- 计算器支持键盘输入、记忆键和连续等号。备忘录、提醒事项、通讯录、模拟信息和墙纸选择保存在浏览器本地。文件路径或浏览器变化可能使旧数据不可见。
- 时钟包含世界时钟、闹钟、秒表和计时器。世界时钟可以从预设城市中添加，在编辑模式拖动右侧手柄排序。闹钟支持重复日期、标签、合成铃声和 9 分钟后再次提醒。时间滚轮支持触摸、鼠标拖动和方向键。城市列表及闹钟保存在浏览器本地。模拟锁屏和返回主屏幕后仍可响铃，关闭网页、设备休眠或浏览器限制音频和后台运行时无法保证提醒。
- 音乐参考 [iOS 6 同期截图](https://www.idownloadblog.com/2012/06/11/this-is-what-the-new-music-app-looks-like-in-ios-6/)。按歌曲、专辑、表演者或年份浏览。轻点封面显示进度、循环、随机，右上角查看队列。Home 后可继续播放，从多任务栏移除可停止。导入的本地文件只在本次会话中可用。在线音频来自 [Chris Zabriskie](https://chriszabriskie.com/music/) 的五张专辑（封面来自同一网站）以及 [Kevin MacLeod](https://incompetech.com/music/royalty-free/) 的九首作品，曲名见 music.js 和应用内曲库。音频均为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，未经修改。
- 视频中可在线播放 [OldOS 项目介绍](https://www.bilibili.com/video/BV1AMyNzEEBH/) 和初代 iPhone 发布会 [2007 年中文字幕版（第 1 集）](https://www.bilibili.com/video/BV1Ws411o7mn/?p=1)。需要联网，若浏览器限制自动播放，请轻点播放器。点「选取」可打开或替换本地视频。轻点画面隐藏或显示控制条，右上角切换画面填充方式。点「完成」返回列表后可续播，退出应用或锁屏后需重新选取。
- 日历参考 Light Touch 中 iPhone 4 的中文版 iOS 6.1.3。可切换月、日、列表，左右滑动日期格或时间轴翻页。列表下拉可搜索。点右上角 ＋ 或双击日视图中的空白时段添加事件。支持全天、重复、时区、提醒和多本日历，保存在当前浏览器。编辑或删除重复事件会影响整个系列。提醒仅在页面运行时以模拟提示显示。生日分组不读取真实通讯录。
- 照片中可更换墙纸。左右滑动翻页，双指或滚轮缩放，双击可放大或复原。放大后拖动有惯性和边缘回弹。拍照时八片快门叶片合拢再展开。进入相机时自动请求摄像头权限，允许后可拍照和录制无声视频。轻点取景框显示对焦动画，点左下角缩略图回看或下载。拍摄内容只保留到刷新或关闭页面。闪光灯、HDR 和对焦均为模拟效果。退出相机或锁屏会关闭摄像头。
- 电话可模拟呼出、接通计时、静音、免提、通话中输入号码和挂断，不使用麦克风或运营商服务。拨号音按 [iOS 6 UISounds](https://ios6.tamasina.com/Sounds_Unconverted/UISounds/index.html) 的 12 个按键样本分别合成。呼出时参照[国内普通回铃音](https://www.itu.int/dms_pub/itu-t/opb/sp/T-SP-OB.781-2003-PDF-E.pdf#page=36)播放一声 450 Hz、持续 1 秒的提示音。约 2.2 秒后模拟接通，直接开始计时，挂断时播放短提示音。最近通话仅保留在当前页面，按 Home 后通话继续计时，轻点顶部绿色状态栏或打开电话可返回通话，点「结束通话」挂断。个人收藏和语音留言仅显示空列表，不支持多方通话。
- 打开天气时默认请求浏览器定位，将经纬度保留两位小数发送至 [Open-Meteo](https://open-meteo.com/)，同时用相同的近似坐标向 [BigDataCloud](https://www.bigdatacloud.com/geocoding-apis/free-reverse-geocode-to-city-api) 查询城市和区县，查询失败时显示近似坐标。位置不写入本地存储。定位需浏览器授权，建议使用 HTTPS 或 localhost。定位失败时回到上海。上海、北京、广州也使用在线预报，离线时标注示例。实况缓存 10 分钟，点底部更新时间立即刷新。左右滑动切换城市，轻点城市展开逐小时预报，点右下角 i 切换温标。信息、音量、静音和飞行模式仅供模拟。地图、Game Center、App Store、语音备忘录、Passbook、iTunes、报刊杂志、FaceTime和邮件只展示图标。

- 指南针在触屏设备上打开时自动请求方向和定位权限，建议使用 HTTPS 或 localhost。请平放手机，左下角箭头可停止或重新定位。坐标仅在当前界面显示，退出或锁屏后停止监听。方向不可用时显示“模拟”，可拖动表盘、双击指北或按左右方向键调整，按住 Shift 每次调整 15°。点右下角 i 可重试设备指南针或切换磁北与真北。真北需手动填写当地磁偏角，默认 0°，仅供模拟体验。
- 股市预置苹果（AAPL）和腾讯控股（0700.HK）。轻点红绿色数值切换涨跌额、涨跌幅和市值，左右滑动下方查看摘要、走势和快讯。点右下角 i 可从离线列表添加股票、删除或拖动排序。自选列表保存在本机并同步至通知中心。所有行情、走势和快讯均为模拟数据，点 Y! 会在模拟 Safari 中打开 Yahoo 财经。界面参考[同期股市截图](https://guides.brit.co/guides/make-use-of-stocks-on-iphoneipad)。
- Safari 可在手机里加载允许 iframe 嵌入的网页。输入网址后按回车。如站点限制嵌入，请点底部分享按钮并选择“在新标签页打开”。浏览记录仅跟踪通过模拟浏览器发起的导航。
- 设置可以调节亮度、更换墙纸、分别控制锁定声、按键音和交互音效。三项默认开启，受首页提示音开关、侧边静音键和音量键控制。在“通用”中的“用量”“日期与时间”“辅助功能”可切换电池百分比、24 小时制和反转颜色。飞行模式下关闭无线局域网会使模拟 Safari 离线。蓝牙和勿扰模式仅模拟状态栏，不控制真实设备。没有来电服务，重复来电开关仅保存偏好。
- 信息右上角可新建会话。文字与照片仅存储在当前浏览器中，不会通过运营商发送。旧版消息会出现在“本机”会话中。
- 界面参考 [iOS 6 中文使用手册](https://www.scribd.com/document/895840931/Ma1658-iPhone-Ios6-User-Guide) 第 32、33 章、[英文使用手册](https://files.customersaas.com/files/Apple_iPhone_4_S_-_iOS_6_User_manual.pdf) 第 55、64 页以及 [2012 年设置界面截图](https://www.businessinsider.com/apple-ios-6-screenshots-2012-6)。设置只实现部分条目，图标和音效为近似模拟。

以 iPhone 4 的 320 × 480 逻辑屏幕为基准，混合了 iOS 4 水滴墙纸和 iOS 6 图标。初始布局的第二页有「工具」文件夹，内含通讯录、计算器、指南针、语音备忘录和股市。已有自定义布局会保留。此项目为非官方界面模拟。

图标来自 [zagnut531/iOS-6-Icons](https://github.com/zagnut531/iOS-6-Icons/tree/09c8200)，墙纸来自 [SniperGER/iOS-Wallpapers](https://github.com/SniperGER/iOS-Wallpapers/tree/a1b6596)。Apple 图标、墙纸及商标归原权利人所有。

使用源码入口时，请保留上级目录的共享文件 `webview.js`、`power.js` 和 `power.css`。

电话和天气的界面参考了 [iOS 5 与 6 拨号键盘对比](https://allenpike.com/images/wp-uploads/2012/10/dialer-ios5-ios6.jpg)、[通话界面截图](https://www.iphone-tipps.de/uploads/iphone-anruf-halten_2.jpg)和[天气界面对比](https://www.techmoblog.com/uploads/content_images/ios-6-ui-019.jpg)。

时钟参考了[世界时钟](https://cdn.mos.cms.futurecdn.net/d6197fece1fa7d0a6a16cca3b55f5ba7.jpg)、[闹钟列表](https://uiobservatory.com/media/2012/iPhoneMuteSwitch_AlarmsList.jpg)、[闹钟编辑](https://cdn.mos.cms.futurecdn.net/dn5w49qZswjiYoeVrkifBE.jpg)、[秒表](https://images.squarespace-cdn.com/content/v1/5f20aaf33032ac44872d541c/0bda7c25-b325-4dc2-937b-f832ecc981fb/IMG_0040.PNG)和[计时器](https://maryqin.com/wp-content/uploads/2013/06/setting-iphone-timer-to-stop-playing-audio-collage.jpg)的同期截图。

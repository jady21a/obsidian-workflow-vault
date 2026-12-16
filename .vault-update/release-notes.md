v1.2.3
- 新增轻量手机配置和静态手机首页，手机配置保留 10 个常用插件。
- 移除 4 个不再使用的插件（mousewheel-image-zoom、book-search、media-db、quickadd）以及旧版 Dataview 书架与观影库页面。
- 升级日记模板 daily.md（子任务块整体继承、超 30 天延续目标自动移入积压池、缩小 scheduled 扫描范围），并修正日记模板路径。
- 更新器改为并发下载并校验镜像文件；try 记录新增表单录入和纯文本保存，任务模板与看板兼容旧记录。

首次使用手机配置：在 Obsidian 设置里把“覆盖配置文件夹”设为 `.obsidian-mobile`，再到 Homepage 插件设置中选择 `homepage-mobile`。插件数据不随版本发布；请在桌面端运行 Vault Updater，再让 iCloud 同步到手机。

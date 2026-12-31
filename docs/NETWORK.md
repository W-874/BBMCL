# BBMCL 联网说明

默认打开主界面、扫描本地实例、保存设置、使用本地玩家和本地壁纸无需联网。不会联系上游账号、订单、管理端、公告、推荐、公共 Key、更新清单或 IP 查询服务。未授权的外联不应成为启动条件。各在线服务可看到请求来源 IP，具体下载地址也可能由接口响应、重定向和 CDN 决定。

| 操作或条件 | 请求目标及用途 |
| --- | --- |
| 点击检查更新，或主动勾选自动检测更新后启动 | updater.js 读取 api.github.com/repos/W-874/BBMCL/releases。点应用时重新检查，便携版从 github.com/W-874/BBMCL/releases/download 与 GitHub 资产 CDN 下载并校验发布摘要，其他情况打开分支发布页。不会读取 main 分支的版本文件当成已发布版本。 |
| 手动网络检测，或主动启用启动时检测 | updater.js 探测 piston-meta.mojang.com、bmclapi2.bangbang93.com 的版本索引。 |
| 打开下载页、刷新列表、安装游戏或下载 Java | version-manifest.js、installer.js、java-download.js 请求 piston-meta、piston-data、launchermeta、launcher 等 mojang.com 域名、resources.download.minecraft.net、清单指定的库与文件域名（如 libraries.minecraft.net），以及可切换或回退的 BMCLAPI 镜像 bmclapi2.bangbang93.com。该第三方镜像与 BMCL 独立账号服务无关。 |
| 查询或安装加载器 | main.js 访问 meta.fabricmc.net、files.minecraftforge.net、maven.minecraftforge.net、maven.neoforged.net、BMCLAPI 的 OptiFine 列表及文件和元数据给出的 URL。外部安装器也会自行获取依赖。 |
| 搜索、查看和安装社区资源 | tools.js 发送关键词、筛选、版本或项目 ID 到 api.modrinth.com、api.curseforge.com。图标、介绍和文件来自返回的 CDN 或 edge.forgecdn.net 等。CurseForge 需自行提供 Key（设置或 CURSEFORGE_API_KEY），部分查询失败会回退 Modrinth。浏览收藏时可能显示远程缩略图。 |
| 微软登录、刷新凭据、用微软账号启动、管理正版皮肤和披风 | microsoft.js 通过 login.microsoftonline.com、microsoft.com/devicelogin、user.auth.xboxlive.com、xsts.auth.xboxlive.com、api.minecraftservices.com 完成设备码登录、Xbox 和 Minecraft 认证、所有权验证、档案与外观操作。打开皮肤管理可加载档案中的纹理 URL。启动预览只读缓存。主动按玩家名下载皮肤使用 mc-heads.net。 |
| 基岩版 | 本地列表和导入不联网。点获取最新版向 store.rg-adguard.net 提交商店产品 ID，打开商店或下载时使用 Microsoft Store 和返回的分发地址。自填历史链接由用户决定。 |
| 开服、联机 | 点击刷新服务端版本或开服时使用 Mojang、BMCLAPI 及返回的服务端地址。创建或加入房间、启用开服穿透时可从 github.com/EasyTier/EasyTier/releases 下载组件。陶瓦使用 public.easytier.top:11010，互通大厅使用 Scaffolding-MC 协议。EasyTier 可能直连或中继，使用本地随机标识、主机名、房间信息和虚拟网络地址，启用本地 RPC 与端口转发。房主会监听端口。 |
| 用户配置并操作 Oracle 云开服 | oci.js 向 iaas.<区域>.oraclecloud.com 发送签名请求，使用 cloud.oracle.com 控制台及目标 IP 端口检测。云主机初始化会访问系统软件源、api.adoptium.net 和 BMCLAPI 等。可能产生云服务费用。 |
| 音乐搜索和播放 | music.js 访问 api.bilibili.com、www.bilibili.com、music.163.com 及返回的封面、媒体 CDN（含 hdslb、bilivideo）。发送搜索词、内容 ID 和播放请求。 |
| 主动启用 AI 后 | 只调用用户指定的 OpenAI 兼容接口 /chat/completions，预设包括 api.openai.com、api.minimaxi.com、ark.cn-beijing.volces.com、api.deepseek.com 和本机 127.0.0.1:11434/v1。发送所选模型、对话上下文；打开含英文介绍的资源时可自动发送简介翻译。确认崩溃分析才发送诊断和日志末尾，可能含路径和玩家信息。远程接口要求 HTTPS 和自有 Key，本机回环地址可用 HTTP 和空 Key。 |
| 自定义下载、外部链接及自定义 CSS | 用户指定地址或页面目标，包括 GitHub、Microsoft 账号页、minecraft.net、Forge、NeoForge、OptiFine、Modrinth、CurseForge、minecraftmaps.com、LittleSkin、Natayark 和节日 B 站搜索等。自定义 CSS 引用的网络资源可在样式应用时（包括启动时）加载。仅使用信任的样式。 |

## 本机数据

可写安装目录或便携版优先使用旁边的 BBMCLData，其他情况使用 Electron 用户数据目录。settings.json 包含明文 API Key，accounts.json 可含微软登录凭据，收藏还会使用本地 localStorage。不要上传这些文件。重装前备份自定义游戏目录、存档和数据目录。

打包版第一次缺少设置文件时尝试读取旁边 BMCLData 或系统 Better MC Launcher 的设置。仅复制已知配置，不导入旧账号会话、Key、自定义 CSS 和联网开关，不删除原文件。旧壁纸、Java 和游戏目录沿用原路径。不会复制 Chromium 本地收藏数据库或迁移游戏账号。

范围限于启动器自身。游戏、模组、外部浏览器、下载的程序和操作系统可能另行联网。构建时 npm ci 和 electron-builder 还会访问 npm、GitHub Releases 等公共依赖源。

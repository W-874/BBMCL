# BMCL 源码审计

基线为 [fft1145/BMCL 的 9e1c0ce](https://github.com/fft1145/BMCL/tree/9e1c0ce)，main 分支 3.1.6。以下描述上游工作树。检查范围包括文件清单、代码和配置、历史副本差异、资源来源及测试。根目录 19 个测试文件用 Node 26 运行，141 项通过。未访问支付、上报或公共密钥服务。网络结论基于调用路径，不代表服务器实测状态。

## 程序与游戏

- main.js 在 app.whenReady 中初始化本地会话、联机和开服模块，注册 IPC，展示 splash.html 和无边框 index.html。preload.js 通过 contextBridge 暴露 window.bmcl，主窗口启用上下文隔离、关闭 Node 集成。renderer/app.js 处理主页、下载、管理、设置和联机，bmcl-ui.js、bmcl-dash.js 补充另一套主题，fx.js 管理增强页、外观、AI 和音乐。节日、翻译、皮肤预览还有独立脚本。
- 便携和可写安装目录使用 BMCLData，失败回退 Electron userData。旧迁移复制后会删除源目录。settings.js 的 settings.json 保存全局和实例设置，accounts.js 单独管理 accounts.json。收藏还分散在 Chromium localStorage。旧版将任意字段合并到默认值，删除默认值本身无法清掉旧凭据。
- installVersion → version-manifest.js 拉版本索引和版本 JSON，installer.js、rules.js 按平台规划客户端、库、原生库和资源索引及对象下载，按可用 SHA-1 校验。main.js 另处理 Fabric、Forge、NeoForge 和 OptiFine。tools.js 负责本地目录、实例、存档、模组及社区资源。bedrock.js 单独处理 Windows 商店、包与本地管理。
- launchGame 从本地版本目录解析 inheritsFrom、实例隔离和 Java 大版本，java-scan.js / java.js 选择并探测运行时，launcher.js 拼接类路径、JVM 和游戏参数，主进程 spawn 并跟踪退出与崩溃。crash-guard.js、repair.js 读取本地状态、日志与文件。无账号时上游已有本地玩家名与离线 UUID 路径。
- 微软流程为设备码 OAuth → Xbox Live → XSTS → Minecraft Services 登录、checkEntitlements 所有权检查与档案，刷新走 microsoft.js。独立启动器账号不参与此链。保留游戏认证和本地玩家逻辑。

## 账号、商业功能与启动网络

- app.js 的 syncLoginWall 和 fx.js 的账号页调用 bmcl26.traesite.cn/api 下的注册、登录、找回、会话和订单接口，登录还通过主进程查询 api.ipify.org 并附带系统信息。settings.launcherAccount 保存令牌、权限和有效期。爱发电链接指向外部支付，客户端提交凭证，未发现本地结算实现。requirePremium / applyPremiumGates 限制壁纸和部分 AI，而主进程本来就能复制本地视频。
- ai.js 包含硬编码 MiniMax 凭据以及从 fft1145.github.io/bmcl-site 拉取并缓存公共配置的路径，界面把 MiniMax 标成豆包。聊天、资源翻译、崩溃分析共用接口。tools.js 还内置了另一枚 CurseForge Key。这里不复制任何值。删除工作树中的值不会改写 Git 历史。
- reportLaunchOnce → admin.js 读取上游 Raw 或代理清单，按 adminApi 决定是否向管理端报告启动并处理封禁。基线清单该字段为空，仍有取清单和本地访问记录路径。server/admin-server.js 是配套管理端，与 src/core/server.js 的 Minecraft 服务端无关。
- 启动还有官网公告及 Raw gh-pages 兜底、服务器推荐、基岩版远端列表、mc-heads.net 头像与皮肤、微软皮肤或披风、开服版本列表、下载可达性及更新检查。仪表盘中也有写死的“实时”推荐与示例存档。保留功能的网络目标（含动态 CDN、联机、云服务）逐项见 [NETWORK.md](NETWORK.md)。
- updater.js 先请求上游 GitHub Releases latest，再查 Raw 与 gh-proxy、ghproxy.net、ghfast、moeyy 等代理清单。旧比较忽略预发布后缀，候选包含任意 exe。main.js 支持 ZIP 白名单覆盖和 Windows 便携版批处理替换。分支仅用自己的 Releases，不能用未发布的仓库清单冒充更新。

## 来源与构建

- LICENSE 含 Copyright 2026 fft1145。上游提交 bbe9cb5 说明配色尺寸取自 PCL CE，标题图形转译自 FormMain.xaml。489fe69 说明 Java 运行时索引和下载图标来源。对比 Git blob，renderer/assets/pcl-icons 的六张 PNG 均匹配 [PCL CE Blocks](https://github.com/PCL-Community/PCL-CE/tree/9418b820033dbb03feaf20e04d29cdf964b0ae6e/PCL.Launcher/Assets/Images/Blocks)。其中五个同名文件也见于 PCL.Proto，不能据此推断最初作者。microsoft.js 的默认应用 ID 和 tools.js 的旧 Key 来源是上游注释所述，未独立核实归属。
- bf87602 和 pcl-proto.css 指向 [PCL.Proto](https://github.com/PCL-Community/PCL.Proto/tree/5385b174005011eae9a5cae3d0bb8b9c27e49826) 的 base.css、pcl.css，pcl-proto.js 注明参考 PCard 折叠行为。未见打包 Vue、PCL 二进制或直接依赖其工程。两项目许可不同，详见 [第三方说明](../NOTICE.md)。build/icon.png、ico 是上游应用图标，未查到更早作者证明。
- package.json 为 3.1.6，lock 根为 2.9.3，launcher-version.json 为 2.9.6。仅有 Electron、electron-builder、resedit 开发依赖。原 build.yml 仅 tag 或手动运行 Windows npm install、测试和构建，tag 上传 exe，无校验和。afterpack.js 写 PE 资源，NSIS 使用 installer.nsh 和 license.rtf。旧隐私页和随包法律评论与新分支不符。
- BMCL-2.2.5-源码 共 43 个文件，与根目录有 18 组 SHA-256 相同文件（包括测试、图标、截图和核心模块），另有过期实现。多语言 README、更新日志和截图描述上游版本。均可从基线提交查阅，不应重复运行旧测试或随新包发布。

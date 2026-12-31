# BBMCL 第三方说明

BBMCL 基于 [BMCL](https://github.com/fft1145/BMCL/tree/9e1c0ce) 修改。Copyright 2026 fft1145。仓库根目录的 [Apache License 2.0](LICENSE) 保持原文。本分支更改了启动、设置、账号界面、网络请求、AI、壁纸、更新、品牌、测试、构建和文档。具体差异可用 git diff 9e1c0ce HEAD 查看。

## 界面与实现参考

- [PCL CE](https://github.com/PCL-Community/PCL-CE/tree/9418b820033dbb03feaf20e04d29cdf964b0ae6e) · Copyright 2025 PCL Community · [Apache License 2.0](https://github.com/PCL-Community/PCL-CE/blob/9418b820033dbb03feaf20e04d29cdf964b0ae6e/LICENSE)。BMCL 的 pcl-skin.css 标明参考 FormMain.xaml、PageLaunchLeft.xaml、Application.xaml。上游另注明参考 Java 下载流程、版本继承及 CurseForge 文件地址规则，微软登录使用上游注明的默认公开客户端 ID。BBMCL 没有打包 PCL 客户端，也不代表 PCL Community。
- renderer/assets/pcl-icons 中 Anvil、CommandBlock、Fabric、Grass、GrassPath、NeoForge 六个 PNG 与上述 PCL CE 的 PCL.Launcher/Assets/Images/Blocks 对应文件 Git blob 相同。此处记录直接来源。图案及商标权利仍归各自权利人，未独立确认每张图片最初作者或单独授权。BBMCL 的应用图标另绘于 build/icon.svg。
- [PCL.Proto](https://github.com/PCL-Community/PCL.Proto/tree/5385b174005011eae9a5cae3d0bb8b9c27e49826) · PCL Community，另致谢龙腾猫跃。BMCL 的 pcl-proto.css 注明参考 src/assets/base.css、pcl.css，pcl-proto.js 用原生 DOM 实现 PCard 式折叠。该仓库的 [使用指南](https://github.com/PCL-Community/PCL.Proto/blob/5385b174005011eae9a5cae3d0bb8b9c27e49826/LICENSE) 保留权利，不能将其视为 Apache-2.0。未发现项目依赖或分发其 Vue 工程。参考范围及各资源的独立许可未经权利人确认。

## 工具和外部组件

- [Electron](https://github.com/electron/electron/blob/v33.4.11/LICENSE) 使用 MIT 许可证。分发时保留 Electron 与 Chromium 随附许可文件。electron-builder、resedit 仅用于构建，版本和依赖许可字段见 package-lock.json。
- Java、Minecraft、加载器、模组及联机时下载的 [EasyTier](https://github.com/EasyTier/EasyTier) 等组件由各自项目提供，按各自许可使用。安装包不内置游戏、Java 或联机程序。Minecraft 及相关标志归其权利人所有，本项目与 Mojang 或 Microsoft 无隶属关系。

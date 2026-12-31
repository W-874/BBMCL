# BBMCL

**Better Better Minecraft Launcher**

*A better Better Minecraft Launcher.*

一个基于 [BMCL](https://github.com/fft1145/BMCL) 的社区维护分支，致力于解决用户无法自由、
便捷地使用 BMCL 启动器的问题。

独立维护，与 BMCL 官方无关。

## 项目特色

- 移除启动器的启动器账号。
- 离线模式现在可以离线使用。
- AI 助手支持使用自己的 API Key，无需另购启动器会员。
- 恢复用户对自己电脑壁纸的使用权。
- 移除不必要的互联网企业管理功能。
- 使用 Git 管理历史版本。
- 修复 MiniMax 被错误识别为豆包的问题。
- 启动 Minecraft。

## 安全性改进

- 移除管理员后台，从根本上解决 BBMCL 后台管理员凭据泄露问题。
- 采用无服务器架构，成功将不存在的服务器被入侵的概率降低至零。
- 用户不再需要担心 BBMCL 账号数据泄露，因为我们没有 BBMCL 账号系统。

**原来去商业化还是一种安全加固。**

## 商业模式

支付 5 元即可永久关闭赞助按钮。

（默认关闭）

## 系统要求

- 一台电脑。
- 一个操作系统。
- 足以运行 Minecraft 的硬件。
- 无需拥有爱发电账号。

## 常见问题

### 我需要注册 BBMCL 账号吗？

不需要，我们也没有服务器给你注册。

### 我的会员到期了怎么办？

我们暂未实现会员到期功能。

### 为什么没有会员系统？

由于技术原因，我们成功地没有实现该功能。

### 我的离线模式需要联网吗？

请重新阅读问题。

### 为什么叫 Better Better Minecraft Launcher？

因为 Better Minecraft Launcher 已经有人用了。

### 这个项目支持商业用途吗？

请参阅 Apache License 2.0。

### 这个启动器能启动 Minecraft 吗？

这是我们的核心研发方向。

## 下载与安装

首个社区版本暂定为 `v3.1.6-bbmcl.1`，尚未正式发布。[正式下载页](https://github.com/W-874/BBMCL/releases) 如果是空的，说明 Git 还没有管理到那个历史版本。

- 测试构建请登录 GitHub，在 [Windows x64 工作流](https://github.com/W-874/BBMCL/actions/workflows/build.yml) 选择本分支成功运行的记录，下载并解压 `BBMCL-windows-x64`。临时构建有保留期限。
- 在解压目录用 PowerShell 运行 `Get-FileHash .\BBMCL-*.exe -Algorithm SHA256`，与 `SHA256SUMS.txt` 中同名文件逐项核对。构建未签名。
- 便携版直接运行 `BBMCL-Portable-版本号.exe`。安装版运行 `BBMCL-Setup-版本号.exe` 后按提示选择目录。两者选一个即可，选两个不会变成 BBBMCL。
- 发布目标为 Windows x64。Linux 和 macOS 没有发行包。基岩版管理、部分联机组件和桌面集成依赖 Windows。

## 使用

到设置里选择已有游戏目录及适配游戏版本的 Java，或联网下载所需文件。已有完整实例和 Java 才能尝试离线启动。微软正版登录、凭据刷新和在线服务仍需联网，游戏所有权验证保持上游逻辑。本仓库不提供游戏本体。启动参数测试通过不等于实际进入游戏，真实游戏和微软登录尚未端到端验证。

- **壁纸**　在「增强 → 外观」选择本地图片或视频，最大 300 MB，播放取决于 Electron 的解码支持。
- **AI**　在「增强 → AI 助手」填接口、模型和自己的 Key，勾选启用并保存。例如本机 Ollama 可填 `http://127.0.0.1:11434/v1`，模型名按本机已有模型填写，Key 可留空。远程接口需 HTTPS，不支持 URL 查询参数。启用后英文资源介绍可自动送去翻译。Key 明文保存在本机。
- **数据**　设置中可以查看数据目录。迁移前请保留旧目录，详见 [联网和迁移说明](docs/NETWORK.md)。CurseForge 需要自己的 API Key，也可使用 Modrinth。

## 从源码构建

在 Windows x64 上安装 Git 和 Node.js 22（含 npm），然后运行以下命令。

```powershell
git clone https://github.com/W-874/BBMCL.git
cd BBMCL
npm ci
npm test
npm run smoke
npm start
```

关闭启动器后运行 `npm run dist`，在 `dist/` 找到便携版和安装包。工作流会另外生成 SHA256 校验文件。手动运行工作流只构建，推送匹配版本的 v 标签才进入发布步骤。

## 贡献

在 [BBMCL Issues](https://github.com/W-874/BBMCL/issues) 报告问题，请附系统、启动器版本、复现步骤和脱敏日志。别把 settings.json、账号文件和密钥发出来。提交到本分支前运行测试，用 Conventional Commits 描述更改。修改请发往 W-874/BBMCL。

如需选择性同步，可运行 `git remote add upstream https://github.com/fft1145/BMCL.git`（已有则跳过）、`git fetch upstream`，审阅差异后用 `git cherry-pick 提交哈希` 选取修改。[上游审计](docs/UPSTREAM-AUDIT.md) 记录了分支起点。

## 致谢

### 上游项目

- **fft1145**，提供原始项目。
- **TRAE SOLO Agent**，参与原始项目的开发。
- **PCL Community**，为原始项目提供原始设计参考。
- **Git**，提供历史版本管理功能。
- **GitHub**，提供历史版本管理功能的使用场所。

### 技术与算力支持

- **Tibo**，为本项目提供周期性算力资助。
- **OpenAI**，为本项目提供主要研发人员。
- **字节跳动**，为本项目提供上游主要研发人员。
- **Microsoft**，为双方提供代码托管及自动化构建服务。

本项目由两家世界领先的人工智能企业间接合作完成，
双方均不知情。

### 特别鸣谢

值得注意的是，在本启动器的研发过程中，有三位俄罗斯
程序员意外牺牲，他们分别是：

- 安东·尤丁采夫（Anton Yudintsev）
- 维亚切斯拉夫·巴兰尼科夫（Vyacheslav Bulannikov）
- 尼基塔·布亚诺夫（Nikita Buyanov）

向伟大的程序员致敬。🙏🙏🙏

> 以上为游戏社区传统玩梗，三位均未实际参与本项目，
> 亦未因本项目受到任何伤害。

### 其他

感谢所有为开源软件作出贡献的开发者。

感谢所有愿意在本项目正式验证 Minecraft 启动功能之前，
就相信它是一款 Minecraft 启动器的用户。

## 许可证

本项目基于 [Apache License 2.0](LICENSE) 发布。

本项目为独立维护的社区分支，不代表上游项目及相关组织。
上游项目的版权归原作者所有。

PCL CE、PCL.Proto、图标、Electron 等的引用范围与各自许可见 [第三方说明](NOTICE.md)。游戏、第三方资源和商标仍归各自权利人所有。

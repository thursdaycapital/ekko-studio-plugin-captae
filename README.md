# Captae for Ekko Studio

把公开媒体链接下载到本地素材库，再转换格式、截取片段、拼接、提取平台字幕或整理文字稿与关键帧。页面和 Studio 助手工具使用同一个真实 Captae 引擎。

## 安装和首次使用

1. 进入 Ekko Studio → 插件中心 → 安装插件，粘贴 `https://github.com/thursdaycapital/ekko-studio-plugin-captae`，核对权限并启用。也可以下载发行 ZIP，解压后选择插件文件夹的绝对路径。
2. 从插件详情打开「媒体工作台」。需要常驻侧栏时，在头像菜单的「导航栏设置」添加 Captae；宿主不会自动添加。
3. 等待「引擎已就绪」，粘贴媒体链接并添加下载。完成后选素材，进行转换、剪辑、字幕或拼接；任务详情可以下载产物。
4. 在「AI 助手」管理当前工作区的 Studio 工具权限，查看助手发起的任务和运行预设。耗时操作先返回任务编号，使用 `task` 查询结果。

首个交付包包含 **macOS Apple Silicon（darwin-arm64）原生引擎**。Windows、Linux 和 Intel Mac 的源码构建入口已提供，尚未进行这些平台的实机验证，也未包含它们的二进制。

Studio 安装时使用仓库默认分支中已构建好的插件。支持的平台无需安装 Rust 或运行构建命令。

### 必要的媒体工具

本插件不重复打包 FFmpeg、yt-dlp、aria2 和 Deno。它们必须安装在 **Studio 服务端所在机器**，不在浏览器所在设备。页面会报告每个工具的检测结果。macOS 使用 Homebrew 时：

```sh
brew install ffmpeg yt-dlp aria2 deno
```

FFmpeg 与 ffprobe 应位于同一目录。重装或更换工具后刷新插件。网站的可用性会随站点和 yt-dlp 版本变化；本次确定性测试使用本机 HTTP 媒体，不承诺所有网站都能下载。

### 工作台功能

- **下载**。读取链接信息和原生报告的清晰度。队列显示处理阶段、下载量、速度和估计剩余时间，支持暂停、恢复、取消和重试。
- **素材库**。按视频、音频和图片筛选，查看实际缩略图、播放短视频预览或音频，执行转码、精剪、拼接、平台字幕、标签和分类。浏览器导出上限为 512 MiB，更大文件保存在 Studio 服务端。
- **AI 助手与预设**。使用 Studio 内置助手能力，查看真实任务并运行已提供的安全预设，也可以创建由转码、剪辑、字幕、文字稿和关键帧组成的预设。
- **设置**。为当前工作区保存下载格式、画质和并行数，查看媒体工具与存储位置。自动字幕可使用已配置的本机 Whisper。插件暂未提供 AI 翻译配置。
- **浏览器接入**。配套扩展把你主动选择的公开页面或媒体链接送到 Studio，由你确认下载。桌面网站登录、后台嗅探、网页录制、外部助手配置写入和直播录制由 Captae 桌面应用提供。[浏览器配套说明](browser-companion/README.md)

## 数据与任务

只声明 `ui` 与 `tools` 权限。插件后端作为受信任 Node.js 代码在 Studio 机器运行，权限声明不是操作系统沙箱。

以宿主提供的真实 `run.identity.userId` 和 `profile` 的 SHA-256 组合隔离素材、配置和任务，数据在 `ctx.paths.dataDir/workspaces/<hash>/`。处理和预览使用当前库的 asset_id。文件导出要求实际路径位于该工作区，且源自素材库或已完成任务的产物。

每个空间最多 24 个待处理任务，下载可设为 1 到 4 个并行，媒体处理任务按队列执行。最多八个繁忙空间并存，空闲引擎按需回收。历史最多保留 200 条或约 4 MB，产物文件保留。关闭或重启后，未完成的任务显示中断，由用户选择重试。

## 构建与验证

需要 Node.js 22.12+、Rust stable、C 编译器及上述媒体工具：

```sh
npm install
npm run contracts      # 修改 schema authoring source 后同步公开契约
npm run build:engine   # cargo build --release --locked，默认只构建本机平台
npm run harness:check
npm test
npm run build
npm run test:media     # 真实 HTTP / yt-dlp / aria2 / ffmpeg / SQLite 媒体流程
node --test engine/engine.test.mjs
CAPTAE_HOST_URL=http://127.0.0.1:8748 npm run test:host # 显式指定要安装/更新本插件的本地宿主
npm pack
```

`CAPTAE_CARGO` 可指定 cargo；`CAPTAE_TARGET_DIR` 可指定外部编译缓存。交叉构建还需 `CAPTAE_RUST_TARGET`、`CAPTAE_BUILD_PLATFORM`、`CAPTAE_BUILD_ARCH` 及对应工具链。外部工具缺失时，媒体测试会失败，不会静默跳过。真实宿主回归见 `tests/host.test.mjs` 与 `docs/TEST-REPORT.md`。

## 来源与许可

基于 [sol1560/Captae](https://github.com/sol1560/Captae) 固定提交 `aa60a59af2c083d2f1b176f7d8ef7e244a255f28`（上游 0.3.0）。本插件适配代码与原生桥采用 **AGPL-3.0-or-later**，完整上游源码保存在 `vendor/Captae`，构建源和说明与二进制一起交付。不是 Captae 官方或 Ekko Studio 官方出品。

[LICENSE](LICENSE)、[第三方声明](THIRD_PARTY_NOTICES.md)、[上游组件许可](vendor/Captae/licenses/) 和 [SDK MIT 声明](sdk/NOTICE) 随包保留。未复制或重新分发本机 Homebrew 的媒体工具二进制。

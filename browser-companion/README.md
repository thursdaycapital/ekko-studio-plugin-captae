# Captae 浏览器接入

这个 Chrome / Edge 扩展把你主动选择的页面或媒体链接预填到自己的 Studio。打开工作台、确认链接后，再开始下载。

1. 先在 Studio 安装并启用 Captae。
2. 下载本仓库，打开 `chrome://extensions` 或 `edge://extensions`，开启开发者模式，选择「加载已解压的扩展程序」并选中 `browser-companion`。
3. 在扩展设置中保存你登录 Studio 时使用的地址，例如 `http://127.0.0.1:8748/`。
4. 在公开网页、链接或媒体上右键选择「发送到 Captae」。点击扩展图标也可以发送当前页。

扩展只保存 Studio 地址。它在你点击菜单或工具栏时转交所选链接。网站登录、浏览器原生宿主和网页捕获由 [Captae 桌面应用及其配套扩展](https://github.com/sol1560/Captae) 处理。

参考 [Chrome contextMenus 文档](https://developer.chrome.com/docs/extensions/reference/api/contextMenus) 与 [Chrome storage 文档](https://developer.chrome.com/docs/extensions/reference/api/storage)。

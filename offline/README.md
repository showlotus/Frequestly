# Requestly 本地全功能版

规则配置界面已打包进扩展，**不需要在本地启动任何服务**。扩展页地址形如：

```
chrome-extension://<extension-id>/index.html#/rules/my-rules
```

## 组成

| 路径 | 说明 |
|---|---|
| `browser-extension/mv3/dist` | 自包含扩展（含 app 与规则配置页） |
| `offline/build-embedded.sh` | 自包含构建脚本 |
| `offline/prepare-extension-app.mjs` | 复制 app 产物、注入 bridge、清理 HTML |
| `app/build` | Web app 构建产物（构建中间产物） |

## 构建

```bash
bash offline/build-embedded.sh
```

首次构建需要网络（`npm install`）。

脚本会依次：

1. 构建 analytics-vendors、rule-processor、requestly-core、shared
2. 以 `embedded` 模式构建 Web app
3. 构建扩展（`ENV=embedded`）
4. 将 app 产物复制到扩展 `dist`，注入 `app-embedded.js`，移除内联脚本与 Google GSI
5. 校验 `dist/index.html`、`dist/app-embedded.js`、`options_ui`

## 加载扩展

1. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）
2. 打开“开发者模式”
3. “加载已解压的扩展程序”，选择 `browser-extension/mv3/dist`

## 使用

- 点击扩展图标 → **Open app**
- 或 `chrome://extensions` → 扩展详情 → **扩展选项**
- 第一次打开会在当前 tab 进入规则列表，无需登录
- **不要登录**：未登录时规则保存在扩展本地；登录会启用云端同步
- 规则生效不依赖 `app.requestly.io`，也不依赖本地服务

## 本版解锁的能力

开源自用版在本地判定为最高档订阅：

- Response / Request / Script 规则可创建、保存、启用
- 规则条数、启用条数、rule pair 数量无限制
- GraphQL 资源类型、动态响应体、导入规则不受免费档限制
- 不再从 GrowthBook 拉取开关；升级弹窗、限额横幅、付费规则自动停用均已关闭

## 验证

1. 不启动任何本地服务，加载扩展
2. 点击 popup 的 **Open app**，地址应为 `chrome-extension://...#/rules/my-rules`
3. 页面不应跳转 `app.requestly.io`，控制台无内联脚本 CSP 报错
4. 新建 Response 规则，保存并启用，无升级弹窗/注册墙
5. 在测试页发起 `fetch`/`XHR`，响应被改写
6. 刷新扩展页、重启 Chrome，规则仍存在
7. popup 切换扩展状态，app 页同步更新
8. 规则只落在 `chrome.storage.local`

## 已知限制

- 扩展页 origin 是 `chrome-extension://<id>`，API Client 在旧 localhost origin 下的 IndexedDB 数据不会自动迁移
- 阶段一在扩展页隐藏 **Test** 按钮，避免跨 tab 回传链路未补齐时出现半可用
- DevTools 的“创建规则/查看已执行规则”跳转已改为扩展页；Session/API Client 相关跳转阶段二再补
- 规则导入（Charles/ModHeader/Resource Override 等）在 embedded 构建中使用 stub，阶段二再补
- Stripe 结账与 Google 登录脚本在扩展页不可用（CSP），定价 UI 保留但不可付款
- MV3 响应改写只覆盖页面 `fetch`/`XHR`，覆盖不到静态子资源与页面导航
- 完整 app 打进扩展后解压体积约 79MB

## 本地开发模式（可选）

仍然保留原来的本地服务开发方式：

```bash
bash offline/build.sh
bash offline/start.sh
```

然后加载同一扩展 `dist`，打开 `http://localhost:3000`。该模式只用于开发调试，日常使用走上面的 embedded 方式即可。

# 文件管理：在系统文件管理器中打开 / 定位

日期：2026-12-20
状态：设计待确认（未实现）

## 意图与原因

用户希望在 dsh-file-manager 的面板里，能用本机文件管理器直接打开工作区目录、或定位到某个文件/文件夹——即 macOS 的「访达」、Windows 的「文件资源管理器」。当前插件只能在 DSH 面板内浏览，无法跳到系统里查看或操作。

## 目标 / 非目标 / 反目标

- **目标**：
  1. 工具栏一个按钮：在文件管理器中打开当前工作区根目录。
  2. 文件列表每一行一个小图标：在文件管理器中定位（reveal）该项。
  3. 跨平台（macOS Finder / Windows 资源管理器），复用 DSH 官方能力。
  4. 不支持时（无桌面环境 / 非 Desktop 部署）按钮禁用并给出提示，不静默失败。
- **非目标**：不改变现有浏览/预览/编辑/增删改功能；不引入自己的文件操作逻辑。
- **反目标**：不用 `child_process` 自己调 `open`/`explorer.exe`（重复造轮子、无路径校验）；不绕过 DSH 的路径安全校验。

## 约束

- 工作区路径来自 `ctx.workspaceRegistry.list()` 的 `w.path`（真实绝对路径），Host 侧可用。
- DSH 提供 `ctx.desktopFiles`（`inject: ['desktopFiles']`），方法：
  - `canOpen(): boolean` — 是否可交给原生桌面
  - `hostDesktop(): { name, available, fileManager: 'finder'|'explorer'|'directory'|null }` — 桌面信息
  - `open({ path, action?: 'reveal', application? }, signal)` — 校验 Host 路径后打开；带 `action:'reveal'` 时在文件管理器中定位
  - `applications({ path }, signal)` — 查询关联应用（本次不需要）
- `open()` 要求路径经过组合文件系统校验（"已由 Session-aware 调用方解析的 Host 路径"），越界/无法映射的路径在原生命令前被拒。

## 方案（已选）

用户已选：**1C + 2A + 3C + 4**
- 打开范围：当前工作区根目录 + 每个文件/文件夹行（两者都做）
- 实现：用官方 `ctx.desktopFiles`（不自己调系统命令）
- UI：工具栏按钮 + 每行小图标（两者都加）
- 不可用：按钮禁用并提示

## 技术设计

### Host（`index.js`）

1. `inject` 增加 `desktopFiles`：
   ```js
   export const inject = ['connection', 'workspaceRegistry', 'desktopFiles']
   ```
2. 新增一条 `/api` 路由 `open-in-folder`（POST），入参 `{ root, path? }`：
   - `root`：工作区 id 或 path，用现有 `resolveRoot()` 校验，得到工作区根绝对路径
   - `path?`：可选，工作区内的相对路径（文件/文件夹），省略则打开根目录
   - 拼接绝对路径后调用 `ctx.desktopFiles.open({ path: absPath, action: 'reveal' }, signal)`
   - `reveal` 对目录会打开该目录、对文件会定位并选中
   - 返回 `{ ok: true }` 或结构化错误
3. 新增一条 `/api` 路由 `desktop-info`（GET）：返回 `ctx.desktopFiles.canOpen()` 和 `ctx.desktopFiles.hostDesktop()`，供 UI 决定按钮是否可用及文案（Finder / 资源管理器）。

### Client（`client.js`）

1. 面板挂载时调 `desktop-info`，存 `canOpen` / `fileManager` 状态。
2. 工具栏加按钮「在访达打开 / 在资源管理器打开 / 在文件管理器打开」（按 fileManager 显示中文名），点击调 `open-in-folder`（只传 root）。
3. 文件列表每行加一个小图标（如 📂/↗），点击（stopPropagation）调 `open-in-folder`（传 root + 该项相对路径）。
4. `canOpen: false` 时按钮 `disabled` + `title` 提示「当前环境不支持在系统文件管理器中打开」。
5. i18n 字典 `zh`/`en` 加 3 个键：`openInFolder`（在访达/资源管理器打开）、`revealInFolder`（在文件管理器中定位）、`openUnavailable`（当前环境不支持…）。

### 错误与边界

- 路径越界：`resolveRoot` 与 `desktopFiles.open` 双重校验，失败返回明确错误。
- 文件不存在：先 `stat` 或直接由 `open` 拒绝，UI 提示。
- 无桌面环境（CLI/headless）：`canOpen()` false，按钮禁用。
- 非 macOS/Windows（如 Linux）：`fileManager: 'directory'`，文案用通用「在文件管理器打开」。

## 待验证点（实现前的 spike）

`desktopFiles.open()` 是 `@Remote` 方法，文档主要描述从 Client 经 `remote.desktopFiles` 调用。需先用最小 spike 验证 **Host 侧能否直接 `ctx.desktopFiles.open({path, action:'reveal'}, signal)`**，以及 `workspaceRegistry` 给出的路径能否通过它的组合文件系统校验（它可能要求 Session 工作区映射）。

- 若 Host 可直接调且路径校验通过 → 按上面设计实现。
- 若不行 → 退路：让 Client 调 `remote.desktopFiles.open(...)`（需 Client inject `remote`/`remote.desktopFiles`），或改由 Session 工作区路径发起。这一选择会改变实现位置，需回到用户确认。

## 测试要点

1. macOS：工具栏按钮打开 Finder 到工作区根；行图标在 Finder 中选中文件。
2. Windows：对应资源管理器行为。
3. 无桌面环境：按钮禁用、提示正确。
4. 路径越界/不存在：不执行原生命令，返回错误。

## 留给实现者

- 具体按钮样式与图标（沿用现有 `dshMy-mini` 风格）。
- 升版本、README 更新、发版流程按发布共识走。

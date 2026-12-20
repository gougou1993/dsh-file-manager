# 文件管理：在终端中打开文件夹

日期：2026-12-20
状态：设计待确认（未实现）

## 意图与原因

用户希望在 dsh-file-manager 面板里，对文件夹能"在终端中打开"——即打开系统终端 app 并把该目录作为工作目录。已确认这是 **B 方案：打开系统终端 app 并 cd 到该文件夹**（跳出 DSH，用本机终端），不是 DSH 内置终端面板。

## 目标 / 非目标 / 反目标

- **目标**：
  1. 工具栏按钮：在终端打开当前浏览的目录。
  2. 文件夹行图标：在终端打开该子文件夹。
  3. 文件行图标：在终端打开文件所在目录。
  4. 跨平台：macOS 与 Windows 都可用。
  5. 不支持/失败时按钮禁用并提示，不静默失败。
- **非目标**：不改变现有浏览/预览/编辑/增删改功能；不在 DSH 内开终端面板。
- **反目标**：不绕过工作区路径校验；不用裸 `child_process` 拼未校验路径。

## 约束与关键事实（已核实）

1. **macOS `open <目录>` 默认打开的是 Finder，不是终端**（LaunchServices 按文件类型关联，目录关联到 Finder）。要开终端必须指定 app：
   - `open -a Terminal <目录>`（系统自带 Terminal.app，总是存在）
   - `open -a iTerm <目录>`（iTerm，本机已装但非必有）
   - 不存在"裸 open 打开默认终端"的可靠命令。
2. **Windows** 没有统一的"默认终端"命令：
   - `wt -d <目录>`（Windows Terminal，需已安装）
   - `start cmd /K cd /d <目录>`（cmd，总有）
   - `start powershell -NoExit -Command "Set-Location '<目录>'"`（PowerShell，总有）
3. DSH 提供 `ctx.subprocess`（受管环境、可执行文件解析 `resolveExecutable`），比裸 `child_process` 更安全，优先使用。
4. 工作区路径来自 `ctx.workspaceRegistry.list()` 的 `w.path`，经 `resolveRoot` + `inside()` 校验，Host 可用。
5. 现有 `desktopFiles` 服务只管文件管理器（打开/定位），**不管终端**——不能复用。

## 必须解决的决策：终端 app 怎么定

用户选了"macOS 系统默认终端 / Windows 系统默认终端"，但如上所述，裸命令并不存在"默认终端"语义。两个可行方向：

- **方向 1（推荐）：按平台用"总有"的终端**
  - macOS：`open -a Terminal <目录>`（Terminal.app 系统自带，必定存在）
  - Windows：`start cmd /K cd /d <目录>`（cmd 必定存在）
  - 优点：零配置、必定可用；缺点：不尊重用户装了 iTerm / Windows Terminal 的偏好。
- **方向 2：加一个插件配置项让用户选终端**
  - 配置：`terminal.app`（macOS: `Terminal` / `iTerm`; Windows: `cmd` / `PowerShell` / `WindowsTerminal`）
  - 优点：尊重偏好；缺点：要新增配置读写 UI/存储，工作量大。
- **方向 3：探测已安装终端，优先用高级终端，回退到自带**
  - macOS：有 iTerm 用 iTerm，否则 Terminal；Windows：有 wt 用 wt，否则 cmd
  - 优点：体验好；缺点：探测逻辑跨平台、有不确定性。

**我的建议**：先做方向 1（零配置、必定可用），把终端选择作为后续可配置项。若你希望一步到位支持 iTerm/Windows Terminal，选方向 2 或 3。

## 方案（基于方向 1）

### Host（`index.js`）

1. `inject` 增加 `subprocess`：
   ```js
   export const inject = ['connection', 'workspaceRegistry', 'desktopFiles', 'subprocess']
   ```
2. 新增 `/api` 路由 `open-terminal`（POST），入参 `{ root, path? }`：
   - 复用 `resolveRoot` + `inside()` 得到目标目录绝对路径
   - 若 `path` 指向文件，取其 `dirname` 作为目录
   - 按 `process.platform` 构造命令：
     - darwin: `open -a Terminal <目录>`（参数用数组传，避免 shell 注入）
     - win32: `cmd /K cd /d <目录>`（经 `start` 或 subprocess 分离启动）
     - 其它: 返回不支持
   - 用 `ctx.subprocess` 启动，不等待终端退出（终端是独立 app）
3. 新增 `/api` 路由 `terminal-info`（GET）：返回 `supported`（是否 darwin/win32）与终端名称（用于按钮文案）。

### Client（`client.js`）

1. 挂载时调 `terminal-info`，存 `terminalInfo`。
2. 工具栏加按钮「在终端打开」（macOS 显示「在终端打开」，Windows 同）。
3. 文件夹行加图标（如 `>_`）：在终端打开该文件夹。
4. 文件行加图标：在终端打开文件所在目录。
5. `supported: false` 时按钮禁用 + `title` 提示「当前平台不支持打开终端」。

### 安全

- 所有路径先经 `resolveRoot`/`inside()` 校验，只在工作区内。
- 命令参数用数组传递（不经 shell 字符串拼接），避免路径含空格/特殊字符导致注入。
- 用 `ctx.subprocess.resolveExecutable` 解析可执行文件，不信任 PATH 之外的路径。

## 测试要点

1. macOS：`open -a Terminal` 打开终端并 cd 到目录（含中文/空格路径）。
2. Windows：`cmd /K cd /d` 打开到目录。
3. 工具栏按钮、文件夹行、文件行三处入口都工作。
4. 不支持平台：按钮禁用、提示正确。
5. 路径含空格/特殊字符：不注入、正确打开。

## 留给实现者

- 图标样式（沿用 `dshMy-mini` / `dshFm-mini` 风格）。
- i18n 键：`openInTerminal` / `openTerminalUnsupported` 等。
- 升版本、README 更新、发版按发布共识走。

# 在终端中打开文件夹 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让用户在文件管理面板里，通过工具栏按钮和文件/文件夹行图标，用系统终端 app 打开对应目录。

**Architecture:** Host 用 `ctx.subprocess.spawn` 启动平台终端命令（macOS `open -a Terminal <dir>`，Windows `cmd /K cd /d <dir>`），参数用数组传递避免注入；路径经 `resolveRoot`/`inside()` 校验。Client 加 `terminal-info` 判断支持性，控制按钮可用性与文案。

**Tech Stack:** DSH Cordis bundle、Host `ctx.subprocess`、Client React（createElement）、i18n zh/en。

---

## File Structure

- Modify `dsh-file-manager/index.js` — inject `subprocess`；新增 `terminal-info` 与 `open-terminal` 两条路由。
- Modify `dsh-file-manager/client.js` — i18n 键、`terminalInfo` state 与加载、`openInTerminal` 函数、工具栏按钮、行图标（文件夹/文件）。
- Modify `dsh-file-manager/README.md` / `README.en.md` — 加功能说明。

### Task 1: Host — inject subprocess + 两条路由

**Files:**
- Modify: `dsh-file-manager/index.js:9`（inject）
- Modify: `dsh-file-manager/index.js:69`（在 `desktop-info` 路由后插入）

- [ ] **Step 1: 改 inject**

```js
export const inject = ['connection', 'workspaceRegistry', 'desktopFiles', 'subprocess']
```

- [ ] **Step 2: 加 `terminal-info` 路由**（插在 `desktop-info` 路由之后、`open-in-folder` 之前）

```js
    // Terminal info: which native terminal command this platform uses.
    register(route('terminal-info', ['GET'], () => {
      const platform = process.platform
      const supported = platform === 'darwin' || platform === 'win32'
      const terminal = platform === 'darwin' ? 'Terminal' : (platform === 'win32' ? 'Command Prompt' : '')
      return json({ supported, platform, terminal })
    }))
```

- [ ] **Step 3: 加 `open-terminal` 路由**（插在 `terminal-info` 之后）

```js
    // Open a directory in the native terminal app (cwd = that directory).
    register(route('open-terminal', ['POST'], async (request) => {
      try {
        const body = await readBody(request)
        const root = resolveRoot(ctx.workspaceRegistry, body.root || '')
        const rel = typeof body.path === 'string' ? body.path : ''
        let target = root
        if (rel) {
          target = resolve(join(root, rel))
          if (!inside(root, target)) throw new FsError('目标路径超出工作区范围。')
        }
        // If the path points to a file, use its parent directory.
        try {
          const st = await stat(target)
          if (st.isFile()) target = dirname(target)
        } catch (_) { /* let the terminal command surface a missing path */ }
        const plat = process.platform
        let argv
        if (plat === 'darwin') {
          argv = ['open', '-a', 'Terminal', target]
        } else if (plat === 'win32') {
          argv = ['cmd', '/K', 'cd', '/d', target]
        } else {
          throw new FsError('当前平台不支持在终端中打开。', 400)
        }
        const exe = await ctx.subprocess.resolveExecutable(argv[0])
        const handle = ctx.subprocess.spawn({
          argv: [exe, ...argv.slice(1)],
          cwd: root,
          stdio: { stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' },
          graceMs: 2000,
        })
        // Native terminal apps detach immediately; do not wait for exit. Observe spawn errors only.
        handle.done.catch(() => {})
        return json({ ok: true, path: target, terminal: plat === 'darwin' ? 'Terminal' : 'Command Prompt' })
      } catch (error) {
        return failure(error, '无法在终端中打开。')
      }
    }))
```

- [ ] **Step 4: 语法校验**

Run: `node --check dsh-file-manager/index.js`
Expected: 无输出（通过）

- [ ] **Step 5: Commit**

```bash
git add dsh-file-manager/index.js
git commit -m "feat(file-manager): host terminal-open routes"
```

### Task 2: Client — i18n + state + openInTerminal + 按钮/图标

**Files:**
- Modify: `dsh-file-manager/client.js`（i18n 字典、state、加载 effect、openInFolder 之后、工具栏、行 actions）

- [ ] **Step 1: i18n 加键**（zh 字典 `openNew` 行后、en 字典对应行后）

```js
      openInTerminal: '在终端打开', openTerminalUnsupported: '当前平台不支持在终端中打开',
```
（英文：`openInTerminal: 'Open in Terminal', openTerminalUnsupported: 'Opening a terminal is unsupported on this platform',`）

- [ ] **Step 2: state**（`desktopInfo` state 后）

```js
      const [terminalInfo, setTerminalInfo] = useState({ supported: false, terminal: '' })
```

- [ ] **Step 3: 加载**（挂载 effect 里 `api('/desktop-info')` 行后）

```js
        api('/terminal-info').then((d) => { setTerminalInfo({ supported: Boolean(d.supported), terminal: d.terminal || '' }) }).catch(() => {})
```

- [ ] **Step 4: openInTerminal 函数**（`openInFolder` 函数之后）

```js
      const openInTerminal = useCallback(async (rel) => {
        if (!root || !terminalInfo.supported) return
        setErr('')
        try {
          await api('/open-terminal', { root, path: rel || '' })
        } catch (e) { setErr(e.message || t('openInTerminal')) }
      }, [root, terminalInfo.supported])
```

- [ ] **Step 5: 工具栏按钮**（在"在访达打开"按钮之后）

```js
          h('button', {
            type: 'button', className: 'dshFm-btn',
            disabled: busy || !root || !terminalInfo.supported,
            title: terminalInfo.supported ? '' : t('openTerminalUnsupported'),
            onClick: () => openInTerminal(''),
          }, '>_ ' + t('openInTerminal')),
```

- [ ] **Step 6: 行图标**（在 `dshFm-itemActions` 内，定位图标 `📂` 之后）

```js
                      terminalInfo.supported ? h('button', { type: 'button', className: 'dshFm-mini', title: t('openInTerminal'), onClick: (e) => { e.stopPropagation(); openInTerminal(item.path) } }, '>_') : null,
```

- [ ] **Step 7: 语法校验**

Run: `node --check dsh-file-manager/client.js`
Expected: 无输出（通过）

- [ ] **Step 8: Commit**

```bash
git add dsh-file-manager/client.js
git commit -m "feat(file-manager): client terminal-open buttons"
```

### Task 3: README 双份 + 打包验证

**Files:**
- Modify: `dsh-file-manager/README.md`、`README.en.md`

- [ ] **Step 1: 中文 README** — 在"它能帮你做什么"列表加一条，并在"在系统文件管理器中打开"小节后新增一小节：

```markdown
## 在终端中打开

- 工具栏的「在终端打开」按钮：用系统终端 app 打开当前目录（macOS 用 Terminal.app，Windows 用命令提示符）。
- 文件/文件夹行的 `>_` 图标：在终端打开该文件夹；对文件则打开其所在目录。
- 不支持的平台（如 CLI/headless）按钮自动禁用并提示。
```

- [ ] **Step 2: 英文 README** — 对应英文小节：

```markdown
## Open in Terminal

- The **Open in Terminal** toolbar button opens the current directory in the system terminal (Terminal.app on macOS, Command Prompt on Windows).
- The `>_` icon on a row opens that folder in the terminal; for a file it opens the containing folder.
- On unsupported platforms the button is disabled with a hint.
```

- [ ] **Step 3: 打包验证**

Run: `cd dsh-file-manager && npm pack --dry-run`
Expected: 输出含 README.md、README.en.md、screenshots.json、assets/shot-1.png；无报错。

- [ ] **Step 4: Commit**

```bash
git add dsh-file-manager/README.md dsh-file-manager/README.en.md
git commit -m "docs(file-manager): document terminal-open feature"
```

### Task 4: 安装验证 + 发版

- [ ] **Step 1: 升版本** — `package.json` patch+1（1.1.0 → 1.1.1）
- [ ] **Step 2: 重装** — `remove_bundle` + `install_bundle` for `@oakzhong/dsh-file-manager`
- [ ] **Step 3: 重启 DSH** 让 Host 加载新路由
- [ ] **Step 4: 用户验证** — 工具栏按钮、文件夹行、文件行三处入口，含中文/空格路径
- [ ] **Step 5: tag + push** — `git tag v1.1.1 && git push origin main && git push origin v1.1.1`
- [ ] **Step 6: 索引源** — 更新 index.json + README 双份版本号，push

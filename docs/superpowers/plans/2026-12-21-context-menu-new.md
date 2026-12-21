# 右键新建文件/文件夹 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 左侧文件列表右键快速新建文件/文件夹——空白处建在当前目录，文件夹上建在该文件夹内。

**Architecture:** 纯 Client 改动。新增 `ctxMenu`（位置+父目录）与 `newTargetDir` state；`createFolder/createFile` 改用 `newTargetDir`；右键菜单 fixed 定位复用现有样式。

**Tech Stack:** React 无 JSX、CSS 变量。

---

### Task 1: state + createFolder/createFile 父目录来源

**Files:** Modify `dsh-file-manager/client.js`

- [ ] **Step 1: 加两个 state**（menu state 附近）

```js
      const [ctxMenu, setCtxMenu] = useState(null)   // { x, y, dir }
      const [newTargetDir, setNewTargetDir] = useState('')
```

- [ ] **Step 2: createFolder/createFile 改用 newTargetDir**

查看现有函数（约 220/232 行），把父目录 `dir` 改为 `newTargetDir`：
- 现有：`const parentDir = dir`（或类似用 `dir` 拼接路径）
- 改为：`const parentDir = newTargetDir`

的依赖数组同步把 `dir` 换成 `newTargetDir`（若原依赖含 dir）。

- [ ] **Step 3: 工具栏按钮保持原行为**——两个新建按钮 onClick 里加 `setNewTargetDir(dir)`

- [ ] **Step 4: 语法校验**

Run: `node --check dsh-file-manager/client.js`

### Task 2: 右键事件 + 菜单渲染

**Files:** Modify `dsh-file-manager/client.js`

- [ ] **Step 1: 列表容器加 onContextMenu**

在 `.dshFm-list` 或 `.dshFm-scroll` 的 h() 里加：

```js
            onContextMenu: (e) => {
              e.preventDefault()
              setMenu(null)
              setCtxMenu({ x: e.clientX, y: e.clientY, dir })
            },
```

- [ ] **Step 2: 文件夹行加 onContextMenu**

在文件夹行的 h() props 里加（找到 `visibleItems.map((item) => h('div', {` 那处）：

```js
                    onContextMenu: (e) => {
                      if (!item.dir) return
                      e.preventDefault(); e.stopPropagation()
                      setMenu(null)
                      setCtxMenu({ x: e.clientX, y: e.clientY, dir: item.path })
                    },
```

- [ ] **Step 3: 菜单渲染**（在 `menu` 菜单旁边，根 div 内）

```js
        ctxMenu ? h('div', { className: 'dshFm-menuOverlay', onClick: () => setCtxMenu(null) }) : null,
        ctxMenu ? h('div', { className: 'dshFm-menu', style: { left: Math.min(ctxMenu.x, window.innerWidth - 160), top: Math.min(ctxMenu.y, window.innerHeight - 90) } },
          h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFile(false); setShowNewFolder(true) } }, '1. ' + t('newFolder')),
          h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFolder(false); setShowNewFile(true) } }, '2. ' + t('newFile'))
        ) : null,
```

- [ ] **Step 4: 语法校验**

Run: `node --check dsh-file-manager/client.js`

### Task 3: 验证 + 发版

- [ ] **Step 1: 校验 + 打包** — `node --check` + `npm pack --dry-run`
- [ ] **Step 2: 升版本 1.1.2 → 1.1.3，同步装版，刷新前端验证**
- [ ] **Step 3: 用户确认后 commit + tag + push + 索引源**

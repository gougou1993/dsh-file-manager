# 文件管理 UI 优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把文件管理面板改为舒适卡片风格 + 工具栏紧凑分组 + 行操作「⋯」菜单，不改变任何功能。

**Architecture:** 纯 Client 改动（`client.js`）。行操作从 4 个图标改为一个「⋯」按钮弹出菜单（state `menuFor` 控制）；CSS 调整为舒适卡片风格（圆角/间距/行高/强调色），全部用 DSH 主题 token。

**Tech Stack:** React 无 JSX（createElement）、CSS 变量（DSH 主题 token）。

---

### Task 1: state + 行操作「⋯」菜单

**Files:** Modify `dsh-file-manager/client.js`

- [ ] **Step 1: 加 `menuFor` state**（在 `renaming` state 附近）

```js
      const [menuFor, setMenuFor] = useState('')
```

- [ ] **Step 2: 替换行操作区**（4 个图标 → 一个 ⋯ + 弹出菜单）

把 `dshFm-itemActions` 内 4 个 button 替换为：

```js
                    h('span', { className: 'dshFm-itemActions', onClick: (e) => e.stopPropagation() },
                      h('button', { type: 'button', className: 'dshFm-mini dshFm-more', title: t('actions'), onClick: (e) => { e.stopPropagation(); setMenuFor(menuFor === item.path ? '' : item.path) } }, '⋯'),
                      menuFor === item.path ? h('div', { className: 'dshFm-menu' },
                        desktopInfo.canOpen ? h('button', { type: 'button', onClick: (e) => { e.stopPropagation(); setMenuFor(''); openInFolder(item.path) } }, t('revealInFolder')) : null,
                        terminalInfo.supported ? h('button', { type: 'button', onClick: (e) => { e.stopPropagation(); setMenuFor(''); openInTerminal(item.path) } }, t('openInTerminal')) : null,
                        h('button', { type: 'button', onClick: (e) => { e.stopPropagation(); setMenuFor(''); startRename(item) } }, t('rename')),
                        h('button', { type: 'button', className: 'dshFm-menuDel', onClick: (e) => { e.stopPropagation(); setMenuFor(''); deleteItem(item) } }, t('delete'))
                      ) : null
                    )
```

- [ ] **Step 3: 语法校验**

Run: `node --check dsh-file-manager/client.js`
Expected: 通过

### Task 2: CSS 舒适卡片风格 + 菜单样式

**Files:** Modify `dsh-file-manager/client.js`（CSS 字符串）

- [ ] **Step 1: 调整关键 CSS 数值**

替换以下规则：

```css
.dshFm-root{...padding:16px 18px 18px;gap:10px...}  →  padding:20px 22px 20px;gap:14px
.dshFm-btn{...padding:6px 11px;border-radius:8px...}  →  padding:7px 12px;border-radius:7px;box-shadow:0 1px 2px rgba(0,0,0,.04)
.dshFm-cols{...gap:12px...}  →  gap:14px
.dshFm-list{...border-radius:10px;padding:8px...}  →  border-radius:12px;padding:10px
.dshFm-item{...min-height:28px;padding:7px 8px;border-radius:7px...}  →  min-height:36px;padding:9px 10px;border-radius:8px
.dshFm-itemOn{...}  →  background:var(--dsw-alias-bg-layer-2);box-shadow:inset 3px 0 0 var(--dsw-alias-brand-primary)
.dshFm-preview{...border-radius:10px;padding:10px...}  →  border-radius:12px;padding:14px
.dshFm-content{...padding:12px;border-radius:8px...}  →  padding:14px;border-radius:10px
```

- [ ] **Step 2: 加菜单样式 + 系统操作按钮样式**

在 CSS 末尾（`</style>` 前）追加：

```css
.dshFm-itemActions{position:relative;display:flex;align-items:center;justify-content:flex-end}
.dshFm-more{font-size:16px;line-height:1;padding:2px 6px}
.dshFm-menu{position:absolute;right:0;top:100%;z-index:20;min-width:150px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.14);padding:4px;display:flex;flex-direction:column;gap:2px}
.dshFm-menu button{border:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;text-align:left;padding:7px 9px;border-radius:6px;cursor:pointer;font-family:inherit;white-space:nowrap}
.dshFm-menu button:hover{background:var(--dsw-alias-bg-layer-2)}
.dshFm-menu .dshFm-menuDel{color:var(--dsw-alias-state-error-primary)}
.dshFm-btnSystem{background:var(--dsw-alias-bg-layer-2)}
```

- [ ] **Step 3: 系统操作按钮加类**（访达/终端两个按钮的 className 加 `dshFm-btnSystem`）

- [ ] **Step 4: 操作列缩回 44px**（表头 + 行的 grid-template-columns 最后一列 88px → 44px，两处）

- [ ] **Step 5: 语法校验**

Run: `node --check dsh-file-manager/client.js`

### Task 3: i18n 补 `actions` 键 + 验证 + 发版

- [ ] **Step 1: i18n**（zh/en 各加，若已有 `actions` 跳过）

```js
      actions: '操作',   // zh
      actions: 'Actions', // en
```

- [ ] **Step 2: 校验 + 打包**

Run: `node --check dsh-file-manager/client.js && cd dsh-file-manager && npm pack --dry-run`

- [ ] **Step 3: 升版本 1.1.1 → 1.1.2，重装，刷新前端验证**（纯 Client 改动，无需重启 Host）

- [ ] **Step 4: 用户确认后 commit + tag + push + 索引源**

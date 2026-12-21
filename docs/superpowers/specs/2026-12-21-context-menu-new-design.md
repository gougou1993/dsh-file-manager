# 文件管理：右键新建文件/文件夹设计

日期：2026-12-21
状态：设计待确认（未实现）

## 意图

用户希望在左侧文件列表里右键，能快速新建文件/文件夹——空白处右键在当前目录建，文件夹上右键在该文件夹内建。省去先点工具栏按钮再输入的步骤。

## 已确认方向（用户选）

- **1B**：空白处 + 文件夹行都右键；空白处在当前目录建，文件夹上在该文件夹内建
- **2A**：右键菜单只有「新建文件」「新建文件夹」两项
- **3A**：复用现有 inline 输入行（点菜单项后工具栏下方出现输入框）

## 现状（recon 结果）

- `createFolder()` / `createFile()` 写在 `client.js`，用 `root + dir` 作为父目录，创建后刷新
- `showNewFolder` / `showNewFile` state 控制工具栏下方的 inline 输入行
- `menu` state + fixed 定位菜单（⋯ 菜单）已实现，可照搬其定位/关闭模式
- 文件行目前无 `onContextMenu`

## 设计

### 1. 新 state

```js
const [ctxMenu, setCtxMenu] = useState(null)   // { x, y, dir }  dir = 右键位置的父目录（相对 root）
const [newTargetDir, setNewTargetDir] = useState('')  // 新建的目标父目录
```

### 2. createFolder/createFile 用 newTargetDir

把两个函数里的父目录从 `dir` 改为 `newTargetDir`（工具栏按钮点击时先把 `newTargetDir` 设为当前 `dir`，保持原行为）。

### 3. 右键事件

- 列表容器（`.dshFm-list` 或 `.dshFm-scroll`）加 `onContextMenu`：
  - `e.preventDefault()`
  - `setCtxMenu({ x: e.clientX, y: e.clientY, dir })`（当前目录）
- 文件夹行加 `onContextMenu`：
  - `e.preventDefault(); e.stopPropagation()`
  - `setCtxMenu({ x: e.clientX, y: e.clientY, dir: item.path })`（该文件夹内）

### 4. 右键菜单（fixed，复用 ⋯ 菜单样式）

在根 div 内、`menu` 菜单旁边渲染：

```js
ctxMenu ? h('div', { className: 'dshFm-menuOverlay', onClick: () => setCtxMenu(null) }) : null,
ctxMenu ? h('div', { className: 'dshFm-menu', style: { left: ctxMenu.x, top: ctxMenu.y } },
  h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFile(false); setShowNewFolder(true) } }, '1. ' + t('newFolder')),
  h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFolder(false); setShowNewFile(true) } }, '2. ' + t('newFile'))
) : null,
```

### 5. 工具栏按钮保持原行为

工具栏「新建文件夹/新建文件」按钮的 onClick 里加 `setNewTargetDir(dir)`。

### 6. i18n

复用现有 `newFolder` / `newFile` 键，无需新增。

## 边界与注意

- 右键菜单与 ⋯ 菜单互斥：打开一个时关掉另一个。
- 右键空白处用当前 `dir`；右键文件夹用 `item.path`（在该文件夹内新建）。
- 右键文件行不做特殊处理（冒泡到列表容器 → 当前目录）。
- 菜单用 fixed 定位（脱离 overflow 容器），复用现有 `.dshFm-menu` / `.dshFm-menuOverlay` 样式。
- 菜单位置用 `e.clientX/clientY`，必要时做边界钳制（超出视口右侧/底部时左移/上移）。

## 测试要点

1. 列表空白处右键 → 菜单两项 → 新建到当前目录。
2. 文件夹行右键 → 菜单两项 → 新建到该文件夹内。
3. 工具栏新建按钮行为不变（仍在当前目录）。
4. 菜单点外部关闭；与 ⋯ 菜单互斥。
5. 路径含中文/空格正常。

## 工作量

小：纯 `client.js` 改动（两个 state、两个 onContextMenu、一段菜单渲染、createFolder/createFile 的父目录来源），不改 Host、不改 README 功能描述。

## 留给实现者

- 升版本、发版按发布共识走。

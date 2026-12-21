/**
 * Client half of the file manager bundle.
 * Left sidebar entry + panel: workspace file browser with breadcrumb navigation
 * and a text preview pane.
 */
window.__ModuleLoader__.load({
  id: '@oakzhong/dsh-file-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useMemo } = React

    const NS = 'dsh-file-manager'
    const PANEL_ID = 'file-manager'
    const STYLE_ID = 'dsh-file-manager/css'
    const API = '/api/dsh-file-manager'

    const zh = {
      title: '文件管理', subtitle: '浏览当前工作区的文件，点击文件预览内容。',
      workspace: '工作区', files: '文件', refresh: '刷新', up: '上一级',
      name: '名称', size: '大小', modified: '修改时间', actions: '操作',
      noWorkspace: '还没有已注册的工作区。请先在左侧栏打开一个项目目录。',
      emptyDir: '这个目录是空的。', selectFile: '选择一个文件进行预览。',
      binary: '二进制文件，无法文本预览。', encoding: '编码',
      line: '{n} 行', chars: '{n} 字符', listFailed: '无法读取文件列表。',
      readFailed: '无法读取文件。', root: '根目录', back: '返回',
      openNew: '新窗口打开',
      openInFolder: '在访达打开', openInExplorer: '在资源管理器打开', openInFolderGeneric: '在文件管理器打开',
      revealInFolder: '在文件管理器中定位', openUnavailable: '当前环境不支持在系统文件管理器中打开',
      openInTerminal: '在终端打开', openTerminalUnsupported: '当前平台不支持在终端中打开',
      collapseList: '收起文件列表', expandList: '展开文件列表',
      newFolder: '新建文件夹', folderName: '文件夹名称', create: '创建',
      edit: '编辑', save: '保存', cancel: '取消', saved: '已保存',
      confirmOverwrite: '确定保存覆盖该文件？', newFile: '新建文件', fileName: '文件名',
      rename: '重命名', delete: '删除', confirmDelFolder: '确定删除该文件夹及其全部内容？',
      confirmDelFile: '确定删除该文件？', renameFolder: '文件夹新名称',
      search: '搜索文件或文件夹…', showHidden: '显示隐藏文件', noMatches: '没有匹配的文件或文件夹。',
    }
    const en = {
      title: 'File manager', subtitle: 'Browse files in the current workspace and preview them.',
      workspace: 'Workspace', files: 'Files', refresh: 'Refresh', up: 'Up',
      name: 'Name', size: 'Size', modified: 'Modified', actions: 'Actions',
      noWorkspace: 'No registered workspace yet. Open a project folder from the left sidebar first.',
      emptyDir: 'This directory is empty.', selectFile: 'Select a file to preview it.',
      binary: 'Binary file — text preview unavailable.', encoding: 'Encoding',
      line: '{n} lines', chars: '{n} chars', listFailed: 'Failed to list directory.',
      readFailed: 'Failed to read file.', root: 'Root', back: 'Back',
      openNew: 'Open in new tab',
      openInFolder: 'Open in Finder', openInExplorer: 'Open in Explorer', openInFolderGeneric: 'Open in file manager',
      revealInFolder: 'Reveal in file manager', openUnavailable: 'Native file manager opening is unavailable in this environment',
      openInTerminal: 'Open in Terminal', openTerminalUnsupported: 'Opening a terminal is unsupported on this platform',
      collapseList: 'Collapse file list', expandList: 'Expand file list',
      newFolder: 'New folder', folderName: 'Folder name', create: 'Create',
      edit: 'Edit', save: 'Save', cancel: 'Cancel', saved: 'Saved',
      confirmOverwrite: 'Overwrite this file?', newFile: 'New file', fileName: 'File name',
      rename: 'Rename', delete: 'Delete', confirmDelFolder: 'Delete this folder and all its contents?',
      confirmDelFile: 'Delete this file?', renameFolder: 'New folder name',
      search: 'Search files or folders…', showHidden: 'Show hidden', noMatches: 'No matching files or folders.',
    }
    let t = (k) => (zh[k] || k)
    const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : ''))
    function humanSize(n) {
      const x = Number(n) || 0
      if (x < 1024) return x + ' B'
      if (x < 1024 * 1024) return (x / 1024).toFixed(1) + ' KB'
      return (x / 1024 / 1024).toFixed(1) + ' MB'
    }
    function timeStr(s) { if (!s) return ''; try { return new Date(s).toLocaleString() } catch (_) { return '' } }

    async function api(path, body) {
      const res = await fetch(API + path, {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      let data = null
      try {
        // Decode explicitly as UTF-8 to avoid locale-dependent Chinese name garbling.
        const buf = await res.arrayBuffer()
        data = JSON.parse(new TextDecoder('utf-8').decode(buf))
      } catch (_) {}
      if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status))
      return data
    }

    function SidebarIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 20
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true,
        style: { opacity: props.active ? 1 : 0.82 },
      },
        h('path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' })
      )
    }

    const FILE_ICON = {
      folder: '📁', '.json': '📋', '.md': '📝', '.txt': '📄', '.js': '🟨', '.ts': '🔷',
      '.py': '🐍', '.html': '🌐', '.css': '🎨', '.png': '🖼️', '.jpg': '🖼️', '.pdf': '📕',
      '.yml': '⚙️', '.yaml': '⚙️', '.sh': '💻', '.csv': '📊', '.log': '📜',
    }
    function iconFor(item) {
      if (item.dir) return FILE_ICON.folder
      return FILE_ICON[item.ext] || '📄'
    }

    function FilePanel({ ctx }) {
      const [workspaces, setWorkspaces] = useState([])
      const [desktopInfo, setDesktopInfo] = useState({ canOpen: false, fileManager: null })
      const [terminalInfo, setTerminalInfo] = useState({ supported: false, terminal: '' })
      const [root, setRoot] = useState('')
      const [dir, setDir] = useState('')
      const [items, setItems] = useState([])
      const [selected, setSelected] = useState('')
      const [file, setFile] = useState(null)
      const [encoding, setEncoding] = useState('utf-8')
      const [busy, setBusy] = useState(false)
      const [err, setErr] = useState('')
      const [showNewFolder, setShowNewFolder] = useState(false)
      const [newFolderName, setNewFolderName] = useState('')
      const [showNewFile, setShowNewFile] = useState(false)
      const [newFileName, setNewFileName] = useState('')
      const [editing, setEditing] = useState(false)
      const [editContent, setEditContent] = useState('')
      const [msg, setMsg] = useState('')
      const [renaming, setRenaming] = useState('')
      const [menu, setMenu] = useState(null)  // { path, x, y }
      const [ctxMenu, setCtxMenu] = useState(null)   // { x, y, dir }
      const [newTargetDir, setNewTargetDir] = useState('')
      const [colWidths, setColWidths] = useState({ size: 60, time: 88, actions: 44 })
      const [listCollapsed, setListCollapsed] = useState(false)

      // Drag a header divider to resize a column (name stays elastic).
      const startResize = useCallback((key, e) => {
        e.preventDefault(); e.stopPropagation()
        const startX = e.clientX
        const startW = colWidths[key]
        const onMove = (ev) => {
          const next = Math.max(32, Math.min(240, startW + ev.clientX - startX))
          setColWidths((w) => ({ ...w, [key]: next }))
        }
        const onUp = () => {
          document.removeEventListener('mousemove', onMove)
          document.removeEventListener('mouseup', onUp)
        }
        document.addEventListener('mousemove', onMove)
        document.addEventListener('mouseup', onUp)
      }, [colWidths])
      const [renameValue, setRenameValue] = useState('')
      const [query, setQuery] = useState('')
      const [showHidden, setShowHidden] = useState(false)

      const loadDir = useCallback(async (r, d) => {
        if (!r) { setItems([]); return }
        setBusy(true); setErr('')
        try {
          const params = '?root=' + encodeURIComponent(r) + '&path=' + encodeURIComponent(d || '')
          const data = await api('/list' + params)
          setDir(data.dir || '')
          setItems(data.items || [])
        } catch (e) { setErr(e.message || t('listFailed')) }
        finally { setBusy(false) }
      }, [])

      useEffect(() => {
        api('/desktop-info').then((d) => { setDesktopInfo({ canOpen: Boolean(d.canOpen), fileManager: d.fileManager || null }) }).catch(() => {})
        api('/terminal-info').then((d) => { setTerminalInfo({ supported: Boolean(d.supported), terminal: d.terminal || '' }) }).catch(() => {})
        api('/meta').then((m) => {
          const ws = m.workspaces || []
          setWorkspaces(ws)
          if (ws.length) { setRoot(ws[0].path); loadDir(ws[0].path, '') }
        }).catch((e) => setErr(e.message))
      }, [loadDir])

      const openFile = useCallback(async (path, enc) => {
        if (!root) return
        setSelected(path); setErr('')
        try {
          const params = '?root=' + encodeURIComponent(root) + '&path=' + encodeURIComponent(path) + '&encoding=' + encodeURIComponent(enc || encoding)
          const data = await api('/read' + params)
          setFile(data)
          setEditContent(data.binary ? '' : (data.text || ''))
          setEditing(false)
          setMsg('')
        } catch (e) { setErr(e.message || t('readFailed')); setFile(null) }
      }, [root, encoding])

      // Open the workspace root or reveal an item in the native file manager.
      const openInFolder = useCallback(async (rel) => {
        if (!root || !desktopInfo.canOpen) return
        setErr('')
        try {
          await api('/open-in-folder', { root, path: rel || '' })
        } catch (e) { setErr(e.message || t('revealInFolder')) }
      }, [root, desktopInfo.canOpen])

      // Open a directory in the native terminal (file -> its containing folder).
      const openInTerminal = useCallback(async (rel) => {
        if (!root || !terminalInfo.supported) return
        setErr('')
        try {
          await api('/open-terminal', { root, path: rel || '' })
        } catch (e) { setErr(e.message || t('openInTerminal')) }
      }, [root, terminalInfo.supported])

      const onItemClick = useCallback((item) => {
        if (item.dir) {
          setSelected(''); setFile(null)
          loadDir(root, item.path)
        } else openFile(item.path)
      }, [root, loadDir, openFile])

      const goUp = useCallback(() => {
        const parts = dir.split('/').filter(Boolean)
        parts.pop()
        setSelected(''); setFile(null); setEditing(false)
        loadDir(root, parts.join('/'))
      }, [dir, root, loadDir])

      const createFolder = useCallback(async () => {
        const name = newFolderName.trim()
        if (!name || !root) return
        setBusy(true); setErr('')
        try {
          await api('/mkdir', { root, parent: newTargetDir, name })
          setShowNewFolder(false); setNewFolderName('')
          await loadDir(root, newTargetDir)
        } catch (e) { setErr(e.message) }
        finally { setBusy(false) }
      }, [newFolderName, root, newTargetDir, loadDir])

      const createFile = useCallback(async () => {
        let name = newFileName.trim()
        if (!name || !root) return
        if (!/\.[^.]+$/.test(name)) name += '.txt'
        const path = newTargetDir ? newTargetDir + '/' + name : name
        setBusy(true); setErr('')
        try {
          await api('/write', { root, path, content: '' })
          setShowNewFile(false); setNewFileName('')
          await loadDir(root, newTargetDir)
          setSelected(path)
          setFile({ binary: false, text: '', name, size: 0, ext: name.slice(name.lastIndexOf('.')) })
          setEditContent(''); setEditing(true); setMsg('')
        } catch (e) { setErr(e.message) }
        finally { setBusy(false) }
      }, [newFileName, root, newTargetDir, loadDir])

      const startEdit = useCallback(() => {
        if (!file || file.binary) return
        setEditContent(file.text || '')
        setEditing(true); setMsg('')
      }, [file])

      const saveFile = useCallback(async () => {
        if (!selected || !root) return
        setBusy(true); setErr('')
        try {
          const r = await api('/write', { root, path: selected, content: editContent })
          setFile((f) => f ? { ...f, text: editContent, size: r.bytes } : f)
          setEditing(false)
          setMsg(t('saved'))
          await loadDir(root, dir)
        } catch (e) { setErr(e.message) }
        finally { setBusy(false) }
      }, [selected, root, editContent, loadDir, dir])

      const startRename = useCallback((item) => {
        setRenaming(item.path)
        setRenameValue(item.name)
      }, [])
      const commitRename = useCallback(async () => {
        const path = renaming
        const name = renameValue.trim()
        if (!path || !name || !root) { setRenaming(''); return }
        setBusy(true); setErr('')
        try {
          const r = await api('/rename', { root, path, name })
          setRenaming('')
          if (selected === path) setSelected(r.path)
          await loadDir(root, dir)
        } catch (e) { setErr(e.message); setRenaming('') }
        finally { setBusy(false) }
      }, [renaming, renameValue, root, selected, loadDir, dir])

      const deleteItem = useCallback(async (item) => {
        if (!root) return
        if (!window.confirm(item.dir ? t('confirmDelFolder') : t('confirmDelFile'))) return
        setBusy(true); setErr('')
        try {
          await api('/remove', { root, path: item.path })
          if (selected === item.path || (item.dir && selected.indexOf(item.path + '/') === 0)) {
            setSelected(''); setFile(null); setEditing(false)
          }
          await loadDir(root, dir)
        } catch (e) { setErr(e.message) }
        finally { setBusy(false) }
      }, [root, selected, loadDir, dir])

      const visibleItems = useMemo(() => {
        let list = showHidden ? items : items.filter((x) => !x.name.startsWith('.'))
        const q = query.trim().toLowerCase()
        if (q) list = list.filter((x) => x.name.toLowerCase().indexOf(q) >= 0)
        return list
      }, [items, showHidden, query])

      const crumbs = useMemo(() => {
        const parts = dir.split('/').filter(Boolean)
        const out = [{ label: t('root'), path: '' }]
        let acc = ''
        for (const p of parts) { acc = acc ? acc + '/' + p : p; out.push({ label: p, path: acc }) }
        return out
      }, [dir])

      const changeEncoding = useCallback((enc) => {
        setEncoding(enc)
        if (selected && file && !file.binary) openFile(selected, enc)
      }, [selected, file, openFile])

      const goBack = useCallback(() => {
        const layout = ctx && ctx.layout
        if (!layout || typeof layout.selectPanel !== 'function') return
        try { layout.selectPanel(null) } catch (_) {
          try { layout.selectPanel('conversation') } catch (_) {}
        }
      }, [ctx])

      return h('div', { className: 'dshFm-root' },
        // Overlay closes the menu on outside click; menu itself is fixed-positioned
        // so it escapes the list's overflow:hidden clipping.
        menu ? h('div', { className: 'dshFm-menuOverlay', onClick: () => setMenu(null) }) : null,
        menu ? h('div', { className: 'dshFm-menu', style: { left: menu.x - 150, top: menu.y } },
          desktopInfo.canOpen ? h('button', { type: 'button', onClick: () => { setMenu(null); openInFolder(menu.path) } },
            '1. ' + (desktopInfo.fileManager === 'finder' ? t('openInFolder') : (desktopInfo.fileManager === 'explorer' ? t('openInExplorer') : t('openInFolderGeneric')))) : null,
          terminalInfo.supported ? h('button', { type: 'button', onClick: () => { setMenu(null); openInTerminal(menu.path) } }, '2. ' + t('openInTerminal')) : null,
          h('button', { type: 'button', onClick: () => { setMenu(null); startRename(menu.item) } }, '3. ' + t('rename')),
          h('button', { type: 'button', className: 'dshFm-menuDel', onClick: () => { setMenu(null); deleteItem(menu.item) } }, '4. ' + t('delete'))
        ) : null,
        ctxMenu ? h('div', { className: 'dshFm-menuOverlay', onClick: () => setCtxMenu(null) }) : null,
        ctxMenu ? h('div', { className: 'dshFm-menu', style: { left: Math.min(ctxMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 9999) - 160), top: Math.min(ctxMenu.y, (typeof window !== 'undefined' ? window.innerHeight : 9999) - 90) } },
          h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFile(false); setShowNewFolder(true) } }, '1. ' + t('newFolder')),
          h('button', { type: 'button', onClick: () => { setNewTargetDir(ctxMenu.dir); setCtxMenu(null); setShowNewFolder(false); setShowNewFile(true) } }, '2. ' + t('newFile'))
        ) : null,
        h('div', { className: 'dshFm-head' },
          h('div', null,
            h('div', { className: 'dshFm-title' }, t('title')),
            h('div', { className: 'dshFm-sub' }, t('subtitle'))
          ),
          h('button', { type: 'button', className: 'dshFm-back', onClick: goBack }, '‹ ' + t('back'))
        ),
        err ? h('div', { className: 'dshFm-err' }, err) : null,
        h('div', { className: 'dshFm-bar' },
          h('span', null, t('workspace') + '：'),
          h('select', {
            className: 'dshFm-select', value: root,
            onChange: (e) => { setRoot(e.target.value); setSelected(''); setFile(null); loadDir(e.target.value, '') },
          }, workspaces.map((w) => h('option', { key: w.id, value: w.path }, w.title || w.path))),
          h('button', { type: 'button', className: 'dshFm-btn', disabled: busy || !root, onClick: goUp }, '↑ ' + t('up')),
          h('button', { type: 'button', className: 'dshFm-btn', disabled: busy || !root, onClick: () => loadDir(root, dir) }, t('refresh')),
          h('button', {
            type: 'button', className: 'dshFm-btn dshFm-btnSystem',
            disabled: busy || !root || !desktopInfo.canOpen,
            title: desktopInfo.canOpen ? '' : t('openUnavailable'),
            onClick: () => openInFolder(''),
          }, desktopInfo.fileManager === 'finder' ? t('openInFolder') : (desktopInfo.fileManager === 'explorer' ? t('openInExplorer') : t('openInFolderGeneric'))),
          h('button', {
            type: 'button', className: 'dshFm-btn dshFm-btnSystem',
            disabled: busy || !root || !terminalInfo.supported,
            title: terminalInfo.supported ? '' : t('openTerminalUnsupported'),
            onClick: () => openInTerminal(''),
          }, '>_ ' + t('openInTerminal')),
          h('button', { type: 'button', className: 'dshFm-btn dshFm-btnNew' + (showNewFolder ? ' dshFm-btnActive' : ''), disabled: busy || !root, onClick: () => { setNewTargetDir(dir); setShowNewFile(false); setShowNewFolder((v) => !v) } }, '📁+ ' + t('newFolder')),
          h('button', { type: 'button', className: 'dshFm-btn dshFm-btnNewAlt' + (showNewFile ? ' dshFm-btnActive' : ''), disabled: busy || !root, onClick: () => { setNewTargetDir(dir); setShowNewFolder(false); setShowNewFile((v) => !v) } }, '📄+ ' + t('newFile'))
        ),
        showNewFolder
          ? h('div', { className: 'dshFm-newRow' },
              h('input', {
                className: 'dshFm-input', value: newFolderName, placeholder: t('folderName'), autoFocus: true,
                onChange: (e) => setNewFolderName(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') createFolder() },
              }),
              h('button', { type: 'button', className: 'dshFm-btn dshFm-btnPrimary', disabled: !newFolderName.trim(), onClick: createFolder }, t('create')),
              h('button', { type: 'button', className: 'dshFm-btn', onClick: () => setShowNewFolder(false) }, t('cancel'))
            )
          : showNewFile
            ? h('div', { className: 'dshFm-newRow' },
                h('input', {
                  className: 'dshFm-input', value: newFileName, placeholder: t('fileName'), autoFocus: true,
                  onChange: (e) => setNewFileName(e.target.value),
                  onKeyDown: (e) => { if (e.key === 'Enter') createFile() },
                }),
                h('button', { type: 'button', className: 'dshFm-btn dshFm-btnPrimary', disabled: !newFileName.trim(), onClick: createFile }, t('create')),
                h('button', { type: 'button', className: 'dshFm-btn', onClick: () => setShowNewFile(false) }, t('cancel'))
              )
            : null,
        h('div', { className: 'dshFm-crumbs' },
          crumbs.map((c, i) =>
            h('span', { key: i },
              i > 0 ? h('span', { className: 'dshFm-sep' }, ' / ') : null,
              h('button', { type: 'button', className: 'dshFm-crumb', onClick: () => { setSelected(''); setFile(null); loadDir(root, c.path) } }, c.label)
            )
          )
        ),
        h('div', { className: 'dshFm-searchBar' },
          h('input', {
            className: 'dshFm-input dshFm-search', type: 'search', value: query,
            placeholder: t('search'), onChange: (e) => setQuery(e.target.value),
          }),
          h('label', { className: 'dshFm-check' },
            h('input', { type: 'checkbox', checked: showHidden, onChange: (e) => setShowHidden(e.target.checked) }),
            t('showHidden')
          )
        ),
        h('div', {
          className: 'dshFm-cols' + (listCollapsed ? ' dshFm-listOff' : ''),
          style: { '--fmCols': `minmax(0,1fr) ${colWidths.size}px ${colWidths.time}px ${colWidths.actions}px` },
        },
          h('div', { className: 'dshFm-col dshFm-list' },
            h('div', { style: { display: 'flex', justifyContent: 'flex-end', flex: '0 0 auto' } },
              h('button', {
                type: 'button', className: 'dshFm-listToggle',
                title: listCollapsed ? t('expandList') : t('collapseList'),
                onClick: () => setListCollapsed((v) => !v),
              }, listCollapsed ? '»' : '«')
            ),
            listCollapsed ? null : h('div', { className: 'dshFm-listHead' },
              h('span', { className: 'dshFm-colName dshFm-name' }, h('span', { className: 'dshFm-ico' }, '\u00a0'), ' ', t('name')),
              h('span', { className: 'dshFm-colHead' }, t('size'), h('span', { className: 'dshFm-resizer', onMouseDown: (e) => startResize('size', e) })),
              h('span', { className: 'dshFm-colHead' }, t('modified'), h('span', { className: 'dshFm-resizer', onMouseDown: (e) => startResize('time', e) })),
              h('span', { className: 'dshFm-colHead' }, t('actions'), h('span', { className: 'dshFm-resizer', onMouseDown: (e) => startResize('actions', e) }))
            ),
            listCollapsed ? null : h('div', {
              className: 'dshFm-scroll',
              onContextMenu: (e) => {
                e.preventDefault()
                setMenu(null)
                setCtxMenu({ x: e.clientX, y: e.clientY, dir })
              },
            },
              visibleItems.length === 0
                ? h('div', { className: 'dshFm-note' }, query.trim() ? t('noMatches') : (workspaces.length ? t('emptyDir') : t('noWorkspace')))
                : visibleItems.map((item) =>
                  h('div', {
                    key: item.path,
                    className: 'dshFm-item' + (selected === item.path ? ' dshFm-itemOn' : ''),
                    onClick: () => { if (renaming !== item.path) onItemClick(item) },
                    onContextMenu: item.dir ? (e) => {
                      e.preventDefault(); e.stopPropagation()
                      setMenu(null)
                      setCtxMenu({ x: e.clientX, y: e.clientY, dir: item.path })
                    } : undefined,
                  },
                    renaming === item.path
                      ? h('input', {
                          className: 'dshFm-input dshFm-renameInput', value: renameValue, autoFocus: true,
                          onClick: (e) => e.stopPropagation(),
                          onChange: (e) => setRenameValue(e.target.value),
                          onBlur: commitRename,
                          onKeyDown: (e) => {
                            if (e.key === 'Enter') { e.preventDefault(); commitRename() }
                            else if (e.key === 'Escape') setRenaming('')
                          },
                        })
                      : h('span', { className: 'dshFm-name' }, h('span', { className: 'dshFm-ico' }, iconFor(item)), ' ', item.name),
                    h('span', { className: 'dshFm-size' }, item.dir ? '—' : humanSize(item.size)),
                    h('span', { className: 'dshFm-time' }, timeStr(item.mtime)),
                    h('span', { className: 'dshFm-itemActions', onClick: (e) => e.stopPropagation() },
                      h('button', {
                        type: 'button', className: 'dshFm-mini dshFm-more', title: t('actions'),
                        onClick: (e) => {
                          e.stopPropagation()
                          if (menu && menu.path === item.path) { setMenu(null); return }
                          const r = e.currentTarget.getBoundingClientRect()
                          setMenu({ path: item.path, item, x: r.right, y: r.bottom + 4 })
                        },
                      }, '⋯')
                    )
                  )
                )
            )
          ),
          h('div', { className: 'dshFm-col dshFm-preview' },
            h('div', { className: 'dshFm-toolbar' },
              h('span', { className: 'dshFm-cardTitle' }, selected || t('selectFile')),
              selected && file && !file.binary && !editing
                ? h('select', { className: 'dshFm-select', value: encoding, onChange: (e) => changeEncoding(e.target.value) },
                    h('option', { value: 'utf-8' }, 'UTF-8'),
                    h('option', { value: 'gbk' }, 'GBK'))
                : null,
              selected && file && !file.binary
                ? (editing
                    ? h('div', { style: { display: 'flex', gap: 6 } },
                        h('button', { type: 'button', className: 'dshFm-btn dshFm-btnPrimary', disabled: busy, onClick: saveFile }, t('save')),
                        h('button', { type: 'button', className: 'dshFm-btn', onClick: () => setEditing(false) }, t('cancel')))
                    : h('button', { type: 'button', className: 'dshFm-btn dshFm-btnEdit', onClick: startEdit }, t('edit')))
                : null,
              msg ? h('span', { className: 'dshFm-msg' }, msg) : null
            ),
            !selected
              ? h('div', { className: 'dshFm-note dshFm-center' }, t('selectFile'))
              : file && file.binary
                ? h('div', { className: 'dshFm-note dshFm-center' }, t('binary') + ' (' + humanSize(file.size) + ')')
                : file
                  ? (editing
                      ? h('textarea', {
                          className: 'dshFm-content dshFm-editor', value: editContent, spellCheck: false,
                          onChange: (e) => setEditContent(e.target.value),
                        })
                      : h('pre', { className: 'dshFm-content' }, file.text))
                  : h('div', { className: 'dshFm-note dshFm-center' }, t('readFailed'))
          )
        ),
        h('div', { className: 'dshFm-foot' },
          h('span', null, fmt(t('line'), { n: file && !file.binary ? (file.text || '').split('\n').length : 0 })),
          h('span', null, fmt(t('chars'), { n: file && !file.binary ? (file.text || '').length : 0 }))
        )
      )
    }

    function apply(ctx) {
      ctx.effect(() => installStyles(), 'dsh-file-manager: styles')
      if (ctx.locale !== undefined) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-file-manager: dictionaries')
        t = ctx.locale.bind(NS)
      }
      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => t('title'), locale: NS,
      }, SidebarIcon)), 'dsh-file-manager: sidebar entry')
      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: PANEL_ID, locale: NS,
      }, (props) => h(FilePanel, { ctx }))), 'dsh-file-manager: panel')
    }

    function installStyles() {
      if (typeof document === 'undefined') return () => {}
      const existing = document.querySelector('style[data-plugin-css="' + STYLE_ID + '"]')
      if (existing) return () => {}
      const style = document.createElement('style')
      style.dataset.plugin = NS
      style.dataset.pluginCss = STYLE_ID
      style.textContent = `
.dshFm-root{display:flex;flex-direction:column;height:100%;box-sizing:border-box;padding:20px 22px 20px;gap:14px;overflow:hidden;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base)}
.dshFm-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex:0 0 auto}
.dshFm-title{font-size:20px;font-weight:700;line-height:1.3}
.dshFm-sub{font-size:12px;color:var(--dsw-alias-label-secondary);margin-top:3px}
.dshFm-back{display:inline-flex;align-items:center;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;padding:5px 11px;border-radius:8px;cursor:pointer;font-family:inherit;white-space:nowrap}
.dshFm-err{font-size:11px;color:var(--dsw-alias-state-error-primary);flex:0 0 auto}
.dshFm-bar{display:flex;align-items:center;gap:8px;font-size:12px;flex:0 0 auto;flex-wrap:wrap}
.dshFm-btn{padding:7px 12px;border-radius:7px;box-shadow:0 1px 2px rgba(0,0,0,.04);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;font-family:inherit;white-space:nowrap}
.dshFm-btn:hover{border-color:var(--dsw-alias-brand-primary)}
.dshFm-btn:disabled{opacity:.45;cursor:not-allowed}
.dshFm-btnSm{padding:4px 8px;font-size:11px}
.dshFm-btnNew{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);border-color:transparent;font-weight:600}
.dshFm-btnNewAlt{background:transparent;color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);font-weight:600}
.dshFm-btnNewAlt:hover{background:var(--dsw-alias-bg-layer-2)}
.dshFm-btnActive{box-shadow:0 0 0 2px var(--dsw-alias-brand-primary);filter:brightness(1.1)}
.dshFm-btnEdit{color:var(--dsw-alias-brand-primary)}
.dshFm-btnPrimary{background:#2e7d32;color:#fff;border-color:transparent}
.dshFm-msg{font-size:11px;color:var(--dsw-alias-state-success-primary)}
.dshFm-newRow{display:flex;gap:6px;align-items:center;flex:0 0 auto;padding:6px 0}
.dshFm-newRow .dshFm-input{flex:1 1 auto}
.dshFm-input{padding:6px 9px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;outline:none;font-family:inherit;min-width:0}
.dshFm-input:focus{border-color:var(--dsw-alias-brand-primary)}
.dshFm-editor{resize:none;outline:none;white-space:pre;overflow:auto}
.dshFm-editor:focus{border-color:var(--dsw-alias-brand-primary)}
.dshFm-select{padding:6px 9px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;outline:none;font-family:inherit;max-width:220px}
.dshFm-crumbs{display:flex;align-items:center;flex-wrap:wrap;font-size:11px;flex:0 0 auto}
.dshFm-crumb{display:inline-flex;align-items:center;border:0;background:transparent;color:var(--dsw-alias-brand-primary);cursor:pointer;font-size:11px;padding:2px 3px;font-family:inherit}
.dshFm-sep{color:var(--dsw-alias-label-secondary)}
.dshFm-searchBar{display:flex;align-items:center;gap:12px;flex:0 0 auto;flex-wrap:wrap}
.dshFm-search{flex:1 1 200px}
.dshFm-check{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--dsw-alias-label-secondary);cursor:pointer;white-space:nowrap}
.dshFm-check input{accent-color:var(--dsw-alias-brand-primary)}
.dshFm-cols{display:flex;gap:14px;flex:1 1 auto;min-height:0}
.dshFm-cols .dshFm-list{flex:1 1 42%;min-width:260px;transition:flex-basis .18s ease}
.dshFm-cols .dshFm-preview{flex:1 1 58%;min-width:0}
.dshFm-cols.dshFm-listOff .dshFm-list{flex:0 0 40px;min-width:40px;overflow:hidden;padding:6px}
.dshFm-cols.dshFm-listOff .dshFm-preview{flex:1 1 100%}
.dshFm-listToggle{border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;padding:3px 8px;border-radius:6px;cursor:pointer;font-family:inherit;white-space:nowrap}
.dshFm-listToggle:hover{color:var(--dsw-alias-brand-primary)}
.dshFm-col{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}
.dshFm-list{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);padding:10px;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.dshFm-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:2px}
.dshFm-listHead{display:grid;grid-template-columns:var(--fmCols,minmax(0,1fr) 60px 88px 44px);gap:6px;padding:4px 10px;font-size:10.5px;color:var(--dsw-alias-label-secondary);border-bottom:1px solid var(--dsw-alias-border-l1);flex:0 0 auto}
.dshFm-item{display:grid;grid-template-columns:var(--fmCols,minmax(0,1fr) 60px 88px 44px);gap:6px;align-items:center;padding:6px 10px;border-radius:8px;font-size:12.5px;cursor:pointer;overflow:hidden;flex:0 0 auto;min-height:30px}
.dshFm-item:hover{background:var(--dsw-alias-bg-layer-2)}
.dshFm-itemOn{background:var(--dsw-alias-bg-layer-2);box-shadow:inset 3px 0 0 var(--dsw-alias-brand-primary)}
.dshFm-colName{display:flex;align-items:center;justify-content:flex-start}
.dshFm-colHead{position:relative;display:flex;align-items:center;justify-content:flex-start;padding-left:0}
.dshFm-resizer{position:absolute;right:-3px;top:0;bottom:0;width:7px;cursor:col-resize;z-index:2}
.dshFm-resizer:hover{background:var(--dsw-alias-brand-primary);opacity:.5;border-radius:3px}
.dshFm-itemActions{position:relative;display:flex;align-items:center;justify-content:flex-start}
.dshFm-more{font-size:16px;line-height:1;padding:2px 6px}
.dshFm-menuOverlay{position:fixed;inset:0;z-index:29;background:transparent}
.dshFm-menu{position:fixed;z-index:30;width:150px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.24);padding:4px;display:flex;flex-direction:column;gap:2px}
.dshFm-menu button{border:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;text-align:left;padding:7px 9px;border-radius:6px;cursor:pointer;font-family:inherit;white-space:nowrap}
.dshFm-menu button:hover{background:var(--dsw-alias-bg-layer-2)}
.dshFm-menu .dshFm-menuDel{color:var(--dsw-alias-state-error-primary)}
.dshFm-btnSystem{background:var(--dsw-alias-bg-layer-2)}
.dshFm-mini{border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:13px;padding:2px 4px;border-radius:5px;font-family:inherit}
.dshFm-mini:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dshFm-miniDel:hover{color:var(--dsw-alias-state-error-primary)}
.dshFm-renameInput{width:100%;padding:3px 5px;font-size:12px}
.dshFm-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshFm-ico{flex:0 0 auto}
.dshFm-size,.dshFm-time{font-size:11px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.dshFm-note{font-size:12px;color:var(--dsw-alias-label-secondary);padding:8px;line-height:1.6;overflow:auto;flex:0 0 auto}
.dshFm-center{flex:1 1 auto;display:flex;align-items:center;justify-content:center;text-align:center}
.dshFm-preview{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:14px}
.dshFm-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}
.dshFm-cardTitle{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.dshFm-content{flex:1 1 auto;min-height:0;overflow:auto;margin:0;padding:14px;border-radius:10px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;white-space:pre-wrap;word-break:break-all}
.dshFm-foot{display:flex;gap:16px;flex:0 0 auto;font-size:11px;color:var(--dsw-alias-label-secondary)}
@media(max-width:900px){.dshFm-cols{grid-template-columns:1fr;overflow-y:auto}.dshFm-col{overflow:visible}}
`
      document.head.appendChild(style)
      return () => { style.remove() }
    }

    return { inject: ['slots', 'locale', 'layout'], apply }
  },
})

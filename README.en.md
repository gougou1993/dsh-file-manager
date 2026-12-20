# File Manager (dsh-file-manager)

Manage your current workspace's files right from the DSH sidebar: browse directories, preview and edit text, and create/rename/delete files and folders — without leaving the conversation.

## Installation

### Option 1: Search & install in dsh-market (recommended)

If you already have the **dsh-market** plugin installed and configured, this is the easiest way:

1. Open DSH's **Plugins** page and go to **dsh-market** (the **Discover** tab).
2. Type the plugin name **File Manager** (or `dsh-file-manager`) in the search box.
3. Find the matching card, click **Install**, and confirm the source shown in the dialog.
4. Once installed, open **File Manager** from the left sidebar.

> If the Discover tab has no plugin index yet, add one first: **Plugins** page → **Experimental plugins** → turn on **Custom plugin index** → **Discover** tab (next to **Installed**) → **Add index source**, then enter:
> ```
> https://gougou1993.github.io/gougou1993-dsh-plugin-index-repo/index.json
> ```
> An index source belongs to the current profile. Only use URLs you trust; the confirmation dialog shows the version's source (npm package and registry).

### Option 2: Command line (CLI / source environment)

If you run DSH from the command line, install it as a bundle into a profile (pnpm does the work under the hood):

```sh
dsh plugin --profile desktop add @oakzhong/dsh-file-manager
```

- Replace `desktop` with your profile name.
- Then start with `dsh --profile desktop`; uninstall with `dsh plugin --profile desktop remove @oakzhong/dsh-file-manager`.

> Requires Node.js 24.22.3+ and DSH 0.2.x. The package declares `dsh.bundle`, so installation adds it to the profile's bundle list automatically.

## What you can do

- **Browse workspaces**: switch workspaces from the dropdown, navigate with clickable breadcrumbs, and find files by name search.
- **Preview files**: open text files with UTF-8 / GBK encoding switching; binary files (images/PDF/archives) show a size hint.
- **Edit text**: switch a text file to Edit mode, change it and save — written straight to disk.
- **Manage files**: create files/folders, rename inline, and delete with confirmation (folders recursively).
- **Hidden files**: toggle whether `.`-prefixed files are shown (hidden by default).
- **Open in your file manager**: one click to open the workspace in Finder/Explorer, or reveal any item from its row.
- **Open in Terminal**: toolbar and row icons open the corresponding directory in the system terminal.

## Getting started

1. Open **File Manager** from the DSH left sidebar.
2. Pick a workspace, browse directories, click a file to preview.
3. Switch to Edit mode to change a file, then save.
4. Use the toolbar to create files/folders, and row icons to rename or delete.

> All operations stay within the registered workspace — files outside it are never touched.

## Browsing & finding

- **Switch workspace**: choose from the dropdown at the top.
- **Breadcrumbs**: click any level to jump, or use "Up" to go back.
- **Search**: fuzzy-filter files/folders in the current directory by name.
- **Hidden files**: check "Show hidden files" to see `.`-prefixed entries (hidden by default).
- The list shows name, size and modified time, with type icons; long directories scroll independently with a fixed header.
- `node_modules`, `.git` and similar irrelevant directories are skipped automatically.

## Preview & editing

- Click a text file to see its content; line and character counts show at the bottom. Switch to GBK if the encoding looks wrong.
- Switch to Edit mode to change text in a textarea; saving refreshes the list and preview.
- Binary files have no preview — only a size hint.

## File & folder operations

- **New folder**: create in the current directory with an input box.
- **New file**: create an empty file and enter Edit mode automatically (`.txt` appended if no extension).
- **Rename**: inline edit of the name, Enter to save / Esc to cancel.
- **Delete**: files and folders can be deleted with confirmation; folders are removed recursively and the root cannot be deleted.

## Open in your file manager

- The **Open in Finder / Explorer** toolbar button opens the current workspace root in your native file manager.
- The 📂 icon on each row reveals and selects that file/folder in the file manager (Finder on macOS, Explorer on Windows).
- Only available in Desktop deployments; on headless/CLI setups the button is disabled with a hint instead of failing silently.
- Paths are validated against the registered workspace and the desktop service before any native command runs.

## Open in Terminal

- The **Open in Terminal** toolbar button opens the current directory in the system terminal (Terminal.app on macOS, Command Prompt on Windows).
- The `>_` icon on a row opens that folder in the terminal; for a file it opens the containing folder.
- On unsupported platforms the button is disabled with a hint.

## Safety & limits

- All path operations are confined to the registered workspace root; out-of-bounds requests are rejected.
- Single file read/write is capped at 4MB.
- On macOS, workspaces under `~/Documents` may return EPERM due to system privacy protection (TCC); the plugin then prompts you to grant DSH access in "System Settings → Privacy & Security → Files and Folders".

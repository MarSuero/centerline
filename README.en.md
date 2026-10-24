# Centerline

[中文说明](README.md)

Centerline is an Obsidian plugin that provides Typora-style focus and typewriter modes for Markdown editors.

## Features

- **Focus Mode** dims non-active editor lines while keeping the cursor line clear.
  - Optionally keeps a configurable number of context lines around the cursor clear (0 clears everything but the cursor line).
- **Typewriter Mode** moves the cursor line to the vertical center or the upper third of the editor with smooth scrolling.
- **Zen Mode** is a persistent settings switch: enabling it turns on both modes at once, makes `F8` toggle them together, and suspends `F9`; disabling it restores everything.
- Works in both **Live Preview** and **Source Mode**.
- Focus Mode and Typewriter Mode are independent and can be enabled together.
- Modes are disabled after a plugin reload; optionally, "Remember mode state" restores the last state on load.
- Custom shortcuts support modifier keys, IME composition, macOS modifier display, conflict checks, persistence, and reset actions.
- Default shortcuts:
  - `F8`: Toggle Focus Mode; toggles both modes while Zen Mode is enabled
  - `F9`: Toggle Typewriter Mode; suspended while Zen Mode is enabled

Reading Mode is not modified.

## Installation

### Install from a Release

1. Download `main.js`, `manifest.json`, and `styles.css` from the matching GitHub Release.
2. Create this folder inside your vault:

   ```text
   <your-vault>/.obsidian/plugins/centerline/
   ```

3. Copy the three files into that folder.
4. Open **Settings > Community plugins** in Obsidian.
5. Enable **Centerline**.

### Manual installation

You can also download `main.js`, `manifest.json`, and `styles.css` individually from the matching GitHub Release and place them in the plugin folder above.

## Settings

Open **Settings > Community plugins > Centerline** to:

- Adjust how many context lines around the cursor stay clear (0 for cursor line only).
- Adjust Focus Mode opacity, or restore the default.
- Choose the Typewriter Mode cursor position (vertical center / upper third).
- Enable Zen Mode.
- Enable "Remember mode state".
- Change the Focus and Typewriter Mode shortcuts, and reset either or both.

The default Focus Mode opacity is `42%` and the default context line count is `2`. Saved values persist across plugin reloads.

## Commands

The command palette provides:

- Toggle Focus Mode
- Toggle Typewriter Mode
- Toggle Zen Mode

The plugin does not assign fixed command hotkeys and handles `F8` / `F9` itself. Do not bind these commands in Obsidian's own **Settings > Hotkeys** — both systems would react and each keypress would toggle twice.

## Development

The project follows the official Obsidian sample plugin layout and uses TypeScript with esbuild.

```bash
npm install
npm run build
npm run dev
npm test
```

The build generates `main.js`. Copy it together with `manifest.json` and `styles.css` into the vault plugin folder.

CodeMirror 6 extensions are registered through `registerEditorExtension`. Obsidian's CodeMirror packages remain external in the build to avoid loading a second CodeMirror instance.

## Known limitations

- The plugin only affects Markdown editor views.
- Visual results depend on the active theme and editor layout.
- Reading Mode is not changed.

## License

MIT License. See [LICENSE](LICENSE).

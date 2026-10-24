import { App, Platform, Plugin, WorkspaceLeaf } from "obsidian";
import { EditorView } from "@codemirror/view";
import { createEditorExtension, EditorModeHost, refreshModesEffect } from "./editor-extension";
import { ModeController } from "./mode-controller";
import {
  ShortcutManager,
  ShortcutAction,
  focusKeyAction
} from "./shortcuts";
import { DEFAULT_SETTINGS, normalizeSettings, CenterlineSettings } from "./settings";
import { CenterlineSettingTab } from "./settings-tab";

export default class CenterlinePlugin extends Plugin implements EditorModeHost {
  settings: CenterlineSettings = DEFAULT_SETTINGS;
  readonly focusMode: ModeController;
  readonly typewriterMode: ModeController;
  readonly editorViews = new Set<EditorView>();
  readonly shortcutManager: ShortcutManager;
  private focusRibbonIcon: HTMLElement | null = null;
  private typewriterRibbonIcon: HTMLElement | null = null;
  private zenRibbonIcon: HTMLElement | null = null;

  constructor(app: App, manifest: import("obsidian").PluginManifest) {
    super(app, manifest);
    const refresh = (): void => {
      this.refreshEditorViews();
      this.refreshRibbonIcons();
      this.persistModes();
    };
    this.focusMode = new ModeController(refresh);
    this.typewriterMode = new ModeController(refresh);
    this.shortcutManager = new ShortcutManager(
      this.settings,
      (action) => this.toggleMode(action),
      (action) => action === "typewriter" && this.settings.zenMode
    );
  }

  async onload(): Promise<void> {
    this.settings = normalizeSettings(
      (await this.loadData()) as Partial<CenterlineSettings> | null | undefined
    );
    this.shortcutManager.setSettings(this.settings);

    this.addCommand({
      id: "toggle-focus-mode",
      name: "切换专注模式",
      callback: () => this.focusMode.toggle()
    });

    this.addCommand({
      id: "toggle-typewriter-mode",
      name: "切换打字机模式",
      callback: () => this.typewriterMode.toggle()
    });

    this.addCommand({
      id: "toggle-zen-mode",
      name: "切换禅模式",
      callback: () => this.setZenMode(!this.settings.zenMode)
    });

    this.focusRibbonIcon = this.addRibbonIcon(
      "eye",
      "切换专注模式",
      () => this.focusMode.toggle()
    );
    this.typewriterRibbonIcon = this.addRibbonIcon(
      "align-vertical-justify-center",
      "切换打字机模式",
      () => this.typewriterMode.toggle()
    );
    this.zenRibbonIcon = this.addRibbonIcon(
      "moon",
      "切换禅模式",
      () => this.setZenMode(!this.settings.zenMode)
    );
    this.refreshRibbonIcons();

    this.registerEditorExtension(createEditorExtension(this));
    this.registerDomEvent(document, "keydown", this.shortcutManager.handleKeydown, {
      capture: true
    });

    this.registerEvent(
      this.app.workspace.on("file-open", () => {
        this.refreshEditorViews();
      })
    );
    this.registerEvent(
      this.app.workspace.on("active-leaf-change", (leaf) => {
        this.refreshEditorViews(leaf);
      })
    );

    this.addSettingTab(new CenterlineSettingTab(this.app, this));

    this.restoreModes();
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  get focusOpacity(): number {
    return this.settings.focusOpacity;
  }

  get focusContextLines(): number {
    return this.settings.focusContextLines;
  }

  get typewriterRatio(): number {
    return this.settings.typewriterPosition === "upper-third" ? 1 / 3 : 0.5;
  }

  get typewriterSpace(): string {
    const upperThird = this.settings.typewriterPosition === "upper-third";
    const vh = Platform.isMobile ? (upperThird ? 28 : 38) : upperThird ? 33.34 : 50;
    return `${vh}vh`;
  }

  registerEditorView(view: EditorView): void {
    this.editorViews.add(view);
  }

  unregisterEditorView(view: EditorView): void {
    this.editorViews.delete(view);
  }

  private toggleMode(action: ShortcutAction): void {
    if (action === "focus") {
      if (focusKeyAction(this.settings.zenMode) === "toggle-both") {
        this.toggleBothModes();
      } else {
        this.focusMode.toggle();
      }
    } else {
      this.typewriterMode.toggle();
    }
  }

  private toggleBothModes(): void {
    const enabled = !(this.focusMode.enabled && this.typewriterMode.enabled);
    this.focusMode.setEnabled(enabled);
    this.typewriterMode.setEnabled(enabled);
  }

  setZenMode(enabled: boolean): void {
    if (this.settings.zenMode === enabled) {
      return;
    }

    this.settings.zenMode = enabled;
    this.focusMode.setEnabled(enabled);
    this.typewriterMode.setEnabled(enabled);
    void this.saveSettings();
    this.refreshRibbonIcons();
  }

  persistModes(): void {
    if (!this.settings.rememberModes) {
      return;
    }

    this.settings.savedModes = {
      focus: this.focusMode.enabled,
      typewriter: this.typewriterMode.enabled
    };
    void this.saveSettings();
  }

  private restoreModes(): void {
    const saved = this.settings.savedModes;
    if (!this.settings.rememberModes || !saved) {
      return;
    }

    this.focusMode.setEnabled(saved.focus);
    this.typewriterMode.setEnabled(saved.typewriter);
  }

  private refreshRibbonIcons(): void {
    this.updateRibbonIcon(this.focusRibbonIcon, this.focusMode.enabled, "专注模式");
    this.updateRibbonIcon(
      this.typewriterRibbonIcon,
      this.typewriterMode.enabled,
      "打字机模式"
    );
    this.updateRibbonIcon(this.zenRibbonIcon, this.settings.zenMode, "禅模式");
  }

  private updateRibbonIcon(
    icon: HTMLElement | null,
    enabled: boolean,
    label: string
  ): void {
    if (!icon) {
      return;
    }

    icon.classList.toggle("is-active", enabled);
    icon.setAttribute("aria-pressed", String(enabled));
    icon.setAttribute("aria-label", `${label}：${enabled ? "已开启" : "已关闭"}`);
    icon.setAttribute("title", `${label}：${enabled ? "已开启" : "已关闭"}`);
  }

  refreshEditorViews(_leaf?: WorkspaceLeaf | null): void {
    for (const view of this.editorViews) {
      if (view.dom.isConnected) {
        view.dispatch({
          effects: refreshModesEffect.of(null)
        });
      }
    }
  }
}

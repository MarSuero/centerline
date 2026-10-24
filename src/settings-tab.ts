import {
  App,
  PluginSettingTab,
  Setting,
  SettingDefinitionItem,
  TextComponent
} from "obsidian";
import {
  ShortcutAction,
  ShortcutManager,
  formatShortcut,
  shortcutFromKeyboardEvent
} from "./shortcuts";
import {
  CenterlineSettings,
  DEFAULT_SETTINGS,
  FOCUS_CONTEXT_LINES_MAX,
  normalizeSettings,
  normalizeTypewriterPosition
} from "./settings";

export interface SettingsHost {
  settings: CenterlineSettings;
  shortcutManager: ShortcutManager;
  saveSettings(): Promise<void>;
  refreshEditorViews(): void;
  persistModes(): void;
  setZenMode(enabled: boolean): void;
}

class ShortcutInput {
  private composing = false;
  private readonly input: HTMLInputElement;

  constructor(
    text: TextComponent,
    private readonly currentShortcut: () => string,
    private readonly onShortcut: (shortcut: string, input: ShortcutInput) => void
  ) {
    this.input = text.inputEl;
    this.input.readOnly = true;
    this.input.addClass("centerline-shortcut-input");
    this.input.setAttribute("spellcheck", "false");
    this.input.setAttribute("autocomplete", "off");
    this.input.setAttribute("aria-label", "快捷键");
    this.refresh();

    this.input.addEventListener("compositionstart", this.onCompositionStart);
    this.input.addEventListener("compositionend", this.onCompositionEnd);
    this.input.addEventListener("keydown", this.onKeydown);
    this.input.addEventListener("focus", this.onFocus);
  }

  refresh(): void {
    this.input.value = formatShortcut(this.currentShortcut());
  }

  dispose(): void {
    this.input.removeEventListener("compositionstart", this.onCompositionStart);
    this.input.removeEventListener("compositionend", this.onCompositionEnd);
    this.input.removeEventListener("keydown", this.onKeydown);
    this.input.removeEventListener("focus", this.onFocus);
  }

  private onCompositionStart = (): void => {
    this.composing = true;
  };

  private onCompositionEnd = (): void => {
    this.composing = false;
  };

  private onFocus = (): void => {
    this.input.select();
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (this.composing || event.isComposing || event.key === "Process") {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.key === "Escape") {
      this.refresh();
      this.input.blur();
      return;
    }

    const shortcut = shortcutFromKeyboardEvent(event);
    if (shortcut) {
      this.onShortcut(shortcut, this);
    }
  };
}

export class CenterlineSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly host: SettingsHost
  ) {
    super(app, host as unknown as import("obsidian").Plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        type: "group",
        heading: "专注模式",
        items: [
          {
            name: "保持清晰的上下文行数",
            desc: "光标所在行上下各保持清晰的行数，0 表示仅当前行清晰（全屏淡化）。",
            control: {
              type: "slider",
              key: "focusContextLines",
              min: 0,
              max: FOCUS_CONTEXT_LINES_MAX,
              step: 1,
              defaultValue: DEFAULT_SETTINGS.focusContextLines,
              displayFormat: (value) =>
                value === 0 ? "仅当前行" : `上下各 ${value} 行`
            }
          },
          {
            name: "非当前行透明度",
            desc: "数值越低，非当前行越淡；默认值为 42%。",
            control: {
              type: "slider",
              key: "focusOpacity",
              min: 0.1,
              max: 0.9,
              step: 0.05,
              defaultValue: DEFAULT_SETTINGS.focusOpacity,
              displayFormat: (value) => `${Math.round(value * 100)}%`
            }
          },
          {
            name: "恢复默认透明度",
            desc: "将非当前行透明度恢复为 42%。",
            action: () => {
              void this.resetFocusOpacity();
            }
          },
          {
            name: "专注模式快捷键",
            desc: "按下快捷键录入组合键。默认快捷键为 F8；禅模式开启时 F8 同时切换两个模式。",
            render: (setting) => this.renderShortcutSetting(setting, "focus")
          }
        ]
      },
      {
        type: "group",
        heading: "打字机模式",
        items: [
          {
            name: "光标行位置",
            desc: "光标所在行停留在编辑区的垂直位置。",
            control: {
              type: "dropdown",
              key: "typewriterPosition",
              options: {
                center: "垂直居中",
                "upper-third": "偏上三分之一"
              },
              defaultValue: DEFAULT_SETTINGS.typewriterPosition
            }
          },
          {
            name: "打字机模式快捷键",
            desc: "按下快捷键录入组合键。默认快捷键为 F9；禅模式开启期间暂时失效。",
            render: (setting) => this.renderShortcutSetting(setting, "typewriter")
          }
        ]
      },
      {
        type: "group",
        heading: "禅模式",
        items: [
          {
            name: "启用禅模式",
            desc: "开启后立即同时启用专注与打字机模式，F8 变为同时切换两者，F9 暂时失效；关闭后全部恢复。",
            control: {
              type: "toggle",
              key: "zenMode",
              defaultValue: DEFAULT_SETTINGS.zenMode
            }
          }
        ]
      },
      {
        type: "group",
        heading: "通用",
        items: [
          {
            name: "记住模式状态",
            desc: "插件加载时恢复上次关闭时的专注、打字机和禅模式状态。",
            control: {
              type: "toggle",
              key: "rememberModes",
              defaultValue: DEFAULT_SETTINGS.rememberModes
            }
          }
        ]
      }
    ];
  }

  getControlValue(key: string): unknown {
    if (key === "focusOpacity") {
      return this.host.settings.focusOpacity;
    }

    if (key === "focusContextLines") {
      return this.host.settings.focusContextLines;
    }

    if (key === "typewriterPosition") {
      return this.host.settings.typewriterPosition;
    }

    if (key === "rememberModes") {
      return this.host.settings.rememberModes;
    }

    if (key === "zenMode") {
      return this.host.settings.zenMode;
    }

    return undefined;
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    if (key === "focusOpacity" && typeof value === "number") {
      this.host.settings.focusOpacity = normalizeSettings({
        ...this.host.settings,
        focusOpacity: value
      }).focusOpacity;
      this.host.refreshEditorViews();
      await this.host.saveSettings();
      return;
    }

    if (key === "focusContextLines" && typeof value === "number") {
      this.host.settings.focusContextLines = normalizeSettings({
        ...this.host.settings,
        focusContextLines: value
      }).focusContextLines;
      this.host.refreshEditorViews();
      await this.host.saveSettings();
      return;
    }

    if (key === "typewriterPosition" && typeof value === "string") {
      this.host.settings.typewriterPosition =
        normalizeTypewriterPosition(value);
      this.host.refreshEditorViews();
      await this.host.saveSettings();
      return;
    }

    if (key === "rememberModes" && typeof value === "boolean") {
      this.host.settings.rememberModes = value;
      if (value) {
        this.host.persistModes();
      } else {
        await this.host.saveSettings();
      }
      return;
    }

    if (key === "zenMode" && typeof value === "boolean") {
      this.host.setZenMode(value);
    }
  }

  private renderShortcutSetting(setting: Setting, action: ShortcutAction): () => void {
    let shortcutInput: ShortcutInput | null = null;

    setting.addText((text) => {
      shortcutInput = new ShortcutInput(
        text,
        () => this.shortcutForAction(action),
        (shortcut, input) => {
          if (this.host.shortcutManager.hasConflict(action, shortcut)) {
            this.host.shortcutManager.notifyConflict(action);
            input.refresh();
            return;
          }

          this.setShortcutForAction(action, shortcut);
          void this.host.saveSettings();
          this.update();
        }
      );
    });

    setting.addButton((button) =>
      button
        .setButtonText("恢复默认")
        .setTooltip("恢复此模式的默认快捷键")
        .onClick(async () => {
          this.setShortcutForAction(
            action,
            action === "focus"
              ? DEFAULT_SETTINGS.focusShortcut
              : DEFAULT_SETTINGS.typewriterShortcut
          );
          await this.host.saveSettings();
          this.update();
        })
    );

    return () => shortcutInput?.dispose();
  }

  private shortcutForAction(action: ShortcutAction): string {
    return action === "focus"
      ? this.host.settings.focusShortcut
      : this.host.settings.typewriterShortcut;
  }

  private setShortcutForAction(action: ShortcutAction, shortcut: string): void {
    if (action === "focus") {
      this.host.settings.focusShortcut = shortcut;
    } else {
      this.host.settings.typewriterShortcut = shortcut;
    }
  }

  private async resetFocusOpacity(): Promise<void> {
    this.host.settings.focusOpacity = DEFAULT_SETTINGS.focusOpacity;
    this.host.refreshEditorViews();
    await this.host.saveSettings();
    this.update();
  }

}

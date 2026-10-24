import { Notice, Platform } from "obsidian";
import {
  FocusKeyAction,
  focusKeyAction as focusKeyActionImpl,
  formatShortcut as formatShortcutCore,
  normalizeShortcut as normalizeShortcutCore,
  shortcutFromKeyboardEvent as shortcutFromKeyboardEventCore
} from "./shortcut-core";
import { CenterlineSettings } from "./settings";

export type ShortcutAction = "focus" | "typewriter";

export type { FocusKeyAction };

export function focusKeyAction(zenEnabled: boolean): FocusKeyAction {
  return focusKeyActionImpl(zenEnabled);
}

function isMacPlatform(): boolean {
  return Platform.isMacOS;
}

export function shortcutFromKeyboardEvent(event: KeyboardEvent): string | null {
  return shortcutFromKeyboardEventCore(event, isMacPlatform());
}

export function normalizeShortcut(shortcut: string): string {
  return normalizeShortcutCore(shortcut);
}

export function formatShortcut(shortcut: string): string {
  return formatShortcutCore(shortcut, isMacPlatform());
}

export function shortcutLabel(action: ShortcutAction): string {
  return action === "focus" ? "专注模式" : "打字机模式";
}

export class ShortcutManager {
  private settings: CenterlineSettings;

  constructor(
    settings: CenterlineSettings,
    private readonly onToggle: (action: ShortcutAction) => void,
    private readonly isActionBlocked: (action: ShortcutAction) => boolean = () =>
      false
  ) {
    this.settings = settings;
  }

  setSettings(settings: CenterlineSettings): void {
    this.settings = settings;
  }

  handleKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.key === "Process") {
      return;
    }

    if (
      event.target instanceof HTMLInputElement &&
      event.target.classList.contains("centerline-shortcut-input")
    ) {
      return;
    }

    const shortcut = shortcutFromKeyboardEvent(event);
    if (!shortcut) {
      return;
    }

    const normalized = normalizeShortcut(shortcut);
    const action = this.actionForShortcut(normalized);
    if (!action || this.isActionBlocked(action)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    this.onToggle(action);
  };

  actionForShortcut(shortcut: string): ShortcutAction | null {
    const normalized = normalizeShortcut(shortcut);

    if (normalizeShortcut(this.settings.focusShortcut) === normalized) {
      return "focus";
    }

    if (normalizeShortcut(this.settings.typewriterShortcut) === normalized) {
      return "typewriter";
    }

    return null;
  }

  hasConflict(action: ShortcutAction, shortcut: string): boolean {
    const otherShortcut =
      action === "focus" ? this.settings.typewriterShortcut : this.settings.focusShortcut;

    return normalizeShortcut(shortcut) === normalizeShortcut(otherShortcut);
  }

  notifyConflict(action: ShortcutAction): void {
    new Notice(`${shortcutLabel(action)}快捷键与另一模式冲突，未保存`);
  }
}

import { describe, expect, it } from "vitest";
import {
  focusKeyAction,
  formatShortcut,
  normalizeShortcut,
  shortcutFromKeyboardEvent
} from "../src/shortcut-core";

function keyEvent(overrides: Partial<KeyboardEvent>): KeyboardEvent {
  return {
    code: "",
    key: "",
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...overrides
  } as KeyboardEvent;
}

describe("focusKeyAction", () => {
  it("禅模式关闭时 F8 只切换专注模式", () => {
    expect(focusKeyAction(false)).toBe("toggle-focus");
  });

  it("禅模式开启时 F8 同时切换两个模式", () => {
    expect(focusKeyAction(true)).toBe("toggle-both");
  });
});

describe("normalizeShortcut", () => {
  it("保留单键", () => {
    expect(normalizeShortcut("F8")).toBe("F8");
  });

  it("把别名归一化", () => {
    expect(normalizeShortcut("Cmd+F8")).toBe("Mod+F8");
    expect(normalizeShortcut("Command+Shift+F9")).toBe("Mod+Shift+F9");
    expect(normalizeShortcut("Esc")).toBe("Escape");
    expect(normalizeShortcut("Option+K")).toBe("Alt+K");
    expect(normalizeShortcut("Control+K")).toBe("Ctrl+K");
  });

  it("按固定顺序重排修饰键", () => {
    expect(normalizeShortcut("Shift+Alt+F9")).toBe("Alt+Shift+F9");
    expect(normalizeShortcut("Shift+Mod+P")).toBe("Mod+Shift+P");
  });

  it("空串返回空串", () => {
    expect(normalizeShortcut("")).toBe("");
    expect(normalizeShortcut("   ")).toBe("");
  });
});

describe("formatShortcut", () => {
  it("非 macOS 原样返回归一化结果", () => {
    expect(formatShortcut("Mod+F8", false)).toBe("Mod+F8");
  });

  it("macOS 用符号显示修饰键", () => {
    expect(formatShortcut("Mod+Shift+F9", true)).toBe("⌘⇧F9");
    expect(formatShortcut("Ctrl+Alt+K", true)).toBe("⌃⌥K");
  });
});

describe("shortcutFromKeyboardEvent", () => {
  it("Windows/Linux 上 Ctrl 归一化为 Mod", () => {
    const event = keyEvent({ code: "KeyF", key: "f", ctrlKey: true });
    expect(shortcutFromKeyboardEvent(event, false)).toBe("Mod+F");
  });

  it("macOS 上 Cmd（metaKey）归一化为 Mod", () => {
    const event = keyEvent({ code: "KeyF", key: "f", metaKey: true });
    expect(shortcutFromKeyboardEvent(event, true)).toBe("Mod+F");
  });

  it("功能键直接取键名", () => {
    const event = keyEvent({ code: "F8", key: "F8" });
    expect(shortcutFromKeyboardEvent(event, false)).toBe("F8");
  });

  it("空格键记录为 Space", () => {
    const event = keyEvent({ code: "Space", key: " " });
    expect(shortcutFromKeyboardEvent(event, false)).toBe("Space");
  });

  it("单独按下修饰键不生成快捷键", () => {
    expect(shortcutFromKeyboardEvent(keyEvent({ key: "Shift" }), false)).toBeNull();
    expect(
      shortcutFromKeyboardEvent(keyEvent({ code: "ControlLeft", key: "Control" }), false)
    ).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/settings";

describe("normalizeSettings", () => {
  it("空数据返回默认值", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
  });

  it("保留合法的既有字段", () => {
    const settings = normalizeSettings({
      focusShortcut: "Ctrl+Shift+Z",
      typewriterShortcut: "F10",
      focusOpacity: 0.6
    });

    expect(settings.focusShortcut).toBe("Ctrl+Shift+Z");
    expect(settings.typewriterShortcut).toBe("F10");
    expect(settings.focusOpacity).toBe(0.6);
  });

  it("透明度夹在 0.1 到 0.9 之间", () => {
    expect(normalizeSettings({ focusOpacity: 0.05 }).focusOpacity).toBe(0.1);
    expect(normalizeSettings({ focusOpacity: 1.5 }).focusOpacity).toBe(0.9);
    expect(normalizeSettings({ focusOpacity: Number.NaN }).focusOpacity).toBe(
      DEFAULT_SETTINGS.focusOpacity
    );
  });

  it("上下文行数取整并夹在 0 到 5 之间", () => {
    expect(normalizeSettings({ focusContextLines: 2.7 }).focusContextLines).toBe(3);
    expect(normalizeSettings({ focusContextLines: -1 }).focusContextLines).toBe(0);
    expect(normalizeSettings({ focusContextLines: 9 }).focusContextLines).toBe(5);
    expect(
      normalizeSettings({ focusContextLines: Number.NaN }).focusContextLines
    ).toBe(DEFAULT_SETTINGS.focusContextLines);
  });

  it("打字机位置只接受两个预设值", () => {
    expect(normalizeSettings({ typewriterPosition: "upper-third" }).typewriterPosition).toBe(
      "upper-third"
    );
    expect(
      normalizeSettings({ typewriterPosition: "top" as never }).typewriterPosition
    ).toBe("center");
  });

  it("记住模式开关只接受布尔真值", () => {
    expect(normalizeSettings({ rememberModes: true }).rememberModes).toBe(true);
    expect(normalizeSettings({ rememberModes: false }).rememberModes).toBe(false);
    expect(normalizeSettings({ rememberModes: 1 as unknown as boolean }).rememberModes).toBe(
      false
    );
  });

  it("保存的模式状态需要字段完整", () => {
    expect(
      normalizeSettings({
        savedModes: { focus: true, typewriter: false }
      }).savedModes
    ).toEqual({ focus: true, typewriter: false });

    expect(
      normalizeSettings({ savedModes: { focus: true } as never }).savedModes
    ).toBeNull();
    expect(normalizeSettings({ savedModes: "zen" as never }).savedModes).toBeNull();
  });

  it("禅模式开关只接受布尔真值", () => {
    expect(normalizeSettings({ zenMode: true }).zenMode).toBe(true);
    expect(normalizeSettings({}).zenMode).toBe(false);
  });
});

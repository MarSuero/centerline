export type TypewriterPosition = "center" | "upper-third";

export interface SavedModes {
  focus: boolean;
  typewriter: boolean;
}

export interface CenterlineSettings {
  focusShortcut: string;
  typewriterShortcut: string;
  focusOpacity: number;
  focusContextLines: number;
  typewriterPosition: TypewriterPosition;
  zenMode: boolean;
  rememberModes: boolean;
  savedModes: SavedModes | null;
}

export const FOCUS_CONTEXT_LINES_MAX = 5;

export const DEFAULT_SETTINGS: CenterlineSettings = {
  focusShortcut: "F8",
  typewriterShortcut: "F9",
  focusOpacity: 0.42,
  focusContextLines: 2,
  typewriterPosition: "center",
  zenMode: false,
  rememberModes: false,
  savedModes: null
};

export function normalizeTypewriterPosition(
  value: unknown
): TypewriterPosition {
  return value === "upper-third" ? "upper-third" : "center";
}

export function normalizeSavedModes(value: unknown): SavedModes | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<SavedModes>;
  if (
    typeof candidate.focus !== "boolean" ||
    typeof candidate.typewriter !== "boolean"
  ) {
    return null;
  }

  return {
    focus: candidate.focus,
    typewriter: candidate.typewriter
  };
}

export function normalizeSettings(
  data: Partial<CenterlineSettings> | null | undefined
): CenterlineSettings {
  const focusOpacity =
    typeof data?.focusOpacity === "number" && Number.isFinite(data.focusOpacity)
      ? Math.min(0.9, Math.max(0.1, data.focusOpacity))
      : DEFAULT_SETTINGS.focusOpacity;

  const focusContextLines =
    typeof data?.focusContextLines === "number" &&
    Number.isFinite(data.focusContextLines)
      ? Math.min(
          FOCUS_CONTEXT_LINES_MAX,
          Math.max(0, Math.round(data.focusContextLines))
        )
      : DEFAULT_SETTINGS.focusContextLines;

  return {
    focusShortcut:
      typeof data?.focusShortcut === "string" && data.focusShortcut.length > 0
        ? data.focusShortcut
        : DEFAULT_SETTINGS.focusShortcut,
    typewriterShortcut:
      typeof data?.typewriterShortcut === "string" &&
      data.typewriterShortcut.length > 0
        ? data.typewriterShortcut
        : DEFAULT_SETTINGS.typewriterShortcut,
    focusOpacity,
    focusContextLines,
    typewriterPosition: normalizeTypewriterPosition(data?.typewriterPosition),
    zenMode: data?.zenMode === true,
    rememberModes: data?.rememberModes === true,
    savedModes: normalizeSavedModes(data?.savedModes)
  };
}

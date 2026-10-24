export type FocusKeyAction = "toggle-focus" | "toggle-both";

export function focusKeyAction(zenEnabled: boolean): FocusKeyAction {
  return zenEnabled ? "toggle-both" : "toggle-focus";
}

function keyNameFromEvent(event: KeyboardEvent): string | null {
  const code = event.code;
  const key = event.key;

  if (code.startsWith("Key")) {
    return code.slice(3).toUpperCase();
  }

  if (code.startsWith("Digit")) {
    return code.slice(5);
  }

  if (code.startsWith("Numpad")) {
    return code.slice(6);
  }

  if (key === " ") {
    return "Space";
  }

  if (key === "Esc") {
    return "Escape";
  }

  if (key.length === 1) {
    return key.toUpperCase();
  }

  return key || null;
}

function isModifierKey(key: string): boolean {
  return key === "Shift" || key === "Control" || key === "Alt" || key === "Meta";
}

function modifierNames(event: KeyboardEvent, mac: boolean): string[] {
  const modifiers: string[] = [];

  if (mac) {
    if (event.metaKey) {
      modifiers.push("Mod");
    }
    if (event.ctrlKey) {
      modifiers.push("Ctrl");
    }
  } else {
    if (event.ctrlKey) {
      modifiers.push("Mod");
    }
    if (event.metaKey) {
      modifiers.push("Meta");
    }
  }

  if (event.altKey) {
    modifiers.push("Alt");
  }

  if (event.shiftKey) {
    modifiers.push("Shift");
  }

  return modifiers;
}

export function shortcutFromKeyboardEvent(
  event: KeyboardEvent,
  mac: boolean
): string | null {
  const key = keyNameFromEvent(event);
  if (!key || isModifierKey(key)) {
    return null;
  }

  return [...modifierNames(event, mac), key].join("+");
}

function canonicalPart(part: string): string {
  const aliases: Record<string, string> = {
    Cmd: "Mod",
    Command: "Mod",
    Control: "Ctrl",
    Esc: "Escape",
    Option: "Alt"
  };

  return aliases[part] ?? part;
}

export function normalizeShortcut(shortcut: string): string {
  const parts = shortcut
    .split("+")
    .map((part) => canonicalPart(part.trim()))
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return "";
  }

  const key = parts[parts.length - 1];
  const modifiers = new Set(parts.slice(0, -1));
  const orderedModifiers = ["Mod", "Ctrl", "Alt", "Shift", "Meta"].filter((part) =>
    modifiers.has(part)
  );

  return [...orderedModifiers, key].join("+");
}

export function formatShortcut(shortcut: string, mac: boolean): string {
  const normalized = normalizeShortcut(shortcut);
  if (!mac) {
    return normalized;
  }

  const labels: Record<string, string> = {
    Mod: "⌘",
    Ctrl: "⌃",
    Alt: "⌥",
    Shift: "⇧",
    Meta: "⌘"
  };

  return normalized
    .split("+")
    .map((part) => labels[part] ?? part)
    .join("");
}

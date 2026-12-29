import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
const css = readFileSync(
  new URL("../src/app/globals.css", import.meta.url),
  "utf8",
);
function luminance(hex) {
  const [r, g, b] = hex
    .match(/[a-f0-9]{2}/gi)
    .map((h) => parseInt(h, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(a, b) {
  const [dark, light] = [a, b].map(luminance).sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}
const tokens = {};
for (const [mode, selector] of [
  ["light", ":root"],
  ["dark", ".dark"],
]) {
  const block = css.split(selector + " {")[1].split("}")[0];
  Object.assign(
    tokens,
    Object.fromEntries(
      [...block.matchAll(/--([\w-]+): (#[a-f0-9]{6});/g)].map(
        ([, key, color]) => [key, color],
      ),
    ),
  );
  const palette = { ...tokens };
  test(
    mode + " theme keeps key text and action pairs at WCAG AA contrast",
    () => {
      for (const [fg, bg] of [
        ["primary-foreground", "primary"],
        ["primary-foreground", "primary-hover"],
        ["accent-foreground", "accent"],
        ["foreground", "card"],
        ["foreground", "background"],
        ["muted-foreground", "card"],
        ["muted-foreground", "accent"],
        ["primary", "background"],
        ["primary", "card"],
        ["success", "accent"],
        ["destructive", "card"],
      ]) {
        expect(
          contrast(palette[fg], palette[bg]),
          fg + " on " + bg,
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
}

import { describe, expect, it, vi } from "vitest";
import type { App } from "obsidian";
import { resolveCaptureKey } from "./capture-key";

const fixture = (live: Record<string, unknown> = {}, saved: Record<string, unknown> = {}) => {
  const read = vi.fn(async (path: string) => {
    const id = path.split("/").at(-2)!;
    if (!(id in saved)) throw Error("Missing fixture");
    return JSON.stringify(saved[id]);
  });
  const app = { plugins: { getPlugin: (id: string) => live[id] }, vault: { configDir: ".obsidian", adapter: { read } } } as unknown as App;
  return { app, read };
};
describe("local capture credential routing", () => {
  it("prefers the configured Email Capture key on the current device", async () => {
    const { app, read } = fixture({"email-capture": {settings:{openaiApiKey:"fixture-email"}}, "fjg-task-manager": {resolveOpenAiApiKey:()=>"fixture-objective"}});
    expect(await resolveCaptureKey(app,"fixture-own")).toBe("fixture-email");
    expect(read).not.toHaveBeenCalled();
  });
  it("reads the saved Email Capture credential if that plugin is disabled", async () => {
    const { app, read } = fixture({}, {"email-capture": {openaiApiKey:"  fixture-email  "}});
    expect(await resolveCaptureKey(app, "")).toBe("fixture-email");
    expect(read).toHaveBeenCalledWith(".obsidian/plugins/email-capture/data.json");
  });
  it("honors the per-plugin choice to use its own credential", async () => {
    const { app, read } = fixture({"email-capture":{settings:{openaiApiKey:"fixture-email"}}});
    expect(await resolveCaptureKey(app, "fixture-own", false)).toBe("fixture-own");
    expect(read).not.toHaveBeenCalled();
  });
  it("honors clearing Email Capture and keeps fallback behavior", async () => {
    const { app } = fixture({"email-capture":{settings:{openaiApiKey:""}}, "fjg-task-manager":{resolveOpenAiApiKey:()=>"fixture-objective"}}, {"email-capture":{openaiApiKey:"fixture-old"}});
    expect(await resolveCaptureKey(app,"fixture-own")).toBe("fixture-own");
    expect(await resolveCaptureKey(app,"")).toBe("fixture-objective");
  });
  it("handles absent credentials without throwing or inventing a key", async () => {
    const { app } = fixture();
    expect(await resolveCaptureKey(app,"")).toBe("");
  });
});

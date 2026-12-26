import type { App } from "obsidian";

type CredentialPlugin = {
  settings?: { openaiApiKey?: unknown };
  resolveOpenAiApiKey?: () => string | Promise<string>;
};
type Registry = { getPlugin?: (id: string) => CredentialPlugin | undefined; plugins?: Record<string, CredentialPlugin> };

const clean = (value: unknown): string => typeof value === "string" ? value.trim() : "";

// Only resolve credentials on the same device and only from the named
// FJG capture and Objective Manager plugins. Never copy into a different
// vault, expose the key in the UI, log it, or write a second settings file.
export async function resolveCaptureKey(app: App, own = "", useEmail = true): Promise<string> {
  const registry = (app as unknown as { plugins?: Registry }).plugins;
  const get = (id: string) => registry?.getPlugin?.(id) ?? registry?.plugins?.[id];
  const read = async (id: string, field: string) => {
    try {
      const data = JSON.parse(await app.vault.adapter.read(`${app.vault.configDir}/plugins/${id}/data.json`));
      return clean(data?.[field]);
    } catch { return ""; }
  };
  if (useEmail) {
    const email = get("email-capture");
    // Respect an explicitly cleared setting on an enabled Email Capture.
    const shared = email?.settings
      ? clean(email.settings.openaiApiKey)
      : await read("email-capture", "openaiApiKey");
    if (shared) return shared;
  }
  if (clean(own)) return clean(own);
  const objective = get("fjg-task-manager");
  try {
    if (objective?.resolveOpenAiApiKey) {
      const key = clean(await objective.resolveOpenAiApiKey());
      if (key) return key;
    }
  } catch { /* try the local saved setting */ }
  return read("fjg-task-manager", "openAiApiKey");
}

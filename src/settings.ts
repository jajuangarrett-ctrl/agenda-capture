import { App, PluginSettingTab, Setting } from "obsidian";
import type AgendaCapturePlugin from "../main";

export interface AgendaCaptureSettings {
  openaiApiKey: string;
  useEmailCaptureKey: boolean;
  anthropicApiKey: string;
  vaultSubfolder: string;
  showAnotherAfterSave: boolean;
  openSavedFileAfterSave: boolean;
  lastUsedTeamMember: string;
  customAcronyms: string;
  agendaPublishEndpoint: string;
  agendaPublishToken: string;
}

export const DEFAULT_SETTINGS: AgendaCaptureSettings = {
  openaiApiKey: "",
  useEmailCaptureKey: true,
  anthropicApiKey: "",
  vaultSubfolder: "05 People/Agenda Items",
  showAnotherAfterSave: true,
  openSavedFileAfterSave: true,
  lastUsedTeamMember: "",
  customAcronyms: "CalWORKs, VPSS, FJG",
  agendaPublishEndpoint: "https://fjg-agenda-dashboard.netlify.app/api/agenda-data",
  agendaPublishToken: "",
};

export class AgendaCaptureSettingTab extends PluginSettingTab {
  plugin: AgendaCapturePlugin;

  constructor(app: App, plugin: AgendaCapturePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Agenda Capture" });

    new Setting(containerEl)
      .setName("Vault subfolder")
      .setDesc("Folder where per-team-member agenda files live (relative to vault root).")
      .addText((t) =>
        t
          .setPlaceholder("05 People/Agenda Items")
          .setValue(this.plugin.settings.vaultSubfolder)
          .onChange(async (v) => {
            this.plugin.settings.vaultSubfolder = v.trim() || DEFAULT_SETTINGS.vaultSubfolder;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Show another after save")
      .setDesc("After saving an item, immediately re-open the capture modal with the same team preselected.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.showAnotherAfterSave).onChange(async (v) => {
          this.plugin.settings.showAnotherAfterSave = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Open saved file after save")
      .setDesc("After saving an agenda item, open the exact team agenda file that was changed.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.openSavedFileAfterSave).onChange(async (v) => {
          this.plugin.settings.openSavedFileAfterSave = v;
          await this.plugin.saveSettings();
        })
      );

    containerEl.createEl("h3", { text: "Agenda Center publishing" });

    new Setting(containerEl)
      .setName("Publishing endpoint")
      .setDesc("Secure data-only endpoint used by the Publish Agenda Center command.")
      .addText((t) =>
        t
          .setPlaceholder(DEFAULT_SETTINGS.agendaPublishEndpoint)
          .setValue(this.plugin.settings.agendaPublishEndpoint)
          .onChange(async (v) => {
            this.plugin.settings.agendaPublishEndpoint =
              v.trim() || DEFAULT_SETTINGS.agendaPublishEndpoint;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Publishing token")
      .setDesc("Secret used only to authorize agenda data updates. It is never sent to an AI service.")
      .addText((t) => {
        t.inputEl.type = "password";
        t
          .setPlaceholder("Configured during installation")
          .setValue(this.plugin.settings.agendaPublishToken)
          .onChange(async (v) => {
            this.plugin.settings.agendaPublishToken = v.trim();
            await this.plugin.saveSettings();
          });
      });

    containerEl.createEl("h3", { text: "Voice transcription" });

    new Setting(containerEl)
      .setName("Use Email Capture OpenAI key")
      .setDesc("Use the saved Email Capture key on this device for Record and Talk to capture. If unavailable, use this plugin’s key or Objective Manager’s existing key.")
      .addToggle(t => t.setValue(this.plugin.settings.useEmailCaptureKey !== false)
        .onChange(async value => {
          this.plugin.settings.useEmailCaptureKey = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("OpenAI API key (local fallback)")
      .setDesc("Used by Whisper to transcribe voice captures. Stored locally in plugin data.")
      .addText((t) => {
        t.inputEl.type = "password";
        t
          .setPlaceholder("sk-...")
          .setValue(this.plugin.settings.openaiApiKey)
          .onChange(async (v) => {
            this.plugin.settings.openaiApiKey = v.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Anthropic API key")
      .setDesc("Used by Claude Haiku to clean up transcripts (fix grammar, preserve names).")
      .addText((t) => {
        t.inputEl.type = "password";
        t
          .setPlaceholder("sk-ant-...")
          .setValue(this.plugin.settings.anthropicApiKey)
          .onChange(async (v) => {
            this.plugin.settings.anthropicApiKey = v.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Custom acronyms")
      .setDesc("Comma-separated list of acronyms and proper nouns the cleanup pass should preserve verbatim.")
      .addText((t) =>
        t
          .setPlaceholder("CalWORKs, VPSS, FJG")
          .setValue(this.plugin.settings.customAcronyms)
          .onChange(async (v) => {
            this.plugin.settings.customAcronyms = v;
            await this.plugin.saveSettings();
          })
      );
  }
}

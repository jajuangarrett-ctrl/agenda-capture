import { mergeObjectiveAgendas } from "./objective-agendas";
import { openAgendaObjectiveInVcc } from "./open-in-vcc";
import { ItemView, Notice, Platform, setIcon, TFile, WorkspaceLeaf } from "obsidian";
import type AgendaCapturePlugin from "../main";
import { getAgendaKind, parseOpenAgendaTasks, type PublishedAgendaMember } from "./publishData";
import { loadRoster } from "./roster";
import { agendaMarkup, printAgendaInPlace, AGENDA_DOCUMENT_CSS } from './agenda-template';
import { editAgendaBlock } from './agenda-document';
import { buildAgendaPdf } from './agenda-pdf';
import { saveAgendaPdf } from './agenda-pdf-vault';

export const AGENDA_DASHBOARD_VIEW = "fjg-agenda-dashboard";

export class AgendaDashboardView extends ItemView {
  private agendas: PublishedAgendaMember[] = [];
  private selected = "";
  private query = "";
  private loading = false;
  private refreshAgain = false;
  private refreshMessage = "";
  private titles = new Map<string, string>();
  private meetingMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  constructor(leaf: WorkspaceLeaf, private readonly plugin: AgendaCapturePlugin) {
    super(leaf);
  }

  getViewType(): string { return AGENDA_DASHBOARD_VIEW; }
  getDisplayText(): string { return "Agenda Center"; }
  getIcon(): string { return "notebook-tabs"; }

  async onOpen(): Promise<void> {
    await this.refresh();
  }

  async refresh(manual = false): Promise<void> {
    if (this.loading) {
      this.refreshAgain = true;
      if (manual) new Notice("Agenda refresh is already in progress.");
      return;
    }
    this.loading = true;
    try {
      const roster = await loadRoster(this.app, this.plugin.settings.vaultSubfolder);
      const agendas: PublishedAgendaMember[] = [];
      for (const name of roster.members) {
        const path = `${this.plugin.settings.vaultSubfolder}/${name}.md`;
        const file = this.app.vault.getAbstractFileByPath(path);
        if (!(file instanceof TFile)) continue;
        const markdown = await this.app.vault.cachedRead(file);
        agendas.push({
          name,
          kind: getAgendaKind(name),
          fileName: file.name,
          modified: new Date(file.stat.mtime).toISOString(),
          shortHash: markdown,
          tasks: parseOpenAgendaTasks(markdown, name),
        });
      }
      const snapshotFile = this.app.vault.getAbstractFileByPath(`${this.plugin.settings.vaultSubfolder}/_objectives.json`);
      const snapshot = snapshotFile instanceof TFile ? JSON.parse(await this.app.vault.read(snapshotFile)) : {version:1,objectives:[]};
      this.agendas = mergeObjectiveAgendas(agendas, snapshot);
      if (!this.selected || !this.agendas.some((agenda) => agenda.name === this.selected)) {
        this.selected = this.agendas[0]?.name || "";
      }
      if (manual) {
        const tasks = this.agendas.flatMap(agenda => agenda.tasks);
        const objectives = tasks.filter(task => task.source === 'objective').length;
        const actions = tasks.filter(task => task.source === 'action').length;
        this.refreshMessage = `Refreshed ${this.agendas.length} agendas: ${tasks.length - objectives - actions} agenda topics, ${objectives} objectives and ${actions} actions. ${objectives === 0 ? 'To include an objective, enable Show on agendas in its People picker and save.' : ''}`.trim();
        new Notice(this.refreshMessage);
      }
      this.render();
    } catch (error) {
      this.refreshMessage = `Could not load agendas: ${error instanceof Error ? error.message : String(error)}`;
      new Notice(this.refreshMessage);
    } finally {
      this.loading = false;
      if (this.refreshAgain) {this.refreshAgain=false;void this.refresh();}
    }
  }

  render(): void {
    const root = this.containerEl.children[1] as HTMLElement;
    root.empty();
    root.addClass("fjg-agenda-dashboard");
    root.createEl('style', { text: AGENDA_DOCUMENT_CSS });
    this.renderHeader(root);

    const total = this.agendas.reduce((sum, agenda) => sum + agenda.tasks.length, 0);
    const summary = root.createDiv({ cls: "agenda-summary" });
    this.metric(summary, String(this.agendas.length), "Agendas");
    this.metric(summary, String(total), "Open items");
    this.metric(summary, String(this.agendas.filter((agenda) => agenda.tasks.length === 0).length), "Clear agendas");

    const workspace = root.createDiv({ cls: "agenda-workspace" });
    this.renderRail(workspace);
    this.renderAgenda(workspace);
  }

  private renderHeader(root: HTMLElement): void {
    const header = root.createDiv({ cls: "agenda-dashboard-header" });
    const copy = header.createDiv();
    copy.createEl("p", { text: "STUDENT SUPPORT SERVICES", cls: "agenda-eyebrow" });
    copy.createEl("h1", { text: "Agenda Center" });
    copy.createEl("p", { text: "Every active agenda, directly from your People folder.", cls: "agenda-lede" });
    const actions = header.createDiv({ cls: "agenda-header-actions" });
    const talk = actions.createEl("button", { text: "Talk to agendas", cls: "mod-cta agenda-talk-button" });
    const mic = talk.createSpan({ cls: "agenda-button-icon" });
    setIcon(mic, "mic");
    talk.addEventListener("click", () => this.plugin.openLiveAgenda(() => this.selected));
    const add = actions.createEl("button", { text: "Add agenda item" });
    add.addEventListener("click", () => this.plugin.openCaptureModal("", this.selected));
    const refresh = actions.createEl("button", { text: "Refresh" });
    refresh.addEventListener("click", async () => {
      refresh.disabled = true;
      refresh.setText("Refreshing…");
      try { await this.refresh(true); }
      finally { refresh.disabled = false; refresh.setText("Refresh"); }
    });
    if (this.refreshMessage) copy.createEl("p", { text: this.refreshMessage, cls: "agenda-refresh-status", attr: { role: "status", "aria-live": "polite" } });
  }

  private metric(parent: HTMLElement, value: string, label: string): void {
    const metric = parent.createDiv({ cls: "agenda-metric" });
    metric.createEl("strong", { text: value });
    metric.createEl("span", { text: label });
  }

  private renderRail(parent: HTMLElement): void {
    const rail = parent.createEl("aside", { cls: "agenda-rail" });
    rail.createEl("h2", { text: "All agendas" });
    const search = rail.createEl("input", {
      type: "search",
      placeholder: "Search agendas",
      attr: { "aria-label": "Search agendas" },
    });
    search.value = this.query;
    search.addEventListener("input", () => {
      this.query = search.value;
      this.render();
      const replacement = (this.containerEl.children[1] as HTMLElement).querySelector<HTMLInputElement>(".agenda-rail input");
      replacement?.focus();
      replacement?.setSelectionRange(this.query.length, this.query.length);
    });
    const list = rail.createDiv({ cls: "agenda-rail-list" });
    const query = this.query.trim().toLowerCase();
    for (const agenda of this.agendas.filter((candidate) => !query || candidate.name.toLowerCase().includes(query))) {
      const button = list.createEl("button", {
        cls: `agenda-rail-row${agenda.name === this.selected ? " is-active" : ""}`,
        attr: { "aria-current": String(agenda.name === this.selected) },
      });
      const labels = button.createSpan();
      labels.createSpan({ text: agenda.name, cls: "agenda-rail-name" });
      labels.createSpan({ text: agenda.kind, cls: "agenda-rail-kind" });
      button.createSpan({ text: String(agenda.tasks.length), cls: "agenda-count" });
      button.addEventListener("click", () => { this.selected = agenda.name; this.render(); });
    }
  }

  private renderAgenda(parent: HTMLElement): void {
    const panel = parent.createEl("main", { cls: "agenda-main" });
    const agenda = this.agendas.find((candidate) => candidate.name === this.selected);
    if (!agenda) {
      panel.createEl("p", { text: "No agendas are available yet.", cls: "agenda-empty" });
      return;
    }
    const heading = panel.createDiv({ cls: "agenda-panel-heading" });
    const copy = heading.createDiv({cls:'agenda-export-fields'});
    const titleLabel = copy.createEl('label', {text:'Agenda title'});
    const titleInput = titleLabel.createEl('input', {attr:{'aria-label':'Agenda title'}});
    const title = this.titles.get(agenda.name) || (agenda.name === 'SSS Team' ? 'Department Meeting Agenda' : `${agenda.name} Meeting Agenda`);
    titleInput.value = title;
    const dateLabel = copy.createEl('label', {text:'Meeting date'});
    const dateInput = dateLabel.createEl('input', {attr:{'aria-label':'Meeting date'}}); dateInput.value = this.meetingMonth;
    const actions = heading.createDiv({ cls: "agenda-panel-actions" });
    const mobile = Platform.isMobile || Platform.isMobileApp;
    const print = actions.createEl("button", { text: mobile ? "Save PDF" : "Print / Save PDF" });
    const printIcon = print.createSpan({ cls: "agenda-button-icon" });
    setIcon(printIcon, mobile ? "file-down" : "printer");
    const open = actions.createEl("button", { text: "Open source" });
    open.disabled = !agenda.fileName;
    open.addEventListener("click", () => void this.openSource(agenda));
    if (mobile) {
      const result = panel.createDiv({cls: 'agenda-pdf-result'});
      result.hidden = true;
      print.addEventListener('click', () => void this.exportPdf(agenda, print, result));
    } else {
      print.addEventListener('click', () => this.printAgenda(agenda));
    }

    const preview = panel.createDiv({cls:'agenda-document-preview'});
    const renderPreview = () => {
      preview.innerHTML = agendaMarkup(agenda, this.titles.get(agenda.name) || title, this.meetingMonth);
      const rows = preview.querySelectorAll<HTMLElement>('.ag-row');
      agenda.tasks.forEach((task, index) => {
        if (task.source === 'objective' || task.source === 'action') {
          const isAction=task.source==='action';
          const label = rows[index].createSpan({text:isAction?`Action · ${task.parentTitle || 'Parent objective'}`:'Objective', cls:'ag-objective-label'+(isAction?' ag-action-label':'')});
          label.setAttribute('title', isAction?'Included through this action’s People assignment':'Included through Show on agendas in Objective Manager');
          const open = rows[index].createEl('button', {text:isAction?'Open parent objective':'Open objective', cls:'ag-objective-open', attr:{'aria-label':isAction?`Open parent objective for action: ${task.title}`:`Open objective: ${task.title}`,title:'Open in Vault Control Center'}});
          open.onclick = () => {
            open.disabled=true;
            void openAgendaObjectiveInVcc(this.app,task).catch(error=>new Notice(error instanceof Error?error.message:String(error)))
              .finally(()=>open.disabled=false);
          };
          return;
        }
        const remove = rows[index].createEl('button', {cls:'ag-complete', attr:{'aria-label':`Mark complete: ${task.title}`,title:'Mark complete and remove from agenda'}});
        setIcon(remove, 'check');
        remove.onclick = () => void this.completeItem(agenda, task.sourceIndex).catch(error => new Notice(String(error)));
      });
    };
    titleInput.oninput = () => {this.titles.set(agenda.name,titleInput.value);renderPreview();};
    dateInput.oninput = () => {this.meetingMonth=dateInput.value;renderPreview();};
    renderPreview();
  }

  private async completeItem(agenda: PublishedAgendaMember, sourceIndex: number): Promise<void> {
    const path = `${this.plugin.settings.vaultSubfolder}/${agenda.fileName}`;
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) { new Notice("The source agenda file could not be found."); return; }
    await this.app.vault.process(file, (markdown) => {
      if (markdown !== agenda.shortHash) throw new Error('Agenda changed. Refresh before marking this item complete.');
      return editAgendaBlock(markdown, sourceIndex, 'complete');
    });
    new Notice("Agenda item marked complete and removed from the active agenda.");
    await this.refresh();
  }

  private async openSource(agenda: PublishedAgendaMember): Promise<void> {
    const path = `${this.plugin.settings.vaultSubfolder}/${agenda.fileName}`;
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof TFile) await this.app.workspace.getLeaf("tab").openFile(file);
  }

  private async exportPdf(agenda: PublishedAgendaMember, button: HTMLButtonElement, result: HTMLElement): Promise<void> {
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    result.hidden = false;
    result.empty();
    const status = result.createEl('p', {text: 'Creating PDF…', attr: {role: 'status'}});
    const title = this.titles.get(agenda.name) || (agenda.name === 'SSS Team' ? 'Department Meeting Agenda' : `${agenda.name} Meeting Agenda`);
    const date = this.meetingMonth;
    const agendaFolder = this.plugin.settings.vaultSubfolder;
    try {
      const bytes = await buildAgendaPdf(button.ownerDocument, agenda, title, date);
      const file = await saveAgendaPdf(this.app.vault, agendaFolder, title, date, bytes);
      status.setText(`Saved: ${file.path}`);
      const actions = result.createDiv({cls: 'agenda-panel-actions'});
      actions.createEl('button', {text: 'Open PDF'}).onclick = () => {
        void this.app.workspace.getLeaf('tab').openFile(file).catch(() => new Notice(`PDF saved. Open it from ${file.path}.`));
      };
      try {
        const nav = button.ownerDocument.defaultView?.navigator;
        const options = {files: [new File([bytes], file.name, {type: 'application/pdf'})]};
        if (nav && typeof nav.share === 'function' && nav.canShare?.(options)) {
          actions.createEl('button', {text: 'Share / Print'}).onclick = () => {
            void nav.share(options).catch(error => {
              if (error?.name !== 'AbortError') new Notice('The share sheet could not open. Your PDF is saved.');
            });
          };
        }
      } catch { /* The saved PDF is available even without file sharing. */ }
    } catch (error) {
      status.setText(`Could not save the PDF: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }

  private printAgenda(agenda: PublishedAgendaMember): void {
    const title = this.titles.get(agenda.name) || (agenda.name === 'SSS Team' ? 'Department Meeting Agenda' : `${agenda.name} Meeting Agenda`);
    if (!printAgendaInPlace(this.containerEl.doc, this.containerEl.win, agenda, title, this.meetingMonth)) {
      new Notice("This device could not open its print dialog. Try again after restarting Obsidian.");
    }
  }
}

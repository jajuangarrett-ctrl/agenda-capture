import { TFile, type App, type WorkspaceLeaf } from 'obsidian';
import type { PublishedAgendaTask } from './publishData';

type VccBridge = {
  open?: () => Promise<WorkspaceLeaf|null>;
  previewFromNavigator?: (leaf:WorkspaceLeaf,file:TFile)=>Promise<boolean>;
  preview?: (leaf:WorkspaceLeaf,file:TFile)=>Promise<boolean>;
};
type ObjectiveService = {getById?:(id:string)=>{taskFile:TFile;record:{task_id:string;subtasks?:{id:string}[]}}};
type PluginRegistry = {getPlugin?:(id:string)=>unknown};

export async function openAgendaObjectiveInVcc(app:App,task:PublishedAgendaTask):Promise<void> {
  if(task.source!=='objective'&&task.source!=='action')throw new Error('This is not an Objective Manager entry.');
  const registry=(app as App & {plugins?:PluginRegistry}).plugins;
  const vcc=registry?.getPlugin?.('vault-control-center') as {companionBridge?:VccBridge}|undefined;
  const bridge=vcc?.companionBridge;
  const preview=bridge?.previewFromNavigator || bridge?.preview;
  if(!bridge?.open || !preview)throw new Error('Enable or update Vault Control Center to open this objective in its reader.');
  const objective=registry?.getPlugin?.('fjg-task-manager') as {workspaceService?:ObjectiveService}|undefined;
  let file=app.vault.getAbstractFileByPath(task.objectivePath || '');
  // Stable IDs let a moved objective resolve to the verified current file.
  if(task.objectiveId && objective?.workspaceService?.getById) {
    const live=objective.workspaceService.getById(task.objectiveId);
    if(live.record.task_id!==task.objectiveId ||
      (task.source==='action'&&!live.record.subtasks?.some(action=>action.id===task.actionId)))
      throw new Error('That objective or action changed. Refresh Objective Manager, then Agenda Center.');
    file=live.taskFile;
  }
  if(!(file instanceof TFile)||app.vault.getAbstractFileByPath(file.path)!==file)
    throw new Error('Objective note not found. Refresh Objective Manager, then Agenda Center.');
  const leaf=await bridge.open();
  if(!leaf||app.vault.getAbstractFileByPath(file.path)!==file||!await preview.call(bridge,leaf,file))
    throw new Error('Could not open this objective in Vault Control Center. Refresh and try again.');
}

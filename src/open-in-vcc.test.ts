import { expect, it, vi } from 'vitest';
import { TFile, type App } from 'obsidian';
import { openAgendaObjectiveInVcc } from './open-in-vcc';
import type { PublishedAgendaTask } from './publishData';

function data() {
  const file = Object.assign(Object.create(TFile.prototype), {path:'08 Tasks/Current.md'}) as TFile;
  const leaf = {id:'vcc'};
  const previewFromNavigator=vi.fn(async()=>true);
  const open=vi.fn(async()=>leaf);
  const getLeaf=vi.fn();
  const service={getById:vi.fn(()=>({taskFile:file,record:{task_id:'objective-id',subtasks:[{id:'action-id'}]}}))};
  const pluginMap:Record<string,unknown>={'vault-control-center':{companionBridge:{open,previewFromNavigator}},'fjg-task-manager':{workspaceService:service}};
  const app={vault:{getAbstractFileByPath:(path:string)=>path===file.path?file:null},workspace:{getLeaf},plugins:{getPlugin:(id:string)=>pluginMap[id]}} as unknown as App;
  const task:PublishedAgendaTask={key:'action',title:'Follow-up',category:'Actions',priority:'',sourceIndex:-1,source:'action',objectiveId:'objective-id',actionId:'action-id',objectivePath:'08 Tasks/Old.md',parentTitle:'Parent'};
  return {file,leaf,app,task,service,open,previewFromNavigator,getLeaf,pluginMap};
}
it('opens the live moved objective in the existing VCC reader without native-tab navigation', async()=>{
  const f=data();await openAgendaObjectiveInVcc(f.app,f.task);
  expect(f.open).toHaveBeenCalledTimes(1);
  expect(f.previewFromNavigator).toHaveBeenCalledWith(f.leaf,f.file);
  expect(f.getLeaf).not.toHaveBeenCalled();
  await openAgendaObjectiveInVcc(f.app,{...f.task,source:'objective',actionId:undefined});
  expect(f.previewFromNavigator).toHaveBeenCalledTimes(2);
});
it('does not open a wrong parent or stale action, or fall back to a native tab without VCC',async()=>{
  const f=data();await expect(openAgendaObjectiveInVcc(f.app,{...f.task,actionId:'missing'})).rejects.toThrow(/changed/);
  expect(f.open).not.toHaveBeenCalled();
  delete f.pluginMap['vault-control-center'];
  await expect(openAgendaObjectiveInVcc(f.app,f.task)).rejects.toThrow(/Vault Control Center/);
  expect(f.getLeaf).not.toHaveBeenCalled();
});

import { describe, it, expect } from 'vitest';
import { agendaMarkup } from './agenda-template';
import { mergeObjectiveAgendas } from './objective-agendas';
import { parseOpenAgendaTasks, type PublishedAgendaMember } from './publishData';
const roster = (): PublishedAgendaMember[] => [{name:'Alex Lee',kind:'Person',fileName:'Alex Lee.md',modified:'',shortHash:'original',tasks:parseOpenAgendaTasks('- [ ] Ordinary topic\n- [x] Discussed topic','Alex Lee')}];
const objective = {id:'stable-1',title:'Selected objective',people:[' Alex  Lee ', 'New Employee'],status:'do-first',path:'08 Tasks/Inbox/Tasks/Selected/task.md'};
describe('Native Agenda Center objective integration', () => {
 it('merges selected objectives alongside original Markdown and creates missing person agendas', () => {
  const original = roster(); const merged = mergeObjectiveAgendas(original,{version:1,objectives:[objective]});
  expect(merged[0].tasks.map(task => task.title)).toEqual(['Ordinary topic','Selected objective']);
  expect(merged[0].shortHash).toBe('original'); expect(original[0].tasks).toHaveLength(1);
  const print = agendaMarkup(merged[0], 'Meeting', 'October 2026');
  expect(print).toContain('Ordinary topic'); expect(print).toContain('Selected objective');
  expect(merged[1].name).toBe('New Employee'); expect(merged[1].fileName).toBe('');
  expect(merged[0].tasks[1]).toMatchObject({source:'objective',sourceIndex:-1,objectivePath:objective.path});
 });
 it('repeated refresh deduplicates and completed, archived or deselected snapshots remove only objectives', () => {
  const selected = {version:1,objectives:[objective,objective]}; const merged = mergeObjectiveAgendas(roster(), selected);
  expect(mergeObjectiveAgendas(merged, selected)[0].tasks).toHaveLength(2);
  for (const objectives of [[],[{...objective,status:'completed'}],[{...objective,status:'archived'}]]) expect(mergeObjectiveAgendas(merged,{version:1,objectives})[0].tasks.map(task=>task.title)).toEqual(['Ordinary topic']);
 });
 it('rejects malformed snapshots before touching prior agendas', () => {
  const original = roster(); const before=JSON.stringify(original);
  expect(()=>mergeObjectiveAgendas(original,{version:1,objectives:[{...objective,people:null}]})).toThrow();
  expect(()=>mergeObjectiveAgendas(original,{version:2,objectives:[]})).toThrow();
  expect(JSON.stringify(original)).toBe(before);
 });
});

describe('Assigned action agenda entries',()=>{
 const action={id:'same-action',parentId:'parent-one',parentTitle:'Parent objective',title:'Prepare follow-up',people:[' Alex  Lee ','Action Only'],status:'waiting',path:'08 Tasks/Parent/Parent - Objective.md'};
 it('adds action rows independently with stable parent and action IDs, not duplicate objectives',()=>{
   const snapshot={version:1,objectives:[objective],actions:[action,action,{...action,parentId:'parent-two',path:'08 Tasks/Other.md'}]};
   const merged=mergeObjectiveAgendas(roster(),snapshot);
   const alex=merged.find(a=>a.name==='Alex Lee')!;
   expect(alex.tasks.filter(t=>t.source==='action')).toHaveLength(2);
   expect(alex.tasks.find(t=>t.source==='action')).toMatchObject({title:action.title,source:'action',actionId:action.id,objectiveId:action.parentId,parentTitle:action.parentTitle,objectivePath:action.path,sourceIndex:-1});
   expect(merged.find(a=>a.name==='Action Only')?.tasks).toHaveLength(2);
   expect(mergeObjectiveAgendas(merged,snapshot).find(a=>a.name==='Alex Lee')?.tasks).toHaveLength(alex.tasks.length);
   expect(mergeObjectiveAgendas(merged,{version:1,objectives:[objective],actions:[{...action,status:'completed'},{...action,status:'archived'}]}).find(a=>a.name==='Alex Lee')?.tasks.some(t=>t.source==='action')).toBe(false);
 });
 it('retains backwards compatible v1 snapshots and rejects malformed action exports',()=>{
   expect(mergeObjectiveAgendas(roster(),{version:1,objectives:[objective]}).flatMap(a=>a.tasks).some(t=>t.source==='action')).toBe(false);
   expect(()=>mergeObjectiveAgendas(roster(),{version:1,objectives:[],actions:[{...action,parentId:''}]})).toThrow();
   expect(()=>mergeObjectiveAgendas(roster(),{version:1,objectives:[],actions:[{...action,path:'../not-in-vault.md'}]})).toThrow();
 });
});

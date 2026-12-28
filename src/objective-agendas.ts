import type { PublishedAgendaMember, PublishedAgendaTask } from './publishData';

interface ObjectiveEntry {
  id: string; title: string; people: string[]; status: string; priority?: string; path: string;
}
interface ActionEntry extends ObjectiveEntry {
  parentId: string; parentTitle: string;
}
interface ObjectiveSnapshot {
  version: 1;
  objectives: ObjectiveEntry[];
  actions?: ActionEntry[];
}
const personKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
function valid(entry: ObjectiveEntry): boolean {
  return !!entry && typeof entry.id === 'string' && !!entry.id && typeof entry.title === 'string' &&
    Array.isArray(entry.people) && entry.people.every(name => typeof name === 'string') &&
    typeof entry.status === 'string' && typeof entry.path === 'string' && !!entry.path &&
    !entry.path.startsWith('/') && !/^[a-z]:|[\\\x00-\x1f]/i.test(entry.path) &&
    !entry.path.split('/').some(part => !part || part === '..' || part === '.');
}
export function mergeObjectiveAgendas(roster: PublishedAgendaMember[], value: unknown): PublishedAgendaMember[] {
  const snapshot = value as ObjectiveSnapshot;
  if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.objectives) ||
    (snapshot.actions !== undefined && !Array.isArray(snapshot.actions)))
    throw new Error('Invalid Objective Manager snapshot. Refresh Objective Manager and try again.');
  for (const objective of snapshot.objectives) if (!valid(objective))
    throw new Error('Invalid objective entry. The previous agendas have been kept.');
  for (const action of snapshot.actions || []) if (!valid(action) || typeof action.parentId !== 'string' ||
    !action.parentId || typeof action.parentTitle !== 'string')
    throw new Error('Invalid action entry. The previous agendas have been kept.');
  const result = roster.map(member => ({...member, tasks:member.tasks.filter(task => task.source !== 'objective' && task.source !== 'action')}));
  const people = new Map(result.map(member => [personKey(member.name),member]));
  const append=(entry:ObjectiveEntry, make:(person:string)=>PublishedAgendaTask)=>{
    if (entry.status === 'completed' || entry.status === 'archived') return;
    for (const name of entry.people) {
      const key=personKey(name);if(!key)continue;
      let member=people.get(key);
      if(!member){member={name:name.trim(),kind:'Person',fileName:'',modified:'',shortHash:'',tasks:[]};people.set(key,member);result.push(member);}
      const task=make(key);if(!member.tasks.some(item=>item.key===task.key))member.tasks.push(task);
    }
  };
  for(const objective of snapshot.objectives) append(objective,key=>({
    key:`objective-${objective.id}-${encodeURIComponent(key)}`,title:objective.title,
    priority:objective.priority==='high'?'High impact':'',category:'Objectives',sourceIndex:-1,
    source:'objective',objectivePath:objective.path,objectiveId:objective.id
  }));
  for(const action of snapshot.actions || []) append(action,key=>({
    key:`action-${encodeURIComponent(JSON.stringify([action.parentId,action.id,key]))}`,title:action.title,
    priority:'',category:'Actions',sourceIndex:-1,source:'action',objectivePath:action.path,
    objectiveId:action.parentId,actionId:action.id,parentTitle:action.parentTitle
  }));
  return result;
}

// Run only in the isolated Obsidian fixture using obsidian eval. No vault writes.
(async () => {
  if (app.vault.getName() !== 'obsidian-books-test') throw Error('Fixture only');
  const plugin = app.plugins.getPlugin('agenda-capture');
  await plugin.activateDashboard();
  const view = app.workspace.getLeavesOfType('fjg-agenda-dashboard')[0].view;
  const original = {agendas:view.agendas,selected:view.selected,query:view.query,refreshMessage:view.refreshMessage};
  const body = document.body, classes = body.className;
  const check=(condition,message)=>{if(!condition)throw Error(message)};
  const rgb = value => value.match(/[\d.]+/g)?.slice(0,3).map(Number);
  const lum = arr => arr.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const contrast=(fg,bg)=>{const a=lum(rgb(fg)),b=lum(rgb(bg));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  const task=(key,title,source)=>({key,title,priority:'',category:'',sourceIndex:0,source,objectiveId:'qa',actionId:'qa-action',parentTitle:'Example parent'});
  try {
    view.agendas=[{name:'QA Person',kind:'Person',fileName:'QA Person.md',modified:'',shortHash:'',tasks:[task('obj','Sample objective','objective'),task('action','Sample assigned action','action'),task('plain','Sample note'),task('slide','[Slide deck](https://example.com/slides)')]},{name:'QA Team',kind:'Team',fileName:'QA Team.md',modified:'',shortHash:'',tasks:[]}];
    view.selected='QA Person';view.query='';view.refreshMessage='Refresh complete';view.render();
    const root=view.containerEl.querySelector('.fjg-agenda-dashboard');
    const q=s=>{const el=root.querySelector(s);check(el,'Missing '+s);return el};
    const selectors=[
      ['.agenda-metric strong','.fjg-agenda-dashboard'],['.agenda-metric span','.fjg-agenda-dashboard'],
      ['.agenda-rail h2','.agenda-rail'],['.agenda-rail-name','.agenda-rail-row'],['.agenda-rail-kind','.agenda-rail-row'],
      ['.agenda-rail-row:not(.is-active) .agenda-rail-kind','.agenda-rail-row:not(.is-active)'],
      ['.agenda-count','.agenda-count'],['.agenda-rail input','.agenda-rail input'],['.agenda-export-fields label','.agenda-panel-heading'],
      ['.agenda-export-fields input','.agenda-export-fields input'],['.agenda-panel-actions button','.agenda-panel-actions button'],
      ['.agenda-talk-button','.agenda-talk-button'],['.agenda-refresh-status','.agenda-dashboard-header'],
      ['.ag-title','.ag-banner'],['.ag-date','.ag-banner'],['.ag-section','.ag-sheet'],['.ag-number','.ag-number'],
      ['.ag-row-text','.ag-row'],['.ag-action-label','.ag-row'],['.ag-objective-open','.ag-objective-open'],
      ['.ag-footer','.ag-sheet'],['.ag-slides','.ag-slides'],['.ag-complete','.ag-complete']
    ];
    const results=[];
    for(const [label,theme,vcc] of [['VCC navy','theme-light','dark'],['Native dark','theme-dark',null],['Native light','theme-light',null],['VCC light overriding native dark','theme-dark','light']]){
      body.classList.remove('theme-dark','theme-light','fjg-vcc-shell-enabled','fjg-vcc-theme-dark','fjg-vcc-theme-light');
      body.classList.add(theme);
      if(vcc)body.classList.add('fjg-vcc-shell-enabled','fjg-vcc-theme-'+vcc);
      const fg=e=>getComputedStyle(e).color,bg=e=>getComputedStyle(e).backgroundColor;
      const pair=selectors.map(([f,b])=>({selector:f,ratio:contrast(fg(q(f)),bg(b==='.fjg-agenda-dashboard'?root:q(b)))}));
      const placeholder=contrast(getComputedStyle(q('.agenda-rail input'),'::placeholder').color,bg(q('.agenda-rail input')));
      pair.push({selector:'Search placeholder',ratio:placeholder});
      const failures=pair.filter(x=>!Number.isFinite(x.ratio)||x.ratio<4.5);
      check(!failures.length,label+' '+JSON.stringify(failures));
      check(bg(q('.ag-sheet'))==='rgb(255, 255, 255)',label+' paper not white');
      results.push({label,minRatio:Math.min(...pair.map(x=>x.ratio)).toFixed(2),pairs:pair.length});
      // Clear agenda message also readable.
      q('.agenda-rail-row:not(.is-active)').click();
      check(contrast(fg(q('.ag-body p')),bg(q('.ag-sheet')))>=4.5,'Clear agenda text contrast');
      q('.agenda-rail-row:not(.is-active)').click();
    }
    return JSON.stringify({pass:true,results});
  } finally {body.className=classes;Object.assign(view,original);view.render();}
})().catch(e=>'FAIL '+e.stack);

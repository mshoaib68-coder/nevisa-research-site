
(() => {
  const find = id => document.getElementById(id);
  const paperList = find('papers'), selector = find('author'), query = find('paper-q');
  const tabs = [...find('topics').querySelectorAll('button')];
  const guides = [...paperList.querySelectorAll('.focus')];
  // Show only the general introduction when all of its suggested papers belong to the current view.
  function sync() {
    for (const guide of guides) guide.hidden = !!query.value.trim() || selector.value !== 'all';
  }
  function reflect() {
    sync();
    const chosen = tabs.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.topic;
    const route = query.value.trim() || !['all','both'].includes(selector.value) ? 'papers'
      : selector.value==='both' ? (chosen==='all'?'shared':'papers')
      : chosen==='all' ? 'papers' : 'subject-'+chosen;
    if(location.hash!=='#'+route) history.replaceState(history.state,'','#'+route);
  }
  let navigating = false;
  function route(){
    const hash=location.hash.slice(1);
    const button=tabs.find(b=>hash==='subject-'+b.dataset.topic);
    if (hash==='shared' || button || hash==='papers'){
      navigating=true;
      find('paper-clear').click();
      if(button) button.click();
      if(hash==='shared'){
        selector.value='both';
        selector.dispatchEvent(new Event('change'));
      }
      navigating=false;
      paperList.scrollIntoView({block:'start'});
      (button || (hash==='shared' ? selector : query)).focus({preventScroll:true});
    }
    sync();
  }
  const onChange = () => { if(!navigating) reflect(); };
  tabs.forEach(b=>b.addEventListener('click',onChange));
  query.addEventListener('input',onChange);
  selector.addEventListener('change',onChange);
  paperList.querySelectorAll('[data-reset]').forEach(b=>b.addEventListener('click',onChange));
  // A repeat click on the active jump does not emit hashchange.
  document.querySelectorAll('.researcher .jump,.researcher .joint').forEach(a=>a.addEventListener('click',evt=>{
    if(!evt.ctrlKey&&!evt.metaKey&&!evt.shiftKey&&!evt.altKey&&a.hash===location.hash){
      evt.preventDefault();route();
    }
  }));
  addEventListener('hashchange',route);
  addEventListener('pageshow',sync);
  route();
})();

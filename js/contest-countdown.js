(() => {
  const root=document.getElementById('competition-start');
  if (!root) return;
  const start=Date.parse(root.dataset.start);
  if (!Number.isFinite(start)) return;
  const date=document.getElementById('competition-start-date');
  const label=document.getElementById('countdown-label');
  const duration=(now)=>Math.max(0,Math.ceil((start-now)/1000));
  const format=new Intl.DateTimeFormat('en-US',{timeZone:root.dataset.zone,weekday:'long',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
  date.dateTime=new Date(start).toISOString();
  date.textContent=format.format(new Date(start))+' '+root.dataset.zoneLabel;
  const units=['days','hours','minutes','seconds'].map(u=>root.querySelector('[data-unit="'+u+'"]'));
  let timer;
  function tick(){
    const remaining=duration(Date.now());
    const nums=[Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60];
    nums.forEach((n,i)=>units[i].textContent=String(n).padStart(2,'0'));
    if(remaining===0){
      label.textContent='Scheduled start reached';
      clearInterval(timer);
    }
  }
  timer=setInterval(tick,250);
  tick();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
})();

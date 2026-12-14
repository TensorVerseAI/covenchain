/* Covenchain identity is one server-backed preference across the site.
   Only the numeric preset is stored. Neither CSS nor URLs come from members. */
(() => {
  const sheets=[
    [1280,1280,64,64,128,118,[
      [1,"Trail pup"],[2,"Tiny shiba"],[3,"Anubis"],[4,"Pink gorilla"],[5,"Chameleon"],[6,"Grinning cat"],
      [7,"Emerald goblin"],[8,"Mint frog"],[12,"Alien"],[13,"Red wolf"],[14,"Jester cat"],[17,"Capybara"],
      [18,"Midnight cat"],[22,"Long dog"],[27,"Avocado"],[29,"Forest ape"],[31,"Turtle"],[40,"Pomeranian"],
      [41,"Blue bear"],[50,"Straw hat"],[59,"Winter pup"],[62,"Pilot"],[71,"Ghost"],[74,"Viking"]
    ]],
    [1164,1280,100,161.5,107.05,84,[
      [2,"Ginger kitten"],[5,"Corn"],[6,"Gold cat"],[12,"Blue planet"],[16,"Pink cap"],[17,"Cream kitten"],
      [18,"Hedgehog"],[20,"Gold medallion"],[21,"Cat crew"],[22,"Cyber husky"],[23,"Infinity"],[24,"Space kitten"],
      [25,"Galaxy ghost"],[27,"Neon star"],[28,"Hamster"],[29,"Detective"],[32,"Pixel cat"],[34,"Hippo"],
      [35,"Sun cat"],[43,"Builder cat"],[45,"Dinosaur"],[54,"Piglet"],[59,"Sombrero"],[89,"Cool cat"]
    ]]
  ];
  const faces=sheets.flatMap(([w,h,x,y,pitch,d,tiles],sheet)=>tiles.map(([cell,name])=>({
    name,sheet,
    size:(100*w/d)+"% "+(100*h/d)+"%",
    pos:(100*(x+cell%10*pitch-d/2)/(w-d))+"% "+(100*(y+Math.floor(cell/10)*pitch-d/2)/(h-d))+"%"
  })));
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  };
  function icon(id){
    const i=Number.isInteger(id)&&faces[id]?id:0;
    const f=faces[i], item=node("span","cc-face cc-face-"+f.sheet);
    item.dataset.coin=i;
    item.setAttribute("aria-hidden","true");
    item.style.backgroundSize=f.size;
    item.style.backgroundPosition=f.pos;
    return item;
  }
  function close(){
    const dlg=document.querySelector("dialog.cc-identity");
    if(dlg){dlg.close();dlg.remove();}
  }
  function edit(profile,saved,focusCoin=false){
    close();
    const dlg=node("dialog","cc-identity");
    dlg.setAttribute("aria-labelledby","cc-edit-heading");
    const form=node("form","cc-identity-body");
    const top=node("header","cc-id-head");
    const title=node("h2","","Edit profile");
    title.id="cc-edit-heading";
    const exit=node("button","cc-id-dismiss","×");
    exit.type="button"; exit.setAttribute("aria-label","Close");
    exit.onclick=close;
    top.append(title,exit);
    const identity=node("div","cc-id-fields");
    const preview=node("span","cc-id-preview");
    const wrap=node("label","","Your handle");
    const handle=node("input");
    handle.autocomplete="off";handle.spellcheck=false;handle.maxLength=21;handle.autocapitalize="none";
    handle.placeholder="Choose a handle";
    handle.value=profile.handle||"";
    handle.setAttribute("aria-describedby","cc-id-help");
    wrap.append(handle);
    identity.append(preview,wrap);
    const help=node("p","cc-id-help","Use 3–20 letters, numbers or underscores. Start with a letter. Leave blank to show your first name or a short email prefix.");
    help.id="cc-id-help";
    const grid=node("div","cc-id-grid");
    grid.setAttribute("role","group");grid.setAttribute("aria-label","Choose a coin");
    const choice=node("strong","cc-id-title","Choose a coin");
    const selectedName=node("span");
    choice.append(selectedName);
    let selected=profile.avatar;
    function select(i){
      selected=i;
      preview.replaceChildren(icon(i));
      selectedName.textContent=faces[i].name;
      Array.from(grid.children).forEach((b,k)=>b.setAttribute("aria-pressed",k===i?"true":"false"));
    }
    faces.forEach((coin,i)=>{
      const pick=node("button","cc-id-pick");
      pick.type="button";
      pick.setAttribute("aria-label",coin.name);
      pick.append(icon(i));
      pick.onclick=()=>select(i);
      grid.append(pick);
    });
    select(Number.isInteger(selected)&&faces[selected]?selected:0);
    const visibility=node("label","cc-id-opt");
    const show=node("input");
    show.type="checkbox";show.checked=profile.visible!==false;
    visibility.append(show,document.createTextNode("Show me on the member leaderboard"));
    const message=node("p","cc-id-error");
    message.setAttribute("role","alert");
    const save=node("button","cc-id-save","Save changes"); save.type="submit";
    const foot=node("div","cc-id-foot");
    foot.append(visibility,message,save);
    form.append(top,identity,help,choice,grid,foot);
    dlg.append(form);
    let busy=false;
    handle.addEventListener("input",()=>{message.textContent="";});
    dlg.oncancel=e=>{if(busy)e.preventDefault();};
    dlg.onclose=()=>dlg.remove();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      busy=true;message.textContent="";save.textContent="Saving…";
      const payload={action:"profile",handle:handle.value.trim(),avatar:selected,visible:show.checked,version:profile.version};
      Array.from(form.elements).forEach(c=>c.disabled=true);
      try {
        const r=await window.CCAccount.call("/account/contest",payload);
        if(!dlg.isConnected)return;
        if(r.ok && r.data?.ok && r.data.profile?.avatar===selected){
          close();
          saved(r.data.profile);
          return;
        }
        if([401,403].includes(r.status))message.textContent="Sign in again to update your profile.";
        else message.textContent=[400,409,429].includes(r.status)&&typeof r.data?.error==="string"?r.data.error:"Refresh to check your profile before trying again.";
      } catch {message.textContent="Couldn’t confirm the change. Refresh to check your profile.";}
      finally{
        busy=false;
        Array.from(form.elements).forEach(c=>c.disabled=false);
        save.textContent="Save changes";
        if(message.textContent)handle.focus({preventScroll:true});
      }
    };
    document.body.append(dlg);
    dlg.showModal();
    const pick=grid.children[selected];
    if(focusCoin)pick.focus({preventScroll:true});else exit.focus({preventScroll:true});
    grid.scrollTop=Math.max(0,pick.offsetTop-grid.clientHeight/2+pick.offsetHeight/2);
  }
  function mount(host,profile,saved){
    const pic=node("button","cc-id-avatar");
    pic.type="button";pic.setAttribute("aria-label","Change profile coin");
    pic.append(icon(profile.avatar));pic.onclick=()=>edit(profile,saved,true);
    const name=node("div","cc-id-name");
    name.append(node("small","","Your handle"),node("strong","",profile.label));
    if(!profile.visible)name.append(node("span","cc-id-hidden","Hidden from standings"));
    const change=node("button","cc-id-change","Change");
    change.type="button"; change.onclick=()=>edit(profile,saved);
    host.classList.add("cc-id-strip");
    host.replaceChildren(pic,name,change);
  }
  window.CCIdentity={icon,mount,close};
  addEventListener("pagehide",close);
  if ("BroadcastChannel" in window){
    const channel=new BroadcastChannel("cc_session");
    channel.onmessage=e=>{if(e.data==="signed-out")close();};
  }
})();

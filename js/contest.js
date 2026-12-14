(() => {
  const account = window.CCAccount;
  const gate = document.getElementById("contest-gate");
  const member = document.getElementById("contest-member");
  const status = document.getElementById("contest-status");
  const retry = document.getElementById("contest-retry");
  let revision = 0;
  let closeBoard = () => {};
  function element(tag, classes, text) {
    const item = document.createElement(tag);
    if (classes) item.className = classes;
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function button(text, classes) {
    const item = element("button", "cc-score-btn " + (classes || ""), text);
    item.type = "button";
    return item;
  }
  const central = new Intl.DateTimeFormat("en-US", {
    timeZone:"America/Chicago", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"
  });
  const fmt = value => central.format(new Date(value));
  const validNumber = v => Number.isFinite(v) && v >= 0;
  function validBoard(data) {
    return data && !data.unavailable && ["upcoming","open","closed"].includes(data.state) &&
      ["start","end","now"].every(k => Number.isFinite(Date.parse(data[k]))) &&
      typeof data.me?.label === "string" && typeof data.me.joined === "boolean" &&
      Array.isArray(data.rows) && data.rows.every(r =>
        typeof r?.label === "string" && validNumber(r.rank) && validNumber(r.points));
  }
  function mountBoard(initial, run) {
    const anchor = member.querySelector(".contest-prizes");
    if (!anchor || !initial) return;
    const panel = element("section", "cc-score");
    panel.id = "leaderboard";
    panel.setAttribute("aria-labelledby","cc-score-heading");
    anchor.after(panel);
    const rules=member.querySelector("#contest-rules");
    member.querySelector("#read-rules")?.addEventListener("click",e=>{
      if(!rules)return;
      e.preventDefault(); rules.open=true; rules.scrollIntoView({block:"start"});
      rules.querySelector("summary")?.focus({preventScroll:true});
    });
    const top = element("header","cc-score-head");
    const heading = element("h2", "", "Leaderboard");
    heading.id = "cc-score-heading";
    const phase = element("span","cc-score-phase");
    const schedule = element("p","cc-score-schedule");
    const snapshot = element("div","cc-score-clock");
    const when = element("span");
    const remaining = member.querySelector("#arena-timer") || element("strong");
    const values=["Days","Hours","Min","Sec"].map(label=>{
      const cell=element("div","arena-digit");
      const num=element("strong","","00");
      cell.append(num,element("small","",label)); remaining.append(cell); return num;
    });
    const refresh = button("Refresh","cc-score-link");
    const note = element("p","cc-score-note","Scores are provisional. We update points after reviewing activity.");
    const personal = element("div","cc-score-personal");
    const state = element("p","cc-score-message");
    state.setAttribute("role","status");
    const standings = element("div","cc-score-standings");
    top.append(heading,phase);
    snapshot.append(when,refresh);
    panel.append(top,personal,state,standings,snapshot,note);
    let board, timer, busy = false, shown = 10, query = "", waiting = false, sequence = 0;
    const active = () => revision === run && panel.isConnected;
    closeBoard = () => { clearInterval(timer); clearInterval(poll); };
    function message(text, error=false) {
      state.textContent = text;
      state.classList.toggle("is-error",error);
    }
    function toggleBusy(value) {
      busy = value;
      refresh.disabled = value;
      personal.querySelectorAll("button,input").forEach(el => { el.disabled = value; });
    }
    async function update(payload,silent=false) {
      if (busy || !active()) return;
      const request = ++sequence;
      if (!silent) {
        toggleBusy(true);
        message(payload ? "Saving\u2026" : "Checking the latest scores\u2026");
      }
      try {
        const result = await account.call("/account/contest",payload);
        if (!active() || request !== sequence) return;
        if (result.status === 401 || result.status === 403) { ++revision; return denied(result.status); }
        if (!result.ok || (payload ? result.data?.ok !== true : result.data?.member !== true)) {
          if (payload && typeof result.data?.error === "string" && [400,409,429].includes(result.status)) {
            return message(result.data.error.slice(0,180),true);
          }
          throw Error();
        }
        if (!validBoard(result.data.board)) throw Error();
        if (silent && (document.hidden || panel.contains(document.activeElement))) return;
        render(result.data.board);
        if (silent) return;
        message(({handle:"Handle saved."})[payload?.action] || "Checked for new scores.");
      } catch {
        if (active() && !silent) message(payload ? "We couldn\u2019t confirm the change. Refresh before trying again." :
          "We couldn\u2019t refresh the scores. Try again shortly.",true);
      } finally { if (active() && !silent) toggleBusy(false); }
    }
    refresh.addEventListener("click",()=>update());
    const poll=setInterval(()=>{
      if (active() && !busy && !document.hidden && !panel.contains(document.activeElement)
          && !personal.querySelector(".arena-edit[open]")) update(undefined,true);
    }, 5*60*1000);
    function memberTools() {
      const {me} = board;
      const score = board.rows.find(r=>r.mine===true);
      const card = element("div","cc-score-id");
      const info = element("div");
      info.append(element("small","","Your handle"),element("strong","",me.label));
      card.append(info);
      if (score && me.joined) card.append(element("strong","cc-score-value","#"+score.rank+" \u00b7 "+score.points+" pts"));
      if (!score) card.append(element("strong","cc-score-value","0 pts"));
      const edit=element("details","arena-edit");
      edit.append(element("summary","","Change"));
      const formName=element("form"), input=element("input");
      input.placeholder="e.g. moon_rider";
      input.autocomplete="off"; input.spellcheck=false; input.maxLength=21;
      input.setAttribute("aria-label","Covenchain handle"); input.value=me.handle||"";
      const save=button("Save handle","cc-score-primary"); save.type="submit";
      const inline=element("div","cc-score-submit"); inline.append(input,save);
      formName.append(element("p","","3–20 letters, numbers or underscores. Start with a letter. Never use your email or legal name. Clear to restore your first name or shortened email prefix."),inline);
      formName.onsubmit=e=>{ e.preventDefault(); update({action:"handle",handle:input.value.trim()}); };
      edit.append(formName);
      personal.replaceChildren(card,edit);
    }
    function scoreRow(item, opened) {
      const row = element("details","cc-score-row");
      row.open=opened.has(item.label);
      row.classList.toggle("is-mine", item.mine===true);
      const summary = element("summary");
      const rank = element("span","cc-score-rank",item.waiting?"–":String(item.rank));
      if (item.rank>0 && item.rank<=3) rank.classList.add("is-podium");
      const name = element("strong","cc-score-name",item.label);
      if(item.mine===true) name.append(element("small","","You"));
      summary.append(rank,name,element("strong","cc-score-total",String(item.points)));
      const details = element("div","cc-score-breakdown");
      for(const [k,label,max] of [["reach","Reach",40],["quality","Thoughtful replies",35],["conversation","Back-and-forth",25],["bonus","Bonus",10]]) {
        const pair=element("div");
        pair.append(element("span","",label),element("strong","",(validNumber(item[k])?item[k]:"\u2013")+" / "+max));
        const meter=element("progress");
        meter.max=max; meter.value=validNumber(item[k])?item[k]:0;
        meter.setAttribute("aria-label",label);
        pair.append(meter);
        details.append(pair);
      }
      const counts = element("dl","cc-score-counts");
      for(const [k,label] of [["joins","Joins"],["firstCoins","First coins"],["posts","Posts"],["x","Verified X"],["telegram","Verified Telegram"]]) {
        const stat=element("div");
        stat.append(element("dt","",label),element("dd","",validNumber(item[k])?String(item[k]):"\u2013"));
        counts.append(stat);
      }
      if(item.waiting) row.append(summary,element("p","cc-score-note","No points recorded yet."));
      else row.append(summary,details,counts);
      return row;
    }
    const search=element("input");
    search.type="search"; search.placeholder="Find a member";
    search.setAttribute("aria-label",search.placeholder);
    const rows=element("div");
    const more=button("Show more","cc-score-link");
    const intro=element("div","cc-score-list-head");
    const count=element("strong");
    intro.append(count,search);
    const labels=element("div","cc-score-labels");
    for(const label of ["Rank","Member","Points"]) labels.append(element("span","",label));
    standings.append(intro,labels,rows,more);
    function listing(){
      const opened=new Set([...rows.querySelectorAll("details[open] .cc-score-name")].map(n=>n.firstChild?.textContent));
      const waitingMembers=(board.members||[]).map(label=>({label,points:0,rank:0,waiting:true}));
      const list=[...board.rows,...waitingMembers].filter(row=>row.label.toLowerCase().includes(query));
      count.textContent=(board.rows.length+waitingMembers.length)+" "+(board.rows.length+waitingMembers.length===1?"member":"members");
      search.hidden=board.rows.length===0 && !waitingMembers.length && !query;
      labels.hidden=!list.length;
      more.hidden=shown>=list.length;
      rows.replaceChildren(...list.slice(0,shown).map(row=>scoreRow(row,opened)));
      if (!list.length) rows.append(element("p","cc-score-empty",query ? "No matching member." :
        board.state==="upcoming" ? "Rankings will appear after the contest starts." : "No scores have been posted yet."));
    }
    more.addEventListener("click",()=>{shown+=10;listing();});
    search.addEventListener("input",()=>{query=search.value.trim().toLowerCase();shown=10;listing();});
    function render(data){
      clearInterval(timer);
      if(!validBoard(data)) {
        phase.textContent="Unavailable";
        schedule.textContent="Scores are unavailable right now. You can still read the contest rules below.";
        personal.hidden=standings.hidden=note.hidden=true;
        return;
      }
      board=data;
      personal.hidden=standings.hidden=note.hidden=false;
      phase.textContent=({upcoming:"Upcoming",open:"In progress",closed:"Closed"})[data.state];
      schedule.textContent="Starts "+fmt(data.start)+" \u00b7 Ends "+fmt(Date.parse(data.end)-60000)+" Central";
      const published=Date.parse(data.asOf);
      when.textContent=Number.isFinite(published) ? "Last updated "+fmt(data.asOf)+" CT" : "Awaiting the first score update";
      memberTools();
      listing();
      values.forEach(node=>node.textContent="00");
      if(data.state==="closed") return;
      const delta=Date.parse(data.end)-Date.parse(data.now);
      const untilStart=Date.parse(data.start)-Date.parse(data.now);
      const began=performance.now();
      waiting=false;
      function tick(){
        const elapsed=performance.now()-began;
        const seconds=Math.max(0,Math.ceil((delta-elapsed)/1000));
        const days=Math.floor(seconds/86400);
        const time=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,"0")).join(":");
        [String(days).padStart(2,"0"),...time.split(":")].forEach((v,i)=>{
          if (values[i].textContent!==v) values[i].textContent=v;
        });
        if ((!seconds || (data.state==="upcoming" && elapsed>=untilStart)) && !waiting && !busy && delta>0) {
          waiting=true;
          if (!seconds) clearInterval(timer);
          update();
        }
      }
      tick();
      if(delta>0) timer=setInterval(tick,1000);
    }
    render(initial);
  }

  function locked(message, canRetry = false) {
    closeBoard(); closeBoard=()=>{};
    member.hidden = true; member.replaceChildren(); gate.hidden = false;
    status.textContent = message; retry.hidden = !canRetry;
  }
  function denied(code) {
    locked(code === 403 ? "Join the waitlist with the same email you use to sign in, then try again." : "");
  }
  async function check() {
    const run = ++revision;
    locked("Checking your membership…");
    try {
      const r = await account.call("/account/contest");
      if (run !== revision) return;
      if (r.status === 401 || r.status === 403) return denied(r.status);
      if (!r.ok || r.data?.member !== true || typeof r.data.hub !== "string") throw Error();
      // This is the fixed, first-party contest fragment; user data is never interpolated.
      member.innerHTML = r.data.hub;
      const card = member.querySelector("#contest-download");
      if (!card) throw Error();
      card.addEventListener("click", download);
      mountBoard(r.data.board,run);
      gate.hidden = true; member.hidden = false;
    } catch {
      if (run === revision) locked("We couldn't check your membership. Please try again.", true);
    }
  }
  async function download(event) {
    const open = event.currentTarget;
    const notice = member.querySelector("#rules-status");
    const run = revision;
    open.disabled = true; notice.textContent = "Opening the rules…";
    try {
      const r = await account.call("/account/contest/rules");
      if (run !== revision) return;
      if (r.status === 401 || r.status === 403) { ++revision; return denied(r.status); }
      if (!r.ok || typeof r.data?.pdf !== "string") throw Error();
      const bytes = Uint8Array.from(atob(r.data.pdf), b => b.charCodeAt(0));
      if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") throw Error();
      const url = URL.createObjectURL(new Blob([bytes], {type: "application/pdf"}));
      const link = document.createElement("a");
      link.href = url; link.download = "Covenchain-Contest-Rules-v9.pdf";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      notice.textContent = "PDF downloaded. Open it from your downloads.";
    } catch {
      if (run === revision) notice.textContent = "The PDF didn’t load. Please try again.";
    } finally { open.disabled = false; }
  }
  retry.addEventListener("click", check);
  // A member may sign out in another tab. Recheck before revealing the content again.
  let recheck = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !member.hidden) {
      recheck = true;
      ++revision;
      locked("Checking your membership…");
    } else if (!document.hidden && recheck) {
      recheck = false;
      check();
    }
  });
  function signedOut() {
    ++revision;
    locked("");
  }
  addEventListener("storage", event => {
    if (event.key === "cc_session_fallback" && !event.newValue) signedOut();
  });
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("cc_session");
    channel.onmessage = event => { if (event.data === "signed-out") signedOut(); };
  }
  addEventListener("pageshow", check);
  addEventListener("pagehide", () => { ++revision; locked(""); });
})();

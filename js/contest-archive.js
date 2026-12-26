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
  // This archive must never display scores from a subsequent competition.
  const archivedBoard = data => data?.state === "closed" && data.start === "2026-12-14T07:00:00Z" && data.end === "2026-12-21T06:00:00Z";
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
    const note = element("p","cc-score-note","X posts and replies earn 2 points. Telegram chat, likes and reposts earn 1 each. No point limits. Moon Bots are welcome. Scores are provisional.");
    const personal = element("div","cc-score-personal");
    const state = element("p","cc-score-message");
    state.setAttribute("role","status");
    const standings = element("div","cc-score-standings");
    top.append(heading,phase);
    snapshot.append(when,refresh);
    const referral=element("details","cc-ref-disclosure");
    const summary=element("summary");
    const label=element("strong");
    summary.append(element("span","","Your contest referrals"),label);
    const area=element("div");
    const privateCounts=element("div");
    privateCounts.setAttribute("role","status");
    const support=element("a","","Report a scoring issue");
    support.href="mailto:hello@covenchain.xyz?subject=Contest%20score%20review";
    const help=element("p");
    help.append(support," · Include your handle and the time shown above. Never send a sign-in code.");
    area.append(privateCounts,help);
    referral.append(summary,area);
    panel.append(top,snapshot,personal,referral,state,standings,note,schedule);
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
    const editing=()=>!!document.querySelector("dialog.cc-identity[open]");
    let polling=false, failedCheck=false;
    async function update(silent=false) {
      if (busy || !active() || editing() || (silent && polling)) return;
      if (silent) polling=true;
      const request=++sequence;
      if (!silent) {toggleBusy(true); message("Checking scores…");}
      try {
        const result=await account.call("/account/contest");
        if (!active() || request!==sequence) return;
        if (result.status===401 || result.status===403) { ++revision; return denied(result.status); }
        if (!result.ok || !result.data?.member || !validBoard(result.data.board) || !archivedBoard(result.data.board)) throw Error();
        if (editing() || (silent && document.hidden)) return;
        const next=result.data.board;
        const last=Date.parse(board?.asOf);
        const stamp=Date.parse(next.asOf);
        if (Number.isFinite(last) && (!Number.isFinite(stamp) || stamp < last)) throw Error();
        const changed=!Number.isFinite(last) || stamp!==last;
        const focused=personal.contains(document.activeElement) ? document.activeElement : null;
        render(next);
        if(referral.open && (changed || !silent)) showComparison();
        if (focused) personal.querySelector(focused.matches(".cc-id-avatar")?".cc-id-avatar":".cc-id-change")?.focus({preventScroll:true});
        if (!silent || changed) message(changed?"New scores loaded.":"Up to date with the latest publication. New activity is reviewed separately.");
        else if (failedCheck) message("");
        failedCheck=false;
      } catch {
        if (active() && request===sequence && !failedCheck) {
          failedCheck=true;
          message("Couldn’t check for updates. Showing the last available scores. Try Refresh.",true);
        } else if (active() && request===sequence && !silent) {
          message("Couldn’t check for updates. Try Refresh again later.",true);
        }
      } finally {
        if (silent) polling=false;
        else if (active()) toggleBusy(false);
      }
    }
    refresh.addEventListener("click",()=>update());
    const poll=setInterval(()=>{
      if (!document.hidden) update(true);
    }, 60000);
    let lookup=0;
    async function showComparison() {
      const request=++lookup;
      if(!active() || !referral.open || referral.hidden || !board) return;
      const own=board.rows.find(r=>r.mine);
      const snapshot={asOf:board.asOf,joins:own?.joins??0,firstCoins:own?.firstCoins??0};
      if(!privateCounts.childElementCount) privateCounts.textContent="Checking your lifetime totals…";
      try {
        const result=await account.call("/account/invite/stats",{});
        if(!active() || request!==lookup || !referral.open) return;
        if([401,403].includes(result.status)){ ++revision; return denied(result.status); }
        if(!result.ok)throw Error();
        window.CCReferrals.draw(privateCounts,result.data,snapshot);
      } catch {
        if(request===lookup && active()) privateCounts.textContent="Couldn’t load your comparison. Close and reopen this section to retry.";
      }
    }
    referral.addEventListener("toggle",showComparison);
    function memberTools() {
      const {me}=board;
      const score=board.rows.find(r=>r.mine===true);
      const card=element("div","cc-score-id");
      const identity=element("div");
      window.CCIdentity.mount(identity,me,next=>{
        if(!active())return;
        Object.assign(me,next);
        const mine=board.rows.find(r=>r.mine===true);
        if(mine)Object.assign(mine,{label:next.label,avatar:next.avatar});
        if(board.myIndex>=0 && board.memberCoins){
          board.members[board.myIndex]=next.label;
          board.memberCoins[board.myIndex]=next.avatar;
        }
        showAwards(board);
        memberTools();
        listing();
        personal.querySelector(".cc-id-change")?.focus({preventScroll:true});
        message("Profile saved.");
        update();
      });
      card.append(identity);
      if(me.visible!==false)card.append(element("strong","cc-score-value",score?"#"+score.rank+" · "+score.points+" pts":"0 pts"));
      personal.replaceChildren(card);
      referral.hidden=me.visible===false || !me.joined;
      label.textContent=!board.asOf ? "Waiting for scores" :
        (score?.joins??0)+" joins · "+(score?.firstCoins??0)+" first coins";
      if(referral.hidden) { ++lookup; privateCounts.replaceChildren(); referral.open=false; }
    }
    // No private IDs in the DOM. Only preserve an open row across refresh if
    // the public label and badge are unambiguous in both rosters.
    function scoreRow(item, opened) {
      const row = element("details","cc-score-row");
      if (item.key) row.dataset.entry=item.key;
      row.open=!!item.key && opened.has(item.key);
      row.classList.toggle("is-mine", item.mine===true);
      const summary = element("summary");
      const rank = element("span","cc-score-rank",item.waiting?"–":String(item.rank));
      if (item.rank>0 && item.rank<=3) rank.classList.add("is-podium");
      const name = element("strong","cc-score-name",item.label);
      if(item.mine===true) name.append(element("small","","You"));
      const identity=element("span","cc-ranked-id");
      identity.append(window.CCIdentity.icon(item.avatar),name);
      const total=element("strong","cc-score-total",String(item.points));
      if(total.textContent.length>5) total.dataset.wide="";
      summary.append(rank,identity,total);
      const details = element("div","cc-score-breakdown");
      for(const [k,label] of [["reach","Reach"],["quality","Thoughtful replies"],["conversation","Back-and-forth"],["bonus","Bonus"],["actions","Activity"],["points","Total points"]]) {
        const pair=element("div");
        pair.append(element("span","",label),element("strong","",validNumber(item[k])?String(item[k]):"\u2013"));
        if(k==="points") pair.classList.add("cc-component-total");
        details.append(pair);
      }
      const counts = element("dl","cc-score-counts");
      for(const [k,label] of [["joins","Joins"],["firstCoins","First coins"],["posts","Posts"],["x","Verified X"],["telegram","Verified Telegram"]]) {
        const stat=element("div");
        stat.append(element("dt","",label),element("dd","",validNumber(item[k])?String(item[k]):"\u2013"));
        counts.append(stat);
      }
      if(item.waiting) row.append(summary,element("p","cc-score-note","No points recorded yet."));
      else {
        const explain=element("p","cc-row-explain");
        const joins=item.joins, coins=item.firstCoins;
        if(validNumber(joins) && validNumber(coins) && (joins || coins)){
          explain.append(element("strong","", "Referral points included")," · "+
            joins+" × 40 for reach + "+coins+" × 1 for first coins. Both the join and first coin must fall within the contest for the bonus.");
        } else explain.textContent="Contest activity is already included in the points above.";
        row.append(summary,details,counts,explain);
      }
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
      const opened=new Set([...rows.querySelectorAll("details[open]")].map(n=>n.dataset.entry));
      const current=rows.contains(document.activeElement)?document.activeElement.closest("details"):null;
      const waitingMembers=(board.members||[]).map((label,i)=>({label,avatar:board.memberCoins?.[i],mine:i===board.myIndex,points:0,rank:0,waiting:true}));
      const roster=[...board.rows,...waitingMembers];
      const keys=new Map();
      const byPublicInfo=r=>JSON.stringify([r.label,r.avatar,!!r.mine]);
      for (const r of roster) {
        const k=byPublicInfo(r);
        keys.set(k,(keys.get(k)||0)+1);
      }
      const list=roster.filter(row=>row.label.toLowerCase().includes(query));
      count.textContent=(board.rows.length+waitingMembers.length)+" "+(board.rows.length+waitingMembers.length===1?"member":"members");
      search.hidden=board.rows.length===0 && !waitingMembers.length && !query;
      labels.hidden=!list.length;
      more.hidden=shown>=list.length;
      rows.replaceChildren(...list.slice(0,shown).map(row=>{
        const k=byPublicInfo(row);
        return scoreRow({...row,key:keys.get(k)===1?k:null},opened);
      }));
      if (current) {
        const match=[...rows.children].find(n=>n.dataset.entry && n.dataset.entry===current.dataset.entry);
        (match?.querySelector("summary") || search).focus({preventScroll:true});
      }
      if (!list.length) rows.append(element("p","cc-score-empty",query ? "No matching member." :
        board.state==="upcoming" ? "Rankings will appear after the contest starts." : "No scores have been posted yet."));
    }
    more.addEventListener("click",()=>{shown+=10;listing();});
    search.addEventListener("input",()=>{query=search.value.trim().toLowerCase();shown=10;listing();});
    const results = element("section","cw");
    results.id="contest-winners";
    results.setAttribute("aria-labelledby","cw-heading");
    results.hidden=true;
    anchor.before(results);
    const arena=anchor.closest(".arena");
    const initialNote=note.textContent;
    function showAwards(data) {
      // The server can return a subset after an opt-out. Never promote a different row.
      const approved=[8344,8235,7980,7694,6534,86,80];
      const awards=[100,75,50,25,5,5,5];
      const final=validBoard(data) && data.state==="closed" &&
        data.end==="2026-12-21T06:00:00Z" && data.asOf==="2026-12-21T06:15:46Z" &&
        approved.every((points,i)=>data.rows[i]?.rank===i+1 && data.rows[i].points===points &&
          data.rows[i].label.trim() && data.rows[i+1]?.rank!==i+1);
      results.replaceChildren();
      results.hidden=!final;
      arena?.classList.toggle("cw-final",!!final);
      note.textContent=initialNote;
      if (!final) return;
      const heading=element("h2","","Contest winners");
      heading.id="cw-heading";
      const head=element("header","cw-head");
      head.append(heading,element("span","","DEC 20, 2026"));
      results.append(head,element("p","cw-congrats","Congratulations to our first contest winners! Thank you to everyone who took part."));
      function group(title,first,last) {
        const label=element("h3","cw-label",title);
        const list=element("ol","cw-list");
        list.start=first+1;
        for(let i=first;i<last;i++) {
          const row=data.rows[i];
          const card=element("li","cw-row cw-place-"+row.rank);
          const place=element("span","cw-medal",String(row.rank));
          place.setAttribute("aria-label","Place "+row.rank);
          const details=element("div","cw-detail");
          const name=element("bdi","cw-name",row.label);
          const score=element("span","cw-points");
          score.append(element("span","cw-score",String(row.points))," pts");
          details.append(name,score);
          card.append(place,window.CCIdentity.icon(row.avatar),details,element("strong","cw-award","$"+awards[i]));
          list.append(card);
        }
        results.append(label,list);
      }
      group("Main prizes",0,4);
      group("Additional awards",4,7);
      const link=element("a","cw-link","View full leaderboard ↓");
      link.href="#leaderboard";
      results.append(link);
      note.textContent="Final standings through December 20 at 11:59 PM Central. Expand a row to see how the points add up.";
    }
    function render(data){
      showAwards(data);
      clearInterval(timer);
      if(!validBoard(data)) {
        phase.textContent="Unavailable";
        schedule.textContent="Scores are unavailable right now. You can still read the contest rules below.";
        personal.hidden=referral.hidden=standings.hidden=note.hidden=true;
        return;
      }
      board=data;
      personal.hidden=standings.hidden=note.hidden=false;
      phase.textContent=({upcoming:"Upcoming",open:"In progress",closed:"Closed"})[data.state];
      schedule.textContent="Starts "+fmt(data.start)+" \u00b7 Ends "+fmt(Date.parse(data.end)-60000)+" Central";
      const published=Date.parse(data.asOf);
      when.textContent=!results.hidden ? "Final scores · Dec 20, 2026" : Number.isFinite(published) ? "Scores through "+fmt(data.asOf)+" CT" : "Awaiting the first score update";
      when.title=Number.isFinite(published) ? "Refresh checks for a newer published score. New activity is reviewed separately." : "";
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
    window.CCIdentity?.close();
    closeBoard(); closeBoard=()=>{};
    member.hidden = true; member.replaceChildren(); gate.hidden = false;
    status.textContent = message; retry.hidden = !canRetry;
  }
  function denied(code) {
    locked(code === 403 ? "Sign in with an active Covenchain member account to view the scoreboard." : "");
  }
  async function check() {
    const run = ++revision;
    locked("Checking your membership…");
    try {
      const r = await account.call("/account/contest");
      if (run !== revision) return;
      if (r.status === 401 || r.status === 403) return denied(r.status);
      if (!r.ok || r.data?.member !== true || typeof r.data.hub !== "string") throw Error();
      if (!validBoard(r.data.board) || !archivedBoard(r.data.board)) return locked("The closed competition archive is temporarily unavailable. New competition scores will not be shown here.", true);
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
      link.href = url; link.download = "Covenchain-Contest-Rules-v12.pdf";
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

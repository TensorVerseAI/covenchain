/* Private referral comparison. The server supplies published counts for this session only. */
(() => {
  const number = value => Number.isSafeInteger(value) && value >= 0;
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"
  });
  const time = s => fmt.format(new Date(s));
  function node(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className=cls;
    if (text!==undefined) n.textContent=text;
    return n;
  }
  function draw(view,d,board) {
    if (!d?.ok || !number(d.joined) || !number(d.creators) || d.creators>d.joined) throw Error();
    const c=d.contest;
    const grid=node("table",undefined,"cc-ref-table");
    grid.setAttribute("aria-label","Your referral counts");
    const header=grid.createTHead().insertRow();
    for (const s of ["Referrals","Joins","First coins"]) {
      const cell=node("th",s); cell.scope="col"; header.append(cell);
    }
    const body=grid.createTBody();
    function line(label,joins,coins,kind) {
      const row=body.insertRow();
      row.className=kind;
      const name=node("th",label); name.scope="row";
      row.append(name,node("td",joins.toLocaleString()),node("td",coins.toLocaleString()));
    }
    line("Lifetime",d.joined,d.creators,"life");
    const box=node("div",undefined,"cc-ref-inner");
    box.append(grid);
    if (!c || ![c.start,c.end,c.asOf].every(t=>typeof t==="string" && Number.isFinite(Date.parse(t))) ||
        ![c.joins,c.firstCoins,c.beforeJoins,c.beforeCoins,c.newJoins,c.newCoins,c.afterJoins,c.afterCoins].every(number) ||
        c.firstCoins>c.joins || Date.parse(c.end)<=Date.parse(c.start)) {
      box.append(node("p","Contest comparison unavailable. Check the leaderboard for published scores."));
    } else if (board && (c.asOf!==board.asOf || c.joins!==board.joins || c.firstCoins!==board.firstCoins)) {
      box.append(node("p","The two views have different update times. Refresh to compare them again."));
    } else {
      line("Contest",c.joins,c.firstCoins,"counted");
      if(c.beforeJoins) line("Joined before start",c.beforeJoins,c.beforeCoins,"context");
      if(c.newJoins||c.newCoins) line("Since update",c.newJoins,c.newCoins,"pending");
      if(c.afterJoins||c.afterCoins) line("After close",c.afterJoins,c.afterCoins,"context");
      box.append(node("p","Scores through "+time(c.asOf)+" CT","cc-ref-date"));
      if(c.beforeJoins) box.append(node("p","People who joined before the contest stay in lifetime totals, even if they made their first coin during the contest."));
      if(c.newJoins||c.newCoins) box.append(node("p","Activity since the update still needs review. It hasn’t been added to the score."));
      if(c.afterJoins||c.afterCoins) box.append(node("p","Activity after the contest closed only counts toward lifetime totals."));
      if(c.joins+c.beforeJoins+c.newJoins+c.afterJoins!==d.joined ||
         c.firstCoins+c.beforeCoins+c.newCoins+c.afterCoins!==d.creators)
        box.append(node("p","Some totals need review. Each person can count once, even across different links. Contact support if you have a question."));
      box.append(node("p","Contest window · "+time(c.start)+" – "+time(Date.parse(c.end)-60000)+" CT","cc-ref-window"));
    }
    if(!board) {
      const a=node("a","View leaderboard →","cc-ref-jump");
      a.href="/contest/#leaderboard";
      box.append(a);
    }
    view.replaceChildren(box);
    view.hidden=false;
  }
  window.CCReferrals={draw};
})();

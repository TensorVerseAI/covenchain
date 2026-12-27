(function(){"use strict";
const $=id=>document.getElementById(id);let busy=false;
function fail(msg){$("board-rows").replaceChildren();$("board-table").hidden=true;$("board-count").textContent="";$("board-status").textContent=msg;}
async function refresh(){
 if(busy)return;busy=true;$("board-refresh").disabled=true;
 try{
 const base=(window.COVENCHAIN_CONFIG||{}).ACCOUNT_API;if(!base)throw new Error("unavailable");
 const r=await fetch(base+"/account/contest-v2/board",{cache:"no-store",credentials:"omit"});if(!r.ok)throw new Error("unavailable");
 const d=await r.json();if(d.contest!=="competition2"||d.registrationOnly!==true||!Array.isArray(d.rows)||d.rows.some(x=>typeof x.displayName!=="string"||x.displayName.length<1||x.displayName.length>32||x.displayName.includes("@")||x.points!==0))throw new Error("unavailable");
 $("board-rows").replaceChildren();
 for(const row of d.rows){const tr=document.createElement("tr"),name=document.createElement("td"),points=document.createElement("td");name.textContent=row.displayName;name.style.cssText="padding:12px;border-bottom:1px solid #344c68;overflow-wrap:anywhere";points.textContent="0";points.style.cssText="padding:12px;text-align:right;border-bottom:1px solid #344c68";tr.append(name,points);$("board-rows").append(tr);}
 $("board-table").hidden=!d.rows.length;$("board-status").textContent=d.rows.length?"Registered entrants — no verified points yet.":"No public entrant names yet.";
 $("board-count").textContent=d.rows.length+" public opt-in entrant"+(d.rows.length===1?"":"s")+(d.truncated?" (first 250; more registrants may exist).":".");
 }catch(e){fail("Scoreboard unavailable. Do not interpret this as zero entrants or scores.");}finally{busy=false;$("board-refresh").disabled=false;}
}
$("board-refresh").addEventListener("click",refresh);refresh();
})();
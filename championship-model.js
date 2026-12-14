// ABC-047/048. Owner-approved F1 top-ten points, 14 December 2026.
export function championship(snapshot, points = championshipPoints) {
  if (!snapshot || snapshot.season !== 2027 || !Array.isArray(snapshot.rounds)) throw Error("Invalid season snapshot");
  const seen = new Set(), drivers = new Map();
  let provisional = 0, finalised = 0, cancelled = 0;
  for (const round of snapshot.rounds) {
    if (!Number.isInteger(round.month) || round.month < 1 || round.month > 12 || seen.has(round.month)) throw Error("Invalid or duplicate round");
    seen.add(round.month);
    if (!["final","provisional","cancelled"].includes(round.status) || !Array.isArray(round.results)) throw Error("Invalid round status");
    if (round.status === "provisional") provisional++; else if(round.status==="final") finalised++; else {cancelled++; if(round.results.length)throw Error("Cancelled round has results");}
    if (provisional > 1) throw Error("Multiple provisional rounds");
    const ids = new Set(), positions=new Set();
    for (const result of round.results) {
      const {driverId, name, position} = result;
      if (typeof driverId !== "string" || !driverId.trim() || ids.has(driverId) || typeof name !== "string" || !name.trim() || !Number.isSafeInteger(position) || position < 1 || position > round.results.length) throw Error("Invalid or duplicate driver result");
      ids.add(driverId);
      if(positions.has(position))throw Error("Duplicate finishing position");
      positions.add(position);
      const score = points(position);
      if (!Number.isSafeInteger(score) || score < 0) throw Error("Invalid points");
      const row = drivers.get(driverId) || {driverId,name,latestMonth:0,rounds:[]};
      if (round.month >= row.latestMonth) {row.name=name;row.latestMonth=round.month;}
      row.rounds.push({month:round.month,status:round.status,position,score});
      drivers.set(driverId,row);
    }
  }
  const sorted=xs=>[...xs].sort((a,b)=>b.score-a.score||a.month-b.month);
  const total=xs=>xs.slice(0,10).reduce((sum,r)=>sum+r.score,0);
  const rows=[...drivers.values()].map(d=>{
    const all=sorted(d.rounds), finals=sorted(all.filter(r=>r.status==="final"));
    return {...d,confirmed:total(finals),projected:total(all),discarded:all.slice(10).reduce((sum,r)=>sum+r.score,0),countedMonths:all.slice(0,10).map(r=>r.month),discardedMonths:all.slice(10).map(r=>r.month)};
  });
  const compare=(a,b)=>{
    if(a.projected!==b.projected)return b.projected-a.projected;
    // Countback uses every eligible result, including discarded rounds.
    const max=Math.max(0,...a.rounds.map(r=>r.position),...b.rounds.map(r=>r.position));
    for(let p=1;p<=max;p++){
      const diff=b.rounds.filter(r=>r.position===p).length-a.rounds.filter(r=>r.position===p).length;
      if(diff)return diff;
    }
    const best=Math.min(...a.rounds.map(r=>r.position),...b.rounds.map(r=>r.position));
    const first=r=>Math.min(...r.rounds.filter(x=>x.position===best).map(x=>x.month));
    return first(a)-first(b);
  };
  rows.sort((a,b)=>compare(a,b)||a.name.localeCompare(b.name)||a.driverId.localeCompare(b.driverId));
  rows.forEach((r,i)=>{r.rank=i&&compare(r,rows[i-1])===0?rows[i-1].rank:i+1;});
  return {rows,finalised,provisional,cancelled};
}
export function championshipPoints(position){
  if (!Number.isSafeInteger(position) || position < 1) throw Error('Invalid finishing position');
  return [25,18,15,12,10,8,6,4,2,1][position-1] ?? 0;
}

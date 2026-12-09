/* ABC-135–137: verified visitor-local festive dates, no external services. */
(() => {
  'use strict';
  const banner = document.getElementById('abc-festive-greeting');
  if (!banner) return;
  const messages = {
    '12-25': 'Happy Christmas from everyone at ABC Racing! Have a wonderful day and happy racing.',
    '01-01': "Happy New Year! Here's to another fantastic year of racing with ABC Racing."
  };
  const day = (ms, zone) => {
    const parts = new Intl.DateTimeFormat('en-GB', {timeZone: zone, calendar:'gregory', numberingSystem:'latn', month:'2-digit',day:'2-digit'}).formatToParts(new Date(ms));
    return parts.find(p=>p.type==='month').value+'-'+parts.find(p=>p.type==='day').value;
  };
  const hide = () => { banner.hidden = true; banner.textContent = ''; };
  let evidence = null, pending = false, retryAt = 0, active = true, generation = 0;
  async function verify(zone) {
    pending = true;
    const requestGeneration = generation;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const start = performance.now();
    try {
      // One first-party HEAD request only on candidate festive dates; no Worker or Steam.
      const response = await fetch(location.pathname + '?abc-clock=' + encodeURIComponent(String(Date.now())),  {method:'HEAD', cache:'no-store', credentials:'omit', redirect:'error', signal:controller.signal});
      const elapsed = performance.now() - start;
      const stamp = response.headers.get('Date');
      const age = response.headers.get('Age');
      const server = Date.parse(stamp || '');
      const wall = Date.now();
      if (!active || document.hidden || requestGeneration !== generation || !response.ok || !stamp || !Number.isFinite(server) || new Date(server).toUTCString() !== stamp || elapsed < 0 || elapsed > 5000 ||
          (age !== null && (!/^\d+$/.test(age) || Number(age) > 2)) ||
          Math.abs(wall-server)>90000) return;
      // HTTP Date has one-second precision; allow for network latency and cache age.
      evidence = {zone, server, received:performance.now(), wall, uncertainty:elapsed+3000};
    } catch (_) { /* fail closed */ }
    finally { clearTimeout(timeout); pending=false; retryAt=requestGeneration===generation?performance.now()+60000:0; tick(); }
  }
  function tick() {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const wall = Date.now(), mono = performance.now();
      if (!zone || !Number.isFinite(wall) || !Number.isFinite(mono) || !active || document.hidden || !window.isSecureContext) { hide(); return; }
      const local = day(wall,zone);
      if (!messages[local]) { evidence=null; hide(); return; }
      if (evidence && evidence.zone === zone) {
        const delta = mono-evidence.received;
        const projected = evidence.server+delta;
        if (delta>=0 && delta<=300000 && Math.abs((wall-evidence.wall)-delta)<=2000 &&
            day(projected-evidence.uncertainty,zone)===local &&
            day(projected+evidence.uncertainty,zone)===local) {
          if (banner.textContent !== messages[local]) banner.textContent=messages[local];
          banner.hidden=false; return;
        }
      }
      hide(); evidence=null;
      if (!pending && mono>=retryAt) void verify(zone);
    } catch (_) { hide(); }
  }
  hide();
  tick();
  setInterval(tick,1000);
  function invalidate() { generation++; evidence=null; retryAt=0; hide(); }
  document.addEventListener('visibilitychange',()=>{ invalidate(); if (!document.hidden) tick(); });
  window.addEventListener('pageshow',event=>{ active=true; if(event.persisted){invalidate(); tick();} });
  window.addEventListener('pagehide',()=>{active=false; invalidate();});
})();

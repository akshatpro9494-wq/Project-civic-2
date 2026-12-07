
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { brotliDecompressSync, deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const payload = readFileSync(new URL('../extension/production-payload.b64', import.meta.url), 'utf8').trim();
if (createHash('sha256').update(payload).digest('hex') !== '676fbd4e3f5eab5bd308da206774b1192cf2b909a65934b38e28904fe86361d8') throw new Error('Supplied extension payload integrity check failed');
const original = JSON.parse(brotliDecompressSync(Buffer.from(payload, 'base64')).toString('utf8'));
const origins = ['https://project-civic-two.vercel.app','https://project-civic-none-043d.vercel.app','http://localhost:4173'];
const keys = {
  'opera-gx': 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqpAZY3GW0ocsyqIUf4lQiSfuAmiIekZu1TzvRzGvNQuKybFwyCShCYsQt6NcbLzDsOSWh7urGtJMVHNdjNTIWOftNxuAmiUWJNqy7nEyNjSN0zvpXg1Jz0gIfnR9Sz72lbQYJYJA+I2uS1OoI8Uat4BP64O1pMUnEUn56s3uf5+GH1qFJGDWln9CTrHtzRuwoAFpSohK1d9MeBOSXUIHV9VE8z3ydP3tZIro/5+7wd0LnruUUntUH5toXTPNvDdLYxmxzF+iB7AZJBnZgeTD4V3U3W8brllbzaXDh23P9/hOTgZMLNlObRIH6yH/yVm6Pk5Sp0up01iFOzYgTbLubQIDAQAB',
  chrome: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA5hcVlfBRXcQRm7PW3tZkhUm0JOH661LJtUYhmtICl3Ol5tiyXrVO35L6NeHiNL3wGbH+FxR81R9ZrXA//rClq1056Lh2BacTqa5NRpFvze+dsEyX5ing7AVXV8AYyGf0QT5BZEeVAwZcVAj73ST8xYK7Lf3GELNRAb9Q/Dk42inzb32UIlOUxJ7qFwTr9cfqybtfAUl7B+6poohzBRUhmbt4lS6I/jm9367tJscRsTqtpLF96PYQLxYNc6EeadweRjE/FsbBglnss2PlH0igYmzRHcj63NHcjnaiChHaKHQqyX75rSO8z4rHs90psy+mhg8b4S5gpi/JyN3kbbUH5wIDAQAB',
  edge: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAueaK5WfpN+rx2exJ1dbGHa1yw56964/yDa50VT/tpEElUIBZijlJEz+CtMfn5MURbukKFJZz14cC3RgeR71cxCXntlVbZIJPIknX1MBnX+xNXU1Pgvk8ys9uv2Y62eUuGtDC1CHlzkG5Tn3p+kw+9qMw8kR43hR3J1jiP9K9zSVvhvTQn4ys9NGEOfPvh0eFexCUlfZCxTj3CEnzrfjj8bbkPLlPw8IEUPQdKRnr74xz3FkEYbSxVqxn58y5wltazBYOHWLkd+hQOwRSWx7oucg67g0m5R0aSIZ7/ld1XXfRNoA1XtWZkFYyUKJgIsDJivKt89SagkCl4Ehp0u+gUwIDAQAB',
};
function crc32(bytes) { let c=0xffffffff; for(const b of bytes){c^=b; for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);} return (c^0xffffffff)>>>0; }
function zip(files) {
 const chunks=[], central=[]; let offset=0;
 for(const [name,text] of Object.entries(files)){
  const n=Buffer.from(name), raw=Buffer.from(text), data=deflateRawSync(raw), crc=crc32(raw);
  const a=Buffer.alloc(30), b=Buffer.alloc(46);
  a.writeUInt32LE(0x04034b50,0); a.writeUInt16LE(20,4); a.writeUInt16LE(8,8); a.writeUInt16LE(0x5c21,12); a.writeUInt32LE(crc,14); a.writeUInt32LE(data.length,18); a.writeUInt32LE(raw.length,22); a.writeUInt16LE(n.length,26);
  b.writeUInt32LE(0x02014b50,0); b.writeUInt16LE(20,4); b.writeUInt16LE(20,6); b.writeUInt16LE(8,10); b.writeUInt16LE(0x5c21,14); b.writeUInt32LE(crc,16); b.writeUInt32LE(data.length,20); b.writeUInt32LE(raw.length,24); b.writeUInt16LE(n.length,28); b.writeUInt32LE(offset,42);
  chunks.push(a,n,data); central.push(b,n); offset+=a.length+n.length+data.length;
 }
 const dir=Buffer.concat(central), end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(Object.keys(files).length,8);end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...chunks,dir,end]);
}
const out = new URL('../public/downloads/', import.meta.url);mkdirSync(out,{recursive:true});
for(const [target,key] of Object.entries(keys)){
 const manifest=JSON.parse(original['manifest.json']);
 manifest.key=key; manifest.version='1.0.3'; manifest.content_scripts[0].matches=['https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx*']; manifest.description='Citizen-controlled complaint form assistant for '+({'opera-gx':'Opera GX',chrome:'Chrome',edge:'Edge'}[target])+'.';
 manifest.externally_connectable.matches=origins.map(origin=>{const u=new URL(origin);return u.protocol+'//'+u.hostname+'/*'});
 let worker=original['worker.js'].replace('["http://localhost:4173"]',JSON.stringify(origins)).replace('browserTarget: "chrome"','browserTarget: '+JSON.stringify(target));
 if(!worker.includes(JSON.stringify(origins)) || !worker.includes('browserTarget: '+JSON.stringify(target)))throw new Error('Extension patch failed');
 const retryCase = '        case "GB_OPEN": {';
 if (!worker.includes(retryCase)) throw new Error('Retry patch mismatch');
 worker=worker.replace(retryCase,`        case "GB_RETRY": {
          const job = await read();
          if (!job?.draft || job.tabId === void 0 || job.state === "opening" || job.state === "filling") return { ok: false };
          const tab = await chrome.tabs.get(job.tabId).catch(() => null);
          if (tab?.url !== PORTAL_URL) return { ok: false };
          job.state = "opening";
          job.deadline = Math.min(job.expiresAt, Date.now() + OPEN_TIMEOUT);
          delete job.portalDocument;
          await save(job);
          try {
            const response = await chrome.tabs.sendMessage(job.tabId, { type: "GB_RETRY_FILL" }, { frameId: 0 });
            if (!response?.ok) throw new Error("Content unavailable");
            return { ok: true };
          } catch { await finish(job, { filledFields: [], issues: ["PORTAL_UNAVAILABLE"] }); return { ok: false }; }
        }
`+retryCase);
 function patchWorker(oldText,newText) {
  if(!worker.includes(oldText)) throw new Error('Worker URL patch mismatch: '+oldText);
  worker=worker.replace(oldText,newText);
 }
 patchWorker('var PORTAL_ORIGIN = new URL(PORTAL_URL).origin;', `var PORTAL_ORIGIN = new URL(PORTAL_URL).origin;
  function isPortalUrl(value) {
    if (typeof value !== "string") return false;
    try {
      const url = new URL(value);
      if (url.origin + url.pathname !== PORTAL_URL || url.username || url.password || url.hash) return false;
      const entries = [...url.searchParams.entries()];
      return entries.length === 0 || (entries.length === 1 && entries[0][0] === "Agree" && entries[0][1] === "'Yes'");
    } catch { return false; }
  }`);
 patchWorker('tab?.url !== PORTAL_URL','!isPortalUrl(tab?.url)');
 patchWorker('tab?.url === PORTAL_URL || tab?.pendingUrl === PORTAL_URL','isPortalUrl(tab?.url) || isPortalUrl(tab?.pendingUrl)');
 patchWorker('sender.url !== PORTAL_URL','!isPortalUrl(sender.url)');
 patchWorker('message.type === "GB_CLAIM" && only(message, ["type"]) && job.state === "opening"','message.type === "GB_CLAIM" && only(message, ["type"]) && (job.state === "opening" || (job.state === "filling" && job.portalDocument !== sender.documentId))');
 const popupHtml=original['popup.html'].replace('<button id="copy"','<button id="retry" type="button" hidden>Retry autofill</button>\n        <button id="copy"');
 const popupJs=original['popup.js'].replace('    copy.hidden = !active;','    copy.hidden = !active;\n    el("retry").hidden = !active || ["opening", "filling"].includes(active.status.state);').replace('  review.addEventListener','  el("retry").addEventListener("click", async () => {\n    try { const r = await chrome.runtime.sendMessage({type:"GB_RETRY"}); if (!r?.ok) throw new Error(); await refresh(); } catch { feedback.textContent="Retry unavailable. Keep the original official form open, or send a fresh approved draft."; }\n  });\n  review.addEventListener').replace('The description must have 200\\u20131,000 characters for autofill.','Check the portal description length requirement before submitting.');
 if(!popupHtml.includes('id="retry"')||!popupJs.includes('GB_RETRY'))throw new Error('Retry popup patch mismatch');
 let adapter=readFileSync(new URL('../extension/portal-adapter-v102.js',import.meta.url),'utf8');
 const portalGuard='const onPortal = () => location.origin + location.pathname === PORTAL && window.top === window;';
 if(!adapter.includes(portalGuard)) throw new Error('Content URL patch mismatch');
 adapter=adapter.replace(portalGuard,`const onPortal = () => {
   const entries = [...new URL(location.href).searchParams.entries()];
   return location.origin + location.pathname === PORTAL && !location.hash && window.top === window && (entries.length === 0 || (entries.length === 1 && entries[0][0] === 'Agree' && entries[0][1] === "'Yes'"));
 };`);
 const archive=zip({...original,'manifest.json':JSON.stringify(manifest,null,2)+'\n','worker.js':worker,'content.js':adapter,'popup.html':popupHtml,'popup.js':popupJs});
 writeFileSync(new URL('grievance-bridge-'+target+'.zip',out),archive);
 const id=[...createHash('sha256').update(Buffer.from(key,'base64')).digest('hex').slice(0,32)].map(c=>String.fromCharCode(97+parseInt(c,16))).join('');
 console.log('Built '+target+' ('+id+') '+archive.length+' bytes');
}

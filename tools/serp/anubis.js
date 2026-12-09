// usage: node anubis.js <randomData> <difficulty>  -> prints "<nonce> <hexhash>" (multi-threaded)
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads'); const c=require('crypto');
if(isMainThread){ const [,,rd,ds]=process.argv; const W=Math.max(2,require('os').cpus().length-2); let done=false; const ws=[];
 for(let k=0;k<W;k++){ const w=new Worker(__filename,{workerData:{rd,d:+ds,k,W}}); ws.push(w); w.on('message',m=>{ if(done) return; done=true; console.log(m); ws.forEach(x=>x.terminate()); }); } }
else { const {rd,d,k,W}=workerData; const zb=Math.floor(d/2), odd=d%2!==0;
 for(let n=k;;n+=W){ const h=c.createHash('sha256').update(rd+n).digest(); let ok=true; for(let i=0;i<zb;i++){ if(h[i]!==0){ ok=false; break } } if(ok&&odd&&(h[zb]>>4)!==0) ok=false; if(ok){ parentPort.postMessage(n+' '+h.toString('hex')); break } } }
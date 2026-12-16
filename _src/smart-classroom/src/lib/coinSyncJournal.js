// Separate IndexedDB database. Leaves the historical balance database untouched.
export function openCoinSyncJournal() {
  let opening
  function db() {
    return opening ||= new Promise((resolve,reject)=>{
      const req=indexedDB.open('smart-classroom-coin-sync',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('state')
      req.onsuccess=()=>{ const handle=req.result; handle.onversionchange=()=>{handle.close();opening=null}; resolve(handle) }
      req.onerror=req.onblocked=()=>{opening=null; reject(new Error('coin-journal-unavailable'))}
    })
  }
  async function transaction(mode, work) {
    const handle=await db()
    return new Promise((resolve,reject)=>{
      const tx=handle.transaction('state',mode), s=tx.objectStore('state')
      let result
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(tx.error||new Error('coin-journal-unavailable'))
      work(s,x=>{result=x})
    })
  }
  return {
    get: key=>transaction('readonly',(s,done)=>{const r=s.get(key);r.onsuccess=()=>done(r.result)}),
    set: (key,value)=>transaction('readwrite',s=>s.put(value,key)),
    addOrFind: (key,value)=>transaction('readwrite',(s,done)=>{const r=s.get(key);r.onsuccess=()=>{if(r.result!==undefined)done(r.result);else{s.add(value,key);done(value)}}}),
    removeIf: (key,prop,id)=>transaction('readwrite',s=>{const r=s.get(key);r.onsuccess=()=>{if(r.result?.[prop]===id)s.delete(key)}}),
  }
}

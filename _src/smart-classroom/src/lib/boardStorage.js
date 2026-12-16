// Per-origin, per-signed-in-account workspace. Uploads stay on the device.
let opening
function boardDb() {
  return opening ||= new Promise((resolve,reject)=>{
    const req=indexedDB.open('smart-classroom-whiteboard',1)
    req.onupgradeneeded=()=>{
      const files=req.result.createObjectStore('items',{keyPath:['owner','id']})
      files.createIndex('owner','owner')
      req.result.createObjectStore('layout')
    }
    req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null};resolve(db)}
    req.onerror=req.onblocked=()=>{opening=null;reject(new Error('whiteboard-storage-unavailable'))}
  })
}
async function transaction(names,mode,use) {
  const db=await boardDb()
  return new Promise((resolve,reject)=>{
    const t=db.transaction(names,mode)
    let result
    t.oncomplete=()=>resolve(result)
    t.onabort=()=>reject(t.error||new Error('whiteboard-storage-unavailable'))
    try{use(t,x=>{result=x})}catch(e){t.abort();reject(e)}
  })
}
export function loadBoardWorkspace(owner) {
  return transaction(['items','layout'],'readonly',(t,done)=>{
    const items=t.objectStore('items').index('owner').getAll(IDBKeyRange.only(owner))
    const layout=t.objectStore('layout').get(owner)
    layout.onsuccess=()=>done({items:items.result.sort((a,b)=>a.created-b.created),layout:layout.result||{}})
  })
}
export function addBoardItems(owner,items,layout) {
  return transaction(['items','layout'],'readwrite',t=>{
    const entries=t.objectStore('items')
    for (const item of items) entries.add({...item,owner})
    t.objectStore('layout').put(layout,owner)
  })
}
export function closeBoardItem(owner,id,layout) {
  return transaction(['items','layout'],'readwrite',t=>{
    t.objectStore('items').delete([owner,id])
    t.objectStore('layout').put(layout,owner)
  })
}
export function saveBoardLayout(owner,layout) {
  return transaction('layout','readwrite',t=>{t.objectStore('layout').put(layout,owner)})
}

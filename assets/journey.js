// Pure, preview-only discovery state. No commerce, accounts or tracking.
export function toggleSaved(ids,id){return ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]}
export function chooseDestination(ids,visited,random=Math.random){const fresh=ids.filter(id=>!visited.includes(id));const pool=fresh.length?fresh:ids;return pool.length?pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))]:null}
export function sanitizeIds(value,allowed){return Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&allowed.includes(x)))]:[]}
export function itemId(realm,index){return realm+':'+index}

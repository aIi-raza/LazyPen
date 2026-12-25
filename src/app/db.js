// Projects and the profile live in this browser's IndexedDB (or in memory if that is blocked).
// The database name is from the first version of LazyPen; changing it would lose everyone's projects.
const DB={db:null,mem:new Map(),kv:new Map(),
  async open(){if(this.db!==null)return;
    try{this.db=await new Promise((ok,no)=>{const r=indexedDB.open("handwriting-studio",2);
      r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("projects"))d.createObjectStore("projects",{keyPath:"id"});if(!d.objectStoreNames.contains("kv"))d.createObjectStore("kv")};
      r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){this.db=false}},
  read(store,run,fallback){return new Promise(ok=>{const q=run(this.db.transaction(store).objectStore(store));q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(fallback)})},
  write(store,run){return new Promise(ok=>{const t=this.db.transaction(store,"readwrite");run(t.objectStore(store));t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)})},
  async all(){await this.open();return this.db?this.read("projects",s=>s.getAll(),[]):[...this.mem.values()]},
  async put(p){await this.open();if(!this.db){this.mem.set(p.id,p);return true}return this.write("projects",s=>s.put(p))},
  async del(id){await this.open();if(!this.db){this.mem.delete(id);return true}return this.write("projects",s=>s.delete(id))},
  async kget(k){await this.open();return this.db?this.read("kv",s=>s.get(k)):this.kv.get(k)},
  async kset(k,v){await this.open();if(!this.db){this.kv.set(k,v);return true}return this.write("kv",s=>s.put(v,k))}
};
export default DB;

/**
 * IndexedDB storage backend for the SQLite worker (T-201b): used when OPFS
 * is unavailable. WebKitGTK — the engine inside the Tauri desktop window —
 * exposes no `navigator.storage`, so without this backend the desktop app
 * silently kept all data in memory and lost it on every restart. The whole
 * database file is stored as a single ArrayBuffer under one key; each flush
 * overwrites it, mirroring the OPFS full-file flush.
 */

export type StorageKind = 'opfs' | 'indexeddb' | 'memory'
export type StorageMode = 'opfs-sync' | 'opfs-writable' | 'indexeddb' | 'memory'

export interface WorkerStorage {
  kind: StorageKind
  mode: StorageMode
  write: (data: Uint8Array) => void | Promise<void>
}

const DB_NAME = 'stokku'
const STORE = 'db'
const KEY = 'stokku.db'

/**
 * Open the stokku database file in IndexedDB. Returns null when IndexedDB
 * is unavailable (Node, some hardened browsers) or fails to open, so the
 * caller can fall back to memory.
 */
export async function openIdbStorage(): Promise<{
  storage: WorkerStorage
  existing: Uint8Array | null
} | null> {
  if (typeof indexedDB === 'undefined') return null
  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const rq = indexedDB.open(DB_NAME, 1)
      rq.onupgradeneeded = () => {
        if (!rq.result.objectStoreNames.contains(STORE)) rq.result.createObjectStore(STORE)
      }
      rq.onsuccess = () => resolve(rq.result)
      rq.onerror = () => reject(rq.error ?? new Error('IndexedDB open failed'))
    })
    const existing = await new Promise<Uint8Array | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const rq = tx.objectStore(STORE).get(KEY)
      rq.onsuccess = () => {
        const v = rq.result
        resolve(v instanceof ArrayBuffer ? new Uint8Array(v) : null)
      }
      rq.onerror = () => reject(rq.error)
    })
    let chain: Promise<void> = Promise.resolve()
    return {
      existing,
      storage: {
        kind: 'indexeddb',
        mode: 'indexeddb',
        write: (data) => {
          chain = chain
            .then(async () => {
              const bytes = data.slice().buffer
              await new Promise<void>((resolve, reject) => {
                const tx = db.transaction(STORE, 'readwrite')
                tx.objectStore(STORE).put(bytes, KEY)
                tx.oncomplete = () => resolve()
                tx.onabort = () => reject(tx.error)
                tx.onerror = () => reject(tx.error)
              })
            })
            .catch((err: unknown) => {
              // A failed flush must be visible, not silent.
              console.error('[stokku] IndexedDB flush failed:', err)
            })
          return chain
        },
      },
    }
  } catch {
    return null
  }
}

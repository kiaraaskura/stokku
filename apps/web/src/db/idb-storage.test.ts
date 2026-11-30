/**
 * Tests for the IndexedDB storage backend (T-201b) with a minimal fake
 * IndexedDB: the module-level `records` map survives between openIdbStorage()
 * calls, which is what a real browser gives us across restarts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openIdbStorage } from './idb-storage'

// ---- tiny fake IndexedDB (only what idb-storage.ts uses) ----

type Records = Map<string, unknown>

class FakeRequest {
  result: unknown = undefined
  error: unknown = null
  onsuccess: (() => void) | null = null
  onerror: (() => void) | null = null
  fire(result: unknown): void {
    this.result = result
    queueMicrotask(() => this.onsuccess?.())
  }
}

class FakeStore {
  constructor(private records: Records) {}
  get(key: string): FakeRequest {
    const rq = new FakeRequest()
    rq.fire(this.records.has(key) ? this.records.get(key) : undefined)
    return rq
  }
  put(value: unknown, key: string): FakeRequest {
    const rq = new FakeRequest()
    this.records.set(key, value)
    rq.fire(undefined)
    return rq
  }
}

class FakeTransaction {
  store: FakeStore
  error: unknown = null
  oncomplete: (() => void) | null = null
  onabort: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(records: Records) {
    this.store = new FakeStore(records)
    queueMicrotask(() => this.oncomplete?.())
  }
  objectStore(): FakeStore {
    return this.store
  }
}

class FakeDatabase {
  objectStoreNames = { contains: () => true }
  constructor(private records: Records) {}
  createObjectStore(): void {}
  transaction(_store: string, _mode: 'readonly' | 'readwrite'): FakeTransaction {
    return new FakeTransaction(this.records)
  }
}

class FakeIndexedDB {
  /** Persists for the whole test file: stands in for browser storage. */
  records: Records = new Map()
  open(_name: string, _version: number): FakeRequest {
    const rq = new FakeRequest()
    rq.fire(new FakeDatabase(this.records))
    return rq
  }
}

// Node has no indexedDB; install the fake for these tests.
const globalObj = globalThis as unknown as { indexedDB: unknown }

beforeEach(() => {
  globalObj.indexedDB = new FakeIndexedDB()
})

afterEach(() => {
  delete globalObj.indexedDB
  vi.restoreAllMocks()
})

describe('openIdbStorage', () => {
  it('reports the database as persisted with mode indexeddb', async () => {
    const opened = await openIdbStorage()
    expect(opened).not.toBeNull()
    expect(opened!.storage.kind).toBe('indexeddb')
    expect(opened!.storage.mode).toBe('indexeddb')
    expect(opened!.existing).toBeNull()
  })

  it('round-trips bytes across a reopen (restart)', async () => {
    const first = await openIdbStorage()
    const bytes = new Uint8Array([1, 2, 3, 250, 251])
    await first!.storage.write(bytes)

    // A fresh open, as after an app restart: no OPFS in WebKitGTK, so this
    // is the path the desktop window takes every launch.
    const second = await openIdbStorage()
    expect(second!.existing).not.toBeNull()
    expect(Array.from(second!.existing!)).toEqual(Array.from(bytes))
  })

  it('serializes concurrent writes and keeps the last one', async () => {
    const opened = await openIdbStorage()
    const a = new Uint8Array([10])
    const b = new Uint8Array([20, 21])
    const p1 = opened!.storage.write(a)
    const p2 = opened!.storage.write(b)
    await Promise.all([p1, p2])
    const records = (globalObj.indexedDB as FakeIndexedDB).records
    const stored = records.get('stokku.db') as ArrayBuffer
    expect(Array.from(new Uint8Array(stored))).toEqual([20, 21])
  })

  it('returns null when indexedDB is missing (Node, hardened browsers)', async () => {
    delete globalObj.indexedDB
    const opened = await openIdbStorage()
    expect(opened).toBeNull()
  })

  it('a failing flush is reported, not silent', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const opened = await openIdbStorage()
    // Make put throw inside the write chain.
    const original = FakeStore.prototype.put
    FakeStore.prototype.put = function broken(): FakeRequest {
      throw new Error('disk full')
    }
    await opened!.storage.write(new Uint8Array([5]))
    await new Promise((r) => setTimeout(r, 0))
    FakeStore.prototype.put = original
    expect(err).toHaveBeenCalled()
  })
})

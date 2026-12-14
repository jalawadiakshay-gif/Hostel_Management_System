// Minimal in-memory implementation of the Firestore Admin API surface used by
// the backend models. It lets the API tests run without the Firestore emulator
// (which needs Java 21). Run `npm run test:emulator` to test against real Firestore.
import { randomBytes } from 'node:crypto';

const clone = (value) => {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(clone);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, clone(inner)]));
  }
  return value;
};

const stripUndefined = (data) => Object.fromEntries(
  Object.entries(data).filter(([, value]) => value !== undefined),
);

const autoId = () => randomBytes(10).toString('hex');

class Snapshot {
  constructor(id, data) {
    this.id = id;
    this.exists = data !== undefined;
    this._data = data;
  }

  data() {
    return this.exists ? clone(this._data) : undefined;
  }
}

class DocRef {
  constructor(store, collection, id) {
    this.store = store;
    this.collection = collection;
    this.id = id;
  }

  get table() {
    if (!this.store.has(this.collection)) this.store.set(this.collection, new Map());
    return this.store.get(this.collection);
  }

  async get() {
    return new Snapshot(this.id, this.table.get(this.id));
  }

  async set(data) {
    this.table.set(this.id, clone(stripUndefined(data)));
  }

  async update(patch) {
    const current = this.table.get(this.id);
    if (!current) {
      const error = new Error(`5 NOT_FOUND: No document to update: ${this.collection}/${this.id}`);
      error.code = 5;
      throw error;
    }
    this.table.set(this.id, { ...current, ...clone(stripUndefined(patch)) });
  }

  async delete() {
    this.table.delete(this.id);
  }
}

class Query {
  constructor(store, collection, filters = [], max = Infinity) {
    this.store = store;
    this.collectionName = collection;
    this.filters = filters;
    this.max = max;
  }

  where(field, op, value) {
    if (op !== '==') throw new Error(`fakeFirestore supports only "==" filters (got ${op})`);
    return new Query(this.store, this.collectionName, [...this.filters, [field, value]], this.max);
  }

  limit(max) {
    return new Query(this.store, this.collectionName, this.filters, max);
  }

  matches() {
    const table = this.store.get(this.collectionName) || new Map();
    return [...table.entries()]
      .filter(([, data]) => this.filters.every(([field, value]) => data[field] === value))
      .slice(0, this.max);
  }

  async get() {
    const docs = this.matches().map(([id, data]) => new Snapshot(id, data));
    return { empty: docs.length === 0, size: docs.length, docs };
  }

  count() {
    return { get: async () => ({ data: () => ({ count: this.matches().length }) }) };
  }
}

class CollectionRef extends Query {
  doc(id = autoId()) {
    return new DocRef(this.store, this.collectionName, id);
  }

  async add(data) {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
}

export const createFakeFirestore = () => {
  const store = new Map();

  return {
    settings() {},
    collection: (name) => new CollectionRef(store, name),
    getAll: (...refs) => Promise.all(refs.map((ref) => ref.get())),
    batch() {
      const operations = [];
      return {
        set: (ref, data) => operations.push(() => ref.set(data)),
        update: (ref, data) => operations.push(() => ref.update(data)),
        delete: (ref) => operations.push(() => ref.delete()),
        commit: async () => {
          for (const operation of operations) await operation();
        },
      };
    },
    // Node runs these callbacks without interleaving awaits on the same data in
    // the tests, so applying writes after the callback is a faithful stand-in.
    async runTransaction(callback) {
      const writes = [];
      const transaction = {
        get: (target) => target.get(),
        set: (ref, data) => writes.push(() => ref.set(data)),
        update: (ref, data) => writes.push(() => ref.update(data)),
        delete: (ref) => writes.push(() => ref.delete()),
      };
      const result = await callback(transaction);
      for (const write of writes) await write();
      return result;
    },
    clear: () => store.clear(),
  };
};

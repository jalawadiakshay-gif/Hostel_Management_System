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

// Read a dotted path such as "feedback.rating".
const readPath = (data, path) => path.split('.').reduce(
  (value, key) => (value && typeof value === 'object' ? value[key] : undefined),
  data,
);

// Firestore orders values of different types by type first.
const typeRank = (value) => {
  if (value === null) return 0;
  if (typeof value === 'boolean') return 1;
  if (typeof value === 'number') return 2;
  if (value instanceof Date) return 3;
  if (typeof value === 'string') return 4;
  return 5;
};

const compareValues = (a, b) => {
  const rankDifference = typeRank(a) - typeRank(b);
  if (rankDifference !== 0) return rankDifference;
  if (a instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'string') return a.localeCompare(b);
  if (typeof a === 'number' || typeof a === 'boolean') return Number(a) - Number(b);
  return 0;
};

const sameValue = (a, b) => typeRank(a) === typeRank(b) && compareValues(a, b) === 0;

const FILTERS = {
  '==': (value, expected) => value !== undefined && sameValue(value, expected),
  in: (value, expected) => value !== undefined && expected.some((option) => sameValue(value, option)),
  // Range filters match only values of the same type, as in Firestore.
  '>': (value, expected) => value !== undefined && typeRank(value) === typeRank(expected) && compareValues(value, expected) > 0,
  '>=': (value, expected) => value !== undefined && typeRank(value) === typeRank(expected) && compareValues(value, expected) >= 0,
  '<': (value, expected) => value !== undefined && typeRank(value) === typeRank(expected) && compareValues(value, expected) < 0,
  '<=': (value, expected) => value !== undefined && typeRank(value) === typeRank(expected) && compareValues(value, expected) <= 0,
};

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
  constructor(store, collection, options = {}) {
    this.store = store;
    this.collectionName = collection;
    this.options = { filters: [], order: [], max: Infinity, after: null, ...options };
  }

  with(changes) {
    return new Query(this.store, this.collectionName, { ...this.options, ...changes });
  }

  where(field, op, value) {
    if (!FILTERS[op]) throw new Error(`fakeFirestore does not support the "${op}" filter`);
    return this.with({ filters: [...this.options.filters, { field, op, value }] });
  }

  orderBy(field, direction = 'asc') {
    return this.with({ order: [...this.options.order, { field, direction }] });
  }

  limit(max) {
    return this.with({ max });
  }

  startAfter(snapshot) {
    return this.with({ after: snapshot.id });
  }

  matches() {
    const table = this.store.get(this.collectionName) || new Map();
    let rows = [...table.entries()].filter(([, data]) => this.options.filters
      .every(({ field, op, value }) => FILTERS[op](readPath(data, field), value)));

    if (this.options.order.length > 0) {
      // Documents without an ordered field are left out, as in Firestore.
      rows = rows.filter(([, data]) => this.options.order.every(({ field }) => readPath(data, field) !== undefined));
      rows.sort(([idA, a], [idB, b]) => {
        for (const { field, direction } of this.options.order) {
          const difference = compareValues(readPath(a, field), readPath(b, field));
          if (difference !== 0) return direction === 'desc' ? -difference : difference;
        }
        const last = this.options.order.at(-1).direction;
        return last === 'desc' ? idB.localeCompare(idA) : idA.localeCompare(idB);
      });
    }

    if (this.options.after) {
      const index = rows.findIndex(([id]) => id === this.options.after);
      if (index >= 0) rows = rows.slice(index + 1);
    }

    return rows.slice(0, this.options.max);
  }

  async get() {
    const docs = this.matches().map(([id, data]) => new Snapshot(id, data));
    return { empty: docs.length === 0, size: docs.length, docs };
  }

  count() {
    return { get: async () => ({ data: () => ({ count: this.matches().length }) }) };
  }

  // Supports AggregateField.count(), .sum(field) and .average(field).
  aggregate(spec) {
    return {
      get: async () => {
        const rows = this.matches().map(([, data]) => data);
        const result = Object.fromEntries(Object.entries(spec).map(([alias, field]) => {
          if (field.aggregateType === 'count') return [alias, rows.length];
          const numbers = rows.map((data) => readPath(data, field._field)).filter((value) => typeof value === 'number');
          const sum = numbers.reduce((total, value) => total + value, 0);
          if (field.aggregateType === 'sum') return [alias, sum];
          return [alias, numbers.length ? sum / numbers.length : null];
        }));
        return { data: () => result };
      },
    };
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
  let transactionQueue = Promise.resolve();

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
    // Transactions run one at a time and apply their writes when the callback
    // finishes. Firestore gives the same guarantee for transactions that touch
    // the same documents, which the tests of parallel requests rely on.
    runTransaction(callback) {
      const run = async () => {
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
      };
      const result = transactionQueue.then(run);
      transactionQueue = result.catch(() => {});
      return result;
    },
    clear: () => store.clear(),
    // Test helper: change stored fields directly (for example to age a complaint).
    patch: (collection, id, changes) => {
      const table = store.get(collection);
      table.set(id, { ...table.get(id), ...clone(changes) });
    },
  };
};

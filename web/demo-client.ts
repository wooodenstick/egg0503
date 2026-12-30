import type { Lab } from "./main";
declare const __DEMO_HASH__: string, __SEED__: Lab, __WORKER__: string;
type Edition = { revision: number; edition: number; date: string };
type RecordSet = {
  sequence: number;
  lab: Lab;
  editions: Edition[];
  reports: any[];
};
let db: IDBDatabase,
  state: RecordSet,
  worker: Worker | undefined,
  failed = false;
let queue = Promise.resolve();
let ready: Promise<void> | undefined;
function request<T>(q: IDBRequest<T>) {
  return new Promise<T>((ok, no) => {
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
}
export function prepareSimulation() {
  if (worker || typeof __WORKER__ === "undefined") return;
  const engine = (worker = new Worker(__WORKER__));
  engine.onerror = () => {
    engine.terminate();
    worker = undefined;
  };
}
function calculate(message: object): Promise<any> {
  return new Promise((ok, no) => {
    const w = (worker ??= new Worker(__WORKER__));
    const reset = () => {
      w.terminate();
      worker = undefined;
    };
    w.onerror = () => {
      reset();
      no(Error("Simulation unavailable. Check your connection and retry."));
    };
    w.onmessage = ({ data }) => {
      if (data.error) {
        reset();
        no(Error(data.error));
      } else ok(data.result);
    };
    w.postMessage(message);
  });
}
async function open() {
  const q = indexedDB.open("golden-egg-mock-" + __DEMO_HASH__, 2);
  q.onupgradeneeded = () => {
    for (const store of ["records", "snapshot"])
      if (!q.result.objectStoreNames.contains(store))
        q.result.createObjectStore(store);
  };
  q.onblocked = () => window.dispatchEvent(new Event("ledgerblocked"));
  db = await request(q);
  db.onversionchange = () => db.close();
  const tx = db.transaction(["records", "snapshot"]);
  const [length, cache] = await Promise.all([
    request(tx.objectStore("records").count()),
    request(tx.objectStore("snapshot").get(0)),
  ]);
  if (cache?.sequence === length) {
    state = cache;
    return;
  }
  state = { sequence: 0, lab: __SEED__, editions: [], reports: [] };
  if (length) {
    // One-time migration of the original append-only ledger. No synthetic replacement.
    const log = await request(
      db.transaction("records").objectStore("records").getAll(),
    );
    const restored = await calculate({ log });
    state = { ...restored, sequence: log.length };
    await persist(state);
  }
}
function persist(next: RecordSet, entry?: string) {
  return new Promise<void>((ok, no) => {
    const tx = db.transaction(["records", "snapshot"], "readwrite");
    const records = tx.objectStore("records");
    if (entry) records.add(entry, state.sequence);
    else {
      const size = records.count();
      size.onsuccess = () => {
        if (size.result !== next.sequence) tx.abort();
      };
    }
    tx.objectStore("snapshot").put(next, 0);
    tx.oncomplete = () => {
      state = next;
      ok();
    };
    tx.onabort = () => {
      failed = true;
      no(
        Error("Browser storage changed or is full. Reload before continuing."),
      );
    };
  });
}
async function run(path: string, body?: any) {
  await (ready ??= open());
  if (failed) throw Error("Reload to read the latest ledger.");
  const { lab, editions, reports, sequence } = state;
  if (!body) {
    if (path === "lab") return lab;
    if (path === "editions") return editions;
    if (path === "backtests")
      return reports
        .map(({ record, asof, slip, revision }) => ({
          id: record,
          asof,
          slip,
          revision,
        }))
        .reverse();
    if (path.startsWith("backtests/"))
      return reports[Number(path.split("/")[1]) - 1];
    throw Error("Available only on the desktop installation.");
  }
  if (body.revision !== lab.revision)
    throw Error("The simulation changed. Refresh before continuing.");
  const next = { ...state, sequence: sequence + 1 };
  let result;
  if (path === "editions") {
    if (
      editions.some(
        (e) => e.revision === body.revision && e.edition === body.edition,
      )
    )
      return { recorded: true };
    next.editions = [{ ...body, date: lab.dates[lab.t] }, ...editions];
    result = { recorded: true };
  } else {
    result = await calculate({ path, body, lab, reportCount: reports.length });
    if (path === "backtest") next.reports = [...reports, result];
    else {
      next.lab = result;
      if (body.action === "restart") next.reports = [];
    }
  }
  await persist(next, JSON.stringify({ path, body }));
  return result;
}
export function demoRequest(path: string, body?: object) {
  const next = queue.then(() => run(path, body));
  queue = next.then(
    () => {},
    () => {},
  );
  return next;
}

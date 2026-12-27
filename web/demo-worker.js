importScripts("/assets/runtime/pyodide.js");
let engine,
  db,
  sequence = 0;
async function start() {
  const py = await loadPyodide({ indexURL: "/assets/runtime/" });
  const { hash, sources } = await (await fetch("/assets/engine.json")).json();
  for (const [name, source] of Object.entries(sources))
    py.FS.writeFile("/home/pyodide/" + name + ".py", source);
  py.globals.set("engine_id", hash);
  py.runPython(sources.demo_engine);
  engine = py.globals.get("answer");
  db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("golden-egg-mock-" + hash, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const records = await new Promise((resolve, reject) => {
    const rq = db.transaction("records").objectStore("records").getAll();
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
  });
  for (const raw of records) {
    engine(raw);
    sequence++;
  }
}
const ready = start();
let queue = Promise.resolve();
let fault = false;
onmessage = ({ data }) => {
  queue = queue.then(async () => {
    try {
      await ready;
      if (fault)
        throw Error("Reload this demo to read the latest local history.");
      const raw = JSON.stringify(data);
      const result = JSON.parse(engine(raw));
      if (data.body) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction("records", "readwrite");
          tx.objectStore("records").add(raw, sequence);
          tx.oncomplete = () => {
            sequence++;
            resolve();
          };
          tx.onabort = () => {
            fault = true;
            reject(
              Error("Storage changed or is full. Reload before continuing."),
            );
          };
        });
      }
      postMessage({ id: data.id, result });
    } catch (error) {
      postMessage({
        id: data.id,
        error: String(error.message).trim().split("\n").pop(),
      });
    }
  });
};

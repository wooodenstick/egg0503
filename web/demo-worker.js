// Loaded only for a simulation command, backtest or legacy ledger migration.
importScripts("./runtime/pyodide.js");
async function start() {
  const runtime = new URL("./runtime/", self.location.href).href;
  const [py, { hash, sources }] = await Promise.all([
    loadPyodide({ indexURL: runtime }),
    fetch("./engine.json").then((r) => r.json()),
  ]);
  for (const [name, source] of Object.entries(sources))
    py.FS.writeFile("/home/pyodide/" + name + ".py", source);
  py.globals.set("engine_id", hash);
  py.runPython(sources.demo_engine);
  py.runPython(`
def compute(raw):
    global t,limits,mode,rev,events,archive,reports
    data=json.loads(raw)
    if "log" in data:
        initialise()
        for record in data["log"]:
            request=json.loads(record)
            dispatch(request["path"],request["body"])
        return json.dumps(dict(lab=state(),editions=dispatch("editions",None),reports=reports))
    saved=data["lab"]
    t,limits,mode,rev,events,archive=(saved[k] for k in ("t","limits","mode","revision","events","archive"))
    reports=[None]*data["reportCount"]
    return answer(raw)
`);
  return py.globals.get("compute");
}
const ready = start();
onmessage = async ({ data }) => {
  try {
    const calculate = await ready;
    postMessage({ result: JSON.parse(calculate(JSON.stringify(data))) });
  } catch (e) {
    postMessage({ error: String(e.message).trim().split("\n").pop() });
  }
};

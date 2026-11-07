/// <reference lib="webworker" />
import { searchUnion, type UnionQuery } from "./finder-expr";

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (ev: MessageEvent<UnionQuery>) => {
  try {
    const result = searchUnion(ev.data, (t) => ctx.postMessage({ type: "progress", t }));
    ctx.postMessage({ type: "done", result });
  } catch (err) {
    ctx.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};

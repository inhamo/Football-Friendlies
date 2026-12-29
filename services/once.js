// Two quick taps on "Save" must not make two teams. While a request is still
// running, asking for exactly the same thing again returns the same request.
const running = new Map();
export function once(run) {
  return (...args) => {
    let key;
    try {
      key = `${run.name}:${JSON.stringify(args)}`;
    } catch {
      return run(...args);
    }
    if (running.has(key)) return running.get(key);
    const request = run(...args).finally(() => running.delete(key));
    running.set(key, request);
    return request;
  };
}

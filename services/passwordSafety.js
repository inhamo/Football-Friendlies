// Has this password been stolen from another website before? Only the first five
// characters of its fingerprint are sent, never the password, so nobody learns it.
export async function stolenPassword(password) {
  try {
    const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const print = [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 2500);
    const answer = await fetch(`https://api.pwnedpasswords.com/range/${print.slice(0, 5)}`, { signal: stop.signal });
    clearTimeout(timer);
    if (!answer.ok) return false;
    const line = (await answer.text()).split("\n").find((row) => row.startsWith(print.slice(5)));
    return Boolean(line) && Number(line.split(":")[1]) >= 10;
  } catch {
    return false; // no connection to the list never stops anyone from joining
  }
}

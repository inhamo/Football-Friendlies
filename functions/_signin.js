// Sign-in windows open under the Grassroots address. This passes the sign-in
// helper pages through, and nothing else.
const ALLOWED = /^\/__\/(auth\/(handler|handler\.js|experiments\.js|iframe|iframe\.js|links|links\.js|action|widget\/[\w./-]+)|firebase\/init\.json)$/;
export async function signin({ request, env }) {
  const url = new URL(request.url);
  const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  if (!project || !ALLOWED.test(url.pathname) || url.pathname.includes("..") || !["GET", "POST", "HEAD"].includes(request.method)) return new Response("Not found", { status: 404 });
  const home = `https://${project}.firebaseapp.com`;
  const headers = new Headers();
  for (const name of ["accept", "accept-language", "content-type", "user-agent"]) if (request.headers.get(name)) headers.set(name, request.headers.get(name));
  const answer = await fetch(home + url.pathname + url.search, { method: request.method, headers, body: request.method === "POST" ? await request.arrayBuffer() : undefined, redirect: "manual" });
  const out = new Headers(answer.headers);
  out.delete("set-cookie");
  out.delete("content-encoding");
  out.delete("content-length");
  const to = out.get("location");
  if (to?.startsWith(home)) out.set("location", url.origin + to.slice(home.length));
  return new Response(answer.body, { status: answer.status, headers: out });
}

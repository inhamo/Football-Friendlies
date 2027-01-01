// The phone app is not in the stores yet; it only tells other people's phones.
import { firebaseAuth } from "./firebaseClient";

export const pushState = async () => "none";
export const turnOnPush = async () => "none";
export const turnOffPush = async () => "none";
export const keepPush = async () => {};
export const restPush = async () => {};
export const forgetPush = async () => {};
export const onPushOpen = () => () => {};
export const onPushNews = () => () => {};
export async function tellPhones(kind, id) {
  try {
    const token = await firebaseAuth?.currentUser?.getIdToken();
    if (!token || !id) return;
    await fetch("https://alone-grassroots.pages.dev/api/push", { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ do: "tell", kind, id }) });
  } catch {}
}
export const openedForCall = false;

// What people type is kept until it is sent, so Back, a phone call or a dead
// battery never costs them a form. Only on this device. Never passwords.
import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "./storage";

const KEY = "grassroots.drafts";
const WEEK = 7 * 864e5;
let drafts = {};
let timer;
AsyncStorage.getItem(KEY)
  .then((text) => {
    const saved = JSON.parse(text || "{}");
    for (const [form, item] of Object.entries(saved)) if (Date.now() - item.at < WEEK && !drafts[form]) drafts[form] = item;
  })
  .catch(() => {});
const persist = () => {
  clearTimeout(timer);
  timer = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(drafts)).catch(() => {}), 300);
};
export function clearDraft(form) {
  delete drafts[form];
  persist();
}
export const hasDraft = (form) => Boolean(form && drafts[form]);

// useState that remembers. Pass form = null to switch it off.
export function useDraftState(form, field, initial) {
  const [value, setValue] = useState(() => {
    const kept = form ? drafts[form]?.values[field] : undefined;
    return kept !== undefined ? kept : typeof initial === "function" ? initial() : initial;
  });
  const set = useCallback(
    (next) =>
      setValue((current) => {
        const result = typeof next === "function" ? next(current) : next;
        if (form && result !== current) {
          const item = drafts[form] || (drafts[form] = { values: {} });
          item.at = Date.now();
          item.values[field] = result;
          persist();
        }
        return result;
      }),
    [form, field],
  );
  return [value, set];
}
// Runs once when a form opens with something already in it.
export function useKeptDraft(form, tell) {
  useEffect(() => {
    if (hasDraft(form)) tell();
  }, []);
}

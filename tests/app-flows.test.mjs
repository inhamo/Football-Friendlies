// The app's own save code, run for real against the security rules. Attack tests
// say the rules are strict enough; this says they are not too strict.
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

const fake = (code) => `data:text/javascript,${encodeURIComponent(code)}`;
registerHooks({
  resolve(name, context, next) {
    if (name === "./firebaseClient") return { url: fake("export const firebaseConfigured = true; export let firestore; export let firebaseAuth = null; globalThis.useDb = (db, auth = null) => { firestore = db; firebaseAuth = auth; };"), shortCircuit: true };
    if (name === "./push") return { url: fake("export const tellPhones = () => {};"), shortCircuit: true };
    if (name.startsWith("./") && context.parentURL?.startsWith("file:") && !/\.m?js$/.test(name)) {
      const url = new URL(`${name}.js`, context.parentURL);
      if (existsSync(fileURLToPath(url))) return next(url.href, context);
    }
    return next(name, context);
  },
});

let env, app;
const now = (uid, token) => globalThis.useDb(env.authenticatedContext(uid, token).firestore());
const behind = async (work) => { let found; await env.withSecurityRulesDisabled(async (c) => { found = await work(c.firestore()); }); return found; };
const read = (path) => behind(async (db) => (await getDoc(doc(db, path))).data());
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const quiet = async (work) => { try { return await work; } catch (error) { throw new Error(`${error.message}`); } };
// what signing up writes (services/firebaseAuth.js, writeUserProfile)
const joins = async (uid, age = "18+", token = {}) => {
  const db = env.authenticatedContext(uid, token).firestore();
  await setDoc(doc(db, "users", uid), { displayName: uid, primaryRole: "Player", roles: ["Player"], createdAt: serverTimestamp(), updatedAt: serverTimestamp(), agreed: { version: "v", age, parent: age !== "18+", at: serverTimestamp() }, gender: "male" }, { merge: true });
  await setDoc(doc(db, "publicProfiles", uid), { displayName: uid, ownerId: uid, role: "Player", primaryRole: "Player", roles: ["Player"], area: "", profileImage: null, published: false, updatedAt: serverTimestamp() }, { merge: true });
};
const league = { name: "Mbare Cup", visibility: "public", maxTeams: 4, teamCategory: "Men", competitionType: "League", startDate: day(3), schedulePaceDays: 7 };
const kit = { teamCategory: "Men", area: "Mbare, Harare", sport: "football" };

before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-grassroots-app", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
  await env.clearFirestore();
  app = await import("../services/firestoreData.js");
  for (const uid of ["ann", "bob", "pam", "ref"]) await joins(uid);
  await joins("kid", "13-17");
});
after(() => env?.cleanup());

test("joining works, also for somebody who was a visitor a minute ago", async () => {
  await joins("new1", "18+", { firebase: { sign_in_provider: "anonymous" }, email: "263771@phone.grassroots.invalid" });
  const again = env.authenticatedContext("new1").firestore();
  await setDoc(doc(again, "users/new1"), { agreed: { version: "v2", at: serverTimestamp() }, updatedAt: serverTimestamp() }, { merge: true });
  await setDoc(doc(again, "users/new1"), { gender: "female" }, { merge: true });
  await setDoc(doc(again, "users/new1"), { displayName: "New name" }, { merge: true });
});

test("a visitor can look at everything the app shows", async () => {
  globalThis.useDb(env.authenticatedContext("vis", { firebase: { sign_in_provider: "anonymous" } }).firestore(), { currentUser: { isAnonymous: true } });
  await setDoc(doc(env.authenticatedContext("vis", { firebase: { sign_in_provider: "anonymous" } }).firestore(), "users/vis"), { primaryRole: "Player", createdAt: serverTimestamp() }, { merge: true });
  for (const name of ["loadDiscoverableTeams", "loadPublicProfiles", "loadAvailabilityPosts", "loadCommunityGrounds", "loadOpportunities", "loadLeagueRecords", "loadMatchReviews", "loadPlayerAssignments", "loadTrainers", "loadClasses", "loadPartnerPosts", "loadGroups"]) await app[name]().catch((e) => assert.fail(`${name}: ${e.message}`));
  for (const name of ["loadConversations", "loadTeamJoinRequests", "loadTeamChallenges", "loadNotifications", "loadUserTeamMemberships"]) await app[name]("vis").catch((e) => assert.fail(`${name}: ${e.message}`));
  await app.saveUserWorkspace("vis", { activeRole: "Player" });
  await assert.rejects(app.createCommunityGround("vis", null, { name: "x", area: "y", landmark: "" }), /Join free/);
});

test("teams, players, a friendly from challenge to ranking", async () => {
  now("ann"); let t1 = await app.createTeamRecord("ann", { ...kit, name: "Lions" });
  await app.ensureTeamConversation(t1); await app.touchTeamPresence(t1.id);
  await app.updateTeamRecord(t1.id, { name: "Lions FC", area: "Mbare", sponsor: "Ann's shop", ground: { name: "Stodart" } });
  await app.saveAvailabilityPost("ann", t1, { date: day(4) }); await app.saveAvailabilityPost("ann", t1, { date: day(5) });
  now("bob"); const t2 = await app.createTeamRecord("bob", { ...kit, name: "Stars" });
  now("pam"); const profile = await app.savePublicProfile("pam", "Player", { name: "Pam", area: "Mbare", position: "Winger" });
  await app.savePublicProfile("pam", "Player", { name: "Pam", area: "Mbare", position: "Keeper" });
  await app.requestToJoinTeam("pam", t1, profile.id); await app.requestToJoinTeam("pam", t1, profile.id);
  now("ann"); const [ask] = await app.loadTeamJoinRequests("ann"); assert.equal(ask.ownerId, "pam");
  await app.addExistingPlayerToTeam(t1.id, profile, "ann"); await app.ensurePlayerConversation(t1, profile); await app.respondToTeamJoinRequest(ask.id, "accepted");
  t1 = await app.loadTeamRecord(t1.id); assert.deepEqual(t1.memberIds, ["ann", "pam"]); await app.ensureTeamConversation(t1);
  await app.updateTeamRecord(t1.id, { captainIds: ["pam"] });
  await app.sendConversationMessage(`player_${t1.id}_pam`, "ann", "Welcome"); await app.sendConversationMessage(`team_${t1.id}`, "ann", "Hi all");
  now("pam"); await app.sendConversationMessage(`team_${t1.id}`, "pam", "Hi"); await app.markConversationRead(`team_${t1.id}`, "pam"); assert.ok((await app.loadConversations("pam")).length >= 2);
  const play = async (from, a, to, b, terms) => { now(from); const c = await app.createTeamChallenge(from, a, b, terms); now(to); const said = await app.acceptTeamChallenge({ ...c, terms }, to, a, b); return said.match; };
  // a challenge with a change in the middle
  now("ann"); const c = await app.createTeamChallenge("ann", t1, t2, { day: day(6), time: "15:00", venue: "Stodart" });
  now("bob"); const changed = await app.negotiateTeamChallenge(c, "bob", t2, t1, { day: day(7), time: "15:00", venue: "Stodart" });
  now("ann"); let { match } = await app.acceptTeamChallenge(changed, "ann", t1, t2);
  assert.ok(await read(`conversations/match_${match.id}`), "the match chat opens");
  const fresh = async () => { match = { ...(await read(`matches/${match.id}`)), id: match.id }; return match; };
  await app.requestMatchReschedule(match, t1.id, "ann", day(8), "16:00", "Rain"); now("bob"); await app.respondMatchReschedule(await fresh(), t2.id, "bob", true);
  const refId = { ownerId: "ref", name: "Ref" };
  await app.requestRefereeForMatch(await fresh(), t2, refId, "bob", 5);
  now("ref"); await app.respondToRefereeAssignment({ id: `match_${match.id}`, matchId: match.id, fee: 5 }, "accepted", "ref");
  now("ann"); await app.approveRefereeForMatch(await fresh(), t1, "ann"); now("bob"); await app.approveRefereeForMatch(await fresh(), t2, "bob"); await app.rejectRefereeForMatch(await fresh(), t2, "bob");
  await app.completeMatchRecord(match.id, { homeScore: 1, awayScore: 0, events: [] }, t2.id, "bob");
  now("ann"); await app.disputeMatchResultRecord(await fresh(), t1.id, "ann", { homeScore: 2, awayScore: 2 }, "It was a draw");
  now("bob"); await app.completeMatchRecord(match.id, { homeScore: 2, awayScore: 2, events: [{ type: "yellow", side: "home" }] }, t2.id, "bob");
  now("ann"); await quiet(app.confirmMatchResultRecord(match.id, t1.id, "ann"));
  assert.equal((await read(`teams/${t1.id}`)).stats.points, 1); assert.equal((await read(`teams/${t2.id}`)).stats.points, 1);
  await app.savePostMatchReview(await fresh(), t1.id, "ann", { refereeRating: 4, note: "Fair" });
  // called off, and a no-show
  let m = await play("ann", await app.loadTeamRecord(t1.id), "bob", await app.loadTeamRecord(t2.id), { day: day(20), time: "10:00" });
  await app.requestMatchCancellation(m, t2.id, "bob", "Rain", ""); now("ann"); await app.respondMatchCancellation({ ...(await read(`matches/${m.id}`)), id: m.id }, t1.id, "ann", true);
  m = await play("bob", await app.loadTeamRecord(t2.id), "ann", await app.loadTeamRecord(t1.id), { day: day(21), time: "10:00" });
  await app.reportMatchNoShow(m, t1.id, "ann", t2.id, "Nobody came"); now("bob"); await app.respondMatchNoShow({ ...(await read(`matches/${m.id}`)), id: m.id }, t2.id, "bob", true);
  // the cup
  now("ann"); const cup = await app.createLeagueRecord("ann", await app.loadTeamRecord(t1.id), league);
  now("bob"); await app.joinLeagueRecord(cup, await app.loadTeamRecord(t2.id), "bob"); await app.syncLeagueSchedule(cup.id, "bob").catch(() => {});
  now("ann"); await app.syncLeagueSchedule(cup.id, "ann");
  const list = await behind(async (db) => (await db.collection("matches").where("competitionId", "==", cup.id).get()).docs.map((d) => ({ ...d.data(), id: d.id })));
  assert.ok(list.length, "league games exist");
  const g = list[0]; await app.completeMatchRecord(g.id, { homeScore: 3, awayScore: 1 }, t1.id, "ann"); now("bob"); await quiet(app.confirmMatchResultRecord(g.id, t2.id, "bob"));
  // leaving a team, and closing it
  now("ann"); await app.updateTeamRecord(t1.id, { captainIds: [] }); await app.removePlayerFromTeam(t1.id, profile); await app.deleteTeamRecord(t1.id);
});

test("every notice the app writes is allowed", async () => {
  now("ann");
  const words = readFileSync("services/firestoreData.js", "utf8") + readFileSync("App.js", "utf8");
  for (const title of ["Added to a team", "New match challenge", "Confirm match result", "Score correction requested", "New kickoff requested", "New kickoff agreed", "Kickoff change not agreed", "Mutual cancellation agreed", "Match cancelled with responsibility recorded", "Cancellation not agreed", "Competition invitation"]) {
    assert.ok(words.includes(`"${title}"`), title);
    await app.createNotifications(["bob"], "ann", "x", title, "Lions FC vs Stars: 2027-01-09 at 15:00.", "m1");
  }
  for (const who of ["Player", "Coach", "Referee"]) await app.createNotifications(["bob"], "ann", "x", `${who} request`, "Lions wants to connect with you.", "t");
  now("bob"); const list = await app.loadNotifications("bob"); await app.clearNotification(list[0].id);
});

test("coaches, classes, partners, groups, places, posts, chats and reports", async () => {
  now("ann"); const coach = await app.saveTrainerProfile("ann", { name: "Ann", sports: ["tennis"], area: "Harare", safeguardingPledge: true }); await app.saveTrainerProfile("ann", { name: "Ann", sports: ["tennis"], price: "$5", safeguardingPledge: true });
  const lesson = await app.createClassRecord("ann", coach, { sport: "tennis", title: "Beginners", place: "Club", days: ["Sat"], time: "08:00", capacity: 4 });
  const group = await app.createGroupRecord("ann", { sport: "athletics", name: "Runners", place: "Park", days: ["Sun"], time: "06:00" });
  const ground = await app.createCommunityGround("ann", null, { name: "Courts", area: "Harare", landmark: "Gate", sports: ["tennis"] });
  const post = await app.createOpportunityRecord("ann", null, { type: "Trial", title: "Keeper wanted", area: "Harare", details: "Come along" });
  for (const sport of ["tennis", "boxing"]) { await app.savePartnerPost("ann", { sport, name: "Ann", level: "Improver", area: "Harare", days: ["Sat"], weight: "71-80 kg" }); await app.savePartnerPost("ann", { sport, name: "Ann", level: "Strong", area: "Harare", weight: "71-80 kg" }); }
  now("bob");
  for (const yes of [true, false]) { await app.setClassMembership(lesson.id, "bob", yes); await app.setGroupMembership(group.id, "bob", yes); }
  await app.confirmCommunityGround(ground.id, "bob"); await app.respondToOpportunity(post, "bob", "Player", "Is it free?"); await app.respondToOpportunity(post, "bob", "Player", "Hello?"); await app.reportOpportunity(post, "bob", "Spam");
  const chat = await app.ensureDirectConversation("bob", { ownerId: "ann", name: "Ann" }).catch((e) => { console.log("DIAG1 ensureDirectConversation"); throw e; }); await app.sendConversationMessage(chat.id, "bob", "Saturday?").catch((e) => { console.log("DIAG2 sendConversationMessage"); throw e; });
  now("ann"); await app.ensureDirectConversation("ann", { ownerId: "bob", name: "Bob" }).catch((e) => { console.log("DIAG3 ensureDirectConversation"); throw e; }); await app.sendConversationMessage(chat.id, "ann", "Yes").catch((e) => { console.log("DIAG4 sendConversationMessage"); throw e; });
  // each person sees the other's name, also in a chat made before names were kept
  now("cy9"); await joins("cy9"); await joins("dee9");
  app.iAm("Inno"); const old = await app.ensureDirectConversation("cy9", { ownerId: "dee9", name: "Dee" }).catch((e) => { console.log("DIAG5 ensureDirectConversation"); throw e; }); app.iAm("");
  const titled = async (uid) => { now(uid); return (await app.loadConversations(uid).catch((e) => { console.log("DIAG6 loadConversations"); throw e; })).find((item) => item.id === old.id).title; };
  assert.equal(await titled("cy9"), "Dee"); assert.equal(await titled("dee9"), "Inno");
  await behind((db) => setDoc(doc(db, "conversations", old.id), { title: "Dee" }, { merge: true }));
  app.iAm("Dee"); assert.equal(await titled("dee9"), "Private chat");
  app.iAm("Inno"); now("cy9"); await app.sendConversationMessage(old.id, "cy9", "Hello").catch((e) => { console.log("DIAG7 sendConversationMessage"); throw e; });
  app.iAm("Dee"); assert.equal(await titled("dee9"), "Inno"); app.iAm("");
  await app.setConversationControl(chat.id, "ann", "mute", true).catch((e) => { console.log("DIAG8 setConversationControl"); throw e; }); await app.setConversationControl(chat.id, "ann", "block", true).catch((e) => { console.log("DIAG9 setConversationControl"); throw e; }); await app.setConversationControl(chat.id, "ann", "block", false).catch((e) => { console.log("DIAG10 setConversationControl"); throw e; });
  await app.reportConversation(chat.id, "ann", "Rude").catch((e) => { console.log("DIAG11 reportConversation"); throw e; }); await app.reportPerson("ann", { uid: "bob", name: "Bob" }, "x").catch((e) => { console.log("DIAG12 reportPerson"); throw e; }); await app.createSafeguardingReport("ann", null, { category: "x", urgency: "Soon", details: "y" }).catch((e) => { console.log("DIAG13 createSafeguardingReport"); throw e; });
  await app.updateClassStatus(lesson.id, "closed").catch((e) => { console.log("DIAG14 updateClassStatus"); throw e; }); await app.updateOpportunityStatus(post.id, "closed").catch((e) => { console.log("DIAG15 updateOpportunityStatus"); throw e; });
  await app.deleteClassRecord(lesson.id).catch((e) => { console.log("DIAG16 deleteClassRecord"); throw e; }); await app.deleteGroupRecord(group.id).catch((e) => { console.log("DIAG17 deleteGroupRecord"); throw e; }); await app.deletePartnerPost("ann", "boxing").catch((e) => { console.log("DIAG18 deletePartnerPost"); throw e; }); await app.deleteTrainerProfile("ann").catch((e) => { console.log("DIAG19 deleteTrainerProfile"); throw e; });
  now("bob"); await assertFails(app.ensureDirectConversation("bob", { ownerId: "kid", name: "Kid" }));
});

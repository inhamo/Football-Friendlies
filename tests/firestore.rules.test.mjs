// Firestore security rules tests. Run with the emulator:
//   npm run test:rules
// (GitHub Actions runs this on every push; see .github/workflows/ci.yml)
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import assert from "node:assert/strict";
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";

let env;
const coach = () => env.authenticatedContext("coach").firestore();
const other = () => env.authenticatedContext("other").firestore();
const guest = () => env.unauthenticatedContext().firestore();
const long = (n) => "x".repeat(n);

const team = (overrides = {}) => ({
  id: "t1",
  name: "Mbare Lions",
  ownerId: "coach",
  adminIds: ["coach"],
  memberIds: ["coach"],
  area: "Mbare, Harare",
  ...overrides,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-grassroots",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
after(async () => env?.cleanup());
const adult = { agreed: { version: "x", age: "18+", at: new Date() } };
const young = { agreed: { version: "x", age: "13-17", at: new Date() } };
beforeEach(async () => {
  await env.clearFirestore();
  for (const uid of ["coach", "other", "third", "friend", "player", "stranger"]) await seed(`users/${uid}`, adult);
});

const seed = (path, data) =>
  env.withSecurityRulesDisabled((context) =>
    setDoc(doc(context.firestore(), path), data),
  );

describe("teams", () => {
  test("signed-out people cannot read teams", async () => {
    await seed("teams/t1", team());
    await assertFails(getDoc(doc(guest(), "teams/t1")));
  });
  test("a coach can create their own team", async () => {
    await assertSucceeds(setDoc(doc(coach(), "teams/t1"), team()));
  });
  test("cannot create a team owned by someone else", async () => {
    await assertFails(setDoc(doc(other(), "teams/t1"), team()));
  });
  test("team name over 60 characters is rejected", async () => {
    await assertFails(setDoc(doc(coach(), "teams/t1"), team({ name: long(61) })));
  });
  test("empty team name is rejected", async () => {
    await assertFails(setDoc(doc(coach(), "teams/t1"), team({ name: "" })));
  });
  test("non-admins cannot edit a team", async () => {
    await seed("teams/t1", team());
    await assertFails(updateDoc(doc(other(), "teams/t1"), { name: "Taken" }));
  });
  test("admins can edit within limits, not beyond", async () => {
    await seed("teams/t1", team());
    await assertSucceeds(updateDoc(doc(coach(), "teams/t1"), { area: "Highfield" }));
    await assertFails(updateDoc(doc(coach(), "teams/t1"), { area: long(161) }));
  });
});

describe("public profiles", () => {
  const profile = (overrides = {}) => ({
    ownerId: "coach",
    name: "Tendai",
    bio: "Left back",
    ...overrides,
  });
  test("own profile can be created", async () => {
    await assertSucceeds(setDoc(doc(coach(), "publicProfiles/coach_player"), profile()));
  });
  test("phone numbers can never be stored publicly", async () => {
    await assertFails(
      setDoc(doc(coach(), "publicProfiles/coach_player"), profile({ phone: "+263770000000" })),
    );
  });
  test("bio over 1000 characters is rejected", async () => {
    await assertFails(setDoc(doc(coach(), "publicProfiles/coach_player"), profile({ bio: long(1001) })));
  });
});

describe("messages", () => {
  test("members can send normal messages but not huge ones", async () => {
    await seed("conversations/c1", { participantIds: ["coach", "other"], scope: "direct" });
    const send = (text) =>
      setDoc(doc(coach(), "conversations/c1/messages/m" + text.length), {
        senderId: "coach",
        text,
        createdAt: serverTimestamp(),
      });
    await assertSucceeds(send("Game on Sunday?"));
    await assertFails(send(long(2001)));
    await assertFails(send(""));
  });
  test("people can list their own conversations, and only those", async () => {
    await seed("conversations/c1", { participantIds: ["coach", "other"], scope: "direct" });
    await seed("conversations/c2", { participantIds: ["other"], scope: "direct" });
    const mine = await assertSucceeds(
      getDocs(query(collection(coach(), "conversations"), where("participantIds", "array-contains", "coach"))),
    );
    assert.equal(mine.size, 1);
    await assertFails(
      getDocs(query(collection(coach(), "conversations"), where("participantIds", "array-contains", "other"))),
    );
    await assertFails(getDocs(collection(coach(), "conversations")));
  });

  test("outsiders cannot post into a conversation", async () => {
    await seed("conversations/c1", { participantIds: ["coach"], scope: "direct" });
    await assertFails(
      setDoc(doc(other(), "conversations/c1/messages/m1"), {
        senderId: "other",
        text: "hi",
      }),
    );
  });
});

describe("referee ratings", () => {
  test("ratings must be between 0 and 5", async () => {
    await seed("teams/t1", team());
    await seed("matches/m1", { participantUserIds: ["coach"] });
    const review = (refereeRating) =>
      setDoc(doc(coach(), "matchReviews/m1_t1"), {
        ownerId: "coach",
        matchId: "m1",
        teamId: "t1",
        refereeRating,
      });
    await assertFails(review(6)); // new review
    await assertSucceeds(review(4));
    await assertFails(review(6)); // editing an existing review
    await assertSucceeds(review(5));
  });
});

describe("crash reports", () => {
  const report = (overrides = {}) => ({
    uid: "coach",
    message: "Cannot read property x",
    stack: "at App",
    context: "render",
    platform: "android",
    appVersion: "1.0.0",
    createdAt: serverTimestamp(),
    ...overrides,
  });
  test("signed-in users can send a report", async () => {
    await assertSucceeds(setDoc(doc(coach(), "crashReports/r1"), report()));
  });
  test("reports cannot be read back from the app", async () => {
    await seed("crashReports/r1", report({ createdAt: new Date() }));
    await assertFails(getDoc(doc(coach(), "crashReports/r1")));
  });
  test("extra fields and other people's ids are rejected", async () => {
    await assertFails(setDoc(doc(coach(), "crashReports/r2"), report({ extra: 1 })));
    await assertFails(setDoc(doc(coach(), "crashReports/r3"), report({ uid: "other" })));
  });
});

describe("everything else is closed", () => {
  test("unknown and removed collections are blocked", async () => {
    for (const path of ["sponsorships/s1", "scoutReports/s1", "webhookSubscriptions/w1", "random/x"]) {
      await assertFails(setDoc(doc(coach(), path), { ownerId: "coach" }));
    }
  });
});

// ---- Training: coaches and group classes ----
const third = () => env.authenticatedContext("third").firestore();
const trainer = (overrides = {}) => ({
  ownerId: "coach",
  name: "Coach Tendai",
  sports: ["netball"],
  area: "Mbare, Harare",
  price: "$2 a session",
  safeguardingPledge: true,
  ...overrides,
});
const groupClass = (overrides = {}) => ({
  ownerId: "coach",
  trainerName: "Coach Tendai",
  sport: "netball",
  title: "Saturday netball for beginners",
  place: "Mbare Netball Complex",
  days: ["Sat"],
  time: "08:00",
  capacity: 2,
  status: "open",
  memberIds: [],
  memberCount: 0,
  ...overrides,
});

describe("trainers", () => {
  test("a person can register themselves as a coach", async () => {
    await assertSucceeds(setDoc(doc(coach(), "trainers/coach"), trainer()));
  });
  test("cannot register someone else as a coach", async () => {
    await assertFails(setDoc(doc(other(), "trainers/coach"), trainer()));
  });
  test("the coach promise is required", async () => {
    await assertFails(
      setDoc(doc(coach(), "trainers/coach"), trainer({ safeguardingPledge: false })),
    );
  });
  test("at least one sport is required", async () => {
    await assertFails(setDoc(doc(coach(), "trainers/coach"), trainer({ sports: [] })));
  });
  test("signed-out people cannot read coaches", async () => {
    await seed("trainers/coach", trainer());
    await assertFails(getDoc(doc(guest(), "trainers/coach")));
  });
});

describe("classes", () => {
  test("a registered coach can post a class", async () => {
    await seed("trainers/coach", trainer());
    await assertSucceeds(setDoc(doc(coach(), "classes/c1"), groupClass()));
  });
  test("cannot post a class without a coach profile", async () => {
    await assertFails(setDoc(doc(coach(), "classes/c1"), groupClass()));
  });
  test("cannot post a class that already has members", async () => {
    await seed("trainers/coach", trainer());
    await assertFails(
      setDoc(doc(coach(), "classes/c1"), groupClass({ memberIds: ["other"], memberCount: 1 })),
    );
  });
  test("capacity over 60 is rejected", async () => {
    await seed("trainers/coach", trainer());
    await assertFails(setDoc(doc(coach(), "classes/c1"), groupClass({ capacity: 61 })));
  });
  test("a person can join an open class", async () => {
    await seed("classes/c1", groupClass());
    await assertSucceeds(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["other"], memberCount: 1 }),
    );
  });
  test("cannot add someone else to a class", async () => {
    await seed("classes/c1", groupClass());
    await assertFails(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["third"], memberCount: 1 }),
    );
  });
  test("cannot join a full class", async () => {
    await seed("classes/c1", groupClass({ capacity: 1, memberIds: ["third"], memberCount: 1 }));
    await assertFails(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["third", "other"], memberCount: 2 }),
    );
  });
  test("cannot join a closed class", async () => {
    await seed("classes/c1", groupClass({ status: "closed" }));
    await assertFails(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["other"], memberCount: 1 }),
    );
  });
  test("a member can leave", async () => {
    await seed("classes/c1", groupClass({ memberIds: ["third", "other"], memberCount: 2 }));
    await assertSucceeds(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["third"], memberCount: 1 }),
    );
  });
  test("a member cannot remove another member", async () => {
    await seed("classes/c1", groupClass({ memberIds: ["third", "other"], memberCount: 2 }));
    await assertFails(
      updateDoc(doc(other(), "classes/c1"), { memberIds: ["other"], memberCount: 1 }),
    );
  });
  test("people who joined cannot change the class details", async () => {
    await seed("classes/c1", groupClass({ memberIds: ["other"], memberCount: 1 }));
    await assertFails(updateDoc(doc(other(), "classes/c1"), { price: "free" }));
  });
  test("the coach can close their class", async () => {
    await seed("classes/c1", groupClass());
    await assertSucceeds(updateDoc(doc(coach(), "classes/c1"), { status: "closed" }));
  });
  test("only the coach can delete a class", async () => {
    await seed("classes/c1", groupClass());
    const { deleteDoc } = await import("firebase/firestore");
    await assertFails(deleteDoc(doc(third(), "classes/c1")));
    await assertSucceeds(deleteDoc(doc(coach(), "classes/c1")));
  });
});

// ---- Partner sports and groups ----
const partnerPost = (overrides = {}) => ({
  ownerId: "other",
  sport: "tennis",
  name: "Rumbi",
  level: "Improver",
  format: "Singles",
  area: "Mufakose, Harare",
  days: ["Sat"],
  time: "07:00",
  active: true,
  ...overrides,
});
const runGroup = (overrides = {}) => ({
  ownerId: "coach",
  organiserName: "Tendai",
  sport: "athletics",
  name: "Mbare Morning Runners",
  place: "Rufaro Stadium gate",
  days: ["Tue", "Sat"],
  time: "05:30",
  capacity: 3,
  status: "open",
  memberIds: ["coach"],
  memberCount: 1,
  ...overrides,
});

describe("partnerPosts", () => {
  test("a person can post that they want to play", async () => {
    await assertSucceeds(setDoc(doc(other(), "partnerPosts/other_tennis"), partnerPost()));
  });
  test("the post id must match the person and sport", async () => {
    await assertFails(setDoc(doc(other(), "partnerPosts/coach_tennis"), partnerPost()));
    await assertFails(setDoc(doc(other(), "partnerPosts/other_football"), partnerPost()));
  });
  test("cannot change someone else's post", async () => {
    await seed("partnerPosts/other_tennis", partnerPost());
    await assertFails(updateDoc(doc(third(), "partnerPosts/other_tennis"), { level: "Strong" }));
  });
});

describe("groups", () => {
  test("anyone signed in can start a group they are in", async () => {
    await assertSucceeds(setDoc(doc(coach(), "groups/g1"), runGroup()));
  });
  test("cannot start a group with other members already in it", async () => {
    await assertFails(
      setDoc(doc(coach(), "groups/g1"), runGroup({ memberIds: ["coach", "other"], memberCount: 2 })),
    );
  });
  test("a person can join and leave", async () => {
    await seed("groups/g1", runGroup());
    await assertSucceeds(
      updateDoc(doc(other(), "groups/g1"), { memberIds: ["coach", "other"], memberCount: 2 }),
    );
    await assertSucceeds(
      updateDoc(doc(other(), "groups/g1"), { memberIds: ["coach"], memberCount: 1 }),
    );
  });
  test("cannot join a full group", async () => {
    await seed("groups/g1", runGroup({ capacity: 2, memberIds: ["coach", "third"], memberCount: 2 }));
    await assertFails(
      updateDoc(doc(other(), "groups/g1"), { memberIds: ["coach", "third", "other"], memberCount: 3 }),
    );
  });
  test("members cannot remove the organiser", async () => {
    await seed("groups/g1", runGroup({ memberIds: ["coach", "other"], memberCount: 2 }));
    await assertFails(
      updateDoc(doc(other(), "groups/g1"), { memberIds: ["other"], memberCount: 1 }),
    );
  });
});

// ---------------------------------------------------------------------------
// Attacks: somebody signed in, writing straight to the database without the app.
// ---------------------------------------------------------------------------
describe("attacks on matches and rankings", () => {
  const as = (uid) => env.authenticatedContext(uid).firestore();
  const batchOf = async (db, writes) => {
    const { writeBatch } = await import("firebase/firestore");
    const batch = writeBatch(db);
    writes.forEach(([path, data, how]) => (how === "update" ? batch.update(doc(db, path), data) : batch.set(doc(db, path), data)));
    return batch.commit();
  };
  const ask = (more = {}) => ({ type: "team_challenge", status: "pending", ownerId: "coach", recipientUserIds: ["other"], senderTeamId: "t1", senderTeamName: "Mbare Lions", recipientTeamId: "t2", recipientTeamName: "Avondale", terms: { day: "2027-01-09" }, ...more });
  const game = (more = {}) => ({ challengeId: "c1", createdBy: "other", participantUserIds: ["coach", "other"], participantTeamIds: ["t1", "t2"], homeTeamId: "t1", awayTeamId: "t2", homeTeamName: "Mbare Lions", awayTeamName: "Avondale", status: "confirmed", ...more });
  const pending = (more = {}) => game({ status: "result_pending", result: { homeScore: 2, awayScore: 1 }, resultSubmittedBy: "coach", resultSubmittedByTeamId: "t1", resultConfirmationTeamId: "t2", ...more });
  const stats = (more = {}) => ({ players: 0, matches: 0, wins: 0, losses: 0, points: 0, goalsFor: 0, goalsAgainst: 0, rankingScore: 0, tournamentsWon: 0, ...more });
  beforeEach(async () => {
    await seed("teams/t1", team({ stats: stats() }));
    await seed("teams/t2", team({ id: "t2", name: "Avondale", ownerId: "other", adminIds: ["other"], memberIds: ["other"], stats: stats() }));
  });

  test("a coach cannot give their own team points", async () => {
    await assertFails(updateDoc(doc(coach(), "teams/t1"), { "stats.points": 99 }));
    await assertFails(updateDoc(doc(coach(), "teams/t1"), { statsByCompetition: { friendlies: { points: 9 } } }));
    await assertSucceeds(updateDoc(doc(coach(), "teams/t1"), { "stats.players": 5 }));
  });
  test("a new team cannot start with points", async () => {
    await assertFails(setDoc(doc(coach(), "teams/t9"), team({ stats: stats({ points: 30 }) })));
    await assertSucceeds(setDoc(doc(coach(), "teams/t9"), team({ stats: stats() })));
  });
  test("only a team's own people can send its challenge", async () => {
    await assertSucceeds(setDoc(doc(coach(), "matchRequests/c1"), ask()));
    await assertFails(setDoc(doc(as("stranger"), "matchRequests/c2"), ask({ ownerId: "stranger" })));
    await assertFails(setDoc(doc(coach(), "matchRequests/c3"), ask({ status: "accepted" })));
  });
  test("nobody accepts their own challenge", async () => {
    await seed("matchRequests/c1", ask());
    await assertFails(updateDoc(doc(coach(), "matchRequests/c1"), { status: "accepted" }));
    await assertFails(updateDoc(doc(coach(), "matchRequests/c1"), { recipientUserIds: ["friend"], recipientTeamId: "t1" }));
  });
  test("the other team can accept, and the match appears", async () => {
    await seed("matchRequests/c1", ask());
    await assertSucceeds(batchOf(as("other"), [["matchRequests/c1", { status: "accepted", matchId: "match_c1" }, "update"], ["matches/match_c1", game()]]));
  });
  test("suggesting new terms swaps who is asking", async () => {
    await seed("matchRequests/c1", ask());
    await assertSucceeds(updateDoc(doc(as("other"), "matchRequests/c1"), { ownerId: "other", recipientUserIds: ["coach"], senderTeamId: "t2", senderTeamName: "Avondale", recipientTeamId: "t1", recipientTeamName: "Mbare Lions", status: "negotiating", terms: { day: "2027-01-10" } }));
    await assertFails(updateDoc(doc(as("other"), "matchRequests/c1"), { status: "accepted" }));
  });
  test("a match cannot be made up", async () => {
    await seed("matchRequests/c1", ask());
    await assertFails(setDoc(doc(as("other"), "matches/match_c1"), game()));
    await assertFails(setDoc(doc(as("other"), "matches/x"), game({ status: "completed", statsApplied: true })));
    await assertFails(setDoc(doc(as("stranger"), "matches/x"), game({ createdBy: "stranger" })));
  });
  test("a league admin can make league matches between its own teams only", async () => {
    await seed("leagues/l1", { ownerId: "coach", adminIds: ["coach"], teamIds: ["t1", "t2"], name: "Harare" });
    const league = (more = {}) => { const { challengeId, ...rest } = game({ createdBy: "coach", competitionId: "l1", ...more }); return rest; };
    await assertSucceeds(setDoc(doc(coach(), "matches/l1_a"), league()));
    await assertFails(setDoc(doc(coach(), "matches/l1_b"), league({ participantTeamIds: ["t1", "t7"], awayTeamId: "t7" })));
    await assertFails(setDoc(doc(as("other"), "matches/l1_c"), league({ createdBy: "other" })));
  });
  test("a score is sent by one team and confirmed by the other", async () => {
    await seed("matches/match_c1", game());
    const { status, result, resultSubmittedBy, resultSubmittedByTeamId, resultConfirmationTeamId } = pending();
    const sent = { status, result, resultSubmittedBy, resultSubmittedByTeamId, resultConfirmationTeamId };
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { ...sent, resultConfirmationTeamId: "t1" }));
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { status: "completed", statsApplied: true, result }));
    await assertSucceeds(updateDoc(doc(coach(), "matches/match_c1"), sent));
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { status: "completed", statsApplied: true }));
  });
  const settle = (home, away, match = {}) => [
    ["teams/t1", { stats: home, statsByCompetition: { friendlies: { points: 3 } }, lastStatsMatchId: "match_c1" }, "update"],
    ["teams/t2", { stats: away, statsByCompetition: { friendlies: { points: 0 } }, lastStatsMatchId: "match_c1" }, "update"],
    ["matches/match_c1", { status: "completed", statsApplied: true, resultConfirmedBy: "other", ...match }, "update"],
  ];
  const won = stats({ matches: 1, wins: 1, points: 3, goalsFor: 2, goalsAgainst: 1, rankingScore: 3 });
  const lost = stats({ matches: 1, losses: 1, goalsFor: 1, goalsAgainst: 2 });
  test("confirming moves both teams by exactly what the result is worth", async () => {
    await seed("matches/match_c1", pending());
    await assertFails(batchOf(coach(), settle(won, lost)));
    await assertFails(batchOf(as("other"), settle(won, stats({ ...lost, points: 3 }))));
    await assertFails(batchOf(as("other"), settle(won, lost, { result: { homeScore: 0, awayScore: 9 } })));
    await assertSucceeds(batchOf(as("other"), settle(won, lost)));
  });
  test("a finished match cannot be counted twice or changed", async () => {
    await seed("matches/match_c1", pending({ status: "completed", statsApplied: true }));
    await assertFails(batchOf(as("other"), settle(won, lost)));
    await assertFails(updateDoc(doc(as("other"), "matches/match_c1"), { status: "confirmed" }));
    await assertFails(updateDoc(doc(as("other"), "matches/match_c1"), { "result.awayScore": 9 }));
  });
  test("a team cannot answer its own request to cancel, or blame the other team", async () => {
    await seed("matches/match_c1", game());
    const request = { cancellationStatus: "pending", cancellationRequestedByTeamId: "t1", cancellationConfirmationTeamId: "t2" };
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { ...request, cancellationConfirmationTeamId: "t1" }));
    await assertSucceeds(updateDoc(doc(coach(), "matches/match_c1"), request));
    const yes = { status: "cancelled", cancellationStatus: "confirmed", cancellationDecision: "mutual", cancellationPenaltyTeamIds: [] };
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), yes));
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { cancellationPenaltyTeamIds: ["t2"] }));
    await assertSucceeds(updateDoc(doc(as("other"), "matches/match_c1"), yes));
  });
  test("a new kickoff needs the other team", async () => {
    await seed("matches/match_c1", game({ matchDate: "2027-01-09" }));
    await assertFails(updateDoc(doc(coach(), "matches/match_c1"), { matchDate: "2027-02-01" }));
    await assertSucceeds(updateDoc(doc(coach(), "matches/match_c1"), { rescheduleStatus: "pending", rescheduleRequestedByTeamId: "t1", rescheduleConfirmationTeamId: "t2", proposedMatchDate: "2027-02-01" }));
    await assertSucceeds(updateDoc(doc(as("other"), "matches/match_c1"), { rescheduleStatus: "accepted", matchDate: "2027-02-01" }));
  });
});

describe("attacks on chats and children", () => {
  const as = (uid) => env.authenticatedContext(uid).firestore();
  const room = (more = {}) => ({ scope: "direct", title: "Chat", participantIds: ["coach", "other"], youthParticipantIds: [], guardianIncluded: true, archived: false, ...more });
  const id = "conversations/direct_coach_other";
  test("two adults can open one private chat", async () => {
    await assertSucceeds(setDoc(doc(coach(), id), room(), { merge: true }));
    await assertSucceeds(setDoc(doc(as("other"), id), room({ title: "Coach" }), { merge: true }));
    await assertFails(setDoc(doc(coach(), "conversations/direct_another"), room()));
  });
  test("a block holds, and only the person who made it can lift it", async () => {
    await seed(id, room());
    await assertSucceeds(updateDoc(doc(as("other"), id), { blockedBy: ["other"] }));
    await assertFails(setDoc(doc(coach(), id + "/messages/m1"), { senderId: "coach", text: "Answer me" }));
    await assertFails(updateDoc(doc(coach(), id), { blockedBy: [] }));
    await assertSucceeds(updateDoc(doc(as("other"), id), { blockedBy: [] }));
  });
  test("nobody can add themselves or others to a private chat", async () => {
    await seed(id, room());
    await assertFails(updateDoc(doc(coach(), id), { participantIds: ["coach", "other", "friend"] }));
    await assertFails(updateDoc(doc(as("friend"), id), { participantIds: ["coach", "other", "friend"] }));
  });
  test("a sent message cannot be rewritten", async () => {
    await seed(id, room());
    await seed(id + "/messages/m1", { senderId: "coach", text: "10:00" });
    await assertFails(updateDoc(doc(coach(), id + "/messages/m1"), { text: "11:00" }));
  });
  test("an adult and a child cannot have a private chat on their own", async () => {
    await seed("users/other", { agreed: { version: "x", age: "13-17", at: new Date() } });
    await assertFails(setDoc(doc(coach(), id), room()));
    await assertFails(setDoc(doc(as("other"), id), room()));
  });
  test("a young member cannot call themselves grown up the next day", async () => {
    await seed("users/other", { agreed: { version: "x", age: "13-17", at: new Date() } });
    await assertFails(updateDoc(doc(as("other"), "users/other"), { agreed: { version: "x", age: "18+", at: new Date() } }));
    await assertSucceeds(updateDoc(doc(as("other"), "users/other"), { displayName: "Tino" }));
    await seed("users/other", { agreed: { version: "x", age: "13-17", at: new Date(Date.now() - 400 * 864e5) } });
    await assertSucceeds(updateDoc(doc(as("other"), "users/other"), { agreed: { version: "x", age: "18+", at: serverTimestamp() } }));
  });
  test("a young member cannot post for strangers", async () => {
    await seed("users/other", { agreed: { version: "x", age: "13-17", at: new Date() } });
    await assertFails(setDoc(doc(as("other"), "partnerPosts/other_tennis"), partnerPost()));
  });
  test("team chat holds only people in the team", async () => {
    await seed("teams/t1", team({ memberIds: ["coach", "player"] }));
    const chat = { scope: "team", teamId: "t1", title: "Team chat", participantIds: ["coach", "player"], archived: false };
    await assertSucceeds(setDoc(doc(as("player"), "conversations/team_t1"), chat));
    await assertFails(setDoc(doc(as("player"), "conversations/team_t1"), { ...chat, participantIds: ["coach", "player", "stranger"] }));
  });
  test("other people's private records stay private", async () => {
    await seed("users/other", { displayName: "Rudo", phone: "+263" });
    await assertFails(getDoc(doc(coach(), "users/other")));
    await assertFails(getDocs(collection(coach(), "users")));
    await assertFails(getDocs(collection(coach(), "safeguardingReports")));
    await assertFails(getDocs(collection(coach(), "matchRequests")));
  });
  test("my own post cannot be handed to someone else", async () => {
    await seed("publicProfiles/coach_player", { ownerId: "coach", name: "Tendai" });
    await assertFails(updateDoc(doc(coach(), "publicProfiles/coach_player"), { ownerId: "other", bio: "I cheat" }));
  });
});

// ---------------------------------------------------------------------------
// Second look (1 January 2027): each of these worked before the rules changed.
// ---------------------------------------------------------------------------
describe("attacks found in the January review", () => {
  const as = (uid) => env.authenticatedContext(uid).firestore();
  const visitor = () => env.authenticatedContext("visitor", { firebase: { sign_in_provider: "anonymous" } }).firestore();
  const all = async (db, writes) => {
    const { writeBatch } = await import("firebase/firestore");
    const batch = writeBatch(db);
    writes.forEach(([path, data, how]) => (how === "update" ? batch.update(doc(db, path), data) : batch.set(doc(db, path), data)));
    return batch.commit();
  };
  const room = (more = {}) => ({ scope: "direct", title: "Chat", participantIds: ["child", "stranger"], youthParticipantIds: [], guardianIncluded: true, archived: false, ...more });
  const playerRoom = (more = {}) => room({ scope: "player", teamId: "bad", playerId: "child", participantIds: ["stranger", "child"], ...more });
  const badTeam = (more = {}) => team({ id: "bad", name: "Fake FC", ownerId: "stranger", adminIds: ["stranger"], memberIds: ["stranger"], ...more });
  const join = (uid, teamId = "t1", to = ["coach"]) => ({ type: "team_join", status: "pending", ownerId: uid, teamId, recipientUserIds: to, playerProfileId: "" });

  test("CHILD: a stranger with a made-up team cannot chat to a child alone", async () => {
    await seed("users/child", young);
    await seed("teams/bad", badTeam());
    await assertFails(setDoc(doc(as("stranger"), "conversations/player_bad_child"), playerRoom()));
    await assertFails(setDoc(doc(as("stranger"), "conversations/player_bad_x"), playerRoom({ playerId: "stranger" })));
  });
  test("CHILD: a second account of the stranger is not a guardian", async () => {
    await seed("users/child", young);
    await seed("publicProfiles/child_player", { ownerId: "child", guardianAccountId: "friend" });
    const id = "conversations/direct_child_stranger";
    await assertFails(setDoc(doc(as("stranger"), id), room({ participantIds: ["child", "stranger", "third"] })));
    await assertSucceeds(setDoc(doc(as("stranger"), id), room({ participantIds: ["child", "stranger", "friend"] })));
  });
  test("CHILD: nobody can put a child, or anyone, in a team they did not ask to join", async () => {
    await seed("users/child", young);
    await assertFails(setDoc(doc(as("stranger"), "teams/bad"), badTeam({ memberIds: ["stranger", "child"] })));
    await seed("teams/bad", badTeam());
    await assertFails(updateDoc(doc(as("stranger"), "teams/bad"), { memberIds: ["stranger", "child"] }));
    await assertFails(updateDoc(doc(as("stranger"), "teams/bad"), { captainIds: ["child"] }));
    await assertFails(setDoc(doc(as("stranger"), "playerAssignments/child"), { userId: "child", teamId: "bad" }));
  });
  test("a player who asked can be added, and can leave", async () => {
    const { deleteDoc } = await import("firebase/firestore");
    await seed("teams/t1", team());
    await assertSucceeds(setDoc(doc(as("player"), "matchRequests/join_t1_player"), join("player")));
    await assertSucceeds(all(coach(), [
      ["playerAssignments/player", { userId: "player", teamId: "t1" }],
      ["teamMembers/t1_player", { userId: "player", teamId: "t1", role: "Player", status: "active" }],
      ["teams/t1", { memberIds: ["coach", "player"] }, "update"],
    ]));
    await assertSucceeds(updateDoc(doc(coach(), "teams/t1"), { captainIds: ["player"] }));
    await assertSucceeds(setDoc(doc(coach(), "conversations/player_t1_player"), playerRoom({ teamId: "t1", playerId: "player", participantIds: ["coach", "player"] })));
    await assertSucceeds(deleteDoc(doc(as("player"), "playerAssignments/player")));
    await assertSucceeds(updateDoc(doc(coach(), "teams/t1"), { memberIds: ["coach"], captainIds: [] }));
  });
  test("asking to join for somebody else does not work", async () => {
    await seed("teams/t1", team());
    await assertFails(setDoc(doc(coach(), "matchRequests/join_t1_player"), join("player")));
    await assertFails(setDoc(doc(coach(), "matchRequests/join_t1_player"), join("coach")));
  });
  test("a blocked person cannot open a second chat", async () => {
    const two = (who) => room({ participantIds: who });
    await seed("conversations/direct_coach_other", { ...two(["coach", "other"]), blockedBy: ["other"] });
    await assertFails(setDoc(doc(coach(), "conversations/direct_other_coach"), two(["other", "coach"])));
    await seed("teams/t1", team());
    const back = playerRoom({ teamId: "t1", playerId: "other", participantIds: ["coach", "other"] });
    await assertFails(setDoc(doc(coach(), "conversations/player_t1_other"), back));
    await seed("conversations/direct_coach_other", two(["coach", "other"]));
    await assertSucceeds(setDoc(doc(coach(), "conversations/player_t1_other"), back));
  });
  test("visitors can look but not write", async () => {
    await seed("teams/t1", team());
    await assertSucceeds(getDoc(doc(visitor(), "teams/t1")));
    await assertSucceeds(setDoc(doc(visitor(), "users/visitor"), { primaryRole: "Player" }));
    await assertFails(setDoc(doc(visitor(), "teams/v"), team({ ownerId: "visitor", adminIds: ["visitor"], memberIds: ["visitor"] })));
    await assertFails(setDoc(doc(visitor(), "publicProfiles/visitor_player"), { ownerId: "visitor", name: "Bot" }));
    await assertFails(setDoc(doc(visitor(), "opportunities/o1"), { ownerId: "visitor", title: "Spam" }));
  });
  test("nobody can take another person's profile page", async () => {
    await assertFails(setDoc(doc(as("stranger"), "publicProfiles/other_player"), { ownerId: "stranger", name: "Other" }));
  });
  test("a young member cannot move the day they gave their age", async () => {
    await seed("users/child", young);
    await assertFails(updateDoc(doc(as("child"), "users/child"), { "agreed.at": new Date(Date.now() - 900 * 864e5) }));
  });
  test("joining a league cannot push another team out", async () => {
    await seed("teams/t1", team());
    await seed("leagues/l1", { ownerId: "other", adminIds: ["other"], teamIds: ["t8", "t9"], name: "Cup", visibility: "public" });
    const entry = ["leagueMemberships/l1_t1", { leagueId: "l1", teamId: "t1", joinedBy: "coach" }];
    await assertFails(all(coach(), [entry, ["leagues/l1", { teamIds: ["t1"], lastJoinedTeamId: "t1" }, "update"]]));
    await assertSucceeds(all(coach(), [entry, ["leagues/l1", { teamIds: ["t8", "t9", "t1"], lastJoinedTeamId: "t1" }, "update"]]));
  });
  test("nobody can post that another team is free", async () => {
    await seed("teams/t1", team());
    const post = (uid) => ({ ownerId: uid, teamId: "t1", teamName: "Mbare Lions", area: "Mbare" });
    await assertFails(setDoc(doc(as("stranger"), "availabilityPosts/t1"), post("stranger")));
    await assertSucceeds(setDoc(doc(coach(), "availabilityPosts/t1"), post("coach")));
  });
  test("notices cannot pretend to be Grassroots or carry links", async () => {
    const notice = (more = {}) => ({ actorId: "stranger", ownerId: "other", read: false, type: "x", title: "New match challenge", body: "Fake FC wants to arrange a match.", relatedId: "", ...more });
    await assertFails(setDoc(doc(as("stranger"), "notifications/n1"), notice({ title: "Grassroots: your account is closed" })));
    await assertFails(setDoc(doc(as("stranger"), "notifications/n2"), notice({ body: "Sign in again at http://fake.site" })));
    await assertSucceeds(setDoc(doc(as("stranger"), "notifications/n3"), notice()));
  });
  test("an organiser cannot put people on their list", async () => {
    await seed("classes/c1", groupClass({ memberIds: ["other"], memberCount: 1 }));
    await assertFails(updateDoc(doc(coach(), "classes/c1"), { memberIds: ["other", "player"], memberCount: 2 }));
    await assertSucceeds(updateDoc(doc(coach(), "classes/c1"), { memberIds: [], memberCount: 0 }));
  });
  describe("the losing team confirms", () => {
    const zero = { players: 0, matches: 0, wins: 0, losses: 0, points: 0, goalsFor: 0, goalsAgainst: 0, rankingScore: 30, tournamentsWon: 0 };
    const first = { ...zero, matches: 1, wins: 1, points: 3, goalsFor: 2, goalsAgainst: 1, rankingScore: 33 };
    const second = { ...zero, matches: 1, losses: 1, goalsFor: 1, goalsAgainst: 2 };
    const finish = ["matches/m", { status: "completed", statsApplied: true }, "update"];
    const side = (id, stats, points, more = {}) => [`teams/${id}`, { stats, statsByCompetition: { friendlies: { points }, ...more }, lastStatsMatchId: "m" }, "update"];
    beforeEach(async () => {
      await seed("teams/t1", team({ stats: zero }));
      await seed("teams/t2", team({ id: "t2", ownerId: "other", adminIds: ["other"], memberIds: ["other"], stats: zero }));
      await seed("matches/m", { createdBy: "other", participantUserIds: ["coach", "other"], participantTeamIds: ["t1", "t2"], homeTeamId: "t1", awayTeamId: "t2", status: "result_pending", result: { homeScore: 2, awayScore: 1 }, resultSubmittedBy: "coach", resultSubmittedByTeamId: "t1", resultConfirmationTeamId: "t2" });
    });
    test("honestly: both teams move", async () => {
      await assertSucceeds(all(other(), [side("t1", first, 3), side("t2", second, 0), finish]));
    });
    test("but cannot leave the winner without points", async () => {
      await assertFails(all(other(), [finish]));
      await assertFails(all(other(), [side("t2", second, 0), finish]));
    });
    test("or wipe the winner's ranking or another league's table", async () => {
      await assertFails(all(other(), [side("t1", { ...first, rankingScore: 0 }, 3), side("t2", second, 0), finish]));
      await assertFails(all(other(), [side("t1", first, 0), side("t2", second, 0), finish]));
      await assertFails(all(other(), [side("t1", first, 3, { competition_l9: { points: 0 } }), side("t2", second, 0), finish]));
    });
  });
});

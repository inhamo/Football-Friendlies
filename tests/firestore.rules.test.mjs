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
beforeEach(async () => env.clearFirestore());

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
    await assertSucceeds(setDoc(doc(coach(), "publicProfiles/p1"), profile()));
  });
  test("phone numbers can never be stored publicly", async () => {
    await assertFails(
      setDoc(doc(coach(), "publicProfiles/p1"), profile({ phone: "+263770000000" })),
    );
  });
  test("bio over 1000 characters is rejected", async () => {
    await assertFails(setDoc(doc(coach(), "publicProfiles/p1"), profile({ bio: long(1001) })));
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
    await seed("matches/m1", { participantUserIds: ["coach"] });
    const review = (refereeRating) =>
      setDoc(doc(coach(), "matchReviews/m1_t1"), {
        ownerId: "coach",
        matchId: "m1",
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

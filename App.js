import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Modal,
  TextInput as PlainTextInput,
  StatusBar,
  Animated,
  AccessibilityInfo,
  PanResponder,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Linking,
  AppState,
  BackHandler,
  FlatList,
  useWindowDimensions,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import createIconSet from "@expo/vector-icons/createIconSet";
import { Asset } from "expo-asset";
import { useFonts } from "expo-font";
import AsyncStorage from "./services/storage";
import { forgetPush, keepPush, onPushOpen, pushState, restPush, turnOffPush, turnOnPush } from "./services/push";
import { addPicture, askMatch, forgetMatches, forgetPictures, loadPictures, pictureUri, removePicture, reportPicture, sayHere } from "./services/live";
import { canAddPictures, shrink } from "./services/shrink";
import BrandOpening from "./components/BrandOpening";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import * as Location from "expo-location";
import Svg, {
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import GroundMap from "./components/GroundMap";
import PlaceMap from "./components/PlaceMap";
import SportLoader from "./components/SportLoader";
import { BOOKABLE_PLACES } from "./services/bookablePlaces";
import { calendarLink, dateForMessage, dayKey, dayLabel, gameFromUrl, gameLink, isPast, nextDays } from "./services/games";
import { installGlobalCrashHandler, reportCrash } from "./services/crashReport";
import * as AppleAuthentication from "expo-apple-authentication";
import {
  appleSignInAvailable,
  googleSignInAvailable,
} from "./services/socialSignIn";
import DateField from "./components/DateField";
import { Alert, DialogHost, toast } from "./components/Dialog";
import { clearDraft, useDraftState, useKeptDraft } from "./services/drafts";
import CourtArt from "./components/CourtArt";
import { EMPTY_JOURNAL, canDraw, countsGoals, countsWins, mergeJournal, plansFor, recordFor, sessionWord } from "./services/journal";
import { sportColor } from "./services/sportLooks";
import { useBackLayer } from "./services/backLayer";
import { Pressable } from "./components/Press";
import { plainError } from "./services/plainError";
import {
  fallbackCities,
  fallbackCountries,
  fallbackProvinces,
  loadCities as loadLocationCities,
  loadCountries as loadLocationCountries,
  loadProvinces as loadLocationProvinces,
  loadNearbySuburbs,
  loadNearbyPlayingPlaces,
  placeCoordinate,
} from "./services/locationData";
import {
  addAccountRole,
  createAccount,
  deleteAccount,
  saveAgreement,
  sendPasswordLink,
  TERMS_VERSION,
  signInWithProvider,
  createGuestSession,
  getCurrentSession,
  initializeDatabase,
  removeAccountRole,
  signIn,
  signOut as clearSession,
} from "./services/database";
import { firebaseConfigured } from "./services/firebaseClient";
import {
  addExistingPlayerToTeam,
  acceptTeamChallenge,
  approveRefereeForMatch,
  rejectRefereeForMatch,
  clearNotification,
  closeConversation,
  confirmMatchResultRecord,
  confirmCommunityGround,
  createCommunityGround,
  createLeagueRecord,
  createOpportunityRecord,
  createSafeguardingReport,
  saveTrainerProfile,
  loadTrainers,
  createClassRecord,
  loadClasses,
  setClassMembership,
  updateClassStatus,
  deleteClassRecord,
  savePartnerPost,
  loadPartnerPosts,
  deletePartnerPost,
  createGroupRecord,
  loadGroups,
  setGroupMembership,
  deleteGroupRecord,
  createNotifications,
  completeMatchRecord,
  createTeamChallenge,
  createTeamRecord,
  ensureTeamConversation,
  ensurePlayerConversation,
  ensureDirectConversation,
  joinLeagueRecord,
  loadConversations,
  loadCommunityGrounds,
  loadAvailabilityPosts,
  loadDiscoverableTeams,
  touchTeamPresence,
  deleteTeamRecord,
  loadLeagueRecords,
  loadMatchReviews,
  loadNotifications,
  loadOpportunities,
  loadPublicProfiles,
  loadPlayerAssignments,
  loadTeamRecord,
  loadTeamChallenges,
  loadTeamJoinRequests,
  loadUserTeamMemberships,
  loadUserWorkspace,
  markConversationRead,
  negotiateTeamChallenge,
  requestToJoinTeam,
  requestRefereeForMatch,
  requestMatchCancellation,
  requestMatchReschedule,
  reportMatchNoShow,
  reportConversation,
  reportPerson,
  reportOpportunity,
  removePlayerFromTeam,
  respondToTeamChallenge,
  respondToRefereeAssignment,
  respondMatchCancellation,
  respondMatchReschedule,
  respondMatchNoShow,
  respondToTeamJoinRequest,
  saveAvailabilityPost,
  syncLeagueSchedule,
  savePostMatchReview,
  savePublicProfile,
  saveUserWorkspace,
  sendConversationMessage,
  setConversationControl,
  disputeMatchResultRecord,
  subscribeConversationMessages,
  subscribeConversations,
  subscribeConfirmedMatches,
  subscribeLeagueRecords,
  subscribeMatchReviews,
  subscribeRefereeAssignments,
  subscribeTeamChallenges,
  updateTeamRecord,
  updateOpportunityStatus,
  respondToOpportunity,
} from "./services/firestoreData";
import { rankOpponentCandidates } from "./services/communityAlgorithms";
import {
  SPORTS,
  TEAM_SPORTS,
  DEFAULT_SPORT,
  sportInfo,
  sportOf,
  sameSport,
  WEEK_DAYS,
  CLASS_LEVELS,
  CLASS_AGES,
  isKidsClass,
  spotsLeft,
  PARTNER_LEVELS,
  PARTNER_FORMATS,
  GROUP_PACES,
  GROUP_ACTIVITY_HINT,
  KIND_INFO,
  SPORT_KEYS,
} from "./services/sports";
import { normalizePhone } from "./services/accountIdentifiers";
import { townOf } from "./services/communityAlgorithms";
import {
  COUNTRIES,
  countryName,
  dialCode,
  guessPlace,
  loadMyPlace,
  kmBetween,
  loadSpots,
  spotsForSport,
  placeAt,
  placeLabel,
  saveMyPlace,
  searchPlaces,
} from "./services/world";
import { UiPrefsProvider, useUiPrefs, displayText, readableSize, LANGS } from "./services/uiPrefs";
import { SCREEN_HELP, translate } from "./services/translations";
import { speakText, stopSpeaking } from "./services/voice";

// Atkinson Hyperlegible Next (Braille Institute, OFL): letters that can't be mistaken for each other.
// Barlow Condensed for scores and kick-off times — the scoreboard look.
const AtkinsonHyperlegibleNext_400Regular = require("@expo-google-fonts/atkinson-hyperlegible-next/400Regular/AtkinsonHyperlegibleNext_400Regular.ttf");
const AtkinsonHyperlegibleNext_500Medium = require("@expo-google-fonts/atkinson-hyperlegible-next/500Medium/AtkinsonHyperlegibleNext_500Medium.ttf");
const AtkinsonHyperlegibleNext_600SemiBold = require("@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold/AtkinsonHyperlegibleNext_600SemiBold.ttf");
const AtkinsonHyperlegibleNext_700Bold = require("@expo-google-fonts/atkinson-hyperlegible-next/700Bold/AtkinsonHyperlegibleNext_700Bold.ttf");
const AtkinsonHyperlegibleNext_800ExtraBold = require("@expo-google-fonts/atkinson-hyperlegible-next/800ExtraBold/AtkinsonHyperlegibleNext_800ExtraBold.ttf");
const BarlowCondensed_700Bold = require("@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf");

// PSL matchday palette (navy + Castle gold). Names kept from v1 so every screen picks it up.
// red = main brand colour (now PSL royal navy), redDark = deep navy, gold = Castle gold accent.
const C = {
  red: "#13306E",
  redDark: "#0B1F4B",
  ink: "#14181F",
  cream: "#FBF8F1",
  white: "#FFFFFF",
  muted: "#4A5363",
  line: "#D9D4C7",
  green: "#1E7B3C",
  gold: "#E5B611",
  danger: "#B3121F",
  // the third colour has one job: "this is you" and "this is new"
  you: "#F2542D",
  shell: "#071433",
  shellRaised: "#13306E",
  shellLine: "#1F3B7A",
  shellMuted: "#A9B4CC",
};
const F = {
  regular: "AtkinsonHyperlegibleNext_400Regular",
  medium: "AtkinsonHyperlegibleNext_500Medium",
  semibold: "AtkinsonHyperlegibleNext_600SemiBold",
  bold: "AtkinsonHyperlegibleNext_700Bold",
  extra: "AtkinsonHyperlegibleNext_800ExtraBold",
  black: "AtkinsonHyperlegibleNext_800ExtraBold",
  score: "BarlowCondensed_700Bold",
};

// Every label in the app goes through AppText, so this is where the app becomes easier to read:
// no text smaller than 14px, no ALL CAPS, the chosen language, and optional bigger text.
function AppText({ style, children, maxSize, ...props }) {
  const { lang, big } = useUiPrefs();
  const flat = StyleSheet.flatten(style) || {};
  const size = Math.min(readableSize(flat.fontSize, big), maxSize || 999);
  const fix = { fontSize: size };
  if (Platform.OS === "web" && size >= 20) fix.textWrap = "balance";
  if (flat.lineHeight && flat.fontSize) fix.lineHeight = Math.round((flat.lineHeight * size) / flat.fontSize);
  else if (flat.lineHeight && flat.lineHeight < size * 1.15) fix.lineHeight = Math.round(size * 1.3);
  if (flat.letterSpacing && flat.letterSpacing > 0.6) fix.letterSpacing = 0.3;
  if (flat.textTransform === "uppercase") fix.textTransform = "none";
  const shown = typeof children === "string" ? displayText(children, lang) : children;
  return (
    <Text {...props} style={[{ fontFamily: F.regular }, style, fix]}>
      {shown}
    </Text>
  );
}

// iPhones zoom the whole page when a box with small writing is pressed, so no
// box in the app is ever smaller than 16.
const TextInput = React.forwardRef(function TextInput({ style, ...props }, ref) {
  const size = StyleSheet.flatten(style)?.fontSize || 0;
  return <PlainTextInput ref={ref} {...props} style={[style, size < 16 && { fontSize: 16 }]} />;
});

// The messages of a chat: always resting on the newest one, also when the
// keyboard opens.
function ChatScroll({ children, contentContainerStyle }) {
  const list = useRef(null);
  const end = () => list.current?.scrollToEnd?.({ animated: false });
  return (
    <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={contentContainerStyle} onContentSizeChange={end} onLayout={end} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

// Where you write in a chat. Sending keeps the keyboard open and the page still.
function YoungNote() {
  const { me } = useContext(SportContext);
  return me?.minor ? <AppText style={{ textAlign: "center", fontSize: 14, color: C.muted, paddingVertical: 6 }}>Never share your address, school or private pictures.</AppText> : null;
}
function ChatBox({ placeholder, onSend, value, onChange }) {
  const [sending, setSending] = useState(false);
  const text = value.trim();
  const send = async () => {
    if (!text || sending) return;
    setSending(true);
    onChange("");
    try {
      await onSend(text);
    } catch (error) {
      onChange((now) => now || text);
      showActionError(
        "The message was not sent.",
        plainError(error) || "The chat connection did not complete the send.",
        "Check your connection and press Send again.",
      );
    } finally {
      setSending(false);
    }
  };
  return (
    <>
    <YoungNote />
    <View style={[s.chatComposer, { paddingHorizontal: 12, paddingVertical: 8, gap: 8 }]}>
      <TextInput value={value} onChangeText={onChange} onSubmitEditing={send} blurOnSubmit={false} returnKeyType="send" placeholder={placeholder} placeholderTextColor={C.muted} accessibilityLabel={placeholder} style={[s.chatInput, { minWidth: 0, minHeight: 48, borderRadius: 24, paddingHorizontal: 18 }]} />
      <Pressable dataSet={{ keep: "1" }} onPress={send} style={[s.chatSend, (!text || sending) && s.buttonDisabled]} accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{ disabled: !text || sending }}>
        {sending ? <ActivityIndicator color={C.white} /> : <Ionicons name="send" color={C.white} size={18} />}
      </Pressable>
    </View>
    </>
  );
}

// New Android phones no longer shrink the page for the keyboard, so both do it here.
const KEYBOARD_MOVES = Platform.OS === "web" ? undefined : "padding";
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => mounted && setReducedMotion(enabled))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener?.(
      "reduceMotionChanged",
      setReducedMotion,
    );
    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);
  return reducedMotion;
}

function MotionPressable({ style, onPressIn, onPressOut, children, ...props }) {
  const reducedMotion = useReducedMotionPreference();
  const pressScale = useRef(new Animated.Value(1)).current;
  const settle = (toValue, duration) => {
    if (reducedMotion) {
      pressScale.setValue(1);
      return;
    }
    Animated.spring(pressScale, {
      toValue,
      speed: duration < 130 ? 60 : 22,
      bounciness: duration < 130 ? 0 : 9,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };
  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        settle(0.96, 110);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        settle(1, 150);
        onPressOut?.(event);
      }}
      style={[style, { transform: [{ scale: pressScale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

const LEGAL_EFFECTIVE_DATE = "30 December 2026";

const TERMS_SECTIONS = [
  {
    title: "Using Grassroots",
    body: [
      "These Terms govern your use of the Grassroots website and app. By creating an account, exploring as a guest or using a team feature, you agree to these Terms.",
      "Grassroots is a community sport platform. It helps people find teams, players, groups, coaches and places, arrange matches, communicate, record agreed results and share pictures. It is not a sports association, club, scout, sponsor, referee, employer of coaches or emergency service.",
    ],
  },
  {
    title: "Accounts and eligibility",
    body: [
      "Give accurate information, keep your password private and use only accounts or team roles you are authorised to manage. You are responsible for activity performed through your account.",
      "You must be 13 or older to have your own account. If you are 13 to 17, a parent or legal guardian must say yes before you join. A parent can run an account for a younger child.",
      "To protect young people, members under 18 cannot start private chats, post that they want to play, start groups, register as coaches or add pictures to the open board. They can still join teams and use team chats.",
      "A person under 18 may only have personal information submitted to Grassroots with the written consent and appropriate involvement of a parent or legal guardian. Adults must not use the platform to bypass a club's safeguarding rules.",
    ],
  },
  {
    title: "Matches are community agreements",
    body: [
      "Teams are responsible for checking opponents, venues, kick-off times, player eligibility, costs, transport, equipment, officials and local rules before playing.",
      "A challenge, fixture, ranking or profile is not a guarantee of safety, quality, availability or playing ability. Results and records may depend on confirmation by the people involved.",
    ],
  },
  {
    title: "Your health and safety",
    body: [
      "Sport can cause injury. You choose whether you are fit to play, and you play at your own risk. If you are ill, hurt or unsure, speak to a health worker first.",
      "Meet people you do not know in a public place, tell someone where you are going, and leave if you feel unsafe.",
    ],
  },
  {
    title: "Player matching",
    body: [
      "Cards are ordered by level, area, free days, past games and what other players say about behaviour, paying their share and turning up. A match is only a suggestion, so decide for yourself whether to meet someone.",
      "Rate people honestly. Do not trade, fake or threaten with ratings or results. A rating counts only when both players agree on the result.",
    ],
  },
  {
    title: "Coaches, classes and money",
    body: [
      "Coaches and organisers are independent people. Grassroots does not employ them or check their qualifications, so ask for proof before you pay or send a child.",
      "Grassroots does not take or hold payments. Any fee is agreed and paid between the people involved. Grassroots will never ask for your password or your bank or mobile money PIN.",
    ],
  },
  {
    title: "Acceptable conduct",
    body: [
      "Do not impersonate people or teams, publish false results, threaten or harass others, exploit children, arrange unlawful activity, upload content without permission, interfere with the service or use sports information for betting manipulation or fraud.",
      "Report serious concerns through the available reporting tools. If someone is in immediate danger, contact trusted local help or the appropriate authorities directly.",
    ],
  },
  {
    title: "Your content",
    body: [
      "You keep ownership of content you submit. You give Grassroots a limited permission to store, process and display that content only as needed to operate, secure and improve the service and to show information to the audiences you select.",
      "You must have permission to share team badges, photographs, video, match information and personal details. Do not post a child's image or personal information without the required guardian consent.",
      "Before you add a picture, the people in it must have said yes. A reported picture is taken down until it is checked. People who add harmful pictures can lose the right to add more.",
    ],
  },
  {
    title: "Availability and enforcement",
    body: [
      "The service may change, pause or contain errors, especially while features are being tested. We may restrict or remove accounts, content or access where reasonably necessary for safety, security, legal compliance or serious breaches of these Terms.",
      "To the extent permitted by law, Grassroots is provided without a guarantee that every match, opportunity, profile or connection will be successful. Nothing in these Terms excludes rights or liability that cannot lawfully be excluded.",
    ],
  },
  {
    title: "Law and changes",
    body: [
      "These Terms are governed by the laws of Zimbabwe, where Grassroots is run. They do not take away consumer rights you have under the law of the country where you live. We may update them when the service or legal requirements change. The effective date above will change when a new version is published.",
      "Questions about these Terms can be raised through the support or safeguarding channels available in Grassroots.",
    ],
  },
];

// Public web page required by Google Play: how to delete a Grassroots account.
const CHILD_SAFETY_SECTIONS = [
  {
    title: "Zero tolerance",
    body: [
      "Grassroots does not allow child sexual abuse or exploitation (CSAE) of any kind. This includes grooming, sexual messages to or about a child, sextortion, trafficking, and any sexual picture, video or drawing of a child (CSAM).",
      "This applies to every member, team, coach, group, chat, picture and profile, everywhere Grassroots is used.",
    ],
  },
  {
    title: "What we do",
    body: [
      "When we learn of this content or behaviour we remove it, close the account, keep what the law requires as evidence, and report it to the police and to the child protection authority for the country involved.",
      "A reported picture is taken down at once, until it has been checked.",
    ],
  },
  {
    title: "How children are protected in Grassroots",
    body: [
      "Members must be 13 or older. Members aged 13 to 17 need a parent or guardian to say yes.",
      "An adult and a member under 18 cannot open a private chat on their own. Members under 18 are not shown as online, are not shown in player matching, and cannot post for strangers to contact them.",
      "Pictures of matches played by youth teams are seen only by the two teams.",
    ],
  },
  {
    title: "How to report",
    body: [
      "In the app, use Report on a player, coach, chat, picture or post. You can report without the other person knowing.",
      "If a child is in danger now, call the police first. In Zimbabwe, Childline is free on 116.",
    ],
  },
  {
    title: "Staying safe online",
    body: [
      "Not everyone online is who they say they are. Never share your address, school, passwords or private pictures. Never meet someone alone. Tell a parent or your coach if anything feels wrong.",
    ],
  },
];

const DELETE_ACCOUNT_SECTIONS = [
  {
    title: "Delete your account in the app",
    body: [
      "Open Grassroots and sign in.",
      "Tap More at the bottom of the screen.",
      "Scroll down and tap Delete my account, then confirm.",
    ],
  },
  {
    title: "No phone? Delete on the web",
    body: [
      "Tap the button below to open Grassroots in your browser. Sign in with the same phone number, email, Google or Apple account, go to More and tap Delete my account.",
    ],
  },
  {
    title: "What is deleted",
    body: [
      "Your login, your account details, every profile you created, your posts, groups, classes, alerts, pictures, ratings and matching record are deleted straight away and cannot be recovered. A team with only you in it is deleted too.",
    ],
  },
  {
    title: "What is kept",
    body: [
      "Teams you created stay for your teammates. If you were the only admin, delete the team first: More, Team, Team settings, Delete team.",
      "Match results that both teams already confirmed stay in the teams' records.",
    ],
  },
];

const PRIVACY_SECTIONS = [
  {
    title: "Our privacy commitment",
    body: [
      "Grassroots processes personal information to run a community sport platform. Grassroots is run from Zimbabwe and can be used in other countries. This policy explains what we collect, why we use it and the choices available to you.",
      "We aim to follow Zimbabwe's Cyber and Data Protection Act [Chapter 12:07], and the data protection law that applies where you live.",
    ],
  },
  {
    title: "Information we collect",
    body: [
      "Account information may include your name, phone number or email address, authentication details and selected roles. We also keep your age group, whether a parent or guardian said yes if you are under 18, and when you agreed to the Terms and this policy.",
      "Sports information may include the games and sessions you write down for yourself, which only you can see, and a team, position, age group, availability, area, venue, fixtures, results, statistics, photographs, video, referee information and profile details you choose to provide.",
      "If you use player matching, we keep who you said yes or no to, results, ratings, and what players say about each other's behaviour, paying and turning up. Your yes or no is private until both say yes. Your place is kept only to about five kilometres.",
      "Service information may include messages, reports, confirmations, device or browser information, approximate usage events and information stored on your device. Precise device location is requested only when a feature needs it and your device grants permission.",
      "If you turn on phone alerts, we keep the alert address your browser gives us, so we can reach that phone. It is removed when you turn alerts off, sign out or delete your account.",
      "While Grassroots is open, other members can see that you are online. You can switch this off on your Me page. Pictures you add to the board are seen by members, or only by the two teams when a youth team played. We remove hidden details such as where a picture was taken. You can remove your pictures at any time, and they are deleted with your account.",
    ],
  },
  {
    title: "How we use information",
    body: [
      "We use information to create accounts, match nearby teams, organise fixtures, support football profiles, enable permitted conversations, confirm community records, prevent abuse, investigate reports, protect the service and meet legal obligations.",
      "We do not sell personal information. We do not use private conversations or precise location for advertising.",
    ],
  },
  {
    title: "Who can see information",
    body: [
      "Public football profiles and team pages may be visible to other users or visitors. Match details are shared with relevant participants. Private contact details, guardian details, safety reports and restricted conversations are not intended for public display.",
      "Information may be processed by trusted hosting, database, authentication and security providers working for the service. We may disclose information where required by law or reasonably necessary to protect a person from serious harm.",
    ],
  },
  {
    title: "Children and young players",
    body: [
      "A child is a person under 18. Children under 13 may not have their own account. Members aged 13 to 17 need a parent or guardian to say yes, are not shown as online and have fewer features. Do not submit a child's personal information unless a parent or legal guardian has given written consent and remains appropriately involved.",
      "Children's profiles should use the minimum information needed for sport. Exact birth dates, home addresses, private guardian contacts and private conversations must remain restricted. Safeguarding concerns take priority over discovery or promotion.",
    ],
  },
  {
    title: "Storage, security and retention",
    body: [
      "We use reasonable technical and organisational safeguards, but no online system is completely secure. Keep your password private and report suspected account misuse.",
      "We keep information only for as long as needed for the purpose described, safety and dispute records, legal obligations or a legitimate community record. Some information may remain in backups for a limited period after deletion.",
    ],
  },
  {
    title: "Your choices and rights",
    body: [
      "You may ask to access, correct or delete personal information, object to certain processing, withdraw consent where consent is the basis, or ask how information has been used. A guardian may exercise these rights for a child.",
      "Some public details and permissions can be changed inside the app. Other privacy requests can be raised through the support or safeguarding channels available in Grassroots. We may need to verify your identity before completing a request.",
    ],
  },
  {
    title: "Transfers and policy changes",
    body: [
      "Service providers may process information outside your country. Where this happens, we use reasonable contractual and technical safeguards appropriate to the information and applicable law.",
      "We may update this policy when features, providers or legal requirements change. The effective date above will show when the current version took effect.",
    ],
  },
];

const publicRouteFromUrl = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    let path = parsed.pathname || "";
    if ((!path || path === "/") && !["http:", "https:"].includes(parsed.protocol))
      path = parsed.hostname || "";
    path = `/${path}`.replace(/\/+/g, "/").replace(/^\/--\//, "/");
    const normalised = path.replace(/\/$/, "").toLowerCase() || "/";
    if (["/", "/index.html"].includes(normalised)) return null;
    if (["/terms", "/terms-and-conditions", "/terms-and-conditions.html"].includes(normalised))
      return "terms";
    if (["/privacy", "/privacy-policy", "/privacy-policy.html"].includes(normalised))
      return "privacy";
    if (["/child-safety", "/safety"].includes(normalised))
      return "child-safety";
    if (["/delete-account", "/account-deletion", "/delete"].includes(normalised))
      return "delete-account";
    // 404 page is parked for now: any other link (Expo Go's exp:// address,
    // friendlies://join-team, unknown web paths) simply opens the app.
    // To bring it back, return "not-found" here.
    return null;
  } catch {
    return null;
  }
};

function LegalLinks({ onOpen, light = false }) {
  return (
    <View style={s.legalLinks}>
      <Pressable
        onPress={() => onOpen("terms")}
        accessibilityRole="link"
        accessibilityLabel="Open Terms and Conditions"
      >
        <AppText style={[s.legalLinkText, light && s.legalLinkTextLight]}>
          Terms & Conditions
        </AppText>
      </Pressable>
      <View style={[s.legalLinkDot, light && s.legalLinkDotLight]} />
      <Pressable
        onPress={() => onOpen("privacy")}
        accessibilityRole="link"
        accessibilityLabel="Open Privacy Policy"
      >
        <AppText style={[s.legalLinkText, light && s.legalLinkTextLight]}>
          Privacy Policy
        </AppText>
      </Pressable>
      <View style={[s.legalLinkDot, light && s.legalLinkDotLight]} />
      <Pressable onPress={() => onOpen("child-safety")} accessibilityRole="link">
        <AppText style={[s.legalLinkText, light && s.legalLinkTextLight]}>
          Child safety
        </AppText>
      </Pressable>
    </View>
  );
}

function LegalPage({ kind, onClose, onSwitch }) {
  const privacy = kind === "privacy";
  const deletion = kind === "delete-account";
  const safety = kind === "child-safety";
  const sections = safety
    ? CHILD_SAFETY_SECTIONS
    : deletion
    ? DELETE_ACCOUNT_SECTIONS
    : privacy
      ? PRIVACY_SECTIONS
      : TERMS_SECTIONS;
  const title = safety
    ? "Child safety"
    : deletion
    ? "Delete your account"
    : privacy
      ? "Privacy Policy"
      : "Terms & Conditions";
  return (
    <SafeAreaView style={s.legalSafe}>
      <StatusBar barStyle="dark-content" />
      <View style={s.legalHeader}>
        <Pressable
          onPress={onClose}
          style={s.legalBackButton}
          accessibilityRole="button"
          accessibilityLabel="Return to Grassroots"
        >
          <Ionicons name="arrow-back" size={22} color={C.ink} />
        </Pressable>
        <Image
          source={require("./assets/grassroots-mark.png")}
          style={s.brandMark}
          accessibilityLabel="Grassroots"
        />
        <View style={{ flex: 1 }}>
          <AppText style={s.headerTitle}>GRASSROOTS</AppText>
          <AppText style={s.headerSub}>OUR SPORT · OUR RESPONSIBILITY</AppText>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.legalContent}
      >
        <View style={s.legalIntro}>
          <View style={s.legalIcon}>
            <Ionicons
              name={
                safety
                  ? "shield-checkmark-outline"
                  : deletion
                  ? "trash-outline"
                  : privacy
                    ? "lock-closed-outline"
                    : "document-text-outline"
              }
              size={25}
              color={C.gold}
            />
          </View>
          <AppText style={s.legalTitle}>{title}</AppText>
          {deletion ? null : (
            <AppText style={s.legalUpdated}>Effective {LEGAL_EFFECTIVE_DATE}</AppText>
          )}
          <AppText style={s.legalSummary}>
            {safety
              ? "Grassroots standards against child sexual abuse and exploitation."
              : deletion
              ? "You can delete your Grassroots account and its data at any time."
              : privacy
              ? "How Grassroots handles information while helping sports communities find and organise one another."
              : "The practical rules that keep Grassroots useful, fair and safe for everyone who plays."}
          </AppText>
        </View>
        <View style={s.legalDocument}>
          {sections.map((section, index) => (
            <View key={section.title} style={s.legalSection}>
              <View style={s.legalSectionNumber}>
                <AppText style={s.legalSectionNumberText}>{index + 1}</AppText>
              </View>
              <View style={s.legalSectionBody}>
                <AppText style={s.legalSectionTitle}>{section.title}</AppText>
                {section.body.map((paragraph) => (
                  <AppText key={paragraph} style={s.legalParagraph}>
                    {paragraph}
                  </AppText>
                ))}
              </View>
            </View>
          ))}
        </View>
        {deletion ? (
          <View style={s.legalSwitchPanel}>
            <Pressable
              onPress={onClose}
              style={s.legalSwitchButton}
              accessibilityRole="link"
            >
              <AppText style={s.legalSwitchButtonText}>
                Open Grassroots to delete my account
              </AppText>
              <Ionicons name="arrow-forward" size={18} color={C.redDark} />
            </Pressable>
          </View>
        ) : null}
        <View style={s.legalSwitchPanel}>
          <AppText style={s.legalSwitchTitle}>
            {privacy ? "Also read the platform rules" : "See how information is handled"}
          </AppText>
          <Pressable
            onPress={() => onSwitch(privacy ? "terms" : "privacy")}
            style={s.legalSwitchButton}
            accessibilityRole="link"
          >
            <AppText style={s.legalSwitchButtonText}>
              {privacy ? "Terms & Conditions" : "Privacy Policy"}
            </AppText>
            <Ionicons name="arrow-forward" size={18} color={C.redDark} />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Parked: not shown anywhere right now (see publicRouteFromUrl). Kept for later.
function NotFoundPage({ onHome, onOpenLegal }) {
  return (
    <SafeAreaView style={s.notFoundSafe}>
      <StatusBar barStyle="light-content" />
      <View style={s.notFoundPitch}>
        <View style={s.notFoundHalfwayLine} />
        <View style={s.notFoundCircle} />
        <View style={s.notFoundBall}>
          <Ionicons name="football-outline" size={32} color={C.redDark} />
        </View>
      </View>
      <View style={s.notFoundContent}>
        <View style={s.notFoundCodeRow}>
          <AppText style={s.notFoundCode}>4</AppText>
          <View style={s.notFoundZero}>
            <Ionicons name="football-outline" size={47} color={C.gold} />
          </View>
          <AppText style={s.notFoundCode}>4</AppText>
        </View>
        <AppText style={s.notFoundTitle}>This page has gone offside.</AppText>
        <AppText style={s.notFoundCopy}>
          The link may be old, incomplete or pointing to a page that has moved.
        </AppText>
        <Pressable onPress={onHome} style={s.notFoundButton}>
          <AppText style={s.notFoundButtonText}>Back to Grassroots</AppText>
          <Ionicons name="arrow-forward" size={20} color={C.redDark} />
        </Pressable>
        <LegalLinks onOpen={onOpenLegal} light />
      </View>
    </SafeAreaView>
  );
}

// "Delete my account" (Apple App Store rule 5.1.1(v)). Shown to signed-in accounts.
const DeleteAccountContext = createContext(null);
const DeleteTeamContext = createContext(null);
function DeleteAccountAction() {
  const onDelete = useContext(DeleteAccountContext);
  if (!onDelete) return null;
  return (
    <Pressable
      onPress={onDelete}
      style={s.deleteAccountButton}
      accessibilityRole="button"
      accessibilityLabel="Delete my account"
    >
      <Ionicons name="trash-outline" size={20} color={C.danger} />
      <AppText style={s.deleteAccountText}>Delete my account</AppText>
    </Pressable>
  );
}

function SignOutAction({ onSignOut, compact = false }) {
  return (
    <>
    <Pressable
      onPress={onSignOut}
      style={[s.moreSignOut, compact && s.moreSignOutCompact]}
      accessibilityRole="button"
      accessibilityLabel="Sign out of Grassroots"
    >
      <Ionicons name="log-out-outline" size={20} color={C.danger} />
      <View style={{ flex: 1 }}>
        <AppText style={s.moreSignOutTitle}>Sign out</AppText>
        <AppText style={s.moreSignOutCopy}>Return to the sign-in screen</AppText>
      </View>
    </Pressable>
    <DeleteAccountAction />
    </>
  );
}

const numbersOnly = (value) => value.replace(/[^0-9]/g, "");
const formatStoredDate = (value) => {
  if (!value) return "Not selected";
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};
const formatChatTime = (value) => {
  const date = value?.toDate
    ? value.toDate()
    : value?.seconds
      ? new Date(value.seconds * 1000)
      : value
        ? new Date(value)
        : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
const conversationIsUnread = (conversation, uid) =>
  Boolean(
    conversation?.lastMessage &&
      conversation.lastMessageSenderId !== uid &&
      !(conversation.readBy || []).includes(uid),
  );
const actionErrorText = (whatHappened, why, action) =>
  `${whatHappened}\n\nWhy: ${why}\n\nWhat to do: ${action}`;
const showActionError = (whatHappened, why, action) =>
  Alert.alert(
    whatHappened,
    `Why: ${why}\n\nWhat to do: ${action}`,
  );
const holdSuccessState = (milliseconds = 850) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function SaveSuccessNotice({ title, detail }) {
  if (!title) return null;
  return (
    <View style={s.saveSuccessNotice} accessibilityRole="alert">
      <Ionicons name="checkmark-circle" size={22} color={C.green} />
      <View style={{ flex: 1 }}>
        <AppText style={s.saveSuccessTitle}>{title}</AppText>
        {detail ? <AppText style={s.saveSuccessDetail}>{detail}</AppText> : null}
      </View>
    </View>
  );
}
// Photos and videos need Firebase Storage (paid Blaze plan). Until it is on,
// pickers stay hidden so nobody adds media only they can see.
const MEDIA_UPLOADS_ENABLED = false;

async function choosePlayerClip(data, update) {
  if ((data.videos || []).length >= 8)
    return Alert.alert(
      "Clip portfolio full",
      "Keep your best eight clips so a club can review the CV quickly.",
    );
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["videos"],
    allowsEditing: false,
  });
  if (result.canceled) return;
  const asset = result.assets[0];
  if (asset.duration && asset.duration > 30000)
    return Alert.alert(
      "Clip is longer than 30 seconds",
      "Trim it to one decisive football moment, then add it again.",
    );
  update((current) => ({
    videos: [
      ...(current.videos || []),
      {
        uri: asset.uri,
        name:
          asset.fileName ||
          `Evidence clip ${(current.videos || []).length + 1}`,
        duration: asset.duration || 30000,
        added: "Today",
      },
    ],
  }));
  Alert.alert(
    "Clip added",
    "The 30-second clip is now part of your player CV.",
  );
}

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(initialValue);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let active = true;
    const hydrationFallback = setTimeout(() => {
      if (active) setHydrated(true);
    }, 2500);
    AsyncStorage.getItem(key)
      .then((saved) => {
        if (active && saved) setValue(JSON.parse(saved));
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(hydrationFallback);
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
      clearTimeout(hydrationFallback);
    };
  }, [key]);
  useEffect(() => {
    if (hydrated)
      AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  }, [hydrated, key, value]);
  return [value, setValue, hydrated];
}

const initialRoleData = {
  Coach: {
    name: "",
    area: "",
    qualification: "",
    bio: "",
    profileImage: null,
    contactVisible: false,
    verificationRequested: false,
  },
  Player: {
    name: "",
    position: "",
    secondaryPosition: "",
    preferredFoot: "",
    area: "",
    bio: "",
    profileImage: null,
    contactVisible: false,
    verificationRequested: false,
    shirtNumber: "",
    ageBand: "",
    dateOfBirth: "",
    guardianName: "",
    guardianContact: "",
    guardianAccountId: "",
    guardianLinked: false,
    teamManagedYouthProfile: false,
    consentPhotos: false,
    consentVideos: false,
    consentTransport: false,
    consentTrials: false,
    nationality: "",
    heightCm: "",
    weightKg: "",
    languages: "",
    contractStatus: "",
    registrationId: "",
    season: "",
    appearances: "0",
    appearanceClaims: [],
    starts: "0",
    minutes: "0",
    goals: "0",
    assists: "0",
    yellowCards: "0",
    redCards: "0",
    careerHistory: [],
    achievements: [],
    club: "",
    rsvp: false,
    paid: false,
    videos: [],
    training: [],
    messages: [],
    chatRead: true,
  },
  Referee: {
    name: "",
    profileImage: null,
    area: "",
    nationality: "",
    association: "",
    refereePath: "Community volunteer",
    refereeRole: "",
    category: "",
    certificateLevel: 0,
    certificates: [],
    observerRating: 0,
    fitnessTest: "",
    languages: "",
    fifaId: "",
    matchesRefereed: 0,
    assistantMatches: 0,
    contactVisible: false,
    verificationRequested: false,
    volunteered: [],
    subscribed: false,
    availability: false,
  },
};
const secondaryPositionsByPrimary = {
  Goalkeeper: ["Sweeper keeper"],
  Defender: ["Centre back", "Left back", "Right back", "Wing back"],
  Midfielder: [
    "Defensive midfield",
    "Central midfield",
    "Attacking midfield",
    "Left midfield",
    "Right midfield",
  ],
  Forward: ["Striker", "Second striker", "Left wing", "Right wing"],
};
const fixtures = [];
const communityFixtures = [];
const table = [];
const displayName = (value, fallback = "Player") =>
  String(value || fallback).trim() || fallback;
const titleLabel = (value) =>
  String(value || "")
    .split(/\s+/)
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
const firstName = (value) => displayName(value).split(/\s+/)[0];
const lastName = (value) => {
  const safe = displayName(value);
  return safe.split(/\s+/).slice(1).join(" ") || safe;
};
const initials = (n) =>
  displayName(n, "?")
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const localDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const validClockTime = (value) => {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  return Boolean(
    match &&
    Number(match[1]) >= 0 &&
    Number(match[1]) <= 23 &&
    Number(match[2]) >= 0 &&
    Number(match[2]) <= 59,
  );
};

const clockInput = (value) => {
  const digits = String(value || "")
    .replace(/\D/g, "")
    .slice(0, 4);
  return digits.length <= 2
    ? digits
    : `${digits.slice(0, 2)}:${digits.slice(2)}`;
};

const ageFromDate = (value) => {
  if (!value) return "";
  const birth = new Date(value);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const birthdayPassed =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() >= birth.getDate());
  if (!birthdayPassed) age -= 1;
  return age >= 0 ? `${age} years` : "";
};

const availabilityProblem = (post, matches = [], teamId = "") => {
  if (!post.date) return "Choose an availability date.";
  if (!validClockTime(post.time)) return "Enter a valid time in HH:MM format.";
  const today = localDateKey();
  if (post.date === today) {
    const kickoff = new Date(`${post.date}T${post.time}:00`);
    if (kickoff.getTime() <= Date.now())
      return "Today’s availability must start after the current time.";
  }
  const conflict = matches.some(
    (match) =>
      ["confirmed", "result_pending", "result_disputed"].includes(
        match.status,
      ) &&
      match.participantTeamIds?.includes(teamId) &&
      match.matchDate === post.date &&
      match.kickoff === post.time,
  );
  return conflict
    ? "Your team already has a confirmed match at this date and time."
    : "";
};

const teamLocationLabel = (location) =>
  [location?.suburb, location?.city, location?.province, location?.country]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(", ");

const FOOTBALL_CATEGORIES = ["Men's", "Women's", "Mixed/Open"];
// Average of the 1–5 stars teams gave a referee after matches.
const refereeRatingSummary = (refereeId, reviews = []) => {
  const ratings = reviews
    .filter((review) => review.refereeId === refereeId)
    .map((review) => Number(review.refereeRating || 0))
    .filter((value) => value > 0);
  if (!ratings.length) return null;
  const avg = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
  return { avg: Math.round(avg * 10) / 10, count: ratings.length };
};
function RatingLine({ summary }) {
  if (!summary)
    return <AppText style={s.meta}>No ratings yet</AppText>;
  return (
    <View style={s.ratingLine}>
      <Ionicons name="star" size={15} color={C.gold} />
      <AppText style={s.ratingText}>
        {summary.avg.toFixed(1)} · {summary.count}{" "}
        {summary.count === 1 ? "rating" : "ratings"}
      </AppText>
    </View>
  );
}
const ONLINE_WINDOW_MS = 10 * 60 * 1000;
const timeValueMs = (value) =>
  value?.toMillis?.() ??
  (value?.seconds != null ? value.seconds * 1000 : value ? Date.parse(value) : 0);
// Filled by the app every minute and a half with the people who are here now.
let ONLINE_NOW = new Set();
const teamIsOnline = (team) =>
  ONLINE_NOW.has(team?.ownerId) || Date.now() - (timeValueMs(team?.lastActiveAt) || 0) < ONLINE_WINDOW_MS;
const footballCategory = (record) =>
  record?.teamCategory || record?.competitionCategory || "Mixed/Open";
const sameFootballCategory = (first, second) =>
  footballCategory(first) === footballCategory(second);

const savedTeamLocation = (team) => ({
  country: team?.location?.country || (team ? "Zimbabwe" : ""),
  province: team?.location?.province || "",
  city: team?.location?.city || "",
  suburb: team?.location?.suburb || (!team?.location ? team?.area || "" : ""),
});

const locationZone = (area = "") =>
  townOf(area) ||
  String(area)
    .toLowerCase()
    .split(/[,/|]+/)
    .map((part) => part.trim())
    .find(Boolean) ||
  "";

const prioritizeByLocation = (items, area = "") => {
  const localZone = locationZone(area);
  if (!localZone) return items;
  const localityScore = (item) => {
    const candidateZone = locationZone(
      `${item.area || ""}, ${item.ground?.name || ""}`,
    );
    return candidateZone === localZone ? 1 : 0;
  };
  return items.filter(localityScore).sort((first, second) => {
    const difference = localityScore(second) - localityScore(first);
    if (difference) return difference;
    return (first.name || "").localeCompare(second.name || "");
  });
};

const statsPeriods = ["All time", "This year", "This month", "This week"];

const isDateInStatsPeriod = (value, period, now = new Date()) => {
  if (period === "All time") return true;
  const date = new Date(`${String(value || "").slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  if (period === "This year") return date.getFullYear() === now.getFullYear();
  if (period === "This month")
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    );
  const start = new Date(now);
  const day = (start.getDay() + 6) % 7;
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - day);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return date >= start && date < end;
};

const emptyTeamStats = () => ({
  matches: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  points: 0,
  rankingScore: 0,
  yellowCards: 0,
  redCards: 0,
});

const teamStatsForPeriod = (team, matches = [], period = "All time") => {
  if (period === "All time")
    return { ...emptyTeamStats(), ...(team?.stats || {}) };
  return matches
    .filter(
      (match) =>
        match.status === "completed" &&
        match.result &&
        match.participantTeamIds?.includes(team?.id) &&
        isDateInStatsPeriod(
          match.matchDate || match.completedAt?.toDate?.()?.toISOString(),
          period,
        ),
    )
    .reduce((stats, match) => {
      const home = match.homeTeamId === team.id;
      const goalsFor = Number(
        home ? match.result.homeScore || 0 : match.result.awayScore || 0,
      );
      const goalsAgainst = Number(
        home ? match.result.awayScore || 0 : match.result.homeScore || 0,
      );
      const draw = goalsFor === goalsAgainst;
      const win = goalsFor > goalsAgainst;
      const teamEvents = (match.result.events || []).filter(
        (event) =>
          event.teamId === team.id ||
          (!event.teamId && match.resultSubmittedByTeamId === team.id),
      );
      stats.matches += 1;
      stats.wins += win ? 1 : 0;
      stats.draws += draw ? 1 : 0;
      stats.losses += !win && !draw ? 1 : 0;
      stats.goalsFor += goalsFor;
      stats.goalsAgainst += goalsAgainst;
      stats.points += draw ? 1 : win ? 3 : 0;
      stats.rankingScore +=
        (draw ? 1 : win ? 3 : 0) *
        (match.competitionId || match.matchType === "league" ? 2 : 1);
      stats.yellowCards += teamEvents.filter((event) =>
        ["yellow", "yellow_card", "Yellow card"].includes(event.type),
      ).length;
      stats.redCards += teamEvents.filter((event) =>
        ["red", "red_card", "Red card"].includes(event.type),
      ).length;
      return stats;
    }, emptyTeamStats());
};

const teamHonours = (team, leagues = []) => {
  const participated = leagues.filter((league) =>
    league.teamIds?.includes(team?.id),
  );
  const won = participated.filter(
    (league) =>
      [league.winnerTeamId, league.championTeamId].includes(team?.id) ||
      league.winner?.teamId === team?.id,
  );
  const awards = participated.flatMap((league) =>
    (league.awardRecipients || [])
      .filter((award) => award.teamId === team?.id)
      .map((award) => ({
        ...award,
        competitionName: league.name,
      })),
  );
  return { participated, won, awards };
};

const matchesToGoalMilestone = (team, matches = [], target = 100) => {
  let total = 0;
  const completed = matches
    .filter(
      (match) =>
        match.status === "completed" &&
        match.result &&
        match.participantTeamIds?.includes(team?.id),
    )
    .sort((first, second) =>
      String(first.matchDate || "").localeCompare(
        String(second.matchDate || ""),
      ),
    );
  for (let index = 0; index < completed.length; index += 1) {
    const match = completed[index];
    const home = match.homeTeamId === team.id;
    total += Number(
      home ? match.result.homeScore || 0 : match.result.awayScore || 0,
    );
    if (total >= target)
      return {
        reached: true,
        matches: index + 1,
        date: match.matchDate || "",
      };
  }
  return {
    reached: false,
    goals: total,
    remaining: Math.max(0, target - total),
  };
};

const playerStatsForPeriod = (data, period = "All time") => {
  if (period === "All time")
    return {
      appearances: Number(data.appearances || 0),
      starts: Number(data.starts || 0),
      minutes: Number(data.minutes || 0),
      goals: Number(data.goals || 0),
      assists: Number(data.assists || 0),
      yellowCards: Number(data.yellowCards || 0),
      redCards: Number(data.redCards || 0),
    };
  const records = [
    ...(data.statHistory || []),
    ...(data.appearanceClaims || []),
  ];
  return records
    .filter((record) => {
      const status = String(record.status || "").toLowerCase();
      return (
        ["confirmed", "verified", "accepted", "completed"].some((value) =>
          status.includes(value),
        ) &&
        isDateInStatsPeriod(
          record.playedOn || record.matchDate || record.date,
          period,
        )
      );
    })
    .reduce(
      (stats, record) => ({
        appearances: stats.appearances + Number(record.appearances || 1),
        starts:
          stats.starts +
          Number(record.started === false ? 0 : record.starts || 1),
        minutes: stats.minutes + Number(record.minutes || 0),
        goals: stats.goals + Number(record.goals || 0),
        assists: stats.assists + Number(record.assists || 0),
        yellowCards: stats.yellowCards + Number(record.yellowCards || 0),
        redCards: stats.redCards + Number(record.redCards || 0),
      }),
      {
        appearances: 0,
        starts: 0,
        minutes: 0,
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
      },
    );
};

const distanceBetweenTeams = (first, second) => {
  const firstPoint = first?.ground?.coordinate;
  const secondPoint = second?.ground?.coordinate;
  if (
    !first?.ground?.name ||
    !second?.ground?.name ||
    !Number.isFinite(firstPoint?.latitude) ||
    !Number.isFinite(firstPoint?.longitude) ||
    !Number.isFinite(secondPoint?.latitude) ||
    !Number.isFinite(secondPoint?.longitude)
  )
    return locationZone(first?.area) === locationZone(second?.area) ? 1 : null;
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeGap = radians(secondPoint.latitude - firstPoint.latitude);
  const longitudeGap = radians(secondPoint.longitude - firstPoint.longitude);
  const firstLatitude = radians(firstPoint.latitude);
  const secondLatitude = radians(secondPoint.latitude);
  const haversine =
    Math.sin(latitudeGap / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeGap / 2) ** 2;
  return Math.round(
    6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)),
  );
};

// Big yellow "listen" button + language button on every main screen.
function ListenButton({ text, helpKey, dark = true }) {
  const { lang } = useUiPrefs();
  const [on, setOn] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const say = () => {
    if (on) {
      stopSpeaking();
      setOn(false);
      return;
    }
    const help = SCREEN_HELP[helpKey]?.[lang] || SCREEN_HELP[helpKey]?.en;
    const spoken = help || displayText(text, lang);
    setOn(true);
    speakText(spoken, lang, { onDone: () => setOn(false) });
  };
  return (
    <MotionPressable
      onPress={say}
      style={[s.listenButton, on && s.listenButtonOn, !dark && { borderColor: C.line }]}
      accessibilityRole="button"
      accessibilityLabel={translate("listen", lang) || "Listen"}
    >
      <Ionicons name={on ? "stop" : "volume-high-outline"} size={24} color={on || !dark ? C.redDark : C.white} />
    </MotionPressable>
  );
}

function LanguageSheet({ visible, close }) {
  const { lang, setLang, big, setBig } = useUiPrefs();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={s.langScrim} onPress={close} accessibilityLabel="Close">
        <Pressable style={s.langSheet} onPress={() => {}}>
          <AppText style={s.langTitle}>Language</AppText>
          {LANGS.map((l) => (
            <MotionPressable
              key={l.id}
              onPress={() => setLang(l.id)}
              style={[s.langOption, lang === l.id && s.langOptionOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: lang === l.id }}
            >
              <AppText style={s.langOptionText}>{l.label}</AppText>
              {lang === l.id ? <Ionicons name="checkmark-circle" size={28} color={C.redDark} /> : null}
            </MotionPressable>
          ))}
          <MotionPressable
            onPress={() => setBig(!big)}
            style={[s.langOption, big && s.langOptionOn]}
            accessibilityRole="switch"
            accessibilityState={{ checked: big }}
          >
            <AppText style={s.langOptionText}>A+  Bigger text</AppText>
            {big ? <Ionicons name="checkmark-circle" size={28} color={C.redDark} /> : null}
          </MotionPressable>
          <View style={s.safeNote}>
            <Ionicons name="shield-checkmark" size={22} color={C.green} />
            <AppText style={s.safeNoteText}>This app never asks for your bank or mobile money PIN.</AppText>
          </View>
          <MotionPressable onPress={close} style={s.langDone} accessibilityRole="button">
            <AppText style={s.langDoneText}>Done</AppText>
          </MotionPressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function BrandHeader({
  title = "GRASSROOTS",
  notificationCount = 0,
  onNotifications,
}) {
  const facet = useContext(SportContext);
  const helpKey = String(title).toLowerCase().replace("players", "partners");
  return (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        <AppText style={s.brandHeaderTitle} numberOfLines={1} maxSize={30}>{title}</AppText>
        {facet.sport && facet.openPicker ? (
          <Pressable
            onPress={facet.openPicker}
            style={s.sportSwitch}
            accessibilityRole="button"
            accessibilityLabel={`Sport: ${sportInfo(facet.sport).label}. Change sport`}
            hitSlop={8}
          >
            <SportIcon sport={facet.sport} size={15} color={sportColor(facet.sport)} />
            <AppText style={s.sportSwitchText} numberOfLines={1} maxSize={16}>
              {sportInfo(facet.sport).label}
            </AppText>
            <Ionicons name="chevron-down" size={14} color={sportColor(facet.sport)} />
          </Pressable>
        ) : (
          <AppText style={s.brandHeaderSub} numberOfLines={1} maxSize={15}>Your sport. Near you.</AppText>
        )}
      </View>
      <ListenButton text={title} helpKey={helpKey} dark={false} />
      {onNotifications || notificationCount ? <MotionPressable
        onPress={onNotifications}
        disabled={!onNotifications}
        style={s.headerBell}
        accessibilityRole="button"
        accessibilityLabel={
          notificationCount
            ? `${notificationCount} unread notifications`
            : "Notifications"
        }
      >
        <Ionicons name="notifications-outline" size={24} color={C.redDark} />
        {notificationCount ? (
          <View style={s.headerBellBadge}>
            <AppText style={s.headerBellBadgeText}>
              {notificationCount > 9 ? "9+" : notificationCount}
            </AppText>
          </View>
        ) : null}
      </MotionPressable> : null}
    </View>
  );
}

function NotificationInbox({ notifications = [], onClear, close }) {
  useBackLayer(close);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close} accessibilityLabel="Close notifications">
          <Ionicons name="close" size={24} color={C.ink} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>NOTIFICATIONS</AppText>
          <AppText style={s.headerSub}>NEW FOR YOU</AppText>
        </View>
      </View>
      <View style={s.screenIntro}>
        <AppText style={s.screenTitle}>Updates</AppText>
        <AppText style={s.body}>
          Matches, teams and requests that need your answer.
        </AppText>
      </View>
      <View style={s.communityListSection}>
        {notifications.map((item) => (
          <View style={s.notificationRow} key={item.id}>
            <View style={s.notificationIcon}>
              <Ionicons
                name={
                  item.type === "team_challenge"
                    ? "shield-outline"
                    : item.type === "result_confirmation"
                      ? "football-outline"
                      : "person-add-outline"
                }
                size={20}
                color={C.ink}
              />
              {!item.read ? <View style={s.notificationUnreadDot} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.notificationTitle}>{item.title}</AppText>
              <AppText style={s.notificationBody}>{item.body}</AppText>
            </View>
            <Pressable
              onPress={() => onClear?.(item)}
              accessibilityLabel={`Clear ${item.title || "notification"}`}
              style={s.notificationClear}
            >
              <Ionicons name="close" size={18} color={C.muted} />
            </Pressable>
          </View>
        ))}
        {!notifications.length ? (
          <View style={s.emptyState}>
            <Ionicons
              name="checkmark-circle-outline"
              size={30}
              color={C.green}
            />
            <AppText style={s.team}>You are up to date</AppText>
            <AppText style={s.body}>
              New requests and match updates will appear here.
            </AppText>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
function Label({ children }) {
  return <AppText style={s.label}>{children}</AppText>;
}
function CommunityFixtureRow({
  item,
  onPress,
  compact = false,
  narrow = false,
}) {
  if (narrow) {
    return (
      <Pressable
        onPress={() => onPress?.(item)}
        style={({ pressed }) => [
          s.communityFixtureNarrow,
          pressed && s.communityFixturePressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${item.home} against ${item.away}, ${item.time}`}
      >
        <View style={s.communityFixtureNarrowTop}>
          <View style={s.communityNarrowKickoff}>
            <AppText style={s.communityTime}>{item.time}</AppText>
            <AppText style={s.communityDay}>{item.day}</AppText>
          </View>
          <AppText
            style={[
              s.communityStatus,
              item.status === "Open spot" && s.communityStatusOpen,
            ]}
          >
            {item.status}
          </AppText>
        </View>
        <View style={s.communityFixtureNarrowTeams}>
          {[item.home, item.away].map((team, index) => (
            <View key={team} style={s.communityTeamLine}>
              <View
                style={[
                  s.communityMiniBadge,
                  index === 1 && s.communityMiniBadgeAway,
                ]}
              >
                <AppText style={s.communityMiniBadgeText}>
                  {initials(team)}
                </AppText>
              </View>
              <AppText style={s.communityTeamName}>{team}</AppText>
            </View>
          ))}
        </View>
        <View style={s.communityFixtureNarrowFooter}>
          <Ionicons name="location-outline" size={15} color={C.muted} />
          <AppText style={s.communityNarrowVenue} numberOfLines={1}>
            {item.venue}
          </AppText>
          <Ionicons name="chevron-forward" size={17} color={C.muted} />
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={() => onPress?.(item)}
      style={({ pressed }) => [
        s.communityFixtureRow,
        compact && s.communityFixtureRowCompact,
        pressed && s.communityFixturePressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${item.home} against ${item.away}, ${item.time}`}
    >
      <View style={s.communityTimeBlock}>
        <AppText style={s.communityTime}>{item.time}</AppText>
        <AppText style={s.communityDay}>{item.day}</AppText>
      </View>
      <View style={s.communityFixtureMain}>
        <View style={s.communityTeamLine}>
          <View style={s.communityMiniBadge}>
            <AppText style={s.communityMiniBadgeText}>
              {initials(item.home)}
            </AppText>
          </View>
          <AppText style={s.communityTeamName} numberOfLines={1}>
            {item.home}
          </AppText>
        </View>
        <View style={s.communityTeamLine}>
          <View style={[s.communityMiniBadge, s.communityMiniBadgeAway]}>
            <AppText style={s.communityMiniBadgeText}>
              {initials(item.away)}
            </AppText>
          </View>
          <AppText style={s.communityTeamName} numberOfLines={1}>
            {item.away}
          </AppText>
        </View>
        <AppText style={s.communityVenue} numberOfLines={1}>
          {item.venue}
        </AppText>
      </View>
      <View style={s.communityFixtureEnd}>
        <AppText
          style={[
            s.communityStatus,
            item.status === "Open spot" && s.communityStatusOpen,
          ]}
        >
          {item.status}
        </AppText>
        <Ionicons name="chevron-forward" size={16} color={C.muted} />
      </View>
    </Pressable>
  );
}

function CommunityMatchSheet({ match, close }) {
  return (
    <Modal
      transparent
      visible={Boolean(match)}
      animationType="slide"
      onRequestClose={close}
    >
      <View style={s.modalBack}>
        <View style={s.sheet}>
          <View style={s.sheetHandle} />
          <Label>
            {match?.day} · {match?.status}
          </Label>
          <AppText style={s.h2}>Match details</AppText>
          <View style={s.matchSheetTeams}>
            <View style={s.matchSheetTeam}>
              <View style={s.matchSheetBadge}>
                <AppText style={s.matchSheetBadgeText}>
                  {initials(match?.home || "")}
                </AppText>
              </View>
              <AppText style={s.team}>{match?.home}</AppText>
            </View>
            <View style={s.matchSheetKickoff}>
              <AppText style={s.matchSheetTime}>{match?.time}</AppText>
              <AppText style={s.meta}>KICK-OFF</AppText>
            </View>
            <View style={s.matchSheetTeam}>
              <View style={[s.matchSheetBadge, { backgroundColor: C.red }]}>
                <AppText style={s.matchSheetBadgeText}>
                  {initials(match?.away || "")}
                </AppText>
              </View>
              <AppText style={s.team}>{match?.away}</AppText>
            </View>
          </View>
          <View style={s.matchSheetVenue}>
            <Ionicons name="location-outline" size={19} color={C.red} />
            <View>
              <AppText style={s.team}>{match?.venue}</AppText>
              <AppText style={s.meta}>Open venue and arrival details</AppText>
            </View>
          </View>
          <Pressable style={s.wideButton} onPress={close}>
            <Ionicons name="chatbubble-outline" color="white" />
            <AppText style={s.primaryText}>Message both captains</AppText>
          </Pressable>
          <Pressable style={s.outlineButton} onPress={close}>
            <AppText style={s.buttonText}>Close</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function PostAvailabilityFlow({ close, team, onPublish, matches = [] }) {
  useBackLayer(close);
  const [post, setPost] = usePersistentState(
    `friendlies-team-availability-${team?.id || "draft"}`,
    { date: "", days: [], time: "", venue: "", published: false },
  );
  const [publishing, setPublishing] = useState(false);
  const [customTime, setCustomTime] = useState(false);
  const problem = availabilityProblem(post, matches, team?.id);
  const hostRule = canTeamHost(team, matches);
  const homeBlocked = !hostRule.ok;
  const travelBlocked = mustTeamHost(team, matches);
  useEffect(() => {
    if (travelBlocked && post.venue === "Can travel") {
      setPost((current) => ({ ...current, venue: "Can host", published: false }));
      return;
    }
    if (homeBlocked && post.venue === "Can host") {
      setPost((current) => ({
        ...current,
        venue: "Can travel",
        published: false,
      }));
    }
  }, [homeBlocked, travelBlocked, post.venue, setPost]);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close}>
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ marginLeft: 14 }}>
          <AppText style={s.headerTitle}>POST AVAILABILITY</AppText>
          <AppText style={s.headerSub}>{team?.name || "YOUR TEAM"}</AppText>
        </View>
      </View>
      <View style={s.formIntro}>
        <AppText style={s.screenTitle}>When can your team play?</AppText>
        <AppText style={s.body}>
          Nearby teams can send a request after you publish.
        </AppText>
        <AppText style={s.formLabel}>Available date</AppText>
        <DateField
          value={post.date || ""}
          onChange={(date) =>
            setPost((current) => ({
              ...current,
              date,
              days: [
                new Date(`${date}T12:00:00`).toLocaleDateString("en-ZW", {
                  weekday: "long",
                }),
              ],
              published: false,
            }))
          }
          minimumDate={new Date()}
          accessibilityLabel="Choose availability date"
        />
        <AppText style={s.formLabel}>Preferred kickoff</AppText>
        <View style={s.optionWrap}>
          {["10:00", "15:00", "18:00", "Custom"].map((item) => (
            <Pressable
              key={item}
              onPress={() => {
                setCustomTime(item === "Custom");
                setPost((current) => ({
                  ...current,
                  time: item === "Custom" ? "" : item,
                  published: false,
                }));
              }}
              style={[
                s.formChoice,
                ((item === "Custom" && customTime) || post.time === item) &&
                  s.formChoiceActive,
              ]}
            >
              <AppText
                style={[
                  s.formChoiceText,
                  ((item === "Custom" && customTime) || post.time === item) &&
                    s.formChoiceTextActive,
                ]}
              >
                {item}
              </AppText>
            </Pressable>
          ))}
        </View>
        {customTime ? (
          <>
            <AppText style={s.formLabel}>Custom kickoff time</AppText>
            <TextInput
              value={post.time}
              onChangeText={(time) =>
                setPost((current) => ({
                  ...current,
                  time: clockInput(time),
                  published: false,
                }))
              }
              keyboardType="number-pad"
              maxLength={5}
              placeholder="14:30"
              placeholderTextColor={C.muted}
              style={s.formInput}
              accessibilityLabel="Enter custom kickoff time"
            />
          </>
        ) : null}
        <AppText style={s.formLabel}>Venue</AppText>
        <View style={s.optionWrap}>
          {["Can host", "Can travel", "Either"].map((item) => (
            <Pressable
              key={item}
              disabled={
                (item === "Can host" && homeBlocked) ||
                (item === "Can travel" && travelBlocked)
              }
              onPress={() =>
                setPost((current) => ({
                  ...current,
                  venue: item,
                  published: false,
                }))
              }
              style={[
                s.formChoice,
                post.venue === item && s.formChoiceActive,
                ((item === "Can host" && homeBlocked) ||
                  (item === "Can travel" && travelBlocked)) &&
                  s.buttonDisabled,
              ]}
            >
              <AppText
                style={[
                  s.formChoiceText,
                  post.venue === item && s.formChoiceTextActive,
                ]}
              >
                {item}
              </AppText>
            </Pressable>
          ))}
        </View>
        {homeBlocked || travelBlocked ? (
          <AppText style={s.formHelp}>
            {homeBlocked
              ? `${hostRule.reason}.`
              : `${team?.name || "Your team"} travelled the last 3 games.`}
          </AppText>
        ) : null}
        <View style={s.availabilityPreview}>
          <Ionicons name="calendar-outline" size={23} color={C.red} />
          <View style={{ flex: 1 }}>
            <AppText style={s.team}>
              {post.date ? formatStoredDate(post.date) : "Choose a date"}
            </AppText>
            <AppText style={s.meta}>
              {post.time || "Choose a time"} · {post.venue || "Choose a venue"}
            </AppText>
          </View>
        </View>
        {post.date && post.time && problem ? (
          <View style={s.profilePrivacyNote}>
            <Ionicons name="alert-circle-outline" size={20} color={C.red} />
            <AppText style={[s.body, { flex: 1 }]}>{problem}</AppText>
          </View>
        ) : null}
        <Pressable
          disabled={
            publishing ||
            !post.date ||
            !post.time ||
            !post.venue ||
            Boolean(problem)
          }
          onPress={async () => {
            setPublishing(true);
            try {
              await onPublish(post);
              setPost((current) => ({ ...current, published: true }));
              Alert.alert(
                "Availability published",
                "Other teams can now find this availability.",
              );
            } catch (error) {
              showActionError(
                "Availability was not published.",
                plainError(error) || "The save request did not reach the service.",
                "Check the date, time and connection, then publish again.",
              );
            } finally {
              setPublishing(false);
            }
          }}
          style={[
            s.saveLineupButton,
            post.published && s.saveLineupButtonSaved,
            (publishing ||
              !post.date ||
              !post.time ||
              !post.venue ||
              Boolean(problem)) &&
              s.buttonDisabled,
          ]}
        >
          <Ionicons
            name={post.published ? "checkmark-circle" : "megaphone-outline"}
            color="white"
            size={18}
          />
          <AppText style={s.saveLineupText}>
            {publishing
              ? "PUBLISHING"
              : post.published
                ? "AVAILABILITY LIVE"
                : "PUBLISH AVAILABILITY"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function CommunityHome({
  onOpenTrain,
  onFindFriendly,
  onSeeAll,
  team,
  onOpenTeam,
  onPublishAvailability,
  matches = [],
  notifications = [],
  onClearNotification,
  teams = [],
  classes = [],
  leagues = [],
}) {
  const [posting, setPosting] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  if (posting)
    return (
      <PostAvailabilityFlow
        close={() => setPosting(false)}
        team={team}
        onPublish={onPublishAvailability}
        matches={matches}
      />
    );
  if (showNotifications)
    return (
      <NotificationInbox
        notifications={notifications}
        onClear={onClearNotification}
        close={() => setShowNotifications(false)}
      />
    );
  return (
    <ExploreHome
      team={team}
      teams={teams}
      leagues={leagues}
      matches={matches}
      notifications={notifications}
      onNotifications={() => setShowNotifications(true)}
      onFindTeam={onFindFriendly}
      onPostDate={() => setPosting(true)}
    />
  );
}

function TeamHub({
  role,
  currentUid,
  team,
  onCreate,
  teams = [],
  onRequestTeam,
  conversations = [],
  publicProfiles = [],
}) {
  const explore = useContext(SportContext);
  const here = explore.place;
  const hereArea = here ? placeLabel(here) : "";
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [search, setSearch] = useState("");
  const [requestedTeams, setRequestedTeams] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedTeamChat, setSelectedTeamChat] = useState(null);
  const [teamMessages, setTeamMessages] = useState([]);
  const [teamDraft, setTeamDraft] = useState("");
  useEffect(() => {
    if (!selectedTeamChat?.id) return undefined;
    return subscribeConversationMessages(
      selectedTeamChat.id,
      setTeamMessages,
      () => setTeamMessages([]),
    );
  }, [selectedTeamChat]);
  const create = async () => {
    if (!name.trim() || !area.trim()) {
      setError(
        actionErrorText(
          "The team was not created.",
          "The team name or home area is empty.",
          "Enter both details, then create the team again.",
        ),
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onCreate({ name, area });
      setName("");
      setArea("");
    } catch {
      setError(
        actionErrorText(
          "The team was not created.",
          "The save request did not finish.",
          "Check your connection and create the team again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };
  const needle = search.trim().toLowerCase();
  const nearTeams = hereArea ? prioritizeByLocation(teams, hereArea) : [];
  const matchingTeams = needle
    ? teams.filter((item) =>
        `${item.name || ""} ${item.area || ""}`.toLowerCase().includes(needle),
      )
    : [...nearTeams, ...teams.filter((item) => !nearTeams.includes(item))];
  const playerCount = publicProfiles.filter(
    (profile) =>
      profile.role === "Player" && team?.memberIds?.includes(profile.ownerId),
  ).length;
  const recordedPlayerCount = Math.max(
    playerCount,
    Number(team?.stats?.players || 0),
  );
  const staffCount = new Set([
    ...(team?.adminIds || []),
    ...(team?.coachIds || []),
    ...(team?.captainIds || []),
  ]).size;
  const teamConversation = conversations.find(
    (conversation) =>
      conversation.scope === "team" &&
      conversation.teamId === team?.id &&
      conversation.archived !== true,
  );
  const teamRows = [
    {
      icon: "people-outline",
      title: "Members",
      copy: "Players and staff connected to this team",
      value: `${recordedPlayerCount + staffCount}`,
    },
    {
      icon: "chatbubbles-outline",
      title: "Team chat",
      copy: "Messages shared only with team members",
      value: teamConversation ? "OPEN" : "SETTING UP",
    },
    {
      icon: "wallet-outline",
      title: "Team payments",
      copy: "Dues and team expenses",
      value: `$${Number(team?.wallet?.balance || 0).toFixed(2)}`,
    },
    {
      icon: "shirt-outline",
      title: "Squad",
      copy: "Team selection and formation",
      value: recordedPlayerCount
        ? `${recordedPlayerCount} PLAYER${recordedPlayerCount === 1 ? "" : "S"}`
        : "NO PLAYERS",
    },
  ];
  const teamStats = team?.stats || {};
  const goalDifference =
    Number(teamStats.goalsFor || 0) - Number(teamStats.goalsAgainst || 0);
  const pointsPerGame = Number(teamStats.matches || 0)
    ? (Number(teamStats.points || 0) / Number(teamStats.matches)).toFixed(2)
    : "0.00";
  if (selectedTeamChat)
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={KEYBOARD_MOVES}
      >
        <View style={s.subHeader}>
          <Pressable
            onPress={() => setSelectedTeamChat(null)}
            accessibilityLabel="Back to team"
          >
            <Ionicons name="arrow-back" size={23} color={C.ink} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>
              {selectedTeamChat.title || `${team?.name || "Team"} chat`}
            </AppText>
            <AppText style={s.headerSub}>PERMANENT TEAM ROOM</AppText>
          </View>
          <Ionicons name="lock-closed" size={17} color={C.green} />
        </View>
        <ChatScroll
          contentContainerStyle={s.conversationMessages}
        >
          {!teamMessages.length ? (
            <View style={s.chatEmpty}>
              <Ionicons name="chatbubble-outline" size={27} color={C.muted} />
              <AppText style={s.team}>Start the team conversation</AppText>
              <AppText style={s.body}>
                Every current team member can read and reply here.
              </AppText>
            </View>
          ) : null}
          {teamMessages.map((message) => (
            <View
              key={message.id}
              style={[
                s.chatBubble,
                message.senderId === currentUid && s.chatBubbleOwn,
              ]}
            >
              <AppText
                style={[
                  s.body,
                  message.senderId === currentUid && {
                    color: C.white,
                  },
                ]}
              >
                {message.text}
              </AppText>
            </View>
          ))}
        </ChatScroll>
        <ChatBox value={teamDraft} onChange={setTeamDraft} placeholder="Message the team" onSend={(text) => sendConversationMessage(selectedTeamChat.id, currentUid, text)} />
      </KeyboardAvoidingView>
    );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
      <BrandHeader title={team ? "TEAM" : "TEAMS"} />
      <View style={s.screenIntro}>
        {team ? <AppText style={s.screenTitle}>{team.name}</AppText> : null}
        <AppText style={s.body}>
          {team
            ? "Members, chat, payments and squad."
            : nearTeams.length && !needle
              ? `${nearTeams.length} ${nearTeams.length === 1 ? "team" : "teams"} near ${here.city}. Ask to join, or start your own.`
              : "Ask to join a team, or start your own."}
        </AppText>
      </View>
      <View style={s.communityListSection}>
        {!team ? (
          role === "Coach" ? (
            <View>
              <AppText style={s.formLabel}>Team name</AppText>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter the team name"
                placeholderTextColor="#4A5363"
                style={s.formInput}
              />
              <AppText style={s.formLabel}>Home area</AppText>
              <TextInput
                value={area}
                onChangeText={setArea}
                placeholder="Town, suburb or district"
                placeholderTextColor="#4A5363"
                style={s.formInput}
              />
              {error ? (
                <AppText style={s.authErrorText}>{error}</AppText>
              ) : null}
              <Pressable
                onPress={create}
                disabled={busy}
                style={[s.saveLineupButton, busy && s.buttonDisabled]}
              >
                {busy ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <AppText style={s.saveLineupText}>CREATE TEAM</AppText>
                )}
              </Pressable>
            </View>
          ) : (
            <>
              <MotionPressable style={[tr.bigCta, ex.startRow]} onPress={() => explore.startTeam?.()} accessibilityRole="button">
                <View style={tr.bigCtaIcon}><Ionicons name="add" size={24} color={C.redDark} /></View>
                <View style={{ flex: 1 }}>
                  <AppText style={tr.bigCtaTitle}>Start a team</AppText>
                  <AppText style={tr.bigCtaBody}>Two minutes. Add your friends after.</AppText>
                </View>
              </MotionPressable>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search team name or area"
                placeholderTextColor={C.muted}
                style={[s.formInput, ex.startRow]}
              />
              {matchingTeams.map((item) => {
                const requested = requestedTeams.includes(item.id);
                return (
                  <View key={item.id} style={s.teamDiscoveryRow}>
                    <CrestPreview
                      shape={item.crest?.shape || 0}
                      color={item.crest?.color || C.red}
                      label={item.crest?.label || initials(item.name)}
                      small
                    />
                    <View style={{ flex: 1 }}>
                      <AppText style={s.team}>{item.name}</AppText>
                      <AppText style={s.meta}>
                        {item.area || "Area not added"}
                      </AppText>
                    </View>
                    <Pressable
                      disabled={requested}
                      onPress={async () => {
                        try {
                          await onRequestTeam(item);
                          setRequestedTeams((current) => [...current, item.id]);
                          Alert.alert(
                            "Request sent",
                            `${item.name} can now review your profile.`,
                          );
                        } catch {
                          showActionError(
                            "The team request was not sent.",
                            "The request did not finish.",
                            "Check your connection and send the request again.",
                          );
                        }
                      }}
                      style={[s.join, requested && s.buttonDisabled]}
                    >
                      <AppText style={s.buttonText}>
                        {requested ? "SENT" : "REQUEST"}
                      </AppText>
                    </Pressable>
                  </View>
                );
              })}
              {!matchingTeams.length ? (
                <View style={s.emptyState}>
                  <AppText style={s.team}>{needle ? "No matching teams" : "No teams here yet"}</AppText>
                  <AppText style={s.body}>
                    {needle ? "Try a shorter team name or search by area." : "Be the first. Start a team and share it with your friends."}
                  </AppText>
                </View>
              ) : null}
            </>
          )
        ) : (
          <>
            <View style={s.profilePrivacyNote}>
              <Ionicons name="location-outline" size={21} color={C.red} />
              <AppText style={[s.body, { flex: 1 }]}>
                {team.area || "No home area added"}
              </AppText>
            </View>
            <AppText style={s.settingsGroupTitle}>TEAM RECORD</AppText>
            <View style={s.teamStatsGrid}>
              {[
                ["PL", teamStats.matches || 0],
                ["W", teamStats.wins || 0],
                ["D", teamStats.draws || 0],
                ["L", teamStats.losses || 0],
                ["GF", teamStats.goalsFor || 0],
                ["GA", teamStats.goalsAgainst || 0],
                [
                  "GD",
                  goalDifference > 0 ? `+${goalDifference}` : goalDifference,
                ],
                ["PTS", teamStats.points || 0],
              ].map(([label, value]) => (
                <View style={s.teamStatCell} key={label}>
                  <AppText style={s.teamStatValue}>{value}</AppText>
                  <AppText style={s.teamStatLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <View style={s.teamPpgRow}>
              <AppText style={s.meta}>POINTS PER GAME</AppText>
              <AppText style={s.team}>{pointsPerGame}</AppText>
            </View>
            {teamRows.map(({ icon, title, copy, value }) => (
              <Pressable
                key={title}
                style={s.roleActionRow}
                disabled={title !== "Team chat" || !teamConversation}
                onPress={() => setSelectedTeamChat(teamConversation)}
              >
                <View style={s.roleActionIcon}>
                  <Ionicons name={icon} size={21} color={C.red} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{title}</AppText>
                  <AppText style={s.meta}>{copy}</AppText>
                </View>
                <AppText style={s.bestMatch}>{value}</AppText>
                {title === "Team chat" && teamConversation ? (
                  <Ionicons name="chevron-forward" color={C.muted} />
                ) : null}
              </Pressable>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function RecordMatchWizardV2({ match, close, finish, onSaved }) {
  const roster = match.roster || [];
  const correctionResult =
    match.status === "result_disputed"
      ? match.proposedResult || match.result
      : match.result;
  const offlineDraftKey = `friendlies-match-draft-${match.canonicalId || match.id || "local"}-${match.status || "initial"}-${match.activeDisputeId || "none"}`;
  const [step, setStep] = useState(1);
  const [homeScore, setHomeScore] = useState(
    String(correctionResult?.homeScore ?? 0),
  );
  const [awayScore, setAwayScore] = useState(
    String(correctionResult?.awayScore ?? 0),
  );
  const [eventType, setEventType] = useState("Goal");
  const [eventSide, setEventSide] = useState("home");
  const [minute, setMinute] = useState("34");
  const [player, setPlayer] = useState(roster[0] || "");
  const [assister, setAssister] = useState(roster[1] || "");
  const [events, setEvents] = useState(
    Array.isArray(correctionResult?.events) ? correctionResult.events : [],
  );
  const [submitState, setSubmitState] = useState("idle");
  const submitting = submitState === "saving";
  const scoreSaved = submitState === "saved";
  const [draftReady, setDraftReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(offlineDraftKey)
      .then((saved) => {
        if (!active || !saved) return;
        const draft = JSON.parse(saved);
        setStep(Number(draft.step || 1));
        setHomeScore(String(draft.homeScore ?? "0"));
        setAwayScore(String(draft.awayScore ?? "0"));
        setEvents(Array.isArray(draft.events) ? draft.events : []);
      })
      .catch(() => {})
      .finally(() => active && setDraftReady(true));
    return () => {
      active = false;
    };
  }, [offlineDraftKey]);
  useEffect(() => {
    if (!draftReady) return;
    AsyncStorage.setItem(
      offlineDraftKey,
      JSON.stringify({ step, homeScore, awayScore, events }),
    ).catch(() => {});
  }, [awayScore, draftReady, events, homeScore, offlineDraftKey, step]);
  const addEvent = () =>
    setEvents((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        type: eventType,
        side: eventSide,
        minute: minute || "Not set",
        player,
        assister: eventType === "Goal" ? assister : null,
      },
    ]);
  const goalsFor = (side) =>
    events.filter((event) => event.type === "Goal" && event.side === side);
  const extras = events.filter(
    (event) => event.type !== "Goal" || event.assister,
  );
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      <View style={s.subHeader}>
        <Pressable
          onPress={step === 1 ? close : () => setStep(step - 1)}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>RECORD MATCH</AppText>
          <AppText style={s.headerSub}>
            STEP {step} OF 3 · SAVED ON THIS PHONE
          </AppText>
        </View>
      </View>
      <View style={s.wizardProgress}>
        {[1, 2, 3].map((item) => (
          <View
            key={item}
            style={[
              s.wizardProgressBar,
              item <= step && s.wizardProgressBarActive,
            ]}
          />
        ))}
      </View>
      {step === 1 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Final score</AppText>
          <AppText style={s.body}>
            Enter the result agreed by both captains.
          </AppText>
          <View style={s.wizardScoreCard}>
            <View style={s.wizardScoreTeam}>
              <View style={s.matchSheetBadge}>
                <AppText style={s.matchSheetBadgeText}>
                  {initials(match.home)}
                </AppText>
              </View>
              <AppText style={s.team}>{match.home}</AppText>
              <TextInput
                value={homeScore}
                onChangeText={(value) => setHomeScore(numbersOnly(value))}
                keyboardType="numeric"
                style={s.wizardScoreInput}
                accessibilityLabel={`${match.home} score`}
              />
            </View>
            <AppText style={s.wizardScoreDivider}>:</AppText>
            <View style={s.wizardScoreTeam}>
              <View style={[s.matchSheetBadge, { backgroundColor: C.red }]}>
                <AppText style={s.matchSheetBadgeText}>
                  {initials(match.away)}
                </AppText>
              </View>
              <AppText style={s.team}>{match.away}</AppText>
              <TextInput
                value={awayScore}
                onChangeText={(value) => setAwayScore(numbersOnly(value))}
                keyboardType="numeric"
                style={s.wizardScoreInput}
                accessibilityLabel={`${match.away} score`}
              />
            </View>
          </View>
          <Pressable onPress={() => setStep(2)} style={s.saveLineupButton}>
            <AppText style={s.saveLineupText}>NEXT: MATCH EVENTS</AppText>
            <Ionicons name="arrow-forward" color="white" />
          </Pressable>
        </View>
      )}
      {step === 2 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Goals & discipline</AppText>
          <AppText style={s.body}>
            Record the team, minute and player for every event.
          </AppText>
          <AppText style={s.formLabel}>Team</AppText>
          {!roster.length ? (
            <View style={s.profilePrivacyNote}>
              <Ionicons name="people-outline" size={20} color={C.red} />
              <AppText style={[s.body, { flex: 1 }]}>
                Add accepted squad members before recording player events.
              </AppText>
            </View>
          ) : null}
          <View style={s.optionWrap}>
            {[
              ["home", match.home],
              ["away", match.away],
            ].map((item) => (
              <Pressable
                key={item[0]}
                onPress={() => setEventSide(item[0])}
                style={[
                  s.formChoice,
                  eventSide === item[0] && s.formChoiceActive,
                ]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    eventSide === item[0] && s.formChoiceTextActive,
                  ]}
                >
                  {item[1]}
                </AppText>
              </Pressable>
            ))}
          </View>
          <AppText style={s.formLabel}>Event</AppText>
          <View style={s.optionWrap}>
            {[
              ["Goal", "football-outline"],
              ["Yellow card", "square"],
              ["Red card", "square"],
            ].map((item) => (
              <Pressable
                key={item[0]}
                onPress={() => setEventType(item[0])}
                style={[
                  s.formChoice,
                  eventType === item[0] && s.formChoiceActive,
                ]}
              >
                <Ionicons
                  name={item[1]}
                  size={15}
                  color={
                    eventType === item[0]
                      ? "white"
                      : item[0] === "Yellow card"
                        ? "#D9A516"
                        : item[0] === "Red card"
                          ? C.red
                          : C.ink
                  }
                />
                <AppText
                  style={[
                    s.formChoiceText,
                    eventType === item[0] && s.formChoiceTextActive,
                  ]}
                >
                  {item[0]}
                </AppText>
              </Pressable>
            ))}
          </View>
          <AppText style={s.formLabel}>Minute</AppText>
          <TextInput
            value={minute}
            onChangeText={(value) => setMinute(numbersOnly(value))}
            keyboardType="numeric"
            style={[s.formInput, { width: 86 }]}
            accessibilityLabel="Event minute"
          />
          <AppText style={s.formLabel}>
            {eventType === "Goal" ? "Goal scorer" : "Carded player"}
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.playerPicker}
          >
            {roster.map((name) => (
              <Pressable
                key={name}
                onPress={() => setPlayer(name)}
                style={[
                  s.playerPickerChip,
                  player === name && s.playerPickerChipActive,
                ]}
              >
                <View style={s.playerPickerAvatar}>
                  <AppText style={s.playerAvatarText}>{initials(name)}</AppText>
                </View>
                <AppText
                  style={[
                    s.playerPickerText,
                    player === name && { color: "white" },
                  ]}
                >
                  {firstName(name)}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
          {eventType === "Goal" ? (
            <>
              <AppText style={s.formLabel}>Assisted by</AppText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.playerPicker}
              >
                <Pressable
                  onPress={() => setAssister(null)}
                  style={[
                    s.playerPickerChip,
                    assister == null && s.playerPickerChipActive,
                  ]}
                >
                  <AppText
                    style={[
                      s.playerPickerText,
                      assister == null && { color: "white" },
                    ]}
                  >
                    No assist
                  </AppText>
                </Pressable>
                {roster
                  .filter((name) => name !== player)
                  .map((name) => (
                    <Pressable
                      key={name}
                      onPress={() => setAssister(name)}
                      style={[
                        s.playerPickerChip,
                        assister === name && s.playerPickerChipActive,
                      ]}
                    >
                      <AppText
                        style={[
                          s.playerPickerText,
                          assister === name && { color: "white" },
                        ]}
                      >
                        {firstName(name)}
                      </AppText>
                    </Pressable>
                  ))}
              </ScrollView>
            </>
          ) : null}
          <Pressable
            disabled={!player}
            onPress={addEvent}
            style={[s.addEventButton, !player && s.buttonDisabled]}
          >
            <Ionicons name="add" color={C.red} size={18} />
            <AppText style={s.communitySeeAll}>
              Add {eventType.toLowerCase()}
            </AppText>
          </Pressable>
          {events.map((event, index) => (
            <View style={s.matchEventRow} key={event.id}>
              <View
                style={[
                  s.eventIcon,
                  event.type === "Yellow card" && {
                    backgroundColor: "#E7B62D",
                  },
                  event.type === "Red card" && { backgroundColor: C.red },
                ]}
              >
                <Ionicons
                  name={event.type === "Goal" ? "football" : "square"}
                  color="white"
                  size={15}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>
                  {event.minute}′ · {event.type} · {event.player}
                </AppText>
                <AppText style={s.meta}>
                  {event.side === "home" ? match.home : match.away}
                  {event.assister ? ` · Assist: ${event.assister}` : ""}
                </AppText>
              </View>
              <Pressable
                accessibilityLabel={`Remove ${event.type}`}
                onPress={() =>
                  setEvents((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
              >
                <Ionicons name="close" color={C.muted} />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={() => setStep(3)} style={s.saveLineupButton}>
            <AppText style={s.saveLineupText}>REVIEW MATCH</AppText>
            <Ionicons name="arrow-forward" color="white" />
          </Pressable>
        </View>
      )}
      {step === 3 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Review & submit</AppText>
          <AppText style={s.body}>
            Scorers sit in small type beneath each team, like a TV result
            graphic.
          </AppText>
          <View style={s.reviewScore}>
            <View style={s.reviewTeamBlock}>
              <AppText style={s.reviewTeam}>{match.home}</AppText>
              {goalsFor("home").map((event) => (
                <AppText key={event.id} style={s.reviewScorer}>
                  {lastName(event.player)} {event.minute}′
                </AppText>
              ))}
            </View>
            <AppText style={s.reviewScoreValue}>
              {homeScore} : {awayScore}
            </AppText>
            <View style={s.reviewTeamBlock}>
              <AppText style={s.reviewTeam}>{match.away}</AppText>
              {goalsFor("away").map((event) => (
                <AppText key={event.id} style={s.reviewScorer}>
                  {lastName(event.player)} {event.minute}′
                </AppText>
              ))}
            </View>
          </View>
          <AppText style={s.settingsGroupTitle}>DISCIPLINE & ASSISTS</AppText>
          {extras.length ? (
            extras.map((event) => (
              <View style={s.matchEventRow} key={event.id}>
                <View
                  style={[
                    s.eventIcon,
                    event.type === "Yellow card" && {
                      backgroundColor: "#E7B62D",
                    },
                    event.type === "Red card" && { backgroundColor: C.red },
                  ]}
                >
                  <Ionicons
                    name={
                      event.type === "Goal" ? "git-merge-outline" : "square"
                    }
                    color="white"
                    size={15}
                  />
                </View>
                <View>
                  <AppText style={s.team}>
                    {event.type === "Goal"
                      ? `Assist · ${event.assister}`
                      : `${event.type} · ${event.player}`}
                  </AppText>
                  <AppText style={s.meta}>
                    {event.minute}′ ·{" "}
                    {event.side === "home" ? match.home : match.away}
                  </AppText>
                </View>
              </View>
            ))
          ) : (
            <View style={s.emptyState}>
              <AppText style={s.team}>No additional events</AppText>
              <AppText style={s.body}>
                Scorers are already shown under the team names.
              </AppText>
            </View>
          )}
          <View style={s.statsNotice}>
            <Ionicons name="stats-chart-outline" color={C.red} size={22} />
            <AppText style={s.body}>
              Only events confirmed by both teams become official player
              statistics.
            </AppText>
          </View>
          <Pressable
            disabled={submitting}
            onPress={async () => {
              if (submitting) return;
              setSubmitState("saving");
              const result = {
                homeScore: Number(homeScore || 0),
                awayScore: Number(awayScore || 0),
                events,
                confirmationStatus: "pending_opponent",
              };
              try {
                await finish(result);
                await AsyncStorage.removeItem(offlineDraftKey);
                setSubmitState("saved");
                await holdSuccessState();
                onSaved?.();
              } catch {
                setSubmitState("idle");
                showActionError(
                  "The match record was saved only on this phone.",
                  "The connection dropped before the record reached the other team.",
                  "Reconnect, reopen Match HQ and submit the saved record again.",
                );
              }
            }}
            style={[
              s.saveLineupButton,
              submitting && s.buttonDisabled,
              scoreSaved && s.saveLineupButtonSaved,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <Ionicons
                name={scoreSaved ? "checkmark-circle" : "checkmark-circle-outline"}
                color="white"
                size={18}
              />
            )}
            <AppText style={s.saveLineupText}>
              {submitting
                ? "SAVING SCORE"
                : scoreSaved
                  ? match.status === "result_disputed"
                    ? "CORRECTED SCORE SAVED"
                    : "SCORE SENT FOR CONFIRMATION"
                  : match.status === "result_disputed"
                    ? "SUBMIT CORRECTED SCORE"
                    : "SUBMIT FOR CONFIRMATION"}
            </AppText>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

function MatchFlowScreen({ match, close, finish, onSaved }) {
  useBackLayer(close);
  return (
    <RecordMatchWizardV2
      match={match}
      close={close}
      finish={finish}
      onSaved={onSaved}
    />
  );
}

// Free WhatsApp sharing (wa.me link) — no WhatsApp API, no cost. The person picks the group.
function shareMatchOnWhatsApp(match, home, away) {
  const lines = [
    `⚽ ${home?.name || match.homeTeamName || "Home"} vs ${away?.name || match.awayTeamName || "Away"}`,
    `📅 ${formatStoredDate(match.matchDate)}${match.kickoff ? ` · ${match.kickoff}` : ""}`,
    match.venue ? `📍 ${match.venue}` : null,
    "Reply 👍 if you are coming, 👎 if you can't. — Grassroots",
  ].filter(Boolean);
  Linking.openURL(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`).catch(() => {});
}

function UpcomingMatchCard({
  match,
  teams,
  onFindReferee,
  onOpenChat,
  onOpenMatch,
  isOwnMatch = false,
  onApproveReferee,
  onRejectReferee,
  onConfirmResult,
  onManageFixture,
  viewerTeamId,
}) {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const home = teams.find((candidate) => candidate.id === match.homeTeamId) || {
    name: match.homeTeamName,
  };
  const away = teams.find((candidate) => candidate.id === match.awayTeamId) || {
    name: match.awayTeamName,
  };
  const pendingHomeScore = Number(match.result?.homeScore || 0);
  const pendingAwayScore = Number(match.result?.awayScore || 0);
  const disputedHomeScore = Number(
    match.proposedResult?.homeScore ?? match.result?.homeScore ?? 0,
  );
  const disputedAwayScore = Number(
    match.proposedResult?.awayScore ?? match.result?.awayScore ?? 0,
  );
  return (
    <View
      style={[
        s.upcomingMatchCard,
        isOwnMatch && { borderColor: C.red, borderWidth: 2 },
      ]}
    >
      <View style={[s.upcomingMatchTop, compact && s.stackOnCompact]}>
        <View>
          <AppText style={s.upcomingMatchDate}>
            {formatStoredDate(match.matchDate)}
          </AppText>
          <AppText style={s.upcomingMatchVenue}>
            {match.venue || "Venue to confirm"}
          </AppText>
          {match.status === "result_disputed" &&
          match.resultCorrectionDeadline ? (
            <AppText style={s.meta}>
              Correction due{" "}
              {new Date(match.resultCorrectionDeadline).toLocaleString()}
            </AppText>
          ) : null}
        </View>
        <View style={s.confirmedPill}>
          <View style={s.confirmedDot} />
          <AppText style={s.confirmedPillText}>
            {match.status === "result_pending"
              ? "RESULT TO CONFIRM"
              : match.status === "result_disputed"
                ? "SCORE CORRECTION"
                : match.matchType === "league"
                  ? "LEAGUE"
                  : "CONFIRMED"}
          </AppText>
        </View>
      </View>
      <View style={[s.upcomingTeams, compact && s.upcomingTeamsCompact]}>
        <View style={s.upcomingTeamSide}>
          <AppText style={s.upcomingSideLabel}>HOME</AppText>
          <CrestPreview
            shape={home.crest?.shape || 0}
            color={home.crest?.color || C.redDark}
            label={home.crest?.label || initials(home.name)}
          />
          <AppText style={s.upcomingTeamName} numberOfLines={2}>
            {home.name}
          </AppText>
        </View>
        <View style={s.upcomingKickoff}>
          <AppText style={s.upcomingTime}>
            {match.status === "result_pending"
              ? `${pendingHomeScore} : ${pendingAwayScore}`
              : match.status === "result_disputed"
                ? `${disputedHomeScore} : ${disputedAwayScore}`
                : match.kickoff || "TBC"}
          </AppText>
          <AppText style={s.upcomingVs}>
            {match.status === "result_pending"
              ? "SUBMITTED SCORE"
              : match.status === "result_disputed"
                ? "PROPOSED CORRECTION"
                : "VS"}
          </AppText>
          <AppText style={s.upcomingFormat}>
            {match.format} · {match.durationMinutes || 90} min
          </AppText>
        </View>
        <View style={s.upcomingTeamSide}>
          <AppText style={s.upcomingSideLabel}>AWAY</AppText>
          <CrestPreview
            shape={away.crest?.shape || 0}
            color={away.crest?.color || C.red}
            label={away.crest?.label || initials(away.name)}
          />
          <AppText style={s.upcomingTeamName} numberOfLines={2}>
            {away.name}
          </AppText>
        </View>
      </View>
      {match.status === "result_disputed" ? (
        <View style={s.profilePrivacyNote}>
          <Ionicons name="information-circle-outline" size={20} color={C.red} />
          <AppText style={[s.body, { flex: 1 }]}>
            {match.disputeReason ||
              "The other team requested a score correction."}
          </AppText>
        </View>
      ) : null}
      <View style={s.upcomingAgreement}>
        <View style={s.upcomingAgreementItem}>
          <Ionicons name="cash-outline" size={17} color={C.red} />
          <View>
            <AppText style={s.upcomingAgreementValue}>
              ${match.teamFee || "0"} per team
            </AppText>
            <AppText style={s.upcomingAgreementLabel}>MATCH COST</AppText>
          </View>
        </View>
        <View style={s.upcomingAgreementItem}>
          <Ionicons name="flag-outline" size={17} color={C.red} />
          <View>
            <AppText style={s.upcomingAgreementValue}>
              {match.refereeStatus === "accepted"
                ? match.refereeName
                : match.refereeStatus === "requested"
                  ? `${match.refereeName || "Proposed referee"} · awaiting reply`
                  : match.refereeStatus === "team_confirmation"
                    ? `${match.refereeName || "Proposed referee"} · approval needed`
                    : `Budget $${match.proposedRefereeFee || "0"}`}
            </AppText>
            <AppText style={s.upcomingAgreementLabel}>
              REFEREE · ${match.refereeFee || match.proposedRefereeFee || "0"}
            </AppText>
          </View>
        </View>
      </View>
      {Number(match.teamFee || 0) > 0 || Number(match.refereeFee || match.proposedRefereeFee || 0) > 0 ? (
        <View style={[s.safeNote, { marginTop: 10 }]}>
          <Ionicons name="shield-checkmark" size={20} color={C.green} />
          <AppText style={s.safeNoteText}>
            Pay each other directly. This app never takes money and never asks for a PIN.
          </AppText>
        </View>
      ) : null}
      <View style={[s.upcomingActions, compact && s.actionsCompact]}>
        <Pressable
          style={s.whatsAppButton}
          onPress={() => shareMatchOnWhatsApp(match, home, away)}
          accessibilityRole="button"
          accessibilityLabel="Share on WhatsApp"
        >
          <Ionicons name="logo-whatsapp" size={22} color={C.white} />
          <AppText style={s.whatsAppButtonText}>Share on WhatsApp</AppText>
        </Pressable>
        {onOpenMatch ? (
          <Pressable style={s.upcomingChatButton} onPress={onOpenMatch}>
            <Ionicons name="football-outline" size={17} color={C.redDark} />
            <AppText style={s.buttonText}>
              {match.status === "result_disputed"
                ? "Correct score"
                : "Record result"}
            </AppText>
          </Pressable>
        ) : null}
        {onOpenChat ? (
          <Pressable style={s.upcomingChatButton} onPress={onOpenChat}>
            <Ionicons name="chatbubbles-outline" size={17} color={C.redDark} />
            <AppText style={s.buttonText}>Game chat</AppText>
          </Pressable>
        ) : null}
        {match.refereeStatus === "needed" && onFindReferee ? (
          <Pressable style={s.upcomingRefButton} onPress={onFindReferee}>
            <Ionicons name="flag-outline" size={17} color="white" />
            <AppText style={s.primaryText}>Choose referee</AppText>
          </Pressable>
        ) : null}
        {onApproveReferee ? (
          <>
            <Pressable style={s.upcomingRefButton} onPress={onApproveReferee}>
              <Ionicons
                name="checkmark-circle-outline"
                size={17}
                color="white"
              />
              <AppText style={s.primaryText}>Approve referee</AppText>
            </Pressable>
            {onRejectReferee ? (
              <Pressable style={s.upcomingChatButton} onPress={onRejectReferee}>
                <Ionicons
                  name="close-circle-outline"
                  size={17}
                  color={C.redDark}
                />
                <AppText style={s.buttonText}>Choose someone else</AppText>
              </Pressable>
            ) : null}
          </>
        ) : null}
        {onConfirmResult ? (
          <Pressable style={s.upcomingRefButton} onPress={onConfirmResult}>
            <Ionicons name="eye-outline" size={17} color="white" />
            <AppText style={s.primaryText}>
              Review {pendingHomeScore} : {pendingAwayScore}
            </AppText>
          </Pressable>
        ) : null}
        {onManageFixture ? (
          <Pressable style={s.upcomingChatButton} onPress={onManageFixture}>
            <Ionicons name="alert-circle-outline" size={17} color={C.redDark} />
            <AppText style={s.buttonText}>
              {match.rescheduleStatus === "pending"
                ? match.rescheduleConfirmationTeamId === viewerTeamId
                  ? "Respond to kickoff"
                  : "Kickoff requested"
                : match.cancellationStatus === "pending" ||
                    match.noShowStatus === "pending_confirmation"
                  ? match.cancellationConfirmationTeamId === viewerTeamId ||
                    match.noShowConfirmationTeamId === viewerTeamId
                    ? "Respond to issue"
                    : "Issue sent"
                  : "Fixture issue"}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function FixtureAccountabilityScreen({
  match,
  team,
  close,
  onRequestReschedule,
  onRespondReschedule,
  onRequestCancellation,
  onRespondCancellation,
  onReportNoShow,
  onRespondNoShow,
}) {
  useBackLayer(close);
  const [reason, setReason] = useState("Rain");
  const [details, setDetails] = useState("");
  const [proposedDate, setProposedDate] = useState(match.matchDate || "");
  const [proposedTime, setProposedTime] = useState(match.kickoff || "");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const pendingReschedule =
    match.rescheduleStatus === "pending" &&
    match.rescheduleConfirmationTeamId === team?.id;
  const waitingForReschedule =
    match.rescheduleStatus === "pending" &&
    match.rescheduleRequestedByTeamId === team?.id;
  const pendingCancellation =
    match.cancellationStatus === "pending" &&
    match.cancellationConfirmationTeamId === team?.id;
  const waitingForCancellation =
    match.cancellationStatus === "pending" &&
    match.cancellationRequestedByTeamId === team?.id;
  const pendingNoShow =
    match.noShowStatus === "pending_confirmation" &&
    match.noShowConfirmationTeamId === team?.id;
  const waitingForNoShow =
    match.noShowStatus === "pending_confirmation" &&
    match.noShowReportedByTeamId === team?.id;
  const opponentTeamId = match.participantTeamIds?.find(
    (teamId) => teamId !== team?.id,
  );
  const kickoffAt = new Date(
    `${match.matchDate || ""}T${match.kickoff || "00:00"}:00`,
  ).getTime();
  const canReportNoShow = Number.isFinite(kickoffAt) && Date.now() >= kickoffAt;
  const run = async (action, success) => {
    setBusy(true);
    setSuccessMessage("");
    try {
      await action();
      setSuccessMessage(success);
      await holdSuccessState();
      close();
    } catch (error) {
      showActionError(
        "The fixture was not updated.",
        plainError(error) || "The update request did not finish.",
        "Review the fixture details and try the update again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close}>
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>FIXTURE ISSUE</AppText>
          <AppText style={s.headerSub}>
            {match.homeTeamName} VS {match.awayTeamName}
          </AppText>
        </View>
      </View>
      <View style={s.communityListSection}>
        {busy && !successMessage ? (
          <View style={s.profilePrivacyNote} accessibilityRole="progressbar">
            <ActivityIndicator color={C.red} />
            <AppText style={[s.body, { flex: 1 }]}>Saving fixture change…</AppText>
          </View>
        ) : null}
        <SaveSuccessNotice
          title={successMessage}
          detail="The fixture record is now updated for both teams."
        />
        {pendingReschedule ? (
          <>
            <View style={s.grassrootsLead}>
              <AppText style={s.screenTitle}>New kickoff requested</AppText>
              <AppText style={s.body}>
                Current · {formatStoredDate(match.matchDate)} at {match.kickoff}
              </AppText>
              <AppText style={s.team}>
                Proposed · {formatStoredDate(match.proposedMatchDate)} at{" "}
                {match.proposedKickoff}
              </AppText>
              {match.rescheduleReason ? (
                <AppText style={s.meta}>{match.rescheduleReason}</AppText>
              ) : null}
            </View>
            <Pressable
              disabled={busy}
              style={[s.saveLineupButton, busy && s.buttonDisabled]}
              onPress={() =>
                run(
                  () => onRespondReschedule(match, true),
                  "New kickoff agreed",
                )
              }
            >
              <AppText style={s.saveLineupText}>ACCEPT NEW KICKOFF</AppText>
            </Pressable>
            <Pressable
              disabled={busy}
              style={s.outlineButton}
              onPress={() =>
                run(
                  () => onRespondReschedule(match, false),
                  "Original kickoff kept",
                )
              }
            >
              <AppText style={s.buttonText}>KEEP ORIGINAL KICKOFF</AppText>
            </Pressable>
            <AppText style={s.formHelp}>
              Use the private match chat to discuss another option before a new
              request is sent.
            </AppText>
          </>
        ) : waitingForReschedule ? (
          <View style={s.grassrootsLead}>
            <Ionicons name="time-outline" size={25} color={C.red} />
            <AppText style={s.screenTitle}>Waiting for the other team</AppText>
            <AppText style={s.body}>
              You asked to play on {formatStoredDate(match.proposedMatchDate)}{" "}
              at {match.proposedKickoff}. The original kickoff remains active
              until they accept.
            </AppText>
            <AppText style={s.formHelp}>
              Continue discussing details in the private match chat.
            </AppText>
          </View>
        ) : waitingForCancellation ? (
          <View style={s.grassrootsLead}>
            <Ionicons name="hourglass-outline" size={25} color={C.red} />
            <AppText style={s.screenTitle}>Cancellation sent</AppText>
            <AppText style={s.body}>
              The other team must now choose whether this is mutual, your team
              is responsible, or the game remains scheduled.
            </AppText>
          </View>
        ) : pendingCancellation ? (
          <>
            <View style={s.grassrootsLead}>
              <AppText style={s.screenTitle}>Cancellation requested</AppText>
              <AppText style={s.body}>
                {match.cancellationReason}
                {match.cancellationDetails
                  ? ` · ${match.cancellationDetails}`
                  : ""}
              </AppText>
              <AppText style={s.meta}>
                {match.cancellationType === "with_notice"
                  ? `${Math.max(0, match.cancellationHoursNotice || 0)} hours’ notice`
                  : "Less than 24 hours’ notice"}
              </AppText>
            </View>
            <View style={s.profilePrivacyNote}>
              <Ionicons
                name="information-circle-outline"
                size={21}
                color={C.red}
              />
              <AppText style={[s.body, { flex: 1 }]}>
                Agreeing records a mutual cancellation. Neither team is
                penalised.
              </AppText>
            </View>
            <Pressable
              disabled={busy}
              style={[s.saveLineupButton, busy && s.buttonDisabled]}
              onPress={() =>
                run(
                  () => onRespondCancellation(match, "mutual"),
                  "Cancellation agreed",
                )
              }
            >
              <AppText style={s.saveLineupText}>AGREE TO CANCEL</AppText>
            </Pressable>
            <Pressable
              disabled={busy}
              style={s.outlineButton}
              onPress={() =>
                run(
                  () => onRespondCancellation(match, "requester_responsible"),
                  "Match cancelled",
                )
              }
            >
              <AppText style={s.buttonText}>
                CANCEL · REQUESTING TEAM RESPONSIBLE
              </AppText>
            </Pressable>
            <Pressable
              disabled={busy}
              style={s.outlineButton}
              onPress={() =>
                run(
                  () => onRespondCancellation(match, "keep"),
                  "Fixture remains active",
                )
              }
            >
              <AppText style={s.buttonText}>
                DO NOT CANCEL · GAME STAYS ON
              </AppText>
            </Pressable>
            <AppText style={s.formHelp}>
              If the game stays on and a team does not arrive, the opponent can
              report a no-show after kickoff.
            </AppText>
          </>
        ) : pendingNoShow ? (
          <>
            <View style={s.grassrootsLead}>
              <AppText style={s.screenTitle}>No-show report</AppText>
              <AppText style={s.body}>
                The other team reported that your team did not attend.
              </AppText>
              {match.noShowDetails ? (
                <AppText style={s.meta}>{match.noShowDetails}</AppText>
              ) : null}
            </View>
            <Pressable
              disabled={busy}
              style={[s.saveLineupButton, busy && s.buttonDisabled]}
              onPress={() =>
                run(() => onRespondNoShow(match, true), "No-show confirmed")
              }
            >
              <AppText style={s.saveLineupText}>CONFIRM NO-SHOW</AppText>
            </Pressable>
            <Pressable
              disabled={busy}
              style={s.outlineButton}
              onPress={() =>
                run(() => onRespondNoShow(match, false), "No-show disputed")
              }
            >
              <AppText style={s.buttonText}>
                WE ATTENDED OR HAD AGREEMENT
              </AppText>
            </Pressable>
          </>
        ) : waitingForNoShow ? (
          <View style={s.grassrootsLead}>
            <Ionicons name="hourglass-outline" size={25} color={C.red} />
            <AppText style={s.screenTitle}>No show sent</AppText>
            <AppText style={s.body}>
              The reported team must confirm or dispute the record.
            </AppText>
          </View>
        ) : (
          <>
            <View style={s.grassrootsLead}>
              <AppText style={s.screenTitle}>Ask for a new kickoff</AppText>
              <AppText style={s.body}>
                The match stays at its current time until the other team
                accepts.
              </AppText>
            </View>
            <AppText style={s.formLabel}>Proposed date</AppText>
            <DateField
              value={proposedDate}
              onChange={setProposedDate}
              minimumDate={new Date()}
              accessibilityLabel="Choose proposed match date"
            />
            <AppText style={s.formLabel}>Proposed time</AppText>
            <TextInput
              value={proposedTime}
              onChangeText={setProposedTime}
              keyboardType="numbers-and-punctuation"
              placeholder="15:00"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            <AppText style={s.formLabel}>Reason or agreed detail</AppText>
            <TextInput
              value={rescheduleReason}
              onChangeText={setRescheduleReason}
              placeholder="For example: ground unavailable until 16:00"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            <Pressable
              disabled={
                busy ||
                !proposedDate ||
                !validClockTime(proposedTime) ||
                (proposedDate === match.matchDate &&
                  proposedTime === match.kickoff)
              }
              style={[
                s.saveLineupButton,
                (busy ||
                  !proposedDate ||
                  !validClockTime(proposedTime) ||
                  (proposedDate === match.matchDate &&
                    proposedTime === match.kickoff)) &&
                  s.buttonDisabled,
              ]}
              onPress={() =>
                run(
                  () =>
                    onRequestReschedule(
                      match,
                      proposedDate,
                      proposedTime,
                      rescheduleReason,
                    ),
                  "New kickoff requested",
                )
              }
            >
              <AppText style={s.saveLineupText}>SEND TIME REQUEST</AppText>
            </Pressable>
            <AppText style={s.settingsGroupTitle}>CANNOT PLAY</AppText>
            <View style={s.grassrootsLead}>
              <AppText style={s.screenTitle}>Request a cancellation</AppText>
              <AppText style={s.body}>
                The opponent must agree. Rain, unsafe grounds and bereavement
                are recorded as circumstances, not misconduct.
              </AppText>
            </View>
            <ProfileChoiceGroup
              label="Reason"
              options={[
                "Rain",
                "Unsafe ground",
                "Bereavement",
                "Transport problem",
                "Not enough players",
                "Other",
              ]}
              value={reason}
              onChange={setReason}
            />
            <AppText style={s.formLabel}>Short explanation</AppText>
            <TextInput
              value={details}
              onChangeText={setDetails}
              multiline
              placeholder="Tell the other team what changed"
              placeholderTextColor={C.muted}
              style={[s.formInput, s.grassrootsTextArea]}
            />
            <Pressable
              disabled={busy}
              style={[s.saveLineupButton, busy && s.buttonDisabled]}
              onPress={() =>
                run(
                  () => onRequestCancellation(match, reason, details),
                  "Cancellation requested",
                )
              }
            >
              <AppText style={s.saveLineupText}>ASK TO CANCEL</AppText>
            </Pressable>
            <AppText style={s.settingsGroupTitle}>TEAM DID NOT ARRIVE</AppText>
            <Pressable
              disabled={busy || !canReportNoShow}
              style={[
                s.outlineButton,
                (!canReportNoShow || busy) && s.buttonDisabled,
              ]}
              onPress={() =>
                run(
                  () =>
                    onReportNoShow(
                      match,
                      opponentTeamId,
                      details || "Team was not present at the agreed kickoff.",
                    ),
                  "No-show sent for confirmation",
                )
              }
            >
              <AppText style={s.buttonText}>REPORT OPPONENT NO-SHOW</AppText>
            </Pressable>
            {!canReportNoShow ? (
              <AppText style={s.formHelp}>
                No-shows can only be reported after the agreed kickoff.
              </AppText>
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function PersonSearchCard({
  profile,
  status = "AVAILABLE",
  teamName = "",
  action,
  secondaryAction,
  rating,
}) {
  const details = [
    profile.role === "Referee"
      ? profile.category || profile.refereeRole || "Referee"
      : profile.position || "Position not added",
    ageFromDate(profile.dateOfBirth) || profile.ageBand,
    profile.area || "Area not added",
  ].filter(Boolean);
  return (
    <View style={s.personSearchCard}>
      {profile.profileImage || profile.logoUri ? (
        <Image
          source={{ uri: profile.profileImage || profile.logoUri }}
          style={s.personSearchImage}
        />
      ) : (
        <View style={[s.personSearchImage, s.personSearchFallback]}>
          <AppText style={s.profileImageInitials}>
            {initials(profile.name)}
          </AppText>
        </View>
      )}
      <View style={s.personSearchBody}>
        <AppText
          style={[
            s.personSearchStatus,
            status !== "AVAILABLE" && { color: C.redDark },
          ]}
        >
          {status}
        </AppText>
        <AppText style={s.personSearchName}>{profile.name}</AppText>
        <AppText style={s.meta}>{details.join(" · ")}</AppText>
        {rating !== undefined ? <RatingLine summary={rating} /> : null}
        {teamName ? (
          <AppText style={s.personSearchTeam}>{teamName}</AppText>
        ) : null}
        <View style={s.personSearchActions}>
          {action}
          {secondaryAction}
        </View>
      </View>
    </View>
  );
}

function PostMatchFeedback({ match, close, onSave }) {
  const [refereeRating, setRefereeRating] = useState(0);
  const [conduct, setConduct] = useState("Praise");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close}>
          <Ionicons name="close" size={23} />
        </Pressable>
        <View style={{ marginLeft: 14 }}>
          <AppText style={s.headerTitle}>After the game</AppText>
        </View>
      </View>
      <View style={s.formIntro}>
        <AppText style={s.screenTitle}>How was the referee?</AppText>
        {match.refereeId ? (
          <>
            <AppText style={s.formLabel}>
              {match.refereeName || "Referee"} rating
            </AppText>
            <View style={s.optionWrap}>
              {[1, 2, 3, 4, 5].map((rating) => (
                <Pressable
                  key={rating}
                  onPress={() => setRefereeRating(rating)}
                  style={[
                    s.formChoice,
                    refereeRating >= rating && s.formChoiceActive,
                  ]}
                >
                  <Ionicons
                    name="star"
                    size={18}
                    color={refereeRating >= rating ? C.white : C.gold}
                  />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        <ProfileChoiceGroup
          label="Other team conduct"
          options={["Praise", "Fair", "Complaint", "Report"]}
          value={conduct}
          onChange={setConduct}
        />
        <AppText style={s.formLabel}>What happened?</AppText>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          style={[s.formInput, { minHeight: 110, textAlignVertical: "top" }]}
          placeholder="Optional details about respect, organisation or safety"
          placeholderTextColor={C.muted}
        />
        <Pressable
          disabled={saving || saved}
          style={[
            s.saveLineupButton,
            saving && s.buttonDisabled,
            saved && s.saveLineupButtonSaved,
          ]}
          onPress={async () => {
            setSaving(true);
            try {
              await onSave({ refereeRating, conduct, note });
              setSaved(true);
              await holdSuccessState();
              close();
            } catch (error) {
              showActionError(
                "The feedback was not saved.",
                plainError(error) || "The save request did not finish.",
                "Keep this screen open and submit the feedback again.",
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <Ionicons
              name={saved ? "checkmark-circle" : "heart-outline"}
              size={18}
              color={C.white}
            />
          )}
          <AppText style={s.saveLineupText}>
            {saving ? "SAVING FEEDBACK" : saved ? "FEEDBACK SAVED" : "SAVE FEEDBACK"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function CommunityMatches({
  team,
  teams = [],
  challenges = [],
  matches = [],
  publicProfiles = [],
  onRespond,
  onNegotiate,
  onRequestReferee,
  conversations = [],
  currentUid,
  onCompleteMatch,
  onApproveReferee,
  onRejectReferee,
  onConfirmResult,
  onDisputeResult,
  onRequestReschedule,
  onRespondReschedule,
  onRequestCancellation,
  onRespondCancellation,
  onReportNoShow,
  onRespondNoShow,
  canManageMatch = false,
  onSaveReview,
  matchReviews = [],
}) {
  const explore = useContext(SportContext);
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const [view, setView] = useState("Upcoming");
  const [match, setMatch] = useState(null);
  const [negotiating, setNegotiating] = useState(null);
  const [refereeMatch, setRefereeMatch] = useState(null);
  const [refereeFee, setRefereeFee] = useState("25");
  const [busyRequestId, setBusyRequestId] = useState(null);
  const [acceptedRequestId, setAcceptedRequestId] = useState(null);
  const [captainChat, setCaptainChat] = useState(null);
  const [captainMessages, setCaptainMessages] = useState([]);
  const [captainDraft, setCaptainDraft] = useState("");
  const { pictures: explorePictures } = useContext(SportContext);
  const [resultDetail, setResultDetail] = useState(null);
  const [resultApproval, setResultApproval] = useState(null);
  const [confirmingResult, setConfirmingResult] = useState(false);
  const [resultSaveState, setResultSaveState] = useState("idle");
  const [disputingResult, setDisputingResult] = useState(false);
  const [proposedHomeScore, setProposedHomeScore] = useState("");
  const [proposedAwayScore, setProposedAwayScore] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [reviewMatch, setReviewMatch] = useState(null);
  const [fixtureIssue, setFixtureIssue] = useState(null);
  useEffect(() => {
    if (!captainChat?.id) return undefined;
    return subscribeConversationMessages(
      captainChat.id,
      setCaptainMessages,
      () => setCaptainMessages([]),
    );
  }, [captainChat]);
  const requests = challenges
    .filter((item) => ["pending", "negotiating"].includes(item.status))
    .map((item) => {
      const opponentId =
        item.senderTeamId === team?.id
          ? item.recipientTeamId
          : item.senderTeamId;
      const opponent = teams.find((candidate) => candidate.id === opponentId);
      return {
        ...item,
        name:
          opponent?.name ||
          (item.senderTeamId === team?.id
            ? item.recipientTeamName
            : item.senderTeamName),
        area:
          item.recipientTeamId === team?.id
            ? "Challenge received"
            : "Challenge sent",
        when: `${formatStoredDate(item.terms?.day)} · ${item.terms?.time || ""} · ${item.terms?.venue || "Venue to agree"} · $${item.terms?.fee || "0"} each`,
        opponent,
      };
    });
  const upcoming = matches
    .filter((item) =>
      ["confirmed", "result_pending", "result_disputed"].includes(item.status),
    )
    .sort((first, second) => {
      const firstPriority = first.matchType === "league" ? 0 : 1;
      const secondPriority = second.matchType === "league" ? 0 : 1;
      if (firstPriority !== secondPriority)
        return firstPriority - secondPriority;
      return `${first.matchDate || ""} ${first.kickoff || ""}`.localeCompare(
        `${second.matchDate || ""} ${second.kickoff || ""}`,
      );
    });
  const teamReviews = matchReviews.filter(
    (review) => review.teamId === team?.id && Number(review.refereeRating || 0),
  );
  const refereeShouldBeLast = (profile) => {
    const lowUndisputedReview = teamReviews.some((review) => {
      if (
        review.refereeId !== profile.ownerId ||
        Number(review.refereeRating || 0) > 3
      )
        return false;
      const reviewedMatch = matches.find((item) => item.id === review.matchId);
      return reviewedMatch && !reviewedMatch.activeDisputeId;
    });
    const otherRatings = teamReviews
      .filter((review) => review.refereeId !== profile.ownerId)
      .map((review) => Number(review.refereeRating || 0))
      .filter(Boolean);
    const usualRating =
      otherRatings.reduce((sum, rating) => sum + rating, 0) /
      Math.max(otherRatings.length, 1);
    return lowUndisputedReview && otherRatings.length > 0 && usualRating >= 4;
  };
  const nearbyReferees = prioritizeByLocation(
    publicProfiles.filter(
      (profile) => profile.role === "Referee" && profile.availability !== false,
    ),
    team?.area,
  ).sort((first, second) => {
    const lowPriorityDifference =
      Number(refereeShouldBeLast(first)) - Number(refereeShouldBeLast(second));
    if (lowPriorityDifference) return lowPriorityDifference;
    const qualificationScore = (profile) =>
      (profile.refereePath === "Association registered" ? 100 : 0) +
      Number(profile.certificateLevel || 0) * 10 +
      Number(profile.matchesRefereed || 0);
    return qualificationScore(second) - qualificationScore(first);
  });
  const results = matches
    .filter(
      (item) =>
        ["result_pending", "result_disputed", "completed"].includes(
          item.status,
        ) && item.result,
    )
    .map((item) => ({
      id: item.id,
      home: item.homeTeamName,
      away: item.awayTeamName,
      date: formatStoredDate(item.matchDate),
      homeScore: item.result.homeScore,
      awayScore: item.result.awayScore,
      homeScorers: (item.result.events || [])
        .filter((event) => event.type === "Goal" && event.side === "home")
        .map((event) => `${event.player} ${event.minute}′`)
        .join(", "),
      awayScorers: (item.result.events || [])
        .filter((event) => event.type === "Goal" && event.side === "away")
        .map((event) => `${event.player} ${event.minute}′`)
        .join(", "),
      status:
        item.status === "completed"
          ? "Verified"
          : item.status === "result_disputed"
            ? "Correction requested"
            : "Awaiting opponent",
      match: item,
    }));
  useEffect(() => {
    if (
      challenges.some(
        (item) =>
          item.status === "negotiating" && item.recipientTeamId === team?.id,
      )
    )
      setView("Requests");
  }, [challenges, team?.id]);
  const opponentFor = (request) => {
    const opponentId =
      request.senderTeamId === team?.id
        ? request.recipientTeamId
        : request.senderTeamId;
    return (
      teams.find((item) => item.id === opponentId) || {
        id: opponentId,
        name:
          request.senderTeamId === team?.id
            ? request.recipientTeamName
            : request.senderTeamName,
      }
    );
  };
  if (reviewMatch)
    return (
      <PostMatchFeedback
        match={reviewMatch}
        close={() => setReviewMatch(null)}
        onSave={(review) => onSaveReview?.(reviewMatch, review)}
      />
    );
  if (fixtureIssue)
    return (
      <FixtureAccountabilityScreen
        match={fixtureIssue}
        team={team}
        close={() => setFixtureIssue(null)}
        onRequestReschedule={onRequestReschedule}
        onRespondReschedule={onRespondReschedule}
        onRequestCancellation={onRequestCancellation}
        onRespondCancellation={onRespondCancellation}
        onReportNoShow={onReportNoShow}
        onRespondNoShow={onRespondNoShow}
      />
    );
  if (resultApproval) {
    const approvalHome = teams.find(
      (candidate) => candidate.id === resultApproval.homeTeamId,
    ) || {
      name: resultApproval.homeTeamName,
    };
    const approvalAway = teams.find(
      (candidate) => candidate.id === resultApproval.awayTeamId,
    ) || {
      name: resultApproval.awayTeamName,
    };
    const approvalEvents = resultApproval.result?.events || [];
    const homeScore = Number(resultApproval.result?.homeScore || 0);
    const awayScore = Number(resultApproval.result?.awayScore || 0);
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setResultApproval(null)}>
            <Ionicons name="close" size={24} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>REVIEW SCORE</AppText>
            <AppText style={s.headerSub}>CHECK BEFORE YOU CONFIRM</AppText>
          </View>
        </View>
        <View style={s.scoreConfirmation}>
          <AppText style={s.scoreConfirmationDate}>
            {formatStoredDate(resultApproval.matchDate)} · Full time
          </AppText>
          <View
            style={[
              s.scoreConfirmationTeams,
              compact && s.scoreConfirmationTeamsCompact,
            ]}
          >
            <View style={s.scoreConfirmationSide}>
              <CrestPreview
                shape={approvalHome.crest?.shape || 0}
                color={approvalHome.crest?.color || C.redDark}
                label={approvalHome.crest?.label || initials(approvalHome.name)}
                small
              />
              <AppText style={s.scoreConfirmationTeam} numberOfLines={2}>
                {approvalHome.name}
              </AppText>
              <AppText style={s.scoreConfirmationSideLabel}>HOME</AppText>
            </View>
            <View style={s.scoreConfirmationScoreBlock}>
              <AppText style={s.scoreConfirmationScore}>
                {homeScore}
                <AppText style={s.scoreConfirmationDivider}> : </AppText>
                {awayScore}
              </AppText>
              <AppText style={s.scoreConfirmationPrompt}>
                Is this correct?
              </AppText>
            </View>
            <View style={[s.scoreConfirmationSide, { alignItems: "flex-end" }]}>
              <CrestPreview
                shape={approvalAway.crest?.shape || 0}
                color={approvalAway.crest?.color || C.red}
                label={approvalAway.crest?.label || initials(approvalAway.name)}
                small
              />
              <AppText
                style={[s.scoreConfirmationTeam, { textAlign: "right" }]}
                numberOfLines={2}
              >
                {approvalAway.name}
              </AppText>
              <AppText style={s.scoreConfirmationSideLabel}>AWAY</AppText>
            </View>
          </View>
          <View style={s.scoreConfirmationNote}>
            <Ionicons name="shield-checkmark-outline" size={19} color={C.red} />
            <AppText style={s.scoreConfirmationNoteText}>
              Confirming makes this score official and updates the table.
            </AppText>
          </View>
          {resultApproval.resultCorrectionDeadline ? (
            <View style={s.settingRow}>
              <Ionicons name="hourglass-outline" size={20} color={C.red} />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Correction deadline</AppText>
                <AppText style={s.meta}>
                  {new Date(
                    resultApproval.resultCorrectionDeadline,
                  ).toLocaleString()}
                  {" · "}Both teams are accountable if it expires unresolved.
                </AppText>
              </View>
            </View>
          ) : null}
          <AppText style={s.settingsGroupTitle}>RECORDED EVENTS</AppText>
          {approvalEvents.map((event, index) => (
            <View
              style={s.settingRow}
              key={event.id || `${event.type}-${index}`}
            >
              <Ionicons
                name={
                  event.type === "Goal" ? "football-outline" : "card-outline"
                }
                size={20}
                color={event.type === "Yellow card" ? C.gold : C.red}
              />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{event.player || event.type}</AppText>
                <AppText style={s.meta}>
                  {event.minute}′ ·{" "}
                  {event.side === "home"
                    ? approvalHome.name
                    : approvalAway.name}
                  {event.assister ? ` · assist ${event.assister}` : ""}
                </AppText>
              </View>
            </View>
          ))}
          {!approvalEvents.length ? (
            <AppText style={s.body}>
              No scorer or card events were submitted.
            </AppText>
          ) : null}
          <Pressable
            disabled={confirmingResult}
            style={[
              s.saveLineupButton,
              confirmingResult &&
                resultSaveState !== "confirmed" &&
                s.buttonDisabled,
              resultSaveState === "confirmed" && s.saveLineupButtonSaved,
            ]}
            onPress={async () => {
              setConfirmingResult(true);
              setResultSaveState("confirming");
              try {
                await onConfirmResult?.(resultApproval);
                setResultSaveState("confirmed");
                await holdSuccessState();
                setResultApproval(null);
                setView("Results");
              } catch (error) {
                setResultSaveState("idle");
                showActionError(
                  "The result was not confirmed.",
                  plainError(error) || "The confirmation request did not finish.",
                  "Check the displayed score, then confirm it again.",
                );
              } finally {
                setConfirmingResult(false);
              }
            }}
          >
            {resultSaveState === "confirming" ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <Ionicons
                name={
                  resultSaveState === "confirmed"
                    ? "checkmark-circle"
                    : "checkmark-done-outline"
                }
                size={18}
                color={C.white}
              />
            )}
            <AppText style={s.saveLineupText}>
              {resultSaveState === "confirming"
                ? "CONFIRMING SCORE"
                : resultSaveState === "confirmed"
                  ? "SCORE CONFIRMED"
                : `CONFIRM ${homeScore} : ${awayScore}`}
            </AppText>
          </Pressable>
          <Pressable
            disabled={confirmingResult}
            style={s.outlineButton}
            onPress={() => {
              setDisputingResult((current) => !current);
              setProposedHomeScore(String(homeScore));
              setProposedAwayScore(String(awayScore));
            }}
          >
            <AppText style={s.buttonText}>THIS SCORE IS WRONG</AppText>
          </Pressable>
          {disputingResult ? (
            <View style={s.scoreCorrectionPanel}>
              <AppText style={s.team}>Propose the correct score</AppText>
              <View style={s.scoreCorrectionInputs}>
                <View style={{ flex: 1 }}>
                  <AppText style={s.formLabel}>{approvalHome.name}</AppText>
                  <TextInput
                    value={proposedHomeScore}
                    onChangeText={(value) =>
                      setProposedHomeScore(numbersOnly(value))
                    }
                    keyboardType="number-pad"
                    style={s.formInput}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={s.formLabel}>{approvalAway.name}</AppText>
                  <TextInput
                    value={proposedAwayScore}
                    onChangeText={(value) =>
                      setProposedAwayScore(numbersOnly(value))
                    }
                    keyboardType="number-pad"
                    style={s.formInput}
                  />
                </View>
              </View>
              <AppText style={s.formLabel}>What needs checking?</AppText>
              <TextInput
                value={disputeReason}
                onChangeText={setDisputeReason}
                multiline
                placeholder="Keep it factual and short"
                placeholderTextColor={C.muted}
                style={[s.formInput, s.grassrootsTextArea]}
              />
              <Pressable
                disabled={confirmingResult || !disputeReason.trim()}
                style={[
                  s.saveLineupButton,
                  (resultSaveState === "correcting" ||
                    (!resultSaveState.includes("corrected") &&
                      !disputeReason.trim())) &&
                    s.buttonDisabled,
                  resultSaveState === "corrected" && s.saveLineupButtonSaved,
                ]}
                onPress={async () => {
                  setConfirmingResult(true);
                  setResultSaveState("correcting");
                  try {
                    await onDisputeResult?.(
                      resultApproval,
                      {
                        homeScore: Number(proposedHomeScore || 0),
                        awayScore: Number(proposedAwayScore || 0),
                      },
                      disputeReason,
                    );
                    setResultSaveState("corrected");
                    await holdSuccessState();
                    setResultApproval(null);
                    setDisputingResult(false);
                    setDisputeReason("");
                  } catch (error) {
                    setResultSaveState("idle");
                    showActionError(
                      "The score correction was not sent.",
                      plainError(error) || "The correction request did not finish.",
                      "Check the corrected score and reason, then send it again.",
                    );
                  } finally {
                    setConfirmingResult(false);
                  }
                }}
              >
                {resultSaveState === "correcting" ? (
                  <ActivityIndicator color={C.white} />
                ) : resultSaveState === "corrected" ? (
                  <Ionicons name="checkmark-circle" size={18} color={C.white} />
                ) : null}
                <AppText style={s.saveLineupText}>
                  {resultSaveState === "correcting"
                    ? "SENDING CORRECTION"
                    : resultSaveState === "corrected"
                      ? "CORRECTION SENT"
                      : "SEND SCORE CORRECTION"}
                </AppText>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }
  if (resultDetail) {
    const detailEvents = resultDetail.match.result?.events || [];
    const detailHome = teams.find(
      (candidate) => candidate.id === resultDetail.match.homeTeamId,
    ) || { name: resultDetail.home };
    const detailAway = teams.find(
      (candidate) => candidate.id === resultDetail.match.awayTeamId,
    ) || { name: resultDetail.away };
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setResultDetail(null)}>
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>MATCH DETAILS</AppText>
            <AppText style={s.headerSub}>{resultDetail.date}</AppText>
          </View>
          <Ionicons name="checkmark-circle" size={19} color={C.green} />
        </View>
        <View style={s.matchStoryScore}>
          <AppText style={s.matchStoryState}>Full time</AppText>
          <View style={s.matchStoryTeams}>
            <View style={s.matchStorySide}>
              <CrestPreview
                shape={detailHome.crest?.shape || 0}
                color={detailHome.crest?.color || C.redDark}
                label={detailHome.crest?.label || initials(detailHome.name)}
                small
              />
              <AppText style={s.matchStoryTeam} numberOfLines={2}>
                {detailHome.name}
              </AppText>
              <AppText style={s.matchStoryVenueLabel}>HOME</AppText>
            </View>
            <View style={s.matchStoryScoreBlock}>
              <AppText style={s.matchStoryScoreValue}>
                {resultDetail.homeScore} : {resultDetail.awayScore}
              </AppText>
              <AppText style={s.matchStoryVerified}>VERIFIED</AppText>
            </View>
            <View style={[s.matchStorySide, { alignItems: "flex-end" }]}>
              <CrestPreview
                shape={detailAway.crest?.shape || 0}
                color={detailAway.crest?.color || C.red}
                label={detailAway.crest?.label || initials(detailAway.name)}
                small
              />
              <AppText
                style={[s.matchStoryTeam, { textAlign: "right" }]}
                numberOfLines={2}
              >
                {detailAway.name}
              </AppText>
              <AppText style={s.matchStoryVenueLabel}>AWAY</AppText>
            </View>
          </View>
        </View>
        <View style={s.matchStoryBody}>
          <AppText style={s.matchStorySectionTitle}>Match events</AppText>
          {detailEvents.map((event, index) => (
            <View
              style={s.matchStoryEvent}
              key={event.id || `${event.type}-${index}`}
            >
              <AppText style={s.matchStoryMinute}>{event.minute || 0}′</AppText>
              <View style={s.matchStoryEventMark}>
                <Ionicons
                  name={
                    event.type === "Goal" ? "football-outline" : "card-outline"
                  }
                  size={17}
                  color={event.type === "Yellow card" ? C.gold : C.red}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>
                  {event.player || event.type || "Match event"}
                </AppText>
                <AppText style={s.meta}>
                  {event.type || "Event"} ·{" "}
                  {event.side === "home" ? detailHome.name : detailAway.name}
                  {event.assister ? ` · Assist ${event.assister}` : ""}
                </AppText>
              </View>
            </View>
          ))}
          {!detailEvents.length ? (
            <View style={s.chatEmpty}>
              <Ionicons name="football-outline" size={26} color={C.muted} />
              <AppText style={s.team}>No match events recorded</AppText>
              <AppText style={s.body}>
                The verified score remains part of both teams’ records.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }
  if (negotiating) {
    const opponent = opponentFor(negotiating);
    return (
      <ChallengeWizard
        team={opponent}
        ownTeam={team}
        existingRequest={negotiating}
        matches={matches}
        onSubmit={(terms) => onNegotiate(negotiating, terms)}
        close={() => setNegotiating(null)}
      />
    );
  }
  if (captainChat)
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={KEYBOARD_MOVES}
      >
        <View style={s.subHeader}>
          <Pressable onPress={() => setCaptainChat(null)}>
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>{captainChat.title}</AppText>
            <AppText style={s.headerSub}>
              COACHES AND CAPTAINS · PRIVATE
            </AppText>
          </View>
          <Ionicons name="lock-closed" size={17} color={C.green} />
        </View>
        <ChatScroll
          contentContainerStyle={{ padding: 16, gap: 8 }}
        >
          {!captainMessages.length ? (
            <View style={s.emptyState}>
              <Ionicons name="chatbubble-outline" size={30} color={C.muted} />
              <AppText style={s.team}>Start the match conversation</AppText>
              <AppText style={s.body}>
                Both teams’ coaches and captains can use this room for game
                logistics. It closes automatically after the match.
              </AppText>
            </View>
          ) : null}
          {captainMessages.map((message) => (
            <View
              key={message.id}
              style={[
                s.chatBubble,
                message.senderId === currentUid && s.chatBubbleOwn,
              ]}
            >
              <AppText
                style={[
                  s.body,
                  message.senderId === currentUid && { color: C.white },
                ]}
              >
                {message.text}
              </AppText>
            </View>
          ))}
        </ChatScroll>
        <ChatBox value={captainDraft} onChange={setCaptainDraft} placeholder="Message the other team staff" onSend={(text) => sendConversationMessage(captainChat.id, currentUid, text)} />
      </KeyboardAvoidingView>
    );
  if (refereeMatch)
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setRefereeMatch(null)}>
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>CHOOSE A REFEREE</AppText>
            <AppText style={s.headerSub}>
              {refereeMatch.homeTeamName} VS {refereeMatch.awayTeamName}
            </AppText>
          </View>
        </View>
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Agree the official</AppText>
          <AppText style={s.body}>
            Nearby referees appear first. The fee remains visible as part of the
            match agreement.
          </AppText>
          <AppText style={s.formLabel}>Referee fee</AppText>
          <View style={s.moneyInput}>
            <AppText style={s.moneyPrefix}>$</AppText>
            <TextInput
              value={refereeFee}
              onChangeText={(value) => setRefereeFee(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.moneyTextInput}
            />
          </View>
        </View>
        <View style={s.communityListSection}>
          {[...nearbyReferees]
            .map((profile) => ({
              profile,
              rating: refereeRatingSummary(profile.ownerId, matchReviews),
            }))
            .sort((a, b) => (b.rating?.avg || 0) - (a.rating?.avg || 0))
            .map(({ profile, rating }) => (
            <PersonSearchCard
              key={profile.id}
              profile={profile}
              rating={rating}
              status={
                profile.refereePath === "Association registered"
                  ? "ASSOCIATION REGISTERED"
                  : "COMMUNITY REFEREE"
              }
              action={
                <Pressable
                  style={s.join}
                  onPress={async () => {
                    try {
                      await onRequestReferee(refereeMatch, profile, refereeFee);
                      setRefereeMatch(null);
                    } catch (error) {
                      showActionError(
                        "The referee request was not sent.",
                        plainError(error) || "The request did not finish.",
                        "Check the selected referee and connection, then send again.",
                      );
                    }
                  }}
                >
                  <AppText style={s.buttonText}>
                    PROPOSE ${refereeFee || "0"}
                  </AppText>
                </Pressable>
              }
            />
          ))}
          {!nearbyReferees.length ? (
            <View style={s.emptyState}>
              <Ionicons name="flag-outline" size={30} color={C.muted} />
              <AppText style={s.team}>No referees available yet</AppText>
              <AppText style={s.body}>
                Saved referee profiles near your team will appear first.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  if (match)
    return (
      <MatchFlowScreen
        match={match}
        close={() => setMatch(null)}
        finish={async (result) => {
          if (match.canonicalId && onCompleteMatch)
            await onCompleteMatch(match.canonicalId, result);
        }}
        onSaved={() => {
          setMatch(null);
          setView("Results");
        }}
      />
    );
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <BrandHeader title="MATCHES" />
        <View style={s.communitySegments}>
          {["Upcoming", "Requests", "Results"].map((item) => (
            <Pressable
              key={item}
              onPress={() => setView(item)}
              style={[
                s.communitySegment,
                view === item && s.communitySegmentActive,
              ]}
            >
              <AppText
                style={[
                  s.communitySegmentText,
                  view === item && s.communitySegmentTextActive,
                ]}
              >
                {item}
              </AppText>
              {item === "Requests" && requests.length ? (
                <View style={s.segmentBadge}>
                  <AppText style={s.segmentBadgeText}>
                    {requests.length}
                  </AppText>
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>
        <View style={s.communityListSection}>
          {view === "Upcoming" && (
            <View style={s.communityMatchCard}>
              {upcoming.length ? (
                upcoming.map((item) => {
                  const home = teams.find(
                    (candidate) => candidate.id === item.homeTeamId,
                  ) || { name: item.homeTeamName };
                  const away = teams.find(
                    (candidate) => candidate.id === item.awayTeamId,
                  ) || { name: item.awayTeamName };
                  const captainConversation = conversations.find(
                    (conversation) =>
                      ["match", "captains"].includes(conversation.scope) &&
                      conversation.archived !== true &&
                      conversation.teamIds?.includes(item.homeTeamId) &&
                      conversation.teamIds?.includes(item.awayTeamId),
                  );
                  const teamMatch = Boolean(
                    team?.id && item.participantTeamIds?.includes(team.id),
                  );
                  const ownMatch = teamMatch || item.refereeId === currentUid;
                  const pendingFixtureIssue =
                    item.rescheduleStatus === "pending" ||
                    item.cancellationStatus === "pending" ||
                    item.noShowStatus === "pending_confirmation";
                  const needsThisTeamRefApproval =
                    teamMatch &&
                    item.refereeStatus === "team_confirmation" &&
                    !item.refereeTeamApprovalIds?.includes(team.id);
                  const needsThisTeamResultConfirmation =
                    teamMatch &&
                    item.status === "result_pending" &&
                    item.resultConfirmationTeamId === team.id;
                  return (
                    <UpcomingMatchCard
                      key={item.id}
                      match={item}
                      teams={teams}
                      onFindReferee={
                        teamMatch &&
                        !pendingFixtureIssue &&
                        item.refereeStatus === "needed"
                          ? () => {
                              setRefereeFee(
                                String(item.proposedRefereeFee || "25"),
                              );
                              setRefereeMatch(item);
                            }
                          : undefined
                      }
                      onOpenChat={
                        canManageMatch && teamMatch
                          ? async () => {
                              if (captainConversation) {
                                setCaptainChat(captainConversation);
                                return;
                              }
                              try {
                                const [storedHome, storedAway] =
                                  await Promise.all([
                                    home.ownerId
                                      ? home
                                      : loadTeamRecord(item.homeTeamId),
                                    away.ownerId
                                      ? away
                                      : loadTeamRecord(item.awayTeamId),
                                  ]);
                                const conversation =
                                  await ensureCaptainConversation(
                                    storedHome,
                                    storedAway,
                                    item.id,
                                    item.challengeId || "",
                                  );
                                setCaptainChat({
                                  ...conversation,
                                  title: `${storedHome.name} vs ${storedAway.name} logistics`,
                                  teamIds: [storedHome.id, storedAway.id],
                                  matchId: item.id,
                                });
                              } catch (error) {
                                showActionError(
                                  "The game chat did not open.",
                                  plainError(error) || "The logistics room is not ready yet.",
                                  "Return to the match and open Game chat again.",
                                );
                              }
                            }
                          : undefined
                      }
                      onOpenMatch={
                        canManageMatch &&
                        teamMatch &&
                        !pendingFixtureIssue &&
                        (item.status === "confirmed" ||
                          (item.status === "result_disputed" &&
                            item.disputedByTeamId !== team.id))
                          ? () =>
                              setMatch({
                                ...item,
                                canonicalId: item.id,
                                home: home.name,
                                away: away.name,
                                day: formatStoredDate(item.matchDate),
                                time: item.kickoff,
                                displayStatus: "Confirmed",
                                roster: publicProfiles
                                  .filter(
                                    (profile) =>
                                      profile.role === "Player" &&
                                      [
                                        ...(home.memberIds || []),
                                        ...(away.memberIds || []),
                                      ].includes(profile.ownerId),
                                  )
                                  .map((profile) => profile.name),
                              })
                          : undefined
                      }
                      isOwnMatch={ownMatch}
                      onApproveReferee={
                        canManageMatch &&
                        !pendingFixtureIssue &&
                        needsThisTeamRefApproval
                          ? () => onApproveReferee?.(item)
                          : undefined
                      }
                      onRejectReferee={
                        canManageMatch &&
                        !pendingFixtureIssue &&
                        needsThisTeamRefApproval
                          ? () => onRejectReferee?.(item)
                          : undefined
                      }
                      onConfirmResult={
                        canManageMatch &&
                        !pendingFixtureIssue &&
                        needsThisTeamResultConfirmation
                          ? () => setResultApproval(item)
                          : undefined
                      }
                      onManageFixture={
                        canManageMatch &&
                        teamMatch &&
                        (item.status === "confirmed" ||
                          item.rescheduleStatus === "pending" ||
                          item.cancellationStatus === "pending" ||
                          item.noShowStatus === "pending_confirmation")
                          ? () => setFixtureIssue(item)
                          : undefined
                      }
                      viewerTeamId={team?.id}
                    />
                  );
                })
              ) : (
                <View style={s.emptyState}>
                  <Ionicons name="calendar-outline" size={30} color={C.muted} />
                  <AppText style={s.team}>No upcoming matches</AppText>
                  <AppText style={s.body}>
                    {team ? "Matches you arrange will appear here." : "Join a team or start one, and its matches appear here."}
                  </AppText>
                  <Pressable style={ex.emptyBtn} onPress={() => explore.go?.("Teams")} accessibilityRole="button">
                    <AppText style={ex.emptyBtnText}>{team ? "Find a team to play" : "See teams"}</AppText>
                  </Pressable>
                </View>
              )}
            </View>
          )}
          {view === "Requests" &&
            requests.map((item) => (
              <View style={s.requestRow} key={item.id}>
                <CrestPreview
                  shape={item.opponent?.crest?.shape || 0}
                  color={item.opponent?.crest?.color || C.redDark}
                  label={item.opponent?.crest?.label || initials(item.name)}
                  small
                />
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{item.name}</AppText>
                  <AppText style={s.meta}>
                    {item.area} · {item.when}
                  </AppText>
                  <AppText style={s.bestMatch}>
                    MATCH FEE ${item.terms?.fee || "0"} PER TEAM
                  </AppText>
                  <View style={s.requestActions}>
                    <Pressable
                      disabled={
                        item.recipientTeamId !== team?.id ||
                        busyRequestId === item.id
                      }
                      style={[
                        s.acceptButton,
                        item.recipientTeamId !== team?.id && s.buttonDisabled,
                        acceptedRequestId === item.id && s.saveLineupButtonSaved,
                      ]}
                      onPress={async () => {
                        setBusyRequestId(item.id);
                        try {
                          await onRespond(item, "accepted");
                          setAcceptedRequestId(item.id);
                          await holdSuccessState();
                          setView("Upcoming");
                        } catch (error) {
                          showActionError(
                            "The match was not accepted.",
                            "The fixture confirmation did not finish on both sides.",
                            "Check your connection, reopen the request and accept again.",
                          );
                        } finally {
                          setBusyRequestId(null);
                          setAcceptedRequestId(null);
                        }
                      }}
                    >
                      {busyRequestId === item.id ? (
                        acceptedRequestId === item.id ? (
                          <Ionicons name="checkmark-circle" size={16} color={C.white} />
                        ) : (
                          <ActivityIndicator size="small" color={C.white} />
                        )
                      ) : null}
                      <AppText style={s.primaryText}>
                        {busyRequestId === item.id
                          ? acceptedRequestId === item.id
                            ? "Match accepted"
                            : "Accepting"
                          : item.recipientTeamId === team?.id
                            ? "Accept"
                            : "Waiting"}
                      </AppText>
                    </Pressable>
                    <Pressable
                      style={s.declineButton}
                      onPress={() => setNegotiating(item)}
                    >
                      <AppText style={s.buttonText}>Negotiate</AppText>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          {view === "Requests" && requests.length === 0 && (
            <View style={s.emptyState}>
              <Ionicons
                name="checkmark-circle-outline"
                size={34}
                color={C.green}
              />
              <AppText style={s.team}>You’re all caught up</AppText>
              <AppText style={s.body}>
                New match requests will appear here.
              </AppText>
            </View>
          )}
          {view === "Results" &&
            results.map((result) => (
              <View style={s.resultListItem} key={result.id}>
                <View style={s.resultListHead}>
                  <AppText style={s.resultListDate}>
                    {result.date} · Full time
                  </AppText>
                  <View
                    style={[
                      s.statusBadge,
                      result.status === "Verified"
                        ? s.statusBadgeSuccess
                        : s.statusBadgePending,
                    ]}
                  >
                    <AppText style={s.statusBadgeText}>{result.status}</AppText>
                  </View>
                </View>
                <View
                  style={[
                    s.resultListScoreLine,
                    compact && s.resultListScoreLineCompact,
                  ]}
                >
                  <View style={s.resultListTeam}>
                    <CrestPreview
                      shape={
                        teams.find(
                          (candidate) =>
                            candidate.id === result.match.homeTeamId,
                        )?.crest?.shape || 0
                      }
                      color={
                        teams.find(
                          (candidate) =>
                            candidate.id === result.match.homeTeamId,
                        )?.crest?.color || C.redDark
                      }
                      label={initials(result.home)}
                      small
                    />
                    <AppText style={s.resultListTeamName} numberOfLines={2}>
                      {result.home}
                    </AppText>
                    <AppText style={s.resultListScorers} numberOfLines={2}>
                      {result.homeScorers}
                    </AppText>
                  </View>
                  <AppText style={s.resultListScore}>
                    {result.homeScore} : {result.awayScore}
                  </AppText>
                  <View style={[s.resultListTeam, { alignItems: "flex-end" }]}>
                    <CrestPreview
                      shape={
                        teams.find(
                          (candidate) =>
                            candidate.id === result.match.awayTeamId,
                        )?.crest?.shape || 0
                      }
                      color={
                        teams.find(
                          (candidate) =>
                            candidate.id === result.match.awayTeamId,
                        )?.crest?.color || C.red
                      }
                      label={initials(result.away)}
                      small
                    />
                    <AppText
                      style={[s.resultListTeamName, { textAlign: "right" }]}
                      numberOfLines={2}
                    >
                      {result.away}
                    </AppText>
                    <AppText
                      style={[s.resultListScorers, { textAlign: "right" }]}
                      numberOfLines={2}
                    >
                      {result.awayScorers}
                    </AppText>
                  </View>
                </View>
                <View style={s.resultListActions}>
                  <Pressable
                    onPress={() => setResultDetail(result)}
                    style={s.resultListAction}
                  >
                    <AppText style={s.communitySeeAll}>MATCH DETAILS</AppText>
                  </Pressable>
                  <Pressable
                    onPress={() => explorePictures?.open({ match: { id: result.match.id, title: `${result.home} v ${result.away}` } })}
                    style={s.resultListAction}
                    accessibilityRole="button"
                  >
                    <AppText style={s.communitySeeAll}>PICTURES</AppText>
                  </Pressable>
                  {canManageMatch &&
                  result.match.participantTeamIds?.includes(team?.id) ? (
                    <Pressable
                      onPress={() => setReviewMatch(result.match)}
                      style={s.resultListAction}
                    >
                      <AppText style={s.communitySeeAll}>
                        {result.match.refereeId &&
                        !matchReviews.some(
                          (review) =>
                            review.matchId === result.match.id &&
                            review.teamId === team?.id,
                        )
                          ? "Rate the referee"
                          : "Review the game"}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          {view === "Results" && results.length === 0 && (
            <View style={s.emptyState}>
              <Ionicons name="trophy-outline" size={30} color={C.muted} />
              <AppText style={s.team}>No results yet</AppText>
              <AppText style={s.body}>
                Completed matches will build your record here.
              </AppText>
            </View>
          )}
        </View>
      </ScrollView>
    </>
  );
}

// Squad = the people who signed up for the team (not a formation).
function SquadList({ team, members = [], joinRequests = [], publicProfiles = [], onAccept }) {
  const [accepting, setAccepting] = useState(null);
  const sorted = [...members].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || "")),
  );
  const invite = () => {
    const text = `Join ${team?.name || "our team"} on Grassroots: open the app, go to Teams, search "${team?.name || ""}" and tap Join.`;
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`).catch(
      () => {},
    );
  };
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      <BrandHeader title="Squad" />
      <View style={s.squadHead}>
        <AppText style={s.screenTitle}>
          {team ? `${sorted.length} ${sorted.length === 1 ? "player" : "players"}` : "No team yet"}
        </AppText>
        {team ? (
          <Pressable
            onPress={invite}
            style={s.whatsAppButton}
            accessibilityRole="button"
          >
            <Ionicons name="logo-whatsapp" size={20} color={C.white} />
            <AppText style={s.whatsAppButtonText}>Invite on WhatsApp</AppText>
          </Pressable>
        ) : null}
      </View>
      {joinRequests.length ? (
        <View style={s.teamsSection}>
          <AppText style={s.teamsSectionTitle}>Waiting to join</AppText>
          {joinRequests.map((request) => {
            const profile = publicProfiles.find(
              (item) => item.id === request.playerProfileId,
            );
            if (!profile) return null;
            return (
              <View key={request.id} style={s.playerRow}>
                <View style={s.playerAvatar}>
                  <AppText style={s.playerAvatarText}>
                    {initials(profile.name)}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{profile.name}</AppText>
                  <AppText style={s.meta}>{profile.position || "Player"}</AppText>
                </View>
                <Pressable
                  disabled={accepting === request.id}
                  onPress={async () => {
                    setAccepting(request.id);
                    try {
                      await onAccept(request, profile);
                    } catch {
                      showActionError(
                        "The player was not added.",
                        "The squad update did not finish.",
                        "Check your connection and press Accept again.",
                      );
                    } finally {
                      setAccepting(null);
                    }
                  }}
                  style={[s.challengeButton, accepting === request.id && s.buttonDisabled]}
                  accessibilityRole="button"
                  accessibilityLabel={`Accept ${profile.name}`}
                >
                  <AppText style={s.buttonText}>
                    {accepting === request.id ? "Adding…" : "Accept"}
                  </AppText>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
      <View style={s.teamsSection}>
        <AppText style={s.teamsSectionTitle}>Players</AppText>
        {sorted.length ? (
          sorted.map((profile) => (
            <View key={profile.id} style={s.playerRow}>
              <View style={s.playerAvatar}>
                <AppText style={s.playerAvatarText}>
                  {profile.shirtNumber || initials(profile.name)}
                </AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{profile.name || "Player"}</AppText>
                <AppText style={s.meta}>
                  {[profile.position, profile.area].filter(Boolean).join(" · ") ||
                    "Player"}
                </AppText>
              </View>
            </View>
          ))
        ) : (
          <AppText style={s.body}>
            No players yet. Invite them on WhatsApp.
          </AppText>
        )}
      </View>
    </ScrollView>
  );
}

function nextAvailableDate(days = []) {
  const weekdayMap = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
    Weekday: 1,
  };
  const targets = days.map((item) => weekdayMap[item]).filter(Number.isInteger);
  if (!targets.length) return "";
  const now = new Date();
  const offsets = targets.map((target) => {
    const distance = (target - now.getDay() + 7) % 7;
    return distance === 0 ? 7 : distance;
  });
  const next = new Date(now);
  next.setDate(now.getDate() + Math.min(...offsets));
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
}

// Home/away fairness. A team with no home ground can't host; a team that
// hosted 3 in a row must travel; a team (with a ground) that travelled 3 in a
// row must host. If both teams end up blocked, both choices stay open.
function recentSideStreak(matches = [], teamId = "", side = "home") {
  if (!teamId) return 0;
  const recent = matches
    .filter(
      (match) =>
        ["confirmed", "result_pending", "result_disputed", "completed"].includes(
          match.status,
        ) && match.participantTeamIds?.includes(teamId),
    )
    .sort((first, second) =>
      `${second.matchDate || ""} ${second.kickoff || ""}`.localeCompare(
        `${first.matchDate || ""} ${first.kickoff || ""}`,
      ),
    );
  let streak = 0;
  for (const match of recent) {
    const isHome = match.homeTeamId === teamId;
    if ((side === "home") !== isHome) break;
    streak += 1;
  }
  return streak;
}
const teamHasGround = (team) =>
  Boolean(team?.ground?.name?.trim() || team?.ground?.pinned);
function canTeamHost(team, matches) {
  if (!team) return { ok: true, reason: "" };
  if (!teamHasGround(team))
    return { ok: false, reason: `${team.name || "This team"} has no home ground` };
  if (recentSideStreak(matches, team.id, "home") >= 3)
    return { ok: false, reason: `${team.name || "This team"} hosted the last 3 games` };
  return { ok: true, reason: "" };
}
function mustTeamHost(team, matches) {
  return (
    teamHasGround(team) && recentSideStreak(matches, team?.id, "away") >= 3
  );
}
function venueRules(ownTeam, opponent, matches = []) {
  const own = canTeamHost(ownTeam, matches);
  const opp = canTeamHost(opponent, matches);
  let ownCanHost = own.ok && !(opponent && mustTeamHost(opponent, matches));
  let oppCanHost = opp.ok && !mustTeamHost(ownTeam, matches);
  let reason = !own.ok ? own.reason : !opp.ok ? opp.reason : "";
  if (!reason && mustTeamHost(ownTeam, matches))
    reason = `${ownTeam?.name || "Your team"} travelled the last 3 games`;
  if (!reason && opponent && mustTeamHost(opponent, matches))
    reason = `${opponent.name} travelled the last 3 games`;
  if (!ownCanHost && !oppCanHost) {
    ownCanHost = true;
    oppCanHost = true;
    reason = "";
  }
  return { ownCanHost, oppCanHost, reason };
}

function ChallengeWizard({
  team,
  ownTeam,
  availability,
  existingRequest,
  onSubmit,
  close,
  matches = [],
}) {
  const [step, setStep] = useState(1);
  useBackLayer(() => (step > 1 && step < 4 ? setStep(step - 1) : close()));
  const [day, setDay] = useState(
    existingRequest?.terms?.day ||
      availability?.date ||
      nextAvailableDate(availability?.days),
  );
  const [time, setTime] = useState(
    existingRequest?.terms?.time ||
      (validClockTime(availability?.time)
        ? availability.time
        : { Morning: "10:00", Afternoon: "15:00", Evening: "18:00" }[
            availability?.time
          ]) ||
      "10:00",
  );
  const [customTime, setCustomTime] = useState(
    !["10:00", "13:00", "15:00"].includes(
      existingRequest?.terms?.time ||
        (validClockTime(availability?.time) ? availability.time : "10:00"),
    ),
  );
  const [format, setFormat] = useState(
    existingRequest?.terms?.format || "11-a-side",
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(existingRequest?.terms?.durationMinutes || "90"),
  );
  const [venue, setVenue] = useState(
    existingRequest?.terms?.venue ||
      (availability?.venue === "Can host"
        ? team?.ground?.name
        : ownTeam?.ground?.name) ||
      "",
  );
  const [fee, setFee] = useState(existingRequest?.terms?.fee || "0");
  const [refereeBudget, setRefereeBudget] = useState(
    existingRequest?.terms?.refereeBudget || "25",
  );
  const venueRule = venueRules(ownTeam, team, matches);
  const ownHomeBlocked = !venueRule.ownCanHost;
  const opponentHomeBlocked = !venueRule.oppCanHost;
  const [homeTeamId, setHomeTeamId] = useState(
    existingRequest?.terms?.homeTeamId ||
      (ownHomeBlocked
        ? team?.id
        : opponentHomeBlocked
          ? ownTeam?.id
          : availability?.venue === "Can host"
            ? team?.id
            : ownTeam?.id),
  );
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const scheduleProblem = availabilityProblem(
    { date: day, time },
    matches,
    ownTeam?.id,
  );
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      <View style={s.subHeader}>
        <Pressable
          onPress={step === 1 ? close : () => setStep(step - 1)}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>
            {existingRequest ? "NEGOTIATE MATCH" : "CHALLENGE TEAM"}
          </AppText>
          <AppText style={s.headerSub}>STEP {step} OF 3</AppText>
        </View>
      </View>
      <View style={s.wizardProgress}>
        {[1, 2, 3].map((item) => (
          <View
            key={item}
            style={[
              s.wizardProgressBar,
              item <= step && s.wizardProgressBarActive,
            ]}
          />
        ))}
      </View>
      {step === 1 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Pick a time</AppText>
          <AppText style={s.body}>
            Choose when {ownTeam?.name || "your team"} can play {team.name}.
          </AppText>
          <View style={s.challengeOpponent}>
            <View style={s.challengeBadge}>
              <AppText style={s.primaryText}>{initials(team.name)}</AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.moreToolTitle}>{team.name}</AppText>
              <AppText style={s.meta}>
                {team.area} · verified match history
              </AppText>
            </View>
            <View style={s.reliabilityMark}>
              <Ionicons name="checkmark" size={14} color={C.green} />
              <AppText style={s.reliabilityText}>VERIFIED</AppText>
            </View>
          </View>
          <AppText style={s.formLabel}>Match day</AppText>
          <DateField
            value={day}
            onChange={setDay}
            minimumDate={new Date()}
            accessibilityLabel="Choose match day"
          />
          <AppText style={s.formLabel}>Kick-off</AppText>
          <View style={s.optionWrap}>
            {["10:00", "13:00", "15:00", "Custom"].map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setCustomTime(item === "Custom");
                  setTime(item === "Custom" ? "" : item);
                }}
                style={[
                  s.formChoice,
                  ((item === "Custom" && customTime) || time === item) &&
                    s.formChoiceActive,
                ]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    ((item === "Custom" && customTime) || time === item) &&
                      s.formChoiceTextActive,
                  ]}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
          {customTime ? (
            <TextInput
              value={time}
              onChangeText={(value) => setTime(clockInput(value))}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="14:30"
              placeholderTextColor={C.muted}
              style={s.formInput}
              accessibilityLabel="Enter custom kickoff time"
            />
          ) : null}
          {day && time && scheduleProblem ? (
            <View style={s.profilePrivacyNote}>
              <Ionicons name="alert-circle-outline" size={20} color={C.red} />
              <AppText style={[s.body, { flex: 1 }]}>{scheduleProblem}</AppText>
            </View>
          ) : null}
          <Pressable
            disabled={Boolean(scheduleProblem)}
            onPress={() => setStep(2)}
            style={[
              s.saveLineupButton,
              Boolean(scheduleProblem) && s.buttonDisabled,
            ]}
          >
            <AppText style={s.saveLineupText}>NEXT: MATCH DETAILS</AppText>
            <Ionicons name="arrow-forward" color="white" />
          </Pressable>
        </View>
      )}
      {step === 2 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>Match details</AppText>
          <AppText style={s.body}>
            Agree the format and proposed venue before sending.
          </AppText>
          <AppText style={s.formLabel}>Football format</AppText>
          <View style={s.optionWrap}>
            {["11-a-side", "7-a-side", "5-a-side"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setFormat(item)}
                style={[s.formChoice, format === item && s.formChoiceActive]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    format === item && s.formChoiceTextActive,
                  ]}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
          <AppText style={s.formLabel}>Proposed venue</AppText>
          <TextInput
            value={venue}
            onChangeText={setVenue}
            style={s.formInput}
            placeholder="Ground or area"
            placeholderTextColor={C.muted}
          />
          <AppText style={s.formLabel}>Match length in minutes</AppText>
          <TextInput
            value={durationMinutes}
            onChangeText={(value) => setDurationMinutes(numbersOnly(value))}
            keyboardType="number-pad"
            style={s.formInput}
            placeholder="90"
            placeholderTextColor={C.muted}
          />
          <AppText style={s.formLabel}>Home team</AppText>
          <View style={s.optionWrap}>
            {[
              [ownTeam?.id, ownTeam?.name || "Your team"],
              [team?.id, team?.name || "Opponent"],
            ].map(([id, name]) => (
              <Pressable
                key={id}
                disabled={
                  (id === ownTeam?.id && ownHomeBlocked) ||
                  (id === team?.id && opponentHomeBlocked)
                }
                onPress={() => setHomeTeamId(id)}
                style={[
                  s.formChoice,
                  homeTeamId === id && s.formChoiceActive,
                  ((id === ownTeam?.id && ownHomeBlocked) ||
                    (id === team?.id && opponentHomeBlocked)) &&
                    s.buttonDisabled,
                ]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    homeTeamId === id && s.formChoiceTextActive,
                  ]}
                >
                  {name} hosts
                </AppText>
              </Pressable>
            ))}
          </View>
          {venueRule.reason ? (
            <AppText style={s.formHelp}>{venueRule.reason}.</AppText>
          ) : null}
          <AppText style={s.formLabel}>Each team pays</AppText>
          <View style={s.moneyInput}>
            <AppText style={s.moneyPrefix}>$</AppText>
            <TextInput
              value={fee}
              onChangeText={(value) => setFee(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.moneyTextInput}
            />
          </View>
          <AppText style={s.formLabel}>Proposed total referee fee</AppText>
          <View style={s.moneyInput}>
            <AppText style={s.moneyPrefix}>$</AppText>
            <TextInput
              value={refereeBudget}
              onChangeText={(value) => setRefereeBudget(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.moneyTextInput}
            />
          </View>
          <AppText style={s.settingsGroupTitle}>MATCH TERMS</AppText>
          {[
            [
              "Referee",
              `$${refereeBudget || "0"} proposed, split by both teams`,
            ],
            ["Pitch", "Home team confirms access 24 hours before"],
            ["Result", "Both captains verify goals and cards"],
          ].map((item) => (
            <View key={item[0]} style={s.settingRow}>
              <View style={s.checkCircleActive}>
                <Ionicons name="checkmark" size={15} color="white" />
              </View>
              <View>
                <AppText style={s.team}>{item[0]}</AppText>
                <AppText style={s.meta}>{item[1]}</AppText>
              </View>
            </View>
          ))}
          <Pressable onPress={() => setStep(3)} style={s.saveLineupButton}>
            <AppText style={s.saveLineupText}>REVIEW CHALLENGE</AppText>
            <Ionicons name="arrow-forward" color="white" />
          </Pressable>
        </View>
      )}
      {step === 3 && (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>
            {sent ? "Challenge sent" : "Ready to send"}
          </AppText>
          <AppText style={s.body}>
            {sent
              ? `${team.name} has 24 hours to respond.`
              : "Both captains will see the same proposed terms."}
          </AppText>
          <View style={s.challengeReview}>
            <View style={s.reviewTeamsLine}>
              <View>
                <AppText style={s.meta}>YOUR TEAM</AppText>
                <AppText style={s.moreToolTitle}>
                  {ownTeam?.name || "Your team"}
                </AppText>
              </View>
              <AppText style={s.reviewVs}>VS</AppText>
              <View style={{ alignItems: "flex-end" }}>
                <AppText style={s.meta}>OPPONENT</AppText>
                <AppText style={s.moreToolTitle}>{team.name}</AppText>
              </View>
            </View>
            {[
              ["Date", formatStoredDate(day)],
              ["Kick-off", time],
              ["Format", format],
              ["Match length", `${durationMinutes || "90"} minutes`],
              ["Venue", venue],
              ["Team fee", `$${fee || "0"}`],
              ["Referee budget", `$${refereeBudget || "0"} total`],
            ].map((item) => (
              <View key={item[0]} style={s.reviewDetailRow}>
                <AppText style={s.meta}>{item[0].toUpperCase()}</AppText>
                <AppText style={s.team}>{item[1]}</AppText>
              </View>
            ))}
          </View>
          <Pressable
            disabled={
              sent || sending || !day || !venue || Boolean(scheduleProblem)
            }
            onPress={async () => {
              setSending(true);
              try {
                await onSubmit({
                  day,
                  time,
                  format,
                  durationMinutes: Number(durationMinutes || 90),
                  venue,
                  fee: fee || "0",
                  refereeBudget: refereeBudget || "0",
                  homeTeamId,
                  awayTeamId:
                    homeTeamId === ownTeam?.id ? team?.id : ownTeam?.id,
                  communityRules: {
                    ...(ownTeam?.communityRules || {}),
                    preset: format,
                    playersPerSide:
                      Number(String(format).match(/\d+/)?.[0]) ||
                      Number(ownTeam?.communityRules?.playersPerSide || 0),
                    durationMinutes: Number(durationMinutes || 90),
                  },
                });
                setSent(true);
                close();
              } catch (error) {
                showActionError(
                  "The match request was not sent.",
                  plainError(error) || "The request did not finish.",
                  "Review the date, venue and terms, then send it again.",
                );
              } finally {
                setSending(false);
              }
            }}
            style={[
              s.saveLineupButton,
              sent && s.saveLineupButtonSaved,
              (sending || !day || !venue || Boolean(scheduleProblem)) &&
                s.buttonDisabled,
            ]}
          >
            <Ionicons
              name={sent ? "checkmark-circle" : "send-outline"}
              color="white"
              size={18}
            />
            <AppText style={s.saveLineupText}>
              {sending
                ? "SENDING"
                : sent
                  ? existingRequest
                    ? "NEW TERMS SENT"
                    : "CHALLENGE SENT"
                  : existingRequest
                    ? "SEND NEW TERMS"
                    : "SEND CHALLENGE"}
            </AppText>
          </Pressable>
          {sent ? (
            <Pressable onPress={close} style={s.outlineButton}>
              <AppText style={s.buttonText}>Back to teams</AppText>
            </Pressable>
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

function HoneycombLoader() {
  const cells = useRef(
    Array.from({ length: 7 }, () => new Animated.Value(0)),
  ).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.stagger(
        100,
        cells.map((cell) =>
          Animated.sequence([
            Animated.timing(cell, {
              toValue: 1,
              duration: 260,
              useNativeDriver: Platform.OS !== "web",
            }),
            Animated.delay(620),
            Animated.timing(cell, {
              toValue: 0,
              duration: 260,
              useNativeDriver: Platform.OS !== "web",
            }),
            Animated.delay(720),
          ]),
        ),
      ),
    );
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) =>
      reduced ? cells.forEach((cell) => cell.setValue(1)) : animation.start(),
    );
    return () => animation.stop();
  }, [cells]);
  const positions = [
    [0, 28],
    [14, 50],
    [42, 50],
    [56, 28],
    [42, 6],
    [14, 6],
    [28, 28],
  ];
  return (
    <View style={s.honeycomb} accessibilityLabel="Matching in progress">
      {cells.map((cell, index) => (
        <Animated.View
          key={index}
          style={[
            s.honeyCell,
            {
              left: positions[index][0],
              top: positions[index][1],
              opacity: cell,
              transform: [{ scale: cell }],
            },
          ]}
        >
          <View style={s.honeyBar} />
          <View style={[s.honeyBar, s.honeyBarLeft]} />
          <View style={[s.honeyBar, s.honeyBarRight]} />
        </Animated.View>
      ))}
    </View>
  );
}

function FriendlyFinder({
  close,
  onChallenge,
  teams = [],
  ownTeam,
  challenges = [],
  matches = [],
  availabilityPosts = [],
}) {
  useBackLayer(close);
  const [day, setDay] = useState("Sunday");
  const [time, setTime] = useState("Morning");
  const [venue, setVenue] = useState("Either");
  const [status, setStatus] = useState("setup");
  const [results, setResults] = useState([]);
  const hostRule = canTeamHost(ownTeam, matches);
  const homeBlocked = !hostRule.ok;
  const travelBlocked = mustTeamHost(ownTeam, matches);
  useEffect(() => {
    if (homeBlocked && venue === "Can host") setVenue("Can travel");
    if (travelBlocked && venue === "Can travel") setVenue("Can host");
  }, [homeBlocked, travelBlocked, venue]);
  const runMatch = () => {
    setStatus("matching");
    const available = Array.from({ length: 16 }, (_, index) => ({
      slot: `${day}-${time}`,
      available: index < 14,
    }));
    const sideBalance = (teamId) => {
      const recent = matches
        .filter((match) => match.participantTeamIds?.includes(teamId))
        .sort((first, second) =>
          `${second.matchDate || ""}`.localeCompare(`${first.matchDate || ""}`),
        )
        .slice(0, 6);
      return {
        homeLast6: recent.filter((match) => match.homeTeamId === teamId).length,
        awayLast6: recent.filter((match) => match.awayTeamId === teamId).length,
      };
    };
    const ownBalance = sideBalance(ownTeam?.id);
    const completedTeamMatches = (teamId) =>
      matches
        .filter(
          (match) =>
            match.status === "completed" &&
            match.result &&
            match.participantTeamIds?.includes(teamId),
        )
        .sort((first, second) =>
          `${second.matchDate || ""}`.localeCompare(`${first.matchDate || ""}`),
        );
    const recentResultsFor = (teamId) =>
      completedTeamMatches(teamId)
        .slice(0, 8)
        .map((match) => {
          const home = match.homeTeamId === teamId;
          const ownScore = Number(
            home ? match.result?.homeScore : match.result?.awayScore,
          );
          const otherScore = Number(
            home ? match.result?.awayScore : match.result?.homeScore,
          );
          return ownScore === otherScore
            ? "draw"
            : ownScore > otherScore
              ? "win"
              : "loss";
        });
    const historyBetween = (opponentId) =>
      completedTeamMatches(ownTeam?.id)
        .filter((match) => match.participantTeamIds?.includes(opponentId))
        .map((match) => ({
          daysAgo: Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(`${match.matchDate}T12:00:00`).getTime()) /
                86400000,
            ),
          ),
          homeScore: Number(match.result?.homeScore || 0),
          awayScore: Number(match.result?.awayScore || 0),
        }));
    const acceptanceRateFor = (teamId) => {
      const decisions = challenges.filter(
        (challenge) =>
          challenge.recipientTeamId === teamId &&
          ["accepted", "declined", "rejected", "completed"].includes(
            challenge.status,
          ),
      );
      if (!decisions.length) return 0.6;
      return (
        decisions.filter((challenge) =>
          ["accepted", "completed"].includes(challenge.status),
        ).length / decisions.length
      );
    };
    const slotAcceptanceFor = (teamId) => {
      const decisions = challenges.filter(
        (challenge) =>
          challenge.recipientTeamId === teamId &&
          ["accepted", "declined", "rejected", "completed"].includes(
            challenge.status,
          ),
      );
      const grouped = {};
      decisions.forEach((challenge) => {
        const date = new Date(`${challenge.terms?.day || ""}T12:00:00`);
        if (Number.isNaN(date.getTime())) return;
        const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
        const hour = Number(String(challenge.terms?.time || "12:00").split(":")[0]);
        const period = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";
        const key = `${weekday}-${period}`;
        const record = grouped[key] || { accepted: 0, total: 0 };
        record.total += 1;
        if (["accepted", "completed"].includes(challenge.status))
          record.accepted += 1;
        grouped[key] = record;
      });
      return Object.fromEntries(
        Object.entries(grouped).map(([key, record]) => [
          key,
          record.accepted / record.total,
        ]),
      );
    };
    const rescheduleFlexibilityFor = (teamId) => {
      const decisions = matches.filter(
        (match) =>
          match.participantTeamIds?.includes(teamId) &&
          match.rescheduleStatus &&
          match.rescheduleRespondingTeamId === teamId,
      );
      if (!decisions.length) return 0.65;
      return (
        decisions.filter((match) =>
          ["accepted", "approved"].includes(match.rescheduleStatus),
        ).length / decisions.length
      );
    };
    const opponentsPlayedBy = (teamId) =>
      new Set(
        completedTeamMatches(teamId).flatMap((match) =>
          (match.participantTeamIds || []).filter((id) => id !== teamId),
        ),
      );
    const ownOpponentNetwork = opponentsPlayedBy(ownTeam?.id);
    const sharedTrustFor = (teamId) => {
      const opponentNetwork = opponentsPlayedBy(teamId);
      const sharedOpponents = [...ownOpponentNetwork].filter((id) =>
        opponentNetwork.has(id),
      ).length;
      const ownReferees = new Set(
        completedTeamMatches(ownTeam?.id)
          .map((match) => match.refereeId)
          .filter(Boolean),
      );
      const sharedReferees = new Set(
        completedTeamMatches(teamId)
          .map((match) => match.refereeId)
          .filter((id) => id && ownReferees.has(id)),
      ).size;
      return sharedOpponents + sharedReferees;
    };
    const searchTeam = {
      id: ownTeam?.id || "current-team",
      area: ownTeam?.area || "",
      rating: Number(ownTeam?.stats?.rankingScore || 1000),
      ageBand: ownTeam?.ageGroup || "Senior",
      matchesPlayed: completedTeamMatches(ownTeam?.id).length,
      recentResults: recentResultsFor(ownTeam?.id),
      acceptRate: acceptanceRateFor(ownTeam?.id),
      acceptRateBySlot: slotAcceptanceFor(ownTeam?.id),
      rescheduleFlexibility: rescheduleFlexibilityFor(ownTeam?.id),
      ...ownBalance,
      travelKm30: 60,
      matchBudget: 45,
      availability: available,
    };
    const searchDate = nextAvailableDate([day]);
    const searchTime =
      { Morning: "10:00", Afternoon: "15:00", Evening: "18:00" }[time] || time;
    const activeOpponentIds = new Set(
      challenges
        .filter(
          (challenge) =>
            ["pending", "negotiating", "accepted"].includes(challenge.status) &&
            [challenge.senderTeamId, challenge.recipientTeamId].includes(
              ownTeam?.id,
            ),
        )
        .map((challenge) =>
          challenge.senderTeamId === ownTeam?.id
            ? challenge.recipientTeamId
            : challenge.senderTeamId,
        ),
    );
    const candidates = teams
      .filter(
        (item) =>
          !activeOpponentIds.has(item.id) &&
          sameSport(item, ownTeam) &&
          sameFootballCategory(item, ownTeam),
      )
      .map((item, index) => {
        const post = availabilityPosts.find(
          (availability) =>
            availability.teamId === item.id && availability.published === true,
        );
        const venueFits =
          !post ||
          venue === "Either" ||
          post.venue === "Either" ||
          (venue === "Can host" && post.venue === "Can travel") ||
          (venue === "Can travel" && post.venue === "Can host");
        const availabilityFits =
          Boolean(post) &&
          post.date === searchDate &&
          post.time === searchTime &&
          venueFits;
        const distanceKm = distanceBetweenTeams(ownTeam, item);
        return {
          ...item,
          rating: Number(item.stats?.rankingScore || 1000),
          ageBand: item.ageGroup || ownTeam?.ageGroup || "Senior",
          matchesPlayed: completedTeamMatches(item.id).length,
          recentResults: recentResultsFor(item.id),
          acceptRate: acceptanceRateFor(item.id),
          acceptRateBySlot: slotAcceptanceFor(item.id),
          rescheduleFlexibility: rescheduleFlexibilityFor(item.id),
          sharedTrustedConnections: sharedTrustFor(item.id),
          ...sideBalance(item.id),
          travelKm30: Number(item.travelKm30 || 0),
          distanceKm,
          distanceKnown: distanceKm !== null,
          matchBudget: Number(item.matchBudget || 0),
          availabilityPost: post,
          availabilityFits,
          availability: Array.from({ length: 14 }, (_, playerIndex) => ({
            slot: `${day}-${time}`,
            available: availabilityFits && playerIndex < 14,
          })),
          behaviour: item.behaviour || [],
          historyWithTeam: historyBetween(item.id),
          declinesWithTeam: challenges
            .filter(
              (challenge) =>
                ["declined", "rejected"].includes(challenge.status) &&
                [challenge.senderTeamId, challenge.recipientTeamId].includes(
                  ownTeam?.id,
                ) &&
                [challenge.senderTeamId, challenge.recipientTeamId].includes(
                  item.id,
                ),
            )
            .map(() => ({ daysAgo: 0 })),
          busyMatch: matches.find(
            (match) =>
              ["confirmed", "result_pending", "result_disputed"].includes(
                match.status,
              ) &&
              match.participantTeamIds?.includes(item.id) &&
              match.matchDate === searchDate &&
              match.kickoff === searchTime,
          ),
        };
      });
    setTimeout(() => {
      const availableCandidates = candidates.filter(
        (candidate) => !candidate.busyMatch,
      );
      const busyCandidates = candidates
        .filter(
          (candidate) =>
            candidate.busyMatch &&
            (candidate.distanceKm !== null
              ? candidate.distanceKm <= 10
              : locationZone(candidate.area) === locationZone(ownTeam?.area)),
        )
        .map((opponent) => ({ opponent, score: -1, signals: {} }));
      setResults(
        [
          ...rankOpponentCandidates(searchTeam, availableCandidates, {
            slot: `${day}-${time}`,
            proposedSide: {
              homeTeamId:
                venue === "Can travel"
                  ? "__opponent__"
                  : venue === "Either"
                    ? "__fair__"
                    : searchTeam.id,
            },
            costs: {
              pitch: 20,
              referee: 10,
              transport: venue === "Can travel" ? 15 : 0,
            },
            resultLimit: 8,
          }).sort(
            (first, second) =>
              Number(second.opponent.availabilityFits) -
                Number(first.opponent.availabilityFits) ||
              second.score - first.score,
          ),
          ...busyCandidates,
        ].slice(0, 8),
      );
      setStatus("results");
    }, 1800);
  };
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close}>
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Find a friendly</AppText>
        </View>
      </View>
      {status === "setup" ? (
        <View style={s.formIntro}>
          <AppText style={s.screenTitle}>When do you want to play?</AppText>
          {[
            [
              "Day",
              [
                "Saturday",
                "Sunday",
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
              ],
              day,
              setDay,
            ],
            ["Kick-off", ["Morning", "Afternoon", "Evening"], time, setTime],
            ["Venue", ["Can host", "Can travel", "Either"], venue, setVenue],
          ].map(([label, choices, value, setter]) => (
            <View key={label}>
              <AppText style={s.formLabel}>{label}</AppText>
              <View style={s.optionWrap}>
                {choices.map((choice) => (
                  <Pressable
                    key={choice}
                    disabled={
                      label === "Venue" &&
                      ((choice === "Can host" && homeBlocked) ||
                        (choice === "Can travel" && travelBlocked))
                    }
                    onPress={() => setter(choice)}
                    style={[
                      s.formChoice,
                      value === choice && s.formChoiceActive,
                      label === "Venue" &&
                        ((choice === "Can host" && homeBlocked) ||
                          (choice === "Can travel" && travelBlocked)) &&
                        s.buttonDisabled,
                    ]}
                  >
                    <AppText
                      style={[
                        s.formChoiceText,
                        value === choice && s.formChoiceTextActive,
                      ]}
                    >
                      {choice}
                    </AppText>
                  </Pressable>
                ))}
              </View>
              {label === "Venue" && (homeBlocked || travelBlocked) ? (
                <AppText style={s.formHelp}>
                  {homeBlocked
                    ? `${hostRule.reason}.`
                    : `${ownTeam?.name || "Your team"} travelled the last 3 games.`}
                </AppText>
              ) : null}
            </View>
          ))}
          <Pressable onPress={runMatch} style={s.saveLineupButton}>
            <Ionicons name="search" color="white" size={18} />
            <AppText style={s.saveLineupText}>FIND TEAMS</AppText>
          </Pressable>
        </View>
      ) : null}
      {status === "matching" ? (
        <View style={s.matchingPanel}>
          <HoneycombLoader />
          <AppText style={s.screenTitle}>Finding a game…</AppText>
        </View>
      ) : null}
      {status === "results" ? (
        <View style={s.communityListSection}>
          <AppText style={s.screenTitle}>
            {results.length ? "Teams you can play" : "No teams found yet"}
          </AppText>
          {results.map(({ opponent }, index) => (
            <View key={opponent.id} style={s.friendlyResult}>
              <View style={s.friendlyResultTop}>
                <CrestPreview
                  shape={opponent.crest?.shape || 0}
                  color={opponent.crest?.color || C.redDark}
                  label={opponent.crest?.label || initials(opponent.name)}
                  small
                />
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{opponent.name}</AppText>
                  <AppText style={s.meta}>
                    {opponent.area || "Area not added"} ·{" "}
                    {opponent.distanceKnown
                      ? `${opponent.distanceKm} km away`
                      : "distance unavailable"}
                  </AppText>
                </View>
                {index === 0 ? (
                  <AppText style={s.bestMatch}>BEST FIT</AppText>
                ) : null}
              </View>
              <View style={s.matchReasons}>
                {opponent.busyMatch ? (
                  <AppText style={[s.meta, { color: C.red }]}>
                    Unavailable · playing{" "}
                    {opponent.busyMatch.homeTeamId === opponent.id
                      ? opponent.busyMatch.awayTeamName
                      : opponent.busyMatch.homeTeamName}
                  </AppText>
                ) : (
                  <>
                    <AppText style={s.meta}>
                      {opponent.availabilityFits
                        ? "Available for this exact date and time"
                        : "No matching availability post"}
                    </AppText>
                    <AppText style={s.meta}>
                      {opponent.distanceKnown
                        ? `Travel distance ${opponent.distanceKm} km`
                        : "Same area, exact distance not added"}
                    </AppText>
                  </>
                )}
              </View>
              {(() => {
                const request = challenges.find(
                  (item) =>
                    ["pending", "negotiating", "accepted"].includes(
                      item.status,
                    ) &&
                    [item.senderTeamId, item.recipientTeamId].includes(
                      ownTeam?.id,
                    ) &&
                    [item.senderTeamId, item.recipientTeamId].includes(
                      opponent.id,
                    ),
                );
                const incoming = request?.recipientTeamId === ownTeam?.id;
                return (
                  <Pressable
                    disabled={Boolean(request || opponent.busyMatch)}
                    onPress={() => onChallenge(opponent)}
                    style={[
                      s.challengeButton,
                      (request || opponent.busyMatch) && s.buttonDisabled,
                    ]}
                  >
                    <AppText style={s.buttonText}>
                      {incoming
                        ? "Challenge received"
                        : opponent.busyMatch
                          ? "Unavailable"
                          : request
                            ? "Challenge sent"
                            : "Challenge team"}
                    </AppText>
                  </Pressable>
                );
              })()}
            </View>
          ))}
          <Pressable onPress={() => setStatus("setup")} style={s.outlineButton}>
            <AppText style={s.buttonText}>Change search</AppText>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );
}

function StandingsHeader() {
  return (
    <View style={s.standingsRow}>
      {[
        ["#", 34],
        ["TEAM", 150],
        ["PL", 38],
        ["W", 34],
        ["D", 34],
        ["L", 34],
        ["GA", 40],
        ["GF", 40],
        ["GD", 40],
        ["PTS", 44],
        ["PTS/GAME", 76],
      ].map(([label, width]) => (
        <AppText key={label} style={[s.standingsHead, { width }]}>
          {label}
        </AppText>
      ))}
    </View>
  );
}

function StandingsRow({ position, team, stats = {}, detailed = false }) {
  const played = Number(stats.matches || 0);
  const goalsFor = Number(stats.goalsFor || 0);
  const goalsAgainst = Number(stats.goalsAgainst || 0);
  const points = Number(stats.points || 0);
  const cells = [
    [position || "—", 34],
    [team.name, 150],
    [played, 38],
    [Number(stats.wins || 0), 34],
    [Number(stats.draws || 0), 34],
    [Number(stats.losses || 0), 34],
    [goalsAgainst, 40],
    [goalsFor, 40],
    [goalsFor - goalsAgainst, 40],
    [points, 44],
    [played ? (points / played).toFixed(2) : "0.00", 76],
  ];
  return (
    <View style={[s.standingsRow, detailed && s.standingsRowDetailed]}>
      {cells.map(([value, width], index) => (
        <AppText
          key={`${index}-${width}`}
          numberOfLines={1}
          style={[index === 1 ? s.standingsTeam : s.standingsCell, { width }]}
        >
          {value}
        </AppText>
      ))}
    </View>
  );
}

function StatsPeriodControl({ value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.statsPeriodControl}
    >
      {statsPeriods.map((period) => (
        <Pressable
          key={period}
          onPress={() => onChange(period)}
          style={[
            s.statsPeriodButton,
            value === period && s.statsPeriodButtonActive,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: value === period }}
        >
          <AppText
            style={[
              s.statsPeriodText,
              value === period && s.statsPeriodTextActive,
            ]}
          >
            {period}
          </AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function StatsChoiceControl({ options, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.statsChoiceControl}
    >
      {options.map((option) => (
        <Pressable
          key={option}
          onPress={() => onChange(option)}
          style={[
            s.statsChoiceButton,
            value === option && s.statsChoiceButtonActive,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: value === option }}
        >
          <AppText
            style={[
              s.statsChoiceText,
              value === option && s.statsChoiceTextActive,
            ]}
          >
            {option}
          </AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function PublicTeamStatsProfile({ team, matches = [], leagues = [], period }) {
  const stats = teamStatsForPeriod(team, matches, period);
  const honours = teamHonours(team, leagues);
  const milestone = matchesToGoalMilestone(team, matches);
  const cards = Number(stats.yellowCards || 0) + Number(stats.redCards || 0);
  return (
    <>
      <View style={s.publicTeamStatHero}>
        <CrestPreview
          shape={team.crest?.shape || 0}
          color={team.crest?.color || C.redDark}
          label={team.crest?.label || initials(team.name)}
        />
        <View style={{ flex: 1 }}>
          <AppText style={s.h2}>{team.name}</AppText>
          <AppText style={s.body}>
            {team.area || "Region not added"} ·{" "}
            {footballCategory(team)} · {team.ageGroup || "Age group not added"}
          </AppText>
        </View>
      </View>
      <View style={s.teamStatsGrid}>
        {[
          ["PL", stats.matches || 0],
          ["W", stats.wins || 0],
          ["D", stats.draws || 0],
          ["L", stats.losses || 0],
          ["GF", stats.goalsFor || 0],
          ["GA", stats.goalsAgainst || 0],
          ["CARDS", cards],
          ["PTS", stats.points || 0],
        ].map(([label, value]) => (
          <View style={s.teamStatCell} key={label}>
            <AppText style={s.teamStatValue}>{value}</AppText>
            <AppText style={s.teamStatLabel}>{label}</AppText>
          </View>
        ))}
      </View>
      <AppText style={s.settingsGroupTitle}>MILESTONES AND HONOURS</AppText>
      {[
        [
          "rocket-outline",
          "Fastest to 100 goals",
          milestone.reached
            ? `${milestone.matches} matches · ${formatStoredDate(milestone.date)}`
            : `${milestone.goals || 0} goals · ${milestone.remaining || 100} to go`,
        ],
        [
          "flag-outline",
          "50 match club",
          Number(stats.matches || 0) >= 50
            ? `Reached · ${stats.matches} matches played`
            : `${stats.matches || 0} of 50 matches`,
        ],
        [
          "checkmark-done-outline",
          "25 wins",
          Number(stats.wins || 0) >= 25
            ? `Reached · ${stats.wins} wins`
            : `${stats.wins || 0} of 25 wins`,
        ],
        ["trophy-outline", "Tournaments won", String(honours.won.length)],
        [
          "medal-outline",
          "Tournaments participated",
          String(honours.participated.length),
        ],
        [
          "ribbon-outline",
          "Best award",
          honours.awards[0]
            ? `${honours.awards[0].label || honours.awards[0].name} · ${honours.awards[0].competitionName}`
            : "No confirmed award yet",
        ],
      ].map(([icon, label, value]) => (
        <View style={s.statRecordRow} key={label}>
          <View style={s.statsScopeIcon}>
            <Ionicons name={icon} size={20} color={C.red} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={s.team}>{label}</AppText>
            <AppText style={s.body}>{value}</AppText>
          </View>
        </View>
      ))}
      {honours.awards.length ? (
        <>
          <AppText style={s.settingsGroupTitle}>AWARD HISTORY</AppText>
          {honours.awards.map((award, index) => (
            <View
              style={s.statRecordRow}
              key={`${award.competitionName}-${award.label || award.name}-${index}`}
            >
              <Ionicons name="ribbon-outline" size={20} color={C.red} />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{award.label || award.name}</AppText>
                <AppText style={s.body}>{award.competitionName}</AppText>
              </View>
            </View>
          ))}
        </>
      ) : null}
    </>
  );
}

function OnlineBadge() {
  return (
    <View style={s.onlineBadge}>
      <View style={s.onlineDot} />
      <AppText style={s.onlineText}>Online now</AppText>
    </View>
  );
}

function TeamsPreviewSection({ title, count, live, viewLabel = "View all", onViewAll, children }) {
  return (
    <View style={s.teamsSection}>
      <View style={s.teamsSectionHead}>
        {live ? <View style={s.onlineDot} /> : null}
        <AppText style={[s.teamsSectionTitle, { flex: 1 }]}>{title}</AppText>
        {onViewAll ? (
          <Pressable
            onPress={onViewAll}
            style={s.teamsViewAll}
            accessibilityRole="button"
            accessibilityLabel={`${viewLabel} ${title}`}
          >
            <AppText style={s.teamsViewAllText}>
              {viewLabel}
              {count ? ` (${count})` : ""}
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={C.red} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function TeamMiniRow({ item, online, status, onChallenge }) {
  return (
    <View style={s.teamMiniRow}>
      <CrestPreview
        shape={item.crest?.shape || 0}
        color={item.crest?.color || C.redDark}
        label={item.crest?.label || initials(item.name)}
        small
      />
      <View style={{ flex: 1 }}>
        <AppText style={s.team} numberOfLines={1}>
          {item.name}
        </AppText>
        {online ? <OnlineBadge /> : null}
        <AppText style={s.meta} numberOfLines={1}>
          {item.area || "Area not added"}
        </AppText>
      </View>
      <Pressable
        disabled={Boolean(status)}
        onPress={onChallenge}
        style={[s.challengeButton, status && s.buttonDisabled]}
        accessibilityRole="button"
        accessibilityLabel={`Challenge ${item.name}`}
      >
        <AppText style={s.buttonText}>{status || "Challenge"}</AppText>
      </Pressable>
    </View>
  );
}

function Community({
  statsOnly = false,
  close,
  startFinder = false,
  startCreatingTeam = false,
  onFinderOpened,
  team,
  onCreateTeam,
  teams = [],
  availabilityPosts = [],
  onPublishAvailability,
  challenges = [],
  onSendChallenge,
  matches = [],
  leagues = [],
  publicProfiles = [],
}) {
  const [tab, setTab] = useState(statsOnly ? "Stats" : "My team");
  const [fullView, setFullView] = useState(null);
  const [showStatsFilters, setShowStatsFilters] = useState(false);
  const openFull = (view) => {
    setFullView(view);
    setTab(view === "Online" ? "Nearby" : view);
  };
  const [finder, setFinder] = useState(false);
  const [challengeTeam, setChallengeTeam] = useState(null);
  const [creatingTeam, setCreatingTeam] = useState(
    () => Boolean(startCreatingTeam && !team),
  );
  const [postingAvailability, setPostingAvailability] = useState(false);
  const [rankingTeam, setRankingTeam] = useState(null);
  const [rankingFilter, setRankingFilter] = useState("Overall");
  const [rankingPeriod, setRankingPeriod] = useState("All time");
  const [statsLevel, setStatsLevel] = useState("Teams");
  const [teamMetric, setTeamMetric] = useState("Ranking");
  const [playerMetric, setPlayerMetric] = useState("Goals");
  const [regionFilter, setRegionFilter] = useState("All regions");
  const [ageFilter, setAgeFilter] = useState("All ages");
  const [categoryFilter, setCategoryFilter] = useState(() =>
    team ? footballCategory(team) : "All categories",
  );
  const activeOpponentIds = new Set(
    challenges
      .filter(
        (challenge) =>
          ["pending", "negotiating", "accepted"].includes(challenge.status) &&
          [challenge.senderTeamId, challenge.recipientTeamId].includes(
            team?.id,
          ),
      )
      .map((challenge) =>
        challenge.senderTeamId === team?.id
          ? challenge.recipientTeamId
          : challenge.senderTeamId,
      ),
  );
  const visibleTeams = prioritizeByLocation(
    teams.filter(
      (item) =>
        item.id !== team?.id &&
        !activeOpponentIds.has(item.id) &&
        (!team || sameSport(item, team)) &&
        sameFootballCategory(item, team),
    ),
    team?.area,
  ).sort((first, second) => {
    const firstAvailable = availabilityPosts.some(
      (post) => post.teamId === first.id && post.published === true,
    );
    const secondAvailable = availabilityPosts.some(
      (post) => post.teamId === second.id && post.published === true,
    );
    return Number(secondAvailable) - Number(firstAvailable);
  });
  const onlineTeams = visibleTeams.filter(teamIsOnline);
  const challengeStatus = (item) => {
    const request = challenges.find(
      (challenge) =>
        ["pending", "negotiating", "accepted"].includes(challenge.status) &&
        [challenge.senderTeamId, challenge.recipientTeamId].includes(team?.id) &&
        [challenge.senderTeamId, challenge.recipientTeamId].includes(item.id),
    );
    if (!request) return null;
    return request.recipientTeamId === team?.id ? "Received" : "Sent";
  };
  const allRankingTeams = [
    ...new Map(
      [team, ...teams].filter(Boolean).map((item) => [item.id, item]),
    ).values(),
  ];
  const regionOptions = [
    "All regions",
    ...new Set(
      [...allRankingTeams, ...publicProfiles]
        .map((item) => locationZone(item.area))
        .filter(Boolean)
        .map(titleLabel),
    ),
  ];
  const ageOptions = [
    "All ages",
    ...new Set(
      [...allRankingTeams, ...publicProfiles]
        .map((item) => item.ageGroup || item.ageBand)
        .filter(Boolean),
    ),
  ];
  const matchesStatFilters = (item) => {
    const sameRegion =
      regionFilter === "All regions" ||
      titleLabel(locationZone(item.area)) === regionFilter;
    const itemAge = item.ageGroup || item.ageBand || "";
    const sameCategory =
      categoryFilter === "All categories" ||
      item.role === "Player" ||
      footballCategory(item) === categoryFilter;
    return (
      sameRegion &&
      sameCategory &&
      (ageFilter === "All ages" || itemAge === ageFilter)
    );
  };
  const rankingTeams = allRankingTeams
    .filter(matchesStatFilters)
    .sort((first, second) => {
      const firstStats = teamStatsForPeriod(first, matches, rankingPeriod);
      const secondStats = teamStatsForPeriod(second, matches, rankingPeriod);
      const valueFor = (candidate, stats) => {
        if (teamMetric === "Goals") return Number(stats.goalsFor || 0);
        if (teamMetric === "Cards")
          return (
            Number(stats.yellowCards || 0) + Number(stats.redCards || 0) * 2
          );
        if (teamMetric === "Trophies")
          return teamHonours(candidate, leagues).won.length;
        if (teamMetric === "Fastest to 100") {
          const milestone = matchesToGoalMilestone(candidate, matches);
          return milestone.reached ? 100000 - milestone.matches : -1;
        }
        return Number(stats.rankingScore || stats.points || 0);
      };
      const scoreGap =
        valueFor(second, secondStats) - valueFor(first, firstStats);
      if (scoreGap) return scoreGap;
      const firstDifference =
        Number(firstStats.goalsFor || 0) - Number(firstStats.goalsAgainst || 0);
      const secondDifference =
        Number(secondStats.goalsFor || 0) -
        Number(secondStats.goalsAgainst || 0);
      return secondDifference - firstDifference;
    });
  const standingsTeams = allRankingTeams.filter(matchesStatFilters).sort((first, second) => {
    const firstStats = teamStatsForPeriod(first, matches, "All time");
    const secondStats = teamStatsForPeriod(second, matches, "All time");
    const pointsGap =
      Number(secondStats.points || 0) - Number(firstStats.points || 0);
    if (pointsGap) return pointsGap;
    const goalDifference = (stats) =>
      Number(stats.goalsFor || 0) - Number(stats.goalsAgainst || 0);
    return goalDifference(secondStats) - goalDifference(firstStats);
  });
  const rankedPlayers = publicProfiles
    .filter(
      (profile) => profile.role === "Player" && matchesStatFilters(profile),
    )
    .map((profile) => ({
      profile,
      stats: playerStatsForPeriod(profile, rankingPeriod),
    }))
    .sort((first, second) => {
      const key =
        {
          Goals: "goals",
          Assists: "assists",
          Appearances: "appearances",
          Minutes: "minutes",
        }[playerMetric] || "goals";
      if (playerMetric === "Cards")
        return (
          second.stats.yellowCards +
          second.stats.redCards * 2 -
          (first.stats.yellowCards + first.stats.redCards * 2)
        );
      return Number(second.stats[key] || 0) - Number(first.stats[key] || 0);
    });
  const teamMetricDisplay = (candidate) => {
    const stats = teamStatsForPeriod(candidate, matches, rankingPeriod);
    if (teamMetric === "Goals") return `${stats.goalsFor || 0} goals`;
    if (teamMetric === "Cards")
      return `${stats.yellowCards || 0} yellow · ${stats.redCards || 0} red`;
    if (teamMetric === "Trophies")
      return `${teamHonours(candidate, leagues).won.length} won`;
    if (teamMetric === "Fastest to 100") {
      const milestone = matchesToGoalMilestone(candidate, matches);
      return milestone.reached
        ? `${milestone.matches} matches`
        : `${milestone.goals || 0} of 100 goals`;
    }
    return `${stats.points || 0} points`;
  };
  const rankingBuckets = [
    ["Overall", null],
    ["Friendlies", "friendlies"],
    ...leagues.map((league) => [league.name, `competition_${league.id}`]),
  ];
  const rankingStatsFor = (candidate) => {
    const bucket = rankingBuckets.find(
      ([label]) => label === rankingFilter,
    )?.[1];
    if (!bucket) return teamStatsForPeriod(candidate, matches, rankingPeriod);
    if (rankingPeriod === "All time")
      return candidate.statsByCompetition?.[bucket] || {};
    const competitionMatches = matches.filter((match) =>
      bucket === "friendlies"
        ? !match.competitionId && match.matchType !== "league"
        : `competition_${match.competitionId}` === bucket,
    );
    return teamStatsForPeriod(candidate, competitionMatches, rankingPeriod);
  };
  useEffect(() => {
    if (startFinder) {
      setFinder(true);
      onFinderOpened?.();
    }
  }, [startFinder, onFinderOpened]);
  useEffect(() => {
    if (startCreatingTeam && !team) setCreatingTeam(true);
  }, [startCreatingTeam, team]);
  useEffect(() => {
    if (team?.id) setCategoryFilter(footballCategory(team));
  }, [team?.id, team?.teamCategory]);
  if (challengeTeam) {
    const availability = availabilityPosts.find(
      (post) => post.teamId === challengeTeam.id,
    );
    return (
      <ChallengeWizard
        team={challengeTeam}
        ownTeam={team}
        availability={availability}
        matches={matches}
        onSubmit={(terms) => onSendChallenge(challengeTeam, terms)}
        close={() => setChallengeTeam(null)}
      />
    );
  }
  if (creatingTeam)
    return (
      <CreateTeamScreenV2
        close={() => setCreatingTeam(false)}
        onCreateTeam={async (values) => {
          await onCreateTeam(values);
          setCreatingTeam(false);
        }}
      />
    );
  if (postingAvailability)
    return (
      <PostAvailabilityFlow
        close={() => setPostingAvailability(false)}
        team={team}
        onPublish={onPublishAvailability}
        matches={matches}
      />
    );
  if (finder)
    return (
      <FriendlyFinder
        close={() => setFinder(false)}
        teams={visibleTeams}
        ownTeam={team}
        challenges={challenges}
        matches={matches}
        availabilityPosts={availabilityPosts}
        onChallenge={(team) => {
          setFinder(false);
          setChallengeTeam(team);
        }}
      />
    );
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false}>
        {statsOnly ? (
          <View style={s.subHeader}>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Back to More"
            >
              <Ionicons name="arrow-back" size={23} color={C.ink} />
            </Pressable>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <AppText style={s.headerTitle}>Stats</AppText>
            </View>
          </View>
        ) : null}
        {!statsOnly && fullView ? (
          <View style={s.subHeader}>
            <Pressable
              onPress={() => setFullView(null)}
              accessibilityRole="button"
              accessibilityLabel="Back to Teams"
              hitSlop={12}
            >
              <Ionicons name="arrow-back" size={25} />
            </Pressable>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <AppText style={s.headerTitle}>
                {fullView === "Online"
                  ? "Online now"
                  : fullView === "Nearby"
                    ? "Nearby teams"
                    : fullView}
              </AppText>
            </View>
          </View>
        ) : null}
        {!statsOnly && !fullView ? (
          <>
            <View style={s.subHeader}>
              {close ? (
                <Pressable onPress={close} accessibilityLabel="Back">
                  <Ionicons name="arrow-back" size={23} />
                </Pressable>
              ) : (
                <Image
                  source={require("./assets/grassroots-mark.png")}
                  style={s.brandMark}
                  accessibilityLabel="Grassroots"
                />
              )}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText style={s.headerTitle}>Grassroots</AppText>
              </View>
            </View>
            <View style={s.teamsHero}>
              <AppText style={s.teamsHeroTitle}>Find your next game.</AppText>
              <MotionPressable
                onPress={() => setFinder(true)}
                style={s.teamsHeroCta}
                accessibilityRole="button"
              >
                <Ionicons name="football-outline" size={22} color={C.redDark} />
                <AppText style={s.teamsHeroCtaText}>Find a friendly</AppText>
              </MotionPressable>
              <MotionPressable
                onPress={() => setPostingAvailability(true)}
                style={s.teamsHeroSecondary}
                accessibilityRole="button"
              >
                <Ionicons name="calendar-outline" size={20} color={C.white} />
                <AppText style={s.teamsHeroSecondaryText}>
                  Post availability
                </AppText>
              </MotionPressable>
            </View>
            {onlineTeams.length ? (
              <TeamsPreviewSection
                title="Online now"
                live
                count={onlineTeams.length}
                onViewAll={() => openFull("Online")}
              >
                {onlineTeams.slice(0, 3).map((item) => (
                  <TeamMiniRow
                    key={item.id}
                    item={item}
                    online
                    status={challengeStatus(item)}
                    onChallenge={() => setChallengeTeam(item)}
                  />
                ))}
              </TeamsPreviewSection>
            ) : null}
            <TeamsPreviewSection
              title="Nearby teams"
              count={visibleTeams.length}
              onViewAll={() => openFull("Nearby")}
            >
              {visibleTeams.length ? (
                visibleTeams.slice(0, 3).map((item) => (
                  <TeamMiniRow
                    key={item.id}
                    item={item}
                    online={teamIsOnline(item)}
                    status={challengeStatus(item)}
                    onChallenge={() => setChallengeTeam(item)}
                  />
                ))
              ) : (
                <AppText style={s.body}>No other teams yet.</AppText>
              )}
            </TeamsPreviewSection>
            <TeamsPreviewSection
              title="Rankings"
              onViewAll={() => openFull("Rankings")}
            >
              {standingsTeams.length ? (
                standingsTeams.slice(0, 5).map((candidate, index) => (
                  <View key={candidate.id} style={s.teamsRankRow}>
                    <AppText style={s.teamsRankPos}>{index + 1}</AppText>
                    <AppText style={[s.team, { flex: 1 }]} numberOfLines={1}>
                      {candidate.name}
                    </AppText>
                    <AppText style={s.teamsRankPts}>
                      {teamStatsForPeriod(candidate, matches, "All time")
                        .points || 0}{" "}
                      pts
                    </AppText>
                  </View>
                ))
              ) : (
                <AppText style={s.body}>
                  Rankings start after the first result.
                </AppText>
              )}
            </TeamsPreviewSection>
            {team ? (
              <TeamsPreviewSection
                title="My team"
                viewLabel="Open"
                onViewAll={() => openFull("My team")}
              >
                <View style={s.teamDiscoveryProfile}>
                  <CrestPreview
                    shape={team.crest?.shape || 0}
                    color={team.crest?.color || C.red}
                    label={team.crest?.label || initials(team.name)}
                    small
                  />
                  <View style={{ flex: 1 }}>
                    <AppText style={s.team}>{team.name}</AppText>
                    <AppText style={s.meta}>
                      {team.stats?.matches ?? 0} matches ·{" "}
                      {team.stats?.wins ?? 0} wins
                    </AppText>
                  </View>
                </View>
              </TeamsPreviewSection>
            ) : null}
          </>
        ) : null}
        {statsOnly || fullView ? (
        <View style={s.content}>
          {tab === "Nearby" && (
            <>
              {(fullView === "Online" ? onlineTeams : visibleTeams).map((item) => {
                const availability = availabilityPosts.find(
                  (post) => post.teamId === item.id,
                );
                const request = challenges.find(
                  (challenge) =>
                    ["pending", "negotiating", "accepted"].includes(
                      challenge.status,
                    ) &&
                    [
                      challenge.senderTeamId,
                      challenge.recipientTeamId,
                    ].includes(team?.id) &&
                    [
                      challenge.senderTeamId,
                      challenge.recipientTeamId,
                    ].includes(item.id),
                );
                const incoming = request?.recipientTeamId === team?.id;
                const conflictingMatch = availability
                  ? matches.find(
                      (match) =>
                        [
                          "confirmed",
                          "result_pending",
                          "result_disputed",
                        ].includes(match.status) &&
                        match.participantTeamIds?.includes(item.id) &&
                        match.matchDate === availability.date &&
                        match.kickoff === availability.time,
                    )
                  : null;
                const opponentName = conflictingMatch
                  ? conflictingMatch.homeTeamId === item.id
                    ? conflictingMatch.awayTeamName
                    : conflictingMatch.homeTeamName
                  : "";
                return (
                  <View style={s.teamDiscoveryRow} key={item.name}>
                    <View style={s.teamDiscoveryProfile}>
                      <CrestPreview
                        shape={item.crest?.shape || 0}
                        color={item.crest?.color || C.redDark}
                        label={item.crest?.label || initials(item.name)}
                        small
                      />
                      <View style={{ flex: 1 }}>
                        <AppText style={s.team}>{item.name}</AppText>
                        {teamIsOnline(item) ? <OnlineBadge /> : null}
                        <AppText style={s.meta}>
                          {item.area || "Area not added"} ·{" "}
                          {footballCategory(item)} · {item.stats?.players ?? 0}{" "}
                          players
                        </AppText>
                        {conflictingMatch ? (
                          <View style={s.teamTrustLine}>
                            <Ionicons
                              name="close-circle"
                              size={12}
                              color={C.red}
                            />
                            <AppText
                              style={[s.teamTrustText, { color: C.red }]}
                            >
                              Unavailable · playing {opponentName}
                            </AppText>
                          </View>
                        ) : availability ? (
                          <View style={s.teamTrustLine}>
                            <Ionicons
                              name="calendar-outline"
                              size={12}
                              color={C.green}
                            />
                            <AppText style={s.teamTrustText}>
                              Available{" "}
                              {availability.date
                                ? formatStoredDate(availability.date)
                                : availability.days?.join(" and ")}{" "}
                              · {availability.time}
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <Pressable
                      disabled={Boolean(request || conflictingMatch)}
                      style={[
                        s.challengeButton,
                        (request || conflictingMatch) && s.buttonDisabled,
                      ]}
                      onPress={() => setChallengeTeam(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Challenge ${item.name}`}
                    >
                      <AppText style={s.buttonText}>
                        {incoming
                          ? "Received"
                          : conflictingMatch
                            ? "Unavailable"
                            : request
                              ? "Sent"
                              : "Challenge"}
                      </AppText>
                    </Pressable>
                  </View>
                );
              })}
              {!visibleTeams.length ? (
                <View style={s.emptyState}>
                  <Ionicons name="search-outline" size={30} color={C.muted} />
                  <AppText style={s.team}>No other teams yet</AppText>
                  <AppText style={s.body}>
                    Teams created by other coaches will appear here.
                  </AppText>
                </View>
              ) : null}
            </>
          )}
          {tab === "Rankings" && (
            <>
                            <AppText style={s.statsFilterLabel}>CATEGORY</AppText>
              <StatsChoiceControl
                options={["All categories", ...FOOTBALL_CATEGORIES]}
                value={categoryFilter}
                onChange={setCategoryFilter}
              />
              {standingsTeams.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View>
                    <StandingsHeader />
                    {standingsTeams.map((candidate, index) => (
                      <View key={candidate.id}>
                        <StandingsRow
                          position={index + 1}
                          team={candidate}
                          stats={teamStatsForPeriod(
                            candidate,
                            matches,
                            "All time",
                          )}
                        />
                      </View>
                    ))}
                  </View>
                </ScrollView>
              ) : (
                <View style={s.emptyState}>
                  <Ionicons name="podium-outline" size={30} color={C.muted} />
                  <AppText style={s.team}>No rankings yet</AppText>
                  <AppText style={s.body}>
                    The table starts after a result is confirmed.
                  </AppText>
                </View>
              )}
            </>
          )}
          {tab === "Stats" && (
            <>
              <StatsChoiceControl
                options={["Teams", "Players"]}
                value={statsLevel}
                onChange={(level) => {
                  setStatsLevel(level);
                  setRankingTeam(null);
                }}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={s.statsMetricRow}>
                  {(statsLevel === "Teams"
                    ? ["Ranking", "Goals", "Cards", "Trophies", "Fastest to 100"]
                    : ["Goals", "Assists", "Appearances", "Minutes", "Cards"]
                  ).map((metric) => {
                    const active =
                      (statsLevel === "Teams" ? teamMetric : playerMetric) ===
                      metric;
                    return (
                      <Pressable
                        key={metric}
                        onPress={() => {
                          if (statsLevel === "Teams") setTeamMetric(metric);
                          else setPlayerMetric(metric);
                          setRankingTeam(null);
                        }}
                        style={[s.formChoice, active && s.formChoiceActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <AppText
                          style={[
                            s.formChoiceText,
                            active && s.formChoiceTextActive,
                          ]}
                        >
                          {metric === "Ranking" ? "Points" : metric}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
              <Pressable
                onPress={() => setShowStatsFilters((open) => !open)}
                style={s.statsFilterToggle}
                accessibilityRole="button"
                accessibilityState={{ expanded: showStatsFilters }}
              >
                <Ionicons name="options-outline" size={20} color={C.red} />
                <AppText style={[s.statsFilterSummary, { flex: 1 }]} numberOfLines={1}>
                  {[
                    rankingPeriod,
                    statsLevel === "Teams" ? categoryFilter : null,
                    regionFilter,
                    ageFilter,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </AppText>
                <AppText style={s.teamsViewAllText}>
                  {showStatsFilters ? "Done" : "Filters"}
                </AppText>
              </Pressable>
              {showStatsFilters ? (
                <View style={s.statsFilterPanel}>
                  <AppText style={s.statsFilterLabel}>WHEN</AppText>
                  <StatsPeriodControl
                    value={rankingPeriod}
                    onChange={(period) => {
                      setRankingPeriod(period);
                      setRankingTeam(null);
                    }}
                  />
                  {statsLevel === "Teams" ? (
                    <>
                      <AppText style={s.statsFilterLabel}>CATEGORY</AppText>
                      <StatsChoiceControl
                        options={["All categories", ...FOOTBALL_CATEGORIES]}
                        value={categoryFilter}
                        onChange={(category) => {
                          setCategoryFilter(category);
                          setRankingTeam(null);
                        }}
                      />
                    </>
                  ) : null}
                  <AppText style={s.statsFilterLabel}>REGION</AppText>
                  <StatsChoiceControl
                    options={regionOptions}
                    value={regionFilter}
                    onChange={(region) => {
                      setRegionFilter(region);
                      setRankingTeam(null);
                    }}
                  />
                  <AppText style={s.statsFilterLabel}>AGE GROUP</AppText>
                  <StatsChoiceControl
                    options={ageOptions}
                    value={ageFilter}
                    onChange={(age) => {
                      setAgeFilter(age);
                      setRankingTeam(null);
                    }}
                  />
                </View>
              ) : null}
              {statsLevel === "Teams" && rankingTeam ? (
                <>
                  <Pressable
                    style={s.outlineButton}
                    onPress={() => setRankingTeam(null)}
                  >
                    <Ionicons name="arrow-back" size={18} color={C.red} />
                    <AppText style={s.buttonText}>All team stats</AppText>
                  </Pressable>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={s.optionWrap}>
                      {rankingBuckets.map(([label]) => (
                        <Pressable
                          key={label}
                          onPress={() => setRankingFilter(label)}
                          style={[
                            s.formChoice,
                            rankingFilter === label && s.formChoiceActive,
                          ]}
                        >
                          <AppText
                            style={[
                              s.formChoiceText,
                              rankingFilter === label && s.formChoiceTextActive,
                            ]}
                          >
                            {label}
                          </AppText>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                  <StandingsRow
                    position={
                      rankingTeams.findIndex(
                        (item) => item.id === rankingTeam.id,
                      ) + 1
                    }
                    team={rankingTeam}
                    stats={rankingStatsFor(rankingTeam)}
                    detailed
                  />
                  <PublicTeamStatsProfile
                    team={rankingTeam}
                    matches={matches}
                    leagues={leagues}
                    period={rankingPeriod}
                  />
                </>
              ) : (
                <>
                  {statsLevel === "Players" ? (
                    rankedPlayers.map(({ profile, stats }, index) => {
                      const metricValue =
                        playerMetric === "Cards"
                          ? `${stats.yellowCards} yellow · ${stats.redCards} red`
                          : `${
                              stats[
                                {
                                  Goals: "goals",
                                  Assists: "assists",
                                  Appearances: "appearances",
                                  Minutes: "minutes",
                                }[playerMetric] || "goals"
                              ] || 0
                            } ${playerMetric.toLowerCase()}`;
                      return (
                        <View style={s.publicStatsLeaderRow} key={profile.id}>
                          <AppText style={s.publicStatsPosition}>
                            {index + 1}
                          </AppText>
                          <View style={s.playerAvatar}>
                            <AppText style={s.playerAvatarText}>
                              {initials(profile.name)}
                            </AppText>
                          </View>
                          <View style={{ flex: 1 }}>
                            <AppText style={s.team}>{profile.name}</AppText>
                            <AppText style={s.body}>
                              {profile.teamName || profile.club || "Unattached"}{" "}
                              · {profile.position || "Player"}
                            </AppText>
                          </View>
                          <AppText style={s.publicStatsValue}>
                            {metricValue}
                          </AppText>
                        </View>
                      );
                    })
                  ) : teamMetric === "Ranking" ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator>
                      <View>
                        <StandingsHeader />
                        {rankingTeams.map((candidate, index) => (
                          <Pressable
                            key={candidate.id}
                            onPress={() => {
                              setRankingFilter("Overall");
                              setRankingTeam(candidate);
                            }}
                          >
                            <StandingsRow
                              position={index + 1}
                              team={candidate}
                              stats={teamStatsForPeriod(
                                candidate,
                                matches,
                                rankingPeriod,
                              )}
                            />
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>
                  ) : (
                    rankingTeams.map((candidate, index) => (
                      <Pressable
                        style={s.publicStatsLeaderRow}
                        key={candidate.id}
                        onPress={() => {
                          setRankingFilter("Overall");
                          setRankingTeam(candidate);
                        }}
                      >
                        <AppText style={s.publicStatsPosition}>
                          {index + 1}
                        </AppText>
                        <CrestPreview
                          shape={candidate.crest?.shape || 0}
                          color={candidate.crest?.color || C.redDark}
                          label={
                            candidate.crest?.label || initials(candidate.name)
                          }
                          small
                        />
                        <View style={{ flex: 1 }}>
                          <AppText style={s.team}>{candidate.name}</AppText>
                          <AppText style={s.body}>
                            {candidate.area || "Region not added"} ·{" "}
                            {candidate.ageGroup || "Age not added"}
                          </AppText>
                        </View>
                        <AppText style={s.publicStatsValue}>
                          {teamMetricDisplay(candidate)}
                        </AppText>
                      </Pressable>
                    ))
                  )}
                </>
              )}
              {statsLevel === "Teams" && !rankingTeams.length ? (
                <View style={s.emptyState}>
                  <Ionicons name="podium-outline" size={30} color={C.muted} />
                  <AppText style={s.team}>No team statistics yet</AppText>
                  <AppText style={s.body}>
                    Verified match records will appear here.
                  </AppText>
                </View>
              ) : null}
              {statsLevel === "Players" && !rankedPlayers.length ? (
                <View style={s.emptyState}>
                  <Ionicons name="people-outline" size={30} color={C.muted} />
                  <AppText style={s.team}>No player statistics yet</AppText>
                  <AppText style={s.body}>
                    Verified player match records will appear here.
                  </AppText>
                </View>
              ) : null}
            </>
          )}
          {tab === "My team" && !team ? (
            <View style={s.emptyState}>
              <Ionicons name="shield-outline" size={30} color={C.muted} />
              <AppText style={s.team}>No team created</AppText>
              <AppText style={s.body}>
                Start with your real team name, area, crest and kit.
              </AppText>
              <Pressable
                onPress={() => setCreatingTeam(true)}
                style={s.saveLineupButton}
              >
                <AppText style={s.saveLineupText}>CREATE YOUR TEAM</AppText>
              </Pressable>
            </View>
          ) : null}
          {tab === "My team" && team ? (
            <>
              <View style={s.teamPanel}>
                <CrestPreview
                  shape={team.crest?.shape || 0}
                  color={team.crest?.color || C.red}
                  label={team.crest?.label || initials(team.name)}
                  small
                />
                <View style={{ flex: 1 }}>
                  <Label>YOUR TEAM</Label>
                  <AppText style={s.h2White}>{team.name}</AppText>
                  <AppText style={[s.meta, { color: "#CAD2E4" }]}>
                    {team.area || "No home area added"}
                  </AppText>
                </View>
              </View>
              <View style={s.playerMetricRow}>
                {[
                  [team.stats?.players ?? 0, "PLAYERS"],
                  [team.stats?.matches ?? 0, "MATCHES"],
                  [team.stats?.wins ?? 0, "WINS"],
                  [team.stats?.points ?? 0, "POINTS"],
                ].map(([value, label]) => (
                  <View key={label} style={s.playerMetric}>
                    <AppText style={s.playerMetricValue}>{value}</AppText>
                    <AppText style={s.playerMetricLabel}>{label}</AppText>
                  </View>
                ))}
              </View>
              {[
                ["Home ground", team.ground?.name || "Not added"],
                ["Coach", team.coachName || "Not added"],
                ["Sponsor", team.sponsor || "Not added"],
              ].map(([label, value]) => (
                <View key={label} style={s.settingRow}>
                  <AppText style={s.meta}>{label.toUpperCase()}</AppText>
                  <AppText style={s.team}>{value}</AppText>
                </View>
              ))}
            </>
          ) : null}
        </View>
        ) : null}
      </ScrollView>
    </>
  );
}
function CreateLeagueScreen({
  close,
  onCreateLeague,
  publicProfiles = [],
  team,
}) {
  useBackLayer(close);
  const draftKey = "league";
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [name, setName] = useDraftState(draftKey, "name", "");
  const [competitionCategory] = useState(footballCategory(team));
  const [competitionType, setCompetitionType] = useDraftState(draftKey, "competitionType", "Round robin");
  const [fixtureCycle, setFixtureCycle] = useDraftState(draftKey, "fixtureCycle", "Play once");
  const [format, setFormat] = useDraftState(draftKey, "format", "11 a side");
  const [startDate, setStartDate] = useDraftState(draftKey, "startDate", "");
  const [kickoffStart, setKickoffStart] = useDraftState(draftKey, "kickoffStart", "15:00");
  const [schedulePace, setSchedulePace] = useDraftState(draftKey, "schedulePace", "Every 7 days");
  const [customScheduleDays, setCustomScheduleDays] = useDraftState(draftKey, "customScheduleDays", "");
  const [baseVenue, setBaseVenue] = useDraftState(draftKey, "baseVenue", "");
  const [venueCount, setVenueCount] = useDraftState(draftKey, "venueCount", "1");
  const [matchDuration, setMatchDuration] = useDraftState(draftKey, "matchDuration", "60");
  const [minimumRest, setMinimumRest] = useDraftState(draftKey, "minimumRest", "30");
  const [visibility, setVisibility] = useDraftState(draftKey, "visibility", "Public");
  const [maxTeams, setMaxTeams] = useDraftState(draftKey, "maxTeams", "12");
  const [joiningFee, setJoiningFee] = useDraftState(draftKey, "joiningFee", "");
  const [sponsor, setSponsor] = useDraftState(draftKey, "sponsor", "");
  const [maxSponsors, setMaxSponsors] = useDraftState(draftKey, "maxSponsors", "3");
  const [preferAppCreators, setPreferAppCreators] = useDraftState(draftKey, "preferAppCreators", true);
  const [rulesPreset, setRulesPreset] = useDraftState(draftKey, "rulesPreset", "Community standard");
  const [rules, setRules] = useDraftState(draftKey, "rules", "");
  const [invite, setInvite] = useState("");
  const [invited, setInvited] = useDraftState(draftKey, "invited", []);
  const [awards, setAwards] = useDraftState(draftKey, "awards", [
    { id: "champions", label: "Champions", amount: "" },
    { id: "runners-up", label: "Runners up", amount: "" },
    {
      id: "player-of-tournament",
      label: "Player of the tournament",
      amount: "",
    },
  ]);
  const [saving, setSaving] = useState(false);
  const inviteResults = invite.trim()
    ? publicProfiles
        .filter(
          (profile) =>
            profile.role === "Coach" &&
            !invited.some((item) => item.ownerId === profile.ownerId) &&
            `${profile.name || ""} ${profile.area || ""}`
              .toLowerCase()
              .includes(invite.trim().toLowerCase()),
        )
        .slice(0, 6)
    : [];
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 34 }}
    >
      <View style={s.subHeader}>
        <Pressable onPress={close} accessibilityLabel="Back to competitions">
          <Ionicons name="close" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>CREATE COMPETITION</AppText>
          <AppText style={s.headerSub}>FORMAT, ACCESS, MONEY AND RULES</AppText>
        </View>
      </View>
      <View style={s.formIntro}>
        <AppText style={s.screenTitle}>Build the whole competition</AppText>
        <AppText style={s.body}>
          Choose how teams enter, how games run and where every award goes.
        </AppText>
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Identity and format</AppText>
        <AppText style={s.formLabel}>Competition name</AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          style={s.formInput}
          placeholder="Competition name"
          placeholderTextColor={C.muted}
        />
        <View style={s.competitionCategoryCard}>
          <View style={s.statsScopeIcon}>
            <Ionicons name="people-outline" size={21} color={C.red} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={s.team}>{competitionCategory} competition</AppText>
            <AppText style={s.body}>
              Matches your active team. Only teams in this category can join.
            </AppText>
          </View>
        </View>
        <ProfileChoiceGroup
          label="Competition type"
          options={[
            "Round robin",
            "Knockout",
            "Community Shield",
            "One day tournament",
            "Two day tournament",
            "World Cup format",
          ]}
          value={competitionType}
          onChange={(value) => {
            setCompetitionType(value);
            if (value === "Community Shield") setMaxTeams("2");
            if (
              ["One day tournament", "Two day tournament"].includes(value) &&
              kickoffStart === "15:00"
            )
              setKickoffStart("09:00");
          }}
        />
        <ProfileChoiceGroup
          label="Football format"
          options={["11 a side", "7 a side", "5 a side"]}
          value={format}
          onChange={setFormat}
        />
        {competitionType === "Round robin" ? (
          <>
            <ProfileChoiceGroup
              label="League fixtures"
              options={["Play once", "Home and away"]}
              value={fixtureCycle}
              onChange={setFixtureCycle}
            />
            <AppText style={s.formHelp}>
              {fixtureCycle === "Home and away"
                ? "Each pair meets twice, with one match hosted by each team."
                : "Each pair meets once, with the home team assigned in the fixture plan."}
            </AppText>
          </>
        ) : null}
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Match calendar</AppText>
        <AppText style={s.formLabel}>First match date</AppText>
        <DateField
          value={startDate}
          onChange={setStartDate}
          minimumDate={new Date()}
          accessibilityLabel="Choose the first competition date"
        />
        <AppText style={s.formLabel}>First kickoff</AppText>
        <TextInput
          value={kickoffStart}
          onChangeText={setKickoffStart}
          keyboardType="numbers-and-punctuation"
          style={s.formInput}
          placeholder="15:00"
          placeholderTextColor={C.muted}
        />
        {!["One day tournament", "Two day tournament"].includes(
          competitionType,
        ) ? (
          <ProfileChoiceGroup
            label="Matchday spacing"
            options={[
              "Every day",
              "Every 2 days",
              "Every 3 days",
              "Every 7 days",
              "Every 14 days",
              "Custom",
            ]}
            value={schedulePace}
            onChange={setSchedulePace}
          />
        ) : null}
        {schedulePace === "Custom" &&
        !["One day tournament", "Two day tournament"].includes(
          competitionType,
        ) ? (
          <>
            <AppText style={s.formLabel}>Days between matchdays</AppText>
            <TextInput
              value={customScheduleDays}
              onChangeText={(value) =>
                setCustomScheduleDays(numbersOnly(value))
              }
              keyboardType="number-pad"
              style={s.formInput}
              placeholder="For example 5"
              placeholderTextColor={C.muted}
            />
          </>
        ) : null}
        <AppText style={s.formLabel}>Main venue or directions</AppText>
        <TextInput
          value={baseVenue}
          onChangeText={setBaseVenue}
          style={s.formInput}
          placeholder="Optional · home ground is used when blank"
          placeholderTextColor={C.muted}
        />
        {["One day tournament", "Two day tournament"].includes(
          competitionType,
        ) ? (
          <>
            <AppText style={s.formLabel}>Pitches available</AppText>
            <TextInput
              value={venueCount}
              onChangeText={(value) => setVenueCount(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.formInput}
              placeholder="1"
              placeholderTextColor={C.muted}
            />
            <AppText style={s.formLabel}>Minutes per match</AppText>
            <TextInput
              value={matchDuration}
              onChangeText={(value) => setMatchDuration(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.formInput}
              placeholder="60"
              placeholderTextColor={C.muted}
            />
            <AppText style={s.formLabel}>Minimum rest between games</AppText>
            <TextInput
              value={minimumRest}
              onChangeText={(value) => setMinimumRest(numbersOnly(value))}
              keyboardType="number-pad"
              style={s.formInput}
              placeholder="30"
              placeholderTextColor={C.muted}
            />
          </>
        ) : null}
        <View style={s.profilePrivacyNote}>
          <Ionicons name="calendar-outline" size={21} color={C.red} />
          <AppText style={[s.body, { flex: 1 }]}>
            {competitionType === "One day tournament"
              ? "Games share this date and receive staggered kickoff times."
              : competitionType === "Two day tournament"
                ? "Group games begin here and progression can continue the next day."
                : "Known fixtures are added to Upcoming automatically. Both teams must approve any later time change."}
          </AppText>
        </View>
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Who can join</AppText>
        <ProfileChoiceGroup
          label="Access"
          options={["Public", "Private"]}
          value={visibility}
          onChange={setVisibility}
        />
        <AppText style={s.formHelp}>
          {visibility === "Private"
            ? "Only invited teams can join."
            : "Any team can join until the competition is full."}
        </AppText>
        <AppText style={s.formLabel}>Maximum teams</AppText>
        <TextInput
          value={maxTeams}
          onChangeText={(value) => setMaxTeams(numbersOnly(value))}
          keyboardType="number-pad"
          style={s.formInput}
          placeholder="12"
          placeholderTextColor={C.muted}
        />
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Entry fee and awards</AppText>
        <AppText style={s.formLabel}>Joining fee per team</AppText>
        <View style={s.moneyInput}>
          <AppText style={s.moneyPrefix}>$</AppText>
          <TextInput
            value={joiningFee}
            onChangeText={(value) => setJoiningFee(numbersOnly(value))}
            keyboardType="number-pad"
            style={s.moneyTextInput}
          />
        </View>
        {awards.map((award, index) => (
          <View style={s.moneyRow} key={award.id}>
            <TextInput
              value={award.label}
              onChangeText={(label) =>
                setAwards((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, label } : item,
                  ),
                )
              }
              style={[s.formInput, { flex: 1 }]}
              placeholder="Award name"
              placeholderTextColor={C.muted}
            />
            <View style={[s.moneyInput, { flex: 1 }]}>
              <AppText style={s.moneyPrefix}>$</AppText>
              <TextInput
                value={award.amount}
                onChangeText={(amount) =>
                  setAwards((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index
                        ? { ...item, amount: numbersOnly(amount) }
                        : item,
                    ),
                  )
                }
                keyboardType="number-pad"
                style={s.moneyTextInput}
              />
            </View>
            {awards.length > 1 ? (
              <Pressable
                onPress={() =>
                  setAwards((current) =>
                    current.filter((item) => item.id !== award.id),
                  )
                }
              >
                <Ionicons name="close-circle" size={22} color={C.muted} />
              </Pressable>
            ) : null}
          </View>
        ))}
        <Pressable
          style={s.outlineButton}
          onPress={() =>
            setAwards((current) => [
              ...current,
              { id: `${Date.now()}`, label: "", amount: "" },
            ])
          }
        >
          <Ionicons name="add" size={18} color={C.red} />
          <AppText style={s.buttonText}>ADD AWARD</AppText>
        </Pressable>
        <AppText style={s.formLabel}>Title sponsor</AppText>
        <TextInput
          value={sponsor}
          onChangeText={setSponsor}
          style={s.formInput}
          placeholder="Optional"
          placeholderTextColor={C.muted}
        />
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Rules</AppText>
        <ProfileChoiceGroup
          label="Preset"
          options={[
            "Community standard",
            "Youth safeguarding",
            "Knockout standard",
            "Custom",
          ]}
          value={rulesPreset}
          onChange={setRulesPreset}
        />
        <AppText style={s.formLabel}>Extra rules</AppText>
        <TextInput
          value={rules}
          onChangeText={setRules}
          multiline
          style={[s.formInput, { minHeight: 100, textAlignVertical: "top" }]}
          placeholder="Eligibility, cards, tie breakers and match length"
          placeholderTextColor={C.muted}
        />
      </View>
      <View style={s.formSection}>
        <AppText style={s.formSectionTitle}>Invite teams</AppText>
        <TextInput
          value={invite}
          onChangeText={setInvite}
          style={s.formInput}
          placeholder="Start typing a coach or area"
          placeholderTextColor={C.muted}
        />
        {inviteResults.map((profile) => (
          <Pressable
            key={profile.id}
            style={s.playerDirectoryRow}
            onPress={() => {
              setInvited((current) => [
                ...current,
                {
                  id: profile.id,
                  ownerId: profile.ownerId,
                  name: profile.name,
                  area: profile.area || "",
                },
              ]);
              setInvite("");
            }}
          >
            <View style={s.playerAvatar}>
              <AppText style={s.playerAvatarText}>
                {initials(profile.name)}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.team}>{profile.name}</AppText>
              <AppText style={s.meta}>
                {profile.area || "Area not added"} · Coach
              </AppText>
            </View>
            <Ionicons name="add-circle" size={21} color={C.red} />
          </Pressable>
        ))}
        {invite.trim() && !inviteResults.length ? (
          <AppText style={s.formHelp}>No matching in app coach found.</AppText>
        ) : null}
        {invited.map((profile) => (
          <View style={s.invitedRow} key={profile.ownerId}>
            <View style={{ flex: 1 }}>
              <AppText style={s.team}>{profile.name}</AppText>
              <AppText style={s.meta}>
                {profile.area || "Coach invited"}
              </AppText>
            </View>
            <Pressable
              onPress={() =>
                setInvited((current) =>
                  current.filter((item) => item.ownerId !== profile.ownerId),
                )
              }
            >
              <Ionicons name="close-circle" size={21} color={C.muted} />
            </Pressable>
          </View>
        ))}
      </View>
      <View style={s.formFooter}>
        <Pressable
          disabled={
            saving ||
            !name.trim() ||
            !Number(maxTeams) ||
            !startDate ||
            !validClockTime(kickoffStart)
          }
          style={[
            s.saveLineupButton,
            (saving ||
              !name.trim() ||
              !Number(maxTeams) ||
              !startDate ||
              !validClockTime(kickoffStart)) &&
              s.buttonDisabled,
          ]}
          onPress={async () => {
            setSaving(true);
            try {
              await onCreateLeague({
                name: name.trim(),
                competitionCategory,
                competitionType,
                fixtureCycle,
                format,
                startDate,
                kickoffStart,
                schedulePaceDays:
                  schedulePace === "Custom"
                    ? Math.max(1, Number(customScheduleDays || 1))
                    : Number(schedulePace.match(/\d+/)?.[0] || 1),
                baseVenue: baseVenue.trim(),
                venueCount: Math.max(1, Number(venueCount || 1)),
                matchDurationMinutes: Math.max(10, Number(matchDuration || 60)),
                minimumRestMinutes: Math.max(0, Number(minimumRest || 0)),
                visibility: visibility.toLowerCase(),
                maxTeams: Number(maxTeams),
                joiningFee: Number(joiningFee || 0),
                sponsor: sponsor.trim(),
                maxSponsors: Number(maxSponsors || 0),
                preferAppCreators,
                rulesPreset,
                rules: rules.trim(),
                awards: awards
                  .filter((award) => award.label.trim())
                  .map((award) => ({
                    ...award,
                    label: award.label.trim(),
                    amount: Number(award.amount || 0),
                  })),
                invited,
                invitedUserIds: invited.map((item) => item.ownerId),
              });
              clearDraft(draftKey);
      Alert.alert("Competition created", `${name.trim()} is ready.`);
              close();
            } catch (error) {
              showActionError(
                "The competition was not created.",
                plainError(error) || "The competition details could not be saved.",
                "Check the required details and connection, then create it again.",
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          <Ionicons name="trophy-outline" color="white" size={18} />
          <AppText style={s.saveLineupText}>
            {saving ? "CREATING" : "CREATE COMPETITION"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const crestShapes = [
  {
    name: "Shield",
    icon: "flash",
    style: {
      borderRadius: 8,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
  },
  { name: "Round", icon: "football", style: { borderRadius: 30 } },
  { name: "Oval", icon: "star", style: { borderRadius: 28, width: 48 } },
  { name: "Square", icon: "diamond", style: { borderRadius: 4 } },
  {
    name: "Banner",
    icon: "flame",
    style: {
      borderRadius: 5,
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 16,
    },
  },
  { name: "Crown", icon: "ribbon", style: { borderRadius: 12 } },
  {
    name: "Classic",
    icon: "trophy",
    style: {
      borderRadius: 7,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
  },
  {
    name: "Roundel",
    icon: "planet",
    style: { borderRadius: 32, borderWidth: 4 },
  },
  { name: "Academy", icon: "school", style: { borderRadius: 18, width: 52 } },
  {
    name: "Heritage",
    icon: "leaf",
    style: { borderRadius: 6, transform: [{ rotate: "3deg" }] },
  },
];

function CrestPreview({
  shape = 0,
  color = C.redDark,
  label = "AS",
  small = false,
}) {
  const crest = crestShapes[shape] || crestShapes[0];
  const { sport } = useContext(SportContext) || {};
  // a basketball team does not wear a football
  const ownBall = sport && sport !== "football" && /football/.test(crest.icon);
  return (
    <View
      style={[
        s.crestPreview,
        small && s.crestPreviewSmall,
        crest.style,
        { backgroundColor: color },
      ]}
    >
      <View style={s.crestBand} />
      {ownBall ? (
        <SportIcon sport={sport} size={small ? 17 : 26} color="white" />
      ) : (
        <Ionicons name={crest.icon} size={small ? 17 : 26} color="white" />
      )}
      {label ? (
        <AppText style={[s.crestPreviewText, small && s.crestPreviewTextSmall]}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

function JerseyArt({ kit, size = "large", sponsor = "", crestLabel = "" }) {
  const configured = Boolean(kit);
  const primary = kit?.primary || "#E8E4EC";
  const accent = kit?.accent || "#BEB7C6";
  const pattern = kit?.pattern || "Blank";
  const width = size === "small" ? 76 : 150;
  const height = size === "small" ? 78 : 154;
  const shirtPath =
    "M48 20 L64 12 Q80 24 96 12 L112 20 L146 38 L132 69 L112 58 L108 132 Q80 143 52 132 L48 58 L28 69 L14 38 Z";
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox="0 0 160 160">
        <Defs>
          <ClipPath id="shirtClip">
            <Path d={shirtPath} />
          </ClipPath>
          <LinearGradient id="fabricLight" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#000" stopOpacity="0.28" />
            <Stop offset="0.22" stopColor="#fff" stopOpacity="0.12" />
            <Stop offset="0.5" stopColor="#fff" stopOpacity="0.03" />
            <Stop offset="0.78" stopColor="#000" stopOpacity="0.09" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.38" />
          </LinearGradient>
          <LinearGradient id="collarLight" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </LinearGradient>
        </Defs>
        <Ellipse
          cx="80"
          cy="150"
          rx="48"
          ry="6"
          fill="#17131D"
          opacity="0.18"
        />
        <G clipPath="url(#shirtClip)">
          <Rect width="160" height="145" fill={primary} />
          {configured && pattern === "Stripes"
            ? [20, 52, 84, 116].map((x) => (
                <Rect
                  key={x}
                  x={x}
                  y="0"
                  width="16"
                  height="145"
                  fill={accent}
                />
              ))
            : null}
          {configured && pattern === "Hoops"
            ? [38, 70, 102].map((y) => (
                <Rect
                  key={y}
                  x="0"
                  y={y}
                  width="160"
                  height="14"
                  fill={accent}
                />
              ))
            : null}
          {configured && pattern === "Sash" ? (
            <Path d="M28 3 L55 3 L132 145 L105 145 Z" fill={accent} />
          ) : null}
          <Rect width="160" height="145" fill="url(#fabricLight)" />
          {[56, 64, 72, 80, 88, 96, 104].map((x) => (
            <Path
              key={x}
              d={`M${x} 26 Q${x - 3} 76 ${x} 132`}
              stroke="#fff"
              strokeOpacity="0.055"
              strokeWidth="1"
              fill="none"
            />
          ))}
        </G>
        <Path
          d={shirtPath}
          fill="none"
          stroke="#17131D"
          strokeOpacity="0.36"
          strokeWidth="1.5"
        />
        <Path
          d="M63 13 Q80 38 97 13 Q91 31 80 33 Q69 31 63 13Z"
          fill={accent}
        />
        <Path
          d="M63 13 Q80 38 97 13"
          fill="none"
          stroke="url(#collarLight)"
          strokeWidth="5"
        />
        <Path
          d="M48 57 Q80 67 112 57"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.12"
        />
        {configured && crestLabel ? (
          <>
            <Ellipse cx="62" cy="52" rx="8" ry="9" fill="#fff" opacity="0.92" />
            <SvgText
              x="62"
              y="55"
              textAnchor="middle"
              fontSize="6"
              fontWeight="800"
              fill={primary}
            >
              {crestLabel}
            </SvgText>
          </>
        ) : null}
        {configured && sponsor ? (
          <SvgText
            x="80"
            y="82"
            textAnchor="middle"
            fontSize={sponsor.length > 12 ? "8" : "10"}
            fontWeight="800"
            fill="#fff"
          >
            {sponsor.slice(0, 18).toUpperCase()}
          </SvgText>
        ) : null}
        {!configured ? (
          <SvgText
            x="80"
            y="82"
            textAnchor="middle"
            fontSize="24"
            fill={C.muted}
          >
            +
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
}

function DropdownField({
  label,
  required = false,
  value,
  options,
  placeholder,
  disabled = false,
  searchable = false,
  loading = false,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const visibleOptions = searchable
    ? options.filter((option) =>
        option.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : options;
  const closeDropdown = () => {
    setOpen(false);
    setQuery("");
  };
  return (
    <>
      <FormLabel required={required}>{label}</FormLabel>
      <Pressable
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        style={[s.dropdownField, disabled && s.dropdownFieldDisabled]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        accessibilityState={{ expanded: open, disabled }}
      >
        <AppText
          style={[
            s.dropdownValue,
            !value && s.dropdownPlaceholder,
            disabled && s.dropdownValueDisabled,
          ]}
        >
          {value || placeholder}
        </AppText>
        <Ionicons
          name={loading ? "hourglass-outline" : "chevron-down"}
          size={18}
          color={disabled ? C.line : C.red}
        />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={closeDropdown}
      >
        <Pressable style={s.dropdownBackdrop} onPress={closeDropdown}>
          <Pressable style={s.dropdownSheet} onPress={() => {}}>
            <View style={s.dropdownSheetHeader}>
              <View style={{ flex: 1 }}>
                <AppText style={s.formSectionTitle}>{label}</AppText>
                <AppText style={s.meta}>{placeholder}</AppText>
              </View>
              <Pressable
                onPress={closeDropdown}
                accessibilityRole="button"
                accessibilityLabel={`Close ${label}`}
                style={s.dropdownClose}
              >
                <Ionicons name="close" size={21} color={C.ink} />
              </Pressable>
            </View>
            {searchable ? (
              <View style={s.dropdownSearchWrap}>
                <Ionicons name="search" size={19} color={C.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoFocus={options.length > 15}
                  style={s.dropdownSearchInput}
                  placeholder={`Search ${label.toLowerCase()}`}
                  placeholderTextColor={C.muted}
                />
                {query ? (
                  <Pressable
                    onPress={() => setQuery("")}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                  >
                    <Ionicons name="close-circle" size={20} color={C.muted} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            <ScrollView
              style={s.dropdownOptions}
              keyboardShouldPersistTaps="handled"
            >
              {visibleOptions.map((option) => {
                const selected = option === value;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      onChange(option);
                      closeDropdown();
                    }}
                    style={[
                      s.dropdownOption,
                      selected && s.dropdownOptionSelected,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <AppText
                      style={[
                        s.dropdownOptionText,
                        selected && s.dropdownOptionTextSelected,
                      ]}
                    >
                      {option}
                    </AppText>
                    {selected ? (
                      <Ionicons name="checkmark" size={19} color={C.red} />
                    ) : null}
                  </Pressable>
                );
              })}
              {!visibleOptions.length ? (
                <View style={s.dropdownEmpty}>
                  <AppText style={s.team}>No matching place</AppText>
                  <AppText style={s.meta}>Try a shorter search.</AppText>
                </View>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function FormLabel({ children, required = false }) {
  return (
    <AppText style={s.formLabel}>
      {children}
      {required ? (
        <AppText style={s.requiredMark} accessibilityLabel="required">
          {" *"}
        </AppText>
      ) : null}
    </AppText>
  );
}

function TeamRegionFields({ value, onChange, required = false, onCoordinate }) {
  const [suburbs, setSuburbs] = useState([]);
  const [countries, setCountries] = useState(fallbackCountries());
  const [provinces, setProvinces] = useState(() =>
    fallbackProvinces(value.country),
  );
  const [cities, setCities] = useState(() =>
    fallbackCities(value.country, value.province),
  );
  const [loadingLevel, setLoadingLevel] = useState("countries");
  const [locationListMessage, setLocationListMessage] = useState("");
  const [useLists, setUseLists] = useState(false);

  useEffect(() => {
    if (!useLists) return undefined;
    let active = true;
    loadLocationCountries()
      .then((items) => active && setCountries(items))
      .catch(() => {})
      .finally(() => active && setLoadingLevel(""));
    return () => {
      active = false;
    };
  }, [useLists]);

  useEffect(() => {
    if (!useLists) return;
    if (!value.country) {
      setProvinces([]);
      setCities([]);
      return;
    }
    let active = true;
    const localItems = fallbackProvinces(value.country);
    setProvinces(localItems);
    setLoadingLevel("provinces");
    loadLocationProvinces(value.country)
      .then((items) => active && setProvinces(items))
      .catch(() => {
        if (active && !localItems.length)
          setLocationListMessage(
            actionErrorText(
              "The province list did not load.",
              "The location service could not return places for this country.",
              "Check your connection and choose the country again.",
            ),
          );
      })
      .finally(() => active && setLoadingLevel(""));
    return () => {
      active = false;
    };
  }, [value.country, useLists]);

  useEffect(() => {
    if (!useLists) return;
    if (!value.country || !value.province) {
      setCities([]);
      return;
    }
    let active = true;
    const localItems = fallbackCities(value.country, value.province);
    const provinceRecord = provinces.find(
      (item) => item.name === value.province,
    );
    setCities(localItems);
    setLoadingLevel("cities");
    loadLocationCities(
      value.country,
      provinceRecord?.apiName || value.province,
    )
      .then((items) => active && setCities(items))
      .catch(() => {
        if (active && !localItems.length)
          setLocationListMessage(
            actionErrorText(
              "The city and town list did not load.",
              "The location service could not return places for this province.",
              "Check your connection and choose the province again.",
            ),
          );
      })
      .finally(() => active && setLoadingLevel(""));
    return () => {
      active = false;
    };
  }, [value.country, value.province, provinces, useLists]);

  useEffect(() => {
    setSuburbs([]);
    const centre = placeCoordinate(value.country, value.province, value.city);
    if (!centre) return;
    onCoordinate?.(centre);
    let active = true;
    loadNearbySuburbs(centre)
      .then((items) => active && setSuburbs(items))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value.country, value.province, value.city]);
  const typed = (value.suburb || "").trim().toLowerCase();
  const suburbChoices = suburbs
    .filter((item) => !typed || item.name.toLowerCase().includes(typed))
    .slice(0, 12);

  return (
    <>
      {value.city && !useLists ? (
        <View style={ex.townCard}>
          <Ionicons name="location" size={22} color={C.redDark} />
          <View style={{ flex: 1 }}>
            <AppText style={ex.townName}>{value.city}</AppText>
            <AppText style={ex.townSub}>{[value.province !== value.city && value.province, value.country].filter(Boolean).join(", ")}</AppText>
          </View>
          <Pressable
            onPress={() => onChange({ country: value.country, province: "", city: "", suburb: "" })}
            style={ex.linkBtn}
            accessibilityRole="button"
            accessibilityLabel="Change town"
          >
            <AppText style={ex.linkText}>Change</AppText>
          </Pressable>
        </View>
      ) : null}
      {!value.city && !useLists ? (
        <>
          <FormLabel required={required}>Town or area</FormLabel>
          <PlaceSearch
            onPick={(place) => {
              onChange({ country: place.country, province: place.province || place.city, city: place.city, suburb: place.suburb || "" });
              onCoordinate?.({ latitude: place.latitude, longitude: place.longitude });
            }}
          />
          <Pressable onPress={() => setUseLists(true)} style={ex.linkBtn} accessibilityRole="button">
            <AppText style={ex.linkText}>Choose from lists instead</AppText>
          </Pressable>
        </>
      ) : null}
      {useLists ? (
      <>
      <DropdownField
        label="Country"
        required={required}
        options={countries}
        value={value.country}
        placeholder="Choose country"
        searchable
        loading={loadingLevel === "countries"}
        onChange={(country) => {
          setLocationListMessage("");
          onChange({ country, province: "", city: "", suburb: "" });
        }}
      />
      <DropdownField
        label="Province, state or region"
        required={required}
        options={provinces.map((item) => item.name)}
        value={value.province}
        placeholder={
          value.country ? "Choose province, state or region" : "Choose a country first"
        }
        disabled={!value.country}
        searchable
        loading={loadingLevel === "provinces"}
        onChange={(province) =>
          onChange({ ...value, province, city: "", suburb: "" })
        }
      />
      <DropdownField
        label="City or town"
        required={required}
        options={cities}
        value={value.city}
        placeholder={
          value.province ? "Choose city or town" : "Choose a province first"
        }
        disabled={!value.province}
        searchable
        loading={loadingLevel === "cities"}
        onChange={(city) => onChange({ ...value, city, suburb: "" })}
      />
      {locationListMessage ? (
        <AppText style={s.locationListMessage}>{locationListMessage}</AppText>
      ) : null}
      <Pressable onPress={() => setUseLists(false)} style={ex.linkBtn} accessibilityRole="button">
        <AppText style={ex.linkText}>Search by name instead</AppText>
      </Pressable>
      </>
      ) : null}
      {value.city ? (
      <>
      <FormLabel>Suburb or local area</FormLabel>
      {suburbChoices.length && value.city ? (
        <View style={s.suburbChips}>
          {suburbChoices.map((item) => {
            const picked = item.name === value.suburb;
            return (
              <Pressable
                key={item.name}
                onPress={() => {
                  onChange({ ...value, suburb: item.name });
                  onCoordinate?.({
                    latitude: item.latitude,
                    longitude: item.longitude,
                  });
                }}
                style={[s.formChoice, picked && s.formChoiceActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
              >
                <AppText
                  style={[s.formChoiceText, picked && s.formChoiceTextActive]}
                >
                  {item.name}
                </AppText>
              </Pressable>
            );
          })}
          <AppText style={[s.meta, { width: "100%" }]}>
            Places © OpenStreetMap contributors, GeoNames
          </AppText>
        </View>
      ) : null}
      <TextInput
        value={value.suburb}
        onChangeText={(suburb) => onChange({ ...value, suburb })}
        editable={Boolean(value.city)}
        style={[s.formInput, !value.city && s.buttonDisabled]}
        placeholder={
          value.city
            ? suburbChoices.length
              ? "Tap one above, or type it"
              : "Suburb, village or street"
            : "Choose a town first"
        }
        placeholderTextColor={C.muted}
      />
      </>
      ) : null}
    </>
  );
}

const TEAM_COLOUR_FAMILIES = [
  { name: "Purple", shades: ["#E9DEFF", "#B89AF5", "#6C2BEA", "#5120B2", "#35106B"] },
  { name: "Blue", shades: ["#DDEBFF", "#8EBDF2", "#2878C8", "#18558E", "#10395F"] },
  { name: "Sky blue", shades: ["#DDF6FF", "#8EDDF4", "#22A7CF", "#147A9B", "#0B5066"] },
  { name: "Green", shades: ["#DDF5E8", "#87D4AA", "#168A53", "#0F643D", "#093E26"] },
  { name: "Lime", shades: ["#F1FFD4", "#D5F58E", "#9BCB35", "#6F9820", "#486312"] },
  { name: "Yellow", shades: ["#FFF7CC", "#FFE67A", "#F2C515", "#B99008", "#755B00"] },
  { name: "Orange", shades: ["#FFE7D7", "#F7AE79", "#F07C37", "#B7531C", "#71300D"] },
  { name: "Red", shades: ["#FFE0E4", "#F2949F", "#D93B4B", "#A22231", "#66131D"] },
  { name: "Pink", shades: ["#FFE0F0", "#F39AC8", "#D44691", "#9E2768", "#641640"] },
  { name: "Brown", shades: ["#F0E1D5", "#C69A79", "#8A5735", "#603B24", "#3B2315"] },
  { name: "Grey", shades: ["#F2F1F3", "#BEB9C2", "#77707D", "#49434E", "#211E24"] },
  { name: "White", shades: ["#FFFFFF", "#F4F1ED", "#E2DED8", "#C9C4BD", "#AAA39A"] },
];

const SHADE_NAMES = ["Soft", "Light", "Bright", "Deep", "Dark"];

function TeamColourPicker({ value, onChange }) {
  const selectedFamilyIndex = Math.max(
    0,
    TEAM_COLOUR_FAMILIES.findIndex((family) => family.shades.includes(value)),
  );
  const selectedFamily = TEAM_COLOUR_FAMILIES[selectedFamilyIndex];
  const shadeIndex = Math.max(0, selectedFamily.shades.indexOf(value));
  return (
    <View style={s.teamColourPicker}>
      <View style={s.teamColourSelection}>
        <View style={[s.teamColourPreview, { backgroundColor: value }]} />
        <View style={{ flex: 1 }}>
          <AppText style={s.teamColourName}>
            {SHADE_NAMES[shadeIndex]} {selectedFamily.name.toLowerCase()}
          </AppText>
          <AppText style={s.meta}>Choose a colour, then choose its shade</AppText>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.teamColourFamilies}
      >
        {TEAM_COLOUR_FAMILIES.map((family, index) => {
          const selected = index === selectedFamilyIndex;
          return (
            <Pressable
              key={family.name}
              onPress={() => onChange(family.shades[Math.min(shadeIndex, 4)])}
              style={s.teamColourFamily}
              accessibilityRole="button"
              accessibilityLabel={family.name}
              accessibilityState={{ selected }}
            >
              <View
                style={[
                  s.teamColourFamilyCircle,
                  { backgroundColor: family.shades[2] },
                  selected && s.teamColourFamilyCircleSelected,
                ]}
              >
                {selected ? (
                  <Ionicons name="checkmark" size={18} color={C.white} />
                ) : null}
              </View>
              <AppText
                style={[
                  s.teamColourFamilyName,
                  selected && s.teamColourFamilyNameSelected,
                ]}
              >
                {family.name}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
      <AppText style={s.formLabel}>Shade</AppText>
      <View style={s.teamColourShades}>
        {selectedFamily.shades.map((colour, index) => (
          <Pressable
            key={colour}
            onPress={() => onChange(colour)}
            style={[
              s.teamColourShade,
              { backgroundColor: colour },
              index === shadeIndex && s.teamColourShadeSelected,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${SHADE_NAMES[index]} ${selectedFamily.name}`}
            accessibilityState={{ selected: index === shadeIndex }}
          >
            {index === shadeIndex ? (
              <Ionicons
                name="checkmark"
                size={20}
                color={index < 2 || selectedFamily.name === "White" ? C.ink : C.white}
              />
            ) : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const CREATE_TEAM_STEPS = [
  { key: "name", title: "What is your team called?", help: "Use the name people already know your team by." },
  { key: "place", title: "Where does your team play?", help: "Teams nearby use this to find you for friendlies." },
  { key: "who", title: "Who plays in your team?", help: "Friendlies, rankings and leagues use this." },
  { key: "look", title: "Badge and kits", help: "Optional. You can change these later.", optional: true },
  { key: "ground", title: "Home ground and extras", help: "Optional. You can add these later.", optional: true },
  { key: "check", title: "Check and create", help: "Make sure everything is right, then create your team." },
];

function CreateTeamScreenV2({ close, onCreateTeam }) {
  const draftKey = "team";
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [step, setStep] = useState(0);
  const facet = useContext(SportContext);
  const facetSport =
    facet.sport && sportInfo(facet.sport).kind === "team" ? facet.sport : null;
  const [sport, setSport] = useDraftState(draftKey, "sport", facetSport || DEFAULT_SPORT);
  const [teamName, setTeamName] = useDraftState(draftKey, "teamName", "");
  const [coachName, setCoachName] = useDraftState(draftKey, "coachName", "");
  const [location, setLocation] = useDraftState(draftKey, "location", () =>
    facet.place && !facet.place.guess
      ? { country: facet.place.country, province: facet.place.province || facet.place.city, city: facet.place.city, suburb: facet.place.suburb || "" }
      : savedTeamLocation(),
  );
  const [ageGroup, setAgeGroup] = useDraftState(draftKey, "ageGroup", "Senior");
  const [teamCategory, setTeamCategory] = useDraftState(draftKey, "teamCategory", "Men's");
  const [sponsor, setSponsor] = useDraftState(draftKey, "sponsor", "");
  const [groundCoordinate, setGroundCoordinate] = useDraftState(draftKey, "groundCoordinate", () =>
    Number.isFinite(facet.place?.latitude)
      ? { latitude: facet.place.latitude, longitude: facet.place.longitude }
      : { latitude: -17.8249, longitude: 31.053 },
  );
  const [groundTouched, setGroundTouched] = useDraftState(draftKey, "groundTouched", false);
  const [badgeColor, setBadgeColor] = useDraftState(draftKey, "badgeColor", C.red);
  const [badgeShape, setBadgeShape] = useDraftState(draftKey, "badgeShape", 0);
  const [kits, setKits] = useDraftState(draftKey, "kits", [null, null, null]);
  const [activeKit, setActiveKit] = useState(null);
  const [draftKit, setDraftKit] = useDraftState(draftKey, "draftKit", {
    pattern: "Stripes",
    primary: C.red,
    accent: C.gold,
  });
  const [lookTouched, setLookTouched] = useDraftState(draftKey, "lookTouched", false);
  const [saved, setSaved] = useState(false);
  const [savedTeamName, setSavedTeamName] = useState("");
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const saveLock = useRef(false);
  const scrollRef = useRef(null);
  const area = teamLocationLabel(location);
  const current = CREATE_TEAM_STEPS[step];
  const palette = [
    C.red,
    C.gold,
    "#FFFFFF",
    "#17131D",
    "#D93B4B",
    "#168A53",
    "#2878C8",
    "#F07C37",
    "#6C2BEA",
  ];
  const placeComplete = Boolean(
    location.country &&
      location.province &&
      location.city,
  );
  const stepReady =
    current.key === "name"
      ? Boolean(teamName.trim())
      : current.key === "place"
        ? placeComplete
        : current.key === "who"
          ? Boolean(ageGroup && teamCategory)
          : true;
  const optionalUntouched =
    (current.key === "look" && !lookTouched) ||
    (current.key === "ground" &&
      !groundTouched &&
      !coachName.trim() &&
      !sponsor.trim());
  const goTo = (next) => {
    setStep(Math.max(0, Math.min(CREATE_TEAM_STEPS.length - 1, next)));
    setActiveKit(null);
    setSaveError("");
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  };
  const goBack = () => (step === 0 ? close() : goTo(step - 1));
  useBackLayer(() => (saved ? close() : goBack()));
  const goNext = () => {
    if (!stepReady) return;
    goTo(step + 1);
  };
  const openKit = (index) => {
    setActiveKit(index);
    setDraftKit(
      kits[index] || {
        pattern: "Stripes",
        primary: palette[index],
        accent: index === 0 ? C.gold : "#FFFFFF",
      },
    );
  };
  const saveKit = () => {
    setKits((list) =>
      list.map((kit, index) => (index === activeKit ? draftKit : kit)),
    );
    setActiveKit(null);
    setLookTouched(true);
  };
  const useCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    setLocationMessage("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationMessage(
          actionErrorText(
            "Your current location was not added.",
            "Location permission is turned off for Grassroots.",
            "Allow location access in device settings or choose the area below.",
          ),
        );
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coordinate = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setGroundCoordinate(coordinate);
      setGroundTouched(true);
      const found = await placeAt(coordinate).catch(() => null);
      if (found) {
        setLocation({ country: found.country, province: found.province, city: found.city, suburb: found.suburb });
        setLocationMessage("Location added. Check the area below is right.");
      } else {
        setLocationMessage("Map pin added. Now search for your town below.");
      }
    } catch (error) {
      setLocationMessage(
        actionErrorText(
          "Your current location was not added.",
          "The phone could not find your location right now.",
          "Turn on location and try again, or choose the area below.",
        ),
      );
    } finally {
      setLocating(false);
    }
  };
  const createTeam = async () => {
    if (saveLock.current || saved) return;
    if (!teamName.trim()) return goTo(0);
    if (!placeComplete) return goTo(1);
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const submittedTeamName = teamName.trim();
      await onCreateTeam({
        name: submittedTeamName,
        sport,
        area,
        location,
        ageGroup,
        teamCategory,
        coachName: coachName.trim(),
        sponsor: sponsor.trim(),
        crest: {
          shape: badgeShape,
          color: badgeColor,
          label: initials(submittedTeamName),
        },
        kits,
        ground: { name: "", coordinate: groundCoordinate, pinned: groundTouched },
      });
      clearDraft(draftKey);
      setSavedTeamName(submittedTeamName);
      setSaved(true);
    } catch (error) {
      saveLock.current = false;
      setSaveError(
        error?.code === "permission-denied"
          ? actionErrorText(
              "The team was not saved.",
              "This signed-in session no longer has permission to create the team.",
              "Sign out, sign in again, then create the team once more.",
            )
          : error?.code === "unavailable"
            ? actionErrorText(
                "The team was not saved.",
                "The connection dropped before saving finished.",
                "Reconnect to the internet and press Create team again.",
              )
            : actionErrorText(
                "The team was not saved.",
                "The save did not finish.",
                "Your answers are still here. Press Create team again.",
              ),
      );
      console.warn("Team setup failed", error?.code || error?.message);
    } finally {
      setSaving(false);
    }
  };

  if (saved)
    return (
      <ScrollView contentContainerStyle={s.teamStepDone}>
        <CrestPreview
          shape={badgeShape}
          color={badgeColor}
          label={initials(savedTeamName)}
        />
        <Ionicons name="checkmark-circle" size={44} color={C.green} />
        <AppText style={s.teamStepDoneTitle}>{savedTeamName} is ready</AppText>
        <AppText style={[s.body, { textAlign: "center" }]}>
          Your team is saved. Next, add your players and find a team to play.
        </AppText>
        <Pressable
          style={[s.saveLineupButton, { alignSelf: "stretch" }]}
          onPress={close}
          accessibilityRole="button"
        >
          <Ionicons name="shield-checkmark-outline" color="white" size={20} />
          <AppText style={s.saveLineupText}>Open my team</AppText>
        </Pressable>
      </ScrollView>
    );

  const summaryRows = [
    ["Sport", sportInfo(sport).label, 0],
    ["Team name", teamName.trim(), 0],
    ["Area", area || "Not added", 1],
    ["Players", `${teamCategory} · ${ageGroup}`, 2],
    [
      "Badge and kits",
      lookTouched
        ? `${kits.filter(Boolean).length} of 3 kits designed`
        : "Skipped — add later",
      3,
    ],
    [
      "Home ground",
      groundTouched ? "Map pin added" : "Skipped — add later",
      4,
    ],
    ["Coach", coachName.trim() || "Not added", 4],
    ["Kit sponsor", sponsor.trim() || "Not added", 4],
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={KEYBOARD_MOVES}
    >
      <View style={s.subHeader}>
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel={step === 0 ? "Back to Team" : "Previous step"}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Create a team</AppText>
          <AppText style={s.headerSub}>
            {`Step ${step + 1} of ${CREATE_TEAM_STEPS.length}`}
          </AppText>
        </View>
      </View>
      <View
        style={s.wizardProgress}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 1,
          max: CREATE_TEAM_STEPS.length,
          now: step + 1,
        }}
      >
        {CREATE_TEAM_STEPS.map((item, index) => (
          <View
            key={item.key}
            style={[
              s.wizardProgressBar,
              index <= step && s.wizardProgressBarActive,
            ]}
          />
        ))}
      </View>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <View style={s.teamStepIntro}>
          <AppText style={s.teamStepTitle}>{current.title}</AppText>
          <AppText style={s.body}>{current.help}</AppText>
        </View>

        {current.key === "name" && (
          <View style={s.formSection}>
            <View style={s.teamStepPreview}>
              <CrestPreview
                shape={badgeShape}
                color={badgeColor}
                label={initials(teamName || "My Team")}
              />
              <AppText style={s.teamStepPreviewName} numberOfLines={2}>
                {teamName.trim() || "Your team"}
              </AppText>
            </View>
            {facetSport ? null : (
              <>
                <FormLabel required>Sport</FormLabel>
                <SportPicker
                  options={TEAM_SPORTS}
                  value={sport}
                  onChange={setSport}
                />
              </>
            )}
            <FormLabel required>Team name</FormLabel>
            <TextInput
              value={teamName}
              onChangeText={setTeamName}
              style={s.formInput}
              placeholder="For example, Riverside Lions"
              placeholderTextColor={C.muted}
              autoCapitalize="words"
              returnKeyType="next"
              onSubmitEditing={goNext}
              maxLength={40}
            />
          </View>
        )}

        {current.key === "place" && (
          <View style={s.formSection}>
            <Pressable
              onPress={useCurrentLocation}
              disabled={locating}
              style={[s.liveLocationButton, locating && s.buttonDisabled]}
              accessibilityRole="button"
              accessibilityState={{ busy: locating, disabled: locating }}
            >
              {locating ? (
                <ActivityIndicator size="small" color={C.red} />
              ) : (
                <Ionicons name="navigate-circle-outline" size={24} color={C.red} />
              )}
              <View style={{ flex: 1 }}>
                <AppText style={s.buttonText}>
                  {locating ? "Finding your location…" : "Use my location"}
                </AppText>
                <AppText style={s.meta}>Fills in the area for you</AppText>
              </View>
            </Pressable>
            {locationMessage ? (
              <AppText style={s.liveLocationMessage}>{locationMessage}</AppText>
            ) : null}
            <TeamRegionFields
              value={location}
              onChange={setLocation}
              required
              onCoordinate={(coordinate) => {
                if (!groundTouched) setGroundCoordinate(coordinate);
              }}
            />
          </View>
        )}

        {current.key === "who" && (
          <View style={s.formSection}>
            <ProfileChoiceGroup
              label="Men's or women's team"
              required
              options={FOOTBALL_CATEGORIES}
              value={teamCategory}
              onChange={setTeamCategory}
            />
            <ProfileChoiceGroup
              label="Age group"
              required
              options={["U13", "U15", "U17", "U20", "Senior", "Veterans"]}
              value={ageGroup}
              onChange={setAgeGroup}
            />
          </View>
        )}

        {current.key === "look" && (
          <>
            <View style={s.formSection}>
              <AppText style={s.formSectionTitle}>Badge</AppText>
              <AppText style={s.formLabel}>Shape</AppText>
              <View style={s.crestShapeRow}>
                {crestShapes.map((shape, index) => (
                  <Pressable
                    key={shape.name}
                    onPress={() => {
                      setBadgeShape(index);
                      setLookTouched(true);
                    }}
                    style={[
                      s.crestShapeChoice,
                      badgeShape === index && s.crestShapeChoiceActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: badgeShape === index }}
                  >
                    <CrestPreview
                      shape={index}
                      color={badgeColor}
                      label={initials(teamName)}
                      small
                    />
                    <AppText style={s.meta}>{shape.name}</AppText>
                  </Pressable>
                ))}
              </View>
              <AppText style={s.formLabel}>Badge colour</AppText>
              <TeamColourPicker
                value={badgeColor}
                onChange={(color) => {
                  setBadgeColor(color);
                  setLookTouched(true);
                }}
              />
            </View>
            <View style={s.formSection}>
              <AppText style={s.formSectionTitle}>Kits</AppText>
              <AppText style={s.body}>Tap a shirt to design it.</AppText>
              <View style={s.kitSlotRow}>
                {["Home", "Away", "Third"].map((name, index) => (
                  <Pressable
                    key={name}
                    onPress={() => openKit(index)}
                    style={[s.kitSlot, activeKit === index && s.kitSlotActive]}
                    accessibilityRole="button"
                    accessibilityLabel={`Design ${name} kit`}
                  >
                    <JerseyArt
                      kit={kits[index]}
                      size="small"
                      sponsor={sponsor}
                      crestLabel={initials(teamName)}
                    />
                    <AppText style={s.team}>{name}</AppText>
                    <AppText style={s.meta}>
                      {kits[index] ? kits[index].pattern : "Tap to design"}
                    </AppText>
                  </Pressable>
                ))}
              </View>
              {activeKit != null ? (
                <View style={s.kitEditor}>
                  <View style={s.formTitleRow}>
                    <AppText style={s.formSectionTitle}>
                      {["Home", "Away", "Third"][activeKit]} kit
                    </AppText>
                    <JerseyArt
                      kit={draftKit}
                      size="small"
                      sponsor={sponsor}
                      crestLabel={initials(teamName)}
                    />
                  </View>
                  <AppText style={s.formLabel}>Pattern</AppText>
                  <View style={s.optionWrap}>
                    {["Plain", "Stripes", "Hoops", "Sash"].map((item) => (
                      <Pressable
                        key={item}
                        onPress={() =>
                          setDraftKit((kit) => ({ ...kit, pattern: item }))
                        }
                        style={[
                          s.formChoice,
                          draftKit.pattern === item && s.formChoiceActive,
                        ]}
                      >
                        <AppText
                          style={[
                            s.formChoiceText,
                            draftKit.pattern === item && s.formChoiceTextActive,
                          ]}
                        >
                          {item}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                  {[
                    ["Main colour", "primary"],
                    ["Pattern colour", "accent"],
                  ].map(([label, field]) => (
                    <View key={field}>
                      <AppText style={s.formLabel}>{label}</AppText>
                      <View style={s.colorPicker}>
                        {palette.map((color) => (
                          <Pressable
                            key={`${field}-${color}`}
                            onPress={() =>
                              setDraftKit((kit) => ({ ...kit, [field]: color }))
                            }
                            accessibilityRole="button"
                            accessibilityLabel={`${label} ${color}`}
                            style={[
                              s.colorChoice,
                              { backgroundColor: color },
                              draftKit[field] === color && s.colorChoiceSelected,
                            ]}
                          />
                        ))}
                      </View>
                    </View>
                  ))}
                  <Pressable onPress={saveKit} style={s.saveLineupButton}>
                    <Ionicons name="shirt-outline" color="white" size={18} />
                    <AppText style={s.saveLineupText}>Keep this kit</AppText>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </>
        )}

        {current.key === "ground" && (
          <>
            <View style={s.formSection}>
              <AppText style={s.formSectionTitle}>Home ground</AppText>
              <AppText style={s.body}>
                Tap the map or drag the pin to where your team usually plays.
              </AppText>
              <GroundMap
                coordinate={groundCoordinate}
                onChange={(coordinate) => {
                  setGroundCoordinate(coordinate);
                  setGroundTouched(true);
                }}
              />
            </View>
            <View style={s.formSection}>
              <AppText style={s.formLabel}>Coach name</AppText>
              <TextInput
                value={coachName}
                onChangeText={setCoachName}
                style={s.formInput}
                placeholder="Coach or manager"
                placeholderTextColor={C.muted}
                autoCapitalize="words"
              />
              <AppText style={s.formLabel}>Kit sponsor</AppText>
              <TextInput
                value={sponsor}
                onChangeText={setSponsor}
                style={s.formInput}
                placeholder="Name on the shirt, if any"
                placeholderTextColor={C.muted}
              />
            </View>
          </>
        )}

        {current.key === "check" && (
          <View style={s.formSection}>
            <View style={s.teamCreatorHero}>
              <CrestPreview
                shape={badgeShape}
                color={badgeColor}
                label={initials(teamName)}
              />
              <View style={{ flex: 1 }}>
                <AppText style={s.teamCreatorName}>{teamName.trim()}</AppText>
                <AppText style={s.teamCreatorMeta}>{area}</AppText>
              </View>
            </View>
            {summaryRows.map(([label, value, target]) => (
              <View key={label} style={s.settingRow}>
                <View style={{ flex: 1 }}>
                  <AppText style={s.meta}>{label}</AppText>
                  <AppText style={s.team}>{value}</AppText>
                </View>
                <Pressable
                  onPress={() => goTo(target)}
                  style={s.teamStepChange}
                  accessibilityRole="button"
                  accessibilityLabel={`Change ${label}`}
                >
                  <AppText style={s.teamStepChangeText}>Change</AppText>
                </Pressable>
              </View>
            ))}
            {saveError ? (
              <AppText style={s.authErrorText}>{saveError}</AppText>
            ) : null}
          </View>
        )}
      </ScrollView>
      <View style={s.teamStepFooter}>
        {step > 0 ? (
          <Pressable
            onPress={goBack}
            style={s.teamStepBack}
            accessibilityRole="button"
            accessibilityLabel="Previous step"
          >
            <Ionicons name="arrow-back" size={20} color={C.redDark} />
            <AppText style={s.teamStepBackText}>Back</AppText>
          </Pressable>
        ) : null}
        {current.key === "check" ? (
          <Pressable
            style={[s.teamStepNext, saving && s.buttonDisabled]}
            onPress={createTeam}
            disabled={saving}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving, busy: saving }}
          >
            {saving ? (
              <ActivityIndicator size="small" color={C.white} />
            ) : (
              <Ionicons name="shield-checkmark-outline" color="white" size={20} />
            )}
            <AppText style={s.saveLineupText}>
              {saving ? "Saving…" : "Create team"}
            </AppText>
          </Pressable>
        ) : (
          <Pressable
            style={[s.teamStepNext, !stepReady && s.buttonDisabled]}
            onPress={goNext}
            disabled={!stepReady}
            accessibilityRole="button"
            accessibilityState={{ disabled: !stepReady }}
          >
            <AppText style={s.saveLineupText}>
              {optionalUntouched ? "Skip for now" : "Next"}
            </AppText>
            <Ionicons name="arrow-forward" color="white" size={20} />
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function TeamSettingsScreen({ team, close, onUpdateTeam }) {
  useBackLayer(close);
  const onDeleteTeam = useContext(DeleteTeamContext);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.name || "");
  const [location, setLocation] = useState(savedTeamLocation(team));
  const [ageGroup, setAgeGroup] = useState(team.ageGroup || "Senior");
  const [teamCategory, setTeamCategory] = useState(
    footballCategory(team),
  );
  const [sponsor, setSponsor] = useState(team.sponsor || "");
  const [groundName, setGroundName] = useState(team.ground?.name || "");
  const [coordinate, setCoordinate] = useState(
    team.ground?.coordinate || { latitude: -17.8249, longitude: 31.053 },
  );
  const [syncState, setSyncState] = useState("Saved");
  const area = teamLocationLabel(location);
  const save = async () => {
    if (
      !name.trim() ||
      !location.country ||
      !location.province ||
      !location.city
    )
      return;
    setSyncState("Saving");
    try {
      await onUpdateTeam({
        name: name.trim(),
        area: area.trim(),
        location,
        ageGroup,
        teamCategory,
        sponsor: sponsor.trim(),
        ground: { name: groundName.trim(), coordinate },
      });
      setSyncState("Saved");
      await holdSuccessState();
      setEditing(false);
    } catch (error) {
      setSyncState("Couldn’t save");
      showActionError(
        "The team changes were not saved.",
        "The update did not finish.",
        "Check your connection and press Save changes again.",
      );
    }
  };
  if (!editing)
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.subHeader}>
          <Pressable onPress={close} accessibilityLabel="Back to More">
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ marginLeft: 14, flex: 1 }}>
            <AppText style={s.headerTitle}>TEAM PROFILE</AppText>
            <AppText style={s.headerSub}>YOUR PUBLIC TEAM VIEW</AppText>
          </View>
          <Pressable
            onPress={() => {
              setSyncState("Ready");
              setEditing(true);
            }}
            style={s.roleMiniButton}
          >
            <AppText style={s.roleMiniButtonText}>EDIT</AppText>
          </Pressable>
        </View>
        <View style={s.teamProfileHero}>
          <CrestPreview
            shape={team.crest?.shape || 0}
            color={team.crest?.color || C.redDark}
            label={team.crest?.label || initials(team.name)}
          />
          <View style={{ flex: 1 }}>
            <AppText style={s.squadTeamName}>{team.name}</AppText>
            <AppText style={s.squadTeamMeta}>
              {team.area || "No home area added"}
            </AppText>
            <AppText style={s.meta}>
              {footballCategory(team)} · {team.ageGroup || "Senior"}
            </AppText>
          </View>
        </View>
        <View style={s.playerMetricRow}>
          {[
            [team.stats?.players ?? 0, "PLAYERS"],
            [team.stats?.matches ?? 0, "MATCHES"],
            [team.stats?.wins ?? 0, "WINS"],
            [team.stats?.points ?? 0, "POINTS"],
          ].map(([value, label]) => (
            <View key={label} style={s.playerMetric}>
              <AppText style={s.playerMetricValue}>{value}</AppText>
              <AppText style={s.playerMetricLabel}>{label}</AppText>
            </View>
          ))}
        </View>
        <View style={s.communityListSection}>
          {[
            ["Category", footballCategory(team)],
            ["Age group", team.ageGroup || "Senior"],
            ["Home ground", team.ground?.name || "Not added"],
            ["Coach", team.coachName || "Not added"],
            ["Sponsor", team.sponsor || "Not added"],
          ].map(([label, value]) => (
            <View key={label} style={s.settingRow}>
              <AppText style={s.meta}>{label.toUpperCase()}</AppText>
              <AppText style={s.team}>{value}</AppText>
            </View>
          ))}
          <View style={s.teamKitSettingsPreview}>
            {(team.kits || []).slice(0, 3).map((kit, index) => (
              <JerseyArt
                key={index}
                kit={kit}
                size="small"
                sponsor={team.sponsor}
                crestLabel={team.crest?.label || initials(team.name)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={s.subHeader}>
        <Pressable onPress={close} accessibilityLabel="Back to More">
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ marginLeft: 14, flex: 1 }}>
          <AppText style={s.headerTitle}>EDIT TEAM</AppText>
          <AppText style={s.headerSub}>TEAM DETAILS</AppText>
        </View>
      </View>
      <View style={s.formIntro}>
        <View style={s.formTitleRow}>
          <AppText style={s.screenTitle}>{name || "Your team"}</AppText>
          <View style={s.syncPill}>
            <View
              style={[
                s.syncDot,
                syncState === "Couldn’t save" && {
                  backgroundColor: "#A62435",
                },
              ]}
            />
            <AppText style={s.syncText}>{syncState}</AppText>
          </View>
        </View>
        <AppText style={s.body}>
          These details appear across squad, wallet, fixtures and discovery.
        </AppText>
      </View>
      <View style={s.formSection}>
        <View style={s.teamKitSettingsPreview}>
          <CrestPreview
            shape={team.crest?.shape || 0}
            color={team.crest?.color || C.redDark}
            label={team.crest?.label || initials(name)}
          />
          <JerseyArt
            kit={team.kits?.[0]}
            sponsor={sponsor}
            crestLabel={team.crest?.label || initials(name)}
          />
        </View>
        <AppText style={s.formLabel}>Team name</AppText>
        <TextInput value={name} onChangeText={setName} style={s.formInput} />
        <ProfileChoiceGroup
          label="Team category"
          options={FOOTBALL_CATEGORIES}
          value={teamCategory}
          onChange={setTeamCategory}
        />
        <ProfileChoiceGroup
          label="Age group"
          options={["U13", "U15", "U17", "U20", "Senior", "Veterans"]}
          value={ageGroup}
          onChange={setAgeGroup}
        />
        <TeamRegionFields value={location} onChange={setLocation} />
        <AppText style={s.formLabel}>Kit sponsor</AppText>
        <TextInput
          value={sponsor}
          onChangeText={setSponsor}
          placeholder="No sponsor"
          placeholderTextColor={C.muted}
          style={s.formInput}
        />
        <AppText style={s.formLabel}>Home ground</AppText>
        <TextInput
          value={groundName}
          onChangeText={setGroundName}
          placeholder="Ground name"
          placeholderTextColor={C.muted}
          style={s.formInput}
        />
        <GroundMap coordinate={coordinate} onChange={setCoordinate} />
        <Pressable
          disabled={syncState === "Saving"}
          onPress={save}
          style={[
            s.saveLineupButton,
            syncState === "Saving" && s.buttonDisabled,
            syncState === "Saved" && s.saveLineupButtonSaved,
          ]}
        >
          {syncState === "Saving" ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <Ionicons
              name={syncState === "Saved" ? "checkmark-circle" : "cloud-done-outline"}
              color="white"
              size={18}
            />
          )}
          <AppText style={s.saveLineupText}>
            {syncState === "Saving"
              ? "SAVING TEAM DETAILS"
              : syncState === "Saved"
                ? "TEAM DETAILS SAVED"
                : "SAVE TEAM SETTINGS"}
          </AppText>
        </Pressable>
        {onDeleteTeam ? (
          <Pressable
            onPress={() => onDeleteTeam(team)}
            style={s.deleteAccountButton}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${team.name}`}
          >
            <Ionicons name="trash-outline" size={20} color={C.danger} />
            <AppText style={s.deleteAccountText}>Delete team</AppText>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const nextPowerOfTwo = (value) => {
  let result = 2;
  while (result < Math.max(2, value)) result *= 2;
  return Math.min(result, 32);
};

const competitionRoundLabel = (matchCount) => {
  if (matchCount === 1) return "Final";
  if (matchCount === 2) return "Semi finals";
  if (matchCount === 4) return "Quarter finals";
  return `Round of ${matchCount * 2}`;
};

function BracketTeam({ team, label, mirrored = false }) {
  return (
    <View style={[s.bracketTeam, mirrored && s.bracketTeamMirrored]}>
      <View
        style={[
          s.bracketTeamMark,
          !team && { backgroundColor: C.cream, borderColor: C.line },
        ]}
      >
        <AppText style={[s.bracketTeamMarkText, !team && { color: C.muted }]}>
          {team ? initials(team.name) : "?"}
        </AppText>
      </View>
      <AppText
        numberOfLines={1}
        style={[
          s.bracketTeamName,
          mirrored && { textAlign: "right" },
          !team && { color: C.muted },
        ]}
      >
        {team?.name || label}
      </AppText>
    </View>
  );
}

function KnockoutBracketView({ teams, openingLabels, compactTitle = false }) {
  const requestedPlaces = Math.max(teams.length, openingLabels?.length || 0);
  if (requestedPlaces < 2)
    return (
      <View style={s.structureEmpty}>
        <AppText style={s.team}>Bracket needs at least two teams</AppText>
        <AppText style={s.body}>
          It will form from the teams that actually join this tournament.
        </AppText>
      </View>
    );
  const bracketSize = nextPowerOfTwo(requestedPlaces);
  const openingSlots = Array.from({ length: bracketSize }, (_, index) => ({
    team: teams[index] || null,
    label: openingLabels?.[index] || "Bye",
  }));
  const halfSize = bracketSize / 2;
  const buildSide = (slots, sideName) =>
    Array.from({ length: Math.log2(halfSize) }, (_, roundIndex) => {
      const matchCount = halfSize / 2 ** (roundIndex + 1);
      return {
        label: competitionRoundLabel(matchCount * 2),
        matches: Array.from({ length: matchCount }, (_, matchIndex) => {
          if (roundIndex === 0)
            return {
              top: slots[matchIndex * 2],
              bottom: slots[matchIndex * 2 + 1],
            };
          return {
            top: {
              team: null,
              label: `Winner ${sideName}${matchIndex * 2 + 1}`,
            },
            bottom: {
              team: null,
              label: `Winner ${sideName}${matchIndex * 2 + 2}`,
            },
          };
        }),
      };
    });
  const leftRounds = buildSide(openingSlots.slice(0, halfSize), "L");
  const rightRounds = buildSide(openingSlots.slice(halfSize), "R");
  const renderRound = (round, roundIndex, side) => (
    <View style={s.bracketRound} key={`${side}_${round.label}_${roundIndex}`}>
      <AppText
        style={[
          s.bracketRoundTitle,
          side === "right" && { textAlign: "right" },
        ]}
      >
        {round.label}
      </AppText>
      <View
        style={[
          s.bracketRoundMatches,
          {
            paddingTop: roundIndex * 24,
            gap: Math.max(12, 12 + roundIndex * 38),
          },
        ]}
      >
        {round.matches.map((match, matchIndex) => (
          <View
            style={s.bracketMatch}
            key={`${side}_${round.label}_${matchIndex}`}
          >
            <BracketTeam {...match.top} mirrored={side === "right"} />
            <View style={s.bracketDivider} />
            <BracketTeam {...match.bottom} mirrored={side === "right"} />
            <View
              style={[
                s.bracketConnector,
                side === "right" && s.bracketConnectorLeft,
              ]}
            />
          </View>
        ))}
      </View>
    </View>
  );
  return (
    <View style={s.competitionStructure}>
      {!compactTitle ? (
        <View style={s.competitionSectionHeading}>
          <View style={{ flex: 1 }}>
            <AppText style={s.formSectionTitle}>Knockout bracket</AppText>
            <AppText style={s.meta}>
              Winners advance until one champion remains
            </AppText>
          </View>
          <Ionicons name="trophy" size={24} color={C.gold} />
        </View>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.bracketScroll}
      >
        {leftRounds.map((round, roundIndex) =>
          renderRound(round, roundIndex, "left"),
        )}
        <View style={s.bracketFinalColumn}>
          <AppText style={[s.bracketRoundTitle, { textAlign: "center" }]}>
            Final
          </AppText>
          <View style={[s.bracketMatch, { marginTop: 44 }]}>
            <BracketTeam
              {...(bracketSize === 2
                ? openingSlots[0]
                : { team: null, label: "Left finalist" })}
            />
            <View style={s.bracketDivider} />
            <BracketTeam
              {...(bracketSize === 2
                ? openingSlots[1]
                : { team: null, label: "Right finalist" })}
              mirrored
            />
            <View style={[s.bracketConnector, s.bracketFinalConnectorLeft]} />
            <View style={s.bracketConnector} />
          </View>
          <View style={s.bracketChampionMark}>
            <Ionicons name="trophy" size={30} color={C.gold} />
          </View>
          <AppText style={s.bracketRoundTitle}>Champion</AppText>
        </View>
        {[...rightRounds]
          .reverse()
          .map((round, visualIndex) =>
            renderRound(round, rightRounds.length - 1 - visualIndex, "right"),
          )}
      </ScrollView>
    </View>
  );
}

function GroupStageView({
  teams,
  matches = [],
  showKnockout = false,
}) {
  const { width } = useWindowDimensions();
  if (!teams.length)
    return (
      <View style={s.structureEmpty}>
        <AppText style={s.team}>No groups yet</AppText>
        <AppText style={s.body}>
          Groups will be balanced automatically as teams join.
        </AppText>
      </View>
    );
  const groupCount = Math.max(1, Math.ceil(teams.length / 4));
  const groups = Array.from({ length: groupCount }, (_, groupIndex) => ({
    name: `Group ${String.fromCharCode(65 + groupIndex)}`,
    teams: teams.filter(
      (_, teamIndex) => teamIndex % groupCount === groupIndex,
    ),
  }));
  const qualifierLabels = groups.flatMap((group) => [
    `1st ${group.name}`,
    `2nd ${group.name}`,
  ]);
  return (
    <View style={s.competitionStructure}>
      <View style={s.competitionSectionHeading}>
        <View style={{ flex: 1 }}>
          <AppText style={s.formSectionTitle}>Group stage</AppText>
          <AppText style={s.meta}>
            Teams begin in groups before the knockout rounds
          </AppText>
        </View>
        <Ionicons name="people" size={23} color={C.red} />
      </View>
      <View style={s.groupTables}>
        {groups.map((group) => {
          const groupStandings = competitionStandings(
            group.teams,
            matches.filter(
              (match) =>
                match.competitionStage?.startsWith(group.name) ||
                (!match.competitionStage &&
                  (match.participantTeamIds || []).every((teamId) =>
                    group.teams.some((team) => team.id === teamId),
                  )),
            ),
          );
          return (
            <View
              style={[
                s.groupTable,
                { width: width >= 700 ? "48.5%" : "100%" },
              ]}
              key={group.name}
            >
              <View style={s.groupTableHeader}>
                <AppText style={s.team}>{group.name}</AppText>
                <AppText style={s.meta}>
                  P&nbsp;&nbsp; GD&nbsp;&nbsp; PTS
                </AppText>
              </View>
              {groupStandings.map((entry) => (
                <View style={s.groupTableRow} key={entry.team.id}>
                  <AppText numberOfLines={1} style={s.groupTeamName}>
                    {entry.team.name}
                  </AppText>
                  <AppText style={s.groupNumbers}>
                    {entry.played}&nbsp;&nbsp; {entry.goalDifference}
                    &nbsp;&nbsp; {entry.points}
                  </AppText>
                </View>
              ))}
              <AppText style={s.groupQualification}>
                Top two qualify for the knockout rounds
              </AppText>
            </View>
          );
        })}
      </View>
      <View style={s.stageTransition}>
        <Ionicons
          name={showKnockout ? "checkmark-circle" : "lock-closed"}
          size={20}
          color={showKnockout ? C.green : C.muted}
        />
        <AppText style={[s.body, { flex: 1 }]}>
          {showKnockout
            ? "Group results are confirmed. The knockout stage is seeded below."
            : "The knockout stage will be seeded from confirmed group positions."}
        </AppText>
      </View>
      {showKnockout ? (
        <>
          <KnockoutBracketView
            teams={[]}
            openingLabels={qualifierLabels}
            compactTitle
          />
        </>
      ) : null}
    </View>
  );
}

const competitionStandings = (teams = [], matches = []) => {
  const table = new Map(
    teams.map((team) => [
      team.id,
      {
        team,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      },
    ]),
  );
  matches
    .filter((match) => match.status === "completed" && match.result)
    .forEach((match) => {
      const home = table.get(match.homeTeamId);
      const away = table.get(match.awayTeamId);
      if (!home || !away) return;
      const homeScore = Number(match.result.homeScore || 0);
      const awayScore = Number(match.result.awayScore || 0);
      home.played += 1;
      away.played += 1;
      home.goalsFor += homeScore;
      home.goalsAgainst += awayScore;
      away.goalsFor += awayScore;
      away.goalsAgainst += homeScore;
      if (homeScore === awayScore) {
        home.draws += 1;
        away.draws += 1;
        home.points += 1;
        away.points += 1;
      } else if (homeScore > awayScore) {
        home.wins += 1;
        away.losses += 1;
        home.points += 3;
      } else {
        away.wins += 1;
        home.losses += 1;
        away.points += 3;
      }
    });
  return [...table.values()]
    .map((entry) => ({
      ...entry,
      goalDifference: entry.goalsFor - entry.goalsAgainst,
    }))
    .sort(
      (first, second) =>
        second.points - first.points ||
        second.goalDifference - first.goalDifference ||
        second.goalsFor - first.goalsFor ||
        first.team.name.localeCompare(second.team.name),
    );
};

const tournamentPlayerLeaders = (matches = []) => {
  const players = new Map();
  matches
    .filter((match) => match.status === "completed" && match.result)
    .flatMap((match) => match.result.events || [])
    .forEach((event) => {
      if (event.type === "Goal" && event.player) {
        const scorer = players.get(event.player) || {
          name: event.player,
          goals: 0,
          assists: 0,
        };
        scorer.goals += 1;
        players.set(event.player, scorer);
      }
      if (event.type === "Goal" && event.assister) {
        const assister = players.get(event.assister) || {
          name: event.assister,
          goals: 0,
          assists: 0,
        };
        assister.assists += 1;
        players.set(event.assister, assister);
      }
    });
  return [...players.values()].sort(
    (first, second) =>
      second.goals * 3 +
        second.assists * 2 -
        (first.goals * 3 + first.assists * 2) ||
      second.goals - first.goals ||
      first.name.localeCompare(second.name),
  );
};

const buildRoundRobinRounds = (teams) => {
  if (teams.length < 2) return [];
  const rotation = [...teams];
  if (rotation.length % 2) rotation.push(null);
  const rounds = [];
  for (let roundIndex = 0; roundIndex < rotation.length - 1; roundIndex += 1) {
    const fixtures = [];
    for (let index = 0; index < rotation.length / 2; index += 1) {
      const home = rotation[index];
      const away = rotation[rotation.length - 1 - index];
      if (home && away) fixtures.push({ home, away });
    }
    rounds.push(fixtures);
    rotation.splice(1, 0, rotation.pop());
  }
  return rounds;
};

function RoundRobinView({
  teams,
  matches = [],
  fixtureCycle = "Play once",
}) {
  const firstLegRounds = buildRoundRobinRounds(teams);
  const standings = competitionStandings(teams, matches);
  const rounds =
    fixtureCycle === "Home and away"
      ? [
          ...firstLegRounds,
          ...firstLegRounds.map((round) =>
            round.map((fixture) => ({
              home: fixture.away,
              away: fixture.home,
            })),
          ),
        ]
      : firstLegRounds;
  return (
    <View style={s.competitionStructure}>
      <View style={s.competitionSectionHeading}>
        <View style={{ flex: 1 }}>
          <AppText style={s.formSectionTitle}>League table</AppText>
          <AppText style={s.meta}>
            {fixtureCycle === "Home and away"
              ? "Every pairing has a home fixture and an away fixture"
              : "Every team plays every other team once"}
          </AppText>
        </View>
        <Ionicons name="list" size={23} color={C.red} />
      </View>
      <View style={s.roundRobinTable}>
        <View style={[s.roundRobinRow, s.roundRobinHead]}>
          <AppText style={[s.groupTeamName, { color: C.muted }]}>TEAM</AppText>
          <AppText style={s.roundRobinNumbers}>
            PL&nbsp; W&nbsp; D&nbsp; L&nbsp; GD&nbsp; PTS
          </AppText>
        </View>
        {standings.map((entry, index) => (
          <View style={s.roundRobinRow} key={entry.team.id}>
            <AppText style={s.groupTeamName} numberOfLines={1}>
              {index + 1}. {entry.team.name}
            </AppText>
            <AppText style={s.roundRobinNumbers}>
              {entry.played}&nbsp;&nbsp; {entry.wins}&nbsp;&nbsp;{" "}
              {entry.draws}&nbsp;&nbsp; {entry.losses}&nbsp;&nbsp;{" "}
              {entry.goalDifference}&nbsp;&nbsp;&nbsp; {entry.points}
            </AppText>
          </View>
        ))}
        {!teams.length ? (
          <View style={s.structureEmpty}>
            <AppText style={s.team}>No teams registered yet</AppText>
            <AppText style={s.body}>
              The table will begin as teams join this competition.
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText style={s.formSectionTitle}>Matchdays</AppText>
      {rounds.length ? (
        rounds.map((round, index) => (
          <View style={s.matchdayBlock} key={`round_${index}`}>
            <AppText style={s.bracketRoundTitle}>Matchday {index + 1}</AppText>
            {round.map((fixture) => (
              <View
                style={s.matchdayFixture}
                key={`${index}_${fixture.home.id}_${fixture.away.id}`}
              >
                <AppText style={s.matchdayTeam} numberOfLines={1}>
                  {fixture.home.name}
                </AppText>
                <AppText style={s.matchdayVersus}>VS</AppText>
                <AppText
                  style={[s.matchdayTeam, { textAlign: "right" }]}
                  numberOfLines={1}
                >
                  {fixture.away.name}
                </AppText>
              </View>
            ))}
          </View>
        ))
      ) : (
        <View style={s.structureEmpty}>
          <AppText style={s.team}>Fixtures need at least two teams</AppText>
          <AppText style={s.body}>
            Matchdays are generated automatically after another team joins.
          </AppText>
        </View>
      )}
    </View>
  );
}

function DayTournamentView({
  teams,
  matches = [],
  twoDays = false,
}) {
  return (
    <View style={s.competitionStructure}>
      <View style={s.dayPlan}>
        <View style={s.dayPlanItem}>
          <AppText style={[s.bracketRoundTitle, { color: C.gold }]}>
            {twoDays ? "Day 1" : "Morning"}
          </AppText>
          <AppText style={[s.team, { color: C.white }]}>Group matches</AppText>
          <AppText style={[s.meta, { color: "#CFD4DF" }]}>
            Every team gets an opening game
          </AppText>
        </View>
        <View style={s.dayPlanItem}>
          <AppText style={[s.bracketRoundTitle, { color: C.gold }]}>
            {twoDays ? "Day 2" : "Afternoon"}
          </AppText>
          <AppText style={[s.team, { color: C.white }]}>
            Knockout matches
          </AppText>
          <AppText style={[s.meta, { color: "#CFD4DF" }]}>
            Qualifiers play through to the final
          </AppText>
        </View>
      </View>
      <GroupStageView teams={teams} matches={matches} />
    </View>
  );
}

function TournamentResultsPanel({
  league,
  teams,
  matches,
  complete,
}) {
  const standings = competitionStandings(teams, matches);
  const verifiedResults = matches
    .filter((match) => match.status === "completed" && match.result)
    .sort((first, second) =>
      `${second.matchDate || ""} ${second.kickoff || ""}`.localeCompare(
        `${first.matchDate || ""} ${first.kickoff || ""}`,
      ),
    );
  const finalMatch = verifiedResults.find(
    (match) => match.competitionStage === "Final",
  );
  const finalWinnerId = finalMatch
    ? Number(finalMatch.result.homeScore || 0) >
      Number(finalMatch.result.awayScore || 0)
      ? finalMatch.homeTeamId
      : Number(finalMatch.result.awayScore || 0) >
          Number(finalMatch.result.homeScore || 0)
        ? finalMatch.awayTeamId
        : finalMatch.result.winnerTeamId
    : "";
  const winner =
    teams.find((team) => team.id === finalWinnerId) ||
    (league.competitionType === "Round robin" && complete
      ? standings[0]?.team
      : null);
  const runnerUp =
    finalMatch && winner
      ? teams.find(
          (team) =>
            team.id ===
            (finalMatch.homeTeamId === winner.id
              ? finalMatch.awayTeamId
              : finalMatch.homeTeamId),
        )
      : league.competitionType === "Round robin" && complete
        ? standings[1]?.team
        : null;
  const playerLeaders = tournamentPlayerLeaders(matches);
  const playerOfTournament = playerLeaders[0];
  return (
    <View style={s.tournamentResults}>
      <View style={s.competitionSectionHeading}>
        <View style={{ flex: 1 }}>
          <AppText style={s.formSectionTitle}>Results and honours</AppText>
          <AppText style={s.meta}>
            Only scores confirmed by both teams count here
          </AppText>
        </View>
        <Ionicons name="medal-outline" size={23} color={C.gold} />
      </View>
      {complete && winner ? (
        <View style={s.championPanel}>
          <Ionicons name="trophy" size={30} color={C.gold} />
          <View style={{ flex: 1 }}>
            <AppText style={s.championLabel}>CHAMPIONS</AppText>
            <AppText style={s.championName}>{winner.name}</AppText>
            {runnerUp ? (
              <AppText style={[s.meta, { color: "#D0D5E1" }]}>
                Runners up · {runnerUp.name}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={s.competitionStatusNote}>
          <Ionicons name="time-outline" size={19} color={C.red} />
          <AppText style={[s.body, { flex: 1 }]}>
            Honours are confirmed after every scheduled match has a verified
            result.
          </AppText>
        </View>
      )}
      {playerOfTournament ? (
        <View style={s.tournamentHonourRow}>
          <View style={s.playerAvatar}>
            <AppText style={s.playerAvatarText}>
              {initials(playerOfTournament.name)}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText style={s.team}>
              {complete
                ? "Player of the tournament"
                : "Current player leader"}
            </AppText>
            <AppText style={s.body}>{playerOfTournament.name}</AppText>
          </View>
          <AppText style={s.publicStatsValue}>
            {playerOfTournament.goals} G · {playerOfTournament.assists} A
          </AppText>
        </View>
      ) : null}
      <AppText style={s.settingsGroupTitle}>MATCH RESULTS</AppText>
      {verifiedResults.map((match) => (
        <View style={s.tournamentResultRow} key={match.id}>
          <View style={{ flex: 1 }}>
            <AppText style={s.meta}>
              {match.competitionStage || formatStoredDate(match.matchDate)}
            </AppText>
            <AppText style={s.team} numberOfLines={1}>
              {match.homeTeamName}
            </AppText>
          </View>
          <AppText style={s.tournamentResultScore}>
            {match.result.homeScore} : {match.result.awayScore}
          </AppText>
          <AppText
            style={[s.team, { flex: 1, textAlign: "right" }]}
            numberOfLines={1}
          >
            {match.awayTeamName}
          </AppText>
        </View>
      ))}
      {!verifiedResults.length ? (
        <View style={s.structureEmpty}>
          <AppText style={s.team}>No confirmed results yet</AppText>
          <AppText style={s.body}>
            Recorded scores appear after the opposing team confirms them.
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function MoreDetail({
  section,
  close,
  navigate,
  role,
  team,
  onUpdateTeam,
  publicProfiles = [],
  onAddPlayer,
  onRemovePlayer,
  teamJoinRequests = [],
  onAcceptJoinRequest,
  conversations = [],
  leagues = [],
  onJoinLeague,
  notifications = [],
  currentUid,
  matchChatRepairing = false,
  matchChatRepairFailed = false,
  onRetryMatchChats,
  onClearNotification,
  playerAssignments = [],
  teams = [],
  onStartPlayerChat,
  matches = [],
}) {
  useBackLayer(close);
  const [preferences, setPreferences] = useState({
    requests: true,
    squad: true,
    results: false,
  });
  const [leagueReview, setLeagueReview] = useState(null);
  const [selectedLeague, setSelectedLeague] = useState(null);
  const [playerSearch, setPlayerSearch] = useState("");
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [chatLoadError, setChatLoadError] = useState("");
  const [teamStatsPeriod, setTeamStatsPeriod] = useState("All time");
  useEffect(() => {
    if (!selectedLeague?.id) return;
    const refreshedLeague = leagues.find(
      (league) => league.id === selectedLeague.id,
    );
    if (refreshedLeague) setSelectedLeague(refreshedLeague);
  }, [leagues, selectedLeague?.id]);
  useEffect(() => {
    if (!selectedConversation?.id) return undefined;
    setChatLoadError("");
    markConversationRead(selectedConversation.id, currentUid).catch(() => {});
    return subscribeConversationMessages(
      selectedConversation.id,
      setMessages,
      () => {
        setMessages([]);
        setChatLoadError(
          actionErrorText(
            "Messages did not load.",
            "The conversation could not be reached.",
            "Check your connection and press Try again.",
          ),
        );
      },
    );
  }, [selectedConversation?.id, currentUid]);
  const chatThreads = conversations
    .filter((conversation) => conversation.archived !== true)
    .sort((first, second) => {
      const priority = { team: 0, match: 1, captains: 1, player: 2, direct: 2 };
      return (priority[first.scope] ?? 3) - (priority[second.scope] ?? 3);
    });
  const coachRecords = [];
  const leagueRecords = leagues;
  const savedTeamStats = teamStatsForPeriod(team, matches, teamStatsPeriod);
  const teamPlayers = publicProfiles.filter(
    (profile) =>
      profile.role === "Player" && team?.memberIds?.includes(profile.ownerId),
  );
  const leaderFor = (key) =>
    [...teamPlayers].sort(
      (first, second) => Number(second[key] || 0) - Number(first[key] || 0),
    )[0];
  const statsSummary = [
    [String(savedTeamStats.matches || 0), "PLAYED"],
    [String(savedTeamStats.wins || 0), "WINS"],
    [String(savedTeamStats.goalsFor || 0), "GOALS"],
    [String(savedTeamStats.points || 0), "POINTS"],
  ];
  const statLeaders = [
    ["football-outline", "Goals", leaderFor("goals"), "goals"],
    ["git-merge-outline", "Assists", leaderFor("assists"), "assists"],
    ["time-outline", "Minutes", leaderFor("minutes"), "minutes"],
  ].filter((item) => item[2]);
  const playerDirectory = prioritizeByLocation(
    publicProfiles.filter((profile) => {
      if (profile.role !== "Player") return false;
      const needle = playerSearch.trim().toLowerCase();
      if (!needle) return true;
      return `${profile.name || ""} ${profile.position || ""} ${profile.area || ""}`
        .toLowerCase()
        .includes(needle);
    }),
    team?.area,
  );
  const assignmentFor = (profile) =>
    playerAssignments.find((item) => item.userId === profile.ownerId);
  const teamNameFor = (profile) => {
    const assignment = assignmentFor(profile);
    return teams.find((item) => item.id === assignment?.teamId)?.name || "";
  };
  const coachDirectory = prioritizeByLocation(
    publicProfiles.filter((profile) => profile.role === "Coach"),
    team?.area,
  );
  const pendingJoinRequests = teamJoinRequests.filter(
    (request) =>
      request.teamId === team?.id &&
      !playerAssignments.some(
        (assignment) =>
          assignment.userId ===
          publicProfiles.find(
            (profile) => profile.id === request.playerProfileId,
          )?.ownerId,
      ),
  );
  const toggle = (key) =>
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  const detailDescriptions = {
    Chat: "Private team rooms and temporary game logistics conversations.",
    Team: "Your club identity, staff, ground and verified playing record.",
    Players: "Find registered players across your team and community.",
    Coaches: "Manage coaching staff, responsibilities and permissions.",
    Stats: "Team and player performance built from verified match events.",
    Leagues: "Competitions built for local teams and verified results.",
    Web: "Share your team, fixtures and results beyond the app.",
    Settings: "Control your team account, alerts and match preferences.",
    Notifications:
      "Requests and updates from teams, players and football partners.",
  };
  if (section === "Stats")
    return (
      <Community
        statsOnly
        close={close}
        team={team}
        teams={teams}
        matches={matches}
        leagues={leagues}
        publicProfiles={publicProfiles}
      />
    );
  if (section === "Team" && team)
    return (
      <TeamSettingsScreen
        team={team}
        close={close}
        onUpdateTeam={onUpdateTeam}
      />
    );
  if (section === "Chat" && selectedConversation)
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={KEYBOARD_MOVES}
      >
        <View style={s.subHeader}>
          <Pressable onPress={() => setSelectedConversation(null)}>
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>
              {selectedConversation.title || "PRIVATE CHAT"}
            </AppText>
            <AppText style={s.headerSub}>
              {selectedConversation.scope === "team"
                ? "TEAM MEMBERS ONLY"
                : selectedConversation.scope === "player"
                  ? "COACH AND PLAYER"
                  : "COACHES AND CAPTAINS · CLOSES AFTER MATCH"}
            </AppText>
          </View>
          {["player", "direct"].includes(selectedConversation.scope) ? (
            <Pressable
              onPress={() =>
                closeConversation(selectedConversation.id, currentUid)
                  .then(() => setSelectedConversation(null))
                  .catch(() =>
                    showActionError(
                      "The chat was not closed.",
                      "The close request did not finish.",
                      "Keep the chat open and try Close chat again.",
                    ),
                  )
              }
            >
              <AppText style={s.communitySeeAll}>CLOSE CHAT</AppText>
            </Pressable>
          ) : (
            <Ionicons name="lock-closed" size={18} color={C.green} />
          )}
        </View>
        <ChatScroll
          contentContainerStyle={s.conversationMessages}
        >
          {chatLoadError ? (
            <View style={s.chatNotice}>
              <Ionicons
                name="cloud-offline-outline"
                size={18}
                color="#9C2635"
              />
              <AppText style={[s.body, { flex: 1 }]}>{chatLoadError}</AppText>
            </View>
          ) : null}
          {!messages.length ? (
            <View style={s.chatEmpty}>
              <Ionicons name="chatbubble-outline" size={28} color={C.muted} />
              <AppText style={s.team}>Start the conversation</AppText>
              <AppText style={s.body}>
                Only the people named above can read these messages.
              </AppText>
            </View>
          ) : null}
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                s.chatBubble,
                message.senderId === currentUid && s.chatBubbleOwn,
              ]}
            >
              <AppText
                style={[
                  s.body,
                  message.senderId === currentUid && { color: C.white },
                ]}
              >
                {message.text}
              </AppText>
              <AppText
                style={[
                  s.chatMessageTime,
                  message.senderId === currentUid && s.chatMessageTimeOwn,
                ]}
              >
                {formatChatTime(message.createdAt)}
              </AppText>
            </View>
          ))}
        </ChatScroll>
        <ChatBox value={messageText} onChange={setMessageText} placeholder="Write a message" onSend={(text) => sendConversationMessage(selectedConversation.id, currentUid, text)} />
      </KeyboardAvoidingView>
    );
  if (section === "Leagues" && selectedLeague) {
    const leagueAwards = Array.isArray(selectedLeague.awards)
      ? selectedLeague.awards
      : selectedLeague.awards && typeof selectedLeague.awards === "object"
        ? Object.entries(selectedLeague.awards).map(([label, amount]) => ({
            id: label,
            label,
            amount,
          }))
        : [];
    const registeredTeams = (selectedLeague.teamIds || [])
      .map((teamId) => teams.find((item) => item.id === teamId))
      .filter(Boolean);
    const competitionType = selectedLeague.competitionType || "Round robin";
    const competitionMatches = matches.filter(
      (match) => match.competitionId === selectedLeague.id,
    );
    const competitionComplete =
      competitionMatches.length > 0 &&
      competitionMatches.every((match) => match.status === "completed");
    const distributedPrize = leagueAwards.reduce(
      (total, award) => total + Number(award.amount || 0),
      0,
    );
    const collectedEntryFees =
      registeredTeams.length * Number(selectedLeague.joiningFee || 0);
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setSelectedLeague(null)}>
            <Ionicons name="close" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>{selectedLeague.name}</AppText>
            <AppText style={s.headerSub}>COMPETITION CENTRE</AppText>
          </View>
        </View>
        <View style={s.formIntro}>
          <View style={s.competitionTitleRow}>
            <AppText style={[s.screenTitle, { flex: 1 }]}>
              {selectedLeague.competitionType || "Round robin"}
            </AppText>
            <View
              style={[
                s.statusBadge,
                competitionComplete
                  ? s.statusBadgeSuccess
                  : s.statusBadgePending,
              ]}
            >
              <AppText style={s.statusBadgeText}>
                {competitionComplete ? "COMPLETED" : "IN PROGRESS"}
              </AppText>
            </View>
          </View>
          <AppText style={s.body}>
            {selectedLeague.format} · {registeredTeams.length} of{" "}
            {selectedLeague.maxTeams || 0} teams · $
            {selectedLeague.joiningFee || 0} entry
          </AppText>
          {competitionType === "Round robin" ? (
            <AppText style={s.meta}>
              {selectedLeague.fixtureCycle || "Play once"} league schedule
            </AppText>
          ) : null}
        </View>
        <View style={s.communityListSection}>
          {competitionType === "Round robin" ? (
            <RoundRobinView
              teams={registeredTeams}
              matches={competitionMatches}
              fixtureCycle={selectedLeague.fixtureCycle || "Play once"}
            />
          ) : competitionType === "Knockout" ? (
            <KnockoutBracketView teams={registeredTeams} />
          ) : competitionType === "World Cup format" ? (
            <GroupStageView
              teams={registeredTeams}
              matches={competitionMatches}
            />
          ) : competitionType === "Two day tournament" ? (
            <DayTournamentView
              teams={registeredTeams}
              matches={competitionMatches}
              twoDays
            />
          ) : (
            <DayTournamentView
              teams={registeredTeams}
              matches={competitionMatches}
            />
          )}
          <TournamentResultsPanel
            league={selectedLeague}
            teams={registeredTeams}
            matches={competitionMatches}
            complete={competitionComplete}
          />
          <AppText style={s.settingsGroupTitle}>AWARDS AND MONEY</AppText>
          {leagueAwards.map((award) => (
            <View style={s.settingRow} key={award.id || award.label}>
              <AppText style={s.team}>{award.label}</AppText>
              <AppText style={s.transactionAmount}>
                ${award.amount || 0}
              </AppText>
            </View>
          ))}
          <View style={s.settingRow}>
            <AppText style={s.team}>Joining fee</AppText>
            <AppText style={s.transactionAmount}>
              ${selectedLeague.joiningFee || 0}
            </AppText>
          </View>
          <View style={s.prizeSummary}>
            <View>
              <AppText style={s.meta}>POTENTIAL FEE POOL</AppText>
              <AppText style={s.team}>${collectedEntryFees}</AppText>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <AppText style={s.meta}>PLANNED PRIZES</AppText>
              <AppText style={s.team}>${distributedPrize}</AppText>
            </View>
          </View>
          <AppText style={s.settingsGroupTitle}>RULES</AppText>
          <AppText style={s.body}>
            {selectedLeague.rules ||
              selectedLeague.rulesPreset ||
              "Community standard rules"}
          </AppText>
          <AppText style={s.settingsGroupTitle}>SPONSORS</AppText>
          <AppText style={s.body}>
            {selectedLeague.sponsor
              ? selectedLeague.sponsor
              : "No tournament sponsor added yet."}
          </AppText>
        </View>
      </ScrollView>
    );
  }
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={s.subHeader}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={
            "Back to More"
          }
        >
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>{section.toUpperCase()}</AppText>
          <AppText style={s.headerSub}>COMMUNITY FOOTBALL</AppText>
        </View>
      </View>
      <View style={s.screenIntro}>
        <AppText style={s.screenTitle}>{section}</AppText>
        <AppText style={s.body}>{detailDescriptions[section]}</AppText>
      </View>
      <View style={s.communityListSection}>
        {section === "Notifications" &&
          notifications.map((item) => (
            <View style={s.requestRow} key={item.id}>
              <View style={s.utilityIcon}>
                <Ionicons
                  name={
                    item.type === "team_challenge"
                      ? "shield-outline"
                      : "person-add-outline"
                  }
                  size={20}
                  color={C.red}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{item.title}</AppText>
                <AppText style={s.body}>{item.body}</AppText>
              </View>
              {!item.read ? <View style={s.unreadBadge} /> : null}
              <Pressable
                onPress={() => onClearNotification?.(item)}
                accessibilityLabel="Clear notification"
              >
                <Ionicons
                  name="close-circle-outline"
                  size={21}
                  color={C.muted}
                />
              </Pressable>
            </View>
          ))}
        {section === "Notifications" && !notifications.length ? (
          <View style={s.emptyState}>
            <Ionicons name="notifications-outline" size={30} color={C.muted} />
            <AppText style={s.team}>No notifications yet</AppText>
            <AppText style={s.body}>
              Team, player and referee requests will appear
              here.
            </AppText>
          </View>
        ) : null}
        {section === "Team" && role === "Coach" ? (
          <Pressable
            onPress={() => navigate("Create Team")}
            style={s.entityCreateButton}
            accessibilityRole="button"
            accessibilityLabel="Create team"
          >
            <View style={s.entityCreateIcon}>
              <Ionicons name="add" size={22} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.entityCreateTitle}>Create team</AppText>
              <AppText style={s.entityCreateCopy}>
                Set the badge, kit, colours, staff and home ground
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={19} color={C.red} />
          </Pressable>
        ) : null}
        {section === "Leagues" && role === "Coach" ? (
          <Pressable
            onPress={() => navigate("Create League")}
            style={s.entityCreateButton}
            accessibilityRole="button"
            accessibilityLabel="Create league"
          >
            <View style={s.entityCreateIcon}>
              <Ionicons name="add" size={22} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.entityCreateTitle}>Create league</AppText>
              <AppText style={s.entityCreateCopy}>
                Set rules, entry fees and prizes
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={19} color={C.red} />
          </Pressable>
        ) : null}
        {section === "Chat" &&
          chatThreads.map((item) => (
            <Pressable
              style={s.chatRow}
              key={item.id}
              onPress={() => setSelectedConversation(item)}
            >
              <View style={s.chatRoomIcon}>
                <Ionicons
                  name={
                    item.scope === "team"
                      ? "people-outline"
                      : ["match", "captains"].includes(item.scope)
                        ? "football-outline"
                        : "person-outline"
                  }
                  size={21}
                  color={C.red}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{item.title || "Conversation"}</AppText>
                <AppText style={s.body} numberOfLines={1}>
                  {item.lastMessage ||
                    (item.scope === "team"
                      ? "Private team room"
                      : item.scope === "player"
                        ? "Private coach and player conversation"
                        : "Game logistics · coaches and captains")}
                </AppText>
              </View>
              <View style={s.chatRoomState}>
                {conversationIsUnread(item, currentUid) ? (
                  <View style={s.unreadBadge} />
                ) : (
                  <View
                    style={[
                      s.confirmedDot,
                      ["match", "captains"].includes(item.scope) && {
                        backgroundColor: C.gold,
                      },
                    ]}
                  />
                )}
                <AppText style={s.chatRoomStateText}>
                  {["match", "captains"].includes(item.scope)
                    ? "MATCH ROOM"
                    : "OPEN"}
                </AppText>
              </View>
            </Pressable>
          ))}
        {section === "Chat" && !chatThreads.length ? (
          <View style={s.emptyState}>
            {matchChatRepairing ? (
              <ActivityIndicator color={C.red} />
            ) : (
              <Ionicons name="chatbubbles-outline" size={30} color={C.muted} />
            )}
            <AppText style={s.team}>
              {matchChatRepairing
                ? "Opening match conversations"
                : matchChatRepairFailed
                  ? "Match chat needs another try"
                  : "No conversations yet"}
            </AppText>
            <AppText style={s.body}>
              {matchChatRepairing
                ? "Confirmed fixtures are being connected to their private logistics rooms."
                : matchChatRepairFailed
                  ? "Your match is safe. Try opening its logistics room again."
                  : "Team and opponent messages will appear here."}
            </AppText>
            {matchChatRepairFailed ? (
              <Pressable style={s.outlineButton} onPress={onRetryMatchChats}>
                <AppText style={s.buttonText}>TRY AGAIN</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {section === "Team" && team && (
          <>
            <View style={s.teamProfileHero}>
              <CrestPreview
                shape={team.crest?.shape || 0}
                color={team.crest?.color || C.redDark}
                label={team.crest?.label || initials(team.name)}
              />
              <View style={{ flex: 1 }}>
                <AppText style={s.squadTeamName}>{team.name}</AppText>
                <AppText style={s.squadTeamMeta}>
                  {footballCategory(team)} · {team.ageGroup || "Senior"} ·{" "}
                  {team.area || "Area not added"}
                </AppText>
              </View>
            </View>
            <View style={s.playerMetricRow}>
              {[
                [String(team.stats?.players || 0), "PLAYERS"],
                [String(team.stats?.matches || 0), "MATCHES"],
                [String(team.stats?.wins || 0), "WINS"],
                [String(team.stats?.points || 0), "POINTS"],
              ].map((item) => (
                <View key={item[1]} style={s.playerMetric}>
                  <AppText style={s.playerMetricValue}>{item[0]}</AppText>
                  <AppText style={s.playerMetricLabel}>{item[1]}</AppText>
                </View>
              ))}
            </View>
            {[
              ["Home ground", team.ground?.name || "Not added"],
              ["Primary coach", team.coachName || "Not added"],
              [
                "Captain",
                team.captainIds?.length
                  ? `${team.captainIds.length} assigned`
                  : "Not assigned",
              ],
              ["Kit sponsor", team.sponsor || "No sponsor"],
            ].map((item) => (
              <Pressable
                key={item[0]}
                style={s.settingRow}
                onPress={() => Alert.alert(item[0], item[1])}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{item[0]}</AppText>
                  <AppText style={s.meta}>{item[1]}</AppText>
                </View>
                <Ionicons name="chevron-forward" color={C.muted} />
              </Pressable>
            ))}
          </>
        )}
        {section === "Players" ? (
          <>
            {pendingJoinRequests.length ? (
              <>
                <AppText style={s.settingsGroupTitle}>JOIN REQUESTS</AppText>
                {pendingJoinRequests.map((request) => {
                  const profile = publicProfiles.find(
                    (item) => item.id === request.playerProfileId,
                  );
                  if (!profile) return null;
                  return (
                    <View key={request.id} style={s.playerRow}>
                      <View style={s.playerAvatar}>
                        <AppText style={s.playerAvatarText}>
                          {initials(profile.name)}
                        </AppText>
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppText style={s.team}>{profile.name}</AppText>
                        <AppText style={s.meta}>
                          Wants to join · {profile.position || "Player"}
                        </AppText>
                      </View>
                      <Pressable
                        onPress={async () => {
                          try {
                            await onAcceptJoinRequest(request, profile);
                            Alert.alert(
                              "Request accepted",
                              `${profile.name} is now in your team.`,
                            );
                          } catch {
                            showActionError(
                              "The player request was not accepted.",
                              "The squad update did not finish.",
                              "Check your connection, reopen the request and accept again.",
                            );
                          }
                        }}
                        style={s.roleMiniButton}
                      >
                        <AppText style={s.roleMiniButtonText}>ACCEPT</AppText>
                      </Pressable>
                    </View>
                  );
                })}
              </>
            ) : null}
            <AppText style={s.settingsGroupTitle}>YOUR SQUAD</AppText>
            {publicProfiles
              .filter(
                (profile) =>
                  profile.role === "Player" &&
                  team?.memberIds?.includes(profile.ownerId),
              )
              .map((profile) => (
                <PersonSearchCard
                  key={`squad-${profile.id}`}
                  profile={profile}
                  status="YOUR PLAYER"
                  teamName={team?.name}
                  action={
                    <Pressable
                      style={[s.roleMiniButton, s.declineButton]}
                      onPress={() => onRemovePlayer(profile)}
                    >
                      <AppText
                        style={[s.roleMiniButtonText, { color: C.redDark }]}
                      >
                        REMOVE
                      </AppText>
                    </Pressable>
                  }
                />
              ))}
            {!publicProfiles.some(
              (profile) =>
                profile.role === "Player" &&
                team?.memberIds?.includes(profile.ownerId),
            ) ? (
              <View style={s.emptyState}>
                <Ionicons name="shirt-outline" size={28} color={C.muted} />
                <AppText style={s.team}>No players in the squad yet</AppText>
                <AppText style={s.body}>
                  Accepted players will appear here and in the formation.
                </AppText>
              </View>
            ) : null}
            <AppText style={s.settingsGroupTitle}>FIND PLAYERS</AppText>
            <TextInput
              value={playerSearch}
              onChangeText={setPlayerSearch}
              placeholder="Search name, position or area"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            {playerDirectory.map((profile) => {
              const added = team?.memberIds?.includes(profile.ownerId);
              const assignedTeamName = teamNameFor(profile);
              return (
                <PersonSearchCard
                  key={profile.id}
                  profile={profile}
                  status={assignedTeamName ? "WITH A TEAM" : "AVAILABLE"}
                  teamName={assignedTeamName}
                  action={
                    <Pressable
                      onPress={async () => {
                        if (added) {
                          Alert.alert(
                            "Remove player",
                            `Remove ${profile.name} from this team and its group chat?`,
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Remove",
                                style: "destructive",
                                onPress: () =>
                                  onRemovePlayer(profile).catch(() =>
                                    showActionError(
                                      "The player was not removed.",
                                      "The squad update did not finish.",
                                      "Check your connection and remove the player again.",
                                    ),
                                  ),
                              },
                            ],
                          );
                          return;
                        }
                        if (assignedTeamName) {
                          await onStartPlayerChat(profile);
                          return;
                        }
                        try {
                          await onAddPlayer(profile);
                          Alert.alert(
                            "Player added",
                            `${profile.name} is now in your team.`,
                          );
                        } catch {
                          showActionError(
                            "The player was not added.",
                            "The squad update did not finish.",
                            "Check the player’s team status and connection, then add again.",
                          );
                        }
                      }}
                      style={[s.roleMiniButton, added && s.declineButton]}
                    >
                      <AppText
                        style={[
                          s.roleMiniButtonText,
                          added && { color: C.redDark },
                        ]}
                      >
                        {added
                          ? "REMOVE"
                          : assignedTeamName
                            ? "DISCUSS MOVE"
                            : "ADD"}
                      </AppText>
                    </Pressable>
                  }
                  secondaryAction={
                    !added ? (
                      <Pressable
                        style={s.outlineButton}
                        onPress={() => onStartPlayerChat(profile)}
                      >
                        <AppText style={s.buttonText}>MESSAGE</AppText>
                      </Pressable>
                    ) : null
                  }
                />
              );
            })}
            {!playerDirectory.length ? (
              <View style={s.emptyState}>
                <Ionicons name="people-outline" size={30} color={C.muted} />
                <AppText style={s.team}>No matching players</AppText>
                <AppText style={s.body}>
                  Players with saved profiles will appear here. Use an invite
                  only when the player is not already using Grassroots.
                </AppText>
              </View>
            ) : null}
          </>
        ) : null}
        {section === "Coaches" &&
          coachDirectory.map((profile, index) => (
            <View style={s.playerRow} key={profile.id}>
              <View
                style={[
                  s.playerAvatar,
                  index === 0 && { backgroundColor: C.redDark },
                ]}
              >
                <AppText
                  style={[
                    s.playerAvatarText,
                    index === 0 && { color: "white" },
                  ]}
                >
                  {initials(profile.name)}
                </AppText>
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{profile.name}</AppText>
                <AppText style={s.meta}>
                  {profile.qualification || "Qualification not added"} ·{" "}
                  {profile.area || "Area not added"}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" color={C.muted} />
            </View>
          ))}
        {section === "Coaches" && !coachDirectory.length ? (
          <View style={s.emptyState}>
            <Ionicons name="clipboard-outline" size={30} color={C.muted} />
            <AppText style={s.team}>No coaching staff added</AppText>
            <AppText style={s.body}>
              Invite coaches and choose their permissions.
            </AppText>
          </View>
        ) : null}
        {section === "Stats" && (
          <>
            <View style={s.statsScopeHeader}>
              <View style={s.statsScopeIcon}>
                <Ionicons name="shield-outline" size={22} color={C.red} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Team statistics</AppText>
                <AppText style={s.body}>
                  Public club record for {team?.name || "your team"}. Anyone can
                  view confirmed statistics.
                </AppText>
              </View>
            </View>
            <StatsPeriodControl
              value={teamStatsPeriod}
              onChange={setTeamStatsPeriod}
            />
            <View style={s.statsSummaryStrip}>
              {statsSummary.map((item) => (
                <View key={item[1]} style={s.playerMetric}>
                  <AppText style={s.playerMetricValue}>{item[0]}</AppText>
                  <AppText style={s.playerMetricLabel}>{item[1]}</AppText>
                </View>
              ))}
            </View>
            <AppText style={s.settingsGroupTitle}>TEAM RECORD</AppText>
            <View style={s.teamStatsGrid}>
              {[
                ["PL", savedTeamStats.matches || 0],
                ["W", savedTeamStats.wins || 0],
                ["D", savedTeamStats.draws || 0],
                ["L", savedTeamStats.losses || 0],
                ["GF", savedTeamStats.goalsFor || 0],
                ["GA", savedTeamStats.goalsAgainst || 0],
                [
                  "GD",
                  Number(savedTeamStats.goalsFor || 0) -
                    Number(savedTeamStats.goalsAgainst || 0),
                ],
                ["PTS", savedTeamStats.points || 0],
              ].map(([label, value]) => (
                <View style={s.teamStatCell} key={label}>
                  <AppText style={s.teamStatValue}>{value}</AppText>
                  <AppText style={s.teamStatLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <View style={s.teamPpgRow}>
              <AppText style={s.meta}>POINTS PER GAME</AppText>
              <AppText style={s.team}>
                {Number(savedTeamStats.matches || 0)
                  ? (
                      Number(savedTeamStats.points || 0) /
                      Number(savedTeamStats.matches)
                    ).toFixed(2)
                  : "0.00"}
              </AppText>
            </View>
            <AppText style={s.settingsGroupTitle}>TEAM LEADERS</AppText>
            {statLeaders.map((item) => (
              <View key={item[1]} style={s.statLeaderRow}>
                <View style={s.utilityIcon}>
                  <Ionicons
                    name={item[0]}
                    size={20}
                    color={item[1] === "Yellow cards" ? "#D9A516" : C.red}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={s.meta}>{item[1].toUpperCase()}</AppText>
                  <AppText style={s.team}>{item[2].name}</AppText>
                </View>
                <AppText style={s.statLeaderValue}>
                  {Number(item[2][item[3]] || 0)}
                </AppText>
              </View>
            ))}
            {!Number(savedTeamStats.matches || 0) && !teamPlayers.length ? (
              <View style={s.emptyState}>
                <Ionicons
                  name="stats-chart-outline"
                  size={30}
                  color={C.muted}
                />
                <AppText style={s.team}>No statistics yet</AppText>
                <AppText style={s.body}>
                  Verified match events will build team statistics.
                </AppText>
              </View>
            ) : null}
            <View style={s.statsNotice}>
              <Ionicons
                name="information-circle-outline"
                color={C.red}
                size={22}
              />
              <AppText style={s.body}>
                Only captain-confirmed match events count toward official
                statistics.
              </AppText>
            </View>
          </>
        )}
        {section === "Leagues" && (
          <>
            <View style={s.leagueSafety}>
              <Ionicons
                name="shield-checkmark-outline"
                size={25}
                color={C.red}
              />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>
                  One active league per match day
                </AppText>
                <AppText style={s.body}>
                  Grassroots checks fixture, registration and payment conflicts
                  before a request is sent.
                </AppText>
              </View>
            </View>
            {leagueReview ? (
              <View style={s.leagueReviewPanel}>
                <View style={s.formTitleRow}>
                  <AppText style={s.formSectionTitle}>{leagueReview}</AppText>
                  <Pressable
                    onPress={() => setLeagueReview(null)}
                    accessibilityLabel="Close league check"
                  >
                    <Ionicons name="close" size={20} />
                  </Pressable>
                </View>
                {[
                  [
                    "calendar-outline",
                    "Schedule",
                    "Conflicts with your current Sunday league",
                  ],
                  [
                    "people-outline",
                    "Player registration",
                    "18 players are registered elsewhere",
                  ],
                  [
                    "wallet-outline",
                    "Subscriptions",
                    "No payment will be taken now",
                  ],
                ].map((item, index) => (
                  <View key={item[1]} style={s.checklistRow}>
                    <View style={s.utilityIcon}>
                      <Ionicons
                        name={item[0]}
                        color={index === 2 ? C.green : C.red}
                        size={20}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText style={s.team}>{item[1]}</AppText>
                      <AppText style={s.meta}>{item[2]}</AppText>
                    </View>
                  </View>
                ))}
                <View style={[s.saveLineupButton, s.buttonDisabled]}>
                  <AppText style={s.saveLineupText}>
                    RESOLVE CONFLICTS FIRST
                  </AppText>
                </View>
              </View>
            ) : null}
            {leagueRecords.map((item) => {
              const joinedTeamCount = new Set(item.teamIds || []).size;
              const itemMatches = matches.filter(
                (match) => match.competitionId === item.id,
              );
              const competitionComplete =
                itemMatches.length > 0 &&
                itemMatches.every((match) => match.status === "completed");
              const leagueIsFull =
                joinedTeamCount >= Number(item.maxTeams || Infinity);
              const categoryMismatch =
                Boolean(team?.id) && !sameFootballCategory(item, team);
              return (
                <Pressable
                  style={s.league}
                  key={item.id}
                  onPress={() => setSelectedLeague(item)}
                >
                  <View style={s.leagueIcon}>
                    <AppText style={s.primaryText}>
                      {initials(item.name)}
                    </AppText>
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText style={s.team}>{item.name}</AppText>
                    <AppText style={s.categoryBadgeText}>
                      {footballCategory(item)}
                    </AppText>
                    <AppText style={s.meta}>
                      {item.competitionType || "Round robin"} · {item.format}
                  </AppText>
                  <AppText style={s.meta}>
                    {competitionComplete
                      ? "COMPLETED"
                      : (item.visibility || "public").toUpperCase()}{" "}
                    ·{" "}
                    {joinedTeamCount} of {item.maxTeams || "∞"} teams · $
                      {item.joiningFee || 0}
                    </AppText>
                  </View>
                  {item.ownerId === currentUid && !competitionComplete ? (
                    <Pressable
                      onPress={async () => {
                        const link = `friendlies://join-league?league=${encodeURIComponent(item.id)}`;
                        await Clipboard.setStringAsync(link);
                        Alert.alert(
                          "League link copied",
                          `Share this with coaches so they can open ${item.name} and request to join.`,
                        );
                      }}
                      style={s.join}
                    >
                      <AppText style={s.buttonText}>SHARE</AppText>
                    </Pressable>
                  ) : (
                    <Pressable
                      disabled={
                        !team?.id ||
                        competitionComplete ||
                        item.teamIds?.includes(team.id) ||
                        leagueIsFull ||
                        categoryMismatch ||
                        (item.visibility === "private" &&
                          !(item.invitedUserIds || []).includes(currentUid))
                      }
                      onPress={() =>
                        onJoinLeague(item).catch((error) =>
                          showActionError(
                            "The team did not join the competition.",
                            plainError(error) || "The join request did not finish.",
                            "Check eligibility and available places, then join again.",
                          ),
                        )
                      }
                      style={s.join}
                    >
                      <AppText style={s.buttonText}>
                        {competitionComplete
                          ? "COMPLETED"
                          : item.teamIds?.includes(team?.id)
                            ? "JOINED"
                          : categoryMismatch
                            ? "OTHER CATEGORY"
                          : item.visibility === "private" &&
                              !(item.invitedUserIds || []).includes(currentUid)
                            ? "INVITE ONLY"
                            : leagueIsFull
                              ? "FULL"
                              : "JOIN"}
                      </AppText>
                    </Pressable>
                  )}
                </Pressable>
              );
            })}
            {!leagueRecords.length ? (
              <View style={s.emptyState}>
                <Ionicons name="trophy-outline" size={30} color={C.muted} />
                <AppText style={s.team}>No leagues yet</AppText>
                <AppText style={s.body}>
                  Create a league or join one when registrations open.
                </AppText>
              </View>
            ) : null}
          </>
        )}
        {section === "Settings" && (
          <>
            <AppText style={s.settingsGroupTitle}>MATCH ALERTS</AppText>
            {[
              ["requests", "Match requests", "Challenges and opponent replies"],
              ["squad", "Squad availability", "Player responses and reminders"],
              [
                "results",
                "Result confirmations",
                "Captain verification updates",
              ],
            ].map((item) => (
              <Pressable
                key={item[0]}
                style={s.settingRow}
                onPress={() => toggle(item[0])}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{item[1]}</AppText>
                  <AppText style={s.meta}>{item[2]}</AppText>
                </View>
                <View
                  style={[
                    s.toggleTrack,
                    preferences[item[0]] && s.toggleTrackActive,
                  ]}
                >
                  <View
                    style={[
                      s.toggleKnob,
                      preferences[item[0]] && s.toggleKnobActive,
                    ]}
                  />
                </View>
              </Pressable>
            ))}
            <AppText style={s.settingsGroupTitle}>ACCOUNT</AppText>
            {[
              ["Team profile", team?.name || "No team created"],
              ["Home area", team?.area || "Not added"],
              ["Privacy", "Captains can contact us"],
            ].map((item) => (
              <Pressable
                style={s.settingRow}
                key={item[0]}
                onPress={() => Alert.alert(item[0], item[1])}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{item[0]}</AppText>
                  <AppText style={s.meta}>{item[1]}</AppText>
                </View>
                <Ionicons name="chevron-forward" color={C.muted} />
              </Pressable>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function RoleToolScreen({
  section,
  role,
  close,
  team,
  publicProfiles = [],
  onAddPlayer,
  onSendProfileRequest,
}) {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const [inviteType, setInviteType] = useState("Player");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [joinRequests, setJoinRequests] = useState([]);
  const descriptions = {
    "Invite People": "Bring players, coaches and referees into Grassroots.",
  };
  const inviteMatches = publicProfiles
    .filter((profile) => profile.role === inviteType)
    .filter((profile) => {
      const needle = contact.trim().toLowerCase();
      if (!needle) return false;
      return `${profile.name || ""} ${profile.area || ""} ${profile.position || ""}`
        .toLowerCase()
        .includes(needle);
    })
    .slice(0, 8);
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      <View style={s.subHeader}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Back to More"
        >
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>{section.toUpperCase()}</AppText>
          <AppText style={s.headerSub}>{role.toUpperCase()} WORKSPACE</AppText>
        </View>
      </View>
      <View style={s.formIntro}>
        <AppText style={s.screenTitle}>{section}</AppText>
        <AppText style={s.body}>{descriptions[section]}</AppText>
      </View>
      {section === "Invite People" && (
        <View style={s.communityListSection}>
          <View style={s.communitySegments}>
            {["Player", "Coach", "Referee"].map((item) => (
              <Pressable
                key={item}
                onPress={() => {
                  setInviteType(item);
                  setSent(false);
                }}
                style={[
                  s.communitySegment,
                  inviteType === item && s.communitySegmentActive,
                ]}
              >
                <AppText
                  style={[
                    s.communitySegmentText,
                    inviteType === item && s.communitySegmentTextActive,
                  ]}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
          <View style={s.invitePanel}>
            <AppText style={s.inviteHeading}>
              Find a {inviteType.toLowerCase()}
            </AppText>
            <AppText style={s.inviteSubheading}>
              Search people already using the app. Use the team link only when
              they are not here yet.
            </AppText>
            <View style={s.inviteSearch}>
              <Ionicons name="search-outline" size={19} color={C.muted} />
              <TextInput
                value={contact}
                onChangeText={(value) => {
                  setContact(value);
                  setSent(false);
                  setSelectedProfile(null);
                }}
                style={s.inviteSearchInput}
                placeholder={`Name, position or area`}
                placeholderTextColor={C.muted}
                autoCapitalize="words"
                returnKeyType="search"
              />
            </View>
            {inviteMatches.map((profile) => (
              <Pressable
                key={profile.id}
                onPress={() => setSelectedProfile(profile)}
                style={[
                  s.inviteResultRow,
                  selectedProfile?.id === profile.id &&
                    s.inviteResultRowSelected,
                ]}
              >
                {profile.profileImage ? (
                  <Image
                    source={{
                      uri:
                        typeof profile.profileImage === "string"
                          ? profile.profileImage
                          : profile.profileImage.uri,
                    }}
                    style={s.inviteAvatar}
                  />
                ) : (
                  <View style={s.inviteAvatarFallback}>
                    <AppText style={s.inviteAvatarText}>
                      {initials(profile.name)}
                    </AppText>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <AppText style={s.inviteResultName} numberOfLines={1}>
                    {profile.name}
                  </AppText>
                  <AppText style={s.inviteResultMeta} numberOfLines={2}>
                    {[
                      profile.position || profile.role,
                      profile.ageBand,
                      profile.area || "Area not added",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </AppText>
                </View>
                <Ionicons
                  name={
                    selectedProfile?.id === profile.id
                      ? "checkmark-circle"
                      : "add-circle-outline"
                  }
                  size={22}
                  color={C.red}
                />
              </Pressable>
            ))}
            {contact.trim() && !inviteMatches.length ? (
              <AppText style={s.formHelp}>
                No matching profile. Use the team link below for someone new.
              </AppText>
            ) : null}
            <Pressable
              disabled={!selectedProfile || sent || inviteBusy}
              onPress={async () => {
                if (!selectedProfile) return;
                setInviteBusy(true);
                try {
                  if (inviteType === "Player")
                    await onAddPlayer(selectedProfile);
                  else await onSendProfileRequest(selectedProfile, inviteType);
                  setSent(true);
                  setContact("");
                  setSelectedProfile(null);
                } catch {
                  showActionError(
                    "The person was not added.",
                    "The invitation or membership update did not finish.",
                    "Check the selected person and connection, then add again.",
                  );
                } finally {
                  setInviteBusy(false);
                }
              }}
              style={[
                s.saveLineupButton,
                sent && s.saveLineupButtonSaved,
                (!selectedProfile || inviteBusy) && s.buttonDisabled,
              ]}
            >
              {inviteBusy ? (
                <ActivityIndicator color={C.white} />
              ) : (
                <Ionicons
                  name={sent ? "checkmark-circle" : "person-add-outline"}
                  size={18}
                  color="white"
                />
              )}
              <AppText style={s.saveLineupText}>
                {inviteBusy
                  ? "ADDING"
                  : sent
                    ? inviteType === "Player"
                      ? "PLAYER ADDED"
                      : "REQUEST SENT"
                    : selectedProfile
                      ? inviteType === "Player"
                        ? "ADD PLAYER"
                        : `SEND ${inviteType.toUpperCase()} REQUEST`
                      : "CHOOSE SOMEONE ABOVE"}
              </AppText>
            </Pressable>
            <View style={s.inviteDivider}>
              <View style={s.inviteDividerLine} />
              <AppText style={s.inviteDividerText}>
                OR INVITE SOMEONE NEW
              </AppText>
              <View style={s.inviteDividerLine} />
            </View>
            <Pressable
              style={[s.outlineButton, compact && { paddingHorizontal: 10 }]}
              onPress={async () => {
                if (!team?.id) {
                  Alert.alert(
                    "Create a team first",
                    "A team link needs a saved team.",
                  );
                  return;
                }
                const link = `friendlies://join-team?team=${encodeURIComponent(team.id)}`;
                await Clipboard.setStringAsync(link);
                Alert.alert(
                  "Team link copied",
                  `This link opens ${team.name} in Grassroots so the person can request to join:\n\n${link}`,
                );
              }}
            >
              <Ionicons name="link-outline" size={18} />
              <AppText style={s.buttonText}>COPY TEAM INVITATION</AppText>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function GrassrootsHub({
  team,
  currentUid,
  role = "Coach",
  matches = [],
  challenges = [],
  grounds = [],
  opportunities = [],
  onCreateGround,
  onConfirmGround,
  onCreateOpportunity,
  onChangeOpportunityStatus,
  onAskOpportunity,
  onReportOpportunity,
  onSubmitSafetyReport,
  onUpdateTeam,
  onMessageOwner,
  close,
}) {
  const [view, setView] = useState("Trust");
  const [saving, setSaving] = useState(false);
  const [addingGround, setAddingGround] = useState(false);
  const [placeFilter, setPlaceFilter] = useState("All");
  const [places, setPlaces] = useState([]);
  const [placesState, setPlacesState] = useState("idle");
  const placesCentre =
    (team?.ground?.pinned || team?.ground?.name) && team?.ground?.coordinate
      ? team.ground.coordinate
      : placeCoordinate(
          team?.location?.country,
          team?.location?.province,
          team?.location?.city,
        );
  const placesKey = placesCentre
    ? `${placesCentre.latitude.toFixed(2)},${placesCentre.longitude.toFixed(2)}`
    : "";
  useEffect(() => {
    if (view !== "Grounds") return;
    if (!placesCentre) {
      setPlacesState("nolocation");
      return;
    }
    let active = true;
    setPlacesState("loading");
    loadNearbyPlayingPlaces(placesCentre)
      .then((items) => {
        if (!active) return;
        setPlaces(items);
        setPlacesState("ready");
      })
      .catch(() => active && setPlacesState("failed"));
    return () => {
      active = false;
    };
  }, [view, placesKey]);
  const shownPlaces = places.filter((place) =>
    placeFilter === "All"
      ? true
      : placeFilter === "Schools"
        ? place.kind === "School"
        : place.kind !== "School",
  );
  const [ground, setGround] = useState({
    name: "",
    area: team?.area || "",
    landmark: "",
    surface: "Open ground",
    access: "Community use",
    facilities: [],
    notes: "",
  });
  const [opportunity, setOpportunity] = useState({
    type: "Friendly wanted",
    title: "",
    area: team?.area || "",
    date: "",
    ageGroup: "Open age",
    playingLevel: "Any level",
    wantedRole: "Any role",
    details: "",
  });
  const [opportunityFilter, setOpportunityFilter] = useState({
    ageGroup: "All ages",
    playingLevel: "All levels",
    wantedRole: "All roles",
    date: "",
  });
  const [questionFor, setQuestionFor] = useState("");
  const [opportunityQuestion, setOpportunityQuestion] = useState("");
  const [safety, setSafety] = useState({
    category: "Safeguarding concern",
    urgency: "Needs follow-up",
    details: "",
  });
  const [safetyContact, setSafetyContact] = useState({
    name: team?.safeguardingContact?.name || "",
    contact: team?.safeguardingContact?.contact || "",
  });
  const [rules, setRules] = useState({
    preset: team?.communityRules?.preset || "11-a-side",
    playersPerSide: String(team?.communityRules?.playersPerSide || 11),
    durationMinutes: String(team?.communityRules?.durationMinutes || 90),
    periodType: team?.communityRules?.periodType || "Two halves",
    halftimeMinutes: String(team?.communityRules?.halftimeMinutes || 10),
    substitutions:
      team?.communityRules?.substitutions || "Return substitutions",
    offside: team?.communityRules?.offside || "Agree before kickoff",
    referee: team?.communityRules?.referee || "Community referee is okay",
    discipline:
      team?.communityRules?.discipline || "Cards and calm-down breaks",
    drawResolution: team?.communityRules?.drawResolution || "Draw stands",
    mercyRule: team?.communityRules?.mercyRule || "No mercy rule",
  });
  const teamMatches = matches.filter((match) =>
    match.participantTeamIds?.includes(team?.id),
  );
  const completed = teamMatches.filter(
    (match) => match.status === "completed",
  ).length;
  const arranged = challenges.filter(
    (challenge) =>
      challenge.senderTeamId === team?.id ||
      challenge.recipientTeamId === team?.id,
  );
  const cancelledMatches = teamMatches.filter(
    (match) => match.status === "cancelled",
  );
  const mutuallyAgreed = cancelledMatches.filter(
    (match) => match.cancellationMutuallyAgreed === true,
  ).length;
  const withNotice = cancelledMatches.filter(
    (match) => match.cancellationType === "with_notice",
  ).length;
  const lateCancellations = cancelledMatches.filter(
    (match) => match.cancellationType === "late",
  ).length;
  const confirmedNoShows = cancelledMatches.filter(
    (match) =>
      match.cancellationType === "no_show" &&
      match.cancellationPenaltyTeamIds?.includes(team?.id),
  ).length;
  const overdueDisputes = teamMatches.filter(
    (match) =>
      ["open", "awaiting_confirmation"].includes(match.resultDisputeStatus) &&
      match.resultCorrectionDeadline &&
      Date.now() > new Date(match.resultCorrectionDeadline).getTime() &&
      match.disputePenaltyTeamIds?.includes(team?.id),
  ).length;
  const disputesResolved = teamMatches.filter(
    (match) =>
      match.resultDisputeStatus === "resolved" && match.activeDisputeId,
  ).length;
  const timestampMs = (value) =>
    value?.toMillis?.() ||
    (value?.seconds ? value.seconds * 1000 : new Date(value || 0).getTime());
  const responseTimes = arranged
    .map((challenge) => {
      const created = timestampMs(challenge.createdAt);
      const responded = timestampMs(challenge.respondedAt);
      return created && responded && responded >= created
        ? responded - created
        : null;
    })
    .filter((value) => value != null);
  const averageResponseHours = responseTimes.length
    ? Math.round(
        responseTimes.reduce((total, value) => total + value, 0) /
          responseTimes.length /
          (60 * 60 * 1000),
      )
    : null;
  const cancelled = cancelledMatches.length;
  const reliabilityBase = completed + cancelled;
  const completionRate = reliabilityBase
    ? Math.round((completed / reliabilityBase) * 100)
    : 0;
  const latestProblemTime = Math.max(
    0,
    ...teamMatches
      .filter(
        (match) =>
          match.cancellationPenaltyTeamIds?.includes(team?.id) ||
          (match.disputePenaltyTeamIds?.includes(team?.id) &&
            ["open", "awaiting_confirmation"].includes(
              match.resultDisputeStatus,
            )),
      )
      .map((match) => timestampMs(match.updatedAt)),
  );
  const recoveryMatches = latestProblemTime
    ? teamMatches.filter(
        (match) =>
          match.status === "completed" &&
          timestampMs(match.completedAt || match.updatedAt) > latestProblemTime,
      ).length
    : completed;
  const nearbyGrounds = prioritizeByLocation(grounds, team?.area);
  const nearbyOpportunities = prioritizeByLocation(
    opportunities.filter(
      (item) =>
        !["closed", "expired"].includes(item.status) &&
        (item.status !== "paused" || item.ownerId === currentUid) &&
        (opportunityFilter.ageGroup === "All ages" ||
          item.ageGroup === opportunityFilter.ageGroup) &&
        (opportunityFilter.playingLevel === "All levels" ||
          item.playingLevel === opportunityFilter.playingLevel) &&
        (opportunityFilter.wantedRole === "All roles" ||
          item.wantedRole === opportunityFilter.wantedRole) &&
        (!opportunityFilter.date || item.date === opportunityFilter.date),
    ),
    team?.area,
  );
  const toggleFacility = (facility) =>
    setGround((current) => ({
      ...current,
      facilities: current.facilities.includes(facility)
        ? current.facilities.filter((item) => item !== facility)
        : [...current.facilities, facility],
    }));
  const submit = async (action, clear) => {
    setSaving(true);
    try {
      await action();
      clear();
    } finally {
      setSaving(false);
    }
  };
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 36 }}
    >
      <View style={s.subHeader}>
        <Pressable onPress={close} accessibilityLabel="Back to more tools">
          <Ionicons name="arrow-back" size={23} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Grassroots Hub</AppText>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.grassrootsTabs}
      >
        {["Trust", "Grounds", "Rules", "Safety", "Opportunities"].map(
          (item) => (
            <Pressable
              key={item}
              onPress={() => setView(item)}
              style={[s.grassrootsTab, view === item && s.grassrootsTabActive]}
            >
              <AppText
                style={[
                  s.grassrootsTabText,
                  view === item && s.grassrootsTabTextActive,
                ]}
              >
                {item}
              </AppText>
            </Pressable>
          ),
        )}
      </ScrollView>
      {view === "Trust" ? (
        <View style={s.communityListSection}>
          <View style={s.profileRecordStrip}>
            {[
              [completed, "PLAYED"],
              [disputesResolved, "DISPUTES RESOLVED"],
              [
                averageResponseHours == null ? "—" : `${averageResponseHours}h`,
                "AVG RESPONSE",
              ],
            ].map(([value, label]) => (
              <View style={s.profileRecordItem} key={label}>
                <AppText style={s.profileRecordValue}>{value}</AppText>
                <AppText style={s.playerMetricLabel}>{label}</AppText>
              </View>
            ))}
          </View>
          <View style={s.settingRow}>
            <View style={{ flex: 1 }}>
              <AppText style={s.team}>Fixture completion</AppText>
              <AppText style={s.meta}>
                {reliabilityBase
                  ? `${completed} of ${reliabilityBase} games played`
                  : "No games yet"}
              </AppText>
            </View>
            <AppText style={s.reliabilityValue}>{completionRate}%</AppText>
          </View>
          {[
            ["Cancelled early", withNotice],
            ["Cancelled late", lateCancellations],
            ["Agreed cancellations", mutuallyAgreed],
            ["No-shows", confirmedNoShows],
            ["Overdue corrections", overdueDisputes],
          ].map(([title, value]) => (
            <View style={s.settingRow} key={title}>
              <AppText style={[s.team, { flex: 1 }]}>{title}</AppText>
              <AppText style={s.reliabilityValue}>{value}</AppText>
            </View>
          ))}
        </View>
      ) : null}
      {view === "Grounds" ? (
        <View style={s.communityListSection}>
          <View style={s.grassrootsLead}>
            <AppText style={s.screenTitle}>Places to play near you</AppText>
          </View>
          <View style={s.optionWrap}>
            {["All", "Pitches", "Schools"].map((item) => (
              <Pressable
                key={item}
                onPress={() => setPlaceFilter(item)}
                style={[s.formChoice, placeFilter === item && s.formChoiceActive]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    placeFilter === item && s.formChoiceTextActive,
                  ]}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
          {placesState === "loading" ? (
            <SportWait />
          ) : null}
          {placesState === "nolocation" ? (
            <AppText style={s.body}>
              Add your team's town (Team settings) to see places near you.
            </AppText>
          ) : null}
          {placesState === "failed" ? (
            <AppText style={s.body}>
              Could not load places. Check your connection and open this page again.
            </AppText>
          ) : null}
          {shownPlaces.slice(0, 25).map((place) => (
            <View style={s.groundRow} key={place.id}>
              <View style={s.utilityIcon}>
                <Ionicons
                  name={place.kind === "School" ? "school-outline" : "football-outline"}
                  size={21}
                  color={C.red}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{place.name}</AppText>
                <AppText style={s.meta}>
                  {place.kind} · {place.distanceKm} km
                  {place.kind === "School" ? " · ask permission" : ""}
                </AppText>
                <View style={[s.optionWrap, { marginTop: 6 }]}>
                  <Pressable
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`,
                      ).catch(() => {})
                    }
                    style={s.roleMiniButton}
                    accessibilityRole="button"
                  >
                    <AppText style={s.roleMiniButtonText}>Directions</AppText>
                  </Pressable>
                  {role === "Coach" && team && onUpdateTeam ? (
                    <Pressable
                      onPress={async () => {
                        try {
                          await onUpdateTeam({
                            ground: {
                              name: place.name,
                              coordinate: {
                                latitude: place.latitude,
                                longitude: place.longitude,
                              },
                              pinned: true,
                            },
                          });
                          Alert.alert("Home ground saved", place.name);
                        } catch {
                          showActionError(
                            "The home ground was not saved.",
                            "The team update did not finish.",
                            "Check your connection and try again.",
                          );
                        }
                      }}
                      style={s.roleMiniButton}
                      accessibilityRole="button"
                    >
                      <AppText style={s.roleMiniButtonText}>
                        {team.ground?.name === place.name ? "Home ground ✓" : "Set as home"}
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ))}
          {placesState === "ready" && !shownPlaces.length ? (
            <AppText style={s.body}>No places found nearby.</AppText>
          ) : null}
          {placesState === "ready" && places.length ? (
            <AppText style={s.meta}>Map data © OpenStreetMap contributors</AppText>
          ) : null}
          <AppText style={s.settingsGroupTitle}>SHARED BY TEAMS</AppText>
          {nearbyGrounds.map((item) => (
            <View style={s.groundRow} key={item.id}>
              <View style={s.utilityIcon}>
                <Ionicons name="location-outline" size={21} color={C.red} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{item.name}</AppText>
                <AppText style={s.meta}>
                  {item.area} · {item.landmark || "Ask locally for directions"}
                </AppText>
                <AppText style={s.body}>
                  {item.surface || "Open ground"} ·{" "}
                  {item.facilities?.length
                    ? item.facilities.join(", ")
                    : "No facilities listed"}
                </AppText>
                {item.writtenDirections || item.notes ? (
                  <AppText style={s.body}>
                    Directions: {item.writtenDirections || item.notes}
                  </AppText>
                ) : null}
                <AppText style={s.meta}>
                  Last confirmed{" "}
                  {item.lastConfirmedAt?.toDate
                    ? item.lastConfirmedAt.toDate().toLocaleDateString()
                    : item.lastConfirmedAt
                      ? new Date(item.lastConfirmedAt).toLocaleDateString()
                      : "not yet"}
                  {" · "}
                  {item.confirmations || 0} local confirmation
                  {item.confirmations === 1 ? "" : "s"}
                </AppText>
                <Pressable
                  style={s.inlineTextButton}
                  onPress={() =>
                    onConfirmGround(item)
                      .then((result) =>
                        Alert.alert(
                          result?.created
                            ? "Ground confirmed"
                            : "Already confirmed",
                          result?.created
                            ? "Your local confirmation is now recorded."
                            : "You have already confirmed this place.",
                        ),
                      )
                      .catch((error) =>
                        showActionError(
                          "The ground was not confirmed.",
                          plainError(error) || "The confirmation did not finish.",
                          "Check that you are nearby, then confirm the ground again.",
                        ),
                      )
                  }
                >
                  <AppText style={s.communitySeeAll}>
                    I CONFIRMED THIS PLACE
                  </AppText>
                </Pressable>
              </View>
            </View>
          ))}
          {!nearbyGrounds.length ? (
            <View style={s.emptyState}>
              <AppText style={s.body}>No places shared by teams yet.</AppText>
            </View>
          ) : null}
          {addingGround ? (
            <>
          <View style={s.grassrootsLead}>
            <AppText style={s.screenTitle}>Add a place to play</AppText>
          </View>
          {[
            ["Ground or field name", "name", "e.g. Field behind the shops"],
            ["Area", "area", "Town, village, suburb or ward"],
            ["Nearest landmark", "landmark", "School, shops, road or borehole"],
          ].map(([label, key, placeholder]) => (
            <React.Fragment key={key}>
              <AppText style={s.formLabel}>{label}</AppText>
              <TextInput
                value={ground[key]}
                onChangeText={(value) =>
                  setGround((current) => ({ ...current, [key]: value }))
                }
                placeholder={placeholder}
                placeholderTextColor={C.muted}
                style={s.formInput}
              />
            </React.Fragment>
          ))}
          <ProfileChoiceGroup
            label="Playing surface"
            options={["Open ground", "Grass", "Dust", "School field", "Other"]}
            value={ground.surface}
            onChange={(surface) =>
              setGround((current) => ({ ...current, surface }))
            }
          />
          <AppText style={s.formLabel}>Facilities nearby, if any</AppText>
          <View style={s.optionWrap}>
            {["Water", "Toilets", "Changing space", "Lighting"].map(
              (facility) => (
                <Pressable
                  key={facility}
                  onPress={() => toggleFacility(facility)}
                  style={[
                    s.formChoice,
                    ground.facilities.includes(facility) && s.formChoiceActive,
                  ]}
                >
                  <AppText
                    style={[
                      s.formChoiceText,
                      ground.facilities.includes(facility) &&
                        s.formChoiceTextActive,
                    ]}
                  >
                    {facility}
                  </AppText>
                </Pressable>
              ),
            )}
          </View>
          <AppText style={s.formLabel}>Helpful directions</AppText>
          <TextInput
            value={ground.notes}
            onChangeText={(notes) =>
              setGround((current) => ({ ...current, notes }))
            }
            multiline
            placeholder="How to find it, who to ask, or when it is usually free"
            placeholderTextColor={C.muted}
            style={[s.formInput, s.grassrootsTextArea]}
          />
          <Pressable disabled style={[s.outlineButton, s.buttonDisabled]}>
            <Ionicons name="mic-outline" size={17} color={C.red} />
            <AppText style={s.buttonText}>
              VOICE DIRECTIONS · COMING LATER
            </AppText>
          </Pressable>
          <Pressable
            disabled={saving || !ground.name.trim() || !ground.area.trim()}
            style={[
              s.saveLineupButton,
              (saving || !ground.name.trim() || !ground.area.trim()) &&
                s.buttonDisabled,
            ]}
            onPress={() =>
              submit(
                () => onCreateGround(ground),
                () => {
                  setGround((current) => ({
                    ...current,
                    name: "",
                    landmark: "",
                    facilities: [],
                    notes: "",
                  }));
                  Alert.alert("Ground shared", "Nearby teams can now find it.");
                },
              ).catch(() =>
                showActionError(
                  "The ground was not shared.",
                  "The ground details could not be saved.",
                  "Check the name, area and connection, then share it again.",
                ),
              )
            }
          >
            <AppText style={s.saveLineupText}>SHARE THIS GROUND</AppText>
          </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => setAddingGround(true)}
              style={s.outlineButton}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={18} color={C.red} />
              <AppText style={s.buttonText}>Add a place that's not listed</AppText>
            </Pressable>
          )}
        </View>
      ) : null}
      {view === "Rules" ? (
        <View style={s.communityListSection}>
          <View style={s.grassrootsLead}>
            <AppText style={s.screenTitle}>Your team's match rules</AppText>
          </View>
          <ProfileChoiceGroup
            label="Quick preset"
            options={[
              "5-a-side",
              "7-a-side",
              "9-a-side",
              "11-a-side",
              "Custom",
            ]}
            value={rules.preset}
            onChange={(preset) => {
              const players = {
                "5-a-side": 5,
                "7-a-side": 7,
                "9-a-side": 9,
                "11-a-side": 11,
              }[preset];
              setRules((current) => ({
                ...current,
                preset,
                ...(players ? { playersPerSide: String(players) } : {}),
              }));
            }}
          />
          <AppText style={s.formLabel}>Players per side</AppText>
          <TextInput
            value={rules.playersPerSide}
            onChangeText={(playersPerSide) =>
              setRules((current) => ({
                ...current,
                playersPerSide: numbersOnly(playersPerSide),
              }))
            }
            keyboardType="number-pad"
            style={s.formInput}
          />
          <ProfileChoiceGroup
            label="Match structure"
            options={["Two halves", "One continuous game"]}
            value={rules.periodType}
            onChange={(periodType) =>
              setRules((current) => ({ ...current, periodType }))
            }
          />
          {rules.periodType === "Two halves" ? (
            <>
              <AppText style={s.formLabel}>Halftime minutes</AppText>
              <TextInput
                value={rules.halftimeMinutes}
                onChangeText={(halftimeMinutes) =>
                  setRules((current) => ({
                    ...current,
                    halftimeMinutes: numbersOnly(halftimeMinutes),
                  }))
                }
                keyboardType="number-pad"
                style={s.formInput}
              />
            </>
          ) : null}
          <AppText style={s.formLabel}>Total match minutes</AppText>
          <TextInput
            value={rules.durationMinutes}
            onChangeText={(durationMinutes) =>
              setRules((current) => ({
                ...current,
                durationMinutes: numbersOnly(durationMinutes),
              }))
            }
            keyboardType="number-pad"
            style={s.formInput}
          />
          <ProfileChoiceGroup
            label="Substitutions"
            options={[
              "Return substitutions",
              "Rolling substitutions",
              "Agree before kickoff",
              "Limited substitutions",
            ]}
            value={rules.substitutions}
            onChange={(substitutions) =>
              setRules((current) => ({ ...current, substitutions }))
            }
          />
          <ProfileChoiceGroup
            label="Referee"
            options={[
              "Community referee is okay",
              "Teams share officiating",
              "Appointed referee",
            ]}
            value={rules.referee}
            onChange={(referee) =>
              setRules((current) => ({ ...current, referee }))
            }
          />
          <ProfileChoiceGroup
            label="Offside"
            options={["Full offside", "Only near goal", "No offside"]}
            value={rules.offside}
            onChange={(offside) =>
              setRules((current) => ({ ...current, offside }))
            }
          />
          <ProfileChoiceGroup
            label="If scores are level"
            options={["Draw stands", "Penalties", "Agree on the day"]}
            value={rules.drawResolution}
            onChange={(drawResolution) =>
              setRules((current) => ({ ...current, drawResolution }))
            }
          />
          <ProfileChoiceGroup
            label="Youth mercy rule"
            options={[
              "No mercy rule",
              "Pause at 5-goal gap",
              "Add or rotate players",
              "End early by agreement",
            ]}
            value={rules.mercyRule}
            onChange={(mercyRule) =>
              setRules((current) => ({ ...current, mercyRule }))
            }
          />
          <ProfileChoiceGroup
            label="Discipline"
            options={[
              "Cards and calm-down breaks",
              "Cards only",
              "Captains manage conduct",
            ]}
            value={rules.discipline}
            onChange={(discipline) =>
              setRules((current) => ({ ...current, discipline }))
            }
          />
          <Pressable
            disabled={saving}
            style={[s.saveLineupButton, saving && s.buttonDisabled]}
            onPress={() =>
              submit(
                () =>
                  onUpdateTeam({
                    communityRules: {
                      ...rules,
                      playersPerSide: Number(rules.playersPerSide || 0),
                      durationMinutes: Number(rules.durationMinutes || 0),
                      halftimeMinutes: Number(rules.halftimeMinutes || 0),
                    },
                  }),
                () =>
                  Alert.alert(
                    "Community rules saved",
                    "These defaults can change for any arranged match.",
                  ),
              ).catch(() =>
                showActionError(
                  "The match rules were not saved.",
                  "The team defaults could not be updated.",
                  "Review the selected rules and press Save team defaults again.",
                ),
              )
            }
          >
            <AppText style={s.saveLineupText}>SAVE TEAM DEFAULTS</AppText>
          </Pressable>
        </View>
      ) : null}
      {view === "Safety" ? (
        <View style={s.communityListSection}>
          <Pressable style={s.quickExitButton} onPress={close}>
            <Ionicons name="close" size={18} color={C.white} />
            <AppText style={s.saveLineupText}>QUICK EXIT</AppText>
          </Pressable>
          <View style={s.grassrootsLead}>
            <AppText style={s.screenTitle}>Report a problem</AppText>
            <AppText style={s.body}>
              In danger right now? Call someone you trust or the police first.
            </AppText>
          </View>
          <AppText style={s.settingsGroupTitle}>TRUSTED TEAM CONTACT</AppText>
          <TextInput
            value={safetyContact.name}
            onChangeText={(name) =>
              setSafetyContact((current) => ({ ...current, name }))
            }
            placeholder="Trusted person’s name"
            placeholderTextColor={C.muted}
            style={s.formInput}
          />
          <TextInput
            value={safetyContact.contact}
            onChangeText={(contact) =>
              setSafetyContact((current) => ({ ...current, contact }))
            }
            placeholder="Contact detail shared with the team"
            placeholderTextColor={C.muted}
            style={s.formInput}
          />
          <Pressable
            style={s.outlineButton}
            onPress={() =>
              onUpdateTeam({ safeguardingContact: safetyContact })
                .then(() =>
                  Alert.alert(
                    "Safety contact saved",
                    "The trusted team contact is ready.",
                  ),
                )
                .catch(() =>
                  showActionError(
                    "The safety contact was not saved.",
                    "The trusted contact update did not finish.",
                    "Check the name and contact details, then save again.",
                  ),
                )
            }
          >
            <AppText style={s.buttonText}>SAVE TRUSTED CONTACT</AppText>
          </Pressable>
          <View style={s.profilePrivacyNote}>
            <Ionicons name="lock-closed-outline" size={21} color={C.red} />
            <AppText style={[s.body, { flex: 1 }]}>
              Never post a child’s phone number, home address or sensitive
              details in team or match chat.
            </AppText>
          </View>
          <ProfileChoiceGroup
            label="What is this about?"
            options={[
              "Safeguarding concern",
              "Harassment",
              "Unsafe ground",
              "Discrimination",
            ]}
            value={safety.category}
            onChange={(category) =>
              setSafety((current) => ({ ...current, category }))
            }
          />
          <ProfileChoiceGroup
            label="Urgency"
            options={[
              "Immediate danger",
              "Conduct complaint",
              "Needs follow-up",
              "For the record",
            ]}
            value={safety.urgency}
            onChange={(urgency) =>
              setSafety((current) => ({ ...current, urgency }))
            }
          />
          <AppText style={s.formLabel}>What happened?</AppText>
          <TextInput
            value={safety.details}
            onChangeText={(details) =>
              setSafety((current) => ({ ...current, details }))
            }
            multiline
            placeholder="Share only what is necessary"
            placeholderTextColor={C.muted}
            style={[s.formInput, s.grassrootsTextArea]}
          />
          <Pressable
            disabled={saving || safety.details.trim().length < 10}
            style={[
              s.saveLineupButton,
              (saving || safety.details.trim().length < 10) && s.buttonDisabled,
            ]}
            onPress={() =>
              submit(
                () => onSubmitSafetyReport(safety),
                () => {
                  setSafety((current) => ({ ...current, details: "" }));
                  Alert.alert(
                    "Private report saved",
                    "The report is stored privately in your account.",
                  );
                },
              ).catch(() =>
                showActionError(
                  "The private report was not saved.",
                  "The secure save did not finish.",
                  "Keep the screen open, check your connection and save again.",
                ),
              )
            }
          >
            <AppText style={s.saveLineupText}>SAVE PRIVATE REPORT</AppText>
          </Pressable>
        </View>
      ) : null}
      {view === "Opportunities" ? (
        <View style={s.communityListSection}>
          <View style={s.grassrootsLead}>
            <AppText style={s.screenTitle}>Post what you need</AppText>
          </View>
          <ProfileChoiceGroup
            label="Opportunity"
            options={[
              "Friendly wanted",
              "Players wanted",
              "Referee wanted",
              "Open training",
              "Trial",
              "Community support",
            ]}
            value={opportunity.type}
            onChange={(type) =>
              setOpportunity((current) => ({ ...current, type }))
            }
          />
          {[
            ["Title", "title", "What do you need?"],
            ["Area", "area", "Town, village, suburb or district"],
          ].map(([label, key, placeholder]) => (
            <React.Fragment key={key}>
              <AppText style={s.formLabel}>{label}</AppText>
              <TextInput
                value={opportunity[key]}
                onChangeText={(value) =>
                  setOpportunity((current) => ({
                    ...current,
                    [key]: value,
                  }))
                }
                placeholder={placeholder}
                placeholderTextColor={C.muted}
                style={s.formInput}
              />
            </React.Fragment>
          ))}
          <AppText style={s.formLabel}>Date, if there is one</AppText>
          <DateField
            value={opportunity.date}
            onChange={(date) =>
              setOpportunity((current) => ({ ...current, date }))
            }
            placeholder="Optional date"
          />
          <ProfileChoiceGroup
            label="Age group"
            options={["Open age", "U13", "U15", "U17", "Adult"]}
            value={opportunity.ageGroup}
            onChange={(ageGroup) =>
              setOpportunity((current) => ({ ...current, ageGroup }))
            }
          />
          <ProfileChoiceGroup
            label="Playing level"
            options={["Any level", "Beginners", "Social", "Competitive"]}
            value={opportunity.playingLevel}
            onChange={(playingLevel) =>
              setOpportunity((current) => ({ ...current, playingLevel }))
            }
          />
          <ProfileChoiceGroup
            label="Role needed"
            options={["Any role", "Player", "Referee"]}
            value={opportunity.wantedRole}
            onChange={(wantedRole) =>
              setOpportunity((current) => ({ ...current, wantedRole }))
            }
          />
          <AppText style={s.formLabel}>Details</AppText>
          <TextInput
            value={opportunity.details}
            onChangeText={(details) =>
              setOpportunity((current) => ({ ...current, details }))
            }
            multiline
            placeholder="Age group, level, timing and anything people should know"
            placeholderTextColor={C.muted}
            style={[s.formInput, s.grassrootsTextArea]}
          />
          <Pressable
            disabled={
              saving || !opportunity.title.trim() || !opportunity.area.trim()
            }
            style={[
              s.saveLineupButton,
              (saving ||
                !opportunity.title.trim() ||
                !opportunity.area.trim()) &&
                s.buttonDisabled,
            ]}
            onPress={() =>
              submit(
                () =>
                  onCreateOpportunity({
                    ...opportunity,
                    posterRole: role,
                    youthTrial:
                      opportunity.type === "Trial" &&
                      opportunity.ageGroup.startsWith("U"),
                  }),
                () => {
                  setOpportunity((current) => ({
                    ...current,
                    title: "",
                    date: "",
                    details: "",
                  }));
                  Alert.alert(
                    "Opportunity posted",
                    "People near this area can now find it.",
                  );
                },
              ).catch(() =>
                showActionError(
                  "The opportunity was not posted.",
                  "The post details could not be saved.",
                  "Check the title, area and connection, then post again.",
                ),
              )
            }
          >
            <AppText style={s.saveLineupText}>POST OPPORTUNITY</AppText>
          </Pressable>
          <AppText style={s.settingsGroupTitle}>NEARBY NOW</AppText>
          <AppText style={s.formLabel}>FILTER AGE</AppText>
          <View style={s.optionWrap}>
            {["All ages", "U13", "U15", "U17", "Adult"].map((value) => (
              <Pressable
                key={value}
                onPress={() =>
                  setOpportunityFilter((current) => ({
                    ...current,
                    ageGroup: value,
                  }))
                }
                style={[
                  s.formChoice,
                  opportunityFilter.ageGroup === value && s.formChoiceActive,
                ]}
              >
                <AppText
                  style={[
                    s.formChoiceText,
                    opportunityFilter.ageGroup === value &&
                      s.formChoiceTextActive,
                  ]}
                >
                  {value}
                </AppText>
              </Pressable>
            ))}
          </View>
          <AppText style={s.formLabel}>FILTER LEVEL</AppText>
          <View style={s.optionWrap}>
            {["All levels", "Beginners", "Social", "Competitive"].map(
              (value) => (
                <Pressable
                  key={value}
                  onPress={() =>
                    setOpportunityFilter((current) => ({
                      ...current,
                      playingLevel: value,
                    }))
                  }
                  style={[
                    s.formChoice,
                    opportunityFilter.playingLevel === value &&
                      s.formChoiceActive,
                  ]}
                >
                  <AppText
                    style={[
                      s.formChoiceText,
                      opportunityFilter.playingLevel === value &&
                        s.formChoiceTextActive,
                    ]}
                  >
                    {value}
                  </AppText>
                </Pressable>
              ),
            )}
          </View>
          <AppText style={s.formLabel}>FILTER ROLE</AppText>
          <View style={s.optionWrap}>
            {["All roles", "Player", "Referee"].map(
              (value) => (
                <Pressable
                  key={value}
                  onPress={() =>
                    setOpportunityFilter((current) => ({
                      ...current,
                      wantedRole: value,
                    }))
                  }
                  style={[
                    s.formChoice,
                    opportunityFilter.wantedRole === value &&
                      s.formChoiceActive,
                  ]}
                >
                  <AppText
                    style={[
                      s.formChoiceText,
                      opportunityFilter.wantedRole === value &&
                        s.formChoiceTextActive,
                    ]}
                  >
                    {value}
                  </AppText>
                </Pressable>
              ),
            )}
          </View>
          <AppText style={s.formLabel}>FILTER DATE</AppText>
          <DateField
            value={opportunityFilter.date}
            onChange={(date) =>
              setOpportunityFilter((current) => ({ ...current, date }))
            }
            placeholder="Any date"
          />
          {opportunityFilter.date ? (
            <Pressable
              style={s.inlineTextButton}
              onPress={() =>
                setOpportunityFilter((current) => ({ ...current, date: "" }))
              }
            >
              <AppText style={s.communitySeeAll}>CLEAR DATE FILTER</AppText>
            </Pressable>
          ) : null}
          {nearbyOpportunities.map((item) => (
            <View style={s.opportunityRow} key={item.id}>
              <AppText style={s.bestMatch}>
                {normalizeArea(item.area) === normalizeArea(team?.area)
                  ? "SAME AREA · "
                  : ""}
                {item.posterRole || "Team"} · {item.type}
              </AppText>
              <AppText style={s.assignmentTeams}>{item.title}</AppText>
              <AppText style={s.meta}>
                {item.area}
                {item.date ? ` · ${formatStoredDate(item.date)}` : ""}
                {item.teamName ? ` · ${item.teamName}` : ""}
              </AppText>
              <AppText style={s.meta}>
                {item.ageGroup || "Open age"} ·{" "}
                {item.playingLevel || "Any level"} ·{" "}
                {item.wantedRole || "Any role"} · {item.responseCount || 0}{" "}
                genuine response
                {item.responseCount === 1 ? "" : "s"}
              </AppText>
              {item.details ? (
                <AppText style={s.body}>{item.details}</AppText>
              ) : null}
              {item.ownerId === currentUid ? (
                <View style={s.optionWrap}>
                  {item.status === "paused" ? (
                    <Pressable
                      style={s.outlineButton}
                      onPress={() => onChangeOpportunityStatus(item, "open")}
                    >
                      <AppText style={s.buttonText}>REOPEN</AppText>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={s.outlineButton}
                      onPress={() => onChangeOpportunityStatus(item, "paused")}
                    >
                      <AppText style={s.buttonText}>PAUSE</AppText>
                    </Pressable>
                  )}
                  <Pressable
                    style={s.outlineButton}
                    onPress={() => onChangeOpportunityStatus(item, "closed")}
                  >
                    <AppText style={s.buttonText}>CLOSE</AppText>
                  </Pressable>
                </View>
              ) : item.ownerId ? (
                <>
                  {questionFor === item.id ? (
                    <View style={s.scoreCorrectionPanel}>
                      <TextInput
                        value={opportunityQuestion}
                        onChangeText={setOpportunityQuestion}
                        placeholder="Ask one short question first"
                        placeholderTextColor={C.muted}
                        maxLength={180}
                        style={s.formInput}
                      />
                      <Pressable
                        disabled={!opportunityQuestion.trim()}
                        style={[
                          s.saveLineupButton,
                          !opportunityQuestion.trim() && s.buttonDisabled,
                        ]}
                        onPress={() =>
                          onAskOpportunity(item, opportunityQuestion)
                            .then(() => {
                              setQuestionFor("");
                              setOpportunityQuestion("");
                              Alert.alert(
                                "Question sent",
                                "A private conversation is now ready.",
                              );
                            })
                            .catch((error) =>
                              showActionError(
                                "The question was not sent.",
                                plainError(error) || "The conversation could not be opened.",
                                "Check your connection and send the question again.",
                              ),
                            )
                        }
                      >
                        <AppText style={s.saveLineupText}>
                          SEND QUESTION
                        </AppText>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={s.optionWrap}>
                      <Pressable
                        style={s.outlineButton}
                        onPress={() => setQuestionFor(item.id)}
                      >
                        <Ionicons
                          name="help-circle-outline"
                          size={17}
                          color={C.red}
                        />
                        <AppText style={s.buttonText}>ASK FIRST</AppText>
                      </Pressable>
                      <Pressable
                        style={s.outlineButton}
                        onPress={() =>
                          onReportOpportunity(item).then(() =>
                            Alert.alert(
                              "Report saved",
                              "The opportunity was reported privately for review.",
                            ),
                          )
                        }
                      >
                        <Ionicons name="flag-outline" size={17} color={C.red} />
                        <AppText style={s.buttonText}>REPORT</AppText>
                      </Pressable>
                    </View>
                  )}
                </>
              ) : null}
            </View>
          ))}
          {!nearbyOpportunities.length ? (
            <View style={s.emptyState}>
              <AppText style={s.team}>Nothing posted nearby yet</AppText>
              <AppText style={s.body}>
                Your post can be the first one in this community.
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

function More({
  role,
  onSignOut,
  team,
  onCreateTeam,
  onUpdateTeam,
  publicProfiles,
  onAddPlayer,
  onRemovePlayer,
  teamJoinRequests,
  onAcceptJoinRequest,
  conversations = [],
  leagues = [],
  onCreateLeague,
  onJoinLeague,
  notifications = [],
  currentUid,
  onSendProfileRequest,
  profileData,
  onUpdateProfile,
  onSaveProfile,
  sharedLeagueId,
  matchChatRepairing,
  matchChatRepairFailed,
  onRetryMatchChats,
  onClearNotification,
  playerAssignments,
  teams,
  onStartPlayerChat,
  matches,
  challenges,
  grounds,
  opportunities,
  onCreateGround,
  onConfirmGround,
  onCreateOpportunity,
  onChangeOpportunityStatus,
  onAskOpportunity,
  onReportOpportunity,
  onSubmitSafetyReport,
  onStartDirectChat,
  onOpenPublicRoute,
}) {
  const { go } = useContext(SportContext);
  const [langOpen, setLangOpen] = useState(false);
  const [section, setSection] = useState(null);
  useEffect(() => {
    if (sharedLeagueId) setSection("Leagues");
  }, [sharedLeagueId]);
  const roleItems = {
    Coach: [
      [
        "person-add-outline",
        "Invite People",
        "Invite someone only when search cannot find them",
      ],
    ],
    Player: [],
    Referee: [],
  };
  if (roleItems[role].some((item) => item[1] === section))
    return (
      <RoleToolScreen
        section={section}
        role={role}
        close={() => setSection(null)}
        team={team}
        publicProfiles={publicProfiles}
        onAddPlayer={onAddPlayer}
        onRemovePlayer={onRemovePlayer}
        onSendProfileRequest={onSendProfileRequest}
      />
    );
  if (section === "Create League")
    return (
      <CreateLeagueScreen
        close={() => setSection("Leagues")}
        onCreateLeague={onCreateLeague}
        publicProfiles={publicProfiles}
        team={team}
      />
    );
  if (section === "Create Team")
    return (
      <CreateTeamScreenV2
        close={() => setSection("Team")}
        onCreateTeam={onCreateTeam}
      />
    );
  if (section === "Profile")
    return (
      <RoleProfile
        role={role}
        data={profileData}
        update={onUpdateProfile}
        onSaveProfile={onSaveProfile}
      />
    );
  if (section === "Grassroots Hub")
    return (
      <GrassrootsHub
        team={team}
        currentUid={currentUid}
        role={role}
        matches={matches}
        challenges={challenges}
        grounds={grounds}
        opportunities={opportunities}
        onCreateGround={onCreateGround}
        onConfirmGround={onConfirmGround}
        onCreateOpportunity={onCreateOpportunity}
        onChangeOpportunityStatus={onChangeOpportunityStatus}
        onAskOpportunity={onAskOpportunity}
        onReportOpportunity={onReportOpportunity}
        onSubmitSafetyReport={onSubmitSafetyReport}
        onUpdateTeam={onUpdateTeam}
        onMessageOwner={onStartDirectChat}
        close={() => setSection(null)}
      />
    );
  if (section)
    return (
      <MoreDetail
        section={section}
        close={() => setSection(null)}
        navigate={setSection}
        role={role}
        team={team}
        onUpdateTeam={onUpdateTeam}
        publicProfiles={publicProfiles}
        onAddPlayer={onAddPlayer}
        onRemovePlayer={onRemovePlayer}
        teamJoinRequests={teamJoinRequests}
        onAcceptJoinRequest={onAcceptJoinRequest}
        conversations={conversations}
        leagues={leagues}
        onJoinLeague={onJoinLeague}
        notifications={notifications}
        currentUid={currentUid}
        matchChatRepairing={matchChatRepairing}
        matchChatRepairFailed={matchChatRepairFailed}
        onRetryMatchChats={onRetryMatchChats}
        onClearNotification={onClearNotification}
        playerAssignments={playerAssignments}
        teams={teams}
        onStartPlayerChat={onStartPlayerChat}
        matches={matches}
      />
    );
  const items = [
    ...roleItems[role],
    [
      "earth-outline",
      "Grassroots Hub",
      "Trust, places to play, local rules, safety and opportunities",
    ],
    [
      "chatbubbles-outline",
      "Chat",
      "Team chat, player chat and temporary game logistics",
    ],
    ["shield-outline", "Team", "Identity, staff, home ground and team record"],
    ["shirt-outline", "Squad", "Your players and requests to join"],
    ["people-outline", "Players", "Registered squad members and free agents"],
    [
      "people-circle-outline",
      "Coaches",
      "Coaching staff, roles and permissions",
    ],
    [
      "stats-chart-outline",
      "Stats",
      "Goals, assists, cards and team performance",
    ],
    ["trophy-outline", "Leagues", "Join local competitions and view tables"],
    ["settings-outline", "Settings", "Alerts, privacy and team account"],
    ["language-outline", "Language and text size", "English, Shona or Ndebele; bigger text"],
    [
      "document-text-outline",
      "Terms & Conditions",
      "The rules for using Grassroots",
    ],
    [
      "lock-closed-outline",
      "Privacy Policy",
      "How your personal information is handled",
    ],
  ];
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <MeTop />
      <ModeSwitch />
      <SwitchRows />
      <RoleBarSection />
      <LanguageSheet visible={langOpen} close={() => setLangOpen(false)} />
      <View style={s.communityListSection}>
        {items.map((item) => (
          <Pressable
            key={item[1]}
            onPress={() =>
              item[1] === "Squad"
                ? go?.("Squad")
                : item[1] === "Language and text size"
                ? setLangOpen(true)
                : item[1] === "Terms & Conditions"
                ? onOpenPublicRoute("terms")
                : item[1] === "Privacy Policy"
                  ? onOpenPublicRoute("privacy")
                  : setSection(item[1])
            }
            style={s.moreToolRow}
          >
            <View style={s.moreToolIcon}>
              <Ionicons name={item[0]} size={23} color={C.red} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.moreToolTitle}>{item[1]}</AppText>
              <AppText style={s.body}>{item[2]}</AppText>
            </View>
            <Ionicons name="chevron-forward" color={C.muted} />
          </Pressable>
        ))}
        <Pressable
          onPress={onSignOut}
          style={s.moreSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out of Grassroots"
        >
          <Ionicons name="log-out-outline" size={20} color={C.danger} />
          <View style={{ flex: 1 }}>
            <AppText style={s.moreSignOutTitle}>Sign out</AppText>
            <AppText style={s.moreSignOutCopy}>
              Return to the sign-in screen
            </AppText>
          </View>
        </Pressable>
        <DeleteAccountAction />
      </View>
    </ScrollView>
  );
}
const ENTRY_ROLES = [
  ["Coach", "clipboard-outline"],
  ["Player", "football-outline"],
  ["Referee", "flag-outline"],
];
// Sponsor and Scout roles were retired (Nov 2026). Old saved sessions fall back to Player.
const RETIRED_ROLES = ["Sponsor", "Scout"];

// ---- Saying yes to the Terms and the Privacy Policy ----
const ASK_PARENT = "This is for members who are 18 or over. Ask a parent or your team coach to do it.";
const NO_ANSWER = { yes: false, age: "", parent: false };
const answerProblem = (answer) =>
  !answer.age
    ? "Choose your age."
    : answer.age === "under13"
      ? "You must be 13 or older. Ask a parent to join and run the account for you."
      : answer.age === "13-17" && !answer.parent
        ? "Ask your parent or guardian first, then tick their box."
        : !answer.yes
          ? "Tick the box to agree."
          : "";

function AgreeTick({ on, press, children }) {
  return (
    <Pressable onPress={press} style={my.tick} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}>
      <Ionicons name={on ? "checkbox" : "square-outline"} size={30} color={on ? C.green : C.muted} />
      <AppText style={my.tickText}>{children}</AppText>
    </Pressable>
  );
}

function AgreeBox({ answer, change }) {
  const [reading, setReading] = useState("");
  const set = (part) => change({ ...answer, ...part });
  return (
    <View style={{ gap: 10, marginTop: 20 }}>
      <AppText style={my.askLabel}>How old are you?</AppText>
      <View style={{ flexDirection: "row", gap: 8 }} accessibilityRole="radiogroup">
        {[["under13", "Under 13"], ["13-17", "13 to 17"], ["18+", "18 or over"]].map(([key, label]) => {
          const on = answer.age === key;
          return (
            <Pressable key={key} onPress={() => set({ age: key, parent: false })} style={[my.ageBtn, on && my.ageOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}>
              <AppText style={[my.ageText, on && { color: C.white }]} maxSize={16}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
      {answer.age === "under13" ? <AppText style={my.ageNote}>Ask a parent to join and run the account for you.</AppText> : null}
      {answer.age === "13-17" ? <AgreeTick on={answer.parent} press={() => set({ parent: !answer.parent })}>My parent or guardian said yes.</AgreeTick> : null}
      <AgreeTick on={answer.yes} press={() => set({ yes: !answer.yes })}>I agree to the Terms and the Privacy Policy.</AgreeTick>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[["terms", "Read Terms"], ["privacy", "Read Privacy"]].map(([kind, label]) => (
          <Pressable key={kind} onPress={() => setReading(kind)} style={my.readBtn} accessibilityRole="button">
            <AppText style={my.readText} maxSize={16}>{label}</AppText>
          </Pressable>
        ))}
      </View>
      {reading ? (
        <Modal visible animationType="slide" onRequestClose={() => setReading("")}>
          <LegalPage key={reading} kind={reading} onClose={() => setReading("")} onSwitch={() => setReading(reading === "terms" ? "privacy" : "terms")} />
        </Modal>
      ) : null}
    </View>
  );
}

// For anyone signed in who has never said yes: new Google and Apple members and
// older accounts. Asked once.
function AgreeScreen({ name, onAgreed, onLeave }) {
  const [answer, setAnswer] = useState(NO_ANSWER);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const wrong = answerProblem(answer);
    if (wrong) return setProblem(wrong);
    setProblem("");
    setBusy(true);
    try {
      onAgreed(await saveAgreement(answer));
    } catch (error) {
      setProblem(error?.message === "slow" ? "The connection is slow. Try again." : plainError(error) || "Your answer did not save. Try again.");
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={[s.authFormScreen, { width: "100%", maxWidth: 560, alignSelf: "center" }]}>
        <AppText style={[s.signInTitle, { marginTop: 40 }]}>{name ? `One thing, ${callName(name)}` : "One thing first"}</AppText>
        <AppText style={s.signInCopy}>We ask everyone this, to keep Grassroots safe.</AppText>
        <AgreeBox answer={answer} change={(next) => { setAnswer(next); setProblem(""); }} />
        {problem ? (
          <View style={s.authError} accessibilityRole="alert">
            <Ionicons name="alert-circle-outline" size={19} color="#A62435" />
            <AppText style={s.authErrorText}>{problem}</AppText>
          </View>
        ) : null}
        <Pressable onPress={save} disabled={busy} style={[s.authSubmit, busy && s.authSubmitDisabled]} accessibilityRole="button">
          {busy ? <ActivityIndicator color={C.white} /> : <AppText style={s.authSubmitText}>Continue</AppText>}
        </Pressable>
        <Pressable onPress={onLeave} style={s.authSwitch} accessibilityRole="button"><AppText style={ex.linkText}>No, sign me out</AppText></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function AuthGateway({
  onGuest,
  onAuthenticated,
  canClose = false,
  onClose,
  onOpenPublicRoute,
}) {
  const { width } = useWindowDimensions();
  const cinematicWide = width >= 900;
  // One door for everyone: number, password, one button. Only when nothing
  // matches do we ask the one question that matters: are you new?
  const first = canClose ? "enter" : "welcome";
  const [mode, setMode] = useState(first); // welcome > enter > unsure > name
  const back = () => {
    setError("");
    if (mode === "enter") return canClose ? onClose() : setMode("welcome");
    setMode("enter");
  };
  const [contactMethod, setContactMethod] = useState("phone");
  const [name, setName] = useDraftState("signup", "name", "");
  const [email, setEmail] = useDraftState("signup", "email", "");
  const [phoneNumber, setPhoneNumber] = useDraftState("signup", "phoneNumber", "");
  const [phoneCountry, setPhoneCountry] = useDraftState("signup", "phoneCountry", () => guessPlace()?.iso || "ZW");
  const [choosingCountry, setChoosingCountry] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  useBackLayer(mode !== "welcome" ? back : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState(NO_ANSWER);
  const setAuthError = (message) => setError(message);
  const [appleReady, setAppleReady] = useState(false);
  useEffect(() => {
    appleSignInAvailable().then(setAppleReady).catch(() => {});
  }, []);
  const socialSignIn = async (kind) => {
    setError("");
    setBusy(true);
    try {
      const session = await signInWithProvider(kind, "Player");
      if (session) onAuthenticated(session);
    } catch (problem) {
      setAuthError(plainError(problem) || "That did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const byPhone = contactMethod === "phone";
  const fullPhone = byPhone ? normalizePhone(phoneNumber, phoneCountry) : "";
  const known = byPhone ? `${phoneCountry} ${phoneNumber.trim()}` : email.trim();

  const enter = async () => {
    setError("");
    if (!byPhone && !/^\S+@\S+\.\S+$/.test(email.trim()))
      return setAuthError("Enter a valid email address.");
    if (byPhone && !fullPhone)
      return setAuthError(
        `That number does not look right for ${countryName(phoneCountry)}. Check the number and the country.`,
      );
    if (password.length < 8)
      return setAuthError("Your password must be at least 8 characters.");
    setBusy(true);
    try {
      onAuthenticated(await signIn({ identifier: byPhone ? fullPhone : email, password }));
    } catch (problem) {
      if (problem.noMatch) setMode("unsure");
      else setAuthError(problem.message || "We couldn't complete that. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const join = async () => {
    setError("");
    if (name.trim().length < 2) return setAuthError("Enter your name.");
    const wrong = answerProblem(answer);
    if (wrong) return setAuthError(wrong);
    setBusy(true);
    try {
      onAuthenticated(
        await createAccount({ name, email: byPhone ? "" : email, phoneNumber: fullPhone, password, role: "Player", agreed: answer }),
      );
    } catch (problem) {
      if (problem.taken) {
        setPassword("");
        setShowPassword(true);
        setMode("enter");
        setAuthError("You have been here before, but that password is not right. Try another one.");
      } else setAuthError(problem.message || "We couldn't complete that. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const sendLink = async () => {
    setError("");
    setBusy(true);
    try {
      await sendPasswordLink(email);
      setPassword("");
      setMode("enter");
      toast("If that email has an account, a link is on its way. Check spam too.");
    } catch (problem) {
      setAuthError(problem.message || "The link was not sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const contactPicker = (
    <View style={s.authContactPicker}>
      {[
        ["phone", "Phone number"],
        ["email", "Email"],
      ].map(([method, label]) => {
        const active = contactMethod === method;
        return (
          <Pressable
            key={method}
            onPress={() => {
              setError("");
              setContactMethod(method);
            }}
            style={[
              s.authContactOption,
              active && s.authContactOptionActive,
            ]}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            <AppText
              style={[
                s.authContactOptionText,
                active && s.authContactOptionTextActive,
              ]}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );

  if (mode === "welcome")
    return (
      <WelcomeScreen
        wide={cinematicWide}
        onLookAround={() => onGuest("Player")}
        onJoin={() => setMode("enter")}
        onOpenPublicRoute={onOpenPublicRoute}
      />
    );

  if (choosingCountry)
    return (
      <CountryPicker
        value={phoneCountry}
        onPick={(iso) => {
          setPhoneCountry(iso);
          setError("");
          setChoosingCountry(false);
        }}
        onClose={() => setChoosingCountry(false)}
      />
    );
  const problemBox = error ? (
    <View style={s.authError} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={19} color="#A62435" />
      <AppText style={s.authErrorText}>{error}</AppText>
    </View>
  ) : null;
  const bigButton = (label, press) => (
    <Pressable onPress={press} disabled={busy} style={[s.authSubmit, busy && s.authSubmitDisabled]} accessibilityRole="button">
      {busy ? <ActivityIndicator color={C.white} /> : <AppText style={s.authSubmitText}>{label}</AppText>}
    </Pressable>
  );
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={KEYBOARD_MOVES}
      >
        <ScrollView
          contentContainerStyle={s.authFormScreen}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.authFormTop}>
            <Pressable
              onPress={back}
              style={s.authBackButton}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <AppText style={s.authCancelText}>{mode === "enter" ? "Cancel" : "Back"}</AppText>
            </Pressable>
          </View>
          {mode === "unsure" ? (
            <>
              <AppText style={s.signInTitle}>Are you new here?</AppText>
              <AppText style={s.signInCopy}>Nothing matches {known} with that password.</AppText>
              {problemBox}
              {bigButton("Yes, I am new", () => { setError(""); setMode("name"); })}
              <Pressable onPress={() => { setPassword(""); setShowPassword(true); back(); }} disabled={busy} style={my.doorSecond} accessibilityRole="button">
                <AppText style={my.doorSecondText}>No, try again</AppText>
              </Pressable>
              {!byPhone ? (
                <Pressable onPress={sendLink} disabled={busy} style={s.authSwitch} accessibilityRole="button">
                  <AppText style={ex.linkText}>I forgot my password</AppText>
                </Pressable>
              ) : null}
            </>
          ) : null}
          {mode === "name" ? (
            <>
              <AppText style={s.signInTitle}>What is your name?</AppText>
              <AppText style={s.signInCopy}>Other players will see it.</AppText>
              <TextInput
                value={name}
                onChangeText={setName}
                onSubmitEditing={join}
                style={s.authInput}
                placeholder="Your name"
                placeholderTextColor="#4A5363"
                textContentType="name"
                autoComplete="name"
                autoCapitalize="words"
                accessibilityLabel="Your name"
                autoFocus
              />
              <View style={[s.safeNote, { marginTop: 16 }]}>
                <Ionicons name="key" size={22} color={C.green} />
                <AppText style={s.safeNoteText}>Next time, use {known} and the same password.</AppText>
              </View>
              <AgreeBox answer={answer} change={(next) => { setAnswer(next); setError(""); }} />
              {problemBox}
              {bigButton("Join Grassroots", join)}
            </>
          ) : null}
          {mode === "enter" ? (
            <>
          <AppText style={s.signInTitle}>Join or sign in</AppText>
          <AppText style={s.signInCopy}>New or been here before, it is the same button.</AppText>
          {problemBox}

          {appleReady || googleSignInAvailable() ? (
            <View style={s.socialBlock}>
              {appleReady ? (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={
                    AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
                  }
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={8}
                  style={s.appleButton}
                  onPress={() => !busy && socialSignIn("apple")}
                />
              ) : null}
              {googleSignInAvailable() ? (
                <Pressable
                  onPress={() => socialSignIn("google")}
                  disabled={busy}
                  style={[s.googleButton, busy && s.buttonDisabled]}
                  accessibilityRole="button"
                >
                  <Ionicons name="logo-google" size={20} color={C.ink} />
                  <AppText style={s.googleButtonText}>Continue with Google</AppText>
                </Pressable>
              ) : null}
              <View style={s.socialDivider}>
                <View style={s.socialDividerLine} />
                <AppText style={s.meta}>or use phone / email</AppText>
                <View style={s.socialDividerLine} />
              </View>
            </View>
          ) : null}
          {contactPicker}
          <View style={{ height: 10 }} />
          {contactMethod === "phone" ? (
            <>
              <View style={ex.phoneRow}>
              <Pressable
                onPress={() => setChoosingCountry(true)}
                style={ex.phoneCode}
                accessibilityRole="button"
                accessibilityLabel={`Country: ${countryName(phoneCountry)}. Change country`}
              >
                <AppText style={ex.phoneCodeText} maxSize={17}>{phoneCountry} {dialCode(phoneCountry)}</AppText>
                <Ionicons name="chevron-down" size={16} color={C.red} />
              </Pressable>
              <TextInput
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                style={[s.authInput, { flex: 1, minWidth: 0 }]}
                placeholder="Phone number"
                accessibilityLabel="Phone number"
                placeholderTextColor="#4A5363"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
              />
              </View>
            </>
          ) : (
            <TextInput
              value={email}
              onChangeText={setEmail}
              style={s.authInput}
              placeholder="you@example.com"
              accessibilityLabel="Email"
              autoComplete="email"
              placeholderTextColor="#4A5363"
              keyboardType="email-address"
              textContentType="emailAddress"
              autoCapitalize="none"
              autoCorrect={false}
            />
          )}
          <AppText style={s.authFieldLabel}>Password</AppText>
          <View style={s.authPasswordField}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              style={s.authPasswordInput}
              placeholder="At least 8 characters"
              placeholderTextColor="#4A5363"
              secureTextEntry={!showPassword}
              textContentType="password"
              autoComplete="current-password"
              onSubmitEditing={enter}
              autoCapitalize="none"
            />
            <Pressable
              onPress={() => setShowPassword((current) => !current)}
              style={s.authPasswordToggle}
              accessibilityLabel={
                showPassword ? "Hide password" : "Show password"
              }
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={21}
                color={C.muted}
              />
            </Pressable>
          </View>

          {bigButton("Continue", enter)}
          <AppText style={my.doorNote}>Never use your bank or mobile money PIN as your password.</AppText>
            </>
          ) : null}
          {mode === "name" ? null : <LegalLinks onOpen={onOpenPublicRoute} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RoleHeader({ role, title }) {
  return (
    <>
      <BrandHeader title={role.toUpperCase()} />
      <View style={s.screenIntro}>
        <AppText style={s.screenTitle}>{title}</AppText>
      </View>
    </>
  );
}

function RoleAction({ icon, title, copy, action, label, complete, style }) {
  const opens = Boolean(action) && label === "OPEN";
  const Row = opens ? Pressable : View;
  return (
    <Row style={[s.roleActionRow, style]} {...(opens ? { onPress: action, accessibilityRole: "button", accessibilityLabel: title } : {})}>
      <View style={s.roleActionIcon}>
        <Ionicons name={icon} size={21} color={complete ? C.green : C.red} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={s.team}>{title}</AppText>
        <AppText style={s.meta}>{copy}</AppText>
      </View>
      {opens ? (
        <Ionicons name="chevron-forward" size={20} color={C.muted} />
      ) : action ? (
        <Pressable
          onPress={action}
          style={[s.roleMiniButton, complete && s.roleMiniButtonDone]}
        >
          <AppText style={s.roleMiniButtonText}>{label}</AppText>
        </Pressable>
      ) : null}
    </Row>
  );
}

function ProfileChoiceGroup({
  label,
  required = false,
  options,
  value,
  onChange,
  multiple = false,
}) {
  const selected = (option) =>
    multiple ? value.includes(option) : value === option;
  return (
    <>
      <FormLabel required={required}>{label}</FormLabel>
      <View style={s.optionWrap}>
        {options.map((option) => (
          <Pressable
            key={option}
            onPress={() =>
              onChange(
                multiple
                  ? selected(option)
                    ? value.filter((item) => item !== option)
                    : [...value, option]
                  : option,
              )
            }
            style={[s.formChoice, selected(option) && s.formChoiceActive]}
          >
            <AppText
              style={[
                s.formChoiceText,
                selected(option) && s.formChoiceTextActive,
              ]}
            >
              {option}
            </AppText>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function ProfileTabs({
  value,
  onChange,
  options = ["Details", "Portfolio", "Public view"],
}) {
  return (
    <View style={s.profileTabs}>
      {options.map((item) => (
        <Pressable
          key={item}
          onPress={() => onChange(item)}
          style={[s.profileTab, value === item && s.profileTabActive]}
        >
          <AppText
            style={[s.profileTabText, value === item && s.profileTabTextActive]}
          >
            {item}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

function RefereeProfile({ data, update, onSave, saving = false, saved = false }) {
  const [view, setView] = useState("Identity");
  const [certificate, setCertificate] = useState("");
  const tabs = ["Identity", "Credentials", "Official card"];
  const requiredComplete = Boolean(
    data.name?.trim() &&
      data.area?.trim() &&
      data.nationality?.trim() &&
      data.refereeRole &&
      (data.refereePath !== "Association registered" ||
        (data.association?.trim() && data.fifaId?.trim() && data.category?.trim())),
  );
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });
    if (!result.canceled) update({ profileImage: result.assets[0].uri });
  };
  const identity = (
    <View style={s.profileIdentity}>
      <Pressable
        disabled={!MEDIA_UPLOADS_ENABLED}
        onPress={pickImage}
        style={s.profileImageButton}
      >
        {data.profileImage ? (
          <Image source={{ uri: data.profileImage }} style={s.profileImage} />
        ) : (
          <AppText style={s.profileImageInitials}>
            {initials(data.name)}
          </AppText>
        )}
        {MEDIA_UPLOADS_ENABLED ? (
          <View style={s.profileImageEdit}>
            <Ionicons name="camera" size={14} color="white" />
          </View>
        ) : null}
      </Pressable>
      <View style={{ flex: 1 }}>
        <AppText style={s.playerIdentityName}>{data.name}</AppText>
        <AppText style={s.meta}>
          {data.refereePath || "Community volunteer"} ·{" "}
          {data.area || "Area not added"}
        </AppText>
        <AppText style={s.meta}>
          {data.refereeRole} · {data.nationality}
        </AppText>
      </View>
    </View>
  );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RoleHeader
        role="Referee"
        title={
          view === "Official card" ? "Official referee card" : "Referee profile"
        }
      />
      <ProfileTabs value={view} onChange={setView} options={tabs} />
      {identity}
      <View style={s.communityListSection}>
        {view === "Identity" ? (
          <>
            <AppText style={s.settingsGroupTitle}>OFFICIAL IDENTITY</AppText>
            <AppText style={s.requiredHint}>* Required to save your profile</AppText>
            {[
              ["Full name", "name", true],
              ["Town, suburb or district", "area", true],
              ["Nationality", "nationality", true],
              ["Languages", "languages", false],
            ].map(([label, key, required]) => (
              <React.Fragment key={key}>
                <FormLabel required={required}>{label}</FormLabel>
                <TextInput
                  value={String(data[key] || "")}
                  onChangeText={(value) => update({ [key]: value })}
                  style={s.formInput}
                />
              </React.Fragment>
            ))}
            <ProfileChoiceGroup
              label="Referee pathway"
              required
              options={["Community volunteer", "Association registered"]}
              value={data.refereePath || "Community volunteer"}
              onChange={(refereePath) => update({ refereePath })}
            />
            {data.refereePath === "Association registered" ? (
              <>
                {[
                  ["Association", "association"],
                  ["Association ID", "fifaId"],
                  ["Category", "category"],
                ].map(([label, key]) => (
                  <React.Fragment key={key}>
                    <FormLabel required>{label}</FormLabel>
                    <TextInput
                      value={String(data[key] || "")}
                      onChangeText={(value) => update({ [key]: value })}
                      style={s.formInput}
                    />
                  </React.Fragment>
                ))}
              </>
            ) : (
              <View style={s.profilePrivacyNote}>
                <Ionicons name="heart-outline" size={20} color={C.red} />
                <AppText style={[s.body, { flex: 1 }]}>
                  Community referees can take local friendly matches. Registered
                  officials are ranked first for larger and higher level games.
                </AppText>
              </View>
            )}
            <ProfileChoiceGroup
              label="Match role"
              required
              options={["Referee", "Assistant referee", "Fourth official"]}
              value={data.refereeRole}
              onChange={(refereeRole) => update({ refereeRole })}
            />
            <Pressable
              onPress={() => update({ contactVisible: !data.contactVisible })}
              style={s.settingRow}
            >
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Appointments contact</AppText>
                <AppText style={s.meta}>
                  Only verified organisers can contact you
                </AppText>
              </View>
              <View
                style={[
                  s.toggleTrack,
                  data.contactVisible && s.toggleTrackActive,
                ]}
              >
                <View
                  style={[
                    s.toggleKnob,
                    data.contactVisible && s.toggleKnobActive,
                  ]}
                />
              </View>
            </Pressable>
          </>
        ) : view === "Credentials" ? (
          <>
            <AppText style={s.settingsGroupTitle}>
              CATEGORY & ASSESSMENTS
            </AppText>
            <View style={s.profileRecordStrip}>
              {[
                [data.category, "CATEGORY"],
                [`${data.observerRating}%`, "OBSERVER"],
                [data.matchesRefereed, "MATCHES"],
              ].map(([value, label]) => (
                <View key={label} style={s.profileRecordItem}>
                  <AppText style={s.profileRecordValue}>{value}</AppText>
                  <AppText style={s.playerMetricLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <AppText style={s.formLabel}>Observer rating</AppText>
            <TextInput
              value={String(data.observerRating)}
              onChangeText={(observerRating) =>
                update({
                  observerRating: Number(observerRating.replace(/[^0-9]/g, "")),
                })
              }
              keyboardType="numeric"
              style={s.formInput}
            />
            <AppText style={s.formLabel}>Fitness assessment</AppText>
            <TextInput
              value={data.fitnessTest}
              onChangeText={(fitnessTest) => update({ fitnessTest })}
              style={s.formInput}
            />
            {data.certificates.map((item, index) => (
              <View key={`${item}-${index}`} style={s.portfolioRow}>
                <Ionicons name="ribbon-outline" size={21} color={C.red} />
                <AppText style={[s.team, { flex: 1 }]}>{item}</AppText>
                <Pressable
                  onPress={() =>
                    update({
                      certificates: data.certificates.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                >
                  <Ionicons name="close" size={20} color={C.muted} />
                </Pressable>
              </View>
            ))}
            <View style={s.profileAddRow}>
              <TextInput
                value={certificate}
                onChangeText={setCertificate}
                placeholder="Add certificate or assessment"
                style={s.chatInput}
              />
              <Pressable
                disabled={!certificate.trim()}
                onPress={() => {
                  update({
                    certificates: [...data.certificates, certificate.trim()],
                  });
                  setCertificate("");
                }}
                style={[
                  s.roleMiniButton,
                  !certificate.trim() && s.buttonDisabled,
                ]}
              >
                <Ionicons name="add" size={18} color="white" />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={s.profilePrivacyNote}>
              <Ionicons
                name="shield-checkmark-outline"
                size={21}
                color={C.red}
              />
              <AppText style={[s.body, { flex: 1 }]}>
                Association identity, category, assessments and appointment
                history form your official record. Private contact details stay
                hidden.
              </AppText>
            </View>
            {[
              "Association",
              "Category",
              "Role",
              "Fitness",
              "Languages",
              "Matches",
            ].map((label, index) => {
              const value = [
                data.association,
                data.category,
                data.refereeRole,
                data.fitnessTest,
                data.languages,
                `${data.matchesRefereed} referee · ${data.assistantMatches} assistant`,
              ][index];
              return (
                <View key={label} style={s.settingRow}>
                  <AppText style={s.meta}>{label.toUpperCase()}</AppText>
                  <AppText
                    style={[s.team, { maxWidth: "62%", textAlign: "right" }]}
                  >
                    {value}
                  </AppText>
                </View>
              );
            })}
            <Pressable
              onPress={() => update({ verificationRequested: true })}
              style={s.saveLineupButton}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color="white"
              />
              <AppText style={s.saveLineupText}>
                {data.verificationRequested
                  ? "VERIFICATION IN REVIEW"
                  : "SUBMIT TO ASSOCIATION"}
              </AppText>
            </Pressable>
          </>
        )}
        <Pressable
          disabled={!requiredComplete || saving || saved}
          onPress={onSave}
          style={[
            s.saveLineupButton,
            (!requiredComplete || saving) && s.buttonDisabled,
            saved && s.saveLineupButtonSaved,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={C.white} />
          ) : saved ? (
            <Ionicons name="checkmark-circle" size={18} color={C.white} />
          ) : null}
          <AppText style={s.saveLineupText}>
            {saving ? "SAVING PROFILE" : saved ? "PROFILE SAVED" : "SAVE PROFILE"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function ProfilePortfolio({ role, data, update, view, setView }) {
  const [draft, setDraft] = useState("");
  const addItem = () => {
    if (!draft.trim()) return;
    update({ achievements: [...data.achievements, draft.trim()] });
    setDraft("");
  };
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RoleHeader role={role} title={`${role} profile`} />
      <ProfileTabs value={view} onChange={setView} />
      <View style={s.communityListSection}>
        {role === "Player" ? (
          <>
            <AppText style={s.settingsGroupTitle}>PLAYING RECORD</AppText>
            <View style={s.profileRecordStrip}>
              {[
                [data.club || "Unattached", "CURRENT CLUB"],
                [data.shirtNumber || "Not set", "SHIRT"],
                [data.videos.length, "VIDEOS"],
              ].map(([value, label]) => (
                <View key={label} style={s.profileRecordItem}>
                  <AppText style={s.profileRecordValue}>{value}</AppText>
                  <AppText style={s.playerMetricLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <AppText style={s.settingsGroupTitle}>SEASON RECORD</AppText>
            {[
              ["Appearances", "appearances"],
              ["Starts", "starts"],
              ["Minutes", "minutes"],
              ["Goals", "goals"],
              ["Assists", "assists"],
              ["Yellow cards", "yellowCards"],
              ["Red cards", "redCards"],
            ].map(([label, key]) => (
              <React.Fragment key={key}>
                <AppText style={s.formLabel}>{label}</AppText>
                <TextInput
                  value={String(data[key] || "")}
                  onChangeText={(value) =>
                    update({ [key]: value.replace(/[^0-9]/g, "") })
                  }
                  keyboardType="numeric"
                  style={s.formInput}
                />
              </React.Fragment>
            ))}
            {(data.appearanceClaims || []).length ? (
              <>
                <AppText style={s.settingsGroupTitle}>
                  APPEARANCES TO CONFIRM
                </AppText>
                {(data.appearanceClaims || []).map((claim) => (
                  <View key={claim.id} style={s.appearanceClaimRow}>
                    <View style={s.appearanceClaimIcon}>
                      <Ionicons name="time-outline" size={19} color={C.red} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText style={s.team}>vs {claim.opponent}</AppText>
                      <AppText style={s.meta}>
                        {formatStoredDate(claim.playedOn)} · {claim.minutes} min
                      </AppText>
                      <AppText style={s.appearanceClaimStatus}>
                        {claim.status}
                      </AppText>
                    </View>
                  </View>
                ))}
              </>
            ) : null}
            <AppText style={s.settingsGroupTitle}>EVIDENCE CLIPS</AppText>
            {data.videos.map((video, index) => (
              <View key={`${video.uri}-${index}`} style={s.portfolioRow}>
                <Ionicons name="play-circle" size={24} color={C.red} />
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{video.name}</AppText>
                  <AppText style={s.meta}>30-second player CV clip</AppText>
                </View>
                <Pressable
                  onPress={() =>
                    update({
                      videos: data.videos.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                >
                  <Ionicons name="trash-outline" size={20} color={C.muted} />
                </Pressable>
              </View>
            ))}
            {MEDIA_UPLOADS_ENABLED ? (
              <Pressable
                onPress={() => choosePlayerClip(data, update)}
                style={s.outlineButton}
              >
                <Ionicons name="videocam-outline" size={18} color={C.red} />
                <AppText style={s.buttonText}>ADD 30-SECOND CLIP</AppText>
              </Pressable>
            ) : null}
            <AppText style={s.formLabel}>Shirt number</AppText>
            <TextInput
              value={data.shirtNumber}
              onChangeText={(shirtNumber) =>
                update({ shirtNumber: numbersOnly(shirtNumber) })
              }
              keyboardType="numeric"
              style={s.formInput}
            />
            <ProfileChoiceGroup
              label="Age category"
              options={["U18", "U23", "Open age", "Veterans"]}
              value={data.ageBand}
              onChange={(ageBand) => update({ ageBand })}
            />
            <AppText style={s.settingsGroupTitle}>ACHIEVEMENTS</AppText>
            {data.achievements.map((item, index) => (
              <View key={`${item}-${index}`} style={s.portfolioRow}>
                <Ionicons name="trophy-outline" size={21} color={C.red} />
                <AppText style={[s.team, { flex: 1 }]}>{item}</AppText>
                <Pressable
                  onPress={() =>
                    update({
                      achievements: data.achievements.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                >
                  <Ionicons name="close" size={20} color={C.muted} />
                </Pressable>
              </View>
            ))}
            <View style={s.profileAddRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Add an achievement"
                style={s.chatInput}
              />
              <Pressable
                disabled={!draft.trim()}
                onPress={addItem}
                style={[s.roleMiniButton, !draft.trim() && s.buttonDisabled]}
              >
                <Ionicons name="add" color="white" size={18} />
              </Pressable>
            </View>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

function PublicProfilePreview({ role, data, view, setView, onEdit }) {
  const playerLike = role === "Player";
  const [playerStatsPeriod, setPlayerStatsPeriod] = useState("All time");
  const playerPeriodStats = playerStatsForPeriod(data, playerStatsPeriod);
  const title =
    data.name || "Incomplete profile";
  const imageUri = data.profileImage;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      {onEdit ? (
        <View style={s.subHeader}>
          <View style={{ flex: 1 }}>
            <AppText style={s.headerTitle}>
              {playerLike ? "PLAYER PROFILE" : `${role.toUpperCase()} PROFILE`}
            </AppText>
            <AppText style={s.headerSub}>PREVIEW</AppText>
          </View>
          <Pressable onPress={onEdit} style={s.roleMiniButton}>
            <AppText style={s.roleMiniButtonText}>EDIT</AppText>
          </Pressable>
        </View>
      ) : (
        <>
          <RoleHeader
            role={role}
            title={playerLike ? "International player CV" : "Public profile"}
          />
          <ProfileTabs value={view} onChange={setView} />
        </>
      )}
      <View style={s.publicProfileHero}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={s.publicProfileImage} />
        ) : (
          <View style={s.publicProfileImageFallback}>
            <AppText style={s.profileImageInitials}>{initials(title)}</AppText>
          </View>
        )}
        <AppText style={s.publicProfileTitle}>{title}</AppText>
        <AppText style={s.publicProfileMeta}>
          {playerLike
            ? `${data.position} · ${data.area}`
            : `${data.credential} · ${data.area}`}
        </AppText>
        {data.verificationRequested ? (
          <View style={s.publicPending}>
            <Ionicons name="time-outline" size={15} color={C.redDark} />
            <AppText style={s.meta}>Verification pending</AppText>
          </View>
        ) : null}
      </View>
      <View style={s.communityListSection}>
        {playerLike ? (
          <>
            <AppText style={s.publicProfileSummary}>
              {data.bio || "No playing summary yet."}
            </AppText>
            <View style={s.profileRecordStrip}>
              {[
                [data.preferredFoot, "FOOT"],
                [`${data.heightCm} cm`, "HEIGHT"],
                [data.contractStatus, "STATUS"],
              ].map(([value, label]) => (
                <View key={label} style={s.profileRecordItem}>
                  <AppText style={s.profileRecordValue}>{value}</AppText>
                  <AppText style={s.playerMetricLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <View style={s.statsScopeHeader}>
              <View style={s.statsScopeIcon}>
                <Ionicons name="person-outline" size={22} color={C.red} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Player statistics</AppText>
                <AppText style={s.body}>
                  Personal verified appearances across every team.
                </AppText>
              </View>
            </View>
            <StatsPeriodControl
              value={playerStatsPeriod}
              onChange={setPlayerStatsPeriod}
            />
            <View style={s.playerMetricRow}>
              {[
                [playerPeriodStats.appearances, "APPS"],
                [playerPeriodStats.goals, "GOALS"],
                [playerPeriodStats.assists, "ASSISTS"],
                [playerPeriodStats.minutes, "MIN"],
              ].map(([value, label]) => (
                <View key={label} style={s.playerMetric}>
                  <AppText style={s.playerMetricValue}>{value}</AppText>
                  <AppText style={s.playerMetricLabel}>{label}</AppText>
                </View>
              ))}
            </View>
            <View style={s.teamPpgRow}>
              <AppText style={s.meta}>STARTS</AppText>
              <AppText style={s.team}>{playerPeriodStats.starts}</AppText>
            </View>
            <View style={s.teamPpgRow}>
              <AppText style={s.meta}>YELLOW / RED CARDS</AppText>
              <AppText style={s.team}>
                {playerPeriodStats.yellowCards} / {playerPeriodStats.redCards}
              </AppText>
            </View>
            <AppText style={s.settingsGroupTitle}>PLAYER INFORMATION</AppText>
            {[
              [
                "Age group",
                data.ageBand ||
                  (data.dateOfBirth
                    ? Number.parseInt(ageFromDate(data.dateOfBirth), 10) < 18
                      ? "Youth player"
                      : "Adult"
                    : "Not shared"),
              ],
              ["Nationality", data.nationality],
              ["Position", `${data.position} / ${data.secondaryPosition}`],
              ["Current club", data.club || "Unattached"],
              ["Languages", data.languages],
              ["Registration", data.registrationId],
            ].map(([label, value]) => (
              <View key={label} style={s.settingRow}>
                <AppText style={s.meta}>{label.toUpperCase()}</AppText>
                <AppText
                  style={[s.team, { maxWidth: "62%", textAlign: "right" }]}
                >
                  {value}
                </AppText>
              </View>
            ))}
            <AppText style={s.settingsGroupTitle}>30-SECOND EVIDENCE</AppText>
            {data.videos.length ? (
              data.videos.map((video, index) => (
                <Pressable
                  key={`${video.uri}-${index}`}
                  onPress={() =>
                    Alert.alert(
                      "Evidence clip",
                      `${video.name}\nReady to share with the player CV.`,
                    )
                  }
                  style={s.portfolioRow}
                >
                  <Ionicons name="play-circle" size={24} color={C.red} />
                  <View style={{ flex: 1 }}>
                    <AppText style={s.team}>{video.name}</AppText>
                    <AppText style={s.meta}>
                      ≤ 30 sec · football evidence
                    </AppText>
                  </View>
                  <Ionicons name="open-outline" size={19} color={C.red} />
                </Pressable>
              ))
            ) : (
              <AppText style={s.meta}>
                No clips added yet. Add up to eight focused moments from
                Details.
              </AppText>
            )}
          </>
        ) : null}
        <RoleAction
          icon={
            data.contactVisible ? "chatbubble-outline" : "lock-closed-outline"
          }
          title={data.contactVisible ? "Contact available" : "Contact private"}
          copy={
            data.contactVisible
              ? "Verified members can send a request"
              : "This profile is not accepting direct contact"
          }
        />
      </View>
    </ScrollView>
  );
}

function SavedRolePreview({ role, data, onEdit }) {
  if (role === "Player")
    return <PublicProfilePreview role={role} data={data} onEdit={onEdit} />;
  const title = data.name || `${role} profile`;
  const rows =
    role === "Coach"
      ? [
          ["Qualification", data.qualification || "Not added"],
          ["Area", data.area || "Not added"],
          ["Summary", data.bio || "Not added"],
        ]
      : [
          ["Association", data.association || "Not added"],
          ["Category", data.category || "Not added"],
          ["Role", data.refereeRole || "Not added"],
          ["Matches", data.matchesRefereed || 0],
        ];
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={s.subHeader}>
        <View style={{ flex: 1 }}>
          <AppText style={s.headerTitle}>{role.toUpperCase()} PROFILE</AppText>
          <AppText style={s.headerSub}>PREVIEW</AppText>
        </View>
        <Pressable onPress={onEdit} style={s.roleMiniButton}>
          <AppText style={s.roleMiniButtonText}>EDIT</AppText>
        </Pressable>
      </View>
      <View style={s.publicProfileHero}>
        <View style={s.publicProfileImageFallback}>
          <AppText style={s.profileImageInitials}>{initials(title)}</AppText>
        </View>
        <AppText style={s.publicProfileTitle}>{title}</AppText>
        <AppText style={s.publicProfileMeta}>
          {role === "Coach"
            ? data.area || "Area not added"
            : `${data.refereeRole || "Referee"} · ${data.area || "Area not added"}`}
        </AppText>
      </View>
      <View style={s.communityListSection}>
        {rows.map(([label, value]) => (
          <View key={label} style={s.settingRow}>
            <AppText style={s.meta}>{label.toUpperCase()}</AppText>
            <AppText style={[s.team, { maxWidth: "62%", textAlign: "right" }]}>
              {value}
            </AppText>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function CoachProfile({ data, update, onSave, saving = false, saved = false }) {
  const requiredComplete = Boolean(data.name?.trim() && data.area?.trim());
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RoleHeader role="Coach" title="Coach profile" />
      <View style={s.communityListSection}>
        <AppText style={s.requiredHint}>* Required to save your profile</AppText>
        <FormLabel required>Full name</FormLabel>
        <TextInput
          value={data.name}
          onChangeText={(name) => update({ name })}
          placeholder="Your name"
          placeholderTextColor="#4A5363"
          style={s.formInput}
        />
        <AppText style={s.formLabel}>Coaching qualification</AppText>
        <TextInput
          value={data.qualification}
          onChangeText={(qualification) => update({ qualification })}
          placeholder="Licence or coaching level"
          placeholderTextColor="#4A5363"
          style={s.formInput}
        />
        <FormLabel required>Area</FormLabel>
        <TextInput
          value={data.area}
          onChangeText={(area) => update({ area })}
          placeholder="Town, suburb or district"
          placeholderTextColor="#4A5363"
          style={s.formInput}
        />
        <AppText style={s.formLabel}>Coaching summary</AppText>
        <TextInput
          value={data.bio}
          onChangeText={(bio) => update({ bio })}
          placeholder="Your experience and the football you coach"
          placeholderTextColor="#4A5363"
          multiline
          style={[s.formInput, s.profileMultiline]}
        />
        <View style={s.profilePrivacyNote}>
          <Ionicons name="shield-outline" size={21} color={C.red} />
          <AppText style={[s.body, { flex: 1 }]}>
            This is your personal coach profile. Team members, chat, payments
            and squad information stay in the Team space.
          </AppText>
        </View>
        <Pressable
          disabled={!requiredComplete || saving || saved}
          onPress={onSave}
          style={[
            s.saveLineupButton,
            (!requiredComplete || saving) && s.buttonDisabled,
            saved && s.saveLineupButtonSaved,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={C.white} />
          ) : saved ? (
            <Ionicons name="checkmark-circle" size={18} color={C.white} />
          ) : null}
          <AppText style={s.saveLineupText}>
            {saving ? "SAVING PROFILE" : saved ? "PROFILE SAVED" : "SAVE PROFILE"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function RoleProfile({ role, data, update, onSaveProfile }) {
  const [view, setView] = useState("Details");
  const [editing, setEditing] = useState(!data.profileSaved);
  const [saving, setSaving] = useState(false);
  const [savedNow, setSavedNow] = useState(false);
  const requiredComplete =
    role === "Player"
      ? Boolean(
          data.name?.trim() &&
            data.position &&
            data.dateOfBirth &&
            data.area?.trim(),
        )
      : Boolean(data.name?.trim());
  const saveProfile = async () => {
    if (!requiredComplete) {
      Alert.alert(
        "Complete required fields",
        "Fill in every field marked * before saving.",
      );
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile(data);
      setSavedNow(true);
      await holdSuccessState();
      setEditing(false);
    } catch {
      showActionError(
        "The profile was not saved.",
        "The profile update did not finish.",
        "Keep your changes, check your connection and press Save profile again.",
      );
    } finally {
      setSaving(false);
      setSavedNow(false);
    }
  };
  if (data.profileSaved && !editing)
    return (
      <SavedRolePreview
        role={role}
        data={data}
        onEdit={() => setEditing(true)}
      />
    );
  if (role === "Coach")
    return (
      <CoachProfile
        data={data}
        update={update}
        onSave={saveProfile}
        saving={saving}
        saved={savedNow}
      />
    );
  if (role === "Referee")
    return (
      <RefereeProfile
        data={data}
        update={update}
        onSave={saveProfile}
        saving={saving}
        saved={savedNow}
      />
    );
  const playerLike = role === "Player";
  const imageUri = data.profileImage;
  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled)
      update(
        { profileImage: result.assets[0].uri },
      );
  };
  const requestVerification = () => {
    if (!data.name?.trim())
      return Alert.alert(
        "Complete the profile first",
        "Add the required identity details before requesting verification.",
      );
    update({ verificationRequested: true });
  };
  const title =
    data.name || `${role} profile`;
  if (view === "Portfolio")
    return (
      <ProfilePortfolio
        role={role}
        data={data}
        update={update}
        view={view}
        setView={setView}
      />
    );
  if (view === "Public view")
    return (
      <PublicProfilePreview
        role={role}
        data={data}
        view={view}
        setView={setView}
      />
    );
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <RoleHeader
        role={role}
        title={playerLike ? "International player CV" : `${role} profile`}
      />
      <ProfileTabs value={view} onChange={setView} />
      <View style={s.profileIdentity}>
        <Pressable
        disabled={!MEDIA_UPLOADS_ENABLED}
        onPress={pickImage}
        style={s.profileImageButton}
      >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={s.profileImage} />
          ) : (
            <AppText style={s.profileImageInitials}>{initials(title)}</AppText>
          )}
          {MEDIA_UPLOADS_ENABLED ? (
            <View style={s.profileImageEdit}>
              <Ionicons name="camera" size={14} color="white" />
            </View>
          ) : null}
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={s.playerIdentityName}>{title}</AppText>
          <AppText style={s.meta}>
            {playerLike
              ? `${data.position} · ${data.club || "Looking for a club"}`
              : data.area || "Area not added"}
          </AppText>
          <View style={s.profileVerificationLine}>
            <Ionicons
              name={
                data.verificationRequested ? "time" : "shield-checkmark-outline"
              }
              size={15}
              color={data.verificationRequested ? C.gold : C.muted}
            />
            <AppText style={s.meta}>
              {data.verificationRequested
                ? "Verification review requested"
                : "Not yet verified"}
            </AppText>
          </View>
        </View>
      </View>
      <View style={s.communityListSection}>
        <AppText style={s.requiredHint}>* Required to save your profile</AppText>
        <AppText style={s.settingsGroupTitle}>
          {playerLike ? "FOOTBALL IDENTITY" : "YOUR DETAILS"}
        </AppText>
        <FormLabel required>
          {"Full name"}
        </FormLabel>
        <TextInput
          value={data.name}
          onChangeText={(name) => {
            update({ name });
          }}
          placeholder="Full name"
          style={s.formInput}
        />
        {playerLike ? (
          <>
            <ProfileChoiceGroup
              label="Primary position"
              required
              options={["Goalkeeper", "Defender", "Midfielder", "Forward"]}
              value={data.position}
              onChange={(position) =>
                update({
                  position,
                  secondaryPosition: secondaryPositionsByPrimary[
                    position
                  ]?.includes(data.secondaryPosition)
                    ? data.secondaryPosition
                    : "",
                })
              }
            />
            <ProfileChoiceGroup
              label="Secondary position"
              options={secondaryPositionsByPrimary[data.position] || []}
              value={data.secondaryPosition}
              onChange={(secondaryPosition) => update({ secondaryPosition })}
            />
            <ProfileChoiceGroup
              label="Preferred foot"
              options={["Right", "Left", "Both"]}
              value={data.preferredFoot}
              onChange={(preferredFoot) => update({ preferredFoot })}
            />
            <AppText style={s.settingsGroupTitle}>PERSONAL & PHYSICAL</AppText>
            {[
              ["Date of birth", "dateOfBirth", "14 May 2002"],
              ["Nationality", "nationality", "For example, Kenyan"],
              ["Height (cm)", "heightCm", "181"],
              ["Weight (kg)", "weightKg", "74"],
              ["Languages", "languages", "For example, English, Swahili"],
              ["Registration ID", "registrationId", "Association registration"],
            ].map(([label, key, placeholder]) => (
              <React.Fragment key={key}>
                <FormLabel required={key === "dateOfBirth"}>{label}</FormLabel>
                {key === "dateOfBirth" ? (
                  <DateField
                    value={data.dateOfBirth}
                    onChange={(dateOfBirth) => update({ dateOfBirth })}
                    maximumDate={new Date()}
                    accessibilityLabel="Choose date of birth"
                  />
                ) : (
                  <TextInput
                    value={data[key]}
                    onChangeText={(value) =>
                      update({
                        [key]:
                          key === "heightCm" || key === "weightKg"
                            ? numbersOnly(value)
                            : value,
                      })
                    }
                    placeholder={placeholder}
                    keyboardType={
                      key === "heightCm" || key === "weightKg"
                        ? "numeric"
                        : "default"
                    }
                    style={s.formInput}
                  />
                )}
              </React.Fragment>
            ))}
            <ProfileChoiceGroup
              label="Contract status"
              options={["Available", "Open to offers", "Under contract"]}
              value={data.contractStatus}
              onChange={(contractStatus) => update({ contractStatus })}
            />
            <FormLabel required>Home area</FormLabel>
            <TextInput
              value={data.area}
              onChangeText={(area) => update({ area })}
              placeholder="Area and city"
              style={s.formInput}
            />
            <AppText style={s.formLabel}>Playing summary</AppText>
            <TextInput
              value={data.bio}
              onChangeText={(bio) => update({ bio })}
              placeholder="Describe your football and availability"
              multiline
              style={[s.formInput, s.profileMultiline]}
            />
            {MEDIA_UPLOADS_ENABLED ? (
            <Pressable
              onPress={() => choosePlayerClip(data, update)}
              style={s.profileEvidence}
            >
              <Ionicons name="videocam-outline" size={22} color={C.red} />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Add a 30-second evidence clip</AppText>
                <AppText style={s.meta}>
                  {data.videos.length}/8 clips · one decisive moment per clip
                </AppText>
              </View>
              <Ionicons name="add" size={21} color={C.red} />
            </Pressable>
            ) : null}
            <AppText style={s.settingsGroupTitle}>YOUTH LINK & CONSENT</AppText>
            <AppText style={s.body}>
              Exact birth dates, guardian contacts and addresses stay private.
              Public profiles show only an age band and whether protection is
              linked.
            </AppText>
            <TextInput
              value={data.guardianName || ""}
              onChangeText={(guardianName) => update({ guardianName })}
              placeholder="Guardian or trusted adult name"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            <TextInput
              value={data.guardianContact || ""}
              onChangeText={(guardianContact) => update({ guardianContact })}
              placeholder="Private guardian contact"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            <TextInput
              value={data.guardianAccountId || ""}
              onChangeText={(guardianAccountId) =>
                update({
                  guardianAccountId: guardianAccountId.trim(),
                  guardianLinked: Boolean(guardianAccountId.trim()),
                })
              }
              autoCapitalize="none"
              placeholder="Guardian account code"
              placeholderTextColor={C.muted}
              style={s.formInput}
            />
            <View style={s.settingRow}>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>Guardian linked</AppText>
                <AppText style={s.meta}>
                  Required for private adult-to-youth contact
                </AppText>
              </View>
              <View
                style={[
                  s.toggleTrack,
                  data.guardianLinked && s.toggleTrackActive,
                ]}
              >
                <View
                  style={[
                    s.toggleKnob,
                    data.guardianLinked && s.toggleKnobActive,
                  ]}
                />
              </View>
            </View>
            {[
              ["consentPhotos", "Photos"],
              ["consentVideos", "Videos"],
              ["consentTransport", "Team transport"],
              ["consentTrials", "Club trials"],
            ].map(([key, label]) => (
              <Pressable
                key={key}
                style={s.settingRow}
                onPress={() => update({ [key]: !data[key] })}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={s.team}>{label}</AppText>
                  <AppText style={s.meta}>
                    {data[key] ? "Consent recorded" : "No consent recorded"}
                  </AppText>
                </View>
                <Ionicons
                  name={data[key] ? "checkmark-circle" : "ellipse-outline"}
                  size={22}
                  color={data[key] ? C.green : C.muted}
                />
              </Pressable>
            ))}
          </>
        ) : null}
        <Pressable
          onPress={() => update({ contactVisible: !data.contactVisible })}
          style={s.settingRow}
        >
          <View style={{ flex: 1 }}>
            <AppText style={s.team}>Allow direct contact</AppText>
            <AppText style={s.meta}>
              {data.contactVisible
                ? "Verified members can contact this profile"
                : "Contact details remain private"}
            </AppText>
          </View>
          <View
            style={[s.toggleTrack, data.contactVisible && s.toggleTrackActive]}
          >
            <View
              style={[s.toggleKnob, data.contactVisible && s.toggleKnobActive]}
            />
          </View>
        </Pressable>
        <Pressable
          onPress={requestVerification}
          style={[
            s.outlineButton,
            data.verificationRequested && s.profileVerificationRequested,
          ]}
        >
          <Ionicons
            name={
              data.verificationRequested
                ? "time-outline"
                : "shield-checkmark-outline"
            }
            size={18}
            color={C.red}
          />
          <AppText style={s.buttonText}>
            {data.verificationRequested
              ? "VERIFICATION REQUESTED"
              : "REQUEST VERIFICATION"}
          </AppText>
        </Pressable>
        <Pressable
          disabled={saving || savedNow || !requiredComplete}
          onPress={saveProfile}
          style={[
            s.saveLineupButton,
            (saving || !requiredComplete) && s.buttonDisabled,
            savedNow && s.saveLineupButtonSaved,
          ]}
        >
          {saving ? (
            <ActivityIndicator color={C.white} />
          ) : savedNow ? (
            <Ionicons name="checkmark-circle" size={18} color={C.white} />
          ) : null}
          <AppText style={s.saveLineupText}>
            {saving ? "SAVING PROFILE" : savedNow ? "PROFILE SAVED" : "SAVE PROFILE"}
          </AppText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const refereeAssignments = [];

function RefereeAssignments({ data, update, assignments = [], onRespond, rating }) {
  const [busyId, setBusyId] = useState(null);
  const ranked = assignments.map((assignment) => ({
    ...assignment,
    match: assignment.matchLabel,
    date: `${formatStoredDate(assignment.matchDate)} · ${assignment.kickoff}`,
    ground: assignment.venue,
    role: "Referee",
    transport: 0,
    eligible: true,
  }));
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
      <RoleHeader role="Referee" title="Paid appointments" />
      <View style={s.teamsSection}>
        <AppText style={s.teamsSectionTitle}>Your rating</AppText>
        <RatingLine summary={rating} />
      </View>
      <View style={s.communityListSection}>
        <View style={s.profilePrivacyNote}>
          <Ionicons name="options-outline" size={21} color={C.red} />
          <AppText style={[s.body, { flex: 1 }]}>
            Your category, certificates, observer reports and experience place
            eligible matches first. Fees are always shown before you apply.
          </AppText>
        </View>
        {ranked.map((assignment, index) => {
          const active = assignment.status === "accepted";
          return (
            <View key={assignment.id} style={s.roleFixture}>
              <View style={s.scoutReportHead}>
                <AppText style={s.communityStatus}>
                  {index === 0
                    ? "BEST MATCH"
                    : assignment.eligible
                      ? "ELIGIBLE"
                      : `TIER ${assignment.minimumTier} REQUIRED`}
                </AppText>
                <AppText style={s.playerMetricValue}>
                  USD {assignment.fee}
                </AppText>
              </View>
              <AppText style={s.meta}>
                {assignment.date} · {assignment.ground}
              </AppText>
              <AppText style={s.assignmentTeams}>{assignment.match}</AppText>
              <AppText style={s.body}>
                {assignment.role} · USD {assignment.transport} transport
                included
              </AppText>
              <Pressable
                disabled={active || busyId === assignment.id}
                onPress={async () => {
                  setBusyId(assignment.id);
                  try {
                    await onRespond(assignment, "accepted");
                  } catch (error) {
                    showActionError(
                      "The referee appointment was not accepted.",
                      plainError(error) || "The appointment update did not finish.",
                      "Check the fixture and connection, then accept again.",
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                style={[
                  s.saveLineupButton,
                  active && s.saveLineupButtonSaved,
                  (active || busyId === assignment.id) && s.buttonDisabled,
                ]}
              >
                <AppText style={s.saveLineupText}>
                  {busyId === assignment.id
                    ? "ACCEPTING"
                    : active
                      ? "APPOINTMENT ACCEPTED"
                      : "ACCEPT APPOINTMENT"}
                </AppText>
              </Pressable>
            </View>
          );
        })}
        {!ranked.length ? (
          <View style={s.emptyState}>
            <Ionicons name="flag-outline" size={30} color={C.muted} />
            <AppText style={s.team}>No appointments yet</AppText>
            <AppText style={s.body}>
              Eligible referee appointments will appear here.
            </AppText>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

function PlayerAppearanceEntry({ data, update, close }) {
  const [opponent, setOpponent] = useState("");
  const [playedOn, setPlayedOn] = useState("");
  const [minutes, setMinutes] = useState("");
  const [goals, setGoals] = useState("0");
  const [assists, setAssists] = useState("0");
  const [matchType, setMatchType] = useState("Friendly");
  const [submitted, setSubmitted] = useState(false);
  const claims = data.appearanceClaims || [];
  const numeric = (value) => value.replace(/[^0-9]/g, "");
  const submitAppearance = () => {
    if (!opponent.trim() || !playedOn.trim()) return;
    const claim = {
      id: `appearance-${Date.now()}`,
      opponent: opponent.trim(),
      playedOn: playedOn.trim(),
      minutes: Number(minutes || 0),
      goals: Number(goals || 0),
      assists: Number(assists || 0),
      matchType,
      status: "Awaiting team confirmation",
      created: "Today",
    };
    update({ appearanceClaims: [claim, ...claims] });
    setOpponent("");
    setPlayedOn("");
    setMinutes("");
    setGoals("0");
    setAssists("0");
    setSubmitted(true);
  };
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={KEYBOARD_MOVES}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 34 }}
      >
        <View style={s.subHeader}>
          <Pressable onPress={close} accessibilityLabel="Back to player home">
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>ADD APPEARANCE</AppText>
            <AppText style={s.headerSub}>
              SELF-REPORTED · REVIEWED BY YOUR TEAM
            </AppText>
          </View>
        </View>
        <View style={s.appearanceIntro}>
          <Ionicons name="football-outline" size={25} color={C.gold} />
          <View style={{ flex: 1 }}>
            <AppText style={s.appearanceIntroTitle}>
              Tell us where you played.
            </AppText>
            <AppText style={s.appearanceIntroCopy}>
              Your entry appears immediately as reported by you. It becomes an
              official statistic only after a coach or opponent confirms it.
            </AppText>
          </View>
        </View>
        <View style={s.communityListSection}>
          {submitted ? (
            <View style={s.appearanceSuccess} accessibilityRole="alert">
              <Ionicons name="checkmark-circle" size={21} color={C.green} />
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>
                  Appearance sent for confirmation
                </AppText>
                <AppText style={s.meta}>
                  Your official totals have not changed yet.
                </AppText>
              </View>
            </View>
          ) : null}
          <AppText style={s.formLabel}>Opponent</AppText>
          <TextInput
            value={opponent}
            onChangeText={(value) => {
              setOpponent(value);
              setSubmitted(false);
            }}
            placeholder="e.g. Mbare City Boys"
            placeholderTextColor="#4A5363"
            style={s.formInput}
          />
          <AppText style={s.formLabel}>When did you play?</AppText>
          <DateField
            value={playedOn}
            onChange={setPlayedOn}
            maximumDate={new Date()}
            accessibilityLabel="Choose appearance date"
          />
          <ProfileChoiceGroup
            label="Match type"
            options={["Friendly", "League", "Cup"]}
            value={matchType}
            onChange={setMatchType}
          />
          <View style={s.appearanceStatInputs}>
            {[
              ["Minutes", minutes, setMinutes],
              ["Goals", goals, setGoals],
              ["Assists", assists, setAssists],
            ].map(([label, value, setter]) => (
              <View key={label} style={s.appearanceStatInput}>
                <AppText style={s.formLabel}>{label}</AppText>
                <TextInput
                  value={value}
                  onChangeText={(next) => setter(numeric(next))}
                  keyboardType="numeric"
                  style={[s.formInput, s.appearanceNumberInput]}
                  accessibilityLabel={label}
                />
              </View>
            ))}
          </View>
          <Pressable
            disabled={!opponent.trim() || !playedOn.trim()}
            onPress={submitAppearance}
            style={[
              s.saveLineupButton,
              (!opponent.trim() || !playedOn.trim()) && s.buttonDisabled,
            ]}
          >
            <Ionicons name="send-outline" size={18} color="white" />
            <AppText style={s.saveLineupText}>SEND FOR CONFIRMATION</AppText>
          </Pressable>

          {claims.length ? (
            <View style={s.appearanceHistory}>
              <AppText style={s.communitySectionTitle}>
                Your submissions
              </AppText>
              {claims.map((claim) => (
                <View key={claim.id} style={s.appearanceClaimRow}>
                  <View style={s.appearanceClaimIcon}>
                    <Ionicons name="time-outline" size={19} color={C.red} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText style={s.team}>vs {claim.opponent}</AppText>
                    <AppText style={s.meta}>
                      {formatStoredDate(claim.playedOn)} · {claim.minutes} min ·{" "}
                      {claim.goals} goals
                    </AppText>
                    <AppText style={s.appearanceClaimStatus}>
                      {claim.status}
                    </AppText>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Signed-in role switcher lives in More (not pinned above every screen).
const RoleBarContext = createContext(null);
function RoleBarSection() {
  const bar = useContext(RoleBarContext);
  if (!bar) return null;
  return (
    <View style={s.roleBarSection}>
      <AppText style={s.settingsGroupTitle}>YOUR ROLES</AppText>
      {bar}
    </View>
  );
}

function AccountRoleBar({ roles, activeRole, onSwitch, onAdd, onRemove }) {
  const [mode, setMode] = useState("switch");
  const [busyRole, setBusyRole] = useState(null);
  const availableRoles = ENTRY_ROLES.map(([role]) => role).filter(
    (role) => !roles.includes(role),
  );
  const addRole = async (role) => {
    setBusyRole(role);
    try {
      await onAdd(role);
      setMode("switch");
    } catch {
      showActionError(
        "The role was not added.",
        "The account update did not finish.",
        "Check your connection and add the role again.",
      );
    } finally {
      setBusyRole(null);
    }
  };
  const removeRole = async (role) => {
    setBusyRole(role);
    try {
      await onRemove(role);
      setMode("switch");
    } catch {
      showActionError(
        "The role was not removed.",
        "The account update did not finish or it is your only role.",
        "Keep at least one role, then try removing it again.",
      );
    } finally {
      setBusyRole(null);
    }
  };
  const visibleRoles = mode === "add" ? availableRoles : roles;
  return (
    <View style={s.accountRoleBar}>
      <ScrollView
        style={{ flex: 1 }}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.accountRoleBarContent}
      >
        {visibleRoles.map((role) => {
          const active = role === activeRole;
          return (
            <Pressable
              key={role}
              onPress={() =>
                mode === "add"
                  ? addRole(role)
                  : mode === "remove"
                    ? removeRole(role)
                    : onSwitch(role)
              }
              disabled={Boolean(busyRole)}
              style={[s.accountRoleChoice, active && s.accountRoleChoiceActive]}
            >
              <AppText
                style={[
                  s.accountRoleChoiceText,
                  active && s.accountRoleChoiceTextActive,
                ]}
              >
                {busyRole === role
                  ? mode === "remove"
                    ? "Removing…"
                    : "Adding…"
                  : role}
              </AppText>
              {mode === "remove" ? (
                <Ionicons
                  name="close"
                  size={16}
                  color={active ? C.white : C.red}
                />
              ) : null}
            </Pressable>
          );
        })}
        <Pressable
          onPress={() =>
            setMode((current) => (current === "add" ? "switch" : "add"))
          }
          style={s.accountRoleAdd}
          accessibilityLabel={
            mode === "add" ? "Cancel adding role" : "Add another role"
          }
        >
          <Ionicons
            name={mode === "add" ? "close" : "add"}
            size={18}
            color={C.red}
          />
          <AppText style={s.accountRoleAddText}>
            {mode === "add" ? "Cancel" : "Add role"}
          </AppText>
        </Pressable>
        <Pressable
          onPress={() =>
            setMode((current) => (current === "remove" ? "switch" : "remove"))
          }
          disabled={roles.length < 2}
          style={[s.accountRoleAdd, roles.length < 2 && s.buttonDisabled]}
          accessibilityLabel={
            mode === "remove" ? "Cancel removing role" : "Remove a role"
          }
        >
          <Ionicons
            name={mode === "remove" ? "close" : "remove"}
            size={18}
            color={C.red}
          />
          <AppText style={s.accountRoleAddText}>
            {mode === "remove" ? "Cancel" : "Remove role"}
          </AppText>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function RoleWorkspace({
  classes = [],
  role,
  section,
  data,
  update,
  onSignOut,
  publicProfiles = [],
  onSaveProfile,
  conversations = [],
  currentUid,
  refereeAssignments = [],
  onRespondReferee,
  matches = [],
  teams = [],
  team,
  notifications = [],
  onClearNotification,
  leagues = [],
  onStartDirectChat,
  onOpenPublicRoute,
  matchReviews = [],
}) {
  const explore = useContext(SportContext);
  const [roleLangOpen, setRoleLangOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(false);
  const [selectedPrivateChat, setSelectedPrivateChat] = useState(null);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [privateChatError, setPrivateChatError] = useState("");
  const [showNotificationInbox, setShowNotificationInbox] = useState(false);
  useEffect(() => {
    if (!selectedPrivateChat?.id) return undefined;
    setPrivateChatError("");
    markConversationRead(selectedPrivateChat.id, currentUid).catch(() => {});
    return subscribeConversationMessages(
      selectedPrivateChat.id,
      setPrivateMessages,
      () => {
        setPrivateMessages([]);
        setPrivateChatError(
          actionErrorText(
            "Messages did not load.",
            "The private conversation could not be reached.",
            "Check your connection and reopen the chat.",
          ),
        );
      },
    );
  }, [selectedPrivateChat?.id, currentUid]);
  useEffect(() => {
    setDetail(null);
    setSaved(false);
    setSelectedPrivateChat(null);
  }, [section]);
  const playerLike = role === "Player";
  const toggleList = (key, item) =>
    update((current) => ({
      [key]: current[key].includes(item)
        ? current[key].filter((value) => value !== item)
        : [...current[key], item],
    }));
  const pickVideo = () => choosePlayerClip(data, update);
  if (showNotificationInbox)
    return (
      <NotificationInbox
        notifications={notifications}
        onClear={onClearNotification}
        close={() => setShowNotificationInbox(false)}
      />
    );
  if (detail === "appearance")
    return (
      <PlayerAppearanceEntry
        data={data}
        update={update}
        close={() => setDetail(null)}
      />
    );
  if (detail === "profile")
    return (
      <View style={{ flex: 1 }}>
        <View style={s.subHeader}>
          <Pressable
            onPress={() => setDetail(null)}
            accessibilityRole="button"
            accessibilityLabel="Back to More"
          >
            <Ionicons name="close" size={23} color={C.ink} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>PROFILE</AppText>
            <AppText style={s.headerSub}>{role.toUpperCase()} ACCOUNT</AppText>
          </View>
        </View>
        <RoleProfile
          role={role}
          data={data}
          update={update}
          onSaveProfile={onSaveProfile}
        />
      </View>
    );
  if (detail === "private-chat" || section === "Chat") {
    const availableChats = conversations.filter(
      (conversation) =>
        ["team", "player", "direct"].includes(conversation.scope) &&
        conversation.archived !== true,
    );
    if (selectedPrivateChat)
      return (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={KEYBOARD_MOVES}
        >
          <View style={s.subHeader}>
            <Pressable onPress={() => setSelectedPrivateChat(null)}>
              <Ionicons name="arrow-back" size={23} />
            </Pressable>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <AppText style={s.headerTitle}>
                {selectedPrivateChat.title || "PRIVATE CHAT"}
              </AppText>
              <AppText style={s.headerSub}>ONLY MEMBERS CAN READ THIS</AppText>
            </View>
            {["player", "direct"].includes(selectedPrivateChat.scope) ? (
              <Pressable
                onPress={() =>
                  closeConversation(selectedPrivateChat.id, currentUid)
                    .then(() => setSelectedPrivateChat(null))
                    .catch(() =>
                      showActionError(
                        "The chat was not closed.",
                        "The close request did not finish.",
                        "Keep the chat open and try Close chat again.",
                      ),
                    )
                }
              >
                <AppText style={s.communitySeeAll}>CLOSE CHAT</AppText>
              </Pressable>
            ) : (
              <Ionicons name="lock-closed" size={17} color={C.green} />
            )}
          </View>
          {["player", "direct"].includes(selectedPrivateChat.scope) ? (
            <View style={s.chatSafetyBar}>
              <Pressable
                style={s.chatSafetyAction}
                onPress={async () => {
                  const muted =
                    selectedPrivateChat.mutedBy?.includes(currentUid);
                  await setConversationControl(
                    selectedPrivateChat.id,
                    currentUid,
                    "mute",
                    !muted,
                  );
                  setSelectedPrivateChat((current) => ({
                    ...current,
                    mutedBy: muted
                      ? (current.mutedBy || []).filter(
                          (id) => id !== currentUid,
                        )
                      : [...(current.mutedBy || []), currentUid],
                  }));
                }}
              >
                <Ionicons
                  name="notifications-off-outline"
                  size={17}
                  color={C.red}
                />
                <AppText style={s.chatSafetyText}>
                  {selectedPrivateChat.mutedBy?.includes(currentUid)
                    ? "Unmute"
                    : "Mute"}
                </AppText>
              </Pressable>
              <Pressable
                style={s.chatSafetyAction}
                onPress={() =>
                  Alert.alert(
                    selectedPrivateChat.blockedBy?.includes(currentUid)
                      ? "Unblock chat?"
                      : "Block chat?",
                    "Blocking stops new messages in this conversation.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: selectedPrivateChat.blockedBy?.includes(
                          currentUid,
                        )
                          ? "Unblock"
                          : "Block",
                        style: "destructive",
                        onPress: async () => {
                          const blocked =
                            selectedPrivateChat.blockedBy?.includes(currentUid);
                          await setConversationControl(
                            selectedPrivateChat.id,
                            currentUid,
                            "block",
                            !blocked,
                          );
                          setSelectedPrivateChat((current) => ({
                            ...current,
                            blockedBy: blocked
                              ? (current.blockedBy || []).filter(
                                  (id) => id !== currentUid,
                                )
                              : [...(current.blockedBy || []), currentUid],
                          }));
                        },
                      },
                    ],
                  )
                }
              >
                <Ionicons name="ban-outline" size={17} color={C.red} />
                <AppText style={s.chatSafetyText}>Block</AppText>
              </Pressable>
              <Pressable
                style={s.chatSafetyAction}
                onPress={() =>
                  reportConversation(
                    selectedPrivateChat.id,
                    currentUid,
                    "Conversation reported from chat controls.",
                  )
                    .then(() =>
                      Alert.alert(
                        "Report saved",
                        "It is stored privately with an audit entry. Blocking is available separately.",
                      ),
                    )
                    .catch(() =>
                      showActionError(
                        "The chat report was not saved.",
                        "The private report request did not finish.",
                        "Keep the chat blocked if needed, then submit the report again.",
                      ),
                    )
                }
              >
                <Ionicons name="flag-outline" size={17} color={C.red} />
                <AppText style={s.chatSafetyText}>Report</AppText>
              </Pressable>
            </View>
          ) : null}
          <ChatScroll
            contentContainerStyle={s.conversationMessages}
          >
            {privateChatError ? (
              <View style={s.chatNotice}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color="#9C2635"
                />
                <AppText style={[s.body, { flex: 1 }]}>
                  {privateChatError}
                </AppText>
              </View>
            ) : null}
            {!privateMessages.length ? (
              <View style={s.chatEmpty}>
                <Ionicons name="chatbubble-outline" size={28} color={C.muted} />
                <AppText style={s.team}>Start the conversation</AppText>
              </View>
            ) : null}
            {privateMessages.map((message) => (
              <View
                key={message.id}
                style={[
                  s.chatBubble,
                  message.senderId === currentUid && s.chatBubbleOwn,
                ]}
              >
                <AppText
                  style={[
                    s.body,
                    message.senderId === currentUid && { color: C.white },
                  ]}
                >
                  {message.text}
                </AppText>
                <AppText
                  style={[
                    s.chatMessageTime,
                    message.senderId === currentUid && s.chatMessageTimeOwn,
                  ]}
                >
                  {formatChatTime(message.createdAt)}
                </AppText>
              </View>
            ))}
          </ChatScroll>
          <ChatBox value={draft} onChange={setDraft} placeholder="Write a message" onSend={(text) => sendConversationMessage(selectedPrivateChat.id, currentUid, text)} />
        </KeyboardAvoidingView>
      );
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.subHeader}>
          {section !== "Chat" ? (
            <Pressable onPress={() => setDetail(null)}>
              <Ionicons name="arrow-back" size={23} />
            </Pressable>
          ) : null}
          <View style={{ marginLeft: section === "Chat" ? 0 : 14 }}>
            <AppText style={s.headerTitle}>PRIVATE CHATS</AppText>
            <AppText style={s.headerSub}>
              YOU CAN SEND AND RECEIVE MESSAGES
            </AppText>
          </View>
        </View>
        <View style={s.communityListSection}>
          {availableChats.map((conversation) => (
            <Pressable
              key={conversation.id}
              style={s.chatRow}
              onPress={() => setSelectedPrivateChat(conversation)}
            >
              <View style={s.playerAvatar}>
                <AppText style={s.playerAvatarText}>
                  {initials(conversation.title || "Chat")}
                </AppText>
                {conversation.scope === "direct" && !conversation.youthParticipantIds?.length ? <OnDot uid={(conversation.participantIds || []).find((id) => id !== currentUid)} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>
                  {conversation.title || "Team chat"}
                </AppText>
                <AppText style={s.meta}>
                  {conversation.lastMessage ||
                    (conversation.scope === "player"
                      ? "Private player and coach chat"
                      : conversation.scope === "direct"
                        ? "Private football conversation"
                        : "Team chat")}
                </AppText>
              </View>
              {conversationIsUnread(conversation, currentUid) ? (
                <View style={s.unreadBadge} />
              ) : (
                <Ionicons name="lock-closed" size={15} color={C.green} />
              )}
            </Pressable>
          ))}
          {!availableChats.length ? (
            <View style={s.emptyState}>
              <Ionicons name="chatbubbles-outline" size={28} color={C.muted} />
              <AppText style={s.team}>No chat is available yet</AppText>
              <AppText style={s.body}>
                A chat starts when you message a player, coach or team.
              </AppText>
              <Pressable style={ex.emptyBtn} onPress={() => explore.go?.("Coaches")} accessibilityRole="button">
                <AppText style={ex.emptyBtnText}>Find coaches and classes</AppText>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }
  if (detail === "chat")
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setDetail(null)}>
            <Ionicons name="arrow-back" size={23} />
          </Pressable>
          <View style={{ marginLeft: 14 }}>
            <AppText style={s.headerTitle}>TEAM CHAT</AppText>
            <AppText style={s.headerSub}>{data.club || "NO CLUB YET"}</AppText>
          </View>
        </View>
        <View style={s.communityListSection}>
          {data.messages.length ? (
            data.messages.map((message, index) => (
              <View key={`${message}-${index}`} style={s.chatBubble}>
                <AppText style={s.body}>{message}</AppText>
              </View>
            ))
          ) : (
            <View style={s.emptyState}>
              <Ionicons name="chatbubbles-outline" size={28} color={C.muted} />
              <AppText style={s.team}>No messages yet</AppText>
            </View>
          )}
          <View style={s.chatComposer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message the team"
              style={s.chatInput}
            />
            <Pressable
              disabled={!draft.trim()}
              onPress={() => {
                update((current) => ({
                  messages: [...current.messages, `You: ${draft.trim()}`],
                  chatRead: true,
                }));
                setDraft("");
              }}
              style={[s.roleMiniButton, !draft.trim() && s.buttonDisabled]}
            >
              <Ionicons name="send" color="white" size={17} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  if (section === "Chat")
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <RoleHeader role={role} title="Messages and appointments" />
        <View style={s.communityListSection}>
          <Pressable style={s.menu} onPress={() => setDetail("private-chat")}>
            <View style={s.utilityIcon}>
              <Ionicons name="chatbubbles-outline" size={21} color={C.red} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={s.team}>Private chats</AppText>
              <AppText style={s.meta}>
                Team messages and recruitment conversations
              </AppText>
            </View>
            <AppText style={s.bestMatch}>
              {conversations.filter((item) => item.archived !== true).length}
            </AppText>
          </Pressable>
          <AppText style={s.settingsGroupTitle}>APPOINTMENT UPDATES</AppText>
          {notifications.map((notification) => (
            <View style={s.requestRow} key={notification.id}>
              <View style={s.utilityIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color={C.red}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={s.team}>{notification.title}</AppText>
                <AppText style={s.body}>{notification.body}</AppText>
              </View>
              <Pressable onPress={() => onClearNotification?.(notification)}>
                <Ionicons
                  name="close-circle-outline"
                  size={21}
                  color={C.muted}
                />
              </Pressable>
            </View>
          ))}
          {!notifications.length ? (
            <View style={s.emptyState}>
              <Ionicons name="mail-open-outline" size={28} color={C.muted} />
              <AppText style={s.team}>No appointment updates</AppText>
              <AppText style={s.body}>
                Referee appointment news will appear here.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  if (section === "Appointments" && role === "Referee")
    return (
      <RefereeAssignments
        data={data}
        update={update}
        rating={refereeRatingSummary(currentUid, matchReviews)}
        assignments={refereeAssignments.filter(
          (assignment) =>
            assignment.refereeId === currentUid &&
            assignment.status !== "team_confirmation",
        )}
        onRespond={onRespondReferee}
      />
    );
  if (section === "Games" || section === "Matches")
    return (
      <CommunityMatches
        team={team}
        matches={matches}
        teams={teams}
        publicProfiles={publicProfiles}
        currentUid={currentUid}
      />
    );
  if (section === "History")
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <RoleHeader role={role} title="Games refereed" />
        <View style={s.communityListSection}>
          <View style={s.emptyState}>
            <Ionicons name="time-outline" size={30} color={C.muted} />
            <AppText style={s.team}>No history yet</AppText>
            <AppText style={s.body}>
              Completed appointments will appear here.
            </AppText>
          </View>
        </View>
      </ScrollView>
    );
  if (section === "Teams" && playerLike)
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <RoleHeader role={role} title="Teams and training" />
        <View style={s.communityListSection}>
          <View style={s.emptyState}>
            <Ionicons name="shield-outline" size={30} color={C.muted} />
            <AppText style={s.team}>No team connected</AppText>
            <AppText style={s.body}>
              Teams and open training sessions will appear here.
            </AppText>
          </View>
        </View>
      </ScrollView>
    );
  if (section === "Profile")
    return (
      <RoleProfile
        role={role}
        data={data}
        update={update}
        onSaveProfile={onSaveProfile}
      />
    );
  if (section === "More")
    return (
      <View style={s.roleMorePage}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 12 }}
        >
          <MeTop />
          <ModeSwitch />
          <SwitchRows />
          <View style={s.communityListSection}>
          <RoleAction
            icon="chatbubbles-outline"
            title="Chat"
            copy="Your messages"
            action={() => explore.go?.("Chat")}
            label="OPEN"
          />
          {explore.mode ? (
          <RoleAction
            icon="person-circle-outline"
            title={`${role} profile`}
            copy="View or update your public sports profile"
            action={() => setDetail("profile")}
            label="OPEN"
          />
          ) : null}
          {playerLike && MEDIA_UPLOADS_ENABLED ? (
            <>
              <RoleAction
                icon="videocam-outline"
                title="Football videos"
                copy={`${data.videos.length} saved on this device`}
                action={pickVideo}
                label="ADD"
              />
            </>
          ) : null}
          <RoleAction
            icon="language-outline"
            title="Language and text size"
            copy="English, Shona or Ndebele; bigger text"
            action={() => setRoleLangOpen(true)}
            label="OPEN"
          />
          <LanguageSheet visible={roleLangOpen} close={() => setRoleLangOpen(false)} />
          <RoleAction
            icon="document-text-outline"
            title="Terms & Conditions"
            copy="The rules for using Grassroots"
            action={() => onOpenPublicRoute("terms")}
            label="OPEN"
          />
          <RoleAction
            icon="lock-closed-outline"
            title="Privacy Policy"
            copy="How your personal information is handled"
            action={() => onOpenPublicRoute("privacy")}
            label="OPEN"
          />
          <SignOutAction onSignOut={onSignOut} />
          </View>
        </ScrollView>
      </View>
    );
  return (
    <ExploreHome
      leagues={leagues}
      mode={role}
      team={team}
      teams={teams}
      classes={classes}
      data={data}
      notifications={notifications}
      matches={matches}
      onNotifications={() => setShowNotificationInbox(true)}
      onToggleAvailability={() => update({ availability: !data.availability })}
    />
  );
}

// One list that fails to load must never empty the others.
const soft = (name, request) =>
  request.catch((error) => {
    console.warn("List did not load:", name, error?.code || error?.message);
    return null;
  });

function App() {
  const [tab, setTab] = useState("Home");
  const reducedMotion = useReducedMotionPreference();
  const screenMotion = useRef(new Animated.Value(1)).current;
  const [publicRoute, setPublicRoute] = useState(() =>
    Platform.OS === "web" && globalThis.location?.href
      ? publicRouteFromUrl(globalThis.location.href)
      : null,
  );
  const [teamFinderRequested, setTeamFinderRequested] = useState(false);
  const [authSession, setAuthSession] = useState(undefined);
  const [authOpen, setAuthOpen] = useState(false);
  const [cloudHydratedUid, setCloudHydratedUid] = useState(null);
  const [userRole, setUserRole, roleHydrated] = usePersistentState(
    "friendlies-active-role-v5",
    null,
  );
  useEffect(() => {
    if (RETIRED_ROLES.includes(userRole)) setUserRole("Player");
  }, [userRole, setUserRole]);
  const [roleData, setRoleData, dataHydrated] = usePersistentState(
    "friendlies-personal-profiles-v4",
    initialRoleData,
  );
  const [activeTeamId, setActiveTeamId, teamHydrated] = usePersistentState(
    "friendlies-active-team-v4",
    null,
  );
  const [activeTeam, setActiveTeam] = useState(null);
  const [publicProfiles, setPublicProfiles] = useState([]);
  const [playerAssignments, setPlayerAssignments] = useState([]);
  const [discoverableTeams, setDiscoverableTeams] = useState([]);
  const [availabilityPosts, setAvailabilityPosts] = useState([]);
  const [teamJoinRequests, setTeamJoinRequests] = useState([]);
  const [teamChallenges, setTeamChallenges] = useState([]);
  const [confirmedMatches, setConfirmedMatches] = useState([]);
  const [matchReviews, setMatchReviews] = useState([]);
  const [refereeAssignments, setRefereeAssignments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [matchChatRepairing, setMatchChatRepairing] = useState(false);
  const [matchChatRepairFailed, setMatchChatRepairFailed] = useState(false);
  const [matchChatRepairVersion, setMatchChatRepairVersion] = useState(0);
  const [leagues, setLeagues] = useState([]);
  const [communityGrounds, setCommunityGrounds] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [partnerPosts, setPartnerPosts] = useState([]);
  const [sportGroups, setSportGroups] = useState([]);
  const [trainLoading, setTrainLoading] = useState(false);
  const [trainError, setTrainError] = useState("");
  const [trainerFormRequested, setTrainerFormRequested] = useState(false);
  // Sign in → choose a sport → that sport's own space.
  const [activeSport, setActiveSport] = useState(null);
  const [sportReady, setSportReady] = useState(false);
  const [sportPickerOpen, setSportPickerOpen] = useState(false);
  const [myPlace, setMyPlace] = useState(null);
  // null: not chosen yet. A guest then has no role; an account keeps its own.
  const [hasRole, setHasRole] = useState(null);
  const [rankStart, setRankStart] = useState("Teams");
  const [placeAsked, setPlaceAsked] = useState(false);
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
  const [placeFormOpen, setPlaceFormOpen] = useState(false);
  const [listsReady, setListsReady] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("grassroots.lists")
      .then((text) => {
        const kept = JSON.parse(text || "null");
        if (!active || !kept) return;
        setDiscoverableTeams((now) => (now.length ? now : kept.teams || []));
        setLeagues((now) => (now.length ? now : kept.leagues || []));
        setCommunityGrounds((now) => (now.length ? now : kept.grounds || []));
        if (kept.teams?.length) setListsReady(true);
      })
      .catch(() => {});
    const timer = setTimeout(() => setListsReady(true), 9000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  const [gameStart, setGameStart] = useState(undefined);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [board, setBoard] = useState(null); // the picture board: {} or { match }
  const [pictures, setPictures] = useState({ sport: "", items: [] });
  const [online, setOnline] = useState([]);
  const [hideOnline, setHideOnline] = useState(null);
  // The phone remembers the yes too, so a slow connection never asks again.
  const [saidYes, setSaidYes] = useState(null);
  useEffect(() => {
    AsyncStorage.getItem("grassroots.saidYes").then((uid) => setSaidYes(uid || "")).catch(() => setSaidYes(""));
  }, []);
  // A game you made or said yes to goes on your own Home.
  const planGame = (game) =>
    setRoleData((current) => {
      const now = { ...EMPTY_JOURNAL, ...(current.Journal || {}) };
      const id = `${game.sport}-${game.date}-${game.time}`;
      return { ...current, Journal: { ...now, next: [...now.next.filter((item) => item.id !== id), { ...game, id }].slice(-40), gone: now.gone.filter((item) => item !== id) } };
    });
  const [invite, setInvite] = useState(() =>
    Platform.OS === "web" ? gameFromUrl(globalThis.location?.href) : null,
  );
  // Pressing the open tab again, or Back, returns that tab to its first screen.
  const [visit, setVisit] = useState(0);
  const tabTrail = useRef([]);
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem("grassroots.sport").catch(() => null),
      loadMyPlace(),
      AsyncStorage.getItem("grassroots.placeAsked").catch(() => null),
      AsyncStorage.getItem("grassroots.hasRole").catch(() => null),
    ]).then(([savedSport, savedPlace, asked, savedHasRole]) => {
      if (savedHasRole) setHasRole(savedHasRole === "1");
      if (SPORT_KEYS.includes(savedSport)) setActiveSport(savedSport);
      setMyPlace(savedPlace || guessPlace());
      setPlaceAsked(Boolean(savedPlace) || asked === "1");
      setSportReady(true);
    });
  }, []);
  const trainUid =
    authSession?.type === "account" ? authSession.user?.id : authSession?.id;
  const refreshTraining = useCallback(async () => {
    setTrainLoading(true);
    setTrainError("");
    try {
      const results = await Promise.allSettled([
        loadTrainers(),
        loadClasses(),
        loadPartnerPosts(),
        loadGroups(),
      ]);
      const [loadedTrainers, loadedClasses, loadedPosts, loadedGroups] =
        results.map((item) => (item.status === "fulfilled" ? item.value : null));
      if (loadedTrainers) setTrainers(loadedTrainers);
      if (loadedClasses) setClasses(loadedClasses);
      if (loadedPosts) setPartnerPosts(loadedPosts);
      if (loadedGroups) setSportGroups(loadedGroups);
      const failed = results.find((item) => item.status === "rejected");
      if (failed && results.every((item) => item.status === "rejected"))
        throw failed.reason;
    } catch (error) {
      console.warn("Training lists did not load", error?.code || error?.message);
      setTrainError(
        actionErrorText(
          "Sports lists did not load.",
          error?.code === "permission-denied"
            ? "This part of Grassroots is still being switched on."
            : "The connection dropped.",
          "Pull down or press Try again in a moment.",
        ),
      );
    } finally {
      setTrainLoading(false);
    }
  }, []);
  useEffect(() => {
    if (trainUid && activeSport && (tab === "Coaches" || (sportInfo(activeSport).kind !== "team" && ["Home", "Partners", "Groups"].includes(tab)))) refreshTraining();
  }, [tab, trainUid, refreshTraining, activeSport]);
  const [opportunities, setOpportunities] = useState([]);
  const mutationFlights = useRef(new Map());
  const [sharedLeagueId, setSharedLeagueId] = useState(null);
  const [ready, setReady] = useState(false);
  const [startupTimedOut, setStartupTimedOut] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    AtkinsonHyperlegibleNext_400Regular,
    AtkinsonHyperlegibleNext_500Medium,
    AtkinsonHyperlegibleNext_600SemiBold,
    AtkinsonHyperlegibleNext_700Bold,
    AtkinsonHyperlegibleNext_800ExtraBold,
    BarlowCondensed_700Bold,
    SportIcons: require("./assets/fonts/SportIcons.ttf"),
  });
  useEffect(() => {
    if (reducedMotion) {
      screenMotion.setValue(1);
      return;
    }
    screenMotion.stopAnimation();
    screenMotion.setValue(0.86);
    Animated.timing(screenMotion, {
      toValue: 1,
      duration: 190,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [reducedMotion, screenMotion, tab]);
  useEffect(() => {
    const startupFallback = setTimeout(() => setStartupTimedOut(true), 5000);
    return () => clearTimeout(startupFallback);
  }, []);
  useEffect(() => {
    const handlePublicLink = (url) => setPublicRoute(publicRouteFromUrl(url));
    Linking.getInitialURL()
      .then(handlePublicLink)
      .catch(() => {});
    const subscription = Linking.addEventListener("url", ({ url }) =>
      handlePublicLink(url),
    );
    const handlePopState = () => handlePublicLink(globalThis.location?.href);
    if (Platform.OS === "web")
      globalThis.addEventListener?.("popstate", handlePopState);
    return () => {
      subscription.remove();
      if (Platform.OS === "web")
        globalThis.removeEventListener?.("popstate", handlePopState);
    };
  }, []);
  useEffect(() => {
    const handleLeagueLink = (url) => {
      const match = url?.match(/[?&]league=([^&]+)/);
      if (!match) return;
      setSharedLeagueId(decodeURIComponent(match[1]));
      setTab("More");
    };
    Linking.getInitialURL()
      .then(handleLeagueLink)
      .catch(() => {});
    const subscription = Linking.addEventListener("url", ({ url }) =>
      handleLeagueLink(url),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    Promise.all(
      [
        "friendlies-active-role-v1",
        "friendlies-role-data-v1",
        "friendlies-coach-availability-v1",
        "friendlies-web-users-v1",
        "friendlies-session-v1",
        "friendlies-active-role-v2",
        "friendlies-role-data-v2",
        "friendlies-coach-availability-v2",
        "friendlies-active-role-v3",
        "friendlies-personal-profiles-v3",
        "friendlies-active-team-v3",
      ].map((key) => AsyncStorage.removeItem(key)),
    ).catch(() => {});
  }, []);
  useEffect(() => {
    let active = true;
    const assetFallback = setTimeout(() => {
      if (active) setReady(true);
    }, 3500);
    Promise.allSettled([
      Asset.loadAsync([require("./assets/grassroots-kickoff.jpg")]),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]).finally(() => {
      clearTimeout(assetFallback);
      if (active) setReady(true);
    });
    return () => {
      active = false;
      clearTimeout(assetFallback);
    };
  }, []);
  useEffect(() => {
    let active = true;
    const authFallback = setTimeout(() => {
      if (active)
        setAuthSession((current) =>
          current === undefined ? null : current,
        );
    }, 9000);
    initializeDatabase()
      .then(getCurrentSession)
      .then(async (session) => {
        if (!active) return;
        setAuthSession(session);
        // signed in, but the profile was slow: fetch the name and roles quietly
        for (let wait = 3000; session?.partial && active && wait < 60000; wait *= 2) {
          await new Promise((resolve) => setTimeout(resolve, wait));
          const again = await getCurrentSession().catch(() => null);
          if (again?.type === "account" && !again.partial) {
            if (active) setAuthSession((current) => (current?.type === "account" ? again : current));
            break;
          }
        }
      })
      .catch(() => active && setAuthSession((current) => (current?.type === "account" ? current : null)))
      .finally(() => clearTimeout(authFallback));
    return () => {
      active = false;
      clearTimeout(authFallback);
    };
  }, []);
  useEffect(() => {
    if (!roleHydrated || authSession !== null || !userRole) return;
    createGuestSession(userRole)
      .then((session) => setAuthSession((current) => (current?.type === "account" ? current : session)))
      .catch(() => {});
  }, [authSession, roleHydrated, userRole]);
  useEffect(() => {
    if (!authSession || userRole || authSession.type !== "account") return;
    const sessionRole = authSession.user.role;
    if (sessionRole) setUserRole(sessionRole);
  }, [authSession, setUserRole, userRole]);
  useEffect(() => {
    if (
      !firebaseConfigured ||
      !roleHydrated ||
      !dataHydrated ||
      !teamHydrated ||
      !authSession
    )
      return;
    const uid =
      authSession.type === "account" ? authSession.user.id : authSession.id;
    if (!uid) return;
    let active = true;
    setCloudHydratedUid(null);
    loadUserWorkspace(uid)
      .then((workspace) => {
        if (!active) return;
        if (workspace?.personalProfiles)
          setRoleData((current) => ({
            ...current,
            ...workspace.personalProfiles,
            Journal: mergeJournal(current.Journal, workspace.personalProfiles.Journal),
          }));
        if (workspace?.activeRole) setUserRole(workspace.activeRole);
        if (workspace?.activeTeamId) setActiveTeamId(workspace.activeTeamId);
      })
      .catch(() => {})
      .finally(() => active && setCloudHydratedUid(uid));
    return () => {
      active = false;
    };
  }, [
    authSession,
    dataHydrated,
    roleHydrated,
    teamHydrated,
    setRoleData,
    setUserRole,
  ]);
  useEffect(() => {
    if (!firebaseConfigured || !cloudHydratedUid) return;
    const saveTimer = setTimeout(() => {
      saveUserWorkspace(cloudHydratedUid, {
        activeRole: userRole,
        personalProfiles: roleData,
        activeTeamId,
      }).catch(() => {});
    }, 750);
    return () => clearTimeout(saveTimer);
  }, [activeTeamId, cloudHydratedUid, roleData, userRole]);
  useEffect(() => {
    if (!cloudHydratedUid) return;
    let active = true;
    Promise.all([
      soft("loadPublicProfiles", loadPublicProfiles()),
      soft("loadDiscoverableTeams", loadDiscoverableTeams()),
      soft("loadAvailabilityPosts", loadAvailabilityPosts()),
      soft("loadUserTeamMemberships", loadUserTeamMemberships(cloudHydratedUid)),
      soft("loadTeamJoinRequests", loadTeamJoinRequests(cloudHydratedUid)),
      soft("loadTeamChallenges", loadTeamChallenges(cloudHydratedUid)),
      soft("loadNotifications", loadNotifications(cloudHydratedUid)),
      soft("loadLeagueRecords", loadLeagueRecords()),
      soft("loadPlayerAssignments", loadPlayerAssignments()),
      soft("loadCommunityGrounds", loadCommunityGrounds()),
      soft("loadOpportunities", loadOpportunities()),
      soft("loadMatchReviews", loadMatchReviews()),
    ])
      .then(
        ([
          profiles,
          teams,
          posts,
          memberships,
          joinRequests,
          challenges,
          savedNotifications,
          savedLeagues,
          savedPlayerAssignments,
          savedGrounds,
          savedOpportunities,
          savedMatchReviews,
        ]) => {
          if (!active) return;
          if (profiles) setPublicProfiles(profiles);
          if (teams) setDiscoverableTeams(teams);
          if (posts) setAvailabilityPosts(posts);
          if (joinRequests) setTeamJoinRequests(joinRequests);
          if (challenges) setTeamChallenges(challenges);
          if (savedNotifications) setNotifications(savedNotifications);
          if (savedLeagues) setLeagues(savedLeagues);
          if (savedPlayerAssignments) setPlayerAssignments(savedPlayerAssignments);
          if (savedGrounds) setCommunityGrounds(savedGrounds);
          if (savedOpportunities) setOpportunities(savedOpportunities);
          if (savedMatchReviews) setMatchReviews(savedMatchReviews);
          setListsReady(true);
          if (teams)
            AsyncStorage.setItem(
              "grassroots.lists",
              JSON.stringify({ teams: teams.slice(0, 150), leagues: (savedLeagues || []).slice(0, 60), grounds: (savedGrounds || []).slice(0, 100) }),
            ).catch(() => {});
          const membership = (memberships || []).find(
            (item) => item.status === "active" && item.teamId,
          );
          if (membership && !activeTeamId) setActiveTeamId(membership.teamId);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cloudHydratedUid, activeTeamId, setActiveTeamId]);
  useEffect(() => {
    if (!cloudHydratedUid) return undefined;
    const unsubscribers = [
      subscribeTeamChallenges(cloudHydratedUid, setTeamChallenges),
      subscribeConfirmedMatches(setConfirmedMatches),
      subscribeLeagueRecords(setLeagues),
      subscribeMatchReviews(setMatchReviews),
      subscribeRefereeAssignments(cloudHydratedUid, setRefereeAssignments),
      subscribeConversations(cloudHydratedUid, setConversations),
    ];
    const refreshSecondaryState = () => {
      Promise.all([
        loadTeamJoinRequests(cloudHydratedUid),
        loadNotifications(cloudHydratedUid),
        loadPlayerAssignments(),
      ])
        .then(([joinRequests, savedNotifications, savedAssignments]) => {
          setTeamJoinRequests(joinRequests);
          setNotifications(savedNotifications);
          setPlayerAssignments(savedAssignments);
        })
        .catch(() => {});
    };
    refreshSecondaryState();
    const timer = setInterval(refreshSecondaryState, 5000);
    return () => {
      clearInterval(timer);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [cloudHydratedUid]);
  useEffect(() => {
    if (!cloudHydratedUid) return undefined;
    let active = true;
    Promise.all([
      soft("loadPublicProfiles", loadPublicProfiles()),
      soft("loadDiscoverableTeams", loadDiscoverableTeams()),
      soft("loadAvailabilityPosts", loadAvailabilityPosts()),
      soft("loadTeamJoinRequests", loadTeamJoinRequests(cloudHydratedUid)),
      soft("loadNotifications", loadNotifications(cloudHydratedUid)),
      soft("loadLeagueRecords", loadLeagueRecords()),
      soft("loadPlayerAssignments", loadPlayerAssignments()),
      soft("loadCommunityGrounds", loadCommunityGrounds()),
      soft("loadOpportunities", loadOpportunities()),
      soft("loadMatchReviews", loadMatchReviews()),
      soft("loadConversations", loadConversations(cloudHydratedUid, activeTeamId)),
      activeTeamId ? soft("loadTeamRecord", loadTeamRecord(activeTeamId)) : null,
    ])
      .then(
        ([
          profiles,
          teams,
          posts,
          joinRequests,
          savedNotifications,
          savedLeagues,
          assignments,
          grounds,
          savedOpportunities,
          reviews,
          savedConversations,
          savedTeam,
        ]) => {
          if (!active) return;
          if (profiles) setPublicProfiles(profiles);
          if (teams) setDiscoverableTeams(teams);
          if (posts) setAvailabilityPosts(posts);
          if (joinRequests) setTeamJoinRequests(joinRequests);
          if (savedNotifications) setNotifications(savedNotifications);
          if (savedLeagues) setLeagues(savedLeagues);
          if (assignments) setPlayerAssignments(assignments);
          if (grounds) setCommunityGrounds(grounds);
          if (savedOpportunities) setOpportunities(savedOpportunities);
          if (reviews) setMatchReviews(reviews);
          if (savedConversations) setConversations(savedConversations);
          if (savedTeam) setActiveTeam(savedTeam);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTeamId, cloudHydratedUid, tab]);
  useEffect(() => {
    if (!cloudHydratedUid || !confirmedMatches.length) return undefined;
    const canRepairMatchChats = Boolean(
      activeTeam &&
      [
        ...(activeTeam.adminIds || []),
        ...(activeTeam.coachIds || []),
        ...(activeTeam.captainIds || []),
      ].includes(cloudHydratedUid),
    );
    if (!canRepairMatchChats) {
      setMatchChatRepairing(false);
      setMatchChatRepairFailed(false);
      return undefined;
    }
    const relevantMatches = confirmedMatches.filter(
      (match) =>
        ["confirmed", "result_pending", "result_disputed"].includes(
          match.status,
        ) &&
        (match.participantUserIds?.includes(cloudHydratedUid) ||
          match.participantTeamIds?.includes(activeTeamId)),
    );
    const missingChats = relevantMatches.filter(
      (match) =>
        !conversations.some(
          (conversation) =>
            conversation.matchId === match.id && conversation.archived !== true,
        ),
    );
    if (!missingChats.length) {
      setMatchChatRepairing(false);
      setMatchChatRepairFailed(false);
      return undefined;
    }
    let active = true;
    setMatchChatRepairing(true);
    setMatchChatRepairFailed(false);
    const knownTeams = [activeTeam, ...discoverableTeams].filter(Boolean);
    const findTeam = async (teamId) =>
      knownTeams.find((team) => team.id === teamId) || loadTeamRecord(teamId);
    Promise.all(
      missingChats.map(async (match) => {
        const firstTeamId = match.participantTeamIds?.[0] || match.homeTeamId;
        const secondTeamId = match.participantTeamIds?.[1] || match.awayTeamId;
        const [firstTeam, secondTeam] = await Promise.all([
          findTeam(firstTeamId),
          findTeam(secondTeamId),
        ]);
        if (!firstTeam || !secondTeam)
          throw new Error("Both match teams are required.");
        return ensureCaptainConversation(
          firstTeam,
          secondTeam,
          match.id,
          match.challengeId || "",
        );
      }),
    )
      .then(() => loadConversations(cloudHydratedUid, activeTeamId))
      .then((records) => {
        if (!active) return;
        setConversations(records);
        setMatchChatRepairFailed(false);
      })
      .catch(() => {
        if (active) setMatchChatRepairFailed(true);
      })
      .finally(() => {
        if (active) setMatchChatRepairing(false);
      });
    return () => {
      active = false;
    };
  }, [
    activeTeam,
    activeTeamId,
    cloudHydratedUid,
    confirmedMatches,
    conversations,
    discoverableTeams,
    matchChatRepairVersion,
  ]);
  useEffect(() => {
    if (!cloudHydratedUid || !activeTeam?.id) return;
    const canRepairStats = [
      ...(activeTeam.adminIds || []),
      ...(activeTeam.coachIds || []),
      ...(activeTeam.captainIds || []),
    ].includes(cloudHydratedUid);
    if (!canRepairStats) return;
    const unfinishedStats = confirmedMatches.filter(
      (match) =>
        match.status === "completed" &&
        match.statsApplied !== true &&
        match.result &&
        match.participantTeamIds?.includes(activeTeam.id),
    );
    if (!unfinishedStats.length) return;
    Promise.all(
      unfinishedStats.map((match) =>
        confirmMatchResultRecord(match.id, activeTeam.id, cloudHydratedUid),
      ),
    )
      .then(() =>
        Promise.all([loadDiscoverableTeams(), loadTeamRecord(activeTeam.id)]),
      )
      .then(([savedTeams, refreshedTeam]) => {
        setDiscoverableTeams(savedTeams);
        setActiveTeam(refreshedTeam);
      })
      .catch(() => {});
  }, [activeTeam, cloudHydratedUid, confirmedMatches]);
  useEffect(() => {
    if (!cloudHydratedUid) return;
    const legacyProfiles = Object.entries(roleData).filter(
      ([role, profile]) => role !== "Journal" && profile?.name?.trim() && !profile.profileSaved,
    );
    if (!legacyProfiles.length) return;
    let active = true;
    Promise.all(
      legacyProfiles.map(([role, profile]) =>
        savePublicProfile(cloudHydratedUid, role, profile),
      ),
    )
      .then((published) => {
        if (!active) return;
        setRoleData((current) => {
          const next = { ...current };
          legacyProfiles.forEach(([role]) => {
            next[role] = { ...next[role], profileSaved: true };
          });
          return next;
        });
        setPublicProfiles((current) => [
          ...published,
          ...current.filter(
            (item) => !published.some((profile) => profile.id === item.id),
          ),
        ]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cloudHydratedUid, roleData, setRoleData]);
  useEffect(() => {
    let active = true;
    if (!activeTeamId) {
      setActiveTeam(null);
      return undefined;
    }
    loadTeamRecord(activeTeamId)
      .then((team) => {
        if (!active) return;
        if (team?.name?.trim().toLowerCase() === "avondale social") {
          setActiveTeam(null);
          setActiveTeamId(null);
          return;
        }
        setActiveTeam(team);
        if (team && cloudHydratedUid) {
          ensureTeamConversation(team)
            .then(() => loadConversations(cloudHydratedUid, team.id))
            .then((records) => active && setConversations(records))
            .catch(() => {});
        }
      })
      .catch(() => active && setActiveTeam(null));
    return () => {
      active = false;
    };
  }, [activeTeamId, cloudHydratedUid]);
  useEffect(() => {
    if (
      !cloudHydratedUid ||
      !activeTeam?.name ||
      !roleData.Player?.profileSaved ||
      roleData.Player.club === activeTeam.name
    )
      return;
    const updatedPlayer = {
      ...initialRoleData.Player,
      ...roleData.Player,
      club: activeTeam.name,
    };
    setRoleData((current) => ({
      ...current,
      Player: updatedPlayer,
    }));
    savePublicProfile(cloudHydratedUid, "Player", updatedPlayer).catch(
      () => {},
    );
  }, [activeTeam, cloudHydratedUid, roleData.Player, setRoleData]);
  useEffect(() => {
    if (userRole !== "Guest Player") return;
    setRoleData((current) => ({
      ...current,
      Player: { ...initialRoleData.Player, ...(current["Guest Player"] || {}) },
    }));
    setUserRole("Player");
  }, [setRoleData, setUserRole, userRole]);
  // The brand opening plays in full once per start (tap to skip).
  const [introDone, setIntroDone] = useState(false);
  // The policy pages never wait for the opening: store reviewers and worried
  // parents arrive there straight from a link.
  const uiLoading = ["terms", "privacy", "child-safety", "delete-account"].includes(publicRoute)
    ? !fontsLoaded && !fontError && !startupTimedOut
    : !introDone ||
    (!ready && !startupTimedOut) ||
    (!fontsLoaded && !fontError && !startupTimedOut) ||
    (!roleHydrated && !startupTimedOut) ||
    (!dataHydrated && !startupTimedOut) ||
    (!teamHydrated && !startupTimedOut);
  // "Online now": while a coach has the app open, mark their team active.
  const presenceUid =
    authSession?.type === "account" ? authSession.user?.id : authSession?.id;
  const presenceTeamId =
    userRole === "Coach" &&
    activeTeam?.id &&
    activeTeam.adminIds?.includes(presenceUid)
      ? activeTeam.id
      : null;
  useEffect(() => {
    if (!presenceTeamId) return;
    const touch = () => {
      if (AppState.currentState === "active")
        touchTeamPresence(presenceTeamId).catch(() => {});
    };
    touch();
    const timer = setInterval(touch, 4 * 60 * 1000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") touch();
    });
    return () => {
      clearInterval(timer);
      sub?.remove?.();
    };
  }, [presenceTeamId]);
  // Keep the Teams page fresh so "Online now" stays true.
  useEffect(() => {
    if (tab !== "Teams" || userRole !== "Coach") return;
    const refresh = () =>
      loadDiscoverableTeams()
        .then((teams) => teams?.length && setDiscoverableTeams(teams))
        .catch(() => {});
    const timer = setInterval(refresh, 60 * 1000);
    return () => clearInterval(timer);
  }, [tab, userRole]);

  // Back goes to the last tab, then Home, instead of leaving the app.
  const tabNow = useRef(tab);
  tabNow.current = tab;
  const openTab = useCallback((next, part) => {
    if (next === "Rankings") setRankStart(part || "Teams");
    const current = tabNow.current;
    setVisit((count) => count + 1);
      if (current !== next) {
        tabTrail.current = [...tabTrail.current, current];
        if (Platform.OS === "web")
          globalThis.history?.pushState?.({ tabDepth: tabTrail.current.length }, "");
      }
    setTab(next);
  }, []);
  // Alerts: keep this phone tied to whoever is signed in, and open the page an
  // alert is about when it is pressed.
  const alertUid = authSession?.type === "account" ? authSession.user.id : "";
  const isMinor = authSession?.type === "account" && Boolean(authSession.user.ageBand) && authSession.user.ageBand !== "18+";
  const alertKind = activeSport ? sportInfo(activeSport).kind : "";
  useEffect(() => {
    if (alertUid) keepPush().catch(() => {});
  }, [alertUid]);
  useEffect(() => {
    if (!alertUid || !alertKind) return;
    return onPushOpen((page) => {
      const pages = alertKind === "team" ? ["Matches", "Teams"] : ["Chat", "Partners"];
      openTab(pages.includes(page) ? page : "Home");
    });
  }, [alertUid, alertKind, openTab]);
  // New Terms: one short note, once, with a way to read them.
  const agreedTo = authSession?.type === "account" ? authSession.user.agreed : "";
  useEffect(() => {
    if (!agreedTo || agreedTo === TERMS_VERSION) return;
    AsyncStorage.getItem("grassroots.termsSeen").then((seen) => {
      if (seen === TERMS_VERSION) return;
      AsyncStorage.setItem("grassroots.termsSeen", TERMS_VERSION).catch(() => {});
      toast("We updated our Terms.", { label: "Read", run: () => setPublicRoute("terms") });
    }).catch(() => {});
  }, [agreedTo]);
  // Who is online: say "here" while the app is open, and hear who else is.
  useEffect(() => {
    AsyncStorage.getItem("grassroots.hideOnline").then((value) => setHideOnline(value === "1")).catch(() => setHideOnline(false));
  }, []);
  useEffect(() => {
    if (!alertUid || hideOnline === null) {
      ONLINE_NOW = new Set();
      setOnline([]);
      return undefined;
    }
    let here = true;
    const say = () => {
      if (AppState.currentState && AppState.currentState !== "active") return;
      sayHere(hideOnline || isMinor)
        .then((list) => {
          if (!here) return;
          ONLINE_NOW = new Set(list);
          setOnline((now) => (now.join() === list.join() ? now : list));
        })
        .catch(() => {});
    };
    say();
    const clock = setInterval(say, 90000);
    const watch = AppState.addEventListener("change", (state) => state === "active" && say());
    return () => {
      here = false;
      clearInterval(clock);
      watch.remove();
    };
  }, [alertUid, hideOnline, isMinor]);
  const refreshPictures = useCallback(async () => {
    if (!alertUid || !activeSport) return setPictures({ sport: "", items: [] });
    const items = await loadPictures({ sport: activeSport }).catch(() => null);
    if (items) setPictures({ sport: activeSport, items });
  }, [alertUid, activeSport]);
  useEffect(() => {
    refreshPictures();
  }, [refreshPictures]);
  const goBack = useCallback(() => {
    const previous = tabTrail.current.pop();
    setVisit((count) => count + 1);
    setTab(previous || "Home");
  }, []);
  useEffect(() => {
    if (Platform.OS === "web") {
      const onPop = (event) => {
        setSportPickerOpen(false);
        setPlacePickerOpen(false);
        setPlaceFormOpen(false);
        setGameStart(undefined);
        const depth = event.state?.tabDepth || 0;
        while (tabTrail.current.length > depth) goBack();
      };
      globalThis.addEventListener?.("popstate", onPop);
      return () => globalThis.removeEventListener?.("popstate", onPop);
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (placeFormOpen || gameStart !== undefined) {
        setPlaceFormOpen(false);
        setGameStart(undefined);
        return true;
      }
      if (sportPickerOpen || placePickerOpen) {
        setSportPickerOpen(false);
        setPlacePickerOpen(false);
        return true;
      }
      if (tab === "Home" && !tabTrail.current.length) return false;
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [gameStart, goBack, placeFormOpen, placePickerOpen, sportPickerOpen, tab]);

  if (invite && (fontsLoaded || fontError || startupTimedOut))
    return (
      <GameInvite
        game={invite}
        onYes={planGame}
        onExplore={() => {
          if (!sportReady || !activeSport) {
            setActiveSport(invite.sport);
            AsyncStorage.setItem("grassroots.sport", invite.sport).catch(() => {});
          }
          globalThis.history?.replaceState?.({}, "", "/");
          setInvite(null);
        }}
      />
    );
  if (uiLoading) return <BrandOpening onDone={() => setIntroDone(true)} />;
  const openPublicRoute = (route) => {
    if (Platform.OS === "web" && globalThis.history?.pushState) {
      const path =
        route === "terms"
          ? "/terms"
          : route === "privacy"
            ? "/privacy"
            : route === "child-safety"
              ? "/child-safety"
              : route === "delete-account"
              ? "/delete-account"
              : "/";
      globalThis.history.pushState({}, "", path);
    }
    setPublicRoute(route);
  };
  const closePublicRoute = () => {
    if (Platform.OS === "web" && globalThis.history?.pushState)
      globalThis.history.pushState({}, "", "/");
    setPublicRoute(null);
  };
  if (
    publicRoute === "terms" ||
    publicRoute === "privacy" ||
    publicRoute === "child-safety" ||
    publicRoute === "delete-account"
  )
    return (
      <LegalPage
        key={publicRoute}
        kind={publicRoute}
        onClose={closePublicRoute}
        onSwitch={openPublicRoute}
      />
    );
  if (publicRoute === "not-found")
    return (
      <NotFoundPage
        onHome={closePublicRoute}
        onOpenLegal={openPublicRoute}
      />
    );
  if (authSession === undefined && !startupTimedOut) return <BrandOpening onDone={() => setIntroDone(true)} />;
  if (userRole === "Guest Player") return <BrandOpening onDone={() => setIntroDone(true)} />;
  const enterGuest = async (role, options) => {
    const session = await createGuestSession(role);
    setAuthSession(session);
    setUserRole(role);
    setTab("Home");
  };
  const removeRole = async (role) => {
    const session = await removeAccountRole(role);
    setAuthSession(session);
    if (role === userRole) {
      setUserRole(session.user.role);
      setTab("Home");
    }
  };
  const enterAccount = (session, options) => {
    clearDraft("signup");
    setAuthSession(session);
    setHasRole(true);
    AsyncStorage.setItem("grassroots.hasRole", "1").catch(() => {});
    setUserRole(session.user.role);
    setTab("Home");
    setAuthOpen(false);
  };
  if (!authSession || !userRole || authOpen)
    return (
      <AuthGateway
        onGuest={enterGuest}
        onAuthenticated={enterAccount}
        canClose={Boolean(authSession?.type === "guest" && userRole)}
        onClose={() => setAuthOpen(false)}
        onOpenPublicRoute={openPublicRoute}
      />
    );
  const chooseSport = (key) => {
    setActiveSport(key);
    AsyncStorage.setItem("grassroots.sport", key).catch(() => {});
    setSportPickerOpen(false);
    setTab("Home");
  };
  if (authSession.type === "account" && !authSession.partial && !authSession.user.agreed && saidYes !== null && saidYes !== authSession.user.id)
    return (
      <AgreeScreen
        name={authSession.user.name}
        onAgreed={(said) => {
          setSaidYes(authSession.user.id);
          AsyncStorage.setItem("grassroots.saidYes", authSession.user.id).catch(() => {});
          AsyncStorage.setItem("grassroots.termsSeen", TERMS_VERSION).catch(() => {});
          setAuthSession((current) => (current?.type === "account" ? { ...current, user: { ...current.user, ...said } } : current));
        }}
        onLeave={() =>
          restPush()
            .then(clearSession)
            .then(() => {
              setCloudHydratedUid(null);
              setAuthSession(null);
              setUserRole(null);
              setRoleData(initialRoleData);
            })
            .catch(() => toast("You were not signed out. Try again."))
        }
      />
    );
  if (!sportReady) return null;
  if (!activeSport || sportPickerOpen)
    return (
      <SportPickerScreen
        current={activeSport}
        onPick={chooseSport}
        onClose={activeSport ? () => setSportPickerOpen(false) : null}
      />
    );
  const sportKind = sportInfo(activeSport).kind;
  const roleNow = (hasRole ?? authSession.type === "account") ? userRole : null;
  const closePlacePicker = () => {
    setPlaceAsked(true);
    AsyncStorage.setItem("grassroots.placeAsked", "1").catch(() => {});
    setPlacePickerOpen(false);
  };
  if (!placeAsked || placePickerOpen)
    return (
      <PlacePickerScreen
        current={myPlace}
        firstTime={!placeAsked}
        onPick={(place) => {
          const chosen = { ...place, guess: false };
          setMyPlace(chosen);
          saveMyPlace(chosen);
          closePlacePicker();
        }}
        onClose={closePlacePicker}
      />
    );
  // Play, run a team or referee: change at any time, signed in or not.
  const rememberRole = (value) => {
    setHasRole(value);
    AsyncStorage.setItem("grassroots.hasRole", value ? "1" : "0").catch(() => {});
  };
  const leaveMode = () => {
    rememberRole(false);
    setUserRole("Player");
    openTab("Home");
  };
  const changeMode = async (role, nextTab = "Home") => {
    rememberRole(true);
    setUserRole(role);
    openTab(nextTab);
    if (authSession.type !== "account") return;
    const roles = authSession.user.roles || [authSession.user.role];
    if (roles.includes(role)) return;
    try {
      setAuthSession(await addAccountRole(role));
      setUserRole(role);
    } catch (error) {
      console.warn("Role was not added", error?.code || error?.message);
    }
  };
  const signOut = async () => {
    await clearSession();
    setCloudHydratedUid(null);
    setAuthSession(null);
    setUserRole(null);
    // someone without an account keeps the games they wrote down
    setRoleData((current) => (authSession?.type === "guest" && current.Journal ? { ...initialRoleData, Journal: current.Journal } : initialRoleData));
    setActiveTeamId(null);
    setActiveTeam(null);
    setTab("Home");
    setTeamFinderRequested(false);
  };
  const confirmDeleteTeam = (team) => {
    const message = `Delete ${team?.name || "this team"}? Its players are removed from the team. This cannot be undone.`;
    const run = async () => {
      try {
        await deleteTeamRecord(team.id);
        setActiveTeamId(null);
        setActiveTeam(null);
        setTab("Home");
      } catch (problem) {
        showActionError(
          "The team was not deleted.",
          plainError(problem) || "The delete did not finish.",
          "Check your connection and try again.",
        );
      }
    };
    if (Platform.OS === "web") {
      if (typeof globalThis.confirm !== "function" || globalThis.confirm(message)) run();
      return;
    }
    Alert.alert("Delete team?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: run },
    ]);
  };
  const runDeleteAccount = async () => {
    try {
      await forgetPictures();
      await forgetMatches();
      await forgetPush();
      await deleteAccount();
      await signOut();
      Alert.alert("Account deleted", "Your account and profile were removed.");
    } catch (problem) {
      showActionError(
        "Your account was not deleted.",
        plainError(problem) || "The delete did not finish.",
        "Check your connection and try again.",
      );
    }
  };
  const confirmDeleteAccount = () => {
    const message =
      "This permanently deletes your Grassroots account and profile. Teams you created stay for your teammates. This cannot be undone.";
    if (Platform.OS === "web") {
      if (typeof globalThis.confirm !== "function" || globalThis.confirm(message))
        runDeleteAccount();
      return;
    }
    Alert.alert("Delete your account?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: runDeleteAccount },
    ]);
  };
  const confirmSignOut = () => {
    const leave = () => restPush().then(signOut);
    if (Platform.OS === "web") {
      const confirmed =
        typeof globalThis.confirm === "function"
          ? globalThis.confirm(
              "Sign out of Grassroots? Your saved account information will remain available.",
            )
          : true;
      if (confirmed)
        leave().catch(() =>
          showActionError(
            "You were not signed out.",
            "The account session could not be closed.",
            "Check your connection and press Sign out again.",
          ),
        );
      return;
    }
    Alert.alert(
      "Sign out?",
      "Your saved account information will remain available when you sign in again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: () =>
            leave().catch(() =>
              showActionError(
                "You were not signed out.",
                "The account session could not be closed.",
                "Check your connection and press Sign out again.",
              ),
            ),
        },
      ],
    );
  };
  // The same five tabs for everyone; Rankings never moves.
  const teamNav = [
    ["Home", "home-outline"],
    ["Rankings", "podium-outline"],
    ["Teams", "shield-outline"],
    ["Matches", "calendar-outline"],
    ["More", "person-outline", "Me"],
  ];
  const refereeNav = teamNav.map((item) =>
    item[0] === "Teams" ? ["Appointments", "flag-outline", "Requests"] : item,
  );
  const facetNav = [
    ["Home", "home-outline"],
    sportKind === "partner"
      ? ["Partners", "people-outline", "Players"]
      : ["Groups", "people-circle-outline"],
    ["Coaches", "ribbon-outline"],
    ["Chat", "chatbubbles-outline"],
    ["More", "person-outline", "Me"],
  ];
  const navItems =
    sportKind !== "team"
      ? facetNav
      : roleNow === "Referee"
        ? refereeNav
        : teamNav;
  const accountRolesRaw = (
    authSession.type === "account"
      ? authSession.user.roles || [authSession.user.role]
      : [userRole]
  ).filter((role) => role && !RETIRED_ROLES.includes(role));
  const accountRoles = accountRolesRaw.length ? accountRolesRaw : ["Player"];
  const switchRole = (role) => {
    if (!accountRoles.includes(role)) return;
    setUserRole(role);
    setTab("Home");
  };
  const addRole = async (role) => {
    const session = await addAccountRole(role);
    setAuthSession(session);
    setUserRole(role);
    setTab("Home");
  };
  const currentUid =
    authSession.type === "account" ? authSession.user.id : authSession.id;
  const runSingleFlight = (key, action) => {
    const running = mutationFlights.current.get(key);
    if (running) return running;
    const request = Promise.resolve()
      .then(action)
      .finally(() => {
        if (mutationFlights.current.get(key) === request)
          mutationFlights.current.delete(key);
      });
    mutationFlights.current.set(key, request);
    return request;
  };
  const createTeam = (values) =>
    runSingleFlight(
      `create-team:${currentUid}:${values.name?.trim().toLowerCase()}`,
      async () => {
        const team = await createTeamRecord(currentUid, values);
        ensureTeamConversation(team).catch((error) =>
          console.warn(
            "Team chat will be repaired automatically",
            error?.code || error?.message,
          ),
        );
        setActiveTeam(team);
        setActiveTeamId(team.id);
        setDiscoverableTeams((current) => [
          team,
          ...current.filter((item) => item.id !== team.id),
        ]);
        return team;
      },
    );
  const updateTeam = async (values) => {
    if (!activeTeam?.id)
      throw new Error("Create a team before editing settings.");
    const team = await updateTeamRecord(activeTeam.id, values);
    setActiveTeam(team);
    return team;
  };
  const currentData = {
    ...initialRoleData[userRole],
    ...(roleData[userRole] || {}),
  };
  const updateRole = (change) =>
    setRoleData((current) => {
      const base = {
        ...initialRoleData[userRole],
        ...(current[userRole] || {}),
      };
      const patch = typeof change === "function" ? change(base) : change;
      return { ...current, [userRole]: { ...base, ...patch } };
    });
  const saveRoleProfile = async (profile) => {
    const published = await savePublicProfile(currentUid, userRole, profile);
    setRoleData((current) => ({
      ...current,
      [userRole]: {
        ...initialRoleData[userRole],
        ...(current[userRole] || {}),
        profileSaved: true,
      },
    }));
    setPublicProfiles((current) => [
      published,
      ...current.filter((item) => item.id !== published.id),
    ]);
    return published;
  };
  const requestTeamJoin = async (team) => {
    const playerProfile = publicProfiles.find(
      (item) => item.ownerId === currentUid && item.role === "Player",
    );
    await requestToJoinTeam(currentUid, team, playerProfile?.id || "");
  };
  const addPlayer = async (profile) => {
    if (!activeTeam?.id)
      throw new Error("Create a team before adding players.");
    await addExistingPlayerToTeam(activeTeam.id, profile, currentUid);
    try {
      await ensurePlayerConversation(activeTeam, profile);
      setConversations(await loadConversations(currentUid, activeTeam.id));
    } catch {
      // The player is already added; the private chat will retry on refresh.
    }
    const refreshed = await loadTeamRecord(activeTeam.id);
    await ensureTeamConversation(refreshed);
    setActiveTeam(refreshed);
    setPlayerAssignments((current) => [
      {
        id: profile.ownerId,
        userId: profile.ownerId,
        teamId: activeTeam.id,
        publicProfileId: profile.id,
      },
      ...current.filter((item) => item.userId !== profile.ownerId),
    ]);
    return refreshed;
  };
  const startPlayerChat = async (profile) => {
    if (isMinor) throw new Error(ASK_PARENT);
    if (!activeTeam?.id) throw new Error("Create a team first.");
    await ensurePlayerConversation(activeTeam, profile);
    setConversations(await loadConversations(currentUid, activeTeam.id));
    return profile;
  };
  const myTrainer = trainers.find((item) => item.ownerId === currentUid) || null;
  const saveTrainer = async (values) => {
    const saved = await saveTrainerProfile(currentUid, values);
    setTrainers((current) => [
      saved,
      ...current.filter((item) => item.ownerId !== currentUid),
    ]);
    return saved;
  };
  const postClass = async (values) => {
    const saved = await createClassRecord(currentUid, myTrainer, values);
    setClasses((current) => [saved, ...current]);
    return saved;
  };
  const setMembership = async (item, join) => {
    const saved = await setClassMembership(item.id, currentUid, join);
    setClasses((current) =>
      current.map((entry) => (entry.id === item.id ? saved : entry)),
    );
    return saved;
  };
  const setClassOpen = async (item, open) => {
    await updateClassStatus(item.id, open ? "open" : "closed");
    setClasses((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, status: open ? "open" : "closed" } : entry,
      ),
    );
  };
  const removeClass = async (item) => {
    await deleteClassRecord(item.id);
    setClasses((current) => current.filter((entry) => entry.id !== item.id));
  };
  const savePartner = async (values) => {
    const saved = await savePartnerPost(currentUid, values);
    setPartnerPosts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
    return saved;
  };
  const removePartner = async (sport) => {
    await deletePartnerPost(currentUid, sport);
    askMatch(sport, { do: "off" }).catch(() => {});
    setPartnerPosts((current) => current.filter((item) => item.id !== `${currentUid}_${sport}`));
  };
  const startGroup = async (values) => {
    const saved = await createGroupRecord(currentUid, values);
    setSportGroups((current) => [saved, ...current]);
    return saved;
  };
  const setGroupMember = async (item, join) => {
    const saved = await setGroupMembership(item.id, currentUid, join);
    setSportGroups((current) => current.map((entry) => (entry.id === item.id ? saved : entry)));
    return saved;
  };
  const removeGroup = async (item) => {
    await deleteGroupRecord(item.id);
    setSportGroups((current) => current.filter((entry) => entry.id !== item.id));
  };
  const reportTrainer = (trainer, details) =>
    createSafeguardingReport(currentUid, null, {
      category: `Coach: ${trainer.name || "unknown"} (${trainer.ownerId})`,
      urgency: "Soon",
      details,
    });
  const facetScreen = (section) => (
    <SportFacet
      key={`${activeSport}-${section}`}
      section={section}
      sport={activeSport}
      currentUid={currentUid}
      guest={authSession.type === "guest"}
      onNeedAccount={() => setAuthOpen(true)}
      profileName={
        authSession.type === "account" ? authSession.user?.name || "" : ""
      }
      trainers={trainers}
      classes={classes}
      grounds={communityGrounds}
      partnerPosts={partnerPosts}
      groups={sportGroups}
      loading={trainLoading}
      error={trainError}
      onRefresh={refreshTraining}
      myTrainer={myTrainer}
      onSaveTrainer={saveTrainer}
      onCreateClass={postClass}
      onSetMembership={setMembership}
      onSetClassOpen={setClassOpen}
      onDeleteClass={removeClass}
      onSavePartner={savePartner}
      onDeletePartner={removePartner}
      onCreateGroup={startGroup}
      onSetGroupMembership={setGroupMember}
      onDeleteGroup={removeGroup}
      onGoTo={setTab}
      onMessage={(target) => startDirectChat(target)}
      onReport={reportTrainer}
      onCreateGround={(values) => shareCommunityGround(values)}
      publicProfiles={publicProfiles}
      notifications={notifications}
    />
  );
  const startDirectChat = async (profile) => {
    if (isMinor) throw new Error(ASK_PARENT);
    await ensureDirectConversation(currentUid, profile);
    setConversations(await loadConversations(currentUid, activeTeam?.id));
    setTab(userRole === "Coach" ? "Home" : "Chat");
    return profile;
  };
  const removePlayer = async (profile) => {
    if (!activeTeam?.id) throw new Error("Create a team first.");
    await removePlayerFromTeam(activeTeam.id, profile);
    const refreshed = await loadTeamRecord(activeTeam.id);
    await ensureTeamConversation(refreshed);
    setActiveTeam(refreshed);
    setPlayerAssignments((current) =>
      current.filter((item) => item.userId !== profile.ownerId),
    );
    return refreshed;
  };
  const acceptTeamJoinRequest = async (request, profile) => {
    await addPlayer(profile);
    await respondToTeamJoinRequest(request.id, "accepted");
    setTeamJoinRequests((current) =>
      current.filter((item) => item.id !== request.id),
    );
  };
  const publishAvailability = async (post) => {
    if (!activeTeam?.id) throw new Error("Create a team first.");
    const problem = availabilityProblem(post, confirmedMatches, activeTeam.id);
    if (problem) throw new Error(problem);
    const savedPost = await saveAvailabilityPost(currentUid, activeTeam, {
      ...post,
      published: true,
    });
    setAvailabilityPosts((current) => [
      savedPost,
      ...current.filter((item) => item.id !== savedPost.id),
    ]);
    return savedPost;
  };
  const sendChallenge = async (recipientTeam, terms) => {
    if (!activeTeam?.id)
      throw new Error("Create your team before challenging.");
    const problem = availabilityProblem(
      { date: terms.day, time: terms.time },
      confirmedMatches,
      activeTeam.id,
    );
    if (problem) throw new Error(problem);
    const saved = await createTeamChallenge(
      currentUid,
      activeTeam,
      recipientTeam,
      terms,
    );
    if (saved.alreadyExists)
      throw new Error("A challenge between these teams is already active.");
    setTeamChallenges((current) => [
      saved,
      ...current.filter((item) => item.id !== saved.id),
    ]);
    try {
      const records = await loadConversations(currentUid, activeTeam.id);
      setConversations(records);
    } catch {
      // The challenge was saved; chat records are refreshed separately.
    }
    return saved;
  };
  const respondChallenge = async (request, status, terms) => {
    if (status !== "accepted") {
      await respondToTeamChallenge(request.id, status, terms);
      setTeamChallenges((current) =>
        current.map((item) =>
          item.id === request.id
            ? { ...item, status, ...(terms ? { terms } : {}) }
            : item,
        ),
      );
      return;
    }
    const senderTeam =
      request.senderTeamId === activeTeam?.id
        ? activeTeam
        : discoverableTeams.find((item) => item.id === request.senderTeamId);
    const recipientTeam =
      request.recipientTeamId === activeTeam?.id
        ? activeTeam
        : discoverableTeams.find((item) => item.id === request.recipientTeamId);
    if (!senderTeam || !recipientTeam)
      throw new Error("Refresh teams and try accepting the match again.");
    const confirmed = await acceptTeamChallenge(
      request,
      currentUid,
      senderTeam,
      recipientTeam,
    );
    setTeamChallenges((current) =>
      current.filter((item) => item.id !== request.id),
    );
    loadConversations(currentUid, activeTeam?.id)
      .then(setConversations)
      .catch(() => {});
  };
  const negotiateChallenge = async (request, terms) => {
    if (!activeTeam?.id)
      throw new Error("Create your team before negotiating.");
    const problem = availabilityProblem(
      { date: terms.day, time: terms.time },
      confirmedMatches,
      activeTeam.id,
    );
    if (problem) throw new Error(problem);
    const opponentId =
      request.senderTeamId === activeTeam.id
        ? request.recipientTeamId
        : request.senderTeamId;
    const opponent = discoverableTeams.find((item) => item.id === opponentId);
    if (!opponent) throw new Error("Refresh teams and try again.");
    const revised = await negotiateTeamChallenge(
      request,
      currentUid,
      activeTeam,
      opponent,
      terms,
    );
    setTeamChallenges((current) =>
      current.map((item) => (item.id === request.id ? revised : item)),
    );
  };
  const requestMatchReferee = async (match, profile, fee) => {
    if (!activeTeam?.id) throw new Error("Create your team first.");
    return requestRefereeForMatch(match, activeTeam, profile, currentUid, fee);
  };
  const approveMatchReferee = async (match) => {
    if (!activeTeam?.id) throw new Error("Create your team first.");
    await approveRefereeForMatch(match, activeTeam, currentUid);
  };
  const rejectMatchReferee = async (match) => {
    if (!activeTeam?.id) throw new Error("Create your team first.");
    await rejectRefereeForMatch(match, activeTeam, currentUid);
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              refereeId: "",
              refereeName: "",
              refereeFee: 0,
              refereeStatus: "needed",
              refereeTeamApprovalIds: [],
            }
          : item,
      ),
    );
  };
  const respondReferee = async (assignment, status) =>
    respondToRefereeAssignment(assignment, status, currentUid);
  const completeConfirmedMatch = async (matchId, result) => {
    await completeMatchRecord(matchId, result, activeTeam?.id, currentUid);
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === matchId
          ? {
              ...item,
              status: "result_pending",
              result,
              resultSubmittedByTeamId: activeTeam?.id || "",
              resultConfirmationTeamId:
                item.participantTeamIds?.find(
                  (teamId) => teamId !== activeTeam?.id,
                ) || "",
            }
          : item,
      ),
    );
  };
  const confirmMatchResult = async (match) => {
    await confirmMatchResultRecord(match.id, activeTeam?.id, currentUid);
    if (match.competitionId)
      await syncLeagueSchedule(match.competitionId, currentUid).catch(() => {});
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              status: "completed",
              statsApplied: true,
              resultConfirmedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    setConversations((current) =>
      current.filter((conversation) => conversation.matchId !== match.id),
    );
    Promise.allSettled([
      loadDiscoverableTeams(),
      activeTeam?.id ? loadTeamRecord(activeTeam.id) : Promise.resolve(null),
    ]).then(([teamsResult, teamResult]) => {
      if (teamsResult.status === "fulfilled")
        setDiscoverableTeams(teamsResult.value);
      if (teamResult.status === "fulfilled" && teamResult.value)
        setActiveTeam(teamResult.value);
    });
  };
  const disputeMatchResult = async (match, proposedResult, reason) => {
    if (!activeTeam?.id) throw new Error("Choose your team first.");
    await disputeMatchResultRecord(
      match,
      activeTeam.id,
      currentUid,
      proposedResult,
      reason,
    );
    const homeTeam =
      (activeTeam?.id === match.homeTeamId ? activeTeam : null) ||
      discoverableTeams.find((item) => item.id === match.homeTeamId);
    const awayTeam =
      (activeTeam?.id === match.awayTeamId ? activeTeam : null) ||
      discoverableTeams.find((item) => item.id === match.awayTeamId);
    if (homeTeam && awayTeam) {
      await ensureCaptainConversation(
        homeTeam,
        awayTeam,
        match.id,
        match.challengeId || "",
      );
      setConversations(await loadConversations(currentUid, activeTeam.id));
    }
    const deadline = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              status: "result_disputed",
              resultDisputeStatus: "open",
              disputedByTeamId: activeTeam.id,
              proposedResult,
              disputeReason: reason,
              resultCorrectionDeadline: deadline,
              disputePenaltyTeamIds: item.participantTeamIds || [],
            }
          : item,
      ),
    );
  };
  const shareCommunityGround = async (values) => {
    const saved = await createCommunityGround(currentUid, activeTeam, values);
    setCommunityGrounds((current) => [
      saved,
      ...current.filter((item) => item.id !== saved.id),
    ]);
    return saved;
  };
  const confirmGround = async (ground) => {
    if (normalizeArea(ground.area) !== normalizeArea(activeTeam?.area)) {
      throw new Error("Only someone in the same area can confirm this ground.");
    }
    const result = await confirmCommunityGround(ground.id, currentUid);
    if (result?.created) {
      setCommunityGrounds((current) =>
        current.map((item) =>
          item.id === ground.id
            ? {
                ...item,
                confirmations: Number(item.confirmations || 0) + 1,
                confirmedByIds: [...(item.confirmedByIds || []), currentUid],
                lastConfirmedAt: new Date().toISOString(),
                lastConfirmedBy: currentUid,
              }
            : item,
        ),
      );
    }
    return result;
  };
  const postOpportunity = (values) =>
    runSingleFlight(
      `create-opportunity:${currentUid}:${values.type}:${values.title?.trim().toLowerCase()}:${values.area?.trim().toLowerCase()}`,
      async () => {
        const saved = await createOpportunityRecord(
          currentUid,
          activeTeam,
          values,
        );
        setOpportunities((current) => [
          saved,
          ...current.filter((item) => item.id !== saved.id),
        ]);
        return saved;
      },
    );
  const changeOpportunityStatus = async (opportunity, status) => {
    await updateOpportunityStatus(opportunity.id, status);
    setOpportunities((current) =>
      current.map((item) =>
        item.id === opportunity.id ? { ...item, status } : item,
      ),
    );
  };
  const askOpportunityQuestion = async (opportunity, question) => {
    const response = await respondToOpportunity(
      opportunity,
      currentUid,
      userRole,
      question,
    );
    if (response?.created) {
      setOpportunities((current) =>
        current.map((item) =>
          item.id === opportunity.id
            ? { ...item, responseCount: Number(item.responseCount || 0) + 1 }
            : item,
        ),
      );
    }
    return startDirectChat({
      ownerId: opportunity.ownerId,
      name: opportunity.teamName || opportunity.title,
      isYouth: false,
    });
  };
  const flagOpportunity = (opportunity) =>
    reportOpportunity(
      opportunity,
      currentUid,
      "Misleading or unsafe opportunity.",
    );
  const submitSafetyReport = (values) =>
    createSafeguardingReport(currentUid, activeTeam, values);
  const requestReschedule = async (
    match,
    proposedDate,
    proposedTime,
    reason,
  ) => {
    await requestMatchReschedule(
      match,
      activeTeam?.id,
      currentUid,
      proposedDate,
      proposedTime,
      reason,
    );
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              rescheduleStatus: "pending",
              rescheduleRequestedByTeamId: activeTeam?.id,
              rescheduleConfirmationTeamId: item.participantTeamIds?.find(
                (teamId) => teamId !== activeTeam?.id,
              ),
              proposedMatchDate: proposedDate,
              proposedKickoff: proposedTime,
              rescheduleReason: reason,
            }
          : item,
      ),
    );
  };
  const respondReschedule = async (match, accepted) => {
    await respondMatchReschedule(match, activeTeam?.id, currentUid, accepted);
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              ...(accepted
                ? {
                    matchDate: item.proposedMatchDate,
                    kickoff: item.proposedKickoff,
                  }
                : {}),
              rescheduleStatus: accepted ? "accepted" : "rejected",
            }
          : item,
      ),
    );
  };
  const requestCancellation = async (match, reason, details) => {
    await requestMatchCancellation(
      match,
      activeTeam?.id,
      currentUid,
      reason,
      details,
    );
    const scheduled = new Date(
      `${match.matchDate || ""}T${match.kickoff || "00:00"}:00`,
    ).getTime();
    const hoursNotice = Number.isFinite(scheduled)
      ? Math.floor((scheduled - Date.now()) / (60 * 60 * 1000))
      : 0;
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              cancellationStatus: "pending",
              cancellationType: hoursNotice >= 24 ? "with_notice" : "late",
              cancellationHoursNotice: hoursNotice,
              cancellationReason: reason,
              cancellationDetails: details,
              cancellationRequestedByTeamId: activeTeam?.id,
              cancellationConfirmationTeamId: item.participantTeamIds?.find(
                (teamId) => teamId !== activeTeam?.id,
              ),
            }
          : item,
      ),
    );
  };
  const respondCancellation = async (match, decision) => {
    await respondMatchCancellation(match, activeTeam?.id, currentUid, decision);
    const cancelled = decision !== "keep";
    const mutuallyAgreed = decision === "mutual";
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              status: cancelled ? "cancelled" : "confirmed",
              cancellationStatus: cancelled ? "confirmed" : "rejected",
              cancellationDecision: decision,
              cancellationMutuallyAgreed: mutuallyAgreed,
              cancellationPenaltyTeamIds:
                decision === "requester_responsible"
                  ? [item.cancellationRequestedByTeamId]
                  : [],
            }
          : item,
      ),
    );
  };
  const reportNoShow = async (match, reportedTeamId, details) => {
    await reportMatchNoShow(
      match,
      activeTeam?.id,
      currentUid,
      reportedTeamId,
      details,
    );
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              noShowStatus: "pending_confirmation",
              noShowReportedTeamId: reportedTeamId,
              noShowConfirmationTeamId: reportedTeamId,
              noShowDetails: details,
            }
          : item,
      ),
    );
  };
  const respondNoShow = async (match, confirmed) => {
    await respondMatchNoShow(match, activeTeam?.id, currentUid, confirmed);
    setConfirmedMatches((current) =>
      current.map((item) =>
        item.id === match.id
          ? {
              ...item,
              status: confirmed ? "cancelled" : "confirmed",
              noShowStatus: confirmed ? "confirmed" : "disputed",
              cancellationType: confirmed ? "no_show" : "",
              cancellationPenaltyTeamIds: confirmed
                ? [item.noShowReportedTeamId]
                : [],
            }
          : item,
      ),
    );
  };
  const dismissNotification = async (notification) => {
    await clearNotification(notification.id);
    setNotifications((current) =>
      current.filter((item) => item.id !== notification.id),
    );
  };
  const saveMatchReview = async (match, review) => {
    await savePostMatchReview(match, activeTeam?.id, currentUid, review);
    setMatchReviews(await loadMatchReviews());
  };
  const createLeague = (values) =>
    runSingleFlight(
      `create-league:${currentUid}:${values.name?.trim().toLowerCase()}`,
      async () => {
        const league = await createLeagueRecord(currentUid, activeTeam, { ...values, sport: activeSport });
        if (values.invitedUserIds?.length) {
          await createNotifications(
            values.invitedUserIds,
            currentUid,
            "competition_invite",
            "Competition invitation",
            `${activeTeam?.name || "A team"} invited you to ${league.name}. Open Leagues to view it.`,
            league.id,
          ).catch(() => {});
        }
        if (activeTeam?.id) {
          await joinLeagueRecord(league, activeTeam, currentUid);
          league.teamIds = [activeTeam.id];
          await syncLeagueSchedule(league.id, currentUid);
        }
        const refreshedLeagues = await loadLeagueRecords();
        setLeagues(refreshedLeagues);
        return (
          refreshedLeagues.find((item) => item.id === league.id) || league
        );
      },
    );
  const joinLeague = async (league) => {
    await joinLeagueRecord(league, activeTeam, currentUid);
    await syncLeagueSchedule(league.id, currentUid);
    setLeagues((current) =>
      current.map((item) =>
        item.id === league.id
          ? {
              ...item,
              teamIds: [...new Set([...(item.teamIds || []), activeTeam.id])],
            }
          : item,
      ),
    );
    loadLeagueRecords()
      .then(setLeagues)
      .catch(() => {});
  };
  const sendProfileRequest = async (profile, type) => {
    await createNotifications(
      [profile.ownerId],
      currentUid,
      `${type.toLowerCase()}_request`,
      `${type} request`,
      `${activeTeam?.name || "A team"} wants to connect with you.`,
      activeTeam?.id || "",
    );
  };
  const sportTeams = discoverableTeams.filter(
    (item) => sportOf(item) === activeSport,
  );
  const facetTeam =
    activeTeam && sportOf(activeTeam) === activeSport ? activeTeam : null;
  const sportLeagues = leagues.filter((item) => sportOf(item) === activeSport);
  const rankingsScreen = (
    <RankingsScreen
      start={rankStart}
      team={facetTeam}
      teams={sportTeams}
      leagues={sportLeagues}
      matches={confirmedMatches}
      publicProfiles={activeSport === DEFAULT_SPORT ? publicProfiles : []}
      currentUid={currentUid}
      guest={authSession.type === "guest"}
      onNeedAccount={() => setAuthOpen(true)}
      onJoinLeague={joinLeague}
      onCreateLeague={createLeague}
      notifications={notifications}
    />
  );
  const facetTabs =
    sportKind === "team" ? ["Coaches"] : ["Home", "Partners", "Groups", "Coaches"];
  const workspaceRole = sportKind === "team" ? userRole : "Player";
  const screens =
    userRole === "Coach" && sportKind === "team"
      ? {
          Rankings: rankingsScreen,

          Teams: (
            <Community
              startFinder={teamFinderRequested}
              startCreatingTeam={!facetTeam}
              onFinderOpened={() => setTeamFinderRequested(false)}
              team={facetTeam}
              onCreateTeam={createTeam}
              teams={sportTeams}
              availabilityPosts={availabilityPosts}
              onPublishAvailability={publishAvailability}
              challenges={teamChallenges}
              onSendChallenge={sendChallenge}
              matches={confirmedMatches}
              leagues={leagues}
              publicProfiles={publicProfiles}
            />
          ),
          Matches: (
            <CommunityMatches
              team={facetTeam}
              teams={sportTeams}
              challenges={teamChallenges}
              matches={confirmedMatches}
              publicProfiles={publicProfiles}
              onRespond={respondChallenge}
              onNegotiate={negotiateChallenge}
              onRequestReferee={requestMatchReferee}
              onApproveReferee={approveMatchReferee}
              onRejectReferee={rejectMatchReferee}
              onConfirmResult={confirmMatchResult}
              onDisputeResult={disputeMatchResult}
              onRequestReschedule={requestReschedule}
              onRespondReschedule={respondReschedule}
              onRequestCancellation={requestCancellation}
              onRespondCancellation={respondCancellation}
              onReportNoShow={reportNoShow}
              onRespondNoShow={respondNoShow}
              conversations={conversations}
              currentUid={currentUid}
              onCompleteMatch={completeConfirmedMatch}
              canManageMatch
              onSaveReview={saveMatchReview}
              matchReviews={matchReviews}
            />
          ),
          Home: (
            <CommunityHome
              onOpenTrain={() => setTab("Coaches")}
              teams={sportTeams}
              classes={classes}
              leagues={sportLeagues}
              team={facetTeam}
              onOpenTeam={() => setTab("Teams")}
              onFindFriendly={() => {
                setTeamFinderRequested(true);
                setTab("Teams");
              }}
              onSeeAll={() => setTab("Matches")}
              onPublishAvailability={publishAvailability}
              matches={confirmedMatches}
              notifications={notifications}
              onClearNotification={dismissNotification}
            />
          ),
          Coaches: facetScreen("Coaches"),
          Squad: (
            <SquadList
              team={facetTeam}
              members={publicProfiles.filter(
                (profile) =>
                  profile.role === "Player" &&
                  activeTeam?.memberIds?.includes(profile.ownerId),
              )}
              joinRequests={teamJoinRequests.filter(
                (request) =>
                  request.teamId === activeTeam?.id &&
                  !playerAssignments.some(
                    (assignment) =>
                      assignment.userId ===
                      publicProfiles.find(
                        (profile) => profile.id === request.playerProfileId,
                      )?.ownerId,
                  ),
              )}
              publicProfiles={publicProfiles}
              onAccept={acceptTeamJoinRequest}
            />
          ),
          More: (
            <More
              role="Coach"
              onSignOut={confirmSignOut}
              team={facetTeam}
              onCreateTeam={createTeam}
              onUpdateTeam={updateTeam}
              publicProfiles={publicProfiles}
              onAddPlayer={addPlayer}
              onRemovePlayer={removePlayer}
              teamJoinRequests={teamJoinRequests}
              onAcceptJoinRequest={acceptTeamJoinRequest}
              conversations={conversations}
              leagues={leagues}
              onCreateLeague={createLeague}
              onJoinLeague={joinLeague}
              notifications={notifications}
              onClearNotification={dismissNotification}
              currentUid={currentUid}
              onSendProfileRequest={sendProfileRequest}
              profileData={currentData}
              onUpdateProfile={updateRole}
              onSaveProfile={saveRoleProfile}
              sharedLeagueId={sharedLeagueId}
              matchChatRepairing={matchChatRepairing}
              matchChatRepairFailed={matchChatRepairFailed}
              onRetryMatchChats={() =>
                setMatchChatRepairVersion((current) => current + 1)
              }
              playerAssignments={playerAssignments}
              teams={sportTeams}
              onStartPlayerChat={startPlayerChat}
              matches={confirmedMatches}
              challenges={teamChallenges}
              grounds={communityGrounds}
              opportunities={opportunities}
              onCreateGround={shareCommunityGround}
              onConfirmGround={confirmGround}
              onCreateOpportunity={postOpportunity}
              onChangeOpportunityStatus={changeOpportunityStatus}
              onAskOpportunity={askOpportunityQuestion}
              onReportOpportunity={flagOpportunity}
              onSubmitSafetyReport={submitSafetyReport}
              onStartDirectChat={startDirectChat}
              onOpenPublicRoute={openPublicRoute}
            />
          ),
        }
      : {
          [tab]:
            tab === "Rankings" ? (
              rankingsScreen
            ) : facetTabs.includes(tab) ? (
              facetScreen(tab)
            ) : tab === "Teams" ? (
              <TeamHub
                role={workspaceRole}
                currentUid={currentUid}
                team={facetTeam}
                onCreate={createTeam}
                teams={sportTeams}
                onRequestTeam={requestTeamJoin}
                conversations={conversations}
                publicProfiles={publicProfiles}
              />
            ) : (
              <RoleWorkspace
                classes={classes}
                role={workspaceRole}
                section={tab}
                data={currentData}
                update={updateRole}
                onSignOut={confirmSignOut}
                publicProfiles={publicProfiles}
                onSaveProfile={saveRoleProfile}
                conversations={conversations}
                currentUid={currentUid}
                refereeAssignments={refereeAssignments}
                onRespondReferee={respondReferee}
                matches={confirmedMatches}
                teams={sportTeams}
                team={facetTeam}
                notifications={notifications}
                onClearNotification={dismissNotification}
                leagues={sportLeagues}
                onStartDirectChat={startDirectChat}
                onOpenPublicRoute={openPublicRoute}
                matchReviews={matchReviews}
              />
            ),
        };
  const journal = roleData.Journal || EMPTY_JOURNAL;
  const editJournal = (change) =>
    setRoleData((current) => {
      const now = { ...EMPTY_JOURNAL, ...(current.Journal || {}) };
      return { ...current, Journal: { ...now, ...change(now) } };
    });
  const me = {
    nick: journal.nick || (authSession.type === "account" ? authSession.user?.name : "") || "",
    guest: authSession.type === "guest",
    minor: isMinor,
    join: () => setAuthOpen(true),
    journal,
    setNick: (nick) => editJournal(() => ({ nick: String(nick).trim().slice(0, 24) })),
    addGame: (game, planId) => {
      const id = game.id || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      editJournal((now) => ({
        games: [{ ...game, id }, ...now.games.filter((item) => item.id !== id)].slice(0, 600),
        next: now.next.filter((item) => item.id !== planId),
        gone: [...now.gone.filter((item) => item !== id), ...(planId ? [planId] : [])].slice(-300),
      }));
      return id;
    },
    removeGame: (id) => editJournal((now) => ({ games: now.games.filter((item) => item.id !== id), gone: [...now.gone, id].slice(-300) })),
    plan: planGame,
    unplan: (id) => editJournal((now) => ({ next: now.next.filter((item) => item.id !== id), gone: [...now.gone, id].slice(-300) })),
  };
  // People the app already shows somewhere. Children are never listed.
  const facesFound = new Map();
  const face = (uid, name, sub) => uid && name && uid !== currentUid && !facesFound.has(uid) && facesFound.set(uid, { uid, name, sub });
  const children = new Set(publicProfiles.filter(isChildProfile).map((item) => item.ownerId));
  partnerPosts.forEach((item) => face(item.ownerId, item.name, `Plays ${sportInfo(item.sport).label.toLowerCase()}`));
  trainers.forEach((item) => face(item.ownerId, item.name, "Coach"));
  discoverableTeams.forEach((item) => face(item.ownerId, item.name, "Team"));
  publicProfiles.forEach((item) => face(item.ownerId, item.name, item.role || "Player"));
  const onlineFaces = online.filter((uid) => !children.has(uid)).map((uid) => facesFound.get(uid)).filter(Boolean);
  const sportSpace = {
    me,
    report: (person, words) => reportPerson(currentUid, person, words),
    online: {
      count: online.length,
      faces: onlineFaces,
      has: (uid) => online.includes(uid) && !children.has(uid),
      hidden: Boolean(hideOnline),
      hide: (value) => {
        setHideOnline(value);
        AsyncStorage.setItem("grassroots.hideOnline", value ? "1" : "0").catch(() => {});
      },
      message: (person) => startDirectChat({ ownerId: person.uid, name: person.name }),
    },
    pictures: {
      items: pictures.sport === activeSport ? pictures.items : [],
      open: (start) => (authSession.type === "guest" ? setAuthOpen(true) : setBoard(start || {})),
      refresh: refreshPictures,
    },
    openPlaces: () => setPlacesOpen(true),
    sport: activeSport,
    openPicker: () => setSportPickerOpen(true),
    pickSport: chooseSport,
    place: myPlace,
    openPlace: () => setPlacePickerOpen(true),
    go: openTab,
    changeMode,
    leaveMode,
    mode: roleNow,
    listsReady,
    startTeam: () => changeMode("Coach", "Teams"),
    grounds: communityGrounds,
    addPlace: () =>
      authSession.type === "guest" ? setAuthOpen(true) : setPlaceFormOpen(true),
    makeGame: (spot) => setGameStart(spot || null),
  };
  if (gameStart !== undefined || placeFormOpen || placesOpen || board)
    return (
      <SportContext.Provider value={sportSpace}>
        {placeFormOpen ? (
          <SafeAreaView style={s.safe}>
            <PlaceForm
              defaultSports={[activeSport]}
              onSave={shareCommunityGround}
              close={() => setPlaceFormOpen(false)}
            />
          </SafeAreaView>
        ) : board ? (
          <PicturesScreen match={board.match} adding={board.adding} first={board.first} close={() => { setBoard(null); refreshPictures(); }} />
        ) : gameStart === undefined ? (
          <PlacesScreen close={() => setPlacesOpen(false)} />
        ) : (
          <GameMaker sport={activeSport} start={gameStart} close={() => setGameStart(undefined)} />
        )}
      </SportContext.Provider>
    );
  return (
    <SportContext.Provider
      value={sportSpace}
    >
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" />
      <DeleteAccountContext.Provider
        value={authSession.type === "account" ? confirmDeleteAccount : null}
      >
      <DeleteTeamContext.Provider
        value={
          activeTeam?.adminIds?.includes(currentUid) ? confirmDeleteTeam : null
        }
      >
      <RoleBarContext.Provider
        value={
          authSession.type === "account" ? (
            <AccountRoleBar
              roles={accountRoles}
              activeRole={userRole}
              onSwitch={switchRole}
              onAdd={addRole}
              onRemove={removeRole}
            />
          ) : null
        }
      >
      <Animated.View
        style={[
          s.screenStage,
          {
            opacity: screenMotion,
            transform: [
              {
                translateY: screenMotion.interpolate({
                  inputRange: [0.86, 1],
                  outputRange: reducedMotion ? [0, 0] : [6, 0],
                }),
              },
            ],
          },
        ]}
      >
        <React.Fragment key={visit}>{screens[tab]}</React.Fragment>
      </Animated.View>
      </RoleBarContext.Provider>
      </DeleteTeamContext.Provider>
      </DeleteAccountContext.Provider>
      <Dock items={navItems} tab={tab} onOpen={openTab} />
    </SafeAreaView>
    </SportContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Sports + Train (coaches, group classes, places)
// ---------------------------------------------------------------------------
function SportPicker({ options = SPORTS, value, onChange, multiple = false, compact = false }) {
  const chosen = (key) => (multiple ? (value || []).includes(key) : value === key);
  return (
    <View style={tr.sportGrid}>
      {options.map((sport) => {
        const on = chosen(sport.key);
        return (
          <MotionPressable
            key={sport.key}
            onPress={() =>
              onChange(
                multiple
                  ? on
                    ? value.filter((item) => item !== sport.key)
                    : [...(value || []), sport.key]
                  : sport.key,
              )
            }
            style={[tr.sportTile, compact && tr.sportTileCompact, on && tr.sportTileOn]}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={{ checked: on }}
            accessibilityLabel={sport.label}
          >
            <SportIcon sport={sport.key} size={26} color={on ? C.red : C.redDark} />
            <AppText style={[tr.sportLabel, on && tr.sportLabelOn]} numberOfLines={1} maxSize={15}>
              {sport.label}
            </AppText>
            {on && multiple ? (
              <View style={tr.sportTick}>
                <Ionicons name="checkmark" size={12} color={C.redDark} />
              </View>
            ) : null}
          </MotionPressable>
        );
      })}
    </View>
  );
}

const QuickChoices = ({ options, value, onChange }) => (
  <View style={s.optionWrap}>
    {options.map((option) => (
      <Pressable
        key={option}
        onPress={() => onChange(option)}
        style={[s.formChoice, value === option && s.formChoiceActive]}
        accessibilityRole="radio"
        accessibilityState={{ checked: value === option }}
      >
        <AppText style={[s.formChoiceText, value === option && s.formChoiceTextActive]}>
          {option}
        </AppText>
      </Pressable>
    ))}
  </View>
);

const COACH_PROMISE = [
  ["eye-outline", "I train in open places where other people can see."],
  ["people-outline", "With children, a parent or another adult is always there."],
  ["lock-closed-outline", "No one-to-one time with a child in a hidden place."],
  ["heart-outline", "I respect everyone. No hitting, insults or unneeded touching."],
];

function TrainerForm({ initial, defaultSport, profileName, onSave, close }) {
  useBackLayer(close);
  const draftKey = initial ? null : "trainer";
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [name, setName] = useDraftState(draftKey, "name", initial?.name || profileName || "");
  const [sports, setSports] = useDraftState(draftKey, "sports", initial?.sports || (defaultSport ? [defaultSport] : []));
  const [area, setArea] = useDraftState(draftKey, "area", initial?.area || "");
  const [price, setPrice] = useDraftState(draftKey, "price", initial?.price || "");
  const [qualification, setQualification] = useDraftState(draftKey, "qualification", initial?.qualification || "");
  const [bio, setBio] = useDraftState(draftKey, "bio", initial?.bio || "");
  const [promise, setPromise] = useDraftState(draftKey, "promise", initial?.safeguardingPledge === true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Write your name.");
    if (!sports.length) return setError("Choose at least one sport you coach.");
    if (area.trim().length < 2) return setError("Write where you coach: area and town.");
    if (!promise) return setError("Read and agree to the coach promise.");
    setSaving(true);
    try {
      await onSave({ name, sports, area, price, qualification, bio, safeguardingPledge: true });
      clearDraft(draftKey);
      close(true);
    } catch (problem) {
      setError(
        problem?.code === "permission-denied"
          ? actionErrorText("You were not registered.", "Coaching is still being switched on.", "Try again later today.")
          : plainError(problem) || "You were not registered. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
      <View style={s.subHeader}>
        <Pressable onPress={() => close(false)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}>
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>{initial ? "Your coach page" : "Register as a coach"}</AppText>
          <AppText style={s.headerSub}>Free. People near you will find you.</AppText>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.formSection}>
          <FormLabel required>Your name</FormLabel>
          <TextInput value={name} onChangeText={setName} style={s.formInput} placeholder="For example, Coach Tendai" placeholderTextColor={C.muted} maxLength={80} />
          <FormLabel required>What do you coach?</FormLabel>
          <SportPicker multiple compact value={sports} onChange={setSports} />
          <FormLabel required>Where do you coach?</FormLabel>
          <TextInput value={area} onChangeText={setArea} style={s.formInput} placeholder="Area and town" placeholderTextColor={C.muted} maxLength={160} />
          <FormLabel>Price for one session</FormLabel>
          <QuickChoices options={["Free", "$1", "$2", "$5", "$10"]} value={price} onChange={setPrice} />
          <TextInput value={price} onChangeText={setPrice} style={[s.formInput, { marginTop: 8 }]} placeholder="Or write your own, for example $15 a month" placeholderTextColor={C.muted} maxLength={40} />
          <AppText style={tr.hint}>People pay you directly. Grassroots takes nothing.</AppText>
          <FormLabel>Coaching badge or course (if you have one)</FormLabel>
          <TextInput value={qualification} onChangeText={setQualification} style={s.formInput} placeholder="For example, CAF C licence, ITF Play Tennis" placeholderTextColor={C.muted} maxLength={120} />
          <FormLabel>About you (short)</FormLabel>
          <TextInput value={bio} onChangeText={setBio} style={[s.formInput, { minHeight: 80, textAlignVertical: "top", paddingTop: 10 }]} multiline placeholder="For example, I played for Dynamos juniors. I teach basics, fitness and teamwork." placeholderTextColor={C.muted} maxLength={600} />
        </View>
        <View style={s.formSection}>
          <AppText style={s.formSectionTitle}>The coach promise</AppText>
          {COACH_PROMISE.map(([icon, line]) => (
            <View key={line} style={tr.promiseRow}>
              <Ionicons name={icon} size={20} color={C.green} />
              <AppText style={tr.promiseText}>{line}</AppText>
            </View>
          ))}
          <Pressable onPress={() => setPromise(!promise)} style={[tr.promiseAgree, promise && tr.promiseAgreeOn]} accessibilityRole="checkbox" accessibilityState={{ checked: promise }}>
            <Ionicons name={promise ? "checkbox" : "square-outline"} size={24} color={promise ? C.green : C.muted} />
            <AppText style={tr.promiseAgreeText}>I agree to the coach promise</AppText>
          </Pressable>
          {error ? <AppText style={tr.error}>{error}</AppText> : null}
          <MotionPressable onPress={save} disabled={saving} style={[s.saveLineupButton, saving && s.buttonDisabled]} accessibilityRole="button">
            {saving ? <ActivityIndicator color="white" /> : <Ionicons name="checkmark-circle-outline" color="white" size={20} />}
            <AppText style={s.saveLineupText}>{initial ? "SAVE CHANGES" : "REGISTER FREE"}</AppText>
          </MotionPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ClassForm({ trainer, defaultSport, onSave, close }) {
  useBackLayer(close);
  const firstSport = (trainer?.sports || []).includes(defaultSport) ? defaultSport : trainer?.sports?.[0] || DEFAULT_SPORT;
  const draftKey = "class";
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [sport, setSport] = useDraftState(draftKey, "sport", firstSport);
  const [title, setTitle] = useDraftState(draftKey, "title", "");
  const [place, setPlace] = useDraftState(draftKey, "place", "");
  const [area, setArea] = useDraftState(draftKey, "area", trainer?.area || "");
  const [days, setDays] = useDraftState(draftKey, "days", ["Sat"]);
  const [time, setTime] = useDraftState(draftKey, "time", "08:00");
  const [capacity, setCapacity] = useDraftState(draftKey, "capacity", "20");
  const [price, setPrice] = useDraftState(draftKey, "price", trainer?.price || "");
  const [level, setLevel] = useDraftState(draftKey, "level", "Beginners");
  const [ages, setAges] = useDraftState(draftKey, "ages", "All ages");
  const [notes, setNotes] = useDraftState(draftKey, "notes", "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const sportChoices = SPORTS.filter((item) => (trainer?.sports || []).includes(item.key));
  const save = async () => {
    setError("");
    if (title.trim().length < 3) return setError("Give the class a short name.");
    if (place.trim().length < 2) return setError("Write where the class happens.");
    if (!days.length) return setError("Choose at least one day.");
    const spots = Math.round(Number(capacity));
    if (!(spots >= 1 && spots <= 60)) return setError("Spots must be a number from 1 to 60.");
    setSaving(true);
    try {
      await onSave({ sport, title, place, area, days, time, capacity: spots, price, level, ages, notes });
      clearDraft(draftKey);
      close(true);
    } catch (problem) {
      setError(plainError(problem) || "The class was not posted. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
      <View style={s.subHeader}>
        <Pressable onPress={() => close(false)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}>
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Post a group class</AppText>
          <AppText style={s.headerSub}>People near you can join in one tap.</AppText>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.formSection}>
          <FormLabel required>Sport</FormLabel>
          <SportPicker compact options={sportChoices.length ? sportChoices : SPORTS} value={sport} onChange={setSport} />
          <FormLabel required>Class name</FormLabel>
          <TextInput value={title} onChangeText={setTitle} style={s.formInput} placeholder={`For example, Saturday ${sportInfo(sport).label.toLowerCase()} for beginners`} placeholderTextColor={C.muted} maxLength={80} />
          <FormLabel required>Place</FormLabel>
          <TextInput value={place} onChangeText={setPlace} style={s.formInput} placeholder="For example, Mbare Netball Complex" placeholderTextColor={C.muted} maxLength={120} />
          <TextInput value={area} onChangeText={setArea} style={[s.formInput, { marginTop: 8 }]} placeholder="Suburb and city" placeholderTextColor={C.muted} maxLength={160} />
          <FormLabel required>Days</FormLabel>
          <View style={s.optionWrap}>
            {WEEK_DAYS.map((day) => {
              const on = days.includes(day);
              return (
                <Pressable key={day} onPress={() => setDays(on ? days.filter((d) => d !== day) : [...days, day])} style={[s.formChoice, on && s.formChoiceActive]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                  <AppText style={[s.formChoiceText, on && s.formChoiceTextActive]}>{day}</AppText>
                </Pressable>
              );
            })}
          </View>
          <FormLabel required>Start time</FormLabel>
          <QuickChoices options={["06:00", "07:00", "08:00", "10:00", "14:00", "16:00", "17:30"]} value={time} onChange={setTime} />
          <TextInput value={time} onChangeText={setTime} style={[s.formInput, { marginTop: 8 }]} placeholder="Or write a time, for example 15:30" placeholderTextColor={C.muted} maxLength={20} />
          <FormLabel required>How many people can join?</FormLabel>
          <QuickChoices options={["10", "15", "20", "30"]} value={capacity} onChange={setCapacity} />
          <TextInput value={capacity} onChangeText={(v) => setCapacity(v.replace(/[^0-9]/g, ""))} keyboardType="number-pad" style={[s.formInput, { marginTop: 8 }]} placeholder="Number of spots" placeholderTextColor={C.muted} maxLength={2} />
          <FormLabel>Price per session</FormLabel>
          <QuickChoices options={["Free", "$1", "$2", "$5"]} value={price} onChange={setPrice} />
          <TextInput value={price} onChangeText={setPrice} style={[s.formInput, { marginTop: 8 }]} placeholder="Or write your own" placeholderTextColor={C.muted} maxLength={40} />
          <FormLabel>Level</FormLabel>
          <QuickChoices options={CLASS_LEVELS} value={level} onChange={setLevel} />
          <FormLabel>Who is it for?</FormLabel>
          <QuickChoices options={CLASS_AGES} value={ages} onChange={setAges} />
          {isKidsClass({ ages }) ? (
            <View style={tr.kidsNote}>
              <Ionicons name="shield-checkmark-outline" size={20} color={C.green} />
              <AppText style={tr.kidsNoteText}>For children, a parent or another adult must be there for the whole session. The class page says this to parents.</AppText>
            </View>
          ) : null}
          <FormLabel>What to bring (short)</FormLabel>
          <TextInput value={notes} onChangeText={setNotes} style={s.formInput} placeholder="For example, water and takkies" placeholderTextColor={C.muted} maxLength={300} />
          {error ? <AppText style={tr.error}>{error}</AppText> : null}
          <MotionPressable onPress={save} disabled={saving} style={[s.saveLineupButton, saving && s.buttonDisabled]} accessibilityRole="button">
            {saving ? <ActivityIndicator color="white" /> : <Ionicons name="megaphone-outline" color="white" size={20} />}
            <AppText style={s.saveLineupText}>POST CLASS</AppText>
          </MotionPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PlaceForm({ defaultSports = [], onSave, close }) {
  useBackLayer(close);
  const draftKey = "place";
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [name, setName] = useDraftState(draftKey, "name", "");
  const [area, setArea] = useDraftState(draftKey, "area", "");
  const [landmark, setLandmark] = useDraftState(draftKey, "landmark", "");
  const [sports, setSports] = useDraftState(draftKey, "sports", defaultSports);
  const [placeType, setPlaceType] = useDraftState(draftKey, "placeType", "Open ground");
  const [fee, setFee] = useDraftState(draftKey, "fee", "Free");
  const [price, setPrice] = useDraftState(draftKey, "price", "");
  const [phone, setPhone] = useDraftState(draftKey, "phone", "");
  const [runsPlace, setRunsPlace] = useDraftState(draftKey, "runsPlace", false);
  const [pin, setPin] = useDraftState(draftKey, "pin", null);
  const [pinning, setPinning] = useState(false);
  const { place: here } = useContext(SportContext);
  const pinHere = async () => {
    setPinning(true);
    setError("");
    try {
      const found = await locateMe();
      setPin({ latitude: found.latitude, longitude: found.longitude });
      if (!area.trim()) setArea([found.suburb, found.city].filter(Boolean).join(", "));
    } catch (problem) {
      setError(plainError(problem) || "We could not find you.");
    } finally {
      setPinning(false);
    }
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Write the name of the place.");
    if (area.trim().length < 2) return setError("Write the suburb and city.");
    if (!sports.length) return setError("Choose what people play there.");
    const contact = phone.trim() ? normalizePhone(phone, here?.iso || "ZW") : "";
    if (phone.trim() && !contact) return setError("Check the phone number. Start with + and the country code.");
    if (runsPlace && !contact) return setError("Add a phone number so people can book.");
    const cost = fee === "Paid" ? price.trim() || "Ask the price" : fee;
    const town = here && !here.guess ? here.city : "";
    const fullArea = town && !area.toLowerCase().includes(town.toLowerCase()) ? `${area.trim()}, ${town}` : area.trim();
    setSaving(true);
    try {
      await onSave({ name, area: fullArea, landmark, sports, placeType, fee: cost, phone: contact, runsPlace, ...(pin || {}), surface: placeType, access: fee === "Free" ? "Community use" : `Pay: ${cost}` });
      clearDraft(draftKey);
      close(true);
    } catch (problem) {
      setError(plainError(problem) || "The place was not added. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
      <View style={s.subHeader}>
        <Pressable onPress={() => close(false)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}>
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Add a place to play</AppText>
          <AppText style={s.headerSub}>Pitches, courts, halls and pools.</AppText>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.formSection}>
          <FormLabel required>Name of the place</FormLabel>
          <TextInput value={name} onChangeText={setName} style={s.formInput} placeholder="For example, Mufakose basketball courts" placeholderTextColor={C.muted} maxLength={120} />
          <FormLabel required>Suburb and city</FormLabel>
          <TextInput value={area} onChangeText={setArea} style={s.formInput} placeholder="Area and town" placeholderTextColor={C.muted} maxLength={160} />
          <FormLabel>Near what? (landmark)</FormLabel>
          <TextInput value={landmark} onChangeText={setLandmark} style={s.formInput} placeholder="For example, behind the clinic" placeholderTextColor={C.muted} maxLength={200} />
          <FormLabel required>What do people play there?</FormLabel>
          <SportPicker multiple compact value={sports} onChange={setSports} />
          <FormLabel>Type of place</FormLabel>
          <QuickChoices options={["Open ground", "Court", "School", "Hall", "Pool", "Gym"]} value={placeType} onChange={setPlaceType} />
          <FormLabel>Cost to use</FormLabel>
          <QuickChoices options={["Free", "Paid", "Ask"]} value={fee} onChange={setFee} />
          {fee === "Paid" ? <TextInput value={price} onChangeText={setPrice} style={s.formInput} placeholder="For example, $20 an hour" placeholderTextColor={C.muted} maxLength={40} /> : null}
          <FormLabel>Do you run this place?</FormLabel>
          <QuickChoices options={["No", "Yes, take bookings"]} value={runsPlace ? "Yes, take bookings" : "No"} onChange={(value) => setRunsPlace(value !== "No")} />
          {runsPlace ? (
            <>
              <FormLabel required>WhatsApp number for bookings</FormLabel>
              <TextInput value={phone} onChangeText={setPhone} style={s.formInput} placeholder="Your booking number" placeholderTextColor={C.muted} keyboardType="phone-pad" maxLength={24} />
              <AppText style={tr.hint}>Everyone using the app can see this number.</AppText>
            </>
          ) : null}
          <FormLabel>Map pin</FormLabel>
          <Pressable onPress={pinHere} disabled={pinning} style={ex.placeRow} accessibilityRole="button">
            {pinning ? <ActivityIndicator color={C.red} /> : <Ionicons name={pin ? "checkmark-circle" : "navigate-outline"} size={22} color={pin ? C.green : C.red} />}
            <AppText style={[ex.placeSub, { flex: 1 }]}>{pin ? "Pin added" : "I am there now. Pin it"}</AppText>
          </Pressable>
          {error ? <AppText style={tr.error}>{error}</AppText> : null}
          <MotionPressable onPress={save} disabled={saving} style={[s.saveLineupButton, saving && s.buttonDisabled]} accessibilityRole="button">
            {saving ? <ActivityIndicator color="white" /> : <Ionicons name="location-outline" color="white" size={20} />}
            <AppText style={s.saveLineupText}>ADD PLACE</AppText>
          </MotionPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function shareClassOnWhatsApp(item) {
  const sport = sportInfo(item.sport);
  const lines = [
    `${sport.emoji} ${item.title}`,
    `🧑‍🏫 ${item.trainerName || "Coach"}`,
    `📅 ${(item.days || []).join(", ")}${item.time ? ` · ${item.time}` : ""}`,
    `📍 ${item.place}${item.area ? `, ${item.area}` : ""}`,
    item.price ? `💵 ${item.price}` : null,
    `Join free on Grassroots: https://alone-grassroots.pages.dev`,
  ].filter(Boolean);
  Linking.openURL(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`).catch(() => {});
}

const InfoLine = ({ icon, children, strong }) => (
  <View style={tr.infoLine}>
    <Ionicons name={icon} size={16} color={C.red} />
    <AppText style={[tr.infoText, strong && tr.infoTextStrong]} numberOfLines={2}>{children}</AppText>
  </View>
);

function ClassCard({ item, currentUid, guest, onNeedAccount, onSetMembership, onSetClassOpen, onDeleteClass, onMessage, publicProfiles }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sport = sportInfo(item.sport);
  const mine = item.ownerId === currentUid;
  const joined = (item.memberIds || []).includes(currentUid);
  const left = spotsLeft(item);
  const closed = item.status !== "open";
  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (problem) {
      setError(plainError(problem) || "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const memberNames = (item.memberIds || []).map(
    (uid) => publicProfiles.find((profile) => profile.ownerId === uid)?.name || "Player",
  );
  return (
    <View style={tr.card}>
      <View style={tr.cardTop}>
        <View style={tr.cardEmoji}><SportIcon sport={item.sport} size={26} /></View>
        <View style={{ flex: 1 }}>
          <AppText style={tr.cardTitle} numberOfLines={2}>{item.title}</AppText>
          <AppText style={tr.cardSub} numberOfLines={1}>{sport.label} · {item.trainerName || "Coach"}</AppText>
        </View>
        <View style={[tr.spotsBadge, (left === 0 || closed) && tr.spotsBadgeFull]}>
          <AppText style={[tr.spotsText, (left === 0 || closed) && tr.spotsTextFull]}>
            {closed ? "Closed" : left === 0 ? "Full" : `${left} spots`}
          </AppText>
        </View>
      </View>
      <InfoLine icon="calendar-outline" strong>{(item.days || []).join(", ")}{item.time ? ` · ${item.time}` : ""}</InfoLine>
      <InfoLine icon="location-outline">{item.place}{item.area ? `, ${item.area}` : ""}</InfoLine>
      <InfoLine icon="cash-outline">{item.price ? `${item.price} · pay the coach` : "Ask the coach about price"}</InfoLine>
      <View style={tr.tagRow}>
        {[item.level, item.ages].filter(Boolean).map((tag) => (
          <View key={tag} style={tr.tag}><AppText style={tr.tagText}>{tag}</AppText></View>
        ))}
      </View>
      {item.notes ? <AppText style={tr.notes}>Bring: {item.notes}</AppText> : null}
      {isKidsClass(item) ? (
        <View style={tr.kidsNote}>
          <Ionicons name="shield-checkmark-outline" size={18} color={C.green} />
          <AppText style={tr.kidsNoteText}>Children's class: a parent or another adult stays and watches.</AppText>
        </View>
      ) : null}
      {mine ? (
        <View style={tr.ownerBox}>
          <AppText style={tr.ownerTitle}>{item.memberCount || 0} joined</AppText>
          {memberNames.length ? <AppText style={tr.ownerNames}>{memberNames.join(", ")}</AppText> : <AppText style={tr.ownerNames}>Share the class so people can join.</AppText>}
          <View style={tr.actions}>
            <Pressable style={tr.secondaryBtn} onPress={() => shareClassOnWhatsApp(item)} accessibilityRole="button">
              <Ionicons name="logo-whatsapp" size={18} color={C.green} />
              <AppText style={tr.secondaryText}>Share</AppText>
            </Pressable>
            <Pressable style={tr.secondaryBtn} disabled={busy} onPress={() => run(() => onSetClassOpen(item, closed))} accessibilityRole="button">
              <Ionicons name={closed ? "lock-open-outline" : "lock-closed-outline"} size={18} color={C.red} />
              <AppText style={tr.secondaryText}>{closed ? "Open again" : "Close"}</AppText>
            </Pressable>
            <Pressable
              style={tr.secondaryBtn}
              disabled={busy}
              onPress={() => {
                const go = () => run(() => onDeleteClass(item));
                if (Platform.OS === "web") return go();
                Alert.alert("Delete this class?", "People who joined will no longer see it.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: go },
                ]);
              }}
              accessibilityRole="button"
            >
              <Ionicons name="trash-outline" size={18} color={C.danger} />
              <AppText style={[tr.secondaryText, { color: C.danger }]}>Delete</AppText>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={tr.actions}>
          {joined ? (
            <Pressable style={tr.joinedBtn} disabled={busy} onPress={() => run(() => onSetMembership(item, false))} accessibilityRole="button" accessibilityLabel="You joined. Press to leave.">
              {busy ? <ActivityIndicator color={C.green} /> : <Ionicons name="checkmark-circle" size={20} color={C.green} />}
              <AppText style={tr.joinedText}>Joined · Leave</AppText>
            </Pressable>
          ) : (
            <MotionPressable
              style={[tr.joinBtn, (left === 0 || closed) && s.buttonDisabled]}
              disabled={busy || left === 0 || closed}
              onPress={() => (guest ? onNeedAccount() : run(() => onSetMembership(item, true)))}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator color={C.redDark} /> : <Ionicons name="add-circle" size={20} color={C.redDark} />}
              <AppText style={tr.joinText}>JOIN</AppText>
            </MotionPressable>
          )}
          <Pressable style={tr.secondaryBtn} onPress={() => (guest ? onNeedAccount() : run(() => onMessage({ ownerId: item.ownerId, name: item.trainerName })))} accessibilityRole="button">
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={C.red} />
            <AppText style={tr.secondaryText}>Message</AppText>
          </Pressable>
          <Pressable style={tr.secondaryBtn} onPress={() => shareClassOnWhatsApp(item)} accessibilityRole="button">
            <Ionicons name="logo-whatsapp" size={18} color={C.green} />
            <AppText style={tr.secondaryText}>Share</AppText>
          </Pressable>
        </View>
      )}
      {error ? <AppText style={tr.error}>{error}</AppText> : null}
    </View>
  );
}

function CoachCard({ trainer, classCount, currentUid, guest, onNeedAccount, onMessage, onReport, onEdit }) {
  const [reporting, setReporting] = useState(false);
  const [details, setDetails] = useState("");
  const [state, setState] = useState("");
  const mine = trainer.ownerId === currentUid;
  const sports = (trainer.sports || []).map(sportInfo);
  const send = async () => {
    if (details.trim().length < 10) return setState("Write what happened (at least a few words).");
    setState("sending");
    try {
      await onReport(trainer, details.trim());
      setState("sent");
      setDetails("");
    } catch {
      setState("The report was not sent. Try again.");
    }
  };
  return (
    <View style={tr.card}>
      <View style={tr.cardTop}>
        <View style={tr.coachAvatar}><AppText style={tr.coachAvatarText}>{initials(trainer.name || "Coach")}</AppText><OnDot uid={mine ? "" : trainer.ownerId} /></View>
        <View style={{ flex: 1 }}>
          <AppText style={tr.cardTitle} numberOfLines={1}>{trainer.name || "Coach"}</AppText>
          <AppText style={tr.cardSub} numberOfLines={1}>{sports.map((item) => item.label).join(" · ")}</AppText>
        </View>
      </View>
      {trainer.area ? <InfoLine icon="location-outline">{trainer.area}</InfoLine> : null}
      <InfoLine icon="cash-outline">{trainer.price ? `${trainer.price} a session` : "Ask about price"}</InfoLine>
      {trainer.qualification ? <InfoLine icon="ribbon-outline">{trainer.qualification}</InfoLine> : null}
      <InfoLine icon="people-outline">{classCount ? `${classCount} group ${classCount === 1 ? "class" : "classes"}` : "No group class posted yet"}</InfoLine>
      {trainer.bio ? <AppText style={tr.notes}>{trainer.bio}</AppText> : null}
      <View style={tr.promiseBadge}>
        <Ionicons name="shield-checkmark" size={14} color={C.green} />
        <AppText style={tr.promiseBadgeText}>Agreed to the coach promise</AppText>
      </View>
      <View style={tr.actions}>
        {mine ? (
          <Pressable style={tr.secondaryBtn} onPress={onEdit} accessibilityRole="button">
            <Ionicons name="create-outline" size={18} color={C.red} />
            <AppText style={tr.secondaryText}>Edit my page</AppText>
          </Pressable>
        ) : (
          <>
            <MotionPressable style={tr.joinBtn} onPress={() => (guest ? onNeedAccount() : onMessage({ ownerId: trainer.ownerId, name: trainer.name }))} accessibilityRole="button">
              <Ionicons name="chatbubble-ellipses" size={18} color={C.redDark} />
              <AppText style={tr.joinText}>MESSAGE</AppText>
            </MotionPressable>
            <Pressable style={tr.secondaryBtn} onPress={() => setReporting(!reporting)} accessibilityRole="button">
              <Ionicons name="flag-outline" size={18} color={C.danger} />
              <AppText style={[tr.secondaryText, { color: C.danger }]}>Report</AppText>
            </Pressable>
          </>
        )}
      </View>
      {reporting ? (
        <View style={tr.reportBox}>
          <AppText style={tr.notes}>Tell us what happened. Only the Grassroots safety team sees this. If someone is in danger now, call the police on 995 or Childline on 116.</AppText>
          <TextInput value={details} onChangeText={setDetails} multiline style={[s.formInput, { minHeight: 70, textAlignVertical: "top", paddingTop: 10 }]} placeholder="What happened, when and where" placeholderTextColor={C.muted} maxLength={2000} />
          {state === "sent" ? (
            <AppText style={[tr.hint, { color: C.green }]}>Report sent. Thank you.</AppText>
          ) : state && state !== "sending" ? (
            <AppText style={tr.error}>{state}</AppText>
          ) : null}
          <Pressable style={[tr.joinBtn, { backgroundColor: C.danger }]} onPress={() => (guest ? onNeedAccount() : send())} disabled={state === "sending"} accessibilityRole="button">
            <AppText style={[tr.joinText, { color: "white" }]}>{state === "sending" ? "SENDING…" : "SEND REPORT"}</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function PartnerForm({ sport, initial, profileName, onSave, onDelete, close }) {
  useBackLayer(close);
  const info = sportInfo(sport);
  const draftKey = initial ? null : `partner-${sport}`;
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [name, setName] = useDraftState(draftKey, "name", initial?.name || profileName || "");
  const [level, setLevel] = useDraftState(draftKey, "level", initial?.level || "Beginner");
  const [format, setFormat] = useDraftState(draftKey, "format", initial?.format || "Either");
  const [area, setArea] = useDraftState(draftKey, "area", initial?.area || "");
  const [days, setDays] = useDraftState(draftKey, "days", initial?.days || ["Sat"]);
  const [time, setTime] = useDraftState(draftKey, "time", initial?.time || "07:00");
  const [note, setNote] = useDraftState(draftKey, "note", initial?.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Write your name.");
    if (area.trim().length < 2) return setError("Write where you can play.");
    if (!days.length) return setError("Choose at least one day.");
    setSaving(true);
    try {
      await onSave({ sport, name, level, format, area, days, time, note });
      clearDraft(draftKey);
      close(true);
    } catch (problem) {
      setError(plainError(problem) || "Not saved. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
      <View style={s.subHeader}>
        <Pressable onPress={() => close(false)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}>
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>I want to play {info.label.toLowerCase()}</AppText>
          <AppText style={s.headerSub}>Players near you at your level will see this.</AppText>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.formSection}>
          <FormLabel required>Your name</FormLabel>
          <TextInput value={name} onChangeText={setName} style={s.formInput} placeholder="Your name" placeholderTextColor={C.muted} maxLength={80} />
          <FormLabel required>Your level</FormLabel>
          <QuickChoices options={PARTNER_LEVELS} value={level} onChange={setLevel} />
          <FormLabel required>Singles or doubles?</FormLabel>
          <QuickChoices options={PARTNER_FORMATS} value={format} onChange={setFormat} />
          <FormLabel required>Where can you play?</FormLabel>
          <TextInput value={area} onChangeText={setArea} style={s.formInput} placeholder="Courts or area, and town" placeholderTextColor={C.muted} maxLength={160} />
          <FormLabel required>Days</FormLabel>
          <DayChoices value={days} onChange={setDays} />
          <FormLabel>Time</FormLabel>
          <QuickChoices options={["06:00", "07:00", "09:00", "16:00", "17:30"]} value={time} onChange={setTime} />
          <FormLabel>Note (short)</FormLabel>
          <TextInput value={note} onChangeText={setNote} style={s.formInput} placeholder="For example, I have balls, need a hitting partner" placeholderTextColor={C.muted} maxLength={300} />
          {error ? <AppText style={tr.error}>{error}</AppText> : null}
          <MotionPressable onPress={save} disabled={saving} style={[s.saveLineupButton, saving && s.buttonDisabled]} accessibilityRole="button">
            {saving ? <ActivityIndicator color="white" /> : <Ionicons name="megaphone-outline" color="white" size={20} />}
            <AppText style={s.saveLineupText}>{initial ? "SAVE" : "POST"}</AppText>
          </MotionPressable>
          {initial ? (
            <Pressable style={[tr.secondaryBtn, { marginTop: 12, justifyContent: "center" }]} onPress={async () => { await onDelete(sport); close(true); }} accessibilityRole="button">
              <Ionicons name="trash-outline" size={18} color={C.danger} />
              <AppText style={[tr.secondaryText, { color: C.danger }]}>I found a partner, remove my post</AppText>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function DayChoices({ value, onChange }) {
  return (
    <View style={s.optionWrap}>
      {WEEK_DAYS.map((day) => {
        const on = value.includes(day);
        return (
          <Pressable key={day} onPress={() => onChange(on ? value.filter((d) => d !== day) : [...value, day])} style={[s.formChoice, on && s.formChoiceActive]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
            <AppText style={[s.formChoiceText, on && s.formChoiceTextActive]}>{day}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function PartnerCard({ post, mine, guest, onNeedAccount, onMessage, onEdit }) {
  const info = sportInfo(post.sport);
  const share = () => {
    const lines = [
      `${info.emoji} ${post.name} wants a ${info.label.toLowerCase()} partner`,
      `Level: ${post.level} · ${post.format}`,
      `📅 ${(post.days || []).join(", ")}${post.time ? ` · ${post.time}` : ""}`,
      `📍 ${post.area}`,
      "Reply on Grassroots: https://alone-grassroots.pages.dev",
    ];
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`).catch(() => {});
  };
  return (
    <View style={[tr.card, mine && tr.cardMine]}>
      <View style={tr.cardTop}>
        <View style={tr.coachAvatar}><AppText style={tr.coachAvatarText}>{initials(post.name || "P")}</AppText><OnDot uid={mine ? "" : post.ownerId} /></View>
        <View style={{ flex: 1 }}>
          <AppText style={tr.cardTitle} numberOfLines={1}>{mine ? `${post.name} (you)` : post.name}</AppText>
          <AppText style={tr.cardSub} numberOfLines={1}>{post.level} · {post.format}</AppText>
        </View>
        <View style={tr.levelBadge}><SportIcon sport={post.sport} size={22} /></View>
      </View>
      <InfoLine icon="calendar-outline" strong>{(post.days || []).join(", ")}{post.time ? ` · ${post.time}` : ""}</InfoLine>
      <InfoLine icon="location-outline">{post.area}</InfoLine>
      {post.note ? <AppText style={tr.notes}>{post.note}</AppText> : null}
      <View style={tr.actions}>
        {mine ? (
          <Pressable style={tr.secondaryBtn} onPress={onEdit} accessibilityRole="button">
            <Ionicons name="create-outline" size={18} color={C.red} />
            <AppText style={tr.secondaryText}>Edit or remove</AppText>
          </Pressable>
        ) : (
          <MotionPressable style={tr.joinBtn} onPress={() => (guest ? onNeedAccount() : onMessage({ ownerId: post.ownerId, name: post.name }))} accessibilityRole="button">
            <Ionicons name="chatbubble-ellipses" size={18} color={C.redDark} />
            <AppText style={tr.joinText}>ASK TO PLAY</AppText>
          </MotionPressable>
        )}
        <Pressable style={tr.secondaryBtn} onPress={share} accessibilityRole="button">
          <Ionicons name="logo-whatsapp" size={18} color={C.green} />
          <AppText style={tr.secondaryText}>Share</AppText>
        </Pressable>
      </View>
    </View>
  );
}

function GroupForm({ sport, profileName, onSave, close }) {
  useBackLayer(close);
  const info = sportInfo(sport);
  const hint = GROUP_ACTIVITY_HINT[sport] || GROUP_ACTIVITY_HINT.fitness;
  const draftKey = `group-${sport}`;
  useKeptDraft(draftKey, () =>
    toast("We kept what you wrote.", {
      label: "Start again",
      run: () => {
        clearDraft(draftKey);
        close(false);
      },
    }),
  );
  const [name, setName] = useDraftState(draftKey, "name", "");
  const [organiserName, setOrganiserName] = useDraftState(draftKey, "organiserName", profileName || "");
  const [place, setPlace] = useDraftState(draftKey, "place", "");
  const [area, setArea] = useDraftState(draftKey, "area", "");
  const [days, setDays] = useDraftState(draftKey, "days", ["Sat"]);
  const [time, setTime] = useDraftState(draftKey, "time", "06:00");
  const [activity, setActivity] = useDraftState(draftKey, "activity", "");
  const [pace, setPace] = useDraftState(draftKey, "pace", "All levels");
  const [price, setPrice] = useDraftState(draftKey, "price", "Free");
  const [capacity, setCapacity] = useDraftState(draftKey, "capacity", "50");
  const [notes, setNotes] = useDraftState(draftKey, "notes", "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setError("");
    if (name.trim().length < 3) return setError("Give the group a name.");
    if (organiserName.trim().length < 2) return setError("Write your name.");
    if (place.trim().length < 2) return setError("Write where the group meets.");
    if (!days.length) return setError("Choose at least one day.");
    const spots = Math.round(Number(capacity));
    if (!(spots >= 2 && spots <= 500)) return setError("Members must be a number from 2 to 500.");
    setSaving(true);
    try {
      await onSave({ sport, name, organiserName, place, area, days, time, activity, pace, price, capacity: spots, notes });
      clearDraft(draftKey);
      close(true);
    } catch (problem) {
      setError(plainError(problem) || "The group was not started. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
      <View style={s.subHeader}>
        <Pressable onPress={() => close(false)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={12}>
          <Ionicons name="arrow-back" size={25} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <AppText style={s.headerTitle}>Start a {info.label.toLowerCase()} group</AppText>
          <AppText style={s.headerSub}>People near you join and meet up.</AppText>
        </View>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.formSection}>
          <FormLabel required>Group name</FormLabel>
          <TextInput value={name} onChangeText={setName} style={s.formInput} placeholder={sport === "athletics" ? "For example, Sunrise Runners" : `For example, Riverside ${info.label} Club`} placeholderTextColor={C.muted} maxLength={80} />
          <FormLabel required>Your name (organiser)</FormLabel>
          <TextInput value={organiserName} onChangeText={setOrganiserName} style={s.formInput} placeholder="Your name" placeholderTextColor={C.muted} maxLength={80} />
          <FormLabel required>Meeting place</FormLabel>
          <TextInput value={place} onChangeText={setPlace} style={s.formInput} placeholder="For example, Rufaro Stadium main gate" placeholderTextColor={C.muted} maxLength={120} />
          <TextInput value={area} onChangeText={setArea} style={[s.formInput, { marginTop: 8 }]} placeholder="Suburb and city" placeholderTextColor={C.muted} maxLength={160} />
          <FormLabel required>Days</FormLabel>
          <DayChoices value={days} onChange={setDays} />
          <FormLabel required>Time</FormLabel>
          <QuickChoices options={["05:30", "06:00", "07:00", "16:30", "17:30"]} value={time} onChange={setTime} />
          <FormLabel>{hint.label}</FormLabel>
          <QuickChoices options={hint.choices} value={activity} onChange={setActivity} />
          <TextInput value={activity} onChangeText={setActivity} style={[s.formInput, { marginTop: 8 }]} placeholder={hint.placeholder} placeholderTextColor={C.muted} maxLength={60} />
          <FormLabel>Who can keep up?</FormLabel>
          <QuickChoices options={GROUP_PACES} value={pace} onChange={setPace} />
          <FormLabel>Cost</FormLabel>
          <QuickChoices options={["Free", "$1", "$2", "$5 a month"]} value={price} onChange={setPrice} />
          <FormLabel>Most members</FormLabel>
          <QuickChoices options={["20", "50", "100", "300"]} value={capacity} onChange={setCapacity} />
          <FormLabel>Bring or know (short)</FormLabel>
          <TextInput value={notes} onChangeText={setNotes} style={s.formInput} placeholder="For example, water, reflective top if dark" placeholderTextColor={C.muted} maxLength={300} />
          {error ? <AppText style={tr.error}>{error}</AppText> : null}
          <MotionPressable onPress={save} disabled={saving} style={[s.saveLineupButton, saving && s.buttonDisabled]} accessibilityRole="button">
            {saving ? <ActivityIndicator color="white" /> : <Ionicons name="people-outline" color="white" size={20} />}
            <AppText style={s.saveLineupText}>START GROUP</AppText>
          </MotionPressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GroupCard({ item, currentUid, guest, onNeedAccount, onSetMembership, onDelete, onMessage, publicProfiles }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = sportInfo(item.sport);
  const mine = item.ownerId === currentUid;
  const joined = (item.memberIds || []).includes(currentUid);
  const full = spotsLeft(item) === 0;
  const run = async (action) => {
    setError("");
    setBusy(true);
    try { await action(); } catch (problem) { setError(plainError(problem) || "That did not work. Try again."); } finally { setBusy(false); }
  };
  const share = () => {
    const lines = [
      `${info.emoji} ${item.name}`,
      `📅 ${(item.days || []).join(", ")}${item.time ? ` · ${item.time}` : ""}`,
      `📍 ${item.place}${item.area ? `, ${item.area}` : ""}`,
      item.activity ? `🏁 ${item.activity}` : null,
      `Join on Grassroots: https://alone-grassroots.pages.dev`,
    ].filter(Boolean);
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`).catch(() => {});
  };
  const names = (item.memberIds || []).filter((uid) => uid !== item.ownerId).map((uid) => publicProfiles.find((p) => p.ownerId === uid)?.name || "Member");
  return (
    <View style={[tr.card, mine && tr.cardMine]}>
      <View style={tr.cardTop}>
        <View style={tr.cardEmoji}><SportIcon sport={item.sport} size={26} /></View>
        <View style={{ flex: 1 }}>
          <AppText style={tr.cardTitle} numberOfLines={2}>{item.name}</AppText>
          <AppText style={tr.cardSub} numberOfLines={1}>Organiser: {item.organiserName || "Member"}</AppText>
        </View>
        <View style={tr.spotsBadge}><AppText style={tr.spotsText}>{item.memberCount || 1} in</AppText></View>
      </View>
      <InfoLine icon="calendar-outline" strong>{(item.days || []).join(", ")}{item.time ? ` · ${item.time}` : ""}</InfoLine>
      <InfoLine icon="location-outline">{item.place}{item.area ? `, ${item.area}` : ""}</InfoLine>
      {item.activity ? <InfoLine icon="flag-outline">{item.activity}</InfoLine> : null}
      <View style={tr.tagRow}>
        {[item.pace, item.price].filter(Boolean).map((tag) => (
          <View key={tag} style={tr.tag}><AppText style={tr.tagText}>{tag}</AppText></View>
        ))}
      </View>
      {item.notes ? <AppText style={tr.notes}>{item.notes}</AppText> : null}
      {mine ? (
        <View style={tr.ownerBox}>
          <AppText style={tr.ownerTitle}>You organise this group</AppText>
          <AppText style={tr.ownerNames}>{names.length ? names.join(", ") : "Share the group so people can join."}</AppText>
          <View style={tr.actions}>
            <Pressable style={tr.secondaryBtn} onPress={share} accessibilityRole="button">
              <Ionicons name="logo-whatsapp" size={18} color={C.green} />
              <AppText style={tr.secondaryText}>Share</AppText>
            </Pressable>
            <Pressable style={tr.secondaryBtn} disabled={busy} onPress={() => {
              const go = () => run(() => onDelete(item));
              if (Platform.OS === "web") return go();
              Alert.alert("Delete this group?", "Members will no longer see it.", [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: go }]);
            }} accessibilityRole="button">
              <Ionicons name="trash-outline" size={18} color={C.danger} />
              <AppText style={[tr.secondaryText, { color: C.danger }]}>Delete</AppText>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={tr.actions}>
          {joined ? (
            <Pressable style={tr.joinedBtn} disabled={busy} onPress={() => run(() => onSetMembership(item, false))} accessibilityRole="button">
              {busy ? <ActivityIndicator color={C.green} /> : <Ionicons name="checkmark-circle" size={20} color={C.green} />}
              <AppText style={tr.joinedText}>Member · Leave</AppText>
            </Pressable>
          ) : (
            <MotionPressable style={[tr.joinBtn, full && s.buttonDisabled]} disabled={busy || full} onPress={() => (guest ? onNeedAccount() : run(() => onSetMembership(item, true)))} accessibilityRole="button">
              {busy ? <ActivityIndicator color={C.redDark} /> : <Ionicons name="add-circle" size={20} color={C.redDark} />}
              <AppText style={tr.joinText}>{full ? "FULL" : "JOIN GROUP"}</AppText>
            </MotionPressable>
          )}
          <Pressable style={tr.secondaryBtn} onPress={() => (guest ? onNeedAccount() : run(() => onMessage({ ownerId: item.ownerId, name: item.organiserName })))} accessibilityRole="button">
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={C.red} />
            <AppText style={tr.secondaryText}>Message</AppText>
          </Pressable>
          <Pressable style={tr.secondaryBtn} onPress={share} accessibilityRole="button">
            <Ionicons name="logo-whatsapp" size={18} color={C.green} />
            <AppText style={tr.secondaryText}>Share</AppText>
          </Pressable>
        </View>
      )}
      {error ? <AppText style={tr.error}>{error}</AppText> : null}
    </View>
  );
}

const KIND_TEXT = {
  team: { title: "Team sports", sub: "Teams play friendlies and leagues" },
  partner: { title: "Find a partner", sub: "Play one-on-one or doubles at your level" },
  group: { title: "Clubs and groups", sub: "Meet up and train together" },
};
const KIND_VIEWS = {
  team: [["teams", "Teams", "shield-outline"], ["classes", "Classes", "people-outline"], ["coaches", "Coaches", "ribbon-outline"], ["places", "Places", "location-outline"]],
  partner: [["partners", "Partners", "hand-left-outline"], ["classes", "Classes", "people-outline"], ["coaches", "Coaches", "ribbon-outline"], ["places", "Courts", "location-outline"]],
  group: [["groups", "Groups", "people-circle-outline"], ["classes", "Classes", "people-outline"], ["coaches", "Coaches", "ribbon-outline"], ["places", "Places", "location-outline"]],
};

// Sport icons: a 2.7 KB subset of MaterialCommunityIcons (assets/fonts/SportIcons.ttf).
const SportGlyph = createIconSet(
  require("./services/sportGlyphs.json"),
  "SportIcons",
  require("./assets/fonts/SportIcons.ttf"),
);
function SportIcon({ sport, size = 22, color = C.redDark }) {
  return <SportGlyph name={sportInfo(sport).icon} size={size} color={color} />;
}

// The sport the person is using now, and a way to switch it from any header.
const SportContext = createContext({ sport: null, openPicker: null });

function SportPickerScreen({ current, onPick, onClose }) {
  useBackLayer(onClose);
  const { width } = useWindowDimensions();
  const columns = width >= 520 ? 4 : 3;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={sp.top}>
          <View style={sp.topRow}>
            <Image source={require("./assets/grassroots-mark.png")} style={sp.mark} accessibilityLabel="Grassroots" />
            {onClose ? (
              <Pressable onPress={onClose} style={sp.close} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}>
                <Ionicons name="close" size={24} color={C.white} />
              </Pressable>
            ) : null}
          </View>
          <AppText style={sp.title}>What do you play?</AppText>
          <AppText style={sp.sub}>Each sport has its own space. You can switch any time from the top of the screen.</AppText>
        </View>
        {["team", "partner", "group"].map((kind) => (
          <View key={kind} style={sp.group}>
            <AppText style={sp.groupTitle}>{KIND_INFO[kind].title}</AppText>
            <AppText style={sp.groupSub}>{KIND_INFO[kind].sub}</AppText>
            <View style={sp.grid}>
              {SPORTS.filter((item) => item.kind === kind).map((item) => {
                const on = item.key === current;
                return (
                  <MotionPressable
                    key={item.key}
                    onPress={() => onPick(item.key)}
                    style={[sp.tile, { width: `${100 / columns - 2.5}%` }, on && sp.tileOn]}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: on }}
                  >
                    <View style={[sp.iconWrap, on && sp.iconWrapOn]}>
                      <SportIcon sport={item.key} size={30} color={on ? C.redDark : C.red} />
                    </View>
                    <AppText style={sp.tileLabel} numberOfLines={1} maxSize={16}>{item.label}</AppText>
                  </MotionPressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Any country: choose a town, choose a phone country ----
async function locateMe() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted")
    throw new Error("Location is turned off for Grassroots. Type your town instead.");
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const place = await placeAt({ latitude: position.coords.latitude, longitude: position.coords.longitude });
  if (!place) throw new Error("We could not name this place. Type your town instead.");
  return place;
}

function PlaceSearch({ onPick }) {
  const [text, setText] = useState("");
  const [state, setState] = useState("idle");
  const [results, setResults] = useState([]);
  const search = async () => {
    if (text.trim().length < 2) return;
    setState("busy");
    try {
      const found = await searchPlaces(text);
      setResults(found);
      setState("done");
    } catch {
      setResults([]);
      setState("failed");
    }
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={ex.searchRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={search}
          returnKeyType="search"
          style={ex.searchInput}
          placeholder="Town, suburb or village"
          placeholderTextColor={C.muted}
          autoCorrect={false}
          maxLength={80}
          accessibilityLabel="Town, suburb or village"
        />
        <Pressable onPress={search} style={ex.searchBtn} accessibilityRole="button" accessibilityLabel="Search">
          {state === "busy" ? <ActivityIndicator color={C.white} /> : <Ionicons name="search" size={22} color={C.white} />}
        </Pressable>
      </View>
      {results.map((place) => (
        <Pressable key={placeLabel(place)} onPress={() => onPick(place)} style={ex.placeRow} accessibilityRole="button">
          <Ionicons name="location-outline" size={22} color={C.red} />
          <View style={{ flex: 1 }}>
            <AppText style={ex.placeName}>{place.suburb || place.city}</AppText>
            <AppText style={ex.placeSub} numberOfLines={1}>
              {[...new Set([place.suburb && place.city, place.province, place.country].filter(Boolean))].join(", ")}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>
      ))}
      {state === "done" && !results.length ? (
        <AppText style={ex.hint}>No place found. Check the spelling, or try the nearest big town.</AppText>
      ) : null}
      {state === "failed" ? (
        <AppText style={ex.hint}>Search did not work. Check your connection and try again.</AppText>
      ) : null}
      {results.length ? <AppText style={ex.credit}>Places © OpenStreetMap contributors</AppText> : null}
    </View>
  );
}

function PlacePickerScreen({ current, firstTime, onPick, onClose }) {
  useBackLayer(onClose);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const useMyLocation = async () => {
    if (locating) return;
    setLocating(true);
    setError("");
    try {
      onPick(await locateMe());
    } catch (problem) {
      setError(plainError(problem) || "We could not find you. Type your town instead.");
      setLocating(false);
    }
  };
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={sp.top}>
          <View style={sp.topRow}>
            <Image source={require("./assets/grassroots-mark.png")} style={sp.mark} accessibilityLabel="Grassroots" />
            <Pressable onPress={onClose} style={firstTime ? ex.skip : sp.close} accessibilityRole="button" accessibilityLabel={firstTime ? "Skip" : "Close"} hitSlop={8}>
              {firstTime ? <AppText style={ex.skipText}>Skip</AppText> : <Ionicons name="close" size={24} color={C.white} />}
            </Pressable>
          </View>
          <AppText style={sp.title}>Where do you play?</AppText>
          <AppText style={sp.sub}>Any town, any country. We show what is near you.</AppText>
        </View>
        <View style={ex.pickBody}>
          <Pressable onPress={useMyLocation} style={ex.locateBtn} accessibilityRole="button">
            {locating ? <ActivityIndicator color={C.redDark} /> : <Ionicons name="navigate" size={22} color={C.redDark} />}
            <AppText style={ex.locateText}>{locating ? "Finding you…" : "Use my location"}</AppText>
          </Pressable>
          {error ? <AppText style={ex.hint}>{error}</AppText> : null}
          <PlaceSearch onPick={onPick} />
          {current?.guess ? (
            <Pressable onPress={() => onPick(current)} style={ex.placeRow} accessibilityRole="button">
              <Ionicons name="help-circle-outline" size={22} color={C.red} />
              <View style={{ flex: 1 }}>
                <AppText style={ex.placeName}>{current.city}?</AppText>
                <AppText style={ex.placeSub}>{current.country}. Our guess from your device clock.</AppText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.muted} />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CountryPicker({ value, onPick, onClose }) {
  const [text, setText] = useState("");
  const needle = text.trim().toLowerCase();
  const guess = guessPlace()?.iso;
  const first = [...new Set([value, guess].filter(Boolean))];
  const list = needle
    ? COUNTRIES.filter((item) => item.name.toLowerCase().includes(needle) || dialCode(item.iso).includes(needle))
    : [...first.map((iso) => ({ iso, name: countryName(iso) })), ...COUNTRIES.filter((item) => !first.includes(item.iso))];
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <View style={ex.countryTop}>
        <Pressable onPress={onClose} style={ex.linkBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={C.ink} />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          style={ex.searchInput}
          placeholder="Search country"
          placeholderTextColor={C.muted}
          autoCorrect={false}
          accessibilityLabel="Search country"
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(item) => item.iso}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        renderItem={({ item }) => (
          <Pressable onPress={() => onPick(item.iso)} style={ex.countryRow} accessibilityRole="button">
            <AppText style={ex.placeName}>{item.name}</AppText>
            <AppText style={ex.placeSub}>{dialCode(item.iso)}</AppText>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

// ---- Welcome ----
const WELCOME_CARDS = [
  [require("./assets/marketing/grassroots-match.jpg"), "Play teams at your level", "Not the same opponent every weekend."],
  [require("./assets/marketing/grassroots-opportunity.jpg"), "Start a team, or join one", "Agree the day and place, then play."],
  [require("./assets/marketing/grassroots-organisers.jpg"), "Learn with a coach", "Join a group class, or teach your own."],
];

function WelcomeScreen({ wide, onLookAround, onJoin, onOpenPublicRoute }) {
  const { height } = useWindowDimensions();
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.redDark }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={{ backgroundColor: C.cream }} showsVerticalScrollIndicator={false}>
        <View style={[wl.hero, { minHeight: Math.max(560, Math.min(height - 28, 820)) }]}>
          <Image source={require("./assets/grassroots-kickoff.jpg")} style={[wl.photo, wide && wl.photoWide]} resizeMode="cover" accessible={false} />
          <Svg style={wl.shade} width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="welcomeShade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={C.shell} stopOpacity="0.35" />
                <Stop offset="0.22" stopColor={C.shell} stopOpacity="0" />
                <Stop offset="0.42" stopColor={C.shell} stopOpacity="0.1" />
                <Stop offset="0.68" stopColor={C.shell} stopOpacity="0.82" />
                <Stop offset="1" stopColor={C.shell} stopOpacity="0.97" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#welcomeShade)" />
          </Svg>
          <View style={[wl.inner, wide && wl.innerWide]}>
            <View style={wl.bar}>
              <Image source={require("./assets/grassroots-mark.png")} style={wl.mark} accessible={false} />
              <AppText style={wl.brand} maxSize={20}>Grassroots</AppText>
            </View>
            <View style={{ flex: 1 }} />
            <AppText style={[wl.title, wide && wl.titleWide]} maxSize={wide ? 84 : 58}>Find your{"\n"}next game.</AppText>
            <AppText style={wl.sub}>Teams, coaches and places to play near you, wherever you live.</AppText>
            <MotionPressable style={wl.primary} onPress={onLookAround} accessibilityRole="button">
              <AppText style={wl.primaryText}>Look around</AppText>
              <Ionicons name="arrow-forward" size={22} color={C.redDark} />
            </MotionPressable>
            <Pressable style={wl.secondary} onPress={onJoin} accessibilityRole="button">
              <AppText style={wl.secondaryText}>Join or sign in</AppText>
            </Pressable>
          </View>
        </View>
        <View style={[wl.cards, wide && wl.cardsWide]}>
          {WELCOME_CARDS.map(([photo, title, copy]) => (
            <Pressable key={title} style={[wl.card, wide && { flex: 1 }]} onPress={onLookAround} accessibilityRole="button">
              <Image source={photo} style={wl.cardPhoto} resizeMode="cover" accessible={false} />
              <View style={wl.cardBody}>
                <AppText style={wl.cardTitle}>{title}</AppText>
                <AppText style={wl.cardCopy}>{copy}</AppText>
              </View>
            </Pressable>
          ))}
        </View>
        <View style={wl.sports}>
          {SPORTS.map((item) => (
            <View key={item.key} style={wl.sport}>
              <SportIcon sport={item.key} size={20} color={C.redDark} />
              <AppText style={wl.sportText}>{item.label}</AppText>
            </View>
          ))}
        </View>
        <View style={wl.foot}>
          <Pressable onPress={() => onOpenPublicRoute("terms")} style={ex.linkBtn}><AppText style={ex.linkText}>Terms</AppText></Pressable>
          <Pressable onPress={() => onOpenPublicRoute("privacy")} style={ex.linkBtn}><AppText style={ex.linkText}>Privacy</AppText></Pressable>
          <AppText style={ex.credit}>Made by Layback, a branch of Alone</AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Explore: the first page for anyone without a team ----
// The tab bar: a white pill that floats. Where you are, the pill takes the
// colour of your sport and opens up; every other tab keeps its word.
function Dock({ items, tab, onOpen }) {
  const { sport } = useContext(SportContext);
  const reducedMotion = useReducedMotionPreference();
  const [width, setWidth] = useState(0);
  const index = items.findIndex((item) => item[0] === tab);
  const wide = width >= 316; // room for the icon beside the word
  const label = index >= 0 ? items[index][2] || items[index][0] : "";
  const open = wide && index >= 0 ? Math.min(width * 0.36, 58 + label.length * 8.6) : width / items.length;
  const other = index >= 0 ? (width - open) / (items.length - 1) : width / items.length;
  const at = useRef(new Animated.Value(0)).current;
  const started = useRef(false);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (Platform.OS === "web") return undefined;
    const subs = [Keyboard.addListener("keyboardDidShow", () => setTyping(true)), Keyboard.addListener("keyboardDidHide", () => setTyping(false))];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  useEffect(() => {
    if (index < 0 || !width) return;
    if (reducedMotion || !started.current) at.setValue(index * other);
    else Animated.spring(at, { toValue: index * other, speed: 18, bounciness: 5, useNativeDriver: Platform.OS !== "web" }).start();
    started.current = true;
  }, [at, index, other, reducedMotion, width]);
  if (typing) return null;
  return (
    <View nativeID="dock" style={dk.zone}>
      <View style={dk.bar} accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width - 14)}>
        {width && index >= 0 ? <Animated.View style={[dk.pill, { width: open, backgroundColor: sportColor(sport), transform: [{ translateX: at }] }]} /> : null}
        {items.map((item) => {
          const active = item[0] === tab;
          const name = item[2] || item[0];
          return (
            <Pressable key={item[0]} onPress={() => onOpen(item[0])} style={[dk.item, { width: active ? open : other }, active && wide && dk.itemOpen]} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: active }} aria-selected={active}>
              <Ionicons name={active ? item[1].replace("-outline", "") : item[1]} size={23} color={active ? C.white : C.redDark} />
              <AppText maxSize={active && wide ? 16 : 12} numberOfLines={1} style={[dk.text, active && dk.textOn]}>{name}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const dk = StyleSheet.create({
  zone: { backgroundColor: C.cream, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 12 },
  bar: { flexDirection: "row", width: "100%", maxWidth: 560, alignSelf: "center", height: 70, padding: 7, borderRadius: 35, backgroundColor: C.white, shadowColor: C.shell, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  pill: { position: "absolute", left: 7, top: 7, bottom: 7, borderRadius: 28 },
  item: { height: 56, alignItems: "center", justifyContent: "center", gap: 3 },
  itemOpen: { flexDirection: "row", gap: 7 },
  text: { fontSize: 14, color: C.redDark, fontFamily: F.semibold, letterSpacing: -0.2 },
  textOn: { color: C.white, fontFamily: F.black },
});

// Grey rows while a list is on its way: never "empty" when we do not know yet.
function SkeletonRows({ count = 4 }) {
  const reducedMotion = useReducedMotionPreference();
  const glow = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reducedMotion) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 650, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(glow, { toValue: 0.55, duration: 650, useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, reducedMotion]);
  return (
    <Animated.View style={{ opacity: glow }} accessible accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={rk.row}>
          <View style={[sk.block, { width: 30, height: 30, borderRadius: 15 }]} />
          <View style={{ flex: 1, gap: 7 }}>
            <View style={[sk.block, { width: `${62 - i * 7}%` }]} />
            <View style={[sk.block, { width: "34%", height: 9 }]} />
          </View>
          <View style={[sk.block, { width: 30 }]} />
        </View>
      ))}
    </Animated.View>
  );
}
const sk = StyleSheet.create({ block: { height: 13, borderRadius: 7, backgroundColor: "#DDE1EA" } });

// A bottom sheet you can pull down to close.
function PullSheet({ close, children }) {
  useBackLayer(close);
  const y = useRef(new Animated.Value(0)).current;
  const [held, setHeld] = useState(false);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, move) => move.dy > 4,
      onPanResponderGrant: () => setHeld(true),
      onPanResponderMove: (_, move) => y.setValue(Math.max(0, move.dy)),
      onPanResponderRelease: (_, move) => {
        setHeld(false);
        if (move.dy > 110 || move.vy > 0.7) return close();
        Animated.spring(y, { toValue: 0, speed: 20, bounciness: 6, useNativeDriver: false }).start();
      },
      onPanResponderTerminate: () => {
        setHeld(false);
        Animated.spring(y, { toValue: 0, useNativeDriver: false }).start();
      },
    }),
  ).current;
  return (
    <Animated.View style={[ex.sheet, { transform: [{ translateY: y }] }]}>
      <View {...pan.panHandlers} style={ex.grab} accessible={false}><View style={ex.grabBar} /></View>
      <View style={{ flexShrink: 1, pointerEvents: held ? "none" : "auto", userSelect: held ? "none" : "auto" }}>{children}</View>
    </Animated.View>
  );
}

// One week at a time, days as big round buttons.
function WeekPicker({ value, onChange, weeks = 5 }) {
  const today = nextDays(1)[0];
  const monday = (key) => {
    const date = new Date(`${key}T12:00:00`);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return date;
  };
  const first = monday(today);
  const [week, setWeek] = useState(() => Math.max(0, Math.round((monday(value) - first) / 6048e5)));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(first);
    date.setDate(date.getDate() + week * 7 + i);
    return { key: dayKey(date), number: date.getDate(), name: WEEK_DAYS[i] };
  });
  const title = week === 0 ? "This week" : week === 1 ? "Next week" : `${dateForMessage(days[0].key).split(" ").slice(1).join(" ")} to ${dateForMessage(days[6].key).split(" ").slice(1).join(" ")}`;
  const arrow = (icon, label, step, off) => (
    <Pressable onPress={() => setWeek((current) => current + step)} disabled={off} style={[ex.weekArrow, off && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={C.redDark} />
    </Pressable>
  );
  return (
    <View style={ex.week}>
      <View style={ex.weekTop}>
        <View style={{ flex: 1 }}>
          <AppText style={ex.placeName}>{title}</AppText>
          <AppText style={ex.placeSub}>{dayLabel(value)}</AppText>
        </View>
        {arrow("arrow-back", "Week before", -1, week === 0)}
        {arrow("arrow-forward", "Week after", 1, week >= weeks - 1)}
      </View>
      <View style={ex.weekDays}>
        {days.map((day) => {
          const past = day.key < today;
          const on = day.key === value;
          return (
            <Pressable key={day.key} disabled={past} onPress={() => onChange(day.key)} style={ex.weekDay} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: past }} accessibilityLabel={dateForMessage(day.key)}>
              <AppText style={[ex.weekName, past && { opacity: 0.4 }]} maxSize={14}>{day.name}</AppText>
              <View style={[ex.weekDot, on && ex.weekDotOn, past && { opacity: 0.35 }]}>
                <AppText style={[ex.weekNumber, on && { color: C.white }]} maxSize={17}>{day.number}</AppText>
              </View>
              <View style={[ex.weekToday, day.key !== today && { opacity: 0 }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ---- Rankings: open to everyone, with or without a role ----
const pointsOrder = (first, second) => {
  const a = first.stats;
  const b = second.stats;
  const n = (value) => Number(value || 0);
  return (
    n(b.points) - n(a.points) ||
    n(b.goalsFor) - n(b.goalsAgainst) - (n(a.goalsFor) - n(a.goalsAgainst)) ||
    n(b.goalsFor) - n(a.goalsFor) ||
    n(b.matches) - n(a.matches) ||
    String(first.team.name).localeCompare(String(second.team.name))
  );
};
const rankTeams = (teams, statsOf) =>
  teams.map((team) => ({ team, stats: statsOf(team) || {} })).sort(pointsOrder);
const inTown = (area, place) => Boolean(place) && prioritizeByLocation([{ area }], placeLabel(place)).length > 0;
const inCountry = (item, place) => {
  const country = String(item.location?.country || String(item.area || "").split(",").pop() || "").trim().toLowerCase();
  return country === String(place?.country || "").toLowerCase();
};
const MEDALS = ["#E5B611", "#B9C0CC", "#C98B52"];

function RankRow({ position, team, stats = {}, mine, onPress }) {
  const n = (value) => Number(value || 0);
  const gap = n(stats.goalsFor) - n(stats.goalsAgainst);
  const medal = n(stats.matches) ? MEDALS[position - 1] : null;
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[rk.row, mine && rk.rowMine]} accessibilityRole="button" accessibilityLabel={`${position}. ${team.name}, ${n(stats.points)} points`}>
      <View style={[rk.pos, medal && { backgroundColor: medal }]}><AppText style={rk.posText} maxSize={16}>{position}</AppText></View>
      <CrestPreview shape={team.crest?.shape || 0} color={team.crest?.color || C.red} label={team.crest?.label || initials(team.name)} small />
      <View style={{ flex: 1 }}>
        <AppText style={rk.name} numberOfLines={2}>{team.name}</AppText>
        <AppText style={rk.sub} numberOfLines={1}>{mine ? "Your team" : String(team.area || "").split(",")[0]}</AppText>
      </View>
      <AppText style={rk.cell} maxSize={16}>{n(stats.matches)}</AppText>
      <AppText style={[rk.cell, Math.abs(gap) > 99 && { fontSize: 13, letterSpacing: -0.4 }]} maxSize={Math.abs(gap) > 99 ? 13 : 16} numberOfLines={1}>{gap > 0 ? `+${gap}` : gap}</AppText>
      <AppText style={rk.points} maxSize={18}>{n(stats.points)}</AppText>
    </Pressable>
  );
}

const RankHead = () => (
  <View style={rk.head}>
    <AppText style={[rk.headText, { flex: 1 }]} maxSize={15}>Team</AppText>
    <AppText style={[rk.headText, rk.headCell]} maxSize={15}>Pl</AppText>
    <AppText style={[rk.headText, rk.headCell]} maxSize={15}>GD</AppText>
    <AppText style={[rk.headText, rk.headCell]} maxSize={15}>Pts</AppText>
  </View>
);

// A free place on the table. Nothing is made up: it says it is empty.
const OpenRow = ({ position, onPress }) => (
  <Pressable onPress={onPress} style={rk.row} accessibilityRole="button" accessibilityLabel={`Place ${position} is open. Start a team`}>
    <View style={[rk.pos, rk.posOpen]}><AppText style={rk.posText} maxSize={16}>{position}</AppText></View>
    <AppText style={rk.open}>Open place</AppText>
    <Ionicons name="add" size={22} color={C.red} />
  </Pressable>
);

// Top of the table on every team sport's Home.
function RankingsPreview({ teams = [], team, leagues = [] }) {
  const { place, sport, go, startTeam, listsReady } = useContext(SportContext);
  const known = place && !place.guess;
  const waiting = !listsReady && !teams.length;
  const local = known ? teams.filter((item) => inTown(item.area, place)) : [];
  const pool = local.length ? local : teams;
  const table = rankTeams(pool, (item) => item.stats);
  const shown = table.slice(0, 3);
  const mine = team ? table.findIndex((entry) => entry.team.id === team.id) : -1;
  const label = sportInfo(sport || DEFAULT_SPORT).label;
  return (
    <View style={my.section}>
      <NearTitle what="Best teams" onAll={() => go?.("Rankings")} />
      <View style={rk.card}>
        <RankHead />
        {shown.map((entry, index) => (
          <RankRow key={entry.team.id} position={index + 1} team={entry.team} stats={entry.stats} mine={entry.team.id === team?.id} onPress={() => go?.("Rankings")} />
        ))}
        {mine > 2 ? <RankRow position={mine + 1} team={table[mine].team} stats={table[mine].stats} mine onPress={() => go?.("Rankings")} /> : null}
        {waiting ? <SkeletonRows count={3} /> : Array.from({ length: Math.max(0, 3 - shown.length) }, (_, i) => (
          <OpenRow key={`open-${i}`} position={shown.length + i + 1} onPress={startTeam} />
        ))}
      </View>
    </View>
  );
}

const PLAYER_BOARDS = [["Goals", "goals"], ["Assists", "assists"], ["Matches", "appearances"]];

function RankingsScreen({ start, team, teams = [], leagues = [], matches = [], publicProfiles = [], currentUid, guest, onNeedAccount, onJoinLeague, onCreateLeague, notifications = [] }) {
  const { place, openPlace, sport, startTeam, listsReady } = useContext(SportContext);
  const known = Boolean(place && !place.guess);
  const [view, setView] = useState(start || "Teams");
  const [board, setBoard] = useState("goals");
  const [teamOpen, setTeamOpen] = useState(null);
  const [leagueOpen, setLeagueOpen] = useState(null);
  const [manage, setManage] = useState(null);
  const townTeams = known ? teams.filter((item) => inTown(item.area, place)) : [];
  const countryTeams = known ? teams.filter((item) => inCountry(item, place)) : [];
  const [scope, setScope] = useState(known && (townTeams.length || !teams.length) ? "town" : "all");
  const info = sportInfo(sport || DEFAULT_SPORT);
  const everyTeam = [...new Map([...teams, team].filter(Boolean).map((item) => [item.id, item])).values()];
  const pool = !known || scope === "all" ? everyTeam : scope === "town" ? townTeams : countryTeams;
  const table = rankTeams(pool, (item) => item.stats);

  if (manage === "Create League")
    return <CreateLeagueScreen close={() => setManage(null)} onCreateLeague={onCreateLeague} publicProfiles={publicProfiles} team={team} />;
  if (manage === "Leagues")
    return (
      <MoreDetail section="Leagues" close={() => setManage(null)} navigate={setManage} role="Coach" team={team} publicProfiles={publicProfiles} leagues={leagues} onJoinLeague={onJoinLeague} currentUid={currentUid} teams={everyTeam} matches={matches} />
    );
  if (teamOpen)
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setTeamOpen(null)} accessibilityRole="button" accessibilityLabel="Back to rankings" hitSlop={12}><Ionicons name="arrow-back" size={25} color={C.ink} /></Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>{teamOpen.name}</AppText>
            <AppText style={s.headerSub}>{teamOpen.area}</AppText>
          </View>
        </View>
        <View style={[ex.page, { paddingHorizontal: 16 }]}><PublicTeamStatsProfile team={teamOpen} matches={matches} leagues={leagues} period="All time" /></View>
      </ScrollView>
    );
  if (leagueOpen) {
    const joined = everyTeam.filter((item) => leagueOpen.teamIds?.includes(item.id));
    const played = competitionStandings(joined, matches.filter((match) => match.competitionId === leagueOpen.id));
    const live = played.some((entry) => entry.played);
    const rows = live
      ? played.map((entry) => ({ team: entry.team, stats: { ...entry, matches: entry.played } }))
      : rankTeams(joined, (item) => item.statsByCompetition?.[`competition_${leagueOpen.id}`]);
    const full = joined.length >= Number(leagueOpen.maxTeams || Infinity);
    const inIt = team && leagueOpen.teamIds?.includes(team.id);
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={s.subHeader}>
          <Pressable onPress={() => setLeagueOpen(null)} accessibilityRole="button" accessibilityLabel="Back to leagues" hitSlop={12}><Ionicons name="arrow-back" size={25} color={C.ink} /></Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText style={s.headerTitle}>{leagueOpen.name}</AppText>
            <AppText style={s.headerSub}>{leagueOpen.competitionType || "Round robin"}</AppText>
          </View>
        </View>
        <View style={[ex.page, ex.section]}>
          <View style={rk.card}>
            <RankHead />
            {rows.map((entry, index) => <RankRow key={entry.team.id} position={index + 1} team={entry.team} stats={entry.stats} mine={entry.team.id === team?.id} onPress={() => setTeamOpen(entry.team)} />)}
            {!rows.length ? <AppText style={[ex.hint, { padding: 16 }]}>No teams have joined yet.</AppText> : null}
          </View>
          <AppText style={ex.hint}>{joined.length} of {leagueOpen.maxTeams || "any number of"} teams{leagueOpen.joiningFee ? ` · $${leagueOpen.joiningFee} to join` : ""}</AppText>
          {inIt ? null : full ? <AppText style={ex.hint}>This league is full.</AppText> : (
            <MotionPressable style={ex.bigBtn} onPress={() => (guest ? onNeedAccount() : team ? setManage("Leagues") : startTeam())} accessibilityRole="button">
              <AppText style={ex.bigBtnText}>{team ? "Join this league" : "Start a team to join"}</AppText>
            </MotionPressable>
          )}
        </View>
      </ScrollView>
    );
  }
  const chips = (options, value, onChange) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ex.bleed} contentContainerStyle={ex.sportsRow}>
      {options.map(([key, label]) => (
        <Pressable key={key} onPress={() => onChange(key)} style={[ex.chip, value === key && ex.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: value === key }}>
          <AppText style={[ex.chipText, value === key && ex.chipTextOn]} maxSize={17}>{label}</AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
  const scopes = known ? chips([["town", place.city], ["country", place.country], ["all", "Everywhere"]], scope, setScope) : (
    <Pressable onPress={openPlace} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>Set your town to see local rankings</AppText></Pressable>
  );
  const players = publicProfiles
    .filter((profile) => profile.role === "Player" && (!known || scope === "all" || (scope === "town" ? inTown(profile.area, place) : inCountry(profile, place))))
    .map((profile) => ({ profile, value: Number(playerStatsForPeriod(profile, "All time")[board] || 0) }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 50);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
      <BrandHeader title="RANKINGS" notificationCount={notifications.filter((item) => !item.read).length} />
      <View style={ex.page}>
        <View style={ex.modes} accessibilityRole="tablist">
          {["Teams", "Players", "Leagues"].map((name) => (
            <Pressable key={name} onPress={() => setView(name)} style={[ex.mode, view === name && ex.modeOn]} accessibilityRole="tab" accessibilityState={{ selected: view === name }}>
              <AppText style={[ex.modeText, view === name && ex.modeTextOn]} maxSize={17}>{name}</AppText>
            </Pressable>
          ))}
        </View>
        <View style={ex.section}>
          {view === "Teams" ? (
            <>
              {scopes}
              <View style={rk.card}>
                <RankHead />
                {table.map((entry, index) => <RankRow key={entry.team.id} position={index + 1} team={entry.team} stats={entry.stats} mine={entry.team.id === team?.id} onPress={() => setTeamOpen(entry.team)} />)}
                {!listsReady && !teams.length ? <SkeletonRows count={5} /> : Array.from({ length: Math.max(0, 5 - table.length) }, (_, i) => <OpenRow key={`open-${i}`} position={table.length + i + 1} onPress={startTeam} />)}
              </View>
              <AppText style={ex.hint}>Win 3 points. Draw 1. Both teams must confirm the score.</AppText>
              {!team ? (
                <MotionPressable style={ex.bigBtn} onPress={startTeam} accessibilityRole="button"><AppText style={ex.bigBtnText}>Get your team on the table</AppText></MotionPressable>
              ) : null}
            </>
          ) : view === "Players" ? (
            <>
              {scopes}
              {chips(PLAYER_BOARDS.map(([label, key]) => [key, label]), board, setBoard)}
              <View style={rk.card}>
                {players.map(({ profile, value }, index) => (
                  <View key={profile.id} style={rk.row}>
                    <View style={[rk.pos, MEDALS[index] && { backgroundColor: MEDALS[index] }]}><AppText style={rk.posText} maxSize={16}>{index + 1}</AppText></View>
                    <View style={{ flex: 1 }}>
                      <AppText style={rk.name} numberOfLines={1}>{profile.displayName || profile.name || "Player"}</AppText>
                      <AppText style={rk.sub} numberOfLines={1}>{String(profile.area || "").split(",")[0]}</AppText>
                    </View>
                    <AppText style={rk.points} maxSize={18}>{value}</AppText>
                  </View>
                ))}
                {!players.length ? <AppText style={[ex.hint, { padding: 16 }]}>Nobody has {board === "appearances" ? "a confirmed match" : `any ${board}`} here yet. The first name goes to the top.</AppText> : null}
              </View>
            </>
          ) : (
            <>
              {leagues.map((league) => {
                const count = new Set(league.teamIds || []).size;
                return (
                  <Pressable key={league.id} style={ex.placeRow} onPress={() => setLeagueOpen(league)} accessibilityRole="button">
                    <View style={ex.pin}><Ionicons name="trophy-outline" size={20} color={C.redDark} /></View>
                    <View style={{ flex: 1 }}>
                      <AppText style={ex.placeName} numberOfLines={2}>{league.name}</AppText>
                      <AppText style={ex.placeSub}>{count}{league.maxTeams ? ` of ${league.maxTeams}` : ""} teams{league.joiningFee ? ` · $${league.joiningFee}` : " · Free"}</AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={C.muted} />
                  </Pressable>
                );
              })}
              {!leagues.length ? <AppText style={ex.hint}>No {info.label.toLowerCase()} leagues yet. Start the first one and invite teams.</AppText> : null}
              <MotionPressable style={ex.bigBtn} onPress={() => (guest ? onNeedAccount() : setManage("Create League"))} accessibilityRole="button">
                <Ionicons name="add" size={22} color={C.redDark} />
                <AppText style={ex.bigBtnText}>Start a league or tournament</AppText>
              </MotionPressable>
            </>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const rk = StyleSheet.create({
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  card: { borderRadius: 18, overflow: "hidden", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, minHeight: 38, backgroundColor: C.redDark },
  headText: { color: C.white, fontSize: 14, fontFamily: F.bold },
  headCell: { width: 34, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 62, paddingHorizontal: 11, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#EDE9DE" },
  rowMine: { backgroundColor: "#FFF1EC", borderLeftWidth: 5, borderLeftColor: C.you, paddingLeft: 6 },
  pos: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FB" },
  posOpen: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: C.line, borderStyle: "dashed" },
  posText: { fontSize: 15, fontFamily: F.black, color: C.redDark },
  name: { fontSize: 15, lineHeight: 19, fontFamily: F.bold, color: C.ink },
  sub: { fontSize: 14, fontFamily: F.medium, color: C.muted },
  cell: { fontVariant: ["tabular-nums"], width: 34, textAlign: "center", fontSize: 15, fontFamily: F.medium, color: C.muted },
  points: { fontVariant: ["tabular-nums"], minWidth: 32, textAlign: "center", fontSize: 18, fontFamily: F.black, color: C.redDark },
  open: { flex: 1, fontSize: 16, fontFamily: F.medium, color: C.muted },
});

const MODES = [
  ["Player", "Play"],
  ["Coach", "Run a team"],
  ["Referee", "Referee"],
];

const MODE_NOW = { Player: "You are here as a player.", Coach: "You are here to run a team.", Referee: "You are here as a referee." };
function ModeSwitch() {
  const { changeMode, leaveMode, mode, sport } = useContext(SportContext);
  if (!changeMode || sportInfo(sport).kind !== "team") return null;
  return (
    <View>
      <AppText style={[my.title, { marginHorizontal: 16, marginTop: 24, marginBottom: 10 }]}>I am here to</AppText>
      <View style={ex.modes} accessibilityRole="tablist">
        {MODES.map(([role, label]) => {
          const on = role === mode;
          return (
            <Pressable
              key={role}
              onPress={() => (on ? leaveMode() : changeMode(role))}
              style={[ex.mode, on && ex.modeOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <AppText style={[ex.modeText, on && ex.modeTextOn]} maxSize={17} numberOfLines={1}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
      {mode ? (
        <View style={ex.modeLine}>
          <AppText style={ex.placeSub}>{MODE_NOW[mode]}</AppText>
          <Pressable onPress={leaveMode} style={ex.modeLeave} accessibilityRole="button">
            <Ionicons name="close-circle" size={18} color={C.red} />
            <AppText style={ex.linkText}>Leave role</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function SwitchRows() {
  const { sport, openPicker, place, openPlace } = useContext(SportContext);
  if (!openPicker) return null;
  return (
    <View style={ex.switchRows}>
      <Pressable onPress={openPicker} style={ex.placeRow} accessibilityRole="button">
        <SportIcon sport={sport} size={22} color={C.red} />
        <View style={{ flex: 1 }}>
          <AppText style={ex.placeName}>{sportInfo(sport).label}</AppText>
          <AppText style={ex.placeSub}>Change sport</AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.muted} />
      </Pressable>
      <Pressable onPress={openPlace} style={ex.placeRow} accessibilityRole="button">
        <Ionicons name="location-outline" size={22} color={C.red} />
        <View style={{ flex: 1 }}>
          <AppText style={ex.placeName}>{place?.guess || !place ? "Set your town" : place.suburb || place.city}</AppText>
          <AppText style={ex.placeSub}>{place && !place.guess ? "Change town" : "See what is near you"}</AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.muted} />
      </Pressable>
    </View>
  );
}

const openInMaps = (item) =>
  Linking.openURL(
    Number.isFinite(item.latitude)
      ? `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([item.name || item.place, item.area, item.city].filter(Boolean).join(", "))}`,
  ).catch(() => {});

// One place: where it is, how to book it, and a game there in one tap.
function PlaceSheet({ item, close }) {
  const { makeGame, place, sport } = useContext(SportContext);
  if (!item) return null;
  const phone = item.phone ? normalizePhone(item.phone, place?.iso || "ZW") : "";
  const pinned = Number.isFinite(item.latitude);
  const ask = `Hello, I would like to play ${sportInfo(sport).label.toLowerCase()} at ${item.name}. Which times are free, and what does it cost?`;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Pressable style={ex.sheetShade} onPress={close} accessibilityLabel="Close" />
      <PullSheet close={close}>
        <ScrollView contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false}>
          <View style={ex.sheetTop}>
            <View style={{ flex: 1 }}>
              <AppText style={ex.sheetTitle}>{item.name}</AppText>
              <AppText style={ex.placeSub}>{[item.area, Number.isFinite(item.distanceKm) ? `${item.distanceKm} km` : ""].filter(Boolean).join(" · ")}</AppText>
            </View>
            <Pressable onPress={close} style={ex.sheetClose} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={C.ink} />
            </Pressable>
          </View>
          {item.note ? <AppText style={ex.hint}>{item.note}</AppText> : null}
          {item.fee ? <AppText style={ex.hint}>Cost: {item.fee}</AppText> : null}
          {pinned ? <PlaceMap latitude={item.latitude} longitude={item.longitude} /> : null}
          <MotionPressable
            style={ex.bigBtn}
            onPress={() => {
              close();
              makeGame?.(item);
            }}
            accessibilityRole="button"
          >
            <Ionicons name="flash" size={20} color={C.redDark} />
            <AppText style={ex.bigBtnText}>Make a game here</AppText>
          </MotionPressable>
          <View style={ex.sheetActions}>
            {phone ? (
              <>
                <Pressable style={ex.smallBtn} onPress={() => Linking.openURL(`tel:${phone}`).catch(() => {})} accessibilityRole="button">
                  <Ionicons name="call-outline" size={20} color={C.redDark} />
                  <AppText style={ex.smallBtnText}>Call</AppText>
                </Pressable>
                <Pressable style={ex.smallBtn} onPress={() => Linking.openURL(`https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(ask)}`).catch(() => {})} accessibilityRole="button">
                  <Ionicons name="logo-whatsapp" size={20} color={C.green} />
                  <AppText style={ex.smallBtnText}>WhatsApp</AppText>
                </Pressable>
              </>
            ) : null}
            <Pressable style={ex.smallBtn} onPress={() => openInMaps(item)} accessibilityRole="button">
              <Ionicons name="navigate-outline" size={20} color={C.redDark} />
              <AppText style={ex.smallBtnText}>Directions</AppText>
            </Pressable>
          </View>
          {!phone ? <AppText style={ex.credit}>No phone number yet. Ask at the ground before you play.</AppText> : null}
        </ScrollView>
      </PullSheet>
      </View>
    </Modal>
  );
}

// Every place for this sport: added by people here first, then places that
// take bookings, then the map.
function usePlacesToPlay() {
  const { place, sport, grounds = [] } = useContext(SportContext);
  const [spots, setSpots] = useState([]);
  const [state, setState] = useState("idle");
  const [attempt, setAttempt] = useState(0);
  const known = Boolean(place && !place.guess && Number.isFinite(place.latitude));
  useEffect(() => {
    if (!known) return undefined;
    let active = true;
    setState("busy");
    setSpots([]);
    loadSpots(place, (part) => active && setSpots(part))
      .then((items) => {
        if (!active) return;
        setSpots(items);
        setState("done");
      })
      .catch(() => active && setState("failed"));
    return () => {
      active = false;
    };
  }, [known, place?.latitude, place?.longitude, attempt]);
  const key = sport || DEFAULT_SPORT;
  const far = (item) => (Number.isFinite(item.latitude) ? Math.round(kmBetween(place, item) * 10) / 10 : undefined);
  const town = known ? place.city.toLowerCase() : "";
  const added = known
    ? grounds
        .filter((item) => (item.sports?.length ? item.sports : ["football"]).includes(key) && String(item.area || "").toLowerCase().includes(town))
        .map((item) => ({ ...item, note: item.landmark ? `Near ${item.landmark}` : "", distanceKm: far(item), added: true }))
    : [];
  const bookable = known
    ? BOOKABLE_PLACES.filter((item) => item.iso === place.iso && item.city === place.city && item.sports.includes(key))
        .map((item) => ({ ...item, distanceKm: far(item) }))
        .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    : [];
  const listed = [...added, ...bookable];
  const mapped = known
    ? spotsForSport(spots, key, place).filter(
        (spot) => !listed.some((item) => item.name.toLowerCase() === spot.name.toLowerCase() || (Number.isFinite(item.latitude) && kmBetween(item, spot) < 0.25)),
      )
    : [];
  return { known, state, items: [...listed, ...mapped], retry: () => setAttempt((count) => count + 1) };
}

function SportWait() {
  const { sport } = useContext(SportContext);
  return <SportLoader sport={sport || DEFAULT_SPORT} style={{ marginVertical: 10 }} />;
}

function PlacesToPlay() {
  const { place, openPlace, sport, addPlace } = useContext(SportContext);
  const { known, state, items, retry } = usePlacesToPlay();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null);
  const info = sportInfo(sport || DEFAULT_SPORT);
  return (
    <View style={ex.section}>
      <AppText style={ex.sectionTitle}>{known ? `Where to play ${info.label.toLowerCase()} in ${place.city}` : "Where to play"}</AppText>
      {!known ? (
        <Pressable onPress={openPlace} style={ex.placeRow} accessibilityRole="button">
          <Ionicons name="location-outline" size={22} color={C.red} />
          <View style={{ flex: 1 }}>
            <AppText style={ex.placeName}>Set your town</AppText>
            <AppText style={ex.placeSub}>See pitches and courts near you</AppText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>
      ) : null}
      {items.slice(0, all ? 40 : 4).map((item) => (
        <Pressable key={item.id} onPress={() => setOpen(item)} style={ex.placeRow} accessibilityRole="button" accessibilityLabel={`${item.name}${item.phone ? ", has a phone number" : ""}`}>
          <View style={ex.pin}><SportIcon sport={info.key} size={20} color={C.redDark} /></View>
          <View style={{ flex: 1 }}>
            <AppText style={ex.placeName} numberOfLines={2}>{item.name}</AppText>
            <AppText style={ex.placeSub} numberOfLines={1}>{[Number.isFinite(item.distanceKm) ? `${item.distanceKm} km` : "", item.area].filter(Boolean).join(" · ")}</AppText>
          </View>
          {item.phone ? <View style={ex.bookTag}><Ionicons name="call" size={14} color={C.redDark} /><AppText style={ex.bookTagText} maxSize={15}>Call</AppText></View> : <Ionicons name="chevron-forward" size={20} color={C.muted} />}
        </Pressable>
      ))}
      {known && state === "busy" && items.length < 4 ? <SportWait /> : null}
      {known && state === "failed" ? (
        <Pressable onPress={retry} style={ex.linkBtn} accessibilityRole="button">
          <AppText style={ex.linkText}>The map did not load. Try again</AppText>
        </Pressable>
      ) : null}
      {known && state === "done" && !items.length ? <AppText style={ex.hint}>None on the map yet. Add the one you use.</AppText> : null}
      <View style={ex.linksRow}>
        {items.length > 4 ? (
          <Pressable onPress={() => setAll((value) => !value)} style={ex.linkBtn} accessibilityRole="button">
            <AppText style={ex.linkText}>{all ? "Show fewer" : `See all ${items.length}`}</AppText>
          </Pressable>
        ) : null}
        {addPlace ? (
          <Pressable onPress={addPlace} style={ex.linkBtn} accessibilityRole="button">
            <AppText style={ex.linkText}>Add a place, or list yours</AppText>
          </Pressable>
        ) : null}
      </View>
      {known ? <AppText style={ex.credit}>Map © OpenStreetMap contributors</AppText> : null}
      <PlaceSheet item={open} close={() => setOpen(null)} />
    </View>
  );
}

// ---- Make a game: three taps, then WhatsApp ----
const GAME_TIMES = Array.from({ length: 33 }, (_, i) => `${String(5 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const GAME_PLAYERS = {
  football: [10, 14, 22], netball: [10, 14], cricket: [12, 22], rugby: [14, 30], hockey: [12, 22], basketball: [6, 10], volleyball: [8, 12], tennis: [2, 4],
};
const gameMessage = (game, link) => {
  const info = sportInfo(game.sport);
  return [
    `${info.emoji} ${info.label}: ${dateForMessage(game.date)}, ${game.time}`,
    `📍 ${[game.place, game.area].filter(Boolean).join(", ")}`,
    game.players ? `👥 We need ${game.players} players` : null,
    `Are you in? Map and details: ${link}`,
  ].filter(Boolean).join("\n");
};

function GameMaker({ sport, start, close }) {
  useBackLayer(close);
  const { me } = useContext(SportContext);
  const { known, items } = usePlacesToPlay();
  const info = sportInfo(sport);
  const days = nextDays(10);
  const soon = new Date().getHours() < 15;
  const [spot, setSpot] = useState(start || null);
  const [typed, setTyped] = useState("");
  const [date, setDate] = useState(days[soon ? 0 : 1]);
  const [time, setTime] = useState("16:00");
  const [players, setPlayers] = useState(0);
  const [copied, setCopied] = useState(false);
  const timeStrip = useRef(null);
  const name = typed.trim() || spot?.name || "";
  const game = {
    sport, date, time, players, place: name,
    area: typed.trim() ? "" : spot?.area || "",
    ...(!typed.trim() && Number.isFinite(spot?.latitude) ? { latitude: spot.latitude, longitude: spot.longitude } : {}),
  };
  const late = isPast(game) || new Date(`${date}T${time}:00`) < new Date();
  const ready = Boolean(name) && !late;
  const link = ready ? gameLink(game) : "";
  const choices = [...(start ? [start] : []), ...items.filter((item) => item.id !== start?.id)].slice(0, 12);
  const chip = (key, label, on, press) => (
    <Pressable key={key} onPress={press} style={[ex.chip, on && ex.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
      <AppText style={[ex.chipText, on && ex.chipTextOn]} numberOfLines={1} maxSize={17}>{label}</AppText>
    </Pressable>
  );
  const strip = (children, props) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ex.bleed} contentContainerStyle={ex.sportsRow} {...props}>{children}</ScrollView>
  );
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <View style={ex.countryTop}>
        <Pressable onPress={close} style={ex.linkBtn} accessibilityRole="button" accessibilityLabel="Back"><Ionicons name="arrow-back" size={25} color={C.ink} /></Pressable>
        <SportIcon sport={sport} size={24} color={C.redDark} />
        <AppText style={ex.sheetTitle}>Make a {info.label.toLowerCase()} game</AppText>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ex.gameForm}>
        <AppText style={ex.askTitle}>Where?</AppText>
        {known && choices.length ? strip(choices.map((item) => chip(item.id, item.named === false && item.area ? `${item.name}, ${item.area}` : item.name, !typed.trim() && spot?.id === item.id, () => { setSpot(item); setTyped(""); }))) : null}
        <TextInput value={typed} onChangeText={setTyped} style={[ex.searchInput, { flex: 0 }]} placeholder={choices.length ? "Or type a place" : "Type the place"} placeholderTextColor={C.muted} maxLength={80} accessibilityLabel="Place" />
        <AppText style={ex.askTitle}>Which day?</AppText>
        <WeekPicker value={date} onChange={setDate} />
        <AppText style={ex.askTitle}>What time?</AppText>
        {strip(GAME_TIMES.map((item) => chip(item, item, item === time, () => setTime(item))), { ref: timeStrip, onContentSizeChange: (w) => timeStrip.current?.scrollTo?.({ x: (w * GAME_TIMES.indexOf(time)) / GAME_TIMES.length - 90, animated: false }) })}
        <AppText style={ex.askTitle}>How many players?</AppText>
        {strip([0, ...(GAME_PLAYERS[sport] || [5, 10, 20])].map((item) => chip(item, item ? String(item) : "Anyone", item === players, () => setPlayers(item))))}
        {late ? <AppText style={ex.hint}>That time has passed. Pick a later one.</AppText> : null}
      </ScrollView>
      <View style={ex.gameFoot}>
        <AppText style={ex.gameSum} numberOfLines={2}>{name ? `${name} · ${dayLabel(date, true)} ${time}` : "Choose a place to start"}</AppText>
        <MotionPressable
          disabled={!ready}
          style={[ex.waBtn, !ready && s.buttonDisabled]}
          onPress={() => {
            me?.plan(game);
            Linking.openURL(`https://wa.me/?text=${encodeURIComponent(gameMessage(game, link))}`).catch(() => {});
            close();
            toast("Sent. It is on your Home too.");
          }}
          accessibilityRole="button"
        >
          <Ionicons name="logo-whatsapp" size={22} color={C.white} />
          <AppText style={ex.waText}>Send to WhatsApp</AppText>
        </MotionPressable>
        <Pressable
          disabled={!ready}
          style={[ex.copyBtn, !ready && s.buttonDisabled]}
          onPress={async () => {
            me?.plan(game);
            await Clipboard.setStringAsync(gameMessage(game, link));
            setCopied(true);
          }}
          accessibilityRole="button"
        >
          <AppText style={ex.linkText}>{copied ? "Copied" : "Copy the message"}</AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// What a friend sees when they open the link. No account, no waiting.
function GameInvite({ game, onExplore, onYes }) {
  const info = sportInfo(game.sport);
  const over = isPast(game);
  const reply = `✅ I'm in! ${info.label}, ${dateForMessage(game.date)} ${game.time} at ${game.place}.`;
  const row = (icon, title, sub) => (
    <View style={ex.inviteRow}>
      <View style={ex.pin}><Ionicons name={icon} size={20} color={C.redDark} /></View>
      <View style={{ flex: 1 }}>
        <AppText style={ex.inviteMain}>{title}</AppText>
        {sub ? <AppText style={ex.placeSub}>{sub}</AppText> : null}
      </View>
    </View>
  );
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.redDark }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView style={{ backgroundColor: C.cream }} contentContainerStyle={{ paddingBottom: 36 }}>
        <View style={[sp.top, { alignItems: "center" }]}>
          <View style={ex.inviteBall}><SportIcon sport={game.sport} size={52} color={C.redDark} /></View>
          <AppText style={[sp.title, { textAlign: "center" }]}>{over ? "This game has been played" : `You are invited to play ${info.label.toLowerCase()}`}</AppText>
        </View>
        <View style={[ex.page, ex.inviteBody]}>
          {row("calendar-outline", dayLabel(game.date), game.time)}
          {row("location-outline", game.place, game.area)}
          {game.players ? row("people-outline", `${game.players} players needed`) : null}
          {Number.isFinite(game.latitude) ? <PlaceMap latitude={game.latitude} longitude={game.longitude} /> : null}
          {!over ? (
            <MotionPressable style={ex.waBtn} onPress={() => {
              onYes?.(game);
              Linking.openURL(`https://wa.me/?text=${encodeURIComponent(reply)}`).catch(() => {});
            }} accessibilityRole="button">
              <Ionicons name="logo-whatsapp" size={22} color={C.white} />
              <AppText style={ex.waText}>I'm in</AppText>
            </MotionPressable>
          ) : null}
          <View style={ex.sheetActions}>
            <Pressable style={ex.smallBtn} onPress={() => openInMaps(game)} accessibilityRole="button">
              <Ionicons name="navigate-outline" size={20} color={C.redDark} />
              <AppText style={ex.smallBtnText}>Directions</AppText>
            </Pressable>
            {!over ? (
              <Pressable style={ex.smallBtn} onPress={() => Linking.openURL(calendarLink(game, info.label)).catch(() => {})} accessibilityRole="button">
                <Ionicons name="calendar-outline" size={20} color={C.redDark} />
                <AppText style={ex.smallBtnText}>Calendar</AppText>
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={onExplore} style={ex.copyBtn} accessibilityRole="button">
            <AppText style={ex.linkText}>Find teams and games near you</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Your own page in every sport: who you are, how you are doing, what is next ----
const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};
const callName = (name) => String(name || "").trim().split(/\s+/)[0] || "";
const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
const RESULT = { won: ["W", "Won", C.green], lost: ["L", "Lost", C.danger], draw: ["D", "Draw", C.muted] };

const isChildProfile = (item) =>
  item?.isYouth === true ||
  String(item?.ageGroup || "").startsWith("U") ||
  Boolean(item?.dateOfBirth && Date.now() - new Date(item.dateOfBirth).getTime() < 18 * 365.25 * 86400000);

// A green dot on someone's round picture while they are here.
function OnDot({ uid }) {
  const { online } = useContext(SportContext);
  return uid && online?.has(uid) ? <View style={my.onDot} accessible accessibilityLabel="Online now" /> : null;
}

function OnlineNow() {
  const { online, me } = useContext(SportContext);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  if (!online?.count || me?.guest) return null;
  const rest = online.count - online.faces.length;
  const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={my.onPill} accessibilityRole="button">
        <View style={my.onSpot} />
        <AppText style={my.onText} maxSize={17}>{people(online.count)} online now</AppText>
        <Ionicons name="chevron-forward" size={17} color={C.muted} />
      </Pressable>
      <BottomSheet open={open} close={() => setOpen(false)}>
        <AppText style={my.sheetTitle}>Online now</AppText>
        {online.faces.length ? (
          <View style={my.list}>
            {online.faces.map((person, index) => (
              <View key={person.uid} style={[my.person, index > 0 && my.personLine]}>
                <View><Avatar name={person.name} size={44} color={C.redDark} /><OnDot uid={person.uid} /></View>
                <View style={{ flex: 1 }}>
                  <AppText style={my.rowTitle} numberOfLines={1}>{person.name}</AppText>
                  <AppText style={my.rowSub} numberOfLines={1}>{person.sub}</AppText>
                </View>
                <Pressable
                  disabled={Boolean(busy)}
                  onPress={async () => {
                    setBusy(person.uid);
                    try {
                      await online.message(person);
                      setOpen(false);
                    } catch (problem) {
                      toast(plainError(problem) || "The chat did not open. Try again.");
                    } finally {
                      setBusy("");
                    }
                  }}
                  style={[my.pillDark, busy && { opacity: 0.6 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Message ${person.name}`}
                >
                  <AppText style={my.pillDarkText} maxSize={16}>{busy === person.uid ? "Wait" : "Message"}</AppText>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        {rest > 0 ? <AppText style={my.rowSub}>{online.faces.length ? `And ${rest} more ${rest === 1 ? "member" : "members"}.` : "They have not posted or made a team yet, so there is no name to show."}</AppText> : null}
      </BottomSheet>
    </>
  );
}

// ---- Matching: swipe right to play, left for not now ----
const CARD_OUT = 460;
function FindCard({ card, sport, onSwipe, busy }) {
  const x = useRef(new Animated.Value(0)).current;
  const act = useRef(null);
  const reduced = useReducedMotionPreference();
  const leave = (yes) => {
    if (busy) return;
    if (reduced) return onSwipe(yes);
    Animated.timing(x, { toValue: yes ? CARD_OUT : -CARD_OUT, duration: 190, useNativeDriver: false }).start(() => onSwipe(yes));
  };
  act.current = leave;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, move) => Math.abs(move.dx) > 10 && Math.abs(move.dx) > Math.abs(move.dy) * 1.4,
      onPanResponderMove: (_, move) => x.setValue(move.dx),
      onPanResponderRelease: (_, move) => {
        if (Math.abs(move.dx) > 95 || Math.abs(move.vx) > 0.8) return act.current(move.dx > 0);
        Animated.spring(x, { toValue: 0, speed: 20, bounciness: 8, useNativeDriver: false }).start();
      },
      onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
    }),
  ).current;
  const color = sportColor(sport);
  const good = [card.pays && ["cash-outline", "Pays their share"], card.comes && ["checkmark-circle-outline", "Always turns up"]].filter(Boolean);
  return (
    <View style={{ gap: 16 }}>
      <Animated.View {...pan.panHandlers} style={[my.swipe, { transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-CARD_OUT, 0, CARD_OUT], outputRange: ["-14deg", "0deg", "14deg"] }) }] }]}>
        <View style={[my.swipeTop, { backgroundColor: card.revenge ? "#8E1B2E" : color }]}>
          <View><View style={my.swipeFace}><AppText style={[my.swipeInitials, { color: card.revenge ? "#8E1B2E" : color }]} maxSize={38}>{initials(card.name)}</AppText></View><OnDot uid={card.uid} /></View>
          <View style={{ flex: 1 }}>
            <AppText style={my.swipeName} maxSize={28} numberOfLines={2}>{card.name}</AppText>
            <AppText style={my.swipeSub} maxSize={17} numberOfLines={1}>{card.level}</AppText>
          </View>
          <Animated.View style={[my.stamp, { opacity: x.interpolate({ inputRange: [0, 90], outputRange: [0, 1], extrapolate: "clamp" }) }]}><AppText style={my.stampText} maxSize={18}>PLAY</AppText></Animated.View>
          <Animated.View style={[my.stamp, { opacity: x.interpolate({ inputRange: [-90, 0], outputRange: [1, 0], extrapolate: "clamp" }) }]}><AppText style={my.stampText} maxSize={18}>NOT NOW</AppText></Animated.View>
        </View>
        <View style={my.swipeBody}>
          <View style={my.whyRow}>{card.why.map((word) => <View key={word} style={[my.why, word === "Revenge game" && { backgroundColor: "#F8E2E5" }]}><AppText style={[my.whyText, word === "Revenge game" && { color: "#8E1B2E" }]} maxSize={16}>{word}</AppText></View>)}</View>
          <View style={{ flexDirection: "row", gap: 20 }}>
            <View><AppText style={my.swipeNumber} maxSize={26}>{card.rating || "New"}</AppText><AppText style={my.rowSub}>rating</AppText></View>
            <View><AppText style={my.swipeNumber} maxSize={26}>{card.stars ? card.stars.toFixed(1) : "–"}{card.stars ? " ★" : ""}</AppText><AppText style={my.rowSub}>from players</AppText></View>
            <View><AppText style={my.swipeNumber} maxSize={26}>{card.games}</AppText><AppText style={my.rowSub}>{card.games === 1 ? "game" : "games"}</AppText></View>
          </View>
          {good.map(([icon, words]) => <View key={words} style={my.goodRow}><Ionicons name={icon} size={20} color={C.green} /><AppText style={my.rowTitle}>{words}</AppText></View>)}
          <View style={my.goodRow}><Ionicons name="calendar-outline" size={20} color={C.muted} /><AppText style={my.swipeInfo}>{[card.days.join(", "), card.time].filter(Boolean).join(" · ")}</AppText></View>
          <View style={my.goodRow}><Ionicons name="location-outline" size={20} color={C.muted} /><AppText style={my.swipeInfo} numberOfLines={2}>{card.area}</AppText></View>
          {card.note ? <AppText style={my.swipeInfo} numberOfLines={3}>{card.note}</AppText> : null}
        </View>
      </Animated.View>
      <View style={my.swipeButtons}>
        <Pressable onPress={() => leave(false)} disabled={busy} style={my.noBtn} accessibilityRole="button" accessibilityLabel={`Not now, ${card.name}`}><Ionicons name="close" size={26} color={C.ink} /><AppText style={my.noText} maxSize={18}>Not now</AppText></Pressable>
        <Pressable onPress={() => leave(true)} disabled={busy} style={my.yesBtn} accessibilityRole="button" accessibilityLabel={`I want to play ${card.name}`}><Ionicons name="hand-right" size={22} color={C.redDark} /><AppText style={my.goldText} maxSize={19}>Play</AppText></Pressable>
      </View>
    </View>
  );
}

function Choices({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: "row", gap: 8 }} accessibilityRole="radiogroup">
      {options.map(([key, label]) => (
        <Pressable key={String(key)} onPress={() => onChange(key)} style={[my.ageBtn, value === key && my.ageOn]} accessibilityRole="radio" accessibilityState={{ checked: value === key }} aria-checked={value === key}>
          <AppText style={[my.ageText, value === key && { color: C.white }]} maxSize={16}>{label}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

// After a game: who won, did they pay, how were they. The other player gets the
// same questions, and has to agree with the result before it counts.
function ResultSheet({ match, sport, close, done }) {
  const { me } = useContext(SportContext);
  const asks = match.asks;
  const [right, setRight] = useState(null);
  const [won, setWon] = useState("");
  const [score, setScore] = useState("");
  const [paid, setPaid] = useState("");
  const [stars, setStars] = useState(0);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const name = callName(match.name);
  const result = asks ? asks.won : won;
  const send = async () => {
    if (busy) return;
    if (asks && right === null) return setProblem("Say if the result is right.");
    if (!asks && !won) return setProblem("Say who won.");
    const missed = won === "missed";
    const full = !missed && right !== false;
    if (full && !stars) return setProblem(`Give ${name} stars for how they behaved.`);
    setProblem("");
    setBusy(true);
    try {
      const words = { who: match.uid, stars, paid: paid === "yes" ? true : paid === "no" ? false : null };
      const said = asks
        ? await askMatch(sport, { ...words, do: "agree", game: asks.game, yes: right })
        : await askMatch(sport, missed ? { do: "played", who: match.uid, came: false } : { ...words, do: "played", won, score });
      if (full && me?.addGame) me.addGame({ sport, result: result === "me" ? "won" : result === "them" ? "lost" : "draw", date: dayKey(new Date()), vs: match.name, score: asks ? asks.score : score });
      done(asks ? (right ? `Your rating is ${said.rating} (${said.change >= 0 ? "+" : ""}${said.change}).` : `We told ${name} it is not right.`) : missed ? "Noted. Sorry about that." : `Sent. It counts when ${name} agrees.`);
    } catch (error) {
      setProblem(plainError(error) || "That did not work. Try again.");
      setBusy(false);
    }
  };
  const more = asks ? right === true : won && won !== "missed";
  return (
    <BottomSheet open close={close}>
      <AppText style={my.sheetTitle}>{asks ? `${name} sent a result` : `You and ${name}`}</AppText>
      {asks ? (
        <>
          <AppText style={my.askLabel}>{asks.won === "me" ? "You won" : asks.won === "them" ? `${name} won` : "Nobody won"}{asks.score ? `, ${asks.score}` : ""}. Is that right?</AppText>
          <Choices options={[[true, "Yes"], [false, "No"]]} value={right} onChange={(value) => { setRight(value); setProblem(""); }} />
        </>
      ) : (
        <>
          <AppText style={my.askLabel}>Who won?</AppText>
          <Choices options={[["me", "I did"], ["them", name], ["draw", "Nobody"]]} value={won} onChange={(value) => { setWon(value); setProblem(""); }} />
          <Pressable onPress={() => { setWon("missed"); setProblem(""); }} style={[my.readBtn, { flex: 0 }, won === "missed" && my.ageOn]} accessibilityRole="radio" aria-checked={won === "missed"}><AppText style={[my.readText, won === "missed" && { color: C.white }]} maxSize={16}>{name} did not come</AppText></Pressable>
        </>
      )}
      {more ? (
        <>
          {!asks ? <TextInput value={score} onChangeText={setScore} maxLength={30} style={my.input} placeholder="Score (optional)" placeholderTextColor={C.muted} accessibilityLabel="Score" /> : null}
          <AppText style={my.askLabel}>How did {name} behave?</AppText>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => { setStars(n); setProblem(""); }} style={my.star} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}><Ionicons name={n <= stars ? "star" : "star-outline"} size={36} color={n <= stars ? "#C98A00" : C.muted} /></Pressable>)}
          </View>
          <AppText style={my.askLabel}>Did {name} pay their share?</AppText>
          <Choices options={[["yes", "Yes"], ["no", "No"], ["", "It was free"]]} value={paid} onChange={setPaid} />
          <AppText style={my.rowSub}>{name} does not see what you answered.</AppText>
        </>
      ) : null}
      {problem ? <AppText style={[my.rowSub, { color: "#A62435" }]} accessibilityRole="alert">{problem}</AppText> : null}
      <MotionPressable style={[my.gold, busy && s.buttonDisabled]} disabled={busy} onPress={send} accessibilityRole="button"><AppText style={my.goldText}>{busy ? "Sending..." : "Send"}</AppText></MotionPressable>
    </BottomSheet>
  );
}

function ReportSheet({ person, close, onBlock }) {
  const { report } = useContext(SportContext);
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (busy) return;
    if (words.trim().length < 5) return setProblem("Write what happened.");
    setBusy(true);
    try {
      await report(person, words);
      await onBlock(person);
      toast("Thank you. We will look at it. You will not see them again here.");
      close();
    } catch (error) {
      setProblem(plainError(error) || "The report was not sent. Try again.");
      setBusy(false);
    }
  };
  return (
    <BottomSheet open close={close}>
      <AppText style={my.sheetTitle}>Report or block {callName(person.name)}</AppText>
      <AppText style={my.rowSub}>They are not told.</AppText>
      <TextInput value={words} onChangeText={(value) => { setWords(value); setProblem(""); }} maxLength={1000} multiline style={[my.input, { minHeight: 96, textAlignVertical: "top" }]} placeholder="What happened?" placeholderTextColor={C.muted} accessibilityLabel="What happened" />
      {problem ? <AppText style={[my.rowSub, { color: "#A62435" }]} accessibilityRole="alert">{problem}</AppText> : null}
      <MotionPressable style={[my.gold, busy && s.buttonDisabled]} disabled={busy} onPress={send} accessibilityRole="button"><AppText style={my.goldText}>{busy ? "Sending..." : "Report and block"}</AppText></MotionPressable>
      <Pressable onPress={() => { onBlock(person).then(() => toast("Blocked.")).catch((error) => toast(plainError(error) || "That did not work. Try again.")); close(); }} style={my.doorSecond} accessibilityRole="button"><AppText style={my.doorSecondText}>Only block</AppText></Pressable>
    </BottomSheet>
  );
}

function FindPlayers({ onPost, onMessage }) {
  const { sport, me, place } = useContext(SportContext);
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(null);
  const [asking, setAsking] = useState(null);
  const [bad, setBad] = useState(null);
  const near = place && !place.guess ? place : null;
  const town = near ? `${near.city}, ${near.iso || near.country}` : "";
  const off = me?.guest || me?.minor;
  const load = useCallback(async () => {
    if (off) return;
    setProblem("");
    try {
      setData(await askMatch(sport, { do: "deck", town, lat: near?.latitude, lon: near?.longitude }));
    } catch (error) {
      setProblem(plainError(error) || "That did not work. Try again.");
    }
  }, [off, sport, town]);
  useEffect(() => { load(); }, [load]);
  if (off) return null;
  const next = (uid) => setData((now) => ({ ...now, cards: now.cards.filter((item) => item.uid !== uid) }));
  const swipe = async (card, yes) => {
    next(card.uid);
    setBusy(true);
    try {
      const said = await askMatch(sport, { do: "swipe", who: card.uid, yes });
      if (said.match) {
        setMade(card);
        load();
      }
    } catch (error) {
      setData((now) => ({ ...now, cards: [card, ...now.cards] }));
      toast(plainError(error) || "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const chat = async (person) => {
    try {
      await onMessage({ ownerId: person.uid, name: person.name });
      setMade(null);
    } catch (error) {
      toast(plainError(error) || "That did not work. Try again.");
    }
  };
  const block = async (person) => {
    await askMatch(sport, { do: "swipe", who: person.uid, yes: "never" });
    load();
  };
  const top = data?.cards?.[0];
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 6, gap: 14 }}>
      {problem ? (
        <Pressable onPress={load} style={[my.list, my.person]} accessibilityRole="button"><Ionicons name="refresh" size={24} color={C.redDark} /><AppText style={[my.rowSub, { flex: 1 }]}>{problem} Press to try again.</AppText></Pressable>
      ) : !data ? <ActivityIndicator color={C.redDark} style={{ marginVertical: 60 }} /> : data.needsPost ? (
        <View style={[my.list, { padding: 22, gap: 12, alignItems: "center" }]}>
          <Ionicons name="people" size={40} color={sportColor(sport)} />
          <AppText style={my.sheetTitle}>Find your match</AppText>
          <AppText style={[my.swipeInfo, { textAlign: "center" }]}>Say your level and free days. We find players like you.</AppText>
          <MotionPressable style={[my.gold, { alignSelf: "stretch" }]} onPress={onPost} accessibilityRole="button"><AppText style={my.goldText}>Start</AppText></MotionPressable>
        </View>
      ) : top ? (
        <View>
          <FindCard key={top.uid} card={top} sport={sport} busy={busy} onSwipe={(yes) => swipe(top, yes)} />
          <Pressable onPress={() => setBad(top)} style={ex.linkBtn} accessibilityRole="button"><AppText style={my.rowSub}>Report or block</AppText></Pressable>
        </View>
      ) : (
        <View style={[my.list, { padding: 24, gap: 8, alignItems: "center" }]}>
          <Ionicons name="checkmark-done-circle" size={42} color={C.green} />
          <AppText style={my.rowTitle}>You have seen everyone near you</AppText>
          <AppText style={[my.rowSub, { textAlign: "center" }]}>New players appear here. We tell you when someone wants to play.</AppText>
          <Pressable onPress={load} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>Look again</AppText></Pressable>
        </View>
      )}
      {data?.matches?.length ? (
        <View style={{ gap: 10, marginTop: 12 }}>
          <AppText style={my.title}>Your matches</AppText>
          <View style={my.list}>
            {data.matches.map((person, index) => (
              <View key={person.uid} style={[{ padding: 14, gap: 12 }, index > 0 && my.personLine]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View><Avatar name={person.name} size={46} color={sportColor(sport)} /><OnDot uid={person.uid} /></View>
                  <View style={{ flex: 1 }}>
                    <AppText style={my.rowTitle} numberOfLines={1}>{person.name}</AppText>
                    <AppText style={my.rowSub} numberOfLines={2}>{person.waiting ? `Waiting for ${callName(person.name)} to agree` : [person.rating ? `Rating ${person.rating}` : person.level, person.played ? `played ${person.played}` : ""].filter(Boolean).join(" · ")}</AppText>
                  </View>
                  <Pressable onPress={() => setBad(person)} style={my.round} accessibilityRole="button" accessibilityLabel={`Report or block ${person.name}`}><Ionicons name="flag-outline" size={20} color={C.muted} /></Pressable>
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Pressable onPress={() => chat(person)} style={my.readBtn} accessibilityRole="button"><AppText style={my.readText} maxSize={16}>Message</AppText></Pressable>
                  {person.waiting ? null : <Pressable onPress={() => setAsking(person)} style={[my.readBtn, person.asks && { backgroundColor: C.gold, borderColor: C.gold }]} accessibilityRole="button"><AppText style={[my.readText, person.asks && { color: C.redDark }]} maxSize={16}>{person.asks ? "Answer result" : "We played"}</AppText></Pressable>}
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {data?.table?.length ? (
        <View style={{ gap: 10, marginTop: 12 }}>
          <AppText style={my.title}>Top players</AppText>
          <View style={my.list}>
            {data.table.map((item, index) => (
              <View key={item.uid} style={[my.person, { minHeight: 56 }, index > 0 && my.personLine, item.me && { backgroundColor: "#FFF6D9" }]}>
                <AppText style={[my.swipeNumber, { width: 34 }]} maxSize={22}>{item.place}</AppText>
                <AppText style={[my.rowTitle, { flex: 1 }]} numberOfLines={1}>{item.name}{item.me ? " (you)" : ""}</AppText>
                <AppText style={my.swipeNumber} maxSize={22}>{item.rating}</AppText>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {bad ? <ReportSheet person={bad} close={() => setBad(null)} onBlock={block} /> : null}
      {asking ? <ResultSheet match={asking} sport={sport} close={() => setAsking(null)} done={(words) => { setAsking(null); toast(words); load(); }} /> : null}
      <BottomSheet open={Boolean(made)} close={() => setMade(null)}>
        <View style={{ alignItems: "center", gap: 12, paddingVertical: 8 }}>
          <View style={{ flexDirection: "row" }}><Avatar name={me?.nick} size={78} color={C.redDark} /><View style={{ marginLeft: -16 }}><Avatar name={made?.name} size={78} color={sportColor(sport)} /></View></View>
          <AppText style={[my.sheetTitle, { fontSize: 30 }]}>It is a match!</AppText>
          <AppText style={[my.swipeInfo, { textAlign: "center" }]}>You and {callName(made?.name)} both want to play. Agree a day and a place where other people are around.</AppText>
        </View>
        <MotionPressable style={my.gold} onPress={() => chat(made)} accessibilityRole="button"><AppText style={my.goldText}>Message {callName(made?.name)}</AppText></MotionPressable>
        <Pressable onPress={() => setMade(null)} style={my.doorSecond} accessibilityRole="button"><AppText style={my.doorSecondText}>Keep looking</AppText></Pressable>
      </BottomSheet>
    </View>
  );
}

// ---- Pictures from matches ----
const pictureDay = (item) => (item.day ? dateForMessage(item.day) : "");
function PicturesStrip() {
  const { pictures, me, sport } = useContext(SportContext);
  if (!pictures || me?.guest) return null;
  const canAdd = canAddPictures && !me?.minor;
  return (
    <View style={my.section}>
      <View style={my.nearRow}>
        <AppText style={[my.title, { flex: 1 }]}>Pictures</AppText>
        {pictures.items.length ? <Pressable onPress={() => pictures.open()} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>See all</AppText></Pressable> : null}
      </View>
      {pictures.items.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={my.bleed} contentContainerStyle={my.picRow}>
          {canAdd ? (
            <Pressable onPress={() => pictures.open({ adding: true })} style={[my.picTile, my.picAdd]} accessibilityRole="button" accessibilityLabel="Add a picture">
              <Ionicons name="camera" size={28} color={C.redDark} />
              <AppText style={my.quickText} maxSize={15}>Add</AppText>
            </Pressable>
          ) : null}
          {pictures.items.slice(0, 10).map((item) => (
            <Pressable key={item.id} onPress={() => pictures.open({ first: item })} style={my.picTile} accessibilityRole="button" accessibilityLabel={`Picture. ${item.title || item.name}`}>
              <Image source={{ uri: pictureUri(item.id) }} style={my.picFill} resizeMode="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Pressable onPress={() => pictures.open({ adding: canAdd })} style={[my.list, my.person]} accessibilityRole="button">
          <View style={my.quickIconSmall}><Ionicons name="camera-outline" size={24} color={C.redDark} /></View>
          <View style={{ flex: 1 }}>
            <AppText style={my.rowTitle}>{canAdd ? "Add the first picture" : "No pictures yet"}</AppText>
            <AppText style={my.rowSub}>From your last {sessionWord(sport || DEFAULT_SPORT, 1)}</AppText>
          </View>
        </Pressable>
      )}
    </View>
  );
}

function PicturesScreen({ match, adding, first, close }) {
  const { sport, me } = useContext(SportContext);
  const canAdd = canAddPictures && !me?.minor;
  const { width } = useWindowDimensions();
  const [items, setItems] = useState(null);
  const [more, setMore] = useState(false);
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(first || null);
  const [add, setAdd] = useState(Boolean(adding && canAdd));
  useBackLayer(open ? () => setOpen(null) : add ? () => setAdd(false) : close);
  const matchId = match?.id || "";
  const load = useCallback(async (before) => {
    setProblem("");
    try {
      const found = await loadPictures({ sport: matchId ? "" : sport, match: matchId, before });
      setItems((now) => (before ? [...(now || []), ...found.filter((item) => !now?.some((old) => old.id === item.id))] : found));
      setMore(found.length === 30);
    } catch (error) {
      setItems((now) => now || []);
      setProblem(plainError(error) || "That did not work. Try again.");
    }
  }, [sport, matchId]);
  useEffect(() => {
    load();
  }, [load]);
  const gone = (id) => {
    setItems((now) => (now || []).filter((item) => item.id !== id));
    setOpen(null);
  };
  const act = (item) => {
    const mine = item.mine;
    Alert.alert(mine ? "Remove this picture?" : "Report this picture?", mine ? "It leaves the board for everyone." : "It is taken down until it has been checked.", [
      { text: "Cancel", style: "cancel" },
      {
        text: mine ? "Remove" : "Report",
        style: "destructive",
        onPress: () => (mine ? removePicture : reportPicture)(item.id)
          .then(() => { gone(item.id); toast(mine ? "Picture removed." : "Thank you. It is off the board."); })
          .catch((error) => toast(plainError(error) || "That did not work. Try again.")),
      },
    ]);
  };
  const cell = (Math.min(width, 640) - 32 - 10) / 2;
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <View style={ex.countryTop}>
        <Pressable onPress={close} style={ex.linkBtn} accessibilityRole="button" accessibilityLabel="Back"><Ionicons name="arrow-back" size={25} color={C.ink} /></Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={ex.sheetTitle}>Pictures</AppText>
          <AppText style={my.rowSub} numberOfLines={1}>{match ? match.title : sportInfo(sport).label}</AppText>
        </View>
        {canAdd ? <Pressable onPress={() => setAdd(true)} style={my.pillDark} accessibilityRole="button"><Ionicons name="camera" size={18} color={C.white} /><AppText style={my.pillDarkText} maxSize={16}>Add</AppText></Pressable> : null}
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={[my.page, { paddingTop: 8 }]}>
          {problem ? <AppText style={[my.rowSub, { color: "#A62435", paddingVertical: 10 }]}>{problem}</AppText> : null}
          {items === null ? <ActivityIndicator color={C.redDark} style={{ marginTop: 40 }} /> : null}
          {items && !items.length && !problem ? (
            <View style={{ alignItems: "center", gap: 6, paddingVertical: 48 }}>
              <Ionicons name="images-outline" size={40} color={C.muted} />
              <AppText style={my.rowTitle}>No pictures yet</AppText>
              <AppText style={my.rowSub}>{canAdd ? "Press Add to put up the first one." : "They appear here."}</AppText>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {(items || []).map((item) => (
              <Pressable key={item.id} onPress={() => setOpen(item)} style={{ width: cell, gap: 5, marginBottom: 8 }} accessibilityRole="button" accessibilityLabel={`Open picture. ${item.title || item.name}`}>
                <View style={[my.picBox, { width: cell, height: cell }]}><Image source={{ uri: pictureUri(item.id) }} style={my.picFill} resizeMode="cover" /></View>
                <AppText style={my.picName} numberOfLines={1}>{item.title || item.name}</AppText>
                {pictureDay(item) ? <AppText style={my.rowSub} numberOfLines={1}>{pictureDay(item)}</AppText> : null}
              </Pressable>
            ))}
          </View>
          {more ? <Pressable onPress={() => load(items[items.length - 1].at)} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>Show more</AppText></Pressable> : null}
        </View>
      </ScrollView>
      {open ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOpen(null)}>
          <SafeAreaView style={my.viewer}>
            <View style={my.viewerTop}>
              <Pressable onPress={() => setOpen(null)} style={my.viewerBtn} accessibilityRole="button" accessibilityLabel="Close"><Ionicons name="close" size={26} color={C.white} /></Pressable>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => act(open)} style={[my.viewerBtn, { paddingHorizontal: 16 }]} accessibilityRole="button"><AppText style={my.pillDarkText} maxSize={16}>{open.mine ? "Remove" : "Report"}</AppText></Pressable>
            </View>
            <Image source={{ uri: pictureUri(open.id) }} style={{ flex: 1, width: "100%" }} resizeMode="contain" accessibilityLabel={open.note || open.title || "Match picture"} />
            <View style={{ padding: 18, gap: 3 }}>
              {open.title ? <AppText style={my.viewerTitle}>{open.title}</AppText> : null}
              {open.note ? <AppText style={my.viewerText}>{open.note}</AppText> : null}
              <AppText style={my.viewerSoft}>{[open.name, pictureDay(open)].filter(Boolean).join(" · ")}</AppText>
            </View>
          </SafeAreaView>
        </Modal>
      ) : null}
      {add ? (
        <AddPictureSheet
          match={match}
          close={() => setAdd(false)}
          done={(picture, teamsOnly) => {
            setAdd(false);
            setItems((now) => [picture, ...(now || [])]);
            toast(teamsOnly ? "Added. Only the two teams can see it." : "Your picture is on the board.");
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

function AddPictureSheet({ match, close, done }) {
  const { sport } = useContext(SportContext);
  const [picture, setPicture] = useState(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const choose = async () => {
    setProblem("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      if (result.canceled) return;
      setBusy("open");
      setPicture(await shrink(result.assets[0].uri));
    } catch (error) {
      setProblem(error.message || "That picture did not open. Choose another one.");
    } finally {
      setBusy("");
    }
  };
  const post = async () => {
    if (busy) return;
    if (!picture) return setProblem("Choose a picture first.");
    if (!agreed) return setProblem("Tick the box to say the people in it said yes.");
    setProblem("");
    setBusy("send");
    try {
      const made = await addPicture(picture.blob, { sport, match: match?.id || "", title, note, day: match ? "" : dayKey(new Date()), w: picture.w, h: picture.h, agreed });
      done(made.picture, made.teamsOnly);
    } catch (error) {
      setProblem(plainError(error) || "That did not work. Try again.");
      setBusy("");
    }
  };
  return (
    <BottomSheet open close={close}>
      <AppText style={my.sheetTitle}>Add a picture</AppText>
      {match ? <AppText style={my.rowSub}>{match.title}</AppText> : null}
      <Pressable onPress={choose} disabled={Boolean(busy)} style={[my.picPick, picture && { aspectRatio: Math.max(0.8, Math.min(1.9, picture.w / picture.h)), minHeight: 0, maxHeight: 220 }]} accessibilityRole="button" accessibilityLabel={picture ? "Choose another picture" : "Choose a picture"}>
        {busy === "open" ? <ActivityIndicator color={C.redDark} /> : picture ? <Image source={{ uri: picture.uri }} style={my.picFill} resizeMode="contain" /> : (
          <>
            <Ionicons name="camera" size={34} color={C.redDark} />
            <AppText style={my.rowTitle}>Choose a picture</AppText>
          </>
        )}
      </Pressable>
      {!match ? <TextInput value={title} onChangeText={setTitle} maxLength={60} style={my.input} placeholder="Who played? (optional)" placeholderTextColor={C.muted} accessibilityLabel="Who played" /> : null}
      <TextInput value={note} onChangeText={setNote} maxLength={120} style={my.input} placeholder="Say something (optional)" placeholderTextColor={C.muted} accessibilityLabel="Say something" />
      <Pressable onPress={() => { setAgreed(!agreed); setProblem(""); }} style={my.tick} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} aria-checked={agreed}>
        <Ionicons name={agreed ? "checkbox" : "square-outline"} size={28} color={agreed ? C.green : C.muted} />
        <AppText style={my.tickText}>The people in it said yes. For anyone under 18, a parent said yes.</AppText>
      </Pressable>
      {problem ? <AppText style={[my.rowSub, { color: "#A62435" }]} accessibilityRole="alert">{problem}</AppText> : null}
      <MotionPressable style={[my.gold, busy && s.buttonDisabled]} disabled={Boolean(busy)} onPress={post} accessibilityRole="button">
        <AppText style={my.goldText}>{busy === "send" ? "Sending..." : "Put it on the board"}</AppText>
      </MotionPressable>
    </BottomSheet>
  );
}

function OnlineSwitch() {
  const { online } = useContext(SportContext);
  if (!online) return null;
  return (
    <View style={my.alert}>
      <Ionicons name={online.hidden ? "eye-off-outline" : "eye-outline"} size={26} color={C.redDark} />
      <View style={{ flex: 1 }}>
        <AppText style={my.rowTitle}>Show me online</AppText>
        <AppText style={my.rowSub}>{online.hidden ? "Nobody sees when you are here." : "Members see a green dot when you are here."}</AppText>
      </View>
      <Pressable onPress={() => online.hide(!online.hidden)} style={my.pillDark} accessibilityRole="button" accessibilityLabel={online.hidden ? "Show me online" : "Hide me"}>
        <AppText style={my.pillDarkText} maxSize={16}>{online.hidden ? "Show" : "Hide"}</AppText>
      </Pressable>
    </View>
  );
}

function Avatar({ name, size = 52, color, onPress }) {
  const Box = onPress ? Pressable : View;
  return (
    <Box
      {...(onPress ? { onPress, accessibilityRole: "button", accessibilityLabel: "Your page", hitSlop: 6 } : {})}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: color }}
    >
      {name ? (
        <AppText style={{ color: C.white, fontFamily: F.black, fontSize: size * 0.4 }} maxSize={size * 0.4}>{initials(name)}</AppText>
      ) : (
        <Ionicons name="person" size={size * 0.46} color={C.white} />
      )}
    </Box>
  );
}

function BottomSheet({ open, close, children }) {
  if (!open) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: "flex-end" }} behavior={KEYBOARD_MOVES}>
        <Pressable style={ex.sheetShade} onPress={close} accessibilityLabel="Close" />
        <PullSheet close={close}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 6 }}>
            {children}
          </ScrollView>
        </PullSheet>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function NameSheet({ open, close }) {
  const { me } = useContext(SportContext);
  const [text, setText] = useState(me?.nick || "");
  const save = () => {
    if (!text.trim()) return;
    me.setNick(text);
    close();
  };
  return (
    <BottomSheet open={open} close={close}>
      <AppText style={my.sheetTitle}>What do people call you?</AppText>
      <TextInput value={text} onChangeText={setText} onSubmitEditing={save} returnKeyType="done" autoFocus maxLength={24} style={my.input} placeholder="Your name" placeholderTextColor={C.muted} accessibilityLabel="Your name" />
      <MotionPressable style={[my.gold, !text.trim() && s.buttonDisabled]} disabled={!text.trim()} onPress={save} accessibilityRole="button">
        <AppText style={my.goldText}>Save</AppText>
      </MotionPressable>
    </BottomSheet>
  );
}

// Three taps: how it went, against who, save.
function AddGameSheet({ open, close, start }) {
  const { me, sport } = useContext(SportContext);
  return open ? <AddGameForm me={me} sport={sport} close={close} start={start} /> : null;
}
function AddGameForm({ me, sport, close, start }) {
  const wins = countsWins(sport);
  const [result, setResult] = useState("");
  const [vs, setVs] = useState("");
  const [score, setScore] = useState("");
  const [goals, setGoals] = useState(0);
  const [km, setKm] = useState("");
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return dayKey(date);
  });
  const [date, setDate] = useState(start?.date && days.includes(start.date) ? start.date : days[0]);
  const ready = !wins || Boolean(result);
  const save = () => {
    const game = {
      sport, date, result: wins ? result : "",
      vs: vs.trim().slice(0, 40), score: score.trim().slice(0, 24),
      ...(goals ? { goals } : {}),
      ...(Number(String(km).replace(",", ".")) > 0 ? { km: Math.min(200, Number(String(km).replace(",", "."))) } : {}),
      ...(start?.place ? { place: start.place } : {}),
    };
    const saved = me.addGame(game, start?.id);
    close();
    toast(result === "won" ? "Well played. Added to your record." : "Added to your record.", { label: "Undo", run: () => me.removeGame(saved) });
  };
  const chip = (key, label, on, press) => (
    <Pressable key={key} onPress={press} style={[ex.chip, on && ex.chipOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}>
      <AppText style={[ex.chipText, on && ex.chipTextOn]} maxSize={17}>{label}</AppText>
    </Pressable>
  );
  const strip = (children) => <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{children}</ScrollView>;
  const results = ["won", ...(canDraw(sport) ? ["draw"] : []), "lost"];
  return (
    <BottomSheet open close={close}>
      <AppText style={my.sheetTitle}>{wins ? "How did it go?" : `Add a ${sessionWord(sport, 1)}`}</AppText>
      {wins ? (
        <View style={my.results}>
          {results.map((key) => {
            const on = result === key;
            const [, label, color] = RESULT[key];
            return (
              <MotionPressable key={key} onPress={() => setResult(key)} style={[my.result, on && { backgroundColor: color, borderColor: color }]} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={label}>
                <Ionicons name={key === "won" ? "trophy" : key === "lost" ? "trending-down" : "remove"} size={26} color={on ? C.white : color} />
                <AppText style={[my.resultText, on && { color: C.white }]} maxSize={18}>{label}</AppText>
              </MotionPressable>
            );
          })}
        </View>
      ) : null}
      {wins ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <TextInput value={vs} onChangeText={setVs} style={[my.input, { flex: 1.5 }]} placeholder="Against who?" placeholderTextColor={C.muted} maxLength={40} accessibilityLabel="Against who" />
          <TextInput value={score} onChangeText={setScore} style={[my.input, { flex: 1 }]} placeholder={sport === "tennis" ? "6-4 6-3" : "Score"} placeholderTextColor={C.muted} maxLength={24} accessibilityLabel="Score" />
        </View>
      ) : null}
      {sport === "athletics" ? (
        <View style={{ gap: 8 }}>
          <AppText style={my.ask}>How far?</AppText>
          {strip(["3", "5", "8", "10", "21.1"].map((item) => chip(item, `${item} km`, km === item, () => setKm(km === item ? "" : item))))}
          <TextInput value={km} onChangeText={setKm} style={my.input} keyboardType="decimal-pad" placeholder="Or type the km" placeholderTextColor={C.muted} maxLength={6} accessibilityLabel="Kilometres" />
        </View>
      ) : null}
      {countsGoals(sport) ? (
        <View style={my.stepRow}>
          <AppText style={[my.ask, { flex: 1 }]}>Your goals</AppText>
          <Pressable onPress={() => setGoals(Math.max(0, goals - 1))} style={my.step} accessibilityRole="button" accessibilityLabel="One less goal"><Ionicons name="remove" size={22} color={C.redDark} /></Pressable>
          <AppText style={my.stepNumber}>{goals}</AppText>
          <Pressable onPress={() => setGoals(Math.min(20, goals + 1))} style={my.step} accessibilityRole="button" accessibilityLabel="One more goal"><Ionicons name="add" size={22} color={C.redDark} /></Pressable>
        </View>
      ) : null}
      {strip(days.map((day, i) => chip(day, i === 0 ? "Today" : i === 1 ? "Yesterday" : dayLabel(day, true), date === day, () => setDate(day))))}
      <MotionPressable style={[my.gold, !ready && s.buttonDisabled]} disabled={!ready} onPress={save} accessibilityRole="button">
        <AppText style={my.goldText}>{ready ? "Save" : "Choose how it went"}</AppText>
      </MotionPressable>
    </BottomSheet>
  );
}

function FormDots({ last }) {
  return (
    <View style={my.dots} accessible accessibilityLabel={last.length ? `Last ${last.length}: ${last.map((game) => RESULT[game.result][1]).join(", ")}` : "No results yet"}>
      {Array.from({ length: 5 }, (_, i) => {
        const game = last[i];
        return (
          <View key={i} style={[my.dot, !game ? my.dotOpen : { backgroundColor: game.result === "won" ? C.gold : "rgba(255,255,255,0.22)" }]}>
            {game ? <AppText style={[my.dotText, { color: game.result === "won" ? C.redDark : C.white }]} maxSize={14}>{RESULT[game.result][0]}</AppText> : null}
          </View>
        );
      })}
    </View>
  );
}

// The big card. Your numbers, on the lines of your own sport.
function RecordCard({ sport, team, teamPlace, action }) {
  const { me } = useContext(SportContext);
  const reducedMotion = useReducedMotionPreference();
  const mine = recordFor(me?.journal, sport);
  const stats = team?.stats || {};
  const main = team ? Number(stats.matches || 0) : mine.played;
  const small = team
    ? [[stats.wins || 0, "won"], [stats.points || 0, "points"]]
    : countsWins(sport)
      ? [[mine.won, "won"], countsGoals(sport) ? [mine.goals, mine.goals === 1 ? "goal" : "goals"] : [mine.streak, "in a row"]]
      : sport === "athletics" ? [[mine.km, "km"], [mine.weekRun, mine.weekRun === 1 ? "week" : "weeks"]] : [[mine.thisWeek, "this week"], [mine.weekRun, mine.weekRun === 1 ? "week" : "weeks"]];
  const pop = useRef(new Animated.Value(1)).current;
  const before = useRef(main);
  useEffect(() => {
    if (before.current !== main && !reducedMotion) {
      pop.setValue(1.35);
      Animated.spring(pop, { toValue: 1, speed: 10, bounciness: 14, useNativeDriver: Platform.OS !== "web" }).start();
    }
    before.current = main;
  }, [main, pop, reducedMotion]);
  return (
    <View style={[my.card, { backgroundColor: sportColor(sport) }]}>
      <CourtArt sport={sport} />
      {team ? (
        <View style={my.teamRow}>
          <CrestPreview shape={team.crest?.shape || 0} color={team.crest?.color || C.red} label={team.crest?.label || initials(team.name)} small />
          <View style={{ flex: 1 }}>
            <AppText style={my.teamName} numberOfLines={1}>{team.name}</AppText>
            {teamPlace ? <AppText style={my.cardSoft} numberOfLines={1}>{teamPlace}</AppText> : null}
          </View>
        </View>
      ) : null}
      <View style={my.numbers}>
        <View style={{ flex: 1.25 }}>
          <Animated.Text style={[my.big, { transform: [{ scale: pop }] }]} maxFontSizeMultiplier={1.1}>{main}</Animated.Text>
          <AppText style={my.bigLabel} maxSize={17}>{team ? (main === 1 ? "match" : "matches") : sessionWord(sport, main)}</AppText>
        </View>
        {small.map(([value, label]) => (
          <View key={label} style={{ flex: 1 }}>
            <AppText style={my.mid} maxSize={38}>{value}</AppText>
            <AppText style={my.cardSoft} maxSize={16}>{label}</AppText>
          </View>
        ))}
      </View>
      {!team && countsWins(sport) ? <FormDots last={mine.last} /> : null}
      {!main && !team ? <AppText style={my.start}>{countsWins(sport) ? "Your first game starts it all." : `Your first ${sessionWord(sport, 1)} starts it all.`}</AppText> : null}
      {action ? (
        <MotionPressable style={my.gold} onPress={action.press} accessibilityRole="button">
          <Ionicons name={action.icon} size={21} color={C.redDark} />
          <AppText style={my.goldText} maxSize={18}>{action.title}</AppText>
        </MotionPressable>
      ) : null}
    </View>
  );
}

function QuickRow({ items }) {
  return (
    <View style={my.quick}>
      {items.filter(Boolean).map(([icon, label, press]) => (
        <MotionPressable key={label} onPress={press} style={my.quickItem} accessibilityRole="button" accessibilityLabel={label}>
          <View style={my.quickIcon}><Ionicons name={icon} size={25} color={C.redDark} /></View>
          <AppText style={my.quickText} maxSize={15} numberOfLines={2}>{label}</AppText>
        </MotionPressable>
      ))}
    </View>
  );
}

// The next thing on your calendar, or the last one waiting for a result.
function NextUp({ sport, teamMatch, meets = [], post, onAdd }) {
  const { me, go } = useContext(SportContext);
  const { next, ask } = plansFor(me?.journal, sport);
  const block = (date, children, key) => {
    const day = new Date(`${date}T12:00:00`);
    return (
      <View key={key} style={my.nextCard}>
        <View style={[my.dateBox, { backgroundColor: sportColor(sport) }]}>
          <AppText style={my.dateDay} maxSize={14}>{WEEK_DAYS[(day.getDay() + 6) % 7]}</AppText>
          <AppText style={my.dateNumber} maxSize={26}>{day.getDate()}</AppText>
        </View>
        {children}
      </View>
    );
  };
  const rows = [];
  if (ask)
    rows.push(block(ask.date, (
      <View style={{ flex: 1, gap: 8 }}>
        <AppText style={my.rowTitle}>How did it go?</AppText>
        <AppText style={my.rowSub} numberOfLines={1}>{ask.place}</AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Pressable style={my.pillDark} onPress={() => onAdd(ask)} accessibilityRole="button"><AppText style={my.pillDarkText} maxSize={16}>Add result</AppText></Pressable>
          <Pressable style={my.pillSoft} onPress={() => me.unplan(ask.id)} accessibilityRole="button"><AppText style={my.pillSoftText} maxSize={16}>Not played</AppText></Pressable>
        </View>
      </View>
    ), "ask"));
  if (teamMatch)
    rows.push(
      <Pressable key="team" onPress={() => go("Matches")} accessibilityRole="button">
        {block(teamMatch.matchDate, (
          <View style={{ flex: 1 }}>
            <AppText style={my.rowTitle} numberOfLines={1}>{[teamMatch.homeTeamName, teamMatch.awayTeamName].filter(Boolean).join(" v ") || "Your next match"}</AppText>
            <AppText style={my.rowSub} numberOfLines={1}>{[teamMatch.kickoff, teamMatch.venue].filter(Boolean).join(" · ")}</AppText>
          </View>
        ))}
      </Pressable>,
    );
  if (next)
    rows.push(block(next.date, (
      <>
        <View style={{ flex: 1 }}>
          <AppText style={my.rowTitle} numberOfLines={2}>{next.place}</AppText>
          <AppText style={my.rowSub} numberOfLines={1}>{[dayLabel(next.date).match(/^To/)?.input, next.time].filter(Boolean).join(", ")}</AppText>
        </View>
        <Pressable style={my.round} onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(gameMessage(next, gameLink(next)))}`).catch(() => {})} accessibilityRole="button" accessibilityLabel="Send to WhatsApp">
          <Ionicons name="logo-whatsapp" size={22} color={C.green} />
        </Pressable>
        <Pressable style={my.round} accessibilityRole="button" accessibilityLabel="Remove this game" onPress={() => {
          me.unplan(next.id);
          toast("Game removed.", { label: "Undo", run: () => me.plan(next) });
        }}>
          <Ionicons name="close" size={21} color={C.muted} />
        </Pressable>
      </>
    ), "next"));
  const lines = [
    ...(post ? [{ id: "post", icon: "megaphone-outline", title: "Your post is live", sub: [(post.days || []).join(", "), post.time].filter(Boolean).join(" · ") || "Players can ask you to play", go: "Partners" }] : []),
    ...meets.map((item) => ({ id: item.id, icon: "repeat", title: item.title, sub: `${(item.when.days || []).join(", ")}${item.when.time ? ` · ${item.when.time}` : ""}`, go: item.go })),
  ].slice(0, 3);
  if (!rows.length && !lines.length) return null;
  return (
    <View style={my.section}>
      <AppText style={my.title}>Next</AppText>
      {rows}
      {lines.map((item) => (
        <Pressable key={item.id} style={my.nextCard} onPress={() => go(item.go)} accessibilityRole="button">
          <View style={my.quickIconSmall}><Ionicons name={item.icon} size={22} color={C.redDark} /></View>
          <View style={{ flex: 1 }}>
            <AppText style={my.rowTitle} numberOfLines={1}>{item.title}</AppText>
            <AppText style={my.rowSub} numberOfLines={1}>{item.sub}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>
      ))}
    </View>
  );
}

function NearTitle({ what, onAll }) {
  const { place, openPlace } = useContext(SportContext);
  const known = place && !place.guess;
  return (
    <View style={my.nearRow}>
      <Pressable onPress={openPlace} style={my.nearPress} accessibilityRole="button" accessibilityLabel={known ? `${what} near ${place.city}. Change town` : "Set your town"}>
        <AppText style={my.title}>{known ? `${what} near ${place.city}` : `${what} near you`}</AppText>
        <Ionicons name="chevron-down" size={18} color={C.redDark} />
      </Pressable>
      {onAll ? <Pressable onPress={onAll} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>See all</AppText></Pressable> : null}
    </View>
  );
}

function PeopleNear({ kind, items, onAll, emptyTitle, emptyBody, onEmpty }) {
  const { place, sport } = useContext(SportContext);
  const town = place && !place.guess ? place.city.toLowerCase() : "";
  const sorted = [...items].sort((a, b) => String(b.area || "").toLowerCase().includes(town) - String(a.area || "").toLowerCase().includes(town));
  return (
    <View style={my.section}>
      <NearTitle what={kind} onAll={items.length > 3 ? onAll : null} />
      <View style={my.list}>
        {sorted.slice(0, 3).map((item, index) => (
          <Pressable key={item.id} onPress={onAll} style={[my.person, index > 0 && my.personLine]} accessibilityRole="button">
            {kind === "Players" ? <View><Avatar name={item.name} size={44} color={sportColor(sport)} /><OnDot uid={item.ownerId} /></View> : <View style={my.quickIconSmall}><SportIcon sport={sport} size={22} color={C.redDark} /></View>}
            <View style={{ flex: 1 }}>
              <AppText style={my.rowTitle} numberOfLines={1}>{item.name}</AppText>
              <AppText style={my.rowSub} numberOfLines={1}>{[item.level || item.activity, (item.days || []).join(", "), item.time].filter(Boolean).join(" · ")}</AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.muted} />
          </Pressable>
        ))}
        {!items.length ? (
          <Pressable onPress={onEmpty} style={my.person} accessibilityRole="button">
            <View style={my.quickIconSmall}><Ionicons name="add" size={24} color={C.redDark} /></View>
            <View style={{ flex: 1 }}>
              <AppText style={my.rowTitle}>{emptyTitle}</AppText>
              <AppText style={my.rowSub}>{emptyBody}</AppText>
            </View>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function MyHome({ team, teamPlace, teamMatch, action, quick = [], meets, post, notice, notifications = [], onNotifications, children }) {
  const { sport, openPicker, go, me, openPlaces, mode } = useContext(SportContext);
  const [naming, setNaming] = useState(false);
  const [adding, setAdding] = useState(null);
  const unread = notifications.filter((item) => !item.read).length;
  const info = sportInfo(sport || DEFAULT_SPORT);
  const add = (start) => setAdding(start || {});
  const role = mode === "Coach" ? "Coach" : mode === "Referee" ? "Referee" : "";
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }} style={{ backgroundColor: C.cream }}>
      <View style={my.page}>
        <View style={my.top}>
          <Avatar name={me?.nick} color={sportColor(info.key)} onPress={() => (me?.nick ? go("More") : setNaming(true))} />
          <Pressable style={{ flex: 1 }} onPress={() => setNaming(true)} accessibilityRole="button" accessibilityLabel={me?.nick ? `${me.nick}. Change your name` : "Add your name"}>
            <AppText style={my.hello} maxSize={16} numberOfLines={1}>{role || greeting()}</AppText>
            <AppText style={[my.name, !me?.nick && { color: C.red }]} maxSize={27} numberOfLines={1}>{callName(me?.nick) || "Your name?"}</AppText>
          </Pressable>
          <Pressable onPress={openPicker} style={my.sport} accessibilityRole="button" accessibilityLabel={`Sport: ${info.label}. Change sport`}>
            <SportIcon sport={info.key} size={20} color={sportColor(info.key)} />
            <AppText style={my.sportText} maxSize={15} numberOfLines={1}>{info.label}</AppText>
            <Ionicons name="chevron-down" size={14} color={C.muted} />
          </Pressable>
          {unread && onNotifications ? (
            <Pressable onPress={onNotifications} style={my.bell} accessibilityRole="button" accessibilityLabel={`${unread} unread notifications`}>
              <Ionicons name="notifications" size={22} color={C.redDark} />
              <View style={my.bellDot}><AppText style={my.bellText} maxSize={11}>{unread > 9 ? "9+" : unread}</AppText></View>
            </Pressable>
          ) : null}
        </View>
        {notice}
        <OnlineNow />
        <RecordCard sport={info.key} team={team} teamPlace={teamPlace} action={action} />
        <QuickRow items={[...quick, ["add-circle-outline", countsWins(info.key) ? "Add a result" : `Add a ${sessionWord(info.key, 1)}`, () => add()], ["location-outline", info.kind === "partner" ? "Courts" : "Places", openPlaces]].slice(0, 4)} />
        <NextUp sport={info.key} teamMatch={teamMatch} meets={meets} post={post} onAdd={add} />
        <PicturesStrip />
        {children}
        {me?.guest ? (
          <Pressable onPress={me.join} style={my.keep} accessibilityRole="button">
            <Ionicons name="shield-checkmark-outline" size={20} color={C.muted} />
            <AppText style={my.keepText}>Never lose your record.</AppText>
            <AppText style={ex.linkText}>Join free</AppText>
          </Pressable>
        ) : null}
      </View>
      <NameSheet key={`name-${naming}`} open={naming} close={() => setNaming(false)} />
      <AddGameSheet open={Boolean(adding)} start={adding} close={() => setAdding(null)} />
    </ScrollView>
  );
}

// The top of the Me tab: you, your sports, your games.
function MeTop() {
  const { sport, me, pickSport } = useContext(SportContext);
  const [naming, setNaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const info = sportInfo(sport || DEFAULT_SPORT);
  const record = recordFor(me?.journal, info.key);
  const played = SPORTS.map((item) => ({ ...item, played: recordFor(me?.journal, item.key).played })).filter((item) => item.played || item.key === info.key);
  const shown = record.list.slice(0, all ? 100 : 4);
  return (
    <View style={my.page}>
      <View style={my.meTop}>
        <Avatar name={me?.nick} size={76} color={sportColor(info.key)} onPress={() => setNaming(true)} />
        <View style={{ flex: 1 }}>
          <AppText style={my.meName} numberOfLines={2} maxSize={32}>{me?.nick || "Your name"}</AppText>
          <Pressable onPress={() => setNaming(true)} style={my.edit} accessibilityRole="button"><AppText style={ex.linkText}>{me?.nick ? "Change name" : "Add your name"}</AppText></Pressable>
        </View>
      </View>
      {me?.guest ? (
        <MotionPressable style={my.gold} onPress={me.join} accessibilityRole="button">
          <Ionicons name="person-add" size={20} color={C.redDark} />
          <AppText style={my.goldText} maxSize={18}>Join free to keep this</AppText>
        </MotionPressable>
      ) : <><AlertRow />{me?.minor ? null : <OnlineSwitch />}</>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={my.bleed} contentContainerStyle={my.sports}>
        {played.map((item) => {
          const on = item.key === info.key;
          return (
            <MotionPressable key={item.key} onPress={() => (on ? null : pickSport?.(item.key))} style={[my.sportCard, on && { backgroundColor: sportColor(item.key), borderColor: sportColor(item.key) }]} accessibilityRole="button" accessibilityLabel={`${item.label}, ${item.played} ${sessionWord(item.key, item.played)}`}>
              <SportIcon sport={item.key} size={24} color={on ? C.white : sportColor(item.key)} />
              <AppText style={[my.sportNumber, on && { color: C.white }]} maxSize={30}>{item.played}</AppText>
              <AppText style={[my.rowSub, on && { color: C.white }]} maxSize={15}>{item.label}</AppText>
            </MotionPressable>
          );
        })}
      </ScrollView>
      <View style={my.nearRow}>
        <AppText style={[my.title, { flex: 1 }]}>My {info.label.toLowerCase()}</AppText>
        <Pressable onPress={() => setAdding(true)} style={my.pillDark} accessibilityRole="button"><Ionicons name="add" size={18} color={C.white} /><AppText style={my.pillDarkText} maxSize={16}>Add</AppText></Pressable>
      </View>
      <View style={my.list}>
        {shown.map((game, index) => (
          <View key={game.id} style={[my.person, index > 0 && my.personLine]}>
            <View style={[my.badge, { backgroundColor: game.result ? RESULT[game.result][2] : sportColor(info.key) }]}>
              {game.result ? <AppText style={my.badgeText} maxSize={16}>{RESULT[game.result][0]}</AppText> : <Ionicons name="checkmark" size={19} color={C.white} />}
            </View>
            <View style={{ flex: 1 }}>
              <AppText style={my.rowTitle} numberOfLines={1}>{[game.vs ? `v ${game.vs}` : game.result ? RESULT[game.result][1] : game.km ? `${game.km} km` : "Done", game.score].filter(Boolean).join("  ")}</AppText>
              <AppText style={my.rowSub} numberOfLines={1}>{[dateForMessage(game.date), game.goals ? `${game.goals} ${game.goals === 1 ? "goal" : "goals"}` : "", game.place].filter(Boolean).join(" · ")}</AppText>
            </View>
            <Pressable style={my.round} accessibilityRole="button" accessibilityLabel="Remove this game" onPress={() => {
              me.removeGame(game.id);
              toast("Removed from your record.", { label: "Undo", run: () => me.addGame(game) });
            }}><Ionicons name="close" size={20} color={C.muted} /></Pressable>
          </View>
        ))}
        {!shown.length ? <AppText style={[my.rowSub, { padding: 18 }]}>Nothing here yet. Add the last {sessionWord(info.key, 1)} you {countsWins(info.key) ? "played" : "did"}.</AppText> : null}
      </View>
      {record.list.length > 4 ? <Pressable onPress={() => setAll(!all)} style={ex.linkBtn} accessibilityRole="button"><AppText style={ex.linkText}>{all ? "Show fewer" : `See all ${record.list.length}`}</AppText></Pressable> : null}
      <NameSheet key={`name-${naming}`} open={naming} close={() => setNaming(false)} />
      <AddGameSheet open={adding} close={() => setAdding(false)} />
    </View>
  );
}

// Phone alerts: one switch, in plain words. Only shown to people who joined.
function AlertRow({ home }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(Boolean(home));
  useEffect(() => {
    let here = true;
    pushState().then((now) => here && setState(now)).catch(() => {});
    if (home) AsyncStorage.getItem("grassroots.alertsLater").then((later) => here && setHidden(Boolean(later))).catch(() => {});
    return () => { here = false; };
  }, [home]);
  if (!state || state === "none" || hidden || (home && !["off", "install"].includes(state))) return null;
  const flip = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const now = state === "on" ? await turnOffPush() : await turnOnPush();
      setState(now);
      toast(now === "on" ? "Alerts are on." : now === "blocked" ? "Your browser is blocking alerts." : state === "on" ? "Alerts are off." : "Alerts are still off.");
    } catch (problem) {
      toast(plainError(problem) || "Alerts did not turn on. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const words = {
    off: "Your phone rings when a team challenges you.",
    on: "This phone rings when you are challenged.",
    blocked: "Blocked. Open your browser's site settings and allow notifications.",
    install: "On iPhone: press Share, then Add to Home Screen. Open Grassroots from there.",
  }[state];
  return (
    <View style={my.alert}>
      <Ionicons name={state === "on" ? "notifications" : "notifications-outline"} size={26} color={C.redDark} />
      <View style={{ flex: 1 }}>
        <AppText style={my.rowTitle}>Phone alerts</AppText>
        <AppText style={my.rowSub}>{words}</AppText>
      </View>
      {state === "off" || state === "on" ? (
        <Pressable onPress={flip} disabled={busy} style={[my.pillDark, busy && { opacity: 0.6 }]} accessibilityRole="button" accessibilityLabel={state === "on" ? "Turn phone alerts off" : "Turn phone alerts on"}>
          <AppText style={my.pillDarkText} maxSize={16}>{busy ? "Wait" : state === "on" ? "Turn off" : "Turn on"}</AppText>
        </Pressable>
      ) : null}
      {home ? (
        <Pressable onPress={() => { setHidden(true); AsyncStorage.setItem("grassroots.alertsLater", "1").catch(() => {}); }} style={my.round} accessibilityRole="button" accessibilityLabel="Not now"><Ionicons name="close" size={20} color={C.muted} /></Pressable>
      ) : null}
    </View>
  );
}

function PlacesScreen({ close }) {
  useBackLayer(close);
  const { sport } = useContext(SportContext);
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: C.cream }]}>
      <View style={ex.countryTop}>
        <Pressable onPress={close} style={ex.linkBtn} accessibilityRole="button" accessibilityLabel="Back"><Ionicons name="arrow-back" size={25} color={C.ink} /></Pressable>
        <SportIcon sport={sport} size={24} color={C.redDark} />
        <AppText style={ex.sheetTitle}>Where to play</AppText>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}><View style={ex.page}><PlacesToPlay /></View></ScrollView>
    </SafeAreaView>
  );
}

const my = StyleSheet.create({
  page: { width: "100%", maxWidth: 640, alignSelf: "center", paddingHorizontal: 16 },
  top: { flexDirection: "row", alignItems: "center", gap: 11, paddingTop: 16, paddingBottom: 18 },
  hello: { fontSize: 14, fontFamily: F.medium, color: C.muted },
  name: { fontSize: 25, lineHeight: 31, fontFamily: F.black, color: C.redDark, letterSpacing: -0.6 },
  sport: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  sportText: { fontSize: 14, fontFamily: F.bold, color: C.ink },
  bell: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  bellDot: { position: "absolute", top: 3, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", backgroundColor: C.you },
  bellText: { color: C.white, fontSize: 11, fontFamily: F.black },
  card: { borderRadius: 30, borderCurve: "continuous", padding: 20, gap: 16, overflow: "hidden" },
  teamRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  teamName: { color: C.white, fontSize: 20, fontFamily: F.black, letterSpacing: -0.4 },
  numbers: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  big: { color: C.white, fontFamily: F.score, fontSize: 92, lineHeight: 92, letterSpacing: -2, transformOrigin: "left bottom" },
  bigLabel: { color: C.white, fontSize: 16, fontFamily: F.bold },
  mid: { color: C.white, fontSize: 36, lineHeight: 42, fontFamily: F.score },
  cardSoft: { color: "rgba(255,255,255,0.88)", fontSize: 14, fontFamily: F.semibold },
  start: { color: C.white, fontSize: 16, fontFamily: F.semibold },
  dots: { flexDirection: "row", gap: 8 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dotOpen: { borderWidth: 2, borderColor: "rgba(255,255,255,0.45)", borderStyle: "dashed" },
  dotText: { fontSize: 14, fontFamily: F.black },
  onDot: { position: "absolute", right: -1, bottom: -1, width: 15, height: 15, borderRadius: 8, backgroundColor: "#1FA35B", borderWidth: 2.5, borderColor: C.white },
  onSpot: { width: 11, height: 11, borderRadius: 6, backgroundColor: "#1FA35B" },
  onPill: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, marginTop: -8, marginBottom: 10, paddingHorizontal: 14, borderRadius: 22, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  onText: { fontSize: 15, fontFamily: F.bold, color: C.ink },
  picRow: { gap: 10, paddingHorizontal: 16 },
  picTile: { width: 124, height: 124, borderRadius: 22, borderCurve: "continuous", overflow: "hidden", backgroundColor: "#E6E9F1" },
  picAdd: { width: 92, alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  picFill: { width: "100%", height: "100%" },
  picBox: { borderRadius: 20, borderCurve: "continuous", overflow: "hidden", backgroundColor: "#E6E9F1" },
  picName: { fontSize: 15, fontFamily: F.bold, color: C.ink },
  picPick: { minHeight: 150, width: "100%", borderRadius: 22, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#EEF2FB", borderWidth: 1.5, borderStyle: "dashed", borderColor: "#AEB9D6" },
  tick: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  tickText: { flex: 1, fontSize: 15, lineHeight: 21, fontFamily: F.semibold, color: C.ink },
  viewer: { flex: 1, backgroundColor: "#07101F" },
  viewerTop: { flexDirection: "row", alignItems: "center", padding: 12 },
  viewerBtn: { minWidth: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.16)" },
  viewerTitle: { color: C.white, fontSize: 20, fontFamily: F.black },
  viewerText: { color: C.white, fontSize: 16, lineHeight: 22, fontFamily: F.regular },
  viewerSoft: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontFamily: F.semibold },
  askLabel: { fontSize: 18, fontFamily: F.black, color: C.ink },
  ageBtn: { flex: 1, minHeight: 54, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  ageOn: { backgroundColor: C.redDark, borderColor: C.redDark },
  ageText: { fontSize: 15, fontFamily: F.bold, color: C.ink, textAlign: "center" },
  ageNote: { fontSize: 15, lineHeight: 21, fontFamily: F.semibold, color: C.ink },
  readBtn: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  readText: { fontSize: 15, fontFamily: F.bold, color: C.red },
  swipe: { borderRadius: 30, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line, overflow: "hidden", userSelect: "none", touchAction: "pan-y", shadowColor: C.shell, shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  swipeTop: { flexDirection: "row", alignItems: "center", gap: 14, padding: 18 },
  swipeFace: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.white, alignItems: "center", justifyContent: "center" },
  swipeInitials: { fontSize: 27, fontFamily: F.black },
  swipeName: { color: C.white, fontSize: 25, lineHeight: 30, fontFamily: F.black, letterSpacing: -0.5 },
  swipeSub: { color: "rgba(255,255,255,0.92)", fontSize: 16, fontFamily: F.semibold },
  swipeBody: { padding: 18, gap: 13 },
  swipeNumber: { fontSize: 22, fontFamily: F.black, color: C.redDark, fontVariant: ["tabular-nums"] },
  swipeInfo: { flexShrink: 1, fontSize: 16, lineHeight: 23, fontFamily: F.semibold, color: C.ink },
  whyRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  why: { minHeight: 34, paddingHorizontal: 13, borderRadius: 17, justifyContent: "center", backgroundColor: "#E9F3EC" },
  whyText: { fontSize: 14, fontFamily: F.bold, color: "#12512A" },
  goodRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  stamp: { position: "absolute", right: 14, top: 12, paddingHorizontal: 12, minHeight: 36, borderRadius: 12, borderWidth: 2.5, borderColor: C.white, backgroundColor: "rgba(7,20,51,0.55)", justifyContent: "center" },
  stampText: { color: C.white, fontSize: 16, fontFamily: F.black },
  swipeButtons: { flexDirection: "row", gap: 10 },
  noBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 60, borderRadius: 30, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  noText: { fontSize: 17, fontFamily: F.bold, color: C.ink },
  yesBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 60, borderRadius: 30, backgroundColor: C.gold },
  star: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  doorSecond: { minHeight: 52, marginTop: 12, borderRadius: 26, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  doorNote: { marginTop: 14, textAlign: "center", fontSize: 14, lineHeight: 20, color: C.muted, fontFamily: F.semibold },
  doorSecondText: { fontSize: 17, fontFamily: F.bold, color: C.redDark },
  alert: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14, padding: 14, borderRadius: 22, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  gold: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, minHeight: 56, paddingHorizontal: 18, borderRadius: 28, backgroundColor: C.gold },
  goldText: { color: C.redDark, fontSize: 17, fontFamily: F.black },
  quick: { flexDirection: "row", justifyContent: "space-around", marginTop: 20 },
  quickItem: { flex: 1, alignItems: "center", gap: 8, paddingHorizontal: 2 },
  quickIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  quickIconSmall: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FB" },
  quickText: { fontSize: 14, fontFamily: F.semibold, color: C.ink, textAlign: "center" },
  section: { marginTop: 26, gap: 10 },
  title: { fontSize: 20, fontFamily: F.black, color: C.redDark, letterSpacing: -0.4, flexShrink: 1 },
  nearRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  nearPress: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  list: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  person: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingHorizontal: 14, paddingVertical: 10 },
  personLine: { borderTopWidth: 1, borderTopColor: "#ECE8DD" },
  rowTitle: { fontSize: 16, fontFamily: F.bold, color: C.ink },
  rowSub: { fontSize: 14, fontFamily: F.medium, color: C.muted, marginTop: 1 },
  nextCard: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, padding: 12, borderRadius: 24, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  dateBox: { width: 54, height: 58, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dateDay: { color: C.white, fontSize: 14, fontFamily: F.semibold },
  dateNumber: { color: C.white, fontSize: 26, lineHeight: 28, fontFamily: F.score },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pillDark: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.redDark, justifyContent: "center" },
  pillDarkText: { color: C.white, fontSize: 15, fontFamily: F.bold },
  pillSoft: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: "center", backgroundColor: "#EEF2FB" },
  pillSoftText: { color: C.redDark, fontSize: 15, fontFamily: F.bold },
  keep: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, minHeight: 48, marginTop: 24, justifyContent: "center" },
  keepText: { fontSize: 14, fontFamily: F.medium, color: C.muted },
  sheetTitle: { fontSize: 24, fontFamily: F.black, color: C.redDark, letterSpacing: -0.5 },
  ask: { fontSize: 16, fontFamily: F.bold, color: C.ink },
  input: { minHeight: 54, minWidth: 0, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, fontSize: 17, fontFamily: F.semibold, color: C.ink },
  results: { flexDirection: "row", gap: 10 },
  result: { flex: 1, minHeight: 88, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, alignItems: "center", justifyContent: "center", gap: 6 },
  resultText: { fontSize: 17, fontFamily: F.black, color: C.ink },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  step: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FB" },
  stepNumber: { minWidth: 34, textAlign: "center", fontSize: 28, fontFamily: F.score, color: C.ink },
  meTop: { flexDirection: "row", alignItems: "center", gap: 16, paddingTop: 22, paddingBottom: 18 },
  meName: { fontSize: 29, lineHeight: 34, fontFamily: F.black, color: C.redDark, letterSpacing: -0.8 },
  edit: { minHeight: 36, justifyContent: "center", alignSelf: "flex-start" },
  bleed: { marginHorizontal: -16, marginTop: 16, marginBottom: 12 },
  sports: { gap: 10, paddingHorizontal: 16 },
  sportCard: { minWidth: 104, padding: 14, borderRadius: 22, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  sportNumber: { fontSize: 30, lineHeight: 36, fontFamily: F.score, color: C.ink, marginTop: 6 },
  badge: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  badgeText: { color: C.white, fontSize: 16, fontFamily: F.black },
});

// Team sports: a player, a coach, a referee, or someone still looking.
function ExploreHome({ team, teams = [], leagues = [], data, notifications = [], onNotifications, onToggleAvailability, onFindTeam, onPostDate, matches = [] }) {
  const { sport, go, startTeam, makeGame, mode, place, me } = useContext(SportContext);
  const coaching = mode === "Coach" && team;
  const today = dayKey(new Date());
  const teamMatch = team
    ? matches.filter((item) => item.participantTeamIds?.includes(team.id) && item.status === "confirmed" && item.matchDate >= today).sort((x, y) => `${x.matchDate}${x.kickoff}`.localeCompare(`${y.matchDate}${y.kickoff}`))[0]
    : null;
  const local = place && !place.guess ? teams.filter((item) => inTown(item.area, place)) : teams;
  const table = rankTeams(local.length ? local : teams, (item) => item.stats);
  const spot = team ? table.findIndex((entry) => entry.team.id === team.id) : -1;
  const action =
    mode === "Referee"
      ? { title: "See requests", icon: "flag", press: () => go("Appointments") }
      : coaching
        ? { title: "Find a team to play", icon: "search", press: onFindTeam || (() => go("Teams")) }
        : mode === "Coach"
          ? { title: "Create your team", icon: "add", press: () => go("Teams") }
          : { title: "Make a game", icon: "flash", press: () => makeGame(null) };
  const quick =
    mode === "Referee"
      ? [onToggleAvailability && [data?.availability ? "pause-outline" : "play-outline", data?.availability ? "Pause requests" : "Accept requests", onToggleAvailability]]
      : coaching
        ? [onPostDate && ["calendar-outline", "Post a free date", onPostDate], ["flash-outline", "Make a game", () => makeGame(null)]]
        : [team || mode === "Coach" ? ["flash-outline", mode === "Coach" ? "Make a game" : "My team", () => (mode === "Coach" ? makeGame(null) : go("Teams"))] : ["shield-outline", "Start a team", startTeam], ["ribbon-outline", "Coaches", () => go("Coaches")]];
  return (
    <MyHome
      team={coaching ? team : null}
      teamPlace={spot >= 0 && Number(team.stats?.matches) ? `${ordinal(spot + 1)} of ${table.length} in the table` : String(team?.area || "").split(",")[0]}
      teamMatch={teamMatch}
      action={action}
      quick={quick.filter(Boolean)}
      notifications={notifications}
      onNotifications={onNotifications}
    >
      {coaching && !me?.guest ? <AlertRow home /> : null}
      <RankingsPreview teams={teams} team={team} leagues={leagues} />
    </MyHome>
  );
}

const row = { flexDirection: "row", alignItems: "center" };
const ex = StyleSheet.create({
  grab: { height: 26, marginTop: -12, marginBottom: 2, alignItems: "center", justifyContent: "center", cursor: "grab", userSelect: "none", touchAction: "none" },
  grabBar: { width: 44, height: 5, borderRadius: 3, backgroundColor: "#C9CEDA" },
  week: { padding: 14, borderRadius: 20, borderCurve: "continuous", backgroundColor: C.white, borderWidth: 1, borderColor: C.line, gap: 12 },
  weekTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  weekArrow: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FB" },
  weekDays: { flexDirection: "row" },
  weekDay: { flex: 1, alignItems: "center", gap: 6, minHeight: 72 },
  weekName: { fontSize: 14, fontFamily: F.semibold, color: C.muted },
  weekDot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2FB" },
  weekDotOn: { backgroundColor: C.redDark },
  weekNumber: { fontSize: 16, fontFamily: F.black, color: C.ink, fontVariant: ["tabular-nums"] },
  weekToday: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.you },
  gameCard: { flexDirection: "row", alignItems: "center", gap: 14, marginHorizontal: 16, marginTop: 14, padding: 16, borderRadius: 18, backgroundColor: "#FFF6D9", borderWidth: 2, borderColor: C.gold },
  gameTitle: { fontSize: 19, fontFamily: F.black, color: C.redDark, letterSpacing: -0.3 },
  bookTag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, minHeight: 32, borderRadius: 16, backgroundColor: C.gold },
  bookTagText: { fontSize: 14, fontFamily: F.black, color: C.redDark },
  linksRow: { flexDirection: "row", flexWrap: "wrap", columnGap: 22 },
  sheetShade: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(7,20,51,0.55)" },
  sheet: { maxHeight: "86%", width: "100%", maxWidth: 620, alignSelf: "center", padding: 18, paddingBottom: 26, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: C.cream },
  sheetTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  sheetTitle: { flexShrink: 1, fontSize: 21, lineHeight: 26, fontFamily: F.black, color: C.ink, letterSpacing: -0.3 },
  sheetClose: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "#E6E9F1" },
  sheetActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bigBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, minHeight: 54, borderRadius: 14, backgroundColor: C.gold },
  bigBtnText: { fontSize: 17, fontFamily: F.black, color: C.redDark },
  smallBtn: { flexGrow: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, minHeight: 50, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white },
  smallBtnText: { fontSize: 15, fontFamily: F.bold, color: C.redDark },
  gameForm: { padding: 16, paddingTop: 4, gap: 12, width: "100%", maxWidth: 820, alignSelf: "center" },
  askTitle: { fontSize: 20, fontFamily: F.black, color: C.ink, marginTop: 14 },
  chip: { minHeight: 48, maxWidth: 260, paddingHorizontal: 17, borderRadius: 24, justifyContent: "center", backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  chipOn: { backgroundColor: C.redDark, borderColor: C.redDark },
  chipText: { fontSize: 16, fontFamily: F.bold, color: C.ink },
  chipTextOn: { color: C.white },
  gameFoot: { padding: 16, paddingBottom: 8, gap: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white },
  gameSum: { fontSize: 16, fontFamily: F.bold, color: C.ink, textAlign: "center" },
  waBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 56, borderRadius: 16, backgroundColor: C.green, width: "100%", maxWidth: 620, alignSelf: "center" },
  waText: { fontSize: 18, fontFamily: F.black, color: C.white },
  copyBtn: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  inviteBall: { width: 96, height: 96, borderRadius: 48, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", marginTop: 18 },
  inviteBody: { padding: 16, gap: 14 },
  inviteRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  inviteMain: { fontSize: 19, fontFamily: F.black, color: C.ink },
  page: { width: "100%", maxWidth: 820, alignSelf: "center" },
  modes: { flexDirection: "row", marginHorizontal: 16, marginTop: 14, padding: 4, borderRadius: 14, backgroundColor: "#E6E9F1" },
  mode: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  modeOn: { backgroundColor: C.redDark },
  modeText: { fontSize: 15, fontFamily: F.bold, color: C.redDark },
  modeTextOn: { color: C.white },
  modeLine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12, paddingHorizontal: 18 },
  modeLeave: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 44 },
  switchRows: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18, gap: 8 },
  startRow: { marginBottom: 14 },
  hero: { marginHorizontal: 16, marginTop: 14, borderRadius: 20, overflow: "hidden", backgroundColor: C.redDark },
  heroPhoto: { width: "100%", height: 176 },
  heroBody: { padding: 18 },
  where: { ...row, gap: 5, alignSelf: "flex-start", maxWidth: "100%", minHeight: 28 },
  whereText: { color: C.gold, fontSize: 15, fontFamily: F.bold, flexShrink: 1 },
  heroTitle: { color: C.white, fontSize: 27, lineHeight: 32, fontFamily: F.black, letterSpacing: -0.5, marginTop: 6 },
  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 },
  heroPrimary: { flexGrow: 1, minHeight: 50, borderRadius: 14, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  heroPrimaryText: { color: C.redDark, fontSize: 16, fontFamily: F.black },
  heroSecondary: { flexGrow: 1, minHeight: 50, borderRadius: 14, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)", alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  heroSecondaryText: { color: C.white, fontSize: 16, fontFamily: F.bold },
  section: { paddingHorizontal: 16, paddingTop: 26, gap: 10 },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontFamily: F.black, color: C.ink, letterSpacing: -0.3 },
  bleed: { marginHorizontal: -16 },
  sportsRow: { paddingHorizontal: 16, gap: 10 },
  sportChip: { width: 104, alignItems: "center", gap: 8, paddingVertical: 16, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  sportChipText: { fontSize: 14, fontFamily: F.bold, color: C.ink },
  teamCard: { width: 148, padding: 14, gap: 6, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  teamName: { fontSize: 15, fontFamily: F.bold, color: C.ink, marginTop: 4 },
  firstCard: { ...row, gap: 12, padding: 16, borderRadius: 16, backgroundColor: "#FFF6D9", borderWidth: 1, borderColor: C.gold },
  firstIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  placeRow: { ...row, gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  pin: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#EEF2FB", alignItems: "center", justifyContent: "center" },
  placeName: { fontSize: 16, fontFamily: F.bold, color: C.ink },
  placeSub: { fontSize: 14, fontFamily: F.medium, color: C.muted, marginTop: 1 },
  hint: { fontSize: 15, lineHeight: 21, fontFamily: F.medium, color: C.muted },
  credit: { fontSize: 14, fontFamily: F.regular, color: C.muted },
  linkBtn: { minHeight: 44, minWidth: 44, justifyContent: "center", alignSelf: "flex-start" },
  linkText: { fontSize: 15, fontFamily: F.bold, color: C.red },
  emptyBtn: { marginTop: 14, minHeight: 46, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  emptyBtnText: { fontSize: 15, fontFamily: F.black, color: C.redDark },
  searchRow: { ...row, gap: 8 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 52, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 14, fontSize: 16, fontFamily: F.medium, color: C.ink },
  searchBtn: { width: 52, height: 52, borderRadius: 14, backgroundColor: C.redDark, alignItems: "center", justifyContent: "center" },
  pickBody: { padding: 16, gap: 14 },
  locateBtn: { ...row, gap: 10, minHeight: 54, justifyContent: "center", borderRadius: 14, backgroundColor: C.gold },
  locateText: { fontSize: 17, fontFamily: F.black, color: C.redDark },
  skip: { minHeight: 44, paddingHorizontal: 14, justifyContent: "center" },
  skipText: { color: C.white, fontSize: 16, fontFamily: F.bold },
  countryTop: { ...row, gap: 8, padding: 12 },
  countryRow: { ...row, justifyContent: "space-between", gap: 12, minHeight: 54, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: C.line },
  phoneRow: { flexDirection: "row", gap: 8 },
  phoneCode: { ...row, gap: 4, paddingHorizontal: 12, minHeight: 50, borderRadius: 8, borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  phoneCodeText: { fontSize: 16, fontFamily: F.bold, color: C.ink },
  townCard: { ...row, gap: 12, padding: 14, borderRadius: 14, backgroundColor: "#EEF2FB" },
  townName: { fontSize: 18, fontFamily: F.black, color: C.ink },
  townSub: { fontSize: 14, fontFamily: F.medium, color: C.muted },
});
const wl = StyleSheet.create({
  hero: { overflow: "hidden", backgroundColor: C.redDark },
  photo: { position: "absolute", left: 0, top: "-32%", width: "100%", height: "135%" },
  photoWide: { top: "-60%", height: "190%" },
  shade: { position: "absolute", left: 0, top: 0 },
  inner: { flex: 1, padding: 22, paddingBottom: 26 },
  innerWide: { width: "100%", maxWidth: 1100, alignSelf: "center", paddingBottom: 56 },
  bar: { ...row, gap: 10 },
  mark: { width: 44, height: 44, borderRadius: 11 },
  brand: { flex: 1, color: C.white, fontSize: 19, fontFamily: F.black },
  title: { color: C.white, fontSize: 48, lineHeight: 50, fontFamily: F.black, letterSpacing: -1.6 },
  titleWide: { fontSize: 76, lineHeight: 78 },
  sub: { color: C.white, fontSize: 17, lineHeight: 25, fontFamily: F.medium, marginTop: 12, maxWidth: 460 },
  primary: { ...row, justifyContent: "center", gap: 10, minHeight: 58, borderRadius: 16, backgroundColor: C.gold, marginTop: 22, maxWidth: 460 },
  primaryText: { color: C.redDark, fontSize: 18, fontFamily: F.black },
  secondary: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 6, maxWidth: 460 },
  secondaryText: { color: C.white, fontSize: 16, fontFamily: F.bold },
  cards: { padding: 16, paddingTop: 22, gap: 14 },
  cardsWide: { flexDirection: "row", maxWidth: 1130, width: "100%", alignSelf: "center" },
  card: { borderRadius: 20, overflow: "hidden", backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  cardPhoto: { width: "100%", height: 190 },
  cardBody: { padding: 16 },
  cardTitle: { fontSize: 20, fontFamily: F.black, color: C.ink, letterSpacing: -0.3 },
  cardCopy: { fontSize: 15, fontFamily: F.medium, color: C.muted, marginTop: 3 },
  sports: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  sport: { ...row, gap: 7, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20, backgroundColor: "#EEF2FB" },
  sportText: { fontSize: 14, fontFamily: F.bold, color: C.redDark },
  foot: { ...row, flexWrap: "wrap", justifyContent: "center", gap: 18, padding: 22 },
});

// One sport's own pages: Home, Partners (tennis), Groups (running etc.), Coaches.
function SportFacet({
  section,
  sport,
  currentUid,
  guest,
  onNeedAccount,
  profileName,
  trainers = [],
  classes = [],
  grounds = [],
  partnerPosts = [],
  groups = [],
  loading,
  error,
  onRefresh,
  myTrainer,
  onSaveTrainer,
  onCreateClass,
  onSetMembership,
  onSetClassOpen,
  onDeleteClass,
  onSavePartner,
  onDeletePartner,
  onCreateGroup,
  onSetGroupMembership,
  onDeleteGroup,
  onGoTo,
  onMessage,
  onReport,
  onCreateGround,
  publicProfiles = [],
  notifications = [],
}) {
  const explore = useContext(SportContext);
  const [form, setForm] = useState(null);
  const [coachView, setCoachView] = useState("classes");
  const [notice, setNotice] = useState("");
  const info = sportInfo(sport);
  const openForm = (name) => (guest ? onNeedAccount() : explore.me?.minor && ["partner", "group", "trainer", "class"].includes(name) ? toast(ASK_PARENT) : setForm(name));
  const closeForm = (saved, message) => {
    setForm(null);
    if (saved && message) setNotice(message);
  };
  const myPartnerPost = partnerPosts.find((post) => post.ownerId === currentUid && post.sport === sport);
  if (form === "trainer")
    return <TrainerForm initial={myTrainer} defaultSport={sport} profileName={profileName} onSave={onSaveTrainer} close={(saved) => closeForm(saved, "You are registered as a coach. Now post a group class.")} />;
  if (form === "class")
    return <ClassForm trainer={myTrainer} defaultSport={sport} onSave={onCreateClass} close={(saved) => closeForm(saved, "Class posted. Share it on WhatsApp to fill the spots.")} />;
  if (form === "place")
    return <PlaceForm defaultSports={[sport]} onSave={onCreateGround} close={(saved) => closeForm(saved, "Place added. Thank you.")} />;
  if (form === "partner")
    return <PartnerForm sport={sport} initial={myPartnerPost} profileName={profileName} onSave={onSavePartner} onDelete={onDeletePartner} close={(saved) => closeForm(saved, "Posted. Players near you can now ask you to play.")} />;
  if (form === "group")
    return <GroupForm sport={sport} profileName={profileName} onSave={onCreateGroup} close={(saved) => closeForm(saved, "Group started. Share it on WhatsApp so people join.")} />;

  const shared = { currentUid, guest, onNeedAccount };
  const sportClasses = classes.filter((item) => item.sport === sport).sort((a, b) => (b.ownerId === currentUid) - (a.ownerId === currentUid) || spotsLeft(b) - spotsLeft(a));
  const sportCoaches = trainers.filter((item) => (item.sports || []).includes(sport));
  const sportPartners = partnerPosts.filter((item) => item.sport === sport).sort((a, b) => (b.ownerId === currentUid) - (a.ownerId === currentUid));
  const sportGroups = groups.filter((item) => item.sport === sport).sort((a, b) => (b.ownerId === currentUid) - (a.ownerId === currentUid) || (b.memberCount || 0) - (a.memberCount || 0));
  const coachesThis = myTrainer && (myTrainer.sports || []).includes(sport);
  const classCount = (uid) => classes.filter((item) => item.ownerId === uid).length;
  const mine = [
    ...sportClasses.filter((item) => (item.memberIds || []).includes(currentUid)).map((item) => ({ id: item.id, title: item.title, when: item, go: "Coaches" })),
    ...sportGroups.filter((item) => (item.memberIds || []).includes(currentUid)).map((item) => ({ id: item.id, title: item.name, when: item, go: "Groups" })),
  ];
  const header = (
    <BrandHeader
      title={section === "Partners" ? "PLAYERS" : section.toUpperCase()}
      notificationCount={notifications.filter((item) => !item.read).length}
    />
  );
  const noticeBox = notice ? (
    <Pressable style={tr.notice} onPress={() => setNotice("")} accessibilityRole="button" accessibilityLabel="Dismiss">
      <Ionicons name="checkmark-circle" size={20} color={C.green} />
      <AppText style={tr.noticeText}>{notice}</AppText>
      <Ionicons name="close" size={18} color={C.muted} />
    </Pressable>
  ) : null;
  const errorBox = error ? (
    <View style={tr.errorBox}>
      <AppText style={tr.error}>{error}</AppText>
      <Pressable style={tr.secondaryBtn} onPress={onRefresh} accessibilityRole="button">
        <Ionicons name="refresh" size={18} color={C.red} />
        <AppText style={tr.secondaryText}>Try again</AppText>
      </Pressable>
    </View>
  ) : null;
  const spinner = loading && !trainers.length && !classes.length && !partnerPosts.length && !groups.length ? <SportWait /> : null;
  const primary = info.kind === "partner"
    ? { title: myPartnerPost ? "Your post is live" : "I want to play", body: myPartnerPost ? "Edit it, or remove it once you have a partner." : "Post your level, days and place. Players ask you to play.", icon: myPartnerPost ? "create-outline" : "add", action: () => openForm("partner") }
    : { title: "Start a group", body: "Pick a meeting place, days and time. People near you join.", icon: "add", action: () => openForm("group") };

  let body = null;
  if (section === "Home") {
    const partner = info.kind === "partner";
    return (
      <MyHome
        action={partner
          ? { title: "Find a match", icon: "people", press: () => onGoTo("Partners") }
          : { title: "Join a group", icon: "people", press: () => onGoTo("Groups") }}
        quick={[["flash-outline", partner ? "Invite a friend" : "Invite friends", () => explore.makeGame(null)]]}
        meets={mine}
        post={myPartnerPost}
        notifications={notifications}
        notice={<>{noticeBox}{errorBox}</>}
      >
        {spinner}
        {partner ? (
          <PeopleNear kind="Players" items={sportPartners.filter((item) => item.ownerId !== currentUid)} onAll={() => onGoTo("Partners")} emptyTitle="Be the first" emptyBody="Post that you want to play" onEmpty={primary.action} />
        ) : (
          <PeopleNear kind="Groups" items={sportGroups} onAll={() => onGoTo("Groups")} emptyTitle={`Start the first ${info.label.toLowerCase()} group`} emptyBody="Pick a place, days and time" onEmpty={primary.action} />
        )}
      </MyHome>
    );
  } else if (section === "Partners") {
    body = (
      <>
        {noticeBox}
        {errorBox}
        <FindPlayers key={`${sport}-${myPartnerPost ? "in" : "out"}`} onPost={primary.action} onMessage={onMessage} />
        <View style={[tr.list, { paddingTop: 26 }]}>
          <AppText style={my.title}>Everyone</AppText>
          <MotionPressable style={tr.bigCta} onPress={primary.action} accessibilityRole="button">
            <View style={tr.bigCtaIcon}><Ionicons name={primary.icon} size={24} color={C.redDark} /></View>
            <View style={{ flex: 1 }}>
              <AppText style={tr.bigCtaTitle}>{primary.title}</AppText>
              <AppText style={tr.bigCtaBody}>{primary.body}</AppText>
            </View>
          </MotionPressable>
          {spinner}
          {sportPartners.length ? sportPartners.map((post) => (
            <PartnerCard key={post.id} post={post} mine={post.ownerId === currentUid} {...shared} onMessage={onMessage} onEdit={() => openForm("partner")} />
          )) : !loading ? <EmptyTrain icon="people-outline" title="No players posted yet." body={`Be the first. Post that you want to play ${info.label.toLowerCase()}.`} /> : null}
        </View>
      </>
    );
  } else if (section === "Groups") {
    body = (
      <>
        {noticeBox}
        {errorBox}
        <View style={tr.list}>
          <MotionPressable style={tr.bigCta} onPress={primary.action} accessibilityRole="button">
            <View style={tr.bigCtaIcon}><Ionicons name="add" size={24} color={C.redDark} /></View>
            <View style={{ flex: 1 }}>
              <AppText style={tr.bigCtaTitle}>{primary.title}</AppText>
              <AppText style={tr.bigCtaBody}>{primary.body}</AppText>
            </View>
          </MotionPressable>
          {spinner}
          {sportGroups.length ? sportGroups.map((item) => (
            <GroupCard key={item.id} item={item} {...shared} onSetMembership={onSetGroupMembership} onDelete={onDeleteGroup} onMessage={onMessage} publicProfiles={publicProfiles} />
          )) : !loading ? <EmptyTrain icon="people-circle-outline" title={`No ${info.label.toLowerCase()} groups yet.`} body="Start one and share it on WhatsApp." /> : null}
        </View>
      </>
    );
  } else {
    body = (
      <>
        {noticeBox}
        <View style={tr.segment}>
          {[["classes", "Classes", "people-outline"], ["coaches", "Coaches", "ribbon-outline"]].map(([key, label, icon]) => (
            <Pressable key={key} onPress={() => setCoachView(key)} style={[tr.segmentItem, coachView === key && tr.segmentItemOn]} accessibilityRole="tab" accessibilityState={{ selected: coachView === key }}>
              <Ionicons name={icon} size={18} color={coachView === key ? C.white : C.redDark} />
              <AppText style={[tr.segmentText, coachView === key && tr.segmentTextOn]}>{label}</AppText>
            </Pressable>
          ))}
        </View>
        {errorBox}
        <View style={tr.list}>
          <MotionPressable style={tr.bigCta} onPress={() => openForm(coachesThis ? "class" : "trainer")} accessibilityRole="button">
            <View style={tr.bigCtaIcon}><Ionicons name={coachesThis ? "megaphone-outline" : "ribbon-outline"} size={22} color={C.redDark} /></View>
            <View style={{ flex: 1 }}>
              <AppText style={tr.bigCtaTitle}>{coachesThis ? `Post a ${info.label.toLowerCase()} class` : `Do you coach ${info.label.toLowerCase()}?`}</AppText>
              <AppText style={tr.bigCtaBody}>{coachesThis ? "People join in one tap. Share it on WhatsApp." : "Register free. People near you will find you."}</AppText>
            </View>
          </MotionPressable>
          {spinner}
          {coachView === "classes"
            ? sportClasses.length ? sportClasses.map((item) => (
                <ClassCard key={item.id} item={item} {...shared} onSetMembership={onSetMembership} onSetClassOpen={onSetClassOpen} onDeleteClass={onDeleteClass} onMessage={onMessage} publicProfiles={publicProfiles} />
              )) : !loading ? <EmptyTrain icon="people-outline" title={`No ${info.label.toLowerCase()} classes yet.`} body="When coaches post classes near you, they show here." /> : null
            : sportCoaches.length ? sportCoaches.map((trainer) => (
                <CoachCard key={trainer.id} trainer={trainer} classCount={classCount(trainer.ownerId)} {...shared} onMessage={onMessage} onReport={onReport} onEdit={() => openForm("trainer")} />
              )) : !loading ? <EmptyTrain icon="ribbon-outline" title={`No ${info.label.toLowerCase()} coaches yet.`} body="Coaches register free and get students near them." /> : null}
        </View>
      </>
    );
  }
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
      {header}
      {body}
    </ScrollView>
  );
}

const sp = StyleSheet.create({
  top: { backgroundColor: C.redDark, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  mark: { width: 44, height: 44, borderRadius: 11 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  title: { color: C.white, fontSize: 30, fontFamily: F.black, letterSpacing: -0.6, marginTop: 20 },
  sub: { color: C.shellMuted, fontSize: 15, fontFamily: F.medium, lineHeight: 22, marginTop: 8 },
  group: { paddingHorizontal: 16, paddingTop: 28 },
  groupTitle: { fontSize: 19, fontFamily: F.black, color: C.ink },
  groupSub: { fontSize: 14, fontFamily: F.medium, color: C.muted, marginTop: 2, marginBottom: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { alignItems: "center", paddingVertical: 16, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  tileOn: { borderColor: C.gold, borderWidth: 2 },
  iconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#EEF2FB", alignItems: "center", justifyContent: "center" },
  iconWrapOn: { backgroundColor: "#FFF1BF" },
  tileLabel: { marginTop: 10, fontSize: 14, fontFamily: F.bold, color: C.ink },
  roleSport: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 },
  roleSportText: { color: C.gold, fontSize: 15, fontFamily: F.bold },
  roleList: { padding: 16, gap: 12 },
  roleRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 16, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, minHeight: 84 },
  roleRowOn: { borderColor: C.gold, borderWidth: 2 },
  roleIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#EEF2FB", alignItems: "center", justifyContent: "center" },
  roleTitle: { fontSize: 17, fontFamily: F.black, color: C.ink },
  roleBody: { fontSize: 14, fontFamily: F.medium, color: C.muted, marginTop: 3, lineHeight: 20 },
});

const EmptyTrain = ({ icon, title, body, action, onAction }) => (
  <View style={tr.empty}>
    <Ionicons name={icon} size={34} color={C.red} />
    <AppText style={tr.emptyTitle}>{title}</AppText>
    <AppText style={tr.emptyBody}>{body}</AppText>
    {action ? (
      <MotionPressable style={tr.joinBtn} onPress={onAction} accessibilityRole="button">
        <AppText style={tr.joinText}>{action.toUpperCase()}</AppText>
      </MotionPressable>
    ) : null}
  </View>
);

const tr = StyleSheet.create({
  sportGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  sportTile: {
    width: "23%",
    minWidth: 74,
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  sportTileCompact: { width: "22%", minWidth: 68, paddingVertical: 8 },
  sportTileOn: { borderColor: C.red, backgroundColor: "#EEF2FB" },
  sportEmoji: { fontSize: 26, lineHeight: 32 },
  sportLabel: { marginTop: 2, fontSize: 12, fontFamily: F.semibold, color: C.ink },
  sportLabelOn: { color: C.red, fontFamily: F.black },
  sportTick: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, gap: 8 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  filterChipOn: { backgroundColor: C.redDark, borderColor: C.redDark },
  filterEmoji: { fontSize: 17 },
  filterText: { fontSize: 13, fontFamily: F.semibold, color: C.ink },
  filterTextOn: { color: C.white },
  segment: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    overflow: "hidden",
  },
  segmentItem: { flex: 1, minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  segmentItemOn: { backgroundColor: C.red },
  segmentText: { fontSize: 13, fontFamily: F.bold, color: C.redDark },
  segmentTextOn: { color: C.white },
  hero: { marginHorizontal: 16, marginTop: 12, padding: 18, borderRadius: 16, backgroundColor: C.redDark },
  heroEyebrow: { color: C.gold, fontSize: 11, fontFamily: F.black, letterSpacing: 1.4 },
  heroTitle: { color: C.white, fontSize: 22, fontFamily: F.black, marginTop: 6, letterSpacing: -0.3 },
  heroBody: { color: C.shellMuted, fontSize: 14, fontFamily: F.medium, marginTop: 6, lineHeight: 20 },
  heroActions: { flexDirection: "row", gap: 10, marginTop: 14, flexWrap: "wrap" },
  heroPrimary: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.gold, paddingHorizontal: 16, minHeight: 46, borderRadius: 10 },
  heroPrimaryText: { color: C.redDark, fontSize: 14, fontFamily: F.black },
  heroSecondary: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)", paddingHorizontal: 16, minHeight: 46, borderRadius: 10 },
  heroSecondaryText: { color: C.white, fontSize: 14, fontFamily: F.bold },
  notice: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: "#F0FAF4", borderWidth: 1, borderColor: "#B8DEC8" },
  noticeText: { flex: 1, color: "#17633B", fontSize: 13, fontFamily: F.semibold },
  joinedStrip: { marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: "#FFF8DD", borderWidth: 1, borderColor: "#F0DA8A" },
  joinedStripTitle: { fontSize: 11, fontFamily: F.black, color: "#7A5B00", letterSpacing: 1 },
  joinedStripItem: { fontSize: 14, fontFamily: F.semibold, color: C.ink, marginTop: 4 },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  card: { backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14, gap: 6 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
  cardEmoji: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#EEF2FB", alignItems: "center", justifyContent: "center" },
  cardEmojiText: { fontSize: 26 },
  cardTitle: { fontSize: 16, fontFamily: F.black, color: C.ink },
  cardSub: { fontSize: 13, fontFamily: F.medium, color: C.muted, marginTop: 2 },
  coachAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.redDark, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.gold },
  coachAvatarText: { color: C.white, fontSize: 16, fontFamily: F.black },
  spotsBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: "#E7F5EC" },
  spotsBadgeFull: { backgroundColor: "#F3E3E5" },
  spotsText: { fontSize: 12, fontFamily: F.black, color: C.green },
  spotsTextFull: { color: C.danger },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoText: { flex: 1, fontSize: 14, fontFamily: F.medium, color: C.ink },
  infoTextStrong: { fontFamily: F.bold },
  tagRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2 },
  tag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: "#F1EEE6" },
  tagText: { fontSize: 12, fontFamily: F.semibold, color: C.muted },
  notes: { fontSize: 13, fontFamily: F.medium, color: C.muted, lineHeight: 19 },
  kidsNote: { flexDirection: "row", gap: 8, alignItems: "flex-start", padding: 10, borderRadius: 10, backgroundColor: "#F0FAF4", marginTop: 4 },
  kidsNoteText: { flex: 1, fontSize: 13, fontFamily: F.medium, color: "#17633B", lineHeight: 18 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 8 },
  joinBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: C.gold, paddingHorizontal: 18, minHeight: 46, borderRadius: 10 },
  joinText: { color: C.redDark, fontSize: 14, fontFamily: F.black, letterSpacing: 0.4 },
  joinedBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#E7F5EC", paddingHorizontal: 14, minHeight: 46, borderRadius: 10 },
  joinedText: { color: C.green, fontSize: 14, fontFamily: F.bold },
  secondaryBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, minHeight: 46, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.white },
  secondaryText: { color: C.red, fontSize: 13, fontFamily: F.bold },
  ownerBox: { marginTop: 6, padding: 12, borderRadius: 10, backgroundColor: "#F6F4EE" },
  ownerTitle: { fontSize: 14, fontFamily: F.black, color: C.ink },
  ownerNames: { fontSize: 13, fontFamily: F.medium, color: C.muted, marginTop: 2 },
  promiseRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 10 },
  promiseText: { flex: 1, fontSize: 14, fontFamily: F.medium, color: C.ink, lineHeight: 20 },
  promiseAgree: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: C.line, marginTop: 4 },
  promiseAgreeOn: { borderColor: C.green, backgroundColor: "#F0FAF4" },
  promiseAgreeText: { fontSize: 14, fontFamily: F.bold, color: C.ink },
  promiseBadge: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: "#F0FAF4" },
  promiseBadgeText: { fontSize: 12, fontFamily: F.semibold, color: "#17633B" },
  reportBox: { marginTop: 8, gap: 8 },
  hint: { fontSize: 12, fontFamily: F.medium, color: C.muted, marginTop: 6 },
  error: { color: C.danger, fontSize: 13, fontFamily: F.semibold, marginTop: 8 },
  errorBox: { marginHorizontal: 16, marginTop: 12, gap: 8 },
  addPlace: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.red, backgroundColor: C.white },
  addPlaceText: { color: C.red, fontSize: 14, fontFamily: F.bold },
  empty: { alignItems: "center", padding: 24, gap: 8, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.line },
  emptyTitle: { fontSize: 16, fontFamily: F.black, color: C.ink, textAlign: "center" },
  cardMine: { borderColor: C.gold, borderWidth: 2 },
  levelBadge: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#EEF2FB", alignItems: "center", justifyContent: "center" },
  levelBadgeText: { fontSize: 20 },
  kindSection: { paddingHorizontal: 16, paddingTop: 20 },
  kindTitle: { fontSize: 18, fontFamily: F.black, color: C.ink },
  kindSub: { fontSize: 13, fontFamily: F.medium, color: C.muted, marginTop: 2, marginBottom: 10 },
  sportCount: { position: "absolute", top: 5, right: 5, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  sportCountText: { fontSize: 11, fontFamily: F.black, color: C.redDark },
  sportHeader: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 16, backgroundColor: C.redDark },
  sportHeaderEmoji: { fontSize: 34, lineHeight: 42 },
  sportHeaderTitle: { color: C.white, fontSize: 22, fontFamily: F.black },
  sportHeaderSub: { color: C.shellMuted, fontSize: 13, fontFamily: F.medium, marginTop: 2 },
  bigCta: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 14, backgroundColor: "#FFF5CF", borderWidth: 1.5, borderColor: C.gold },
  bigCtaEmoji: { fontSize: 30 },
  bigCtaTitle: { fontSize: 16, fontFamily: F.black, color: C.redDark },
  bigCtaBody: { fontSize: 13, fontFamily: F.medium, color: C.ink, marginTop: 2, lineHeight: 18 },
  homeTrainCard: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 16, marginTop: 14, padding: 16, borderRadius: 14, backgroundColor: C.white, borderWidth: 2, borderColor: C.gold },
  homeTrainIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FFF1BF", alignItems: "center", justifyContent: "center" },
  facetHero: { marginHorizontal: 16, marginTop: 12, padding: 20, borderRadius: 20, backgroundColor: C.redDark },
  facetHeroIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.gold, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  section: { marginHorizontal: 16, marginTop: 24, gap: 10 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 18, fontFamily: F.black, color: C.ink },
  rowLink: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  rowLinkTitle: { fontSize: 15, fontFamily: F.bold, color: C.ink },
  rowLinkSub: { fontSize: 13, fontFamily: F.medium, color: C.muted, marginTop: 2 },
  textBtn: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 10 },
  textBtnText: { color: C.red, fontSize: 15, fontFamily: F.bold },
  bigCtaIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  homeTrainArrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.gold, alignItems: "center", justifyContent: "center" },
  homeTrainTitle: { fontSize: 16, fontFamily: F.black, color: C.ink },
  homeTrainBody: { fontSize: 13, fontFamily: F.medium, color: C.muted, marginTop: 2, lineHeight: 18 },
  emptyBody: { fontSize: 14, fontFamily: F.medium, color: C.muted, textAlign: "center", lineHeight: 20 },
});

// React Native 0.88 removed StyleSheet.absoluteFillObject, so we keep our own.
const ABSOLUTE_FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 };
const s = StyleSheet.create({
  crashScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 28,
    backgroundColor: C.shell,
  },
  crashTitle: { color: C.white, fontFamily: F.score, fontSize: 30, textAlign: "center" },
  crashBody: { color: "#E3E8F2", fontSize: 17, lineHeight: 24, textAlign: "center" },
  crashButton: {
    minHeight: 56,
    alignSelf: "stretch",
    borderRadius: 8,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  crashButtonText: { color: C.redDark, fontFamily: F.bold, fontSize: 17 },
  deleteAccountButton: {
    minHeight: 52,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.danger,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  deleteAccountText: { color: C.danger, fontFamily: F.bold, fontSize: 16 },
  socialBlock: { gap: 10, marginTop: 10, marginBottom: 4 },
  appleButton: { width: "100%", height: 52 },
  googleButton: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#747775",
    backgroundColor: C.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleButtonText: { color: "#1F1F1F", fontFamily: F.bold, fontSize: 16 },
  socialDivider: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  socialDividerLine: { flex: 1, height: 1, backgroundColor: C.line },
  statsMetricRow: { flexDirection: "row", gap: 8, paddingVertical: 10 },
  statsFilterToggle: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    marginBottom: 10,
  },
  statsFilterSummary: { color: C.ink, fontFamily: F.medium, fontSize: 15 },
  statsFilterPanel: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    marginBottom: 12,
  },
  ratingLine: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 },
  ratingText: { color: C.ink, fontFamily: F.bold, fontSize: 14 },
  squadHead: { marginHorizontal: 12, marginTop: 14, gap: 10 },
  teamsHero: {
    marginHorizontal: 12,
    marginTop: 12,
    padding: 18,
    borderRadius: 12,
    backgroundColor: C.shell,
    gap: 10,
  },
  teamsHeroTitle: { color: C.white, fontFamily: F.score, fontSize: 32, lineHeight: 36 },
  teamsHeroCta: {
    minHeight: 58,
    borderRadius: 6,
    backgroundColor: C.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  teamsHeroCtaText: { color: C.redDark, fontFamily: F.bold, fontSize: 18 },
  teamsHeroSecondary: {
    minHeight: 52,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: C.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  teamsHeroSecondaryText: { color: C.white, fontFamily: F.bold, fontSize: 16 },
  teamsSection: {
    marginHorizontal: 12,
    marginTop: 14,
    padding: 14,
    borderRadius: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    gap: 10,
  },
  teamsSectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  teamsSectionTitle: { color: C.ink, fontFamily: F.bold, fontSize: 19 },
  teamsViewAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minHeight: 44,
    paddingHorizontal: 6,
  },
  teamsViewAllText: { color: C.red, fontFamily: F.bold, fontSize: 15 },
  teamMiniRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56 },
  teamsRankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 40,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  teamsRankPos: { width: 24, color: C.muted, fontFamily: F.score, fontSize: 20 },
  teamsRankPts: { color: C.ink, fontFamily: F.bold, fontSize: 15 },
  onlineBadge: { flexDirection: "row", alignItems: "center", gap: 5 },
  onlineDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.green },
  onlineText: { color: C.green, fontFamily: F.bold, fontSize: 13 },
  suburbChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  roleBarSection: { marginHorizontal: 12, marginTop: 12, gap: 6 },
  teamStepIntro: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 14 },
  teamStepTitle: {
    color: C.ink,
    fontFamily: F.score,
    fontSize: 30,
    lineHeight: 34,
    marginBottom: 6,
  },
  teamStepPreview: { alignItems: "center", gap: 10, paddingBottom: 18 },
  teamStepPreviewName: {
    color: C.ink,
    fontFamily: F.bold,
    fontSize: 20,
    textAlign: "center",
  },
  teamStepFooter: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderColor: C.line,
    backgroundColor: C.cream,
  },
  teamStepBack: {
    minHeight: 56,
    paddingHorizontal: 18,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: C.redDark,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  teamStepBackText: { color: C.redDark, fontFamily: F.bold, fontSize: 17 },
  teamStepNext: {
    flex: 1,
    minHeight: 56,
    borderRadius: 6,
    backgroundColor: C.red,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  teamStepChange: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.line,
  },
  teamStepChangeText: { color: C.red, fontFamily: F.bold, fontSize: 15 },
  teamStepDone: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 24,
  },
  teamStepDoneTitle: {
    color: C.ink,
    fontFamily: F.score,
    fontSize: 30,
    textAlign: "center",
  },
  listenButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  listenButtonOn: { backgroundColor: C.gold },
  headerLang: {
    minWidth: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.shellLine,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  headerLangText: { color: C.white, fontSize: 15, fontFamily: F.bold },
  langScrim: { flex: 1, backgroundColor: "rgba(7,20,51,0.6)", justifyContent: "flex-end" },
  langSheet: {
    backgroundColor: C.cream,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 34,
    gap: 12,
  },
  langTitle: { fontSize: 24, fontFamily: F.extra, color: C.redDark, marginBottom: 4 },
  langOption: {
    minHeight: 62,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: C.line,
    backgroundColor: C.white,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  langOptionOn: { borderColor: C.redDark, backgroundColor: "#FFF4CC" },
  langOptionText: { fontSize: 19, fontFamily: F.bold, color: C.redDark },
  langDone: {
    minHeight: 58,
    borderRadius: 16,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  langDoneText: { fontSize: 19, fontFamily: F.extra, color: C.redDark },
  safeNote: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    backgroundColor: "#E9F3EC",
    borderRadius: 14,
    padding: 12,
  },
  safeNoteText: { flex: 1, color: "#12512A", fontSize: 15, fontFamily: F.bold },
  whatsAppButton: {
    flex: 1,
    minWidth: 118,
    minHeight: 52,
    borderRadius: 10,
    backgroundColor: C.green,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  whatsAppButtonText: { color: C.white, fontSize: 15, fontFamily: F.bold },
  safe: { flex: 1, backgroundColor: C.cream },
  screenStage: { flex: 1 },
  header: { minHeight: 80, paddingHorizontal: 16, paddingTop: 6, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.cream },
  brandMark: { width: 42, height: 42, borderRadius: 10 },
  cinematicMarkImage: { width: 46, height: 46, borderRadius: 11 },
  friendliesMark: {
    width: 38,
    height: 42,
    borderRadius: 10,
    backgroundColor: C.red,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  friendliesMarkText: { color: C.white, fontSize: 22, fontFamily: F.black },
  brandHeaderTitle: { color: C.redDark, fontSize: 28, lineHeight: 34, fontFamily: F.black, letterSpacing: -0.8 },
  sportSwitch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    marginTop: 2,
    paddingVertical: 2,
  },
  sportSwitchText: { color: C.ink, fontSize: 14, fontFamily: F.bold },
  brandHeaderSub: {
    color: "#B1B8C8",
    fontSize: 12,
    letterSpacing: 0.8,
    fontFamily: F.semibold,
  },
  headerTitle: { fontSize: 18, fontFamily: F.black, letterSpacing: -0.35 },
  headerSub: {
    fontSize: 11,
    color: C.muted,
    letterSpacing: 0.8,
    fontFamily: F.semibold,
  },
  label: {
    fontSize: 12,
    fontFamily: F.bold,
    letterSpacing: 1.15,
    color: C.red,
  },
  primaryText: { color: "white", fontFamily: F.bold, fontSize: 12 },
  content: { paddingHorizontal: 16, paddingVertical: 20 },
  h2: {
    fontSize: 26,
    lineHeight: 31,
    fontFamily: F.black,
    letterSpacing: -0.55,
    marginTop: 4,
    marginBottom: 14,
  },
  h2White: {
    fontSize: 28,
    fontFamily: F.black,
    color: "white",
    marginVertical: 5,
  },
  body: { fontSize: 13, color: C.muted, lineHeight: 19 },
  meta: {
    fontSize: 11,
    color: C.muted,
    letterSpacing: 0.45,
    fontFamily: F.medium,
  },
  wideButton: {
    backgroundColor: C.red,
    borderRadius: 4,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 4,
    padding: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  buttonText: { fontSize: 12, fontFamily: F.bold },
  team: { fontSize: 13, lineHeight: 18, fontFamily: F.bold },
  subHeader: {
    height: 66,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  league: {
    padding: 12,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  leagueIcon: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: C.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  join: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 13,
  },
  standingsRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    backgroundColor: C.white,
  },
  standingsRowDetailed: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  standingsHead: {
    paddingHorizontal: 5,
    color: C.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  standingsCell: {
    paddingHorizontal: 5,
    color: C.ink,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  standingsTeam: {
    paddingHorizontal: 7,
    color: C.ink,
    fontSize: 12,
    fontWeight: "800",
  },
  teamPanel: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: C.ink,
    marginBottom: 18,
  },
  modalBack: { flex: 1, backgroundColor: "#0008", justifyContent: "flex-end" },
  sheet: {
    padding: 20,
    paddingBottom: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: C.cream,
  },
  menu: {
    minHeight: 65,
    borderBottomWidth: 1,
    borderColor: C.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bottomNav: {
    height: 70,
    backgroundColor: C.shell,
    borderTopWidth: 1,
    borderColor: C.shellLine,
    flexDirection: "row",
    overflow: "visible",
    paddingHorizontal: 6,
    paddingTop: 3,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 48,
    borderRadius: 10,
  },
  navItemActive: { backgroundColor: C.shellRaised },
  homeNavCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    marginTop: -24,
    marginBottom: -3,
    backgroundColor: C.gold,
    borderWidth: 4,
    borderColor: C.shell,
    alignItems: "center",
    justifyContent: "center",
    elevation: 0,
  },
  homeNavCircleActive: { transform: [{ scale: 1.04 }] },
  navText: { fontSize: 12, color: C.shellMuted, fontFamily: F.semibold },
  navTextActive: { color: C.gold },
  homeNavText: { color: C.gold, fontSize: 11, fontFamily: F.bold },
  accountRoleBar: {
    minHeight: 56,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "stretch",
  },
  accountRoleBarContent: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  accountRoleChoice: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderRadius: 17,
    backgroundColor: C.cream,
  },
  accountRoleChoiceActive: { backgroundColor: C.redDark },
  accountRoleChoiceText: {
    color: C.redDark,
    fontSize: 12,
    fontFamily: F.semibold,
  },
  accountRoleChoiceTextActive: { color: C.white },
  accountRoleAdd: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
  },
  accountRoleAddText: {
    color: C.red,
    fontSize: 12,
    fontFamily: F.semibold,
  },
  loader: {
    flex: 1,
    minHeight: 480,
    backgroundColor: C.redDark,
    overflow: "hidden",
  },
  loaderImage: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  loaderShade: {
    ...ABSOLUTE_FILL,
    backgroundColor: "#170A24A8",
  },
  loaderContent: {
    flex: 1,
    minHeight: 480,
    paddingHorizontal: 22,
    paddingTop: Platform.OS === "ios" ? 62 : 34,
    paddingBottom: Platform.OS === "ios" ? 48 : 30,
    justifyContent: "space-between",
  },
  loaderWordmark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  loaderMark: {
    width: 36,
    height: 40,
    borderRadius: 9,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  loaderMarkText: {
    color: C.redDark,
    fontSize: 22,
    fontFamily: F.black,
  },
  loaderTitle: {
    color: C.white,
    fontSize: 21,
    lineHeight: 25,
    fontFamily: F.black,
    letterSpacing: 0.3,
  },
  loaderMessage: {
    maxWidth: 340,
    paddingBottom: 4,
  },
  loaderHeadline: {
    color: C.white,
    fontSize: 35,
    lineHeight: 38,
    fontFamily: F.score,
    letterSpacing: -1.1,
  },
  loaderSub: {
    color: "#F0F2F6",
    fontSize: 12,
    lineHeight: 14,
    fontFamily: F.bold,
    letterSpacing: 0.8,
    marginTop: 10,
  },
  loaderTrack: {
    width: "100%",
    maxWidth: 240,
    height: 4,
    backgroundColor: "#FFFFFF3D",
    borderRadius: 2,
    marginTop: 20,
    overflow: "hidden",
  },
  loaderBar: {
    width: "100%",
    height: 4,
    backgroundColor: C.gold,
    borderRadius: 2,
  },
  playerRow: {
    minHeight: 64,
    backgroundColor: "white",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    marginBottom: 7,
    borderWidth: 1,
    borderColor: C.line,
  },
  playerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EFEFEC",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    padding: 24,
    backgroundColor: "white",
    borderRadius: 14,
    alignItems: "center",
    gap: 8,
    marginBottom: 18,
  },
  communityFixtureRow: {
    minHeight: 108,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: C.line,
    gap: 10,
  },
  communityFixtureRowCompact: { minHeight: 96 },
  communityFixtureNarrow: {
    minHeight: 142,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  communityFixtureNarrowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  communityNarrowKickoff: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  communityFixtureNarrowTeams: { gap: 7, marginTop: 11 },
  communityFixtureNarrowFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  communityNarrowVenue: { flex: 1, color: C.muted, fontSize: 11 },
  communityFixturePressed: { backgroundColor: "#F5F6F9" },
  communityTimeBlock: { width: 48, alignItems: "center" },
  communityTime: {
    fontSize: 15,
    fontFamily: F.score,
    color: C.ink,
    fontVariant: ["tabular-nums"],
  },
  communityDay: {
    fontSize: 11,
    fontFamily: F.bold,
    color: C.muted,
    marginTop: 3,
  },
  communityFixtureMain: { flex: 1, gap: 5 },
  communityTeamLine: { flexDirection: "row", alignItems: "center", gap: 7 },
  communityMiniBadge: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
  },
  communityMiniBadgeAway: { backgroundColor: C.red },
  communityMiniBadgeText: { color: "white", fontSize: 10, fontFamily: F.black },
  communityTeamName: {
    flex: 1,
    fontSize: 12,
    fontFamily: F.bold,
    color: C.ink,
  },
  communityVenue: { fontSize: 11, color: C.muted, marginLeft: 31 },
  communityFixtureEnd: { width: 64, alignItems: "flex-end", gap: 10 },
  communityStatus: {
    fontSize: 11,
    fontFamily: F.bold,
    color: C.muted,
    textAlign: "right",
  },
  communityStatusOpen: { color: C.red },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.line,
    alignSelf: "center",
    marginBottom: 20,
  },
  matchSheetTeams: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 20,
  },
  matchSheetTeam: { width: 105, alignItems: "center", gap: 8 },
  matchSheetBadge: {
    width: 58,
    height: 58,
    borderRadius: 15,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
  },
  matchSheetBadgeText: { color: "white", fontSize: 15, fontFamily: F.black },
  matchSheetKickoff: { alignItems: "center" },
  matchSheetTime: {
    fontSize: 25,
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
  },
  matchSheetVenue: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 12,
    marginBottom: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  communityWelcome: {
    marginHorizontal: 12,
    marginTop: 14,
    padding: 20,
    borderRadius: 12,
    backgroundColor: C.shell,
    overflow: "hidden",
  },
  communityWelcomeImage: {
    ...ABSOLUTE_FILL,
    width: "100%",
    height: "100%",
  },
  communityWelcomeShade: {
    ...ABSOLUTE_FILL,
    backgroundColor: "rgba(5, 13, 35, 0.74)",
  },
  communityWelcomeTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  homeTeamBadge: {
    width: 42,
    height: 42,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: C.gold,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  homeTeamBadgeText: { color: "white", fontSize: 12, fontFamily: F.black },
  homeGreeting: { color: "white", fontSize: 13, fontFamily: F.bold },
  homeTeamMeta: { color: "#C0C7D6", fontSize: 11, marginTop: 3 },
  communityWelcomeTitle: {
    color: "white",
    fontSize: 34,
    lineHeight: 36,
    fontFamily: F.score,
    letterSpacing: -0.5,
    marginTop: 18,
    maxWidth: 320,
  },
  communityWelcomeBody: {
    color: "#E3E8F2",
    fontSize: 16,
    lineHeight: 23,
    marginTop: 10,
    maxWidth: 330,
  },
  communityHomeActions: {
    width: "100%",
    maxWidth: 620,
    flexDirection: "column",
    gap: 10,
    marginTop: 18,
  },
  communityPrimaryAction: {
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 3,
    backgroundColor: C.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  communityPrimaryActionText: {
    color: C.redDark,
    fontSize: 16,
    fontFamily: F.bold,
  },
  communitySecondaryAction: {
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 3,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: C.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  communitySecondaryActionText: {
    color: "white",
    fontSize: 16,
    fontFamily: F.bold,
  },
  communityHomeSection: { paddingHorizontal: 16, paddingTop: 30 },
  communitySectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  communitySectionTitle: {
    fontSize: 20,
    lineHeight: 24,
    fontFamily: F.black,
    color: C.ink,
    letterSpacing: -0.35,
  },
  communitySectionSub: { fontSize: 11, color: C.muted, marginTop: 3 },
  communitySeeAll: { fontSize: 12, fontFamily: F.bold, color: C.red },
  communitySeeAllButton: {
    minHeight: 40,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  communityMatchCard: {
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: C.white,
  },
  upcomingMatchCard: {
    padding: 14,
    backgroundColor: "white",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  upcomingMatchTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  upcomingMatchDate: {
    color: C.ink,
    fontSize: 13,
    fontFamily: F.black,
  },
  upcomingMatchVenue: {
    maxWidth: 210,
    marginTop: 3,
    color: C.muted,
    fontSize: 12,
  },
  confirmedPill: {
    minHeight: 25,
    paddingHorizontal: 9,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#E8F6ED",
  },
  confirmedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.green,
  },
  confirmedPillText: {
    color: C.green,
    fontSize: 11,
    fontFamily: F.bold,
  },
  upcomingTeams: {
    minHeight: 132,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  upcomingTeamsCompact: { minHeight: 122 },
  upcomingTeamSide: {
    flex: 1,
    alignItems: "center",
    gap: 7,
  },
  upcomingSideLabel: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 1.2,
  },
  upcomingTeamName: {
    minHeight: 32,
    color: C.ink,
    fontSize: 11,
    lineHeight: 15,
    fontFamily: F.black,
    textAlign: "center",
  },
  upcomingKickoff: {
    width: 68,
    alignItems: "center",
    gap: 3,
  },
  upcomingTime: {
    color: C.ink,
    fontSize: 30,
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
  },
  upcomingVs: {
    color: C.red,
    fontSize: 12,
    fontFamily: F.black,
  },
  upcomingFormat: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
    textAlign: "center",
  },
  upcomingAgreement: {
    paddingVertical: 12,
    paddingHorizontal: 11,
    borderRadius: 11,
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#F5F6F7",
  },
  upcomingAgreementItem: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  upcomingAgreementValue: {
    color: C.ink,
    fontSize: 12,
    lineHeight: 14,
    fontFamily: F.bold,
  },
  upcomingAgreementLabel: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 11,
    fontFamily: F.bold,
  },
  upcomingActions: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionsCompact: { flexDirection: "column" },
  stackOnCompact: { flexDirection: "column", alignItems: "flex-start" },
  upcomingChatButton: {
    flex: 1,
    minWidth: 118,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.line,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  upcomingRefButton: {
    flex: 1,
    minWidth: 118,
    minHeight: 42,
    borderRadius: 8,
    backgroundColor: C.red,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  screenIntro: { paddingHorizontal: 18, paddingTop: 20, paddingBottom: 18 },
  screenTitle: {
    fontSize: 32,
    lineHeight: 36,
    fontFamily: F.score,
    letterSpacing: -0.7,
    color: C.ink,
    marginBottom: 5,
  },
  communitySegments: {
    minHeight: 48,
    marginHorizontal: 16,
    marginBottom: 14,
    flexDirection: "row",
    padding: 4,
    borderRadius: 9,
    backgroundColor: "#E2E4E8",
    gap: 3,
  },
  communitySegment: {
    flex: 1,
    minHeight: 36,
    borderRadius: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  communitySegmentActive: { backgroundColor: C.redDark },
  communitySegmentText: { fontSize: 12, fontFamily: F.bold, color: C.muted },
  communitySegmentTextActive: { color: C.white },
  segmentBadge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBadgeText: { color: "white", fontSize: 11, fontFamily: F.bold },
  communityListSection: { paddingHorizontal: 16, paddingBottom: 20 },
  requestRow: {
    minHeight: 124,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  personSearchCard: {
    minHeight: 146,
    marginBottom: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: "white",
    flexDirection: "row",
    gap: 13,
  },
  personSearchImage: {
    width: 102,
    minHeight: 126,
    borderRadius: 10,
    resizeMode: "cover",
  },
  personSearchFallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.redDark,
  },
  personSearchBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    gap: 5,
  },
  personSearchStatus: {
    color: C.green,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 0.8,
  },
  personSearchName: {
    color: C.ink,
    fontSize: 19,
    lineHeight: 22,
    fontFamily: F.black,
  },
  personSearchTeam: {
    color: C.redDark,
    fontSize: 11,
    fontFamily: F.bold,
  },
  personSearchActions: {
    marginTop: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  requestActions: { flexDirection: "row", gap: 8, marginTop: 12 },
  acceptButton: {
    minHeight: 34,
    borderRadius: 4,
    paddingHorizontal: 15,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  declineButton: {
    minHeight: 34,
    borderRadius: 4,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
  },
  squadTeamName: { color: "white", fontSize: 18, fontFamily: F.black },
  squadTeamMeta: { color: "#CAD2E4", fontSize: 11, marginTop: 4 },
  playerAvatarText: { color: C.redDark, fontSize: 12, fontFamily: F.black },
  chatRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  utilityIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EBEDF3",
    alignItems: "center",
    justifyContent: "center",
  },
  settingsGroupTitle: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 6,
  },
  settingRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  toggleTrack: {
    width: 42,
    height: 24,
    borderRadius: 12,
    padding: 3,
    backgroundColor: "#CAC4CE",
  },
  toggleTrackActive: { backgroundColor: C.red },
  toggleKnob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "white",
  },
  toggleKnobActive: { transform: [{ translateX: 18 }] },
  moreToolRow: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  moreToolIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#EBEDF3",
    alignItems: "center",
    justifyContent: "center",
  },
  moreToolTitle: {
    fontSize: 15,
    fontFamily: F.bold,
    color: C.ink,
    marginBottom: 3,
  },
  entityCreateButton: {
    minHeight: 72,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.red,
    backgroundColor: "white",
    paddingHorizontal: 12,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  entityCreateIcon: {
    width: 38,
    height: 38,
    borderRadius: 4,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  entityCreateTitle: {
    fontSize: 14,
    fontFamily: F.bold,
    color: C.ink,
    marginBottom: 3,
  },
  entityCreateCopy: { fontSize: 11, lineHeight: 13, color: C.muted },
  saveLineupButton: {
    minHeight: 54,
    borderRadius: 4,
    marginTop: 18,
    backgroundColor: C.red,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveLineupButtonSaved: { backgroundColor: C.green },
  saveSuccessNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#B8DEC8",
    backgroundColor: "#F0FAF4",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  saveSuccessTitle: {
    color: "#17633B",
    fontSize: 12,
    fontFamily: F.bold,
  },
  saveSuccessDetail: {
    color: "#3E7257",
    fontSize: 11,
    fontFamily: F.medium,
    marginTop: 2,
  },
  saveLineupText: {
    color: "white",
    fontSize: 12,
    fontFamily: F.black,
    letterSpacing: 0.4,
  },
  formIntro: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16 },
  formSection: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderTopWidth: 1,
    borderColor: C.line,
  },
  formSectionTitle: {
    color: C.ink,
    fontSize: 18,
    fontFamily: F.black,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  formLabel: {
    color: C.ink,
    fontSize: 12,
    fontFamily: F.bold,
    marginBottom: 7,
    marginTop: 9,
  },
  requiredMark: {
    color: C.red,
    fontFamily: F.black,
  },
  requiredHint: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.medium,
    marginBottom: 4,
  },
  formInput: {
    minHeight: 48,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    color: C.ink,
    paddingHorizontal: 12,
    fontFamily: F.medium,
    fontSize: 17,
  },
  dropdownField: {
    minHeight: 50,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  dropdownFieldDisabled: { backgroundColor: "#EAEBEE" },
  dropdownValue: {
    flex: 1,
    color: C.ink,
    fontSize: 13,
    fontFamily: F.medium,
  },
  dropdownPlaceholder: { color: C.muted },
  dropdownValueDisabled: { color: "#817887" },
  dropdownBackdrop: {
    flex: 1,
    justifyContent: "flex-start",
    paddingHorizontal: 12,
    paddingTop: Platform.OS === "ios" ? 64 : 32,
    paddingBottom: 12,
    backgroundColor: "#17131DB8",
  },
  dropdownSheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "60%",
    alignSelf: "center",
    borderRadius: 14,
    backgroundColor: C.white,
    overflow: "hidden",
  },
  dropdownSheetHeader: {
    minHeight: 72,
    paddingHorizontal: 16,
    paddingTop: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  dropdownClose: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -8,
    marginRight: -10,
  },
  dropdownSearchWrap: {
    minHeight: 50,
    marginHorizontal: 12,
    marginVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "#F6F6F7",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  dropdownSearchInput: {
    flex: 1,
    minHeight: 48,
    color: C.ink,
    fontFamily: F.medium,
    fontSize: 17,
  },
  dropdownOptions: { flexGrow: 0 },
  dropdownEmpty: {
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 20,
  },
  dropdownOption: {
    minHeight: 52,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  dropdownOptionSelected: { backgroundColor: "#EBEDF3" },
  dropdownOptionText: {
    flex: 1,
    color: C.ink,
    fontSize: 14,
    fontFamily: F.medium,
  },
  dropdownOptionTextSelected: { color: C.redDark, fontFamily: F.bold },
  formHelp: { color: C.muted, fontSize: 11, lineHeight: 14, marginTop: 7 },
  competitionCategoryCard: {
    minHeight: 70,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "#F0F2F6",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  categoryBadgeText: {
    alignSelf: "flex-start",
    marginTop: 4,
    marginBottom: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "#EBEDF3",
    color: C.redDark,
    fontSize: 11,
    fontFamily: F.bold,
  },
  optionWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  formChoice: {
    minHeight: 40,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  formChoiceActive: { backgroundColor: C.redDark, borderColor: C.redDark },
  formChoiceText: { color: C.ink, fontSize: 12, fontFamily: F.bold },
  formChoiceTextActive: { color: "white" },
  moneyRow: { flexDirection: "row", gap: 10 },
  moneyInput: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    paddingHorizontal: 11,
  },
  moneyPrefix: { color: C.red, fontSize: 15, fontFamily: F.black },
  moneyTextInput: {
    flex: 1,
    color: C.ink,
    fontSize: 17,
    fontFamily: F.bold,
    paddingLeft: 6,
  },
  invitedRow: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  formFooter: { paddingHorizontal: 16, paddingBottom: 18 },
  teamCreatorHero: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 14,
    backgroundColor: C.redDark,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  teamCreatorName: { color: "white", fontSize: 16, fontFamily: F.black },
  teamCreatorMeta: { color: "#CAD2E4", fontSize: 11, marginTop: 4 },
  formTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  colorPicker: { flexDirection: "row", gap: 10, paddingVertical: 6 },
  colorChoice: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
  },
  colorChoiceSelected: { borderColor: C.redDark, transform: [{ scale: 1.08 }] },
  teamColourPicker: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    paddingVertical: 14,
    overflow: "hidden",
  },
  teamColourSelection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  teamColourPreview: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: C.ink,
  },
  teamColourName: { color: C.ink, fontSize: 16, fontFamily: F.black },
  teamColourFamilies: { gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  teamColourFamily: { width: 58, alignItems: "center", gap: 5 },
  teamColourFamilyCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  teamColourFamilyCircleSelected: {
    borderColor: C.ink,
    transform: [{ scale: 1.06 }],
  },
  teamColourFamilyName: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.medium,
    textAlign: "center",
  },
  teamColourFamilyNameSelected: { color: C.ink, fontFamily: F.bold },
  teamColourShades: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
  },
  teamColourShade: {
    flex: 1,
    minWidth: 40,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
  },
  teamColourShadeSelected: { borderWidth: 3, borderColor: C.ink },
  locationListMessage: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  liveLocationButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: "#EBEDF3",
  },
  liveLocationMessage: {
    color: C.redDark,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  roleSummary: {
    marginHorizontal: 16,
    marginBottom: 8,
    minHeight: 76,
    borderRadius: 12,
    backgroundColor: C.redDark,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  roleSummaryAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  roleSummaryInitial: { color: C.redDark, fontSize: 15, fontFamily: F.black },
  roleSummaryTitle: {
    color: "white",
    fontSize: 13,
    fontFamily: F.bold,
    marginBottom: 3,
  },
  checklistRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  checkCircleActive: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.green,
    borderColor: C.green,
    alignItems: "center",
    justifyContent: "center",
  },
  transactionAmount: {
    color: C.ink,
    fontSize: 13,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  invitePanel: { paddingVertical: 20 },
  inviteHeading: {
    color: C.ink,
    fontSize: 21,
    lineHeight: 25,
    fontFamily: F.black,
    letterSpacing: -0.35,
  },
  inviteSubheading: {
    maxWidth: 520,
    marginTop: 5,
    marginBottom: 16,
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  inviteSearch: {
    minHeight: 50,
    paddingHorizontal: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  inviteSearchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    color: C.ink,
    fontSize: 17,
    fontFamily: F.medium,
  },
  inviteResultRow: {
    minHeight: 72,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  inviteResultRowSelected: {
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderBottomColor: "transparent",
    backgroundColor: "#EBEDF3",
  },
  inviteAvatar: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: "#EBEDF3",
  },
  inviteAvatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
  },
  inviteAvatarText: { color: C.white, fontSize: 14, fontFamily: F.black },
  inviteResultName: {
    color: C.ink,
    fontSize: 14,
    lineHeight: 18,
    fontFamily: F.bold,
  },
  inviteResultMeta: {
    marginTop: 3,
    color: C.muted,
    fontSize: 12,
    lineHeight: 14,
  },
  inviteDivider: {
    marginVertical: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  inviteDividerLine: { flex: 1, height: 1, backgroundColor: C.line },
  inviteDividerText: { color: C.muted, fontSize: 11, fontFamily: F.bold },
  playerIdentityName: { color: "white", fontSize: 18, fontFamily: F.black },
  playerMetricRow: {
    minHeight: 88,
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 11,
    marginTop: 12,
  },
  playerMetric: { flex: 1, alignItems: "center", justifyContent: "center" },
  playerMetricValue: { color: C.redDark, fontSize: 17, fontFamily: F.black },
  playerMetricLabel: {
    color: C.muted,
    fontSize: 10,
    fontFamily: F.bold,
    marginTop: 3,
  },
  assignmentTeams: {
    color: C.ink,
    fontSize: 19,
    lineHeight: 24,
    fontFamily: F.black,
    marginTop: 8,
  },
  wizardProgress: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  wizardProgressBar: { flex: 1, height: 4, backgroundColor: C.line },
  wizardProgressBarActive: { backgroundColor: C.red },
  wizardScoreCard: {
    marginTop: 22,
    paddingVertical: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  wizardScoreTeam: { width: 130, alignItems: "center", gap: 8 },
  wizardScoreInput: {
    width: 72,
    height: 60,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    color: C.ink,
    textAlign: "center",
    fontSize: 26,
    fontFamily: F.score,
  },
  wizardScoreDivider: { color: C.muted, fontSize: 24, fontFamily: F.score },
  playerPicker: { gap: 7, paddingVertical: 3 },
  playerPickerChip: {
    minWidth: 76,
    minHeight: 66,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  playerPickerChipActive: {
    backgroundColor: C.redDark,
    borderColor: C.redDark,
  },
  playerPickerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EBEDF3",
    alignItems: "center",
    justifyContent: "center",
  },
  playerPickerText: { color: C.ink, fontSize: 11, fontFamily: F.bold },
  addEventButton: {
    minHeight: 44,
    marginTop: 14,
    marginBottom: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.red,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  matchEventRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  eventIcon: {
    width: 34,
    height: 34,
    borderRadius: 4,
    backgroundColor: C.green,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewScore: {
    minHeight: 110,
    borderRadius: 12,
    backgroundColor: C.redDark,
    padding: 15,
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  reviewTeam: {
    flex: 1,
    color: "white",
    fontSize: 11,
    fontFamily: F.bold,
    textAlign: "center",
  },
  reviewScoreValue: { color: C.gold, fontSize: 24, fontFamily: F.score },
  statsNotice: {
    minHeight: 74,
    borderRadius: 4,
    backgroundColor: "#EBEDF3",
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  teamDiscoveryRow: {
    minHeight: 88,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderColor: C.line,
    paddingVertical: 10,
  },
  teamDiscoveryProfile: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  teamTrustLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },
  teamTrustText: { color: C.green, fontSize: 11, fontFamily: F.bold },
  challengeButton: {
    minHeight: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.red,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  challengeOpponent: {
    minHeight: 86,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.line,
    marginTop: 20,
  },
  challengeBadge: {
    width: 48,
    height: 52,
    borderRadius: 4,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
  },
  reliabilityMark: { alignItems: "center", gap: 3 },
  reliabilityText: { color: C.green, fontSize: 10, fontFamily: F.bold },
  challengeReview: {
    borderRadius: 12,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
    padding: 15,
    marginTop: 18,
  },
  reviewTeamsLine: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  reviewVs: { color: C.red, fontSize: 12, fontFamily: F.black },
  reviewDetailRow: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  reviewTeamBlock: {
    flex: 1,
    alignItems: "center",
    minHeight: 66,
    justifyContent: "center",
  },
  reviewScorer: {
    color: "#E5E9F3",
    fontSize: 11,
    lineHeight: 12,
    fontFamily: F.medium,
    textAlign: "center",
  },
  crestPreview: {
    width: 58,
    height: 66,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  crestPreviewSmall: { width: 38, height: 44, borderWidth: 1 },
  crestPreviewText: {
    color: "white",
    fontSize: 15,
    fontFamily: F.black,
    zIndex: 1,
  },
  crestPreviewTextSmall: { fontSize: 11 },
  crestBand: {
    position: "absolute",
    width: 14,
    height: 90,
    backgroundColor: "#FFFFFF26",
    transform: [{ rotate: "18deg" }],
  },
  crestShapeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  crestShapeChoice: {
    width: "31.5%",
    minHeight: 74,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  crestShapeChoiceActive: { borderColor: C.red, backgroundColor: "#EBEDF3" },
  chatBubble: {
    alignSelf: "flex-start",
    maxWidth: "82%",
    backgroundColor: C.white,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  chatBubbleOwn: {
    alignSelf: "flex-end",
    backgroundColor: C.red,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 4,
  },
  chatComposer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  chatInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: C.cream,
    paddingHorizontal: 15,
    color: C.ink,
  },
  chatSend: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  kitSlotRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  kitSlot: {
    flex: 1,
    minHeight: 112,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  kitSlotActive: { borderColor: C.red, backgroundColor: "#EBEDF3" },
  kitEditor: {
    borderTopWidth: 1,
    borderColor: C.line,
    marginTop: 18,
    paddingTop: 18,
  },
  buttonDisabled: { opacity: 0.45 },
  leagueSafety: {
    minHeight: 88,
    borderRadius: 4,
    backgroundColor: "#EBEDF3",
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 10,
  },
  leagueReviewPanel: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.red,
    backgroundColor: "white",
    padding: 14,
    marginBottom: 12,
  },
  teamProfileHero: {
    minHeight: 128,
    borderRadius: 12,
    backgroundColor: C.redDark,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  statsSummaryStrip: {
    minHeight: 92,
    flexDirection: "row",
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderTopWidth: 1,
    borderColor: C.line,
  },
  statLeaderRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  statLeaderValue: {
    color: C.redDark,
    fontSize: 22,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  signInTitle: {
    marginTop: 16,
    fontSize: 32,
    letterSpacing: -0.8,
    fontFamily: F.score,
    color: C.ink,
  },
  signInCopy: {
    marginTop: 7,
    marginBottom: 12,
    color: C.muted,
    lineHeight: 21,
  },
  authSafe: { flex: 1, backgroundColor: C.redDark },
  cinematicWelcome: {
    flexGrow: 1,
    backgroundColor: "#07090F",
  },
  cinematicHero: {
    minHeight: 980,
    overflow: "hidden",
    backgroundColor: "#07090F",
  },
  cinematicHeroWide: { minHeight: 860 },
  cinematicHeroImage: {
    ...ABSOLUTE_FILL,
    width: "100%",
    height: "100%",
  },
  cinematicHeroImageMobile: {
    width: "176%",
    left: "-76%",
  },
  cinematicImageShade: {
    ...ABSOLUTE_FILL,
    backgroundColor: "rgba(5, 13, 35, 0.43)",
  },
  cinematicLowerShade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "58%",
    backgroundColor: "rgba(5, 13, 35, 0.64)",
  },
  cinematicFrame: {
    flex: 1,
    width: "100%",
    maxWidth: 1440,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 18,
  },
  cinematicHeader: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.25)",
  },
  cinematicBrandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  cinematicMark: {
    width: 39,
    height: 43,
    borderRadius: 6,
    backgroundColor: C.red,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  cinematicMarkText: { color: C.white, fontSize: 22, fontFamily: F.black },
  cinematicBrand: {
    color: C.white,
    fontSize: 14,
    lineHeight: 16,
    fontFamily: F.black,
    letterSpacing: 0.2,
  },
  cinematicBrandSub: {
    color: "#CAD2E4",
    fontSize: 11,
    lineHeight: 11,
    marginTop: 2,
    fontFamily: F.bold,
    letterSpacing: 0.65,
  },
  cinematicHeaderActions: { flexDirection: "row", alignItems: "center", gap: 9 },
  cinematicSignIn: {
    minHeight: 44,
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  cinematicSignInText: {
    color: C.white,
    fontSize: 12,
    fontFamily: F.bold,
    letterSpacing: 0.8,
  },
  cinematicCreate: {
    minHeight: 42,
    borderRadius: 22,
    backgroundColor: C.white,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  cinematicCreateText: {
    color: C.redDark,
    fontSize: 12,
    fontFamily: F.bold,
    letterSpacing: 0.7,
  },
  cinematicHeroBody: {
    flex: 1,
    justifyContent: "center",
    paddingTop: 42,
    paddingBottom: 34,
  },
  cinematicHeroBodyWide: { maxWidth: 720, paddingTop: 56 },
  cinematicKicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 13,
  },
  cinematicKickerDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: C.gold,
  },
  cinematicKickerText: {
    color: C.gold,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 1.5,
  },
  cinematicTitle: {
    color: C.white,
    fontSize: 49,
    lineHeight: 48,
    fontFamily: F.score,
    letterSpacing: -2.6,
  },
  cinematicTitleWide: {
    fontSize: 76,
    lineHeight: 72,
    letterSpacing: -4.3,
  },
  cinematicIntro: {
    maxWidth: 560,
    color: "#ECEEF2",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 18,
  },
  cinematicIntroWide: { fontSize: 17, lineHeight: 26 },
  cinematicSignalRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 22,
  },
  cinematicSignalItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  cinematicSignalLine: {
    width: 22,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.42)",
  },
  cinematicSignalText: {
    color: C.white,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 0.7,
  },
  cinematicEntry: {
    maxWidth: 620,
    marginTop: 35,
    paddingTop: 19,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.31)",
  },
  cinematicEntryWide: { marginTop: 42 },
  cinematicQuestion: { color: C.white, fontSize: 15, fontFamily: F.bold },
  cinematicRoleWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
    marginBottom: 14,
  },
  cinematicRoleChip: {
    minHeight: 42,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.48)",
    backgroundColor: "rgba(7,20,51,0.70)",
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cinematicRoleChipActive: { backgroundColor: C.gold, borderColor: C.gold },
  cinematicRoleText: { color: C.white, fontSize: 12, fontFamily: F.semibold },
  cinematicRoleTextActive: { color: C.redDark },
  cinematicPrimary: {
    minHeight: 54,
    width: "100%",
    maxWidth: 620,
    borderRadius: 2,
    paddingHorizontal: 18,
    backgroundColor: C.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cinematicPrimaryDisabled: { opacity: 0.62 },
  cinematicPrimaryText: {
    color: C.redDark,
    fontSize: 13,
    fontFamily: F.black,
    letterSpacing: 0.65,
  },
  cinematicNoPressure: { color: "#CAD2E4", fontSize: 12, marginTop: 9 },
  cinematicFootRail: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.25)",
  },
  cinematicFootRailText: {
    color: "#CAD2E4",
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 0.8,
  },
  cinematicFootRailRule: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.24)" },
  cinematicHow: { backgroundColor: "#EFF1F4", paddingHorizontal: 22, paddingVertical: 74 },
  cinematicHowInner: { width: "100%", maxWidth: 1240, alignSelf: "center", gap: 44 },
  cinematicHowInnerWide: { flexDirection: "row", gap: 90, paddingVertical: 28 },
  cinematicHowLead: { flex: 0.9 },
  cinematicHowEyebrow: {
    color: C.red,
    fontSize: 12,
    fontFamily: F.bold,
    letterSpacing: 1.2,
    marginBottom: 13,
  },
  cinematicHowTitle: {
    color: C.ink,
    fontSize: 38,
    lineHeight: 41,
    fontFamily: F.score,
    letterSpacing: -1.6,
  },
  cinematicHowTitleWide: { fontSize: 52, lineHeight: 54, letterSpacing: -2.4 },
  cinematicHowCopy: {
    maxWidth: 470,
    color: C.muted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 18,
  },
  cinematicSteps: { flex: 1.1, borderTopWidth: 1, borderTopColor: "#C6CBD6" },
  cinematicStep: {
    minHeight: 104,
    flexDirection: "row",
    alignItems: "center",
    gap: 17,
    borderBottomWidth: 1,
    borderBottomColor: "#C6CBD6",
  },
  cinematicStepNumber: {
    width: 32,
    color: C.red,
    fontSize: 12,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  cinematicStepCopyWrap: { flex: 1 },
  cinematicStepTitle: { color: C.ink, fontSize: 18, fontFamily: F.black },
  cinematicStepCopy: { color: C.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  cinematicJoinBand: { backgroundColor: C.redDark, paddingHorizontal: 22, paddingTop: 52 },
  cinematicJoinInner: { width: "100%", maxWidth: 1240, alignSelf: "center", gap: 25 },
  cinematicJoinInnerWide: {
    minHeight: 180,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cinematicJoinCopy: { flex: 1 },
  cinematicJoinTitle: {
    color: C.white,
    fontSize: 32,
    lineHeight: 34,
    fontFamily: F.score,
    letterSpacing: -1.4,
  },
  cinematicJoinText: { color: "#CAD2E4", fontSize: 14, lineHeight: 21, marginTop: 8 },
  cinematicJoinButton: {
    minHeight: 54,
    minWidth: 230,
    borderWidth: 1,
    borderColor: C.white,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
  },
  cinematicJoinButtonText: {
    color: C.white,
    fontSize: 12,
    fontFamily: F.bold,
    letterSpacing: 0.7,
  },
  cinematicFooter: {
    width: "100%",
    maxWidth: 1240,
    minHeight: 82,
    alignSelf: "center",
    marginTop: 38,
    borderTopWidth: 1,
    borderTopColor: "#46526C",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 18,
  },
  cinematicFooterLinks: { flexDirection: "row", gap: 20 },
  cinematicFooterLink: { color: "#C0C7D6", fontSize: 11, fontFamily: F.semibold },
  authRoleWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 11,
    marginBottom: 18,
  },
  authRoleChip: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 21,
    backgroundColor: "#EBEDF3",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  authRoleChipActive: { backgroundColor: C.red },
  authRoleChipText: { color: C.redDark, fontSize: 12, fontFamily: F.semibold },
  authRoleChipTextActive: { color: C.white },
  authFormScreen: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 34,
    backgroundColor: C.cream,
  },
  authFormTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  authBackButton: {
    minWidth: 64,
    height: 44,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  authCancelText: { color: C.red, fontSize: 14, fontFamily: F.semibold },
  authFieldLabel: {
    color: C.ink,
    fontSize: 13,
    fontFamily: F.semibold,
    marginBottom: 7,
    marginTop: 18,
  },
  authContactPicker: {
    minHeight: 46,
    padding: 3,
    borderRadius: 8,
    backgroundColor: "#E6E8ED",
    flexDirection: "row",
  },
  authContactOption: {
    flex: 1,
    minHeight: 40,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  authContactOptionActive: {
    backgroundColor: C.white,
  },
  authContactOptionText: {
    color: C.muted,
    fontSize: 13,
    fontFamily: F.semibold,
  },
  authContactOptionTextActive: {
    color: C.redDark,
  },
  authInput: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    color: C.ink,
    paddingHorizontal: 13,
    fontSize: 17,
    fontFamily: F.regular,
  },
  authFieldHelp: {
    marginTop: 7,
    color: C.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  authPasswordField: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    flexDirection: "row",
    alignItems: "center",
  },
  authPasswordInput: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 13,
    color: C.ink,
    fontSize: 17,
    fontFamily: F.regular,
  },
  authPasswordToggle: {
    width: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  authError: {
    minHeight: 44,
    marginTop: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: "#F8E2E5",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  authErrorText: { flex: 1, color: "#7E1D2A", fontSize: 12, lineHeight: 17 },
  authSubmit: {
    minHeight: 54,
    marginTop: 18,
    borderRadius: 27,
    backgroundColor: C.red,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  authSubmitDisabled: { opacity: 0.65 },
  authSubmitText: { color: C.white, fontSize: 15, fontFamily: F.bold },
  authExploreButton: {
    minHeight: 48,
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.red,
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  authExploreButtonText: {
    color: C.red,
    fontSize: 14,
    fontFamily: F.semibold,
  },
  authSwitch: {
    minHeight: 48,
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  authSwitchText: { color: C.red, fontSize: 13, fontFamily: F.semibold },
  syncPill: {
    minHeight: 30,
    maxWidth: 150,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    borderRadius: 15,
    backgroundColor: "#E7F3EB",
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.green,
  },
  syncText: {
    color: C.ink,
    fontSize: 12,
    fontFamily: F.semibold,
  },
  teamKitSettingsPreview: {
    minHeight: 175,
    marginBottom: 16,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: C.redDark,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  roleActionRow: {
    minHeight: 72,
    paddingVertical: 10,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  playerNextActions: { gap: 10, marginTop: 13 },
  playerNextActionItem: {
    minHeight: 78,
    borderBottomWidth: 0,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  roleActionIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.cream,
  },
  roleMiniButton: {
    minHeight: 38,
    minWidth: 66,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.red,
    borderRadius: 4,
  },
  roleMiniButtonDone: { backgroundColor: C.green },
  roleMiniButtonText: { color: "white", fontSize: 11, fontFamily: F.black },
  chatBubble: {
    alignSelf: "flex-start",
    maxWidth: "86%",
    padding: 12,
    marginBottom: 8,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 4,
  },
  chatComposer: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    marginTop: 18,
  },
  chatInput: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 12,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 4,
    color: C.ink,
  },
  roleFixture: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: C.line,
    gap: 7,
  },
  chatMessageTime: {
    marginTop: 4,
    color: C.muted,
    fontSize: 11,
    fontFamily: F.medium,
    alignSelf: "flex-end",
  },
  chatMessageTimeOwn: {
    color: "#EDF0F7",
  },
  roleHomeHero: {
    paddingHorizontal: 18,
    paddingVertical: 28,
    backgroundColor: C.redDark,
  },
  roleHomeTitle: {
    color: "white",
    fontSize: 30,
    lineHeight: 34,
    fontFamily: F.score,
    letterSpacing: -0.8,
  },
  roleHomeCopy: { color: "#E3E7F1", lineHeight: 20, marginTop: 9 },
  appearanceIntro: {
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 15,
    borderRadius: 12,
    backgroundColor: C.redDark,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  appearanceIntroTitle: { color: C.white, fontSize: 16, fontFamily: F.bold },
  appearanceIntroCopy: {
    color: "#E3E7F1",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  appearanceSuccess: {
    minHeight: 62,
    borderRadius: 10,
    backgroundColor: "#E1F1E8",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  appearanceStatInputs: { flexDirection: "row", gap: 10, marginBottom: 18 },
  appearanceStatInput: { flex: 1 },
  appearanceNumberInput: { textAlign: "center", fontFamily: F.bold },
  appearanceHistory: { marginTop: 28 },
  appearanceClaimRow: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  appearanceClaimIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EBEDF3",
    alignItems: "center",
    justifyContent: "center",
  },
  appearanceClaimStatus: {
    color: C.red,
    fontSize: 11,
    fontFamily: F.semibold,
    marginTop: 5,
  },
  availabilityPreview: {
    minHeight: 76,
    marginTop: 24,
    marginBottom: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
  },
  honeycomb: { width: 80, height: 78, position: "relative", marginBottom: 24 },
  honeyCell: {
    width: 24,
    height: 24,
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  honeyBar: {
    position: "absolute",
    width: 24,
    height: 12,
    backgroundColor: C.red,
  },
  honeyBarLeft: { transform: [{ rotate: "60deg" }] },
  honeyBarRight: { transform: [{ rotate: "-60deg" }] },
  matchingPanel: {
    minHeight: 420,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 34,
  },
  friendlyResult: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  friendlyResultTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  bestMatch: { color: C.red, fontSize: 11, fontFamily: F.black },
  matchReasons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginVertical: 13,
  },
  scoreConfirmation: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: C.white,
  },
  scoreConfirmationDate: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 15,
    textAlign: "center",
  },
  scoreConfirmationTeams: {
    minHeight: 150,
    paddingVertical: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  scoreConfirmationTeamsCompact: { minHeight: 138, paddingVertical: 16 },
  scoreConfirmationSide: {
    flex: 1,
    minWidth: 0,
    gap: 7,
    alignItems: "flex-start",
  },
  scoreConfirmationTeam: {
    color: C.ink,
    fontSize: 13,
    lineHeight: 17,
    fontFamily: F.bold,
  },
  scoreConfirmationSideLabel: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
  },
  scoreConfirmationScoreBlock: {
    width: 92,
    alignItems: "center",
    justifyContent: "center",
  },
  scoreConfirmationScore: {
    color: C.redDark,
    fontSize: 34,
    lineHeight: 39,
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
  },
  scoreConfirmationDivider: { color: C.muted, fontSize: 24 },
  scoreConfirmationPrompt: {
    marginTop: 2,
    color: C.muted,
    fontSize: 11,
    fontFamily: F.medium,
  },
  scoreConfirmationNote: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  scoreConfirmationNoteText: {
    flex: 1,
    color: C.ink,
    fontSize: 11,
    lineHeight: 16,
  },
  resultListItem: {
    marginBottom: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: C.white,
  },
  resultListHead: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  resultListDate: { color: C.muted, fontSize: 12, lineHeight: 14 },
  statusBadge: {
    minHeight: 24,
    maxWidth: 132,
    paddingHorizontal: 9,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadgeSuccess: { backgroundColor: "#E8F6ED" },
  statusBadgePending: { backgroundColor: "#F5E9C9" },
  statusBadgeText: {
    color: C.ink,
    fontSize: 11,
    lineHeight: 11,
    fontFamily: F.bold,
    textAlign: "center",
  },
  resultListScoreLine: {
    minHeight: 128,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  resultListScoreLineCompact: { minHeight: 116, paddingVertical: 12 },
  resultListTeam: { flex: 1, minWidth: 0, gap: 6 },
  resultListTeamName: {
    color: C.ink,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: F.bold,
  },
  resultListScorers: {
    minHeight: 28,
    color: C.muted,
    fontSize: 11,
    lineHeight: 14,
  },
  resultListScore: {
    width: 82,
    color: C.redDark,
    fontSize: 27,
    lineHeight: 32,
    textAlign: "center",
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
  },
  resultListActions: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  resultListAction: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  profileIdentity: {
    minHeight: 112,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  profileImageButton: {
    width: 68,
    height: 68,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "visible",
  },
  profileImage: { width: 68, height: 68 },
  profileImageInitials: { color: "white", fontSize: 20, fontFamily: F.black },
  profileImageEdit: {
    position: "absolute",
    right: -5,
    bottom: -5,
    width: 28,
    height: 28,
    backgroundColor: C.red,
    borderWidth: 2,
    borderColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  profileVerificationLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  profileMultiline: { minHeight: 94, paddingTop: 12, textAlignVertical: "top" },
  profileEvidence: {
    minHeight: 64,
    paddingHorizontal: 12,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
  },
  profilePrivacyNote: {
    minHeight: 72,
    paddingHorizontal: 12,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: "#EBEDF3",
    borderWidth: 1,
    borderColor: C.line,
  },
  profileVerificationRequested: {
    backgroundColor: "#F3F4F8",
    borderColor: C.red,
  },
  profileTabs: {
    minHeight: 48,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  profileTab: {
    minHeight: 46,
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  profileTabActive: { borderBottomColor: C.red },
  profileTabText: { color: C.muted, fontSize: 11, fontFamily: F.bold },
  profileTabTextActive: { color: C.ink },
  profileRecordStrip: {
    minHeight: 88,
    flexDirection: "row",
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: C.line,
    marginBottom: 18,
  },
  profileRecordItem: {
    flex: 1,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRightWidth: 1,
    borderColor: C.line,
  },
  profileRecordValue: {
    color: C.redDark,
    fontSize: 15,
    fontFamily: F.black,
    textAlign: "center",
  },
  portfolioRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  profileAddRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    marginBottom: 22,
  },
  scoutReportHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  publicProfileHero: {
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: "center",
    backgroundColor: C.redDark,
  },
  publicProfileImage: { width: 86, height: 86, marginBottom: 16 },
  publicProfileImageFallback: {
    width: 86,
    height: 86,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.red,
  },
  publicProfileTitle: {
    color: "white",
    fontSize: 24,
    fontFamily: F.black,
    textAlign: "center",
  },
  publicProfileMeta: { color: "#E3E7F1", marginTop: 6, textAlign: "center" },
  publicPending: {
    marginTop: 12,
    paddingVertical: 7,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.gold,
    borderRadius: 20,
  },
  publicProfileSummary: { color: C.ink, lineHeight: 21, marginBottom: 20 },
  grassrootsTabs: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 7,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  grassrootsTab: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: C.cream,
  },
  grassrootsTabActive: { backgroundColor: C.redDark },
  grassrootsTabText: {
    color: C.ink,
    fontSize: 12,
    fontFamily: F.semibold,
  },
  grassrootsTabTextActive: { color: C.white },
  grassrootsLead: { paddingVertical: 6, gap: 6 },
  grassrootsTextArea: {
    minHeight: 104,
    paddingTop: 13,
    textAlignVertical: "top",
  },
  reliabilityValue: {
    color: C.redDark,
    fontSize: 24,
    fontFamily: F.black,
  },
  groundRow: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  opportunityRow: {
    paddingVertical: 16,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  inlineTextButton: {
    alignSelf: "flex-start",
    minHeight: 38,
    justifyContent: "center",
    marginTop: 4,
  },
  quickExitButton: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: C.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  chatSafetyBar: {
    minHeight: 48,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    backgroundColor: C.cream,
  },
  chatSafetyAction: {
    minHeight: 42,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  chatSafetyText: {
    color: C.redDark,
    fontSize: 12,
    fontFamily: F.semibold,
  },
  scoreCorrectionPanel: {
    marginTop: 12,
    paddingTop: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  scoreCorrectionInputs: {
    flexDirection: "row",
    gap: 10,
  },
  headerBell: {
    width: 44,
    height: 44,
    marginLeft: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  headerBellBadge: {
    position: "absolute",
    top: 3,
    right: 2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: C.you,
    borderWidth: 2,
    borderColor: C.shell,
    alignItems: "center",
    justifyContent: "center",
  },
  headerBellBadgeText: {
    color: C.white,
    fontSize: 11,
    lineHeight: 11,
    fontFamily: F.black,
  },
  notificationRow: {
    minHeight: 76,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  notificationIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#EFF0F3",
    alignItems: "center",
    justifyContent: "center",
  },
  notificationUnreadDot: {
    position: "absolute",
    right: 3,
    top: 3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.you,
    borderWidth: 1,
    borderColor: C.white,
  },
  notificationTitle: {
    color: C.ink,
    fontSize: 13,
    lineHeight: 17,
    fontFamily: F.bold,
  },
  notificationBody: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  notificationClear: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  moreSignOut: {
    minHeight: 66,
    marginTop: 28,
    marginBottom: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  moreSignOutTitle: {
    color: C.danger,
    fontSize: 14,
    fontFamily: F.bold,
  },
  moreSignOutCopy: {
    color: C.muted,
    fontSize: 11,
    marginTop: 3,
  },
  moreSignOutCompact: {
    marginTop: 0,
    marginBottom: 0,
  },
  roleMorePage: {
    flex: 1,
  },
  roleMoreFooter: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 2,
    backgroundColor: C.cream,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.line,
  },
  conversationMessages: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 8,
  },
  chatEmpty: {
    flex: 1,
    minHeight: 220,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  chatNotice: {
    minHeight: 48,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: "#FBE9EC",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chatRoomIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#EFF0F3",
    alignItems: "center",
    justifyContent: "center",
  },
  chatRoomState: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  chatRoomStateText: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
  },
  teamStatsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
  },
  teamStatCell: {
    width: "25%",
    minHeight: 68,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
  },
  teamStatValue: {
    color: C.ink,
    fontSize: 20,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  teamStatLabel: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
    marginTop: 3,
  },
  teamPpgRow: {
    minHeight: 52,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F5F6F7",
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: C.line,
  },
  matchStoryScore: {
    marginHorizontal: 14,
    marginTop: 14,
    padding: 14,
    borderRadius: 12,
    backgroundColor: C.redDark,
  },
  matchStoryState: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  matchStoryTeams: {
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  matchStorySide: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 8,
  },
  matchStoryTeam: {
    color: C.white,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: F.bold,
    textAlign: "center",
  },
  matchStoryVenueLabel: {
    color: "#CDD3E0",
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 1,
  },
  matchStoryScoreBlock: {
    width: 88,
    alignItems: "center",
  },
  matchStoryScoreValue: {
    color: C.white,
    fontSize: 34,
    lineHeight: 40,
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
  },
  matchStoryVerified: {
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  matchStoryBody: {
    paddingHorizontal: 14,
    paddingTop: 24,
    paddingBottom: 32,
  },
  matchStorySectionTitle: {
    color: C.ink,
    fontSize: 15,
    fontFamily: F.black,
    marginBottom: 8,
  },
  matchStoryEvent: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  matchStoryMinute: {
    width: 38,
    color: C.red,
    fontSize: 12,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  matchStoryEventMark: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#EFF0F3",
    alignItems: "center",
    justifyContent: "center",
  },
  statsScopeHeader: {
    minHeight: 70,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  statsScopeIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFF0F3",
  },
  statsPeriodControl: {
    paddingVertical: 14,
    gap: 7,
  },
  statsPeriodButton: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },
  statsPeriodButtonActive: {
    borderColor: C.redDark,
    backgroundColor: C.redDark,
  },
  statsPeriodText: {
    color: C.ink,
    fontSize: 11,
    fontFamily: F.semibold,
  },
  statsPeriodTextActive: {
    color: C.white,
  },
  statsChoiceControl: {
    paddingVertical: 8,
    gap: 7,
  },
  statsChoiceButton: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
  },
  statsChoiceButtonActive: {
    borderColor: C.red,
    backgroundColor: "#FBE9EC",
  },
  statsChoiceText: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.semibold,
  },
  statsChoiceTextActive: {
    color: C.redDark,
  },
  statsFilterLabel: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.bold,
    letterSpacing: 1,
    marginTop: 10,
  },
  publicTeamStatHero: {
    minHeight: 92,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  statRecordRow: {
    minHeight: 66,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  publicStatsLeaderRow: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  publicStatsPosition: {
    width: 28,
    color: C.red,
    fontSize: 15,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  publicStatsValue: {
    color: C.ink,
    fontSize: 18,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  competitionStructure: {
    gap: 16,
    marginBottom: 24,
  },
  competitionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  competitionSectionHeading: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
    paddingBottom: 12,
  },
  bracketScroll: {
    paddingVertical: 8,
    paddingHorizontal: 2,
    minHeight: 250,
  },
  bracketRound: {
    width: 184,
    marginRight: 24,
  },
  bracketRoundTitle: {
    color: C.redDark,
    fontSize: 11,
    fontFamily: F.black,
    textTransform: "uppercase",
  },
  bracketRoundMatches: {
    marginTop: 12,
  },
  bracketMatch: {
    width: 176,
    minHeight: 74,
    borderRadius: 8,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    paddingVertical: 5,
    position: "relative",
  },
  bracketTeam: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    gap: 7,
  },
  bracketTeamMirrored: {
    flexDirection: "row-reverse",
  },
  bracketTeamMark: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: C.red,
    borderWidth: 1,
    borderColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
  bracketTeamMarkText: {
    color: C.white,
    fontSize: 11,
    fontFamily: F.black,
  },
  bracketTeamName: {
    flex: 1,
    color: C.ink,
    fontSize: 11,
    fontFamily: F.bold,
  },
  bracketDivider: {
    height: 1,
    backgroundColor: C.line,
  },
  bracketConnector: {
    position: "absolute",
    right: -25,
    top: 36,
    width: 24,
    height: 1,
    backgroundColor: C.line,
  },
  bracketConnectorLeft: {
    left: -25,
    right: undefined,
  },
  bracketFinalConnectorLeft: {
    left: -25,
    right: undefined,
  },
  bracketFinalColumn: {
    width: 184,
    marginRight: 24,
    alignItems: "center",
  },
  bracketChampionMark: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: C.redDark,
    alignItems: "center",
    justifyContent: "center",
  },
  groupTables: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  groupTable: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    overflow: "hidden",
  },
  groupTableHeader: {
    minHeight: 42,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.cream,
  },
  groupTableRow: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  groupTeamName: {
    flex: 1,
    color: C.ink,
    fontSize: 12,
    fontFamily: F.bold,
  },
  groupNumbers: {
    width: 82,
    color: C.ink,
    fontSize: 11,
    fontFamily: F.semibold,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },
  groupQualification: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: C.green,
    fontSize: 12,
    fontFamily: F.bold,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  stageTransition: {
    minHeight: 52,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#EDF7F1",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roundRobinTable: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    overflow: "hidden",
  },
  roundRobinRow: {
    minHeight: 42,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  roundRobinHead: {
    borderTopWidth: 0,
    backgroundColor: C.cream,
  },
  roundRobinNumbers: {
    width: 154,
    color: C.ink,
    fontSize: 12,
    fontFamily: F.bold,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },
  structureEmpty: {
    padding: 18,
    gap: 4,
  },
  tournamentResults: {
    gap: 12,
    marginBottom: 24,
  },
  championPanel: {
    minHeight: 92,
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: C.redDark,
  },
  championLabel: {
    color: C.gold,
    fontSize: 11,
    fontFamily: F.black,
  },
  championName: {
    marginTop: 2,
    color: C.white,
    fontSize: 21,
    lineHeight: 25,
    fontFamily: F.black,
  },
  competitionStatusNote: {
    minHeight: 54,
    padding: 12,
    borderRadius: 10,
    backgroundColor: C.cream,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tournamentHonourRow: {
    minHeight: 66,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  tournamentResultRow: {
    minHeight: 62,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  tournamentResultScore: {
    minWidth: 56,
    color: C.redDark,
    fontSize: 18,
    fontFamily: F.score,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },
  prizeSummary: {
    minHeight: 66,
    marginTop: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: C.cream,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  matchdayBlock: {
    borderRadius: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    padding: 12,
    gap: 8,
  },
  matchdayFixture: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 8,
  },
  matchdayTeam: {
    flex: 1,
    color: C.ink,
    fontSize: 11,
    fontFamily: F.bold,
  },
  matchdayVersus: {
    color: C.muted,
    fontSize: 11,
    fontFamily: F.black,
  },
  dayPlan: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  dayPlanItem: {
    minWidth: 145,
    flex: 1,
    minHeight: 96,
    padding: 14,
    borderRadius: 10,
    backgroundColor: C.redDark,
    gap: 5,
  },
  legalLinks: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 14,
    paddingHorizontal: 12,
  },
  legalLinkText: {
    color: C.redDark,
    fontSize: 11,
    lineHeight: 16,
    fontFamily: F.semibold,
    textDecorationLine: "underline",
  },
  legalLinkTextLight: { color: C.white },
  legalLinkDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.muted,
  },
  legalLinkDotLight: { backgroundColor: "#B1B9CD" },
  legalSafe: { flex: 1, backgroundColor: C.cream },
  legalHeader: {
    minHeight: 72,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  legalBackButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
  },
  legalContent: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    paddingBottom: 48,
  },
  legalIntro: {
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 26,
    backgroundColor: C.redDark,
  },
  legalIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF12",
    marginBottom: 20,
  },
  legalTitle: {
    maxWidth: 600,
    color: C.white,
    fontSize: 34,
    lineHeight: 39,
    letterSpacing: -0.9,
    fontFamily: F.score,
  },
  legalUpdated: {
    marginTop: 8,
    color: C.gold,
    fontSize: 12,
    lineHeight: 15,
    fontFamily: F.bold,
  },
  legalSummary: {
    maxWidth: 620,
    marginTop: 16,
    color: "#DCE0E8",
    fontSize: 14,
    lineHeight: 21,
  },
  legalDocument: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: C.white,
  },
  legalSection: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: 23,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  legalSectionNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.cream,
  },
  legalSectionNumberText: {
    color: C.red,
    fontSize: 11,
    fontFamily: F.black,
    fontVariant: ["tabular-nums"],
  },
  legalSectionBody: { flex: 1, maxWidth: 680 },
  legalSectionTitle: {
    color: C.ink,
    fontSize: 17,
    lineHeight: 22,
    fontFamily: F.black,
    marginBottom: 8,
  },
  legalParagraph: {
    color: "#453D4D",
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 9,
  },
  legalSwitchPanel: {
    marginHorizontal: 20,
    marginTop: 24,
    padding: 18,
    borderRadius: 12,
    backgroundColor: C.redDark,
  },
  legalSwitchTitle: {
    color: C.white,
    fontSize: 16,
    lineHeight: 21,
    fontFamily: F.bold,
  },
  legalSwitchButton: {
    minHeight: 48,
    marginTop: 14,
    paddingHorizontal: 14,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.gold,
  },
  legalSwitchButtonText: {
    color: C.redDark,
    fontSize: 12,
    fontFamily: F.black,
  },
  notFoundSafe: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: C.redDark,
  },
  notFoundPitch: {
    position: "absolute",
    top: -90,
    right: -130,
    width: 430,
    height: 650,
    borderWidth: 2,
    borderColor: "#FFFFFF18",
    transform: [{ rotate: "18deg" }],
  },
  notFoundHalfwayLine: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: "rgba(7, 20, 51, 0.72)",
  },
  notFoundCircle: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 170,
    height: 170,
    marginLeft: -85,
    marginTop: -85,
    borderRadius: 85,
    borderWidth: 2,
    borderColor: "#FFFFFF18",
  },
  notFoundBall: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 58,
    height: 58,
    marginLeft: -29,
    marginTop: -29,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.gold,
  },
  notFoundContent: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  notFoundCodeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 20,
  },
  notFoundCode: {
    color: C.white,
    fontSize: 72,
    lineHeight: 76,
    letterSpacing: -2.2,
    fontFamily: F.score,
  },
  notFoundZero: {
    width: 65,
    height: 65,
    borderRadius: 33,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: C.gold,
  },
  notFoundTitle: {
    maxWidth: 520,
    color: C.white,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -1,
    fontFamily: F.score,
  },
  notFoundCopy: {
    maxWidth: 460,
    marginTop: 13,
    color: "#CAD2E4",
    fontSize: 14,
    lineHeight: 22,
  },
  notFoundButton: {
    width: "100%",
    maxWidth: 330,
    minHeight: 52,
    marginTop: 28,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.gold,
  },
  notFoundButtonText: {
    color: C.redDark,
    fontSize: 13,
    fontFamily: F.black,
  },
});
installGlobalCrashHandler();

// Safety net: if a screen crashes, show a friendly page instead of a blank or
// red screen, and send a short crash report.
class CrashBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, attempt: 0 };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error, info) {
    reportCrash(error, `render ${String(info?.componentStack || "").slice(0, 180)}`);
  }
  render() {
    if (!this.state.failed)
      return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
    return (
      <View style={s.crashScreen}>
        <Ionicons name="football-outline" size={48} color={C.gold} />
        <Text style={s.crashTitle}>Something went wrong</Text>
        <Text style={s.crashBody}>
          Your teams and matches are safe. Tap below to go back to the app.
        </Text>
        <Pressable
          onPress={() =>
            this.setState((state) => ({ failed: false, attempt: state.attempt + 1 }))
          }
          style={s.crashButton}
          accessibilityRole="button"
        >
          <Text style={s.crashButtonText}>Back to Grassroots</Text>
        </Pressable>
      </View>
    );
  }
}

// Grassroots is a light app. Without this, phones in dark mode repaint it badly.
if (Platform.OS === "web" && typeof document !== "undefined") document.documentElement.style.colorScheme = "only light";

export default function FriendliesRoot() {
  return (
    <SafeAreaProvider>
      <UiPrefsProvider>
        <CrashBoundary>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_MOVES}>
            <App />
          </KeyboardAvoidingView>
          <DialogHost />
        </CrashBoundary>
      </UiPrefsProvider>
    </SafeAreaProvider>
  );
}

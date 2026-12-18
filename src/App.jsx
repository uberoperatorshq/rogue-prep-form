import { useEffect, useMemo, useRef, useState } from "react";

// =========================================================================
// CONFIG
// =========================================================================

// Set to an embed URL (YouTube, Loom, Vimeo, etc.) to wire a real video on
// the completion screen. Leave empty to render the styled placeholder card
// (which always shows the CTA below). Swappable without any other code change.
// Andy plays at 1.5x with captions on by default (Patrick 2026-10-04); viewers can still change both in the player.
const COMPLETION_VIDEO_URL = "https://fast.wistia.net/embed/iframe/fjixekaj02?playbackRate=1.5&controlsVisibleOnLoad=false&plugin%5Bcaptions-v1%5D%5BonByDefault%5D=true";
const COMPLETION_VIDEO_TITLE = "Watch the pre-call training";
// "About 15 minutes": 23:49 at the player's default 1.5x (Patrick 2026-11-15).
const COMPLETION_VIDEO_BODY = "About 15 minutes. Watch it before your call so the call can start from your numbers.";
// Chapters (2026-10-25, Oct 20 revamp plan): engagement on the 23:49 cut is 57%, so people can
// jump to the part they care about. Seconds checked against the Wistia captions; a tap reloads
// the player at that second.
const TRAINING_CHAPTERS = [
  { t: 0, label: "Why a budget was never going to fix it" },
  { t: 249, label: "Does one more dollar make your life better or worse?" },
  { t: 482, label: "The system we build, account by account" },
  { t: 853, label: "\"Shouldn't every spare dollar just go to the debt?\"" },
  { t: 1024, label: "What the call is for, and what happens if it isn't a fit" },
  { t: 1064, label: "Why your partner needs to be on the call" },
  { t: 1140, label: "People who sat where you are now" },
];

// Six break-out videos from Andy, one question each. Order 2026-11-15 (Patrick, Wistia play rates):
// deciding first (34% play rate and the most hours watched while it sat last), affording it (39%),
// bank access, coaching, debt type, partner last (20%). Wistia hashed ids.
const BREAKOUT_TITLE = "Questions almost everyone asks before this call";
// Run times from Wistia (2026-10-25), rounded to the nearest second like the Wistia player shows them; 10:36 in total. Stills = each media's custom thumbnail.
const PARTNER_VIDEO_ID = "ywdmppplme";
const WISTIA_STILL = "https://embed-ssl.wistia.com/deliveries/";
const BREAKOUT_VIDEOS = [
  {
    id: "w9d1mfco1k",
    len: "3:09",
    still: "883b88b099b8ee185fdbb0db11ed5da3",
    q: "Do I have to decide on the call?",
    a: "Nobody makes you. What the hour looks like, and what \"let me think about it\" usually means.",
  },
  {
    id: "ncze2s7sqh",
    len: "1:55",
    still: "9a962b60838645f3ab609ec6c4c55f7e",
    q: "What if I can't afford this right now?",
    a: "Don't do the math against today's balance. What standing still costs, in interest.",
  },
  {
    id: "r90kiktykf",
    len: "0:52",
    still: "5b1ccf04d09d6387875a9fda0b40fab9",
    q: "Do you get access to my bank accounts?",
    a: "No. Never. Your accounts, your logins, a coach beside you while you click.",
  },
  {
    id: "p25usn12bi",
    len: "2:13",
    still: "d9f783991b8433dd77cd866e6db7c8e5",
    q: "Would you be coaching me personally?",
    a: "No, and here's why that's better for you. What the ninety days feel like, and who's beside you.",
  },
  {
    id: "x1qh1guv4j",
    len: "1:21",
    still: "b62863bf8a7d1a00317dfa90daa11b5e",
    q: "Is this debt consolidation? Or debt settlement?",
    a: "Neither. Andy rules out the three things people assume, and hands the rest to your strategist.",
  },
  {
    id: "ywdmppplme",
    len: "1:06",
    still: "169985d1352f3993adabbb08dc29d797",
    q: "What if I want to do this without my partner?",
    a: "Handling money apart is part of what got you here. Why one of you in the room cannot fix it.",
  },
];

// Client wins wall: Slack screenshots from the client channels, names blurred.
// Picked 2026-10-19 from wins-web.zip (85 files, 34 leaked a name or face and
// were dropped). Files in public/prep-assets/wins so the /prep proxy serves them.
// 2026-11-15 (Patrick): win-s74 dropped (too small to read on a phone); win-s90b = red name bar
// re-blurred grey like the rest; win-s78b = cropped above Slack's message box. Originals kept.
// Added at the bottom 2026-10-25 (Patrick). win-s88 (credit score up 75 points) held back for a
// compliance call, same as the credit-score reviews.
const WINS_TITLE = "From our client channel";
const WINS_SUB = "Real messages from Rogue clients, as they posted them. Names blurred for privacy. Individual experiences, results vary.";
const WINS = [
  { file: "win-s04.webp", w: 900, h: 294, alt: "Client: my mind is freed from the lender, the system is in place and my wife is on board." },
  { file: "win-s36.webp", w: 900, h: 400, alt: "Client: paid an $800 car repair without putting it on credit, and didn't panic." },
  { file: "win-s92.webp", w: 646, h: 398, alt: "Client couple: just over $8,000 left across our accounts after the month's major bills." },
  { file: "win-s58.webp", w: 900, h: 395, alt: "Client: I don't even remember when payday is now, and I spend on half the stuff I used to." },
  { file: "win-s73.webp", w: 900, h: 194, alt: "Client: got everything automated and organized, so much relief." },
  { file: "win-s90b.webp", w: 900, h: 540, alt: "Client: husband's $900 bonus went automatically into savings." },
  { file: "win-s78b.webp", w: 900, h: 150, alt: "Client: slept well for the first time in so long after paying everything off or down." },
];

// Trustpilot reviews, scanned 2026-10-25 (39 live, all 5 stars), newest first; the page shows the newest 9 and links to
// Trustpilot for the rest (Patrick 2026-10-25). Excerpts in the reviewer's
// own words, cut only, never reworded. Held back for a compliance call: Kara Turrentine, Lissetth Jarquin,
// Jennifer Crabtree (credit-score claims), Daniel Geyer (investment returns).
// Picked 2026-11-15 (Patrick), one per pre-call fear: heavy debt, a couple, a skeptic. Shown first;
// the next 6 newest sit behind "Show 6 more reviews".
const PICKED_REVIEWS = ["Michael Kemper", "Jimmy Vanaria", "Dave P"];
const REVIEWS = [
  {
    "name": "Gary",
    "date": "October 22, 2026",
    "text": "I own a couple of small businesses with large sums of money constantly moving in and out. For the past 12 years, I've been so focused on managing cash flow on the business side that I let my personal finances get away from me. Rogue Finance changed that. In just four months, my personal finances are night and day compared to where they were."
  },
  {
    "name": "Erik Thomas",
    "date": "October 20, 2026",
    "text": "Rogue Finance was one of the best financial moves I ever made. They really helped me get my financials in order and the system really works! Its super flexible and can expand or contract as needed. Thanks Andy and Joanna for all your help!"
  },
  {
    "name": "Dahianna Soris-Becerril",
    "date": "October 20, 2026",
    "text": "After years and yrs of trying to budget using spreadsheets, every dollar app, and YNAB app, I had failed. One simple worksheet where I could see everything and a simple effective system that sets everything on autopilot was the missing piece to finally put us on The right track! While we still have a lot to accomplish, we can breathe easier knowing we have a solid plan to pay off debt, to save for emergencies and invest in our future!"
  },
  {
    "name": "Michael Kemper",
    "date": "September 28, 2026",
    "text": "We started this program at a desperate place in our finances. We were drowning in debt payments, high interest rates, unable to keep track of everything and over-drafting left and right. I kept saying, “I make too much money to be living like this!” We haven’t over-drafted once since we started, which is huge. We feel so much lighter, and have hope for our financial future now."
  },
  {
    "name": "Rich F",
    "date": "September 25, 2026",
    "text": "There are other companies offering programs and apps, etc. but this group is real and genuine, extremely supportive, and they actually care about your success long term. Changed my life. Wish I had this system 30 years ago!"
  },
  {
    "name": "Nick",
    "date": "September 16, 2026",
    "text": "Fantastic coaching and support throughout the entire process. Joanna was amazing :) None of this is rocket science at the end of the day, but much of us lack the ability and confidence to ACT on the information in front of us. You just need a push and someone to get you started."
  },
  {
    "name": "Mari Hayes Cockerell",
    "date": "September 14, 2026",
    "text": "Rogue Finance is legit! Before I got to work with his team, I still freaked out a little and wondered if I had been an idiot and fallen for a scam! But just a couple sessions in, things were turning around for us. So glad I made this decision!"
  },
  {
    "name": "Ainsley Watson",
    "date": "September 13, 2026",
    "text": "This program was great. I got paired with some amazing coaches and they not only addressed the financial piece but also helped me with the emotional side of money. I’m in a place now where I feel better able to make decisions and my money is working for me."
  },
  {
    "name": "Michele Ponik",
    "date": "September 8, 2026",
    "text": "Life changing program. Lots of support to set you up to succeed. I can’t believe the 90 days are up already but I’ve learned so much and it’s greatly reduced my anxiety surrounding money. I finally feel in control of my money for the first time in my life."
  },
  {
    "name": "Jackie Feland",
    "date": "August 16, 2026",
    "text": "My husband and I have both worked full time while raising 3 sweet kiddos and no matter how much more money we made a year we always caught ourselves living pay check to pay check. With the systems Joanna and the team gave us we were able to put thousands in savings in 90 days. I was skeptical the first week if it would work for our family and lifestyle but it immediately paid off!"
  },
  {
    "name": "Michael Bell",
    "date": "July 26, 2026",
    "text": "We came to Rogue Finance feeling completely underwater. Our bills were scattered everywhere, we were constantly worried about overdrafting, and we couldn't see a clear picture of our own money. They helped us build a simple, automated flow where our paychecks route themselves to the right places. For the first time we actually understand where every dollar goes."
  },
  {
    "name": "Suzanne Whitlock",
    "date": "July 25, 2026",
    "text": "I had to have house repair & didn't realize how much money I made & how much I was spending. Andy & Jennifer are so smart, savvy & sweet. I feel I learned invaluable info that is changing my financial life & I am so grateful."
  },
  {
    "name": "Frank Curcio",
    "date": "July 23, 2026",
    "text": "My wife and I both make good money. We have 2 teen kids and couldn’t understand how the negative account balances started happening. Today we are $1K+ in positive cash flow with cars paid off and actually talking about building up our savings from one month to 3 or even 6 months."
  },
  {
    "name": "Dominic Phelps",
    "date": "July 15, 2026",
    "text": "Rogue Team is nothing short of amazing. There knowledge, the relatability, and realistic goal setting makes you feel like it is achievable. I highly recommend this program for any person looking to change their relationship with money!"
  },
  {
    "name": "Matthew Birdsall",
    "date": "July 1, 2026",
    "text": "I’m a single parent of three with a great job, yet I was still constantly living paycheck to paycheck. I had tried to budget for years with zero success. They taught me how to stop judging myself, and I finally dropped the guilt of saying, \"I shouldn't have bought that.\" Today, I am actively hitting savings goals for my kids, and our end-of-summer travel plans are fully funded."
  },
  {
    "name": "Trace",
    "date": "June 18, 2026",
    "text": "Rogue Finance, Andy and Joanna helped me understand there’s a better way to manage money by paying myself first!!! It’s sounds simple but there’s a process / transition that they walk you through every step of the way!!"
  },
  {
    "name": "Dave",
    "date": "June 16, 2026",
    "text": "I cannot say enough good things about Rogue Finance and their team. From the very beginning, they have provided an exceptional level of service, communication, and personal attention. The team’s responsiveness, professionalism, and genuine care for their clients are evident in every interaction."
  },
  {
    "name": "Melissa Trask",
    "date": "May 27, 2026",
    "text": "Before this class, I was stressing about money multiple times a day. Now I check my account once a week, guilt-free. The program makes saving money completely effortless while still ensuring I have money left over to spend. My only real regret is that I didn't find this program 10 years ago!"
  },
  {
    "name": "Ken F",
    "date": "May 1, 2026",
    "text": "Andy’s Automatic Money (AMF) course and system just works. They helped me get out of a reactive financial posture and into a proactive planner archetype. I’m super grateful especially to my knowledgeable coach Joanna for successfully hand holding me through the process."
  },
  {
    "name": "David MacNiven",
    "date": "April 17, 2026",
    "text": "It's hard to admit to gaps in knowledge around personal finance and being successful professionally while struggling to manage debt and savings for my family. Andy and Joanna at Rogue Finance are incredible and the system they teach is one that brings awareness and clarity to managing money."
  },
  {
    "name": "Gabe Smith",
    "date": "April 16, 2026",
    "text": "Andy's coaching helped us to completely rethink the way we handle our business and personal finance. He showed us the power of automation and the freedom of systems that work. But the biggest payoff of our time with Andy didn't have anything to do with money. His thoughtful, kind, direct, and relationally attuned approach provided a pathway for growth in our marriage too."
  },
  {
    "name": "josh acuff",
    "date": "April 15, 2026",
    "text": "As a small business owner, I feel more at peace with our financial situation now than I have in the past 5 years. Don't walk, run to get started and take that first step to changing your relationship to your finances for the rest of your life."
  },
  {
    "name": "Emma Skelton",
    "date": "March 28, 2026",
    "text": "Andy was just fabulous. He was gracious, non-judgemental and patient as we worked through all our finances. Fast forward a year, and we paid off over $100k in car loans and other debt, and never felt deprived or missing out on other activities. This year, we have been able to put over $200,000 into our retirement accounts, something that seemed impossible just a few years ago."
  },
  {
    "name": "Jimmy Vanaria",
    "date": "March 23, 2026",
    "text": "My wife and I have been stuck in a paycheck-to-paycheck cycle for our entire marriage, and no matter how much we earned, it always felt like we were just trying to stay afloat. Working with Rogue Finance completely changed that in just 90 days. We’re not just “getting by” anymore. We feel in control."
  },
  {
    "name": "Lea Murrell",
    "date": "March 11, 2026",
    "text": "Andy, Joanna, and the Rogue Financial process have changed my life so incredibly significantly in three short months! Following a divorce, some other financial setbacks, and largely just not being very financially savvy I was not in a good place despite making a decent single income. The program itself, the communication, and the encouragement that this has provided was exactly what I needed."
  },
  {
    "name": "Jonjon Battles",
    "date": "February 20, 2026",
    "text": "Andy helped me put aside the fear and confusion I had about money and helped bring it into focus. Laid a plan based on what I've got coming in and going out and is there to support and answer questions, give ideas any time."
  },
  {
    "name": "Camille West",
    "date": "February 11, 2026",
    "text": "The team at Rogue Finance helped me gain meaningful clarity and structure around my finances. Andy, Joanna, and the entire team were knowledgeable, supportive, and genuinely invested in my progress. While I was responsible for doing the work, their guidance and accountability made all the difference."
  },
  {
    "name": "Dave P",
    "date": "February 11, 2026",
    "text": "I was very skeptical going into this because there are a TON of online scams in the finance world. Trust me when I say Andy and team are the real deal. They don’t ask for your passwords or any personal information except for the amount of debt you have, your income, and your monthly spending. Andy is a real dude who you’ll talk to on zoom calls and is completely accessible as you go through the program."
  },
  {
    "name": "Beatrice Urtecho",
    "date": "February 6, 2026",
    "text": "Andy is so easy to talk to and work with. He was able to help me understand finance in a way I hadn’t been taught before. He helped me save enough money so I could open my own business and be able to travel. Working with him has been life changing!"
  },
  {
    "name": "Justin C.",
    "date": "February 5, 2026",
    "text": "A big part of my income is variable and paid quarterly, so traditional budgeting never really fit my life. Andy helped me build an automated, rules-based system that’s simple and honestly hard to mess up. The biggest win, though, is peace of mind. I feel in control instead of guessing."
  },
  {
    "name": "Jeff",
    "date": "February 3, 2026",
    "text": "Andy and his team have been excellent to work with to change my view on my finances. They are upfront and honest. They have lots of experience with difficult financial situations so don’t be afraid to be vulnerable with them about your finances."
  },
  {
    "name": "JZ",
    "date": "February 2, 2026",
    "text": "Andy brings clarity to a space that often feels confusing and intimidating. He explains financial decisions in plain language, focuses on real outcomes, and puts people first at every step. You never feel rushed. You never feel sold to. You feel informed and supported."
  },
  {
    "name": "Sloane",
    "date": "February 2, 2026",
    "text": "As a young married couple looking to start out on the right foot, Andy and his team have made understanding and managing our money not only feel possible, but very exciting! I’m so grateful for the support they offer, and the insights of this system."
  },
  {
    "name": "Thrnmanz",
    "date": "January 30, 2026",
    "text": "Working with Andy and Rogue Finance we really were able to see our finances as a whole. He opened our eyes to see where our spending habits were coming from and helped us create a comfortable budget."
  },
  {
    "name": "Bridget Finn",
    "date": "January 28, 2026",
    "text": "I was never good with money. I had a lot of shame around it. Over the years my income increased steadily enough but I always found myself in the same paycheck to paycheck cycle. Andy’s “recipe” helped me to build a system where my money works for me. My bills are paid automatically. My savings are growing automatically."
  }
];

// VITE_* overrides exist only for local testing against a mock; production uses the defaults.
const WEBHOOK_URL = import.meta.env.VITE_SUBMIT_URL || "https://uberops.app.n8n.cloud/webhook/prep-form";
// Pre-fill: the closer booking link carries a signed token (?t=). This returns the
// setter's numbers for the contact; anything else and the form stays blank.
const PREFILL_URL = import.meta.env.VITE_PREFILL_URL || "https://uberops.app.n8n.cloud/webhook/prep-prefill";
// Results link (2026-10-23): submit saves the answers in Supabase under a random id; the
// ?view=complete&r=<id> link asks this for the few values the completion page shows.
const RESULTS_URL = import.meta.env.VITE_RESULTS_URL || "https://uberops.app.n8n.cloud/webhook/prep-results";
// Step tracking (2026-11-15): one small ping each time someone reaches a step, so we can see
// where people stop and whether stopping goes with a no-show. No answers or money numbers are
// sent, only the step, the page-load id and the booking token (n8n reads the contact from it).
// Demo previews only (never set in production): a fixed pre-fill reply so a reviewer sees the
// setter numbers, age and call card without any live lookup.
// Each try waits 12s; pauses between tries in ms. Five tries, about 1.5 minutes at the very most.
const PREFILL_TRY_MS = 12000;
const PREFILL_GAPS_MS = [2000, 5000, 10000, 20000];
const DEMO_PREFILL = import.meta.env.VITE_DEMO_PREFILL || "";
const TRACK_URL = import.meta.env.VITE_TRACK_URL || "https://uberops.app.n8n.cloud/webhook/prep-track";
const STEP_EVENTS = ["opened", "income", "credit_debt", "assets_monthly", "you_and_money", "submitted"];

// =========================================================================
// THEME TOKENS  (kept consistent with the existing live form)
// =========================================================================

const ACCENT = "#b33d33";
const BG = "#111111";
const CARD = "#1a1a1a";
const BORDER = "#2a2a2a";
const TEXT = "#e8e8e8";
const MUTED = "#888888";
const INPUT_BG = "#222222";
const ERR = "#d96a5a";     // red-amber for inline error text on required-blank
const NUDGE = "#d8a35e";   // amber, kept for any soft nudges

const styles = {
  page: {
    minHeight: "100vh",
    background: BG,
    color: TEXT,
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    padding: 0,
  },
  inner: {
    maxWidth: 560,
    margin: "0 auto",
    padding: "24px 18px 56px",
  },
  logoWrap: { textAlign: "center", marginTop: 8, marginBottom: 6 },
  logoRogue: { fontSize: 20, fontWeight: 800, letterSpacing: 2, color: "#fff" },
  logoFinance: { fontSize: 20, fontWeight: 800, letterSpacing: 2, color: ACCENT },
  subtitle: {
    textAlign: "center",
    color: MUTED,
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 1.5,
  },
  privacy: {
    textAlign: "center",
    fontSize: 11,
    color: "#888",
    marginBottom: 24,
    lineHeight: 1.5,
    padding: "0 12px",
  },
  progressBar: { display: "flex", gap: 4, marginBottom: 28 },
  progressDot: (active, done) => ({
    flex: 1,
    height: 3,
    borderRadius: 2,
    background: done ? ACCENT : active ? ACCENT : BORDER,
    opacity: done ? 0.5 : 1,
    transition: "all 0.3s",
  }),
  stepLabel: {
    fontSize: 11,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  stepTitle: { fontSize: 22, fontWeight: 600, marginBottom: 6, color: "#fff", lineHeight: 1.25 },
  stepDesc: { fontSize: 14, color: MUTED, marginBottom: 22, lineHeight: 1.55 },
  card: {
    background: CARD,
    borderRadius: 12,
    border: `1px solid ${BORDER}`,
    padding: 20,
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 12,
    color: MUTED,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  fieldBlock: { marginBottom: 14 },
  fieldBlockLast: { marginBottom: 0 },
  label: {
    display: "block",
    fontSize: 13,
    color: TEXT,
    marginBottom: 6,
    fontWeight: 500,
    lineHeight: 1.35,
  },
  optionalTag: { color: "#888", fontWeight: 400, marginLeft: 4 },
  errText: { fontSize: 12, color: ERR, marginTop: 6, lineHeight: 1.45 },
  blankNote: { fontSize: 13, color: ERR, textAlign: "center", marginBottom: 10, lineHeight: 1.45 },
  prefillHint: { fontSize: 12, color: "#777", marginTop: 6, lineHeight: 1.45 },
  submitErr: {
    fontSize: 13,
    color: ERR,
    background: "#241616",
    border: `1px solid ${ERR}`,
    borderRadius: 8,
    padding: "10px 12px",
    marginTop: 14,
    lineHeight: 1.5,
    textAlign: "center",
  },
  calcReadout: {
    fontSize: 13,
    color: "#aaa",
    background: "#1e1e1e",
    border: `1px solid ${BORDER}`,
    borderRadius: 8,
    padding: "10px 12px",
    marginTop: 10,
    lineHeight: 1.5,
    wordBreak: "normal",
    overflowWrap: "break-word",
  },
  calcConfirm: {
    fontSize: 12,
    color: "#9a9a9a",
    marginTop: 8,
    lineHeight: 1.45,
    fontStyle: "italic",
  },
  helper: { fontSize: 13, color: "#9a9a9a", marginBottom: 8, lineHeight: 1.45 },
  nudge: { fontSize: 12, color: NUDGE, marginTop: 6, lineHeight: 1.45 },
  input: {
    width: "100%",
    background: INPUT_BG,
    border: `1px solid ${BORDER}`,
    borderRadius: 8,
    padding: "12px 12px",
    color: TEXT,
    fontSize: 16,
    outline: "none",
    boxSizing: "border-box",
  },
  textarea: {
    width: "100%",
    background: INPUT_BG,
    border: `1px solid ${BORDER}`,
    borderRadius: 8,
    padding: "12px 12px",
    color: TEXT,
    fontSize: 16,
    outline: "none",
    minHeight: 110,
    resize: "vertical",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  select: {
    width: "100%",
    background: INPUT_BG,
    border: `1px solid ${BORDER}`,
    borderRadius: 8,
    padding: "12px 12px",
    color: TEXT,
    fontSize: 16,
    outline: "none",
    boxSizing: "border-box",
    appearance: "none",
  },
  addBtn: {
    background: "none",
    border: `1px dashed ${BORDER}`,
    borderRadius: 8,
    padding: 10,
    width: "100%",
    color: MUTED,
    fontSize: 13,
    cursor: "pointer",
    marginTop: 4,
  },
  removeBtn: {
    background: "none",
    border: "none",
    color: "#666",
    fontSize: 22,
    cursor: "pointer",
    padding: "0 0 0 8px",
    lineHeight: 1,
  },
  row: { display: "flex", gap: 10, alignItems: "flex-end", marginBottom: 12, flexWrap: "wrap" },
  flex: (n) => ({ flex: n, minWidth: 0 }),
  nav: { display: "flex", gap: 12, marginTop: 28 },
  btnPrimary: {
    flex: 1,
    background: ACCENT,
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "14px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    transition: "opacity 0.2s",
  },
  btnSecondary: {
    flex: 1,
    background: "none",
    color: MUTED,
    border: `1px solid ${BORDER}`,
    borderRadius: 8,
    padding: "14px",
    fontSize: 15,
    cursor: "pointer",
  },
  divider: { borderTop: `1px solid ${BORDER}`, margin: "16px 0" },
  introHeadline: {
    fontSize: 26,
    fontWeight: 700,
    color: "#fff",
    lineHeight: 1.2,
    marginTop: 8,
    marginBottom: 12,
    textAlign: "center",
  },
  introBody: {
    fontSize: 14,
    color: TEXT,
    lineHeight: 1.6,
    marginBottom: 22,
    textAlign: "center",
  },
  introStack: {
    marginBottom: 26,
  },
  introLine: {
    fontSize: 13.5,
    color: MUTED,
    lineHeight: 1.6,
    marginBottom: 14,
    textAlign: "left",
  },
  introLineLast: {
    fontSize: 13.5,
    color: MUTED,
    lineHeight: 1.6,
    marginBottom: 0,
    textAlign: "left",
  },
  doneWrap: { textAlign: "center", paddingTop: 40 },
  doneCheck: { fontSize: 56, marginBottom: 12, color: ACCENT, lineHeight: 1 },
  doneTitle: { fontSize: 24, fontWeight: 600, color: "#fff", marginBottom: 14 },
  doneBody: {
    fontSize: 15,
    color: TEXT,
    lineHeight: 1.6,
    maxWidth: 440,
    margin: "0 auto 28px",
  },
  videoCard: {
    background: CARD,
    borderRadius: 14,
    border: `1px solid ${BORDER}`,
    padding: 16,
    marginTop: 8,
  },
  videoTitle: {
    fontSize: 18,
    fontWeight: 600,
    color: "#fff",
    lineHeight: 1.3,
    textAlign: "center",
    marginBottom: 12,
  },
  videoFrame: {
    position: "relative",
    width: "100%",
    paddingTop: "56.25%", // 16:9
    background: "#000",
    borderRadius: 10,
    overflow: "hidden",
    border: `1px solid ${BORDER}`,
  },
  iframe: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    border: 0,
  },
  videoPlaceholder: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    background:
      "radial-gradient(circle at center, #2a1a18 0%, #161010 65%, #0a0707 100%)",
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.06)",
    border: `2px solid ${ACCENT}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderLeft: `18px solid ${ACCENT}`,
    borderTop: "11px solid transparent",
    borderBottom: "11px solid transparent",
    marginLeft: 5, // optical centering
  },
  videoSoon: {
    fontSize: 11,
    color: "#888",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  videoCta: {
    fontSize: 14,
    color: TEXT,
    fontWeight: 500,
    lineHeight: 1.45,
    textAlign: "center",
    marginTop: 14,
  },
};

// =========================================================================
// DATA TABLES
// =========================================================================

const US_STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware",
  "District of Columbia","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota",
  "Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico",
  "New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island",
  "South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington",
  "West Virginia","Wisconsin","Wyoming","Other / outside US",
];

const BANK_CHECK_OPTIONS = [
  "Multiple times a day",
  "Daily",
  "A few times a week",
  "Weekly",
  "A few times a month",
  "Rarely, I avoid looking",
];
// financialFrustration is deliberately free text with no example options:
// pre-written choices lead the answer, and closers want the prospect's own words.

const LITERACY_OPTIONS = [
  { value: "0", label: "0 - I have no idea what I'm doing" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
  { value: "6", label: "6" },
  { value: "7", label: "7" },
  { value: "8", label: "8" },
  { value: "9", label: "9" },
  { value: "10", label: "10 - I should be in charge of the US Treasury" },
];

// =========================================================================
// HELPERS
// =========================================================================

// Blank or non-numeric  → null (NEVER 0).  This guarantees the payload
// distinguishes "left it blank" from "really zero".
function parseNumOrNull(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function fmtMoney(n) {
  return "$" + Math.abs(Math.round(n)).toLocaleString();
}

function isBlankString(v) {
  return !v || String(v).trim() === "";
}

function looksLikeEmail(v) {
  return typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

// 128 random bits, base64url (22 chars). Only the id goes in the link, never a number.
function newResultsId() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Tag Wistia plays with the prospect's email so stats name the viewer.
// No valid email = untagged player, same as before.
function withViewer(url, email) {
  if (!looksLikeEmail(email)) return url;
  return url + (url.includes("?") ? "&" : "?") + "email=" + encodeURIComponent(email.trim());
}

// Remember the submitter on this device so a return visit via the
// ?view=complete link still tags plays. Storage can throw; never block.
const VIEWER_KEY = "rogue_prep_viewer_email";
function saveViewer(email) {
  try {
    if (looksLikeEmail(email)) window.localStorage.setItem(VIEWER_KEY, email.trim());
  } catch (e) {}
}
function loadViewer() {
  try {
    return window.localStorage.getItem(VIEWER_KEY) || "";
  } catch (e) {
    return "";
  }
}

// =========================================================================
// SUBCOMPONENTS
// =========================================================================

function Header() {
  return (
    <div style={styles.logoWrap}>
      <span style={styles.logoRogue}>ROGUE </span>
      <span style={styles.logoFinance}>FINANCE</span>
    </div>
  );
}

function VideoCard({ viewer, startAt }) {
  // startAt (seconds) comes from a chapter tap: the player reloads there and starts.
  const src = startAt == null ? COMPLETION_VIDEO_URL : COMPLETION_VIDEO_URL + "&time=" + startAt + "&autoPlay=true";
  return (
    <div className="done-video-frame">
      {COMPLETION_VIDEO_URL ? (
        <iframe
          key={startAt == null ? "start" : startAt}
          style={styles.iframe}
          src={withViewer(src, viewer)}
          title={COMPLETION_VIDEO_TITLE}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <div style={styles.videoPlaceholder}>
          <div style={styles.playButton}>
            <div style={styles.playTriangle} />
          </div>
          <div style={styles.videoSoon}>Video coming soon</div>
        </div>
      )}
    </div>
  );
}

// Call time (2026-11-15): the pre-fill returns the closer call's start (and end) from GHL.
// Shown in the prospect's own time zone. A call more than an hour gone is treated as no call.
function upcomingCall(callAt) {
  const t = Date.parse(callAt || "");
  if (!Number.isFinite(t) || t < Date.now() - 3600 * 1000) return null;
  return new Date(t);
}
function callDayWord(d) {
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(d) - start(new Date())) / 864e5);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1 && days < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function callWhen(d) {
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return day + " at " + time;
}
function callZone(d) {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(d).find((x) => x.type === "timeZoneName");
    return part ? part.value : "";
  } catch {
    return "";
  }
}
// One-tap calendar file; iPhone opens it in Calendar, Android hands it to the calendar app.
function downloadCallIcs(start, end, closerName) {
  const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const stop = end && end > start ? end : new Date(start.getTime() + 60 * 60 * 1000);
  const who = closerName ? " with " + closerName : "";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rogue Finance//Prep//EN", "BEGIN:VEVENT",
    "UID:" + z(start) + "-prep@roguefinance.us", "DTSTAMP:" + z(new Date()),
    "DTSTART:" + z(start), "DTEND:" + z(stop),
    "SUMMARY:Rogue Finance call" + who,
    "DESCRIPTION:Your join link is in your confirmation email.",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "rogue-finance-call.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Goal card (2026-11-15): the prospect's own 3-year goal, word for word. Hidden when blank, when it
// has no letters, when it is a don't-know answer, or when even its first sentence runs past ~2 lines.
function goalToShow(raw) {
  const t = String(raw || "").trim().replace(/\s+/g, " ");
  if (!t || !/[a-z]/i.test(t)) return "";
  if (/^(idk|i don'?t know|dunno|not sure|unsure|n\/?a|na|none|nothing|no idea|unknown|test|\?+)[.!? ]*$/i.test(t)) return "";
  if (t.length <= 140) return t;
  const first = (t.match(/^.*?[.!?](\s|$)/) || [""])[0].trim();
  return first && first.length <= 140 ? first : "";
}

function fmtClock(sec) {
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

// Phone width matches the 640px breakpoint in index.css.
function useIsPhone() {
  const query = "(max-width: 640px)";
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(query);
    const on = () => setIsPhone(m.matches);
    m.addEventListener ? m.addEventListener("change", on) : m.addListener(on);
    return () => (m.removeEventListener ? m.removeEventListener("change", on) : m.removeListener(on));
  }, []);
  return isPhone;
}

function breakoutSrc(id, viewer, autoPlay) {
  return withViewer(
    `https://fast.wistia.net/embed/iframe/${id}?videoFoam=true&playbackRate=1.5&plugin%5Bcaptions-v1%5D%5BonByDefault%5D=true` +
      (autoPlay ? "&autoPlay=true" : ""),
    viewer
  );
}

// Oct 20 revamp plan: 20 of 44 submitters played any breakout, but players finish them. Every
// tile shows its run time; on phone the six are compact rows (still + question) and the player
// loads when tapped, so all six questions fit about one screen.
function BreakoutVideos({ viewer, openId, onOpen }) {
  const isPhone = useIsPhone();
  return (
    <div className="done-qs" id="breakouts">
      <h2 className="done-qs-title">{BREAKOUT_TITLE}</h2>
      <div className="done-qs-grid">
        {BREAKOUT_VIDEOS.map((v) => {
          const open = !isPhone || openId === v.id;
          return (
            <div
              className={"done-q" + (v.id === PARTNER_VIDEO_ID ? " done-q-hot" : "") + (open ? "" : " done-q-row")}
              key={v.id}
              id={"breakout-" + v.id}
            >
              {open ? (
                <div className="done-video-frame done-q-frame">
                  <iframe
                    style={styles.iframe}
                    src={breakoutSrc(v.id, viewer, isPhone)}
                    title={v.q}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button type="button" className="done-q-thumb" onClick={() => onOpen(v.id)} aria-label={"Play: " + v.q}>
                  <img src={WISTIA_STILL + v.still + ".jpg?image_crop_resized=320x180"} alt="" loading="lazy" />
                  <span className="done-q-play" />
                  <span className="done-q-len">{v.len}</span>
                </button>
              )}
              <div className="done-q-text" onClick={open ? undefined : () => onOpen(v.id)}>
                <div className="done-q-label">{v.q}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Retirement snapshot (2026-10-20): same benchmark the setters see in the setter tool
// (setter-tool src/lib/retirementSnapshot.js). Fidelity savings-by-age guideline, published
// points with a straight line between. Retirement balance only, home equity not counted.
// Only shown after a real submit (needs their income); the age is typed in right here.
const SNAPSHOT_MILESTONES = [[30, 1], [40, 3], [50, 6], [60, 8], [67, 10]];

function benchmarkMultiple(age) {
  if (age <= 30) return 1;
  if (age >= 67) return 10;
  for (let i = 0; i < SNAPSHOT_MILESTONES.length - 1; i++) {
    const [a0, m0] = SNAPSHOT_MILESTONES[i];
    const [a1, m1] = SNAPSHOT_MILESTONES[i + 1];
    if (age >= a0 && age <= a1) return m0 + ((m1 - m0) * (age - a0)) / (a1 - a0);
  }
  return 10;
}

function shortMoney(n) {
  const a = Math.abs(n);
  if (a >= 1e6) return "$" + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (a >= 1e3) return "$" + Math.round(a / 1e3) + "k";
  return "$" + Math.round(a);
}

// knownAge (2026-10-23): the setter's age from the pre-fill or the results link. When it is
// there the age box is hidden; the box is only the fallback for prospects with no setter age.
function RetirementSnapshot({ income, retirement, knownAge, callLine }) {
  const [ageInput, setAgeInput] = useState("");
  if (!income || income <= 0) return null;
  const hasKnownAge = Number.isInteger(knownAge) && knownAge >= 18 && knownAge <= 100;
  const age = hasKnownAge ? knownAge : parseInt(ageInput, 10);
  const ageOk = Number.isFinite(age) && age >= 18 && age <= 100;
  const have = retirement && retirement > 0 ? retirement : 0;
  let snap = null;
  if (ageOk) {
    const targetMultiple = benchmarkMultiple(age);
    const target = targetMultiple * income;
    snap = {
      label: age < 30 ? "by 30" : age > 67 ? "by 67" : "at " + age,
      target,
      targetMultiple,
      haveMultiple: have / income,
      gap: target - have,
    };
  }
  const x = (m) => (m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")) + "x your income";
  return (
    <div className="done-snap">
      <h2 className="done-qs-title">How your retirement savings compare</h2>
      <p className="done-proof-sub">
        A rough check against a common savings-by-age benchmark.
        {hasKnownAge ? "" : " Enter your age to see it."}
      </p>
      <div className="done-snap-card">
        {hasKnownAge ? null : (
          <label className="done-snap-age">
            <span>Your age</span>
            <input
              type="number"
              inputMode="numeric"
              min="18"
              max="100"
              placeholder="e.g. 42"
              value={ageInput}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => setAgeInput(e.target.value)}
            />
          </label>
        )}
        {snap ? (
          <div className="done-snap-grid">
            <div className="done-snap-cell">
              <div className="done-snap-k">Common benchmark {snap.label}*</div>
              <div className="done-snap-v">{shortMoney(snap.target)}</div>
              <div className="done-snap-m">{x(snap.targetMultiple)}</div>
            </div>
            <div className="done-snap-cell">
              <div className="done-snap-k">You have</div>
              <div className="done-snap-v">{shortMoney(have)}</div>
              <div className="done-snap-m">{x(snap.haveMultiple)}</div>
            </div>
            <div className="done-snap-cell">
              <div className="done-snap-k">{snap.gap > 0 ? "Gap" : "Ahead by"}</div>
              {/* Gap in white, not red (Patrick 2026-11-15): a future shortfall right after submit reads as a verdict. */}
              <div className={"done-snap-v" + (snap.gap > 0 ? "" : " done-snap-ahead")}>
                {shortMoney(snap.gap)}
              </div>
              <div className="done-snap-m">
                {(Math.abs(snap.gap) / income).toFixed(1).replace(/\.0$/, "")} years of income
              </div>
            </div>
          </div>
        ) : null}
        {snap && callLine ? <p className="done-call-line">{callLine}</p> : null}
        <p className="done-snap-note">
          *Fidelity&apos;s savings-by-age guideline: 1x income by 30, 3x by 40, 6x by 50, 8x by 60,
          10x by 67. Uses the retirement balance and household income you entered; home equity is not
          counted. A guideline, not advice for your situation.
        </p>
      </div>
    </div>
  );
}

// Debt clock (Patrick 2026-10-25, shipped 10/26). Uses the debt answers from the form with assumed
// rates (cited below), not the prospect's own. Until the results lookup returns the debt fields
// (plans/2026-10-25-rogue-prep-results-link-debts.md), it shows right after submit only, and stays
// hidden on a reopened link.
// Rates: Federal Reserve G.19 (released 2026-10-07, August data): 22.36% card accounts assessed interest,
// 11.90% 24-month personal loans. 36%: Fannie Mae Selling Guide B3-6-02, max total DTI (manual underwriting).
const DEBT_CLOCK_APR = { card: 0.22, loan: 0.12 };
const DEBT_PAYMENT_GUIDELINE = 0.36;

function debtFreeMonths(balance, monthlyRate, payment) {
  if (balance <= 0) return 0;
  if (!payment || payment <= balance * monthlyRate) return null; // never, at this payment
  if (monthlyRate === 0) return Math.ceil(balance / payment);
  return Math.ceil(-Math.log(1 - (monthlyRate * balance) / payment) / Math.log(1 + monthlyRate));
}

function DebtClock({ cardDebt, loanDebt, monthlyPayment, housingPayment, income, callLine }) {
  const card = cardDebt > 0 ? cardDebt : 0;
  const loan = loanDebt > 0 ? loanDebt : 0;
  const total = card + loan;
  const yearlyInterest = card * DEBT_CLOCK_APR.card + loan * DEBT_CLOCK_APR.loan;
  if (total <= 0) return null;

  const perDay = yearlyInterest / 365;
  const months = debtFreeMonths(total, yearlyInterest / total / 12, monthlyPayment);
  let freeLabel = "Not at this payment";
  if (months !== null) {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    freeLabel = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  // Fannie Mae's 36% counts the housing payment too, so rent or mortgage goes in with the debt payments.
  const ratioPayments = (monthlyPayment > 0 ? monthlyPayment : 0) + (housingPayment > 0 ? housingPayment : 0);
  const share = income > 0 && ratioPayments > 0 ? (ratioPayments * 12) / income : null;
  const money = (n) => "$" + Math.round(n).toLocaleString();
  return (
    <div className="done-debt">
      <h2 className="done-qs-title">Your debt clock</h2>
      <div className="done-snap-card">
        <div className="done-debt-tick">
          <div className="done-debt-tick-v">{money(yearlyInterest)} a year*</div>
          <div className="done-debt-tick-k">in interest at these balances</div>
        </div>
        <div className="done-snap-grid">
          <div className="done-snap-cell">
            <div className="done-snap-k">Card and loan debt</div>
            <div className="done-snap-v">{shortMoney(total)}</div>
            <div className="done-snap-m">{money(perDay)} of interest a day</div>
          </div>
          <div className="done-snap-cell">
            {/* 2026-11-15: monthly debt payments now include car and student loans, so the date is an "if". */}
            <div className="done-snap-k">Debt-free by</div>
            <div className={"done-snap-v" + (months === null ? " done-snap-gap" : "")}>{freeLabel}</div>
            <div className="done-snap-m">
              {months === null
                ? "Payments don't cover the interest"
                : "if all " + money(monthlyPayment) + " a month went to these cards and loans"}
            </div>
          </div>
          <div className="done-snap-cell">
            <div className="done-snap-k">Where you&apos;d want to be**</div>
            <div className="done-snap-v">Under {Math.round(DEBT_PAYMENT_GUIDELINE * 100)}%</div>
            <div className={"done-snap-m" + (share !== null && share > DEBT_PAYMENT_GUIDELINE ? " done-snap-gap" : "")}>
              {share === null
                ? "of income on debt and housing payments"
                : "of income on debt and housing payments. Yours: " + Math.round(share * 100) + "%"}
            </div>
          </div>
        </div>
        {callLine ? <p className="done-call-line">{callLine}</p> : null}
        <p className="done-snap-note">
          *Assumes {Math.round(DEBT_CLOCK_APR.card * 100)}% a year on cards and {Math.round(DEBT_CLOCK_APR.loan * 100)}% on
          personal loans, close to the latest US averages (Federal Reserve G.19, August 2026: 22.36% on card
          accounts paying interest, 11.90% on 24-month personal loans), and that your monthly debt payments go to
          these balances. Your real rates will differ.
          <br />
          **Fannie Mae&apos;s maximum total debt-to-income ratio for manually underwritten mortgages (Selling Guide
          B3-6-02): monthly debt payments plus the housing payment, divided by gross monthly income. Your rent or
          mortgage counts as the housing payment here.
        </p>
      </div>
    </div>
  );
}

// "Is someone else joining you on this call?" Shares the results link (no numbers in the link
// itself; it opens them, so whoever gets it sees them). "Share" opens the device's own share
// sheet (WhatsApp, iMessage and the rest live there) where the browser has one; Copy link always.
function ShareResults({ link, closerName }) {
  const [copied, setCopied] = useState(false);
  const text =
    "Here are my prep answers for our call" + (closerName ? " with " + closerName : "") +
    " at Rogue Finance. Have a look before we talk: " + link;
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link", link);
    }
  };
  return (
    <div className="done-share" id="share">
      <h2 className="done-share-title">Is someone else joining you on this call?</h2>
      <p className="done-share-body">
        If you share money with a partner, they join the call too. Send them your results so they see the same
        numbers before you talk.
      </p>
      <div className="done-share-btns">
        {canShare ? (
          <button
            type="button"
            className="done-share-btn done-share-main"
            onClick={() => navigator.share({ title: "Rogue Finance prep", text, url: link }).catch(() => {})}
          >
            Share
          </button>
        ) : null}
        <button type="button" className={"done-share-btn" + (canShare ? "" : " done-share-main")} onClick={copy}>
          {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      <p className="done-share-private">The link shows your answers, so only send it to someone joining the call.</p>
    </div>
  );
}

function WinsWall() {
  return (
    <div className="done-wins">
      <h2 className="done-qs-title">{WINS_TITLE}</h2>
      <p className="done-proof-sub">{WINS_SUB}</p>
      <div className="done-wins-grid">
        {WINS.map((w) => (
          <div className="done-win" key={w.file}>
            <img
              src={`/prep-assets/wins/${w.file}`}
              width={w.w}
              height={w.h}
              alt={w.alt}
              loading="lazy"
              decoding="async"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// COMPONENT
// =========================================================================

export default function RoguePrepForm() {
  // step model:
  //   0 = intro (identity)
  //   1..4 = data steps (progress bar shows these)
  //   5 = completion
  const [step, setStep] = useState(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("view") === "complete"
      ? 5
      : 0
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null); // null or string, inline error under nav
  const [errors, setErrors] = useState({}); // { fieldKey: boolean }, true means blank-required error
  // How many required answers were blank on the last Continue (0 = no note by the button).
  const [blankCount, setBlankCount] = useState(0);

  // URL params (best-effort prefill; do not trust)
  const params = useMemo(() => {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);
  const paramName = (params.get("name") || "").trim();
  const paramEmail = (params.get("email") || "").trim();
  const paramCloser = (params.get("closer") || "").trim();
  const paramToken = (params.get("t") || "").trim();
  // Personal link a setter copies from the setter tool (2026-12-18): the random id of that
  // setter form. Only used when there is no booking token.
  const paramSetter = (params.get("s") || "").trim();
  const prefillKey = paramToken || paramSetter;
  const paramResults = (params.get("r") || "").trim();
  // Draft answers (2026-11-15): kept in this tab's sessionStorage until submit, so a reload
  // (or an in-app browser dropping the tab) doesn't wipe them. Keyed by booking token.
  const draftKey = "rogue-prep-draft:" + (prefillKey || paramEmail.toLowerCase() || "anon");
  const [draft] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(draftKey);
      const d = raw ? JSON.parse(raw) : {};
      return d && typeof d === "object" ? d : {};
    } catch {
      return {};
    }
  });
  const fromDraft = (k) => (typeof draft[k] === "string" ? draft[k] : "");
  // Closer call time from the pre-fill or the results link: { at, end } ISO strings.
  const [callTime, setCallTime] = useState(() => (draft.callTime && typeof draft.callTime.at === "string" ? draft.callTime : null));
  // One id per page load, so a re-submit after a timeout updates the same saved row.
  const [resultsId] = useState(() => (typeof window !== "undefined" ? newResultsId() : ""));

  // ---------------- identity (intro) ----------------
  const [fullName, setFullName] = useState(fromDraft("fullName") || paramName || "");
  const [email, setEmail] = useState(
    fromDraft("email") || (looksLikeEmail(paramEmail) ? paramEmail.trim() : "")
  );
  const [closerName, setCloserName] = useState(paramCloser);

  // ---------------- Step 1: Income ----------------
  // Age (2026-11-15): asked on step 1, required, pre-filled from the setter call when known.
  const [ageValue, setAgeValue] = useState(() => fromDraft("ageValue"));
  const [annualHouseholdIncome, setAnnualHouseholdIncome] = useState(() => fromDraft("annualHouseholdIncome"));

  // ---------------- Step 2: Credit & debt ----------------
  const [creditScore, setCreditScore] = useState(() => fromDraft("creditScore"));
  const [creditCardDebt, setCreditCardDebt] = useState(() => fromDraft("creditCardDebt"));
  const [personalLoanDebt, setPersonalLoanDebt] = useState(() => fromDraft("personalLoanDebt"));
  // Debt 12 months ago (2026-11-15). Cards + personal loans, one number, so the
  // prospect sees the trend before the call and the closer can cost out inaction.
  const [debtLastYear, setDebtLastYear] = useState(() => fromDraft("debtLastYear"));
  const [totalCreditLimit, setTotalCreditLimit] = useState(() => fromDraft("totalCreditLimit"));
  const [debtNotes, setDebtNotes] = useState(() => fromDraft("debtNotes"));

  // ---------------- Step 3: Assets & monthly money ----------------
  const [retirement401k, setRetirement401k] = useState(() => fromDraft("retirement401k"));
  const [homeEquity, setHomeEquity] = useState(() => fromDraft("homeEquity"));
  const [otherAssetsValue, setOtherAssetsValue] = useState(() => fromDraft("otherAssetsValue"));
  const [otherAssetsNote, setOtherAssetsNote] = useState(() => fromDraft("otherAssetsNote"));
  const [savings, setSavings] = useState(() => fromDraft("savings"));
  const [monthlyRentMortgage, setMonthlyRentMortgage] = useState(() => fromDraft("monthlyRentMortgage"));
  const [monthlyDebtPayments, setMonthlyDebtPayments] = useState(() => fromDraft("monthlyDebtPayments"));
  // "Everything else" (2026-11-15): 172 of 482 past answers put rent + debt payments above the
  // typed total, so the total is now worked out from the three boxes and never typed.
  const [otherMonthlyExpenses, setOtherMonthlyExpenses] = useState(() => fromDraft("otherMonthlyExpenses"));
  const totalMonthlyExpenses = (() => {
    const parts = [monthlyRentMortgage, monthlyDebtPayments, otherMonthlyExpenses].map(parseNumOrNull);
    return parts.some((v) => v === null) ? null : parts.reduce((a, b) => a + b, 0);
  })();

  // ---------------- Step 4: You & money ----------------
  const [bankCheckFrequency, setBankCheckFrequency] = useState(() => fromDraft("bankCheckFrequency"));
  const [financialLiteracy, setFinancialLiteracy] = useState(() => fromDraft("financialLiteracy"));
  const [moneyRelationshipWord, setMoneyRelationshipWord] = useState(() => fromDraft("moneyRelationshipWord"));
  const [financialFrustration, setFinancialFrustration] = useState(() => fromDraft("financialFrustration"));
  // Long-term goal (2026-11-15): optional, own words, no examples (same reason as frustration).
  const [financialGoal, setFinancialGoal] = useState(() => fromDraft("financialGoal"));
  const [questions, setQuestions] = useState(() => fromDraft("questions"));
  const [stateValue, setStateValue] = useState(() => fromDraft("stateValue"));

  // Drop a field's "don't leave this blank" line as soon as it has an answer.
  // Before this, the red text stayed up after the prospect typed 0 until the
  // next Next tap, so a valid answer looked rejected.
  useEffect(() => {
    const values = {
      fullName, email, age: ageValue, annualHouseholdIncome,
      creditScore, creditCardDebt, personalLoanDebt, debtLastYear, totalCreditLimit,
      retirement401k, homeEquity, otherAssetsValue, savings,
      monthlyRentMortgage, monthlyDebtPayments, otherMonthlyExpenses, state: stateValue,
      bankCheckFrequency, financialLiteracy, moneyRelationshipWord,
    };
    setErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const k of Object.keys(prev)) {
        if (!(k in values)) continue;
        const ok = k === "email" ? looksLikeEmail(values[k]) : !isBlankString(values[k]);
        if (ok) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [
    fullName, email, ageValue, annualHouseholdIncome,
    creditScore, creditCardDebt, personalLoanDebt, debtLastYear, totalCreditLimit,
    retirement401k, homeEquity, otherAssetsValue, savings,
    monthlyRentMortgage, monthlyDebtPayments, otherMonthlyExpenses, stateValue,
    bankCheckFrequency, financialLiteracy, moneyRelationshipWord,
  ]);

  // Save the draft on every change; cleared once the submit is received.
  useEffect(() => {
    if (step === 5) return;
    try {
      window.sessionStorage.setItem(draftKey, JSON.stringify({ callTime, fullName, email, ageValue, annualHouseholdIncome, creditScore, creditCardDebt, personalLoanDebt, debtLastYear, totalCreditLimit, debtNotes, retirement401k, homeEquity, otherAssetsValue, otherAssetsNote, savings, monthlyRentMortgage, monthlyDebtPayments, otherMonthlyExpenses, bankCheckFrequency, financialLiteracy, moneyRelationshipWord, financialFrustration, financialGoal, questions, stateValue }));
    } catch {
      /* storage blocked or full: the form still works, it just won't survive a reload */
    }
  }, [draftKey, step, callTime, fullName, email, ageValue, annualHouseholdIncome, creditScore, creditCardDebt, personalLoanDebt, debtLastYear, totalCreditLimit, debtNotes, retirement401k, homeEquity, otherAssetsValue, otherAssetsNote, savings, monthlyRentMortgage, monthlyDebtPayments, otherMonthlyExpenses, bankCheckFrequency, financialLiteracy, moneyRelationshipWord, financialFrustration, financialGoal, questions, stateValue]);

  // ---------------- Pre-fill from the setter call ----------------
  // Only fills fields the prospect has not typed in. The snapshot rides along
  // on submit so n8n can show the closer what changed.
  const [prefill, setPrefill] = useState({
    status: "none",
    reason: prefillKey ? "pending" : "no_token",
    setter: "",
    submittedAt: null,
    values: {},
    age: null,
    skipped: [],
    tries: 0,
    ms: null,
  });
  // Age from a results link (setter age saved at submit). Never asked on the form.
  const [savedAge, setSavedAge] = useState(null);
  // Reviews: 3 picked up top, the rest behind "Show 6 more reviews".
  const [moreReviews, setMoreReviews] = useState(false);
  // Completion page: chapter the training starts from, breakout opened on phone.
  const [trainingStart, setTrainingStart] = useState(null);
  const [openBreakout, setOpenBreakout] = useState(null);

  // What is in the pre-filled boxes right now, readable when a late reply lands.
  const boxes = useRef({});
  useEffect(() => {
    boxes.current = {
      age: ageValue, annualHouseholdIncome, creditScore, creditCardDebt, personalLoanDebt,
      retirement401k, homeEquity, savings, state: stateValue,
    };
  });

  // Keeps trying in the background (2026-12-18): one 4s try left about half the forms blank.
  // The prospect can type the whole time. A late reply only fills empty boxes, and never the
  // box the cursor is in, so it can't mix with what they are typing.
  useEffect(() => {
    if (!prefillKey) return;
    let stopped = false;
    let controller = null;
    let wake = null;
    const startedAt = Date.now();

    const lookup = async () => {
      if (DEMO_PREFILL) return JSON.parse(DEMO_PREFILL);
      controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), PREFILL_TRY_MS);
      try {
        const r = await fetch(PREFILL_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(paramToken ? { t: paramToken } : { s: paramSetter }),
          signal: controller.signal,
        });
        if (!r.ok) throw new Error("pre-fill HTTP " + r.status);
        return await r.json();
      } finally {
        clearTimeout(timeoutId);
      }
    };

    const apply = (j, tries) => {
      const ms = Date.now() - startedAt;
      if (!j || !j.ok || !j.values) {
        setPrefill((p) => ({ ...p, reason: (j && j.reason) || "error", tries, ms }));
        return;
      }
      const v = j.values;
      const skipped = [];
      const active = document.activeElement;
      const typingIn = active && active.getAttribute ? active.getAttribute("data-prefill") : null;
      const fill = (field, setter, value) => {
        if (value === undefined || value === null) return;
        const now = boxes.current[field];
        if (typingIn === field || (!isBlankString(now) && String(now) !== String(value))) {
          skipped.push(field);
          return;
        }
        setter((cur) => (isBlankString(cur) ? String(value) : cur));
      };
      fill("annualHouseholdIncome", setAnnualHouseholdIncome, v.annualHouseholdIncome);
      fill("creditScore", setCreditScore, v.creditScore);
      fill("creditCardDebt", setCreditCardDebt, v.creditCardDebt);
      fill("personalLoanDebt", setPersonalLoanDebt, v.personalLoanDebt);
      fill("retirement401k", setRetirement401k, v.retirement401k);
      fill("homeEquity", setHomeEquity, v.homeEquity);
      fill("savings", setSavings, v.savings);
      if (typeof v.state === "string" && US_STATES.includes(v.state)) fill("state", setStateValue, v.state);
      if (Number.isInteger(j.age)) fill("age", setAgeValue, j.age);
      setPrefill({
        status: "filled",
        reason: "",
        setter: j.setter || "",
        submittedAt: j.submittedAt || null,
        values: v,
        age: Number.isInteger(j.age) ? j.age : null,
        skipped,
        tries,
        ms,
      });
    };

    (async () => {
      let reason = "error";
      const total = PREFILL_GAPS_MS.length + 1;
      for (let n = 1; n <= total; n++) {
        try {
          const j = await lookup();
          if (stopped) return;
          // The call time comes back on every valid-token reply, even with no setter numbers.
          if (j && j.callAt) setCallTime({ at: String(j.callAt), end: j.callEnd ? String(j.callEnd) : "" });
          // "error" = the lookup itself failed on our side, so try again. Any other answer is final.
          if (!j || (!j.ok && (!j.reason || j.reason === "error"))) throw new Error("lookup error");
          apply(j, n);
          return;
        } catch (err) {
          if (stopped) return;
          reason = err && err.name === "AbortError" ? "timeout" : "error";
        }
        if (n < total) {
          await new Promise((done) => { wake = setTimeout(done, PREFILL_GAPS_MS[n - 1]); });
          if (stopped) return;
        }
      }
      setPrefill((p) => ({ ...p, reason, tries: total, ms: Date.now() - startedAt }));
    })();

    return () => {
      stopped = true;
      clearTimeout(wake);
      if (controller) controller.abort();
    };
  }, [prefillKey, paramToken, paramSetter]);

  // ---------------- Results link (?view=complete&r=<id>) ----------------
  // Loads the saved answers so the snapshot shows again on any device. Bad, expired or
  // slow id = the generic completion page, same as before.
  useEffect(() => {
    if (!paramResults || step !== 5) return;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    fetch(RESULTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ r: paramResults }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((j) => {
        if (!j || !j.ok) return;
        if (j.annualHouseholdIncome != null) {
          setAnnualHouseholdIncome(String(j.annualHouseholdIncome));
        }
        if (j.retirement401k != null) setRetirement401k(String(j.retirement401k));
        // Debt clock mockup: the live lookup does not return these, the local mock does.
        if (j.creditCardDebt != null) setCreditCardDebt(String(j.creditCardDebt));
        if (j.personalLoanDebt != null) setPersonalLoanDebt(String(j.personalLoanDebt));
        if (j.monthlyDebtPayments != null) setMonthlyDebtPayments(String(j.monthlyDebtPayments));
        if (j.monthlyRentMortgage != null) setMonthlyRentMortgage(String(j.monthlyRentMortgage));
        if (Number.isInteger(j.age)) setSavedAge(j.age);
        if (j.callAt) setCallTime({ at: String(j.callAt), end: j.callEnd ? String(j.callEnd) : "" });
        if (j.closer && !paramCloser) setCloserName(String(j.closer));
        if (looksLikeEmail(j.email)) setEmail(j.email.trim());
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeoutId));
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
    // Runs once for the link's id; step only matters on first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramResults]);

  // ---------------- Step tracking ----------------
  // Fire-and-forget: a failed ping never blocks or slows the form. Each event is sent once per
  // page load, so Back and Continue again does not double count. A reopened results link
  // (?view=complete) sends nothing: that person already counted when they submitted.
  const sentEvents = useRef(new Set());
  const trackOff = useRef(step === 5);
  function track(event, extra) {
    if (trackOff.current || sentEvents.current.has(event)) return;
    sentEvents.current.add(event);
    try {
      fetch(TRACK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          sessionId: resultsId,
          token: paramToken || null,
          email: looksLikeEmail(paramEmail) ? paramEmail : null,
          closer: paramCloser || null,
          event,
          step: STEP_EVENTS.indexOf(event),
          device: window.innerWidth < 768 ? "mobile" : "desktop",
          at: new Date().toISOString(),
          ...(extra || {}),
        }),
      }).catch(() => {});
    } catch { /* tracking must never break the form */ }
  }
  useEffect(() => {
    track("opened");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (step >= 1 && step <= 4) track(STEP_EVENTS[step]);
    else if (step === 5) track("submitted");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Each new step (and the completion page) opens at the top, not where Continue was clicked.
  const firstStepRender = useRef(true);
  useEffect(() => {
    if (firstStepRender.current) {
      firstStepRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    setBlankCount(0);
  }, [step]);

  function PrefillHint({ field }) {
    if (prefill.status !== "filled" || !(field in prefill.values) || prefill.skipped.includes(field)) return null;
    const who = prefill.setter ? `your call with ${prefill.setter}` : "your call with our team";
    return <div style={styles.prefillHint}>From {who}. Change it if it&apos;s off.</div>;
  }

  // ---------------- Required-field gating ----------------
  // INLINED at the click site below. Direct state reads, no lookup tables,
  // no indirection. If the bundle that ships to the browser has this code
  // in it, the gate runs.

  function goNext(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();

    // Compute blanks INLINE for the current step. Each branch reads the
    // hook-state variables directly from this render's closure. 0 is a
    // valid answer everywhere; only truly empty input blocks.
    const blanks = {};
    if (step === 0) {
      if (isBlankString(fullName)) blanks.fullName = true;
      if (isBlankString(email) || !looksLikeEmail(email)) blanks.email = true;
      if (isBlankString(stateValue)) blanks.state = true;
    } else if (step === 1) {
      const ageN = Number(ageValue);
      if (isBlankString(ageValue)) blanks.age = true;
      else if (!Number.isInteger(ageN) || ageN < 18 || ageN > 100) blanks.age = "range";
      if (isBlankString(annualHouseholdIncome)) blanks.annualHouseholdIncome = true;
    } else if (step === 2) {
      if (isBlankString(creditScore)) blanks.creditScore = true;
      if (isBlankString(creditCardDebt)) blanks.creditCardDebt = true;
      if (isBlankString(personalLoanDebt)) blanks.personalLoanDebt = true;
      if (isBlankString(totalCreditLimit)) blanks.totalCreditLimit = true;
    } else if (step === 3) {
      if (isBlankString(retirement401k)) blanks.retirement401k = true;
      if (isBlankString(homeEquity)) blanks.homeEquity = true;
      if (isBlankString(otherAssetsValue)) blanks.otherAssetsValue = true;
      if (isBlankString(savings)) blanks.savings = true;
      if (isBlankString(monthlyRentMortgage)) blanks.monthlyRentMortgage = true;
      if (isBlankString(monthlyDebtPayments)) blanks.monthlyDebtPayments = true;
      if (isBlankString(otherMonthlyExpenses)) blanks.otherMonthlyExpenses = true;
      // otherAssetsNote stays OPTIONAL
    } else if (step === 4) {
      if (isBlankString(bankCheckFrequency)) blanks.bankCheckFrequency = true;
      if (isBlankString(financialLiteracy)) blanks.financialLiteracy = true;
      if (isBlankString(moneyRelationshipWord)) blanks.moneyRelationshipWord = true;
      // financialFrustration, financialGoal and questions stay OPTIONAL
    }

    if (Object.keys(blanks).length > 0) {
      setErrors((prev) => ({ ...prev, ...blanks }));
      setBlankCount(Object.keys(blanks).length);
      // Bring the first blank into view and put the cursor in it, so Continue never looks dead.
      setTimeout(() => {
        const first = document.querySelector("[data-err]");
        const box = first && first.parentElement;
        const field = box && box.querySelector("input, select, textarea");
        if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
        if (field) field.focus({ preventScroll: true });
      }, 0);
      return;
    }
    setBlankCount(0);

    // Step gate passed. Clear any stale errors for THIS step's required keys,
    // then advance (or submit on step 4).
    const STEP_KEYS_FOR_CLEAR = {
      0: ["fullName", "email", "state"],
      1: ["age", "annualHouseholdIncome"],
      2: ["creditScore", "creditCardDebt", "personalLoanDebt", "totalCreditLimit"],
      3: ["retirement401k", "homeEquity", "otherAssetsValue", "savings", "monthlyRentMortgage", "monthlyDebtPayments", "otherMonthlyExpenses"],
      4: ["bankCheckFrequency", "financialLiteracy", "moneyRelationshipWord"],
    };
    setErrors((prev) => {
      const next = { ...prev };
      for (const k of STEP_KEYS_FOR_CLEAR[step] || []) delete next[k];
      return next;
    });
    if (step < 4) setStep(step + 1);
    else if (step === 4) handleSubmit();
  }

  function goBack() {
    if (step > 0) setStep(step - 1);
  }

  // Whole-number age from step 1, or null.
  const formAge = (() => {
    const n = Number(ageValue);
    return !isBlankString(ageValue) && Number.isInteger(n) && n >= 18 && n <= 100 ? n : null;
  })();

  // ---------------- Submit ----------------
  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);

    const payload = {
      resultsId,
      // Signed booking-link token (2026-10-25). n8n trusts it over the typed email to find the
      // GHL contact. It is dropped before the answers are saved for the results link.
      token: paramToken || null,
      contact: {
        fullName: fullName.trim(),
        email: email.trim(),
        closer: closerName || "",
      },
      annualHouseholdIncome: parseNumOrNull(annualHouseholdIncome),
      creditScore: parseNumOrNull(creditScore),
      creditCardDebt: parseNumOrNull(creditCardDebt),
      personalLoanDebt: parseNumOrNull(personalLoanDebt),
      debtLastYear: parseNumOrNull(debtLastYear),
      totalCreditLimit: parseNumOrNull(totalCreditLimit),
      debtNotes: debtNotes.trim(),
      retirement401k: parseNumOrNull(retirement401k),
      homeEquity: parseNumOrNull(homeEquity),
      otherAssetsValue: parseNumOrNull(otherAssetsValue),
      otherAssetsNote: otherAssetsNote.trim(),
      savings: parseNumOrNull(savings),
      monthlyRentMortgage: parseNumOrNull(monthlyRentMortgage),
      monthlyDebtPayments: parseNumOrNull(monthlyDebtPayments),
      // Sum of the three boxes, so the GHL note, Slack post and results page read it as before.
      totalMonthlyExpenses,
      otherMonthlyExpenses: parseNumOrNull(otherMonthlyExpenses),
      state: stateValue ? stateValue : null,
      bankCheckFrequency: bankCheckFrequency || null,
      financialLiteracy: parseNumOrNull(financialLiteracy),
      moneyRelationshipWord: moneyRelationshipWord.trim(),
      financialFrustration: financialFrustration.trim(),
      financialGoal: financialGoal.trim(),
      questions: questions.trim(),
      // Setter's age (2026-10-23), for the GHL note and the results link. Null when the setter
      // call had none; the completion page then asks for it, but that answer is not sent.
      // The prospect's own age wins; the setter's is kept alongside when they differ.
      age: formAge !== null ? formAge : prefill.age,
      ageSource: formAge === null ? (prefill.age ? "setter" : null) : (prefill.age === formAge ? "setter" : "form"),
      ageSetter: prefill.age && formAge !== null && prefill.age !== formAge ? prefill.age : null,
      prefill: {
        status: prefill.status,
        reason: prefill.reason === "pending" ? "timeout" : prefill.reason,
        setter: prefill.setter,
        submittedAt: prefill.submittedAt,
        values: prefill.values,
        // How long the lookup took, to check the retry is doing its job.
        tries: prefill.tries,
        ms: prefill.ms,
      },
      submittedAt: new Date().toISOString(),
    };

    // Hard timeout so the UI can never sit pending forever on a slow webhook.
    // The n8n workflow chains GHL search + note + custom-field update + Slack
    // post, so the real-world response time can spike. We bound the wait.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      // fetch does not throw on HTTP errors. When n8n is down it can still answer
      // (5xx, or 404 "webhook not registered") and nothing gets saved, so only a
      // 2xx counts as received (Oct 31 outage lost a submission this way).
      if (!res.ok) throw new Error("webhook HTTP " + res.status);
      // Webhook accepted the POST. Advance.
      saveViewer(email);
      try {
        window.sessionStorage.removeItem(draftKey);
      } catch {
        /* nothing to clear */
      }
      // Swap the booking link (name, email, token) for the results link, so a refresh or a
      // bookmark reopens this page with the snapshot.
      try {
        window.history.replaceState(null, "", window.location.pathname + "?view=complete&r=" + resultsId);
      } catch (e) {}
      setStep(5);
    } catch (err) {
      // AbortError = our timeout fired. Other errors = network / DNS / CORS / non-2xx.
      // Keep the user's data so they can re-submit; show a clear, inline
      // message instead of a browser alert.
      // Counted once per load: tells us how often a finished form fails to go through.
      track("submit_failed", { reason: err && err.name === "AbortError" ? "timeout" : "error" });
      if (err && err.name === "AbortError") {
        setSubmitError(
          "Submission is taking longer than expected. Your details are still here, please try again."
        );
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      clearTimeout(timeoutId);
      setSubmitting(false);
    }
  }

  // ---------------- Completion ----------------
  if (step === 5) {
    const viewer = looksLikeEmail(email) ? email : loadViewer();
    const jumpTo = (id) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const playChapter = (t) => {
      setTrainingStart(t);
      jumpTo("training");
    };
    const income = parseNumOrNull(annualHouseholdIncome);
    const call = upcomingCall(callTime && callTime.at);
    // "Jay will go through this with you on Tuesday." under each number (Patrick 2026-11-15).
    const callDay = call ? callDayWord(call) : "";
    const goal = goalToShow(financialGoal);
    const callLine =
      (closerName || "Your strategist") + " will go through this with you " +
      (!call ? "on the call." : callDay === "today" || callDay === "tomorrow" ? callDay + "." : "on " + callDay + ".");
    const sharedId = paramResults || resultsId;
    const shareLink =
      typeof window !== "undefined" && sharedId
        ? window.location.origin + window.location.pathname + "?view=complete&r=" + sharedId
        : "";
    return (
      <div className="done-page">
        <div className="done-inner">
          <div className="done-hero">
            <h1 className="done-title">
              {call ? `You're set for ${callDayWord(call)}.` : "You're set."}{" "}
              <span className="done-title-accent">One more thing.</span>
            </h1>
            <p className="done-body">
              {closerName
                ? `${closerName} will go through your answers before you speak.`
                : "Your strategist will go through your answers before the call."}
            </p>
          </div>

          {call ? (
            <div className="done-call">
              <div className="done-call-k">Your call{closerName ? ` with ${closerName}` : ""}</div>
              <div className="done-call-when">{callWhen(call)}</div>
              <div className="done-call-tz">Your time{callZone(call) ? ` (${callZone(call)})` : ""}</div>
              <button
                type="button"
                className="done-call-btn"
                onClick={() => downloadCallIcs(call, upcomingCall(callTime && callTime.end), closerName)}
              >
                Add to calendar
              </button>
              <div className="done-call-note">Your join link is in your confirmation email.</div>
            </div>
          ) : null}

          {goal ? (
            <div className="done-goal">
              <div className="done-call-k">Your goal, in your words</div>
              <p className="done-goal-q">&ldquo;{goal}&rdquo;</p>
              <p className="done-goal-l">
                {(closerName || "Your strategist") + " will start from here " +
                  (!call ? "on the call." : callDay === "today" || callDay === "tomorrow" ? callDay + "." : "on " + callDay + ".")}
              </p>
            </div>
          ) : null}

          {/* Order (Patrick 2026-10-25): training, share box, their own numbers, then the breakouts. */}
          <div className="done-card" id="training">
            <h2 className="done-card-title">{COMPLETION_VIDEO_TITLE}</h2>
            <p className="done-card-body">{COMPLETION_VIDEO_BODY}</p>
            <VideoCard viewer={viewer} startAt={trainingStart} />
            <ol className="done-chapters">
              {TRAINING_CHAPTERS.map((c) => (
                <li key={c.t}>
                  <button type="button" onClick={() => playChapter(c.t)}>
                    <span className="done-chapter-t">{fmtClock(c.t)}</span>
                    {c.label}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {shareLink && income > 0 ? <ShareResults link={shareLink} closerName={closerName} /> : null}

          {income > 0 ? (
            <div className="done-results">
              <RetirementSnapshot
                income={income}
                retirement={parseNumOrNull(retirement401k)}
                knownAge={formAge || prefill.age || savedAge}
                callLine={callLine}
              />
              <DebtClock
                cardDebt={parseNumOrNull(creditCardDebt)}
                loanDebt={parseNumOrNull(personalLoanDebt)}
                monthlyPayment={parseNumOrNull(monthlyDebtPayments)}
                housingPayment={parseNumOrNull(monthlyRentMortgage)}
                income={income}
                callLine={callLine}
              />
            </div>
          ) : null}

          <BreakoutVideos viewer={viewer} openId={openBreakout} onOpen={setOpenBreakout} />

          <div className="done-stats">
            <div className="done-stat">
              {/* 375+: Patrick, 2026-11-15. */}
              <div className="done-stat-num">375+</div>
              <div className="done-stat-label">Families helped since 2022</div>
            </div>
            <div className="done-stat-divider" />
            <div className="done-stat">
              <div className="done-stat-label">Rated excellent on</div>
              <div className="done-stat-tp">
                <span className="done-tp-name">Trustpilot</span>
                <span className="done-tp-stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                <span className="done-tp-score">4.8</span>
              </div>
              {/* Trustpilot roguefinance.us checked 2026-11-15: 4.8 Excellent, 39 reviews. */}
              <div className="done-stat-label">from 39 reviews</div>
            </div>
          </div>

          <div className="done-proof">
            <h2 className="done-proof-title">
              You made <span className="done-title-accent">the right call.</span>
            </h2>
            <p className="done-proof-sub">Here&apos;s what people say after sitting where you&apos;re sitting now.</p>
            <div className="done-reviews">
              {[
                ...PICKED_REVIEWS.map((n) => REVIEWS.find((r) => r.name === n)).filter(Boolean),
                ...(moreReviews ? REVIEWS.filter((r) => !PICKED_REVIEWS.includes(r.name)).slice(0, 6) : []),
              ].map((r) => (
                <div className="done-review" key={r.name}>
                  <div className="done-review-stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                  <div className="done-review-name">{r.name}</div>
                  <div className="done-review-date">{r.date}</div>
                  <p className="done-review-text">{r.text}</p>
                </div>
              ))}
            </div>
            {!moreReviews ? (
              <button type="button" className="done-share-btn done-reviews-show" onClick={() => setMoreReviews(true)}>
                Show 6 more reviews
              </button>
            ) : null}
            <a
              className="done-share-btn done-reviews-more"
              href="https://www.trustpilot.com/review/roguefinance.us"
              target="_blank"
              rel="noreferrer"
            >
              See all reviews on Trustpilot
            </a>
          </div>

          <WinsWall />

          {/* Closing card (Patrick 2026-11-15): the page ends on what gets them to the call, not the footer. */}
          <div className="done-before">
            <h2 className="done-before-title">Before your call</h2>
            {call ? (
              <button
                type="button"
                className="done-before-btn done-before-main"
                onClick={() => downloadCallIcs(call, upcomingCall(callTime && callTime.end), closerName)}
              >
                Add {callWhen(call).replace(/ at .*/, "")} to your calendar
              </button>
            ) : null}
            <button type="button" className={"done-before-btn" + (call ? "" : " done-before-main")} onClick={() => jumpTo("training")}>
              Watch the training (about 15 minutes)
            </button>
            {shareLink && income > 0 ? (
              <button type="button" className="done-before-btn" onClick={() => jumpTo("share")}>
                Send this to your partner
              </button>
            ) : null}
            <p className="done-before-tip">Be somewhere you can talk and see a screen.</p>
          </div>

          {/* Legal footer, approved by Patrick 2026-10-25. Wording matches Rogue's earnings disclaimer (AWH Consulting LLC). */}
          <footer className="done-legal">
            <p>
              Rogue Finance (AWH Consulting LLC) offers financial education and coaching. Nothing on this page is
              financial, tax, legal or investment advice for your situation. The retirement and debt figures are rough
              estimates from the numbers you entered, using the guidelines and averages cited above. Reviews and client
              messages show what those clients did and said. Your results will differ, and no outcome is guaranteed.
            </p>
            <p className="done-legal-links">
              <a href="https://roguefinance.us/terms-of-use-9582" target="_blank" rel="noreferrer">Terms of Use</a>
              <a href="https://roguefinance.us/online-privacy-policy-4749" target="_blank" rel="noreferrer">Privacy Policy</a>
              <a href="https://roguefinance.us/earnings-disclaimer-5151" target="_blank" rel="noreferrer">Earnings Disclaimer</a>
            </p>
          </footer>
        </div>
      </div>
    );
  }

  // ---------------- Intro ----------------
  if (step === 0) {
    return (
      <div style={styles.page}>
        <div style={styles.inner}>
          <Header />
          <div style={styles.introHeadline}>
            Let&apos;s make your call count
          </div>
          <div style={styles.introStack}>
            <p style={styles.introLine}>
              Five minutes here means your strategist walks in already knowing your situation. The whole call goes to building your plan.
            </p>
            <p style={styles.introLine}>
              It&apos;s confidential. Only your strategist sees it. We don&apos;t ask for account numbers, SSN, or your license. We don&apos;t need any of that.
            </p>
            <p style={styles.introLine}>
              Try to fill everything in, even if it&apos;s just a rough guess. If you genuinely don&apos;t know, an estimate beats leaving it blank.
            </p>
            <p style={styles.introLineLast}>
              Nobody&apos;s grading you. Best guess is fine.
            </p>
          </div>

          <div style={styles.card}>
            <div style={styles.cardLabel}>Your details</div>
            <div style={styles.fieldBlock}>
              <label style={styles.label}>Full name</label>
              <input
                style={styles.input}
                placeholder="Your full name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName ? (
                <div style={styles.errText} data-err="1">
                  Please add your name.
                </div>
              ) : null}
            </div>
            <div style={styles.fieldBlock}>
              <label style={styles.label}>Email</label>
              <input
                style={styles.input}
                placeholder="you@example.com"
                autoComplete="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email ? (
                <div style={styles.errText} data-err="1">
                  {isBlankString(email)
                    ? "Please add your email so we can match this to your call."
                    : "Please enter a valid email."}
                </div>
              ) : null}
            </div>
            <div style={styles.fieldBlockLast}>
              <label style={styles.label}>State</label>
              <div style={styles.helper}>For our records.</div>
              <select
                style={styles.select}
                data-prefill="state"
                value={stateValue}
                onChange={(e) => setStateValue(e.target.value)}
              >
                <option value="">Select your state</option>
                {US_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <PrefillHint field="state" />
              {errors.state ? (
                <div style={styles.errText} data-err="1">
                  Please select your state.
                </div>
              ) : null}
            </div>
          </div>

          {blankCount > 0 ? (
            <div style={styles.blankNote}>
              {blankCount === 1 ? "1 answer above still needs filling in." : `${blankCount} answers above still need filling in.`}
            </div>
          ) : null}
          <div style={styles.nav}>
            <button type="button" style={styles.btnPrimary} onClick={goNext}>
              Start
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- Data steps (1..4) ----------------
  const STEPS = [
    {
      label: "Step 1 of 4",
      title: "About you",
      desc: "Your age and what’s coming in each year, before tax.",
    },
    {
      label: "Step 2 of 4",
      title: "Credit & debt",
      desc: "A picture of where your credit and debt stand right now.",
    },
    {
      label: "Step 3 of 4",
      title: "Savings, assets & monthly money",
      desc: "What you have, and what’s going out each month.",
    },
    {
      label: "Step 4 of 4",
      title: "You & money",
      desc: "Numbers are done. A few quick gut answers, no wrong ones.",
    },
  ];

  const stepIdx = step - 1; // 1..4 → 0..3

  // First word of Full Name. Trim + whitespace-split so leading spaces,
  // tabs, or any run of whitespace don't yield a stray empty/short token.
  // Blank → empty string → subtitle drops the leading name + comma.
  const firstName = (fullName || "").trim().split(/\s+/).filter(Boolean)[0] || "";

  return (
    <div style={styles.page}>
      <div style={styles.inner}>
        <Header />
        <div style={styles.subtitle}>
          {firstName ? `${firstName}, ` : ""}rough numbers are totally fine.
        </div>

        <div style={styles.progressBar}>
          {STEPS.map((_, i) => (
            <div key={i} style={styles.progressDot(i === stepIdx, i < stepIdx)} />
          ))}
        </div>

        <div style={styles.stepLabel}>{STEPS[stepIdx].label}</div>
        <div style={styles.stepTitle}>{STEPS[stepIdx].title}</div>
        <div style={styles.stepDesc}>{STEPS[stepIdx].desc}</div>

        {step === 1 && (
          <div style={styles.card}>
            <div style={styles.cardLabel}>About you</div>
            <div style={styles.fieldBlock}>
              <label style={styles.label}>Your age</label>
              <div style={styles.helper}>Used for the retirement check on your results.</div>
              <input
                style={styles.input}
                placeholder="e.g. 42"
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="numeric"
                data-prefill="age"
                value={ageValue}
                onChange={(e) => setAgeValue(e.target.value)}
              />
              {prefill.status === "filled" && prefill.age && String(prefill.age) === String(ageValue).trim() ? (
                <div style={styles.prefillHint}>
                  From {prefill.setter ? `your call with ${prefill.setter}` : "your call with our team"}. Change it if it&apos;s off.
                </div>
              ) : null}
              {errors.age ? (
                <div style={styles.errText} data-err="1">
                  {errors.age === "range" ? "Please enter your age in years, for example 42." : "Please add your age."}
                </div>
              ) : null}
            </div>
            <div style={styles.fieldBlockLast}>
              <label style={styles.label}>Annual income, before tax ($)</label>
              <div style={styles.helper}>
                Total household income before tax, per year. Salary, a partner&apos;s income, side income, pension, benefits, all of it. Rough number is fine.
              </div>
              <input
                style={styles.input}
                placeholder="e.g. 150000"
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="decimal"
                data-prefill="annualHouseholdIncome"
                value={annualHouseholdIncome}
                onChange={(e) => setAnnualHouseholdIncome(e.target.value)}
              />
              <PrefillHint field="annualHouseholdIncome" />
              {errors.annualHouseholdIncome ? (
                <div style={styles.errText} data-err="1">
                  Best guess is fine, but please don&apos;t leave this blank.
                </div>
              ) : null}
              {parseNumOrNull(annualHouseholdIncome) !== null ? (
                <div style={styles.calcReadout}>
                  That&apos;s {fmtMoney(parseNumOrNull(annualHouseholdIncome))} a year.
                </div>
              ) : null}
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={styles.card}>
            <div style={styles.cardLabel}>Credit & debt</div>

            <div style={styles.fieldBlock}>
              <label style={styles.label}>Credit score</label>
              <div style={styles.helper}>
                Any bureau works. Not sure? Just give your best guess.
              </div>
              <input
                style={styles.input}
                placeholder="e.g. 712"
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="numeric"
                data-prefill="creditScore"
                value={creditScore}
                onChange={(e) => setCreditScore(e.target.value)}
              />
              <PrefillHint field="creditScore" />
              {errors.creditScore ? (
                <div style={styles.errText} data-err="1">
                  Best guess is fine, but please don&apos;t leave this blank.
                </div>
              ) : null}
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.label}>Credit card debt ($)</label>
              <div style={styles.helper}>
                Total balance owed across all your credit cards. Credit cards only. No credit card debt? Put 0.
              </div>
              <input
                style={styles.input}
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="decimal"
                data-prefill="creditCardDebt"
                value={creditCardDebt}
                onChange={(e) => setCreditCardDebt(e.target.value)}
              />
              <PrefillHint field="creditCardDebt" />
              {errors.creditCardDebt ? (
                <div style={styles.errText} data-err="1">
                  Best guess is fine, but please don&apos;t leave this blank.
                </div>
              ) : null}
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.label}>Total credit limit across all cards ($)</label>
              <div style={styles.helper}>
                The combined limit on all your cards. Not what you owe, the total you could borrow. No cards? Put 0.
              </div>
              <input
                style={styles.input}
                placeholder="e.g. 45000"
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="decimal"
                value={totalCreditLimit}
                onChange={(e) => setTotalCreditLimit(e.target.value)}
              />
              {errors.totalCreditLimit ? (
                <div style={styles.errText} data-err="1">
                  Best guess is fine, but please don&apos;t leave this blank.
                </div>
              ) : null}
              {(() => {
                const ccd = parseNumOrNull(creditCardDebt);
                const tcl = parseNumOrNull(totalCreditLimit);
                if (ccd === null || tcl === null) return null;
                if (tcl === 0) return null; // can't compute %; show nothing
                const utilPct = Math.round((ccd / tcl) * 100);
                let body;
                if (ccd > tcl) {
                  const over = ccd - tcl;
                  body = (
                    <>
                      Based on this, you&apos;re about {fmtMoney(over)} over your total limit, using around {utilPct}% of it.
                    </>
                  );
                } else {
                  const available = tcl - ccd;
                  body = (
                    <>
                      Based on this, you have about {fmtMoney(available)} in available credit, and you&apos;re using around {utilPct}% of your total limit.
                    </>
                  );
                }
                return (
                  <>
                    <div style={styles.calcReadout}>{body}</div>
                    <div style={styles.calcConfirm}>
                      Does that look about right? If not, double-check the numbers above.
                    </div>
                  </>
                );
              })()}
            </div>

            <div style={styles.fieldBlock}>
              <label style={styles.label}>
                Personal loan debt ($)
              </label>
              <div style={styles.helper}>
                Personal loans and BNPL. Car or student loans go in the notes box below. None? Put 0.
              </div>
              <input
                style={styles.input}
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="decimal"
                data-prefill="personalLoanDebt"
                value={personalLoanDebt}
                onChange={(e) => setPersonalLoanDebt(e.target.value)}
              />
              <PrefillHint field="personalLoanDebt" />
              {errors.personalLoanDebt ? (
                <div style={styles.errText} data-err="1">
                  Best guess is fine, but please don&apos;t leave this blank.
                </div>
              ) : null}
            </div>

            <div style={styles.fieldBlock}>
              {(() => {
                const ccd = parseNumOrNull(creditCardDebt);
                const pld = parseNumOrNull(personalLoanDebt);
                if (ccd === null || pld === null) return null;
                return (
                  <div style={{ ...styles.calcReadout, marginBottom: 12 }}>
                    Right now you owe roughly {fmtMoney(ccd + pld)} across credit cards and personal loans.
                  </div>
                );
              })()}
              <label style={styles.label}>
                Roughly what did you owe on cards and personal loans 12 months ago? ($)
                <span style={styles.optionalTag}>(optional)</span>
              </label>
              <div style={styles.helper}>
                A best guess is fine. Had none? Put 0. Not sure? Leave it blank.
              </div>
              <input
                style={styles.input}
                type="number"
                onWheel={(e) => e.currentTarget.blur()}
                inputMode="decimal"
                value={debtLastYear}
                onChange={(e) => setDebtLastYear(e.target.value)}
              />
            </div>

            <div style={styles.fieldBlockLast}>
              <label style={styles.label}>
                Anything else about your debt?<span style={styles.optionalTag}>(optional)</span>
              </label>
              <div style={styles.helper}>
                Rough APRs, car loans, monthly payments, anything specific that would help on the call.
              </div>
              <textarea
                style={styles.textarea}
                rows={4}
                placeholder="e.g. Car loan $15,000 at 6%. Two cards at 22% APR."
                value={debtNotes}
                onChange={(e) => setDebtNotes(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <>
            <div style={styles.card}>
              <div style={styles.cardLabel}>Savings & assets</div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>Savings ($)</label>
                <div style={styles.helper}>
                  Cash sitting in checking, savings, or money market accounts. Rough number is fine. If you don&apos;t have any, just put 0.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  data-prefill="savings"
                  value={savings}
                  onChange={(e) => setSavings(e.target.value)}
                />
                <PrefillHint field="savings" />
                {errors.savings ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>401k / retirement ($)</label>
                <div style={styles.helper}>
                  Total across any retirement accounts. Enter 0 if none.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  data-prefill="retirement401k"
                  value={retirement401k}
                  onChange={(e) => setRetirement401k(e.target.value)}
                />
                <PrefillHint field="retirement401k" />
                {errors.retirement401k ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>Home equity ($)</label>
                <div style={styles.helper}>
                  Roughly your home&apos;s value minus what&apos;s left on the mortgage. Enter 0 if you rent or don&apos;t have any.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  data-prefill="homeEquity"
                  value={homeEquity}
                  onChange={(e) => setHomeEquity(e.target.value)}
                />
                <PrefillHint field="homeEquity" />
                {errors.homeEquity ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
              </div>

              <div style={styles.fieldBlockLast}>
                <label style={styles.label}>Other assets ($)</label>
                <div style={styles.helper}>
                  Stocks, crypto, a brokerage account, savings bonds, anything else you own that&apos;s worth money. Don&apos;t count your home, it&apos;s covered above. Enter 0 if none.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  value={otherAssetsValue}
                  onChange={(e) => setOtherAssetsValue(e.target.value)}
                />
                {errors.otherAssetsValue ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
                <div style={{ marginTop: 10 }}>
                  <label style={styles.label}>
                    What is it?<span style={styles.optionalTag}>(optional)</span>
                  </label>
                  <input
                    style={styles.input}
                    placeholder="e.g. stocks, crypto, savings bonds"
                    value={otherAssetsNote}
                    onChange={(e) => setOtherAssetsNote(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={styles.card}>
              <div style={styles.cardLabel}>Monthly money</div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>Monthly rent / mortgage ($)</label>
                <div style={styles.helper}>
                  Your housing payment. If you own outright or it&apos;s covered, put 0.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  value={monthlyRentMortgage}
                  onChange={(e) => setMonthlyRentMortgage(e.target.value)}
                />
                {errors.monthlyRentMortgage ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>Monthly debt payments ($)</label>
                <div style={styles.helper}>
                  Cards, loans, car, student loans: the total you pay each month across all of them. If you&apos;re not paying anything toward debt right now, put 0.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  value={monthlyDebtPayments}
                  onChange={(e) => setMonthlyDebtPayments(e.target.value)}
                />
                {errors.monthlyDebtPayments ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
              </div>

              <div style={styles.fieldBlockLast}>
                <label style={styles.label}>Everything else, per month ($)</label>
                <div style={styles.helper}>
                  Not rent or debt payments. Groceries, gas, utilities, insurance, phone, subscriptions, childcare, eating out. Rough number is fine.
                </div>
                <input
                  style={styles.input}
                  type="number"
                  onWheel={(e) => e.currentTarget.blur()}
                  inputMode="decimal"
                  value={otherMonthlyExpenses}
                  onChange={(e) => setOtherMonthlyExpenses(e.target.value)}
                />
                {errors.otherMonthlyExpenses ? (
                  <div style={styles.errText} data-err="1">
                    Best guess is fine, but please don&apos;t leave this blank.
                  </div>
                ) : null}
                {totalMonthlyExpenses !== null ? (
                  <div style={styles.calcReadout}>
                    That&apos;s about {fmtMoney(totalMonthlyExpenses)} a month all in: housing, debt payments and everything else.
                  </div>
                ) : null}
              </div>

            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div style={styles.card}>
              <div style={styles.cardLabel}>You &amp; money</div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>How often do you check your bank balance?</label>
                <select
                  style={styles.select}
                  value={bankCheckFrequency}
                  onChange={(e) => setBankCheckFrequency(e.target.value)}
                >
                  <option value="">Select one</option>
                  {BANK_CHECK_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
                {errors.bankCheckFrequency ? (
                  <div style={styles.errText} data-err="1">Please pick one.</div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>
                  On a scale of 0-10, how financially literate are you?
                </label>
                <select
                  style={styles.select}
                  value={financialLiteracy}
                  onChange={(e) => setFinancialLiteracy(e.target.value)}
                >
                  <option value="">Select one</option>
                  {LITERACY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                {errors.financialLiteracy ? (
                  <div style={styles.errText} data-err="1">Please pick a number.</div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>
                  One word to describe your relationship with money
                </label>
                <input
                  style={styles.input}
                  placeholder="Type here…"
                  value={moneyRelationshipWord}
                  onChange={(e) => setMoneyRelationshipWord(e.target.value)}
                />
                {errors.moneyRelationshipWord ? (
                  <div style={styles.errText} data-err="1">One word is all it takes.</div>
                ) : null}
              </div>

              <div style={styles.fieldBlock}>
                <label style={styles.label}>
                  What feels most frustrating about your finances right now?
                  <span style={styles.optionalTag}>(optional)</span>
                </label>
                <input
                  style={styles.input}
                  placeholder="Type here…"
                  value={financialFrustration}
                  onChange={(e) => setFinancialFrustration(e.target.value)}
                />
              </div>

              <div style={styles.fieldBlockLast}>
                <label style={styles.label}>
                  Where do you want your finances to be 3 years from now?
                  <span style={styles.optionalTag}>(optional)</span>
                </label>
                <input
                  style={styles.input}
                  placeholder="Type here…"
                  value={financialGoal}
                  onChange={(e) => setFinancialGoal(e.target.value)}
                />
              </div>
            </div>

            <div style={styles.card}>
              <div style={styles.cardLabel}>Anything else</div>
              <div style={styles.fieldBlockLast}>
                <label style={styles.label}>
                  Questions or notes<span style={styles.optionalTag}>(optional)</span>
                </label>
                <div style={styles.helper}>
                  Anything you want to bring up on the call, anything on your mind,
                  or anything you think we should know.
                </div>
                <textarea
                  style={styles.textarea}
                  rows={5}
                  placeholder="Type here…"
                  value={questions}
                  onChange={(e) => setQuestions(e.target.value)}
                />
              </div>
            </div>
          </>
        )}

        {blankCount > 0 ? (
          <div style={styles.blankNote}>
            {blankCount === 1 ? "1 answer above still needs filling in." : `${blankCount} answers above still need filling in.`}
          </div>
        ) : null}
        <div style={styles.nav}>
          <button type="button" style={styles.btnSecondary} onClick={goBack}>Back</button>
          <button
            type="button"
            style={{ ...styles.btnPrimary, opacity: submitting ? 0.6 : 1 }}
            onClick={goNext}
            disabled={submitting}
          >
            {step < 4 ? "Continue" : submitting ? "Submitting…" : "Submit"}
          </button>
        </div>

        {submitError ? (
          <div style={styles.submitErr}>{submitError}</div>
        ) : null}

        <div style={styles.privacy}>
          Private. Only shared with your strategist.
        </div>
      </div>
    </div>
  );
}

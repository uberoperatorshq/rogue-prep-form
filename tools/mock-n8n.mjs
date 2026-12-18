// Local stand-in for the n8n prep webhooks, for testing the form without touching GHL,
// Slack or Supabase. Run: node tools/mock-n8n.mjs, then start the form with
//   VITE_SUBMIT_URL=http://localhost:8787/prep-form \
//   VITE_RESULTS_URL=http://localhost:8787/prep-results \
//   VITE_PREFILL_URL=http://localhost:8787/prep-prefill \
//   VITE_TRACK_URL=http://localhost:8787/prep-track npm run dev
// Submits are kept in memory and logged; prep-results returns them by id, like n8n will.
import http from "node:http";

const PORT = Number(process.env.PORT || 8787);
const saved = new Map();
const steps = [];
const prefillTries = new Map();

function send(res, code, body) {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(body));
}

http
  .createServer((req, res) => {
    if (req.method === "OPTIONS") return send(res, 204, {});
    if (req.method === "GET" && req.url === "/prep-track/log") return send(res, 200, steps);
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      let body = {};
      try { body = JSON.parse(raw || "{}"); } catch { return send(res, 400, { ok: false }); }
      if (req.url === "/prep-form") {
        // PREP_FORM_STATUS=503 node tools/mock-n8n.mjs → every submit fails, like n8n down.
        const fail = Number(process.env.PREP_FORM_STATUS || 0);
        if (fail) {
          console.log("prep-form", body.resultsId, "-> forced", fail);
          return send(res, fail, { message: "Error in workflow" });
        }
        if (body.resultsId) saved.set(body.resultsId, body);
        console.log("prep-form", body.resultsId, JSON.stringify(body).length, "bytes", "token:", body.token ? "yes" : "no");
        return send(res, 200, { message: "Workflow got started." });
      }
      // Step pings (2026-11-15). Kept in memory; GET /prep-track/log lists them for checks.
      if (req.url === "/prep-track") {
        steps.push(body);
        console.log("prep-track", body.sessionId, body.event, body.step, "token:", body.token ? "yes" : "no", body.device);
        return send(res, 200, { ok: true });
      }
      if (req.url === "/prep-results") {
        const s = saved.get(body.r);
        console.log("prep-results", body.r, s ? "hit" : "miss");
        if (!s) return send(res, 200, { ok: false, reason: "not_found" });
        return send(res, 200, {
          ok: true,
          annualHouseholdIncome: s.annualHouseholdIncome,
          retirement401k: s.retirement401k,
          closer: s.contact && s.contact.closer,
          email: s.contact && s.contact.email,
          age: s.age ?? null,
          ageSource: s.ageSource ?? null,
          // Debt clock MOCKUP only: the live n8n lookup does NOT return debts.
          creditCardDebt: s.creditCardDebt ?? null,
          personalLoanDebt: s.personalLoanDebt ?? null,
          monthlyDebtPayments: s.monthlyDebtPayments ?? null,
          monthlyRentMortgage: s.monthlyRentMortgage ?? null,
        });
      }
      // Any ?t= value counts as a valid token here: returns a setter call with age 44.
      if (req.url === "/prep-prefill") {
        if (!body.t && !body.s) return send(res, 200, { ok: false, reason: "no_token" });
        // Token scenarios (2026-12-18): slow<ms>-x answers late; fail<n>-x returns 503 for the
        // first n tries; soft<n>-x returns reason "error" for the first n; hang<n>-x never
        // answers the first n; expired-x is expired. Anything else answers at once.
        const t = String(body.t || body.s);
        const n = (prefillTries.get(t) || 0) + 1;
        prefillTries.set(t, n);
        const m = /^(slow|fail|soft|hang)(\d+)-/.exec(t);
        const num = m ? Number(m[2]) : 0;
        console.log("prep-prefill", t, "try", n);
        if (t.startsWith("expired-")) return send(res, 200, { ok: false, reason: "expired" });
        if (m && m[1] === "hang" && n <= num) return;
        if (m && m[1] === "fail" && n <= num) return send(res, 503, { message: "down" });
        if (m && m[1] === "soft" && n <= num) return send(res, 200, { ok: false, reason: "error" });
        return setTimeout(() => send(res, 200, {
          ok: true, setter: "Andy", submittedAt: new Date().toISOString(), age: 44,
          values: {
            annualHouseholdIncome: 120000, creditScore: 701, creditCardDebt: 15000, personalLoanDebt: 4000,
            retirement401k: 90000, homeEquity: 50000, savings: 8000, state: "Texas",
          },
        }), m && m[1] === "slow" ? num : 0);
      }
      send(res, 404, { ok: false });
    });
  })
  .listen(PORT, () => console.log("mock n8n on http://localhost:" + PORT));

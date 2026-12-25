/* EVN badge verify page: built by scripts/build_verify_page.js from scripts/verify_page_entry.js and src/badge/ (do not edit) */
"use strict";
(() => {
  // src/badge/credential.ts
  var NAME_SENTENCE = "Name given by the learner. EVN re-tested the program, not the person";
  var SITTING_SENTENCE = "credited from one sitting of N new starts drawn by EVN";
  var CONTEXT = ["https://www.w3.org/ns/credentials/v2", "https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json"];
  var SITE = "https://evn.coresg.tech";
  var ISSUER_ID = `${SITE}/badges/issuer.json`;
  function keyUrl(kid) {
    return `${SITE}/badges/keys/${kid}.json`;
  }
  function statusListUrl(era) {
    return `https://learn.coresg.tech/badges/status-${era}.json`;
  }
  var STATUS_LIST_SIZE = 131072;
  var ALG = "RS256";
  var MIN_RSA_BITS = 2048;
  var RETEST_SOURCE_ID = `${ISSUER_ID}#platform-retest`;
  var MAX_NAME = 80;
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function fromB64url(s) {
    if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) {
      return void 0;
    }
    const last = B64.indexOf(s[s.length - 1]);
    if (s.length && (s.length % 4 === 2 && last & 15 || s.length % 4 === 3 && last & 3)) {
      return void 0;
    }
    try {
      const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    } catch {
      return void 0;
    }
  }
  var utf8 = (s) => new TextEncoder().encode(s);
  var hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
  function subtle() {
    const s = globalThis.crypto?.subtle;
    if (!s) {
      throw new Error("no Web Crypto here: a badge cannot be signed or checked");
    }
    return s;
  }
  var RSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  var BIDI = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
  var CONTROL = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/;
  var LONE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;
  var INVISIBLE = /(?![\u200C\u200D\uFE00-\uFE0F\u180B-\u180D\u180F\u034F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069])[\p{Cf}\p{Default_Ignorable_Code_Point}]/u;
  var FLAG_TAGS = /\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}/gu;
  var VISIBLE = /[\p{L}\p{N}]/u;
  function checkName(raw) {
    if (typeof raw !== "string") {
      return { ok: false, reason: "a name is text" };
    }
    if (LONE.test(raw)) {
      return { ok: false, reason: "the name is not well-formed text" };
    }
    if (BIDI.test(raw)) {
      return { ok: false, reason: "the name holds a bidirectional formatting character" };
    }
    if (CONTROL.test(raw)) {
      return { ok: false, reason: "the name holds a control character" };
    }
    if (INVISIBLE.test(raw.replace(FLAG_TAGS, "🏴"))) {
      return { ok: false, reason: "the name holds an invisible character" };
    }
    const name = raw.normalize("NFC").trim();
    if (!name) {
      return { ok: false, reason: "the name is empty" };
    }
    if (!VISIBLE.test(name)) {
      return { ok: false, reason: "the name holds no letter or number" };
    }
    if ([...name].length > MAX_NAME) {
      return { ok: false, reason: `the name is longer than ${MAX_NAME} characters` };
    }
    return { ok: true, name };
  }
  async function sha256hex(s) {
    return hex(await subtle().digest("SHA-256", utf8(s)));
  }
  async function registerHash(text) {
    const jws = canonicalForm(text);
    return jws === void 0 ? void 0 : sha256hex(jws);
  }
  function canonicalForm(text) {
    const t = String(text ?? "").replace(/\s+/g, "");
    return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t) ? t : void 0;
  }
  var asArray = (v) => Array.isArray(v) ? v : v === void 0 ? [] : [v];
  var isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  var NO_STATUS_ENTRY = "no revocation entry on an era's status list (BSL §2.1)";
  function shapeProblem(c, claims, now) {
    const ctx = asArray(c["@context"]);
    if (ctx[0] !== CONTEXT[0] || ctx[1] !== CONTEXT[1]) {
      return "@context is not [VC v2, OB 3.0.3] (OB3 §B.1.2)";
    }
    const type = asArray(c.type);
    if (!type.includes("VerifiableCredential") || !(type.includes("OpenBadgeCredential") || type.includes("AchievementCredential"))) {
      return "not an OpenBadgeCredential (OB3 §B.1.2)";
    }
    const issuer = c.issuer;
    const issuerId = typeof issuer === "string" ? issuer : isObj(issuer) ? issuer.id : void 0;
    if (issuerId !== ISSUER_ID) {
      return "not issued by EVN";
    }
    const subj = c.credentialSubject;
    if (!isObj(subj)) {
      return "no credentialSubject";
    }
    if (typeof c.id !== "string" || typeof c.validFrom !== "string") {
      return "no id or validFrom (OB3 §B.1.2)";
    }
    if (claims.iss !== issuerId) {
      return "the JWT iss is not issuer.id (OB3 §8.2.6.1)";
    }
    if (claims.sub !== subj.id) {
      return "the JWT sub is not credentialSubject.id (OB3 §8.2.6.1)";
    }
    if (claims.jti !== c.id) {
      return "the JWT jti is not the credential id (OB3 §8.2.6.1)";
    }
    const from = Date.parse(c.validFrom);
    if (!Number.isFinite(from) || claims.nbf !== from / 1e3) {
      return "the JWT nbf is not validFrom (OB3 §8.2.6.1)";
    }
    if (from > now) {
      return "not yet valid (validFrom is later)";
    }
    if (claims.exp !== void 0 || c.validUntil !== void 0) {
      const until = Date.parse(String(c.validUntil));
      if (!Number.isFinite(until) || claims.exp !== until / 1e3) {
        return "the JWT exp is not validUntil (OB3 §8.2.6.1)";
      }
      if (until < now) {
        return "expired";
      }
    }
    if (subj.id === void 0 && !asArray(subj.identifier).length) {
      return "the subject has neither id nor identifier (OB3 §9.1)";
    }
    const ach = subj.achievement;
    if (!isObj(ach) || typeof ach.id !== "string" || !asArray(ach.type).includes("Achievement") || typeof ach.name !== "string" || typeof ach.description !== "string" || !isObj(ach.criteria)) {
      return "the achievement lacks id, type, name, description or criteria (OB3 §B.1.1)";
    }
    for (const id of asArray(subj.identifier)) {
      if (!isObj(id) || id.type !== "IdentityObject" || typeof id.identityHash !== "string" || typeof id.hashed !== "boolean") {
        return "an identifier is not an IdentityObject (OB3 §B.1.12)";
      }
      if (id.identityType === "name" && id.hashed === false) {
        const nm = checkName(id.identityHash);
        if (!nm.ok || nm.name !== id.identityHash) {
          return `the name is refused: ${nm.ok ? "not as issued (NFC, trimmed)" : nm.reason}`;
        }
      }
    }
    const st = c.credentialStatus;
    const m = isObj(st) && typeof st.statusListCredential === "string" ? /^https:\/\/learn\.coresg\.tech\/badges\/status-([0-9a-f]{16})\.json$/.exec(st.statusListCredential) : null;
    if (!isObj(st) || st.type !== "BitstringStatusListEntry" || st.statusPurpose !== "revocation" || !m || typeof st.statusListIndex !== "string" || !/^(0|[1-9]\d*)$/.test(st.statusListIndex) || Number(st.statusListIndex) >= STATUS_LIST_SIZE) {
      return NO_STATUS_ENTRY;
    }
    const source = subj.source;
    if (isObj(source) && source.id === RETEST_SOURCE_ID) {
      const narrative = isObj(ach.criteria) && typeof ach.criteria.narrative === "string" ? ach.criteria.narrative : "";
      if (!narrative.includes(NAME_SENTENCE)) {
        return "a re-test credential without LMS-22's sentence about the name";
      }
      const sitting = new RegExp(SITTING_SENTENCE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\bN\b/, "\\d+"), "i");
      if (!sitting.test(narrative)) {
        return "a re-test credential without LMS-21's sentence about its sitting";
      }
    }
    return void 0;
  }
  async function checkCredential(text, pins, now = Date.now()) {
    const jws = canonicalForm(text);
    if (jws === void 0) {
      return { ok: false, reason: "not a compact JWS (three base64url parts)" };
    }
    const [h, p, s] = jws.split(".");
    let header;
    let claims;
    try {
      header = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromB64url(h)));
      claims = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromB64url(p)));
    } catch {
      return { ok: false, reason: "the header or payload is not JSON" };
    }
    if (!isObj(header) || !isObj(claims)) {
      return { ok: false, reason: "the header or payload is not a JSON object" };
    }
    if (header.alg !== ALG) {
      return { ok: false, reason: `the algorithm is not ${ALG}` };
    }
    if (Object.keys(header).some((k) => !["alg", "kid", "typ"].includes(k)) || header.typ !== void 0 && header.typ !== "JWT") {
      return { ok: false, reason: "the header holds more than alg, kid and typ JWT (an embedded key is never trusted)" };
    }
    const pin = pins.find((k) => keyUrl(k.kid) === header.kid);
    if (!pin) {
      return { ok: false, reason: "signed with a key EVN has not pinned" };
    }
    if (pin.use !== "issue") {
      return { ok: false, reason: "signed with a key that does not issue badges (the list key)" };
    }
    const sig = fromB64url(s);
    const n = fromB64url(pin.jwk.n);
    if (!sig || !n || n.length * 8 < MIN_RSA_BITS || n[0] === 0) {
      return { ok: false, reason: "a bad signature or a key under 2048 bits" };
    }
    let good = false;
    try {
      const key = await subtle().importKey("jwk", { kty: "RSA", n: pin.jwk.n, e: pin.jwk.e }, RSA, false, ["verify"]);
      good = await subtle().verify(RSA, key, sig, utf8(`${h}.${p}`));
    } catch {
      good = false;
    }
    if (!good) {
      return { ok: false, reason: "the signature does not hold" };
    }
    const problem = shapeProblem(claims, claims, now);
    if (problem) {
      return { ok: false, reason: problem };
    }
    const src = claims.credentialSubject.source;
    return {
      ok: true,
      credential: claims,
      kid: pin.kid,
      ...pin.retiredAt ? { retiredAt: pin.retiredAt } : {},
      hash: await sha256hex(jws),
      retest: isObj(src) && src.id === RETEST_SOURCE_ID
    };
  }

  // src/profile/feed.ts
  var DEFLATE_MAX = 1032;
  var FEED_SLICE = 64 * 1024;
  var FEED_SLICE_MIN = 4 * 1024;
  function sliceFor(cap) {
    return Math.max(FEED_SLICE_MIN, Math.min(FEED_SLICE, Math.ceil((cap ?? Infinity) / DEFLATE_MAX)));
  }
  async function feed(writable, data, slice = FEED_SLICE) {
    const w = writable.getWriter();
    for (let at = 0; at < data.length; at += slice) {
      await w.write(data.subarray(at, at + slice));
    }
    await w.close();
  }

  // src/badge/keys.ts
  var ISSUER_PINS = [];

  // src/badge/verify.ts
  var LIST_PINS = [];
  var LOWEST_LIST_RUN = 0;
  var REGISTER_URL = "https://learn.coresg.tech/badges/register.json";
  var LIST_SPAN_S = 15 * 86400;
  var LIST_SKEW_S = 300;
  var MAX_LIST_BYTES = 8 * 1024 * 1024;
  var CREDENTIAL_SKEW_S = LIST_SKEW_S;
  var NOT_YET_VALID = "not yet valid (validFrom is later)";
  var LIST_TYP = { list: "evn-status-list-1", register: "evn-badge-register-1", issuers: "evn-issuer-keys-1" };
  var LIST_NAME = { list: "status list", register: "register", issuers: "issuer key list" };
  var WORDS = {
    verified: "Verified",
    revoked: "Revoked",
    notYet: "Issued, not yet confirmed by EVN",
    notConfirmed: "Not confirmed by EVN",
    unknown: "Status unknown",
    invalid: "Not valid"
  };
  var FETCH_INIT = { cache: "no-cache", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer" };
  function opts(o = {}) {
    const g = globalThis.fetch;
    return {
      issuerPins: o.issuerPins ?? ISSUER_PINS,
      listPins: o.listPins ?? LIST_PINS,
      lowestRun: o.lowestRun ?? LOWEST_LIST_RUN,
      now: o.now ?? Date.now(),
      fetch: o.fetch ?? (g ? g.bind(globalThis) : (async () => {
        throw new Error("no fetch here");
      }))
    };
  }
  var RSA2 = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  var isObj2 = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  var asArray2 = (v) => Array.isArray(v) ? v : v === void 0 ? [] : [v];
  var utf82 = (s) => new TextEncoder().encode(s);
  var dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
  function subtle2() {
    const s = globalThis.crypto?.subtle;
    if (!s) {
      throw new Error("no Web Crypto here: nothing can be checked");
    }
    return s;
  }
  function part(s) {
    try {
      const o = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromB64url(s)));
      return isObj2(o) ? o : void 0;
    } catch {
      return void 0;
    }
  }
  async function rs256(jwk, data, sig) {
    const s = fromB64url(sig);
    const n = fromB64url(jwk.n);
    if (!s || !n || n.length * 8 < MIN_RSA_BITS || n[0] === 0) {
      return false;
    }
    try {
      const key = await subtle2().importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, RSA2, false, ["verify"]);
      return await subtle2().verify(RSA2, key, s, utf82(data));
    } catch {
      return false;
    }
  }
  async function gunzip(bytes, max) {
    const DS = globalThis.DecompressionStream;
    if (!DS) {
      return void 0;
    }
    try {
      const ds = new DS("gzip");
      feed(ds.writable, bytes, sliceFor(max)).catch(() => {
      });
      const reader = ds.readable.getReader();
      const chunks = [];
      let total = 0;
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        total += value.length;
        if (total > max) {
          await reader.cancel();
          return void 0;
        }
        chunks.push(value);
      }
      const out = new Uint8Array(total);
      let at = 0;
      for (const c of chunks) {
        out.set(c, at);
        at += c.length;
      }
      return out;
    } catch {
      return void 0;
    }
  }
  function listPin(kid, o) {
    return o.listPins.find((k) => k.use === "list" && keyUrl(k.kid) === kid);
  }
  async function readSigned(text, want, o) {
    if (text === void 0) {
      return { ok: false, why: "it could not be fetched" };
    }
    const jws = canonicalForm(text);
    if (jws === void 0) {
      return { ok: false, why: "it is not a compact JWS" };
    }
    const [h, p, s] = jws.split(".");
    const header = part(h);
    const payload = part(p);
    if (!header || !payload) {
      return { ok: false, why: "its header or payload is not a JSON object" };
    }
    if (header.alg !== ALG || header.typ !== "JWT" || Object.keys(header).some((k) => !["alg", "kid", "typ"].includes(k))) {
      return { ok: false, why: `its header is not {alg ${ALG}, kid, typ JWT}` };
    }
    const pin = listPin(header.kid, o);
    if (!pin) {
      return { ok: false, why: "it is signed with a key this page has not pinned as a list key" };
    }
    const good = await rs256(pin.jwk, `${h}.${p}`, s);
    if (!good) {
      return { ok: false, why: "its signature does not hold under the pinned list key" };
    }
    if (payload.typ !== LIST_TYP[want]) {
      return { ok: false, why: `it is not the ${LIST_NAME[want]}: its signed typ is ${JSON.stringify(payload.typ)}` };
    }
    if (payload.iss !== ISSUER_ID) {
      return { ok: false, why: "it is not issued by EVN" };
    }
    const from = Date.parse(String(payload.validFrom)) / 1e3;
    const until = Date.parse(String(payload.validUntil)) / 1e3;
    if (!Number.isFinite(from) || !Number.isFinite(until) || payload.nbf !== from || payload.exp !== until) {
      return { ok: false, why: "its validFrom / validUntil are not its nbf / exp" };
    }
    if (until - from > LIST_SPAN_S) {
      return { ok: false, why: "its span exceeds 15 days" };
    }
    if (o.now / 1e3 >= until) {
      return { ok: false, why: `it is past its validUntil (${String(payload.validUntil)})` };
    }
    if (from > o.now / 1e3 + LIST_SKEW_S) {
      return { ok: false, why: "its validFrom is later than now" };
    }
    if (!Number.isInteger(payload.run) || payload.run < o.lowestRun) {
      return { ok: false, why: `its run ${String(payload.run)} is below the lowest this page accepts (${o.lowestRun})` };
    }
    return { ok: true, payload, from: from * 1e3, run: payload.run };
  }
  async function bitsOf(payload) {
    const subj = payload.credentialSubject;
    if (!asArray2(payload.type).includes("BitstringStatusListCredential") || !isObj2(subj) || subj.statusPurpose !== "revocation") {
      return void 0;
    }
    const enc = subj.encodedList;
    if (typeof enc !== "string" || enc[0] !== "u") {
      return void 0;
    }
    const gz = fromB64url(enc.slice(1));
    const bits = gz && await gunzip(gz, STATUS_LIST_SIZE / 8);
    return bits && bits.length === STATUS_LIST_SIZE / 8 ? bits : void 0;
  }
  var verdict = (kind, headline, reason, lines = [], requests = []) => ({ kind, headline, reason, lines, requests });
  function linesOf(c, kid, retiredAt, retest) {
    const subj = isObj2(c.credentialSubject) ? c.credentialSubject : {};
    const ach = isObj2(subj.achievement) ? subj.achievement : {};
    const out = [];
    for (const id of asArray2(subj.identifier)) {
      if (!isObj2(id) || id.identityType !== "name") {
        continue;
      }
      out.push({ label: "Name", value: id.hashed === false ? String(id.identityHash) : "(hashed)", ...retest ? { note: NAME_SENTENCE } : {} });
    }
    out.push({ label: "Achievement", value: String(ach.name ?? "") });
    if (typeof ach.description === "string") {
      out.push({ label: "Skill", value: ach.description });
    }
    const src = subj.source;
    if (isObj2(src) && typeof src.name === "string") {
      out.push({ label: "Assessed by", value: src.name });
    }
    for (const r of asArray2(subj.result)) {
      if (!isObj2(r) || typeof r.value !== "string") {
        continue;
      }
      const d = String(r.resultDescription ?? "");
      out.push({ label: d.endsWith("#retest") ? "Re-test score" : d.endsWith("#interval") ? "Lowest and highest run score" : "Score", value: r.value });
    }
    out.push({ label: "Issued", value: String(c.validFrom ?? "") });
    const issuer = c.issuer;
    out.push({ label: "Issuer", value: isObj2(issuer) && typeof issuer.name === "string" ? issuer.name : ISSUER_ID });
    out.push({ label: "Badge id", value: String(c.id ?? "") });
    out.push({ label: "Signed with", value: retiredAt ? `${kid} (retired at ${retiredAt})` : kid });
    return out;
  }
  function entryOf(c) {
    const st = c.credentialStatus;
    if (!isObj2(st) || st.type !== "BitstringStatusListEntry" || st.statusPurpose !== "revocation" || typeof st.statusListCredential !== "string") {
      return { why: "the credential names no revocation entry" };
    }
    const given = st.statusListCredential;
    const m = /\/status-([0-9a-f]{16})\.json$/.exec(given);
    const idx = typeof st.statusListIndex === "string" && /^(0|[1-9]\d*)$/.test(st.statusListIndex) ? Number(st.statusListIndex) : NaN;
    if (!m || !(idx < STATUS_LIST_SIZE)) {
      return { why: "the credential's status entry names no era and index this page can check" };
    }
    const url = statusListUrl(m[1]);
    if (given !== url) {
      return { why: `the credential names a status list off ${statusListUrl("<era>")}` };
    }
    return { era: m[1], index: idx, url };
  }
  async function readBadge(text, o) {
    const issuerPins = o.issuerPins.filter((k) => k.use === "issue");
    let at = o.now;
    let checked = await checkCredential(text, issuerPins, at);
    if (!checked.ok && checked.reason === NOT_YET_VALID) {
      at = o.now + CREDENTIAL_SKEW_S * 1e3;
      checked = await checkCredential(text, issuerPins, at);
    }
    let claims;
    let kid;
    let retiredAt;
    let hash;
    if (checked.ok) {
      ({ credential: claims, kid, retiredAt, hash } = checked);
    } else {
      if (checked.reason !== NO_STATUS_ENTRY) {
        return { done: verdict("invalid", WORDS.invalid, checked.reason) };
      }
      const jws = canonicalForm(text);
      const header = part(jws.split(".")[0]);
      const c = part(jws.split(".")[1]);
      const pin = issuerPins.find((k) => header && keyUrl(k.kid) === header.kid);
      const h = await registerHash(text);
      if (!c || !pin || h === void 0) {
        return { done: verdict("invalid", WORDS.invalid, checked.reason) };
      }
      const placeholder = { type: "BitstringStatusListEntry", statusPurpose: "revocation", statusListIndex: "0", statusListCredential: statusListUrl("0".repeat(16)) };
      const rest = shapeProblem({ ...c, credentialStatus: placeholder }, c, at);
      if (rest) {
        return { done: verdict("invalid", WORDS.invalid, rest) };
      }
      claims = c;
      kid = pin.kid;
      retiredAt = pin.retiredAt;
      hash = h;
    }
    const src = isObj2(claims.credentialSubject) ? claims.credentialSubject.source : void 0;
    const retest = isObj2(src) && src.id === RETEST_SOURCE_ID;
    if (retiredAt && !(dayOf(Date.parse(String(claims.validFrom))) < retiredAt)) {
      return { done: verdict("invalid", WORDS.invalid, `it is signed with an issuer key stolen on ${retiredAt} and issued on or after that day`) };
    }
    const lines = linesOf(claims, kid, retiredAt, retest);
    return { badge: { claims, kid, retiredAt, hash, retest, lines, entry: entryOf(claims) } };
  }
  async function judgeLists(b, listText, registerText, o, requests) {
    const unknown = (why) => verdict("status-unknown", WORDS.unknown, why, b.lines, requests);
    if (!("era" in b.entry)) {
      return unknown(b.entry.why);
    }
    const entry = b.entry;
    const list = await readSigned(listText, "list", o);
    if (!list.ok) {
      return unknown(`the status list: ${list.why}`);
    }
    if (list.payload.era !== entry.era) {
      return unknown("the status list: its signed payload names another era");
    }
    const bits = await bitsOf(list.payload);
    if (!bits) {
      return unknown("the status list: its bitstring is not a revocation list of 131,072 bits");
    }
    const reg = await readSigned(registerText, "register", o);
    if (!reg.ok) {
      return unknown(`the register: ${reg.why}`);
    }
    if (reg.run !== list.run) {
      return unknown(`the status list (run ${list.run}) and the register (run ${reg.run}) are from different signings`);
    }
    if (!Array.isArray(reg.payload.entries)) {
      return unknown("the register: it holds no entries");
    }
    const m = /^urn:evn:badge:([0-9a-f]{32})$/.exec(String(b.claims.id));
    const id = m ? m[1] : void 0;
    const mine = reg.payload.entries.filter((e) => isObj2(e) && e.id === id);
    const match = mine.find((e) => e.hash === b.hash && e.era === entry.era && e.index === entry.index);
    if (!match) {
      const issued = Date.parse(String(b.claims.validFrom));
      const notYet = !mine.length && issued > reg.from;
      return verdict(
        "not-confirmed",
        notYet ? WORDS.notYet : WORDS.notConfirmed,
        mine.length ? "the register holds this badge id for another credential, or at another place on the status list" : notYet ? "the register signed before this badge was issued does not hold it yet" : "the register does not hold this badge",
        b.lines,
        requests
      );
    }
    if (bits[entry.index >> 3] & 128 >> (entry.index & 7)) {
      return verdict("revoked", WORDS.revoked, "EVN has revoked this badge", b.lines, requests);
    }
    return verdict("verified", WORDS.verified, "signed by EVN, in EVN's register, and not revoked", b.lines, requests);
  }
  async function boundedText(res) {
    const body = res.body;
    if (body && typeof body.getReader === "function") {
      const reader = body.getReader();
      const chunks = [];
      let total = 0;
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        total += value.length;
        if (total > MAX_LIST_BYTES) {
          await reader.cancel().catch(() => void 0);
          return void 0;
        }
        chunks.push(value);
      }
      const out = new Uint8Array(total);
      let n = 0;
      for (const c of chunks) {
        out.set(c, n);
        n += c.length;
      }
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(out);
      } catch {
        return void 0;
      }
    }
    const t = await res.text();
    return t.length > MAX_LIST_BYTES || new TextEncoder().encode(t).length > MAX_LIST_BYTES ? void 0 : t;
  }
  async function verifyBadge(text, options = {}) {
    const o = opts(options);
    const f = o.fetch;
    const r = await readBadge(String(text ?? ""), o);
    if ("done" in r) {
      return r.done;
    }
    if (!("era" in r.badge.entry)) {
      return judgeLists(r.badge, void 0, void 0, o, []);
    }
    const urls = [r.badge.entry.url, REGISTER_URL];
    const get = async (url) => {
      try {
        const res = await f(url, { ...FETCH_INIT });
        return res.ok ? await boundedText(res) : void 0;
      } catch {
        return void 0;
      }
    };
    const [listText, registerText] = await Promise.all(urls.map(get));
    return judgeLists(r.badge, listText, registerText, o, urls);
  }
  function renderVerdict(el, v) {
    const doc = el.ownerDocument;
    if (!doc) {
      throw new Error("renderVerdict: the element is in no document");
    }
    const make = (tag, cls, text) => {
      const e = doc.createElement(tag);
      e.className = cls;
      if (text !== void 0) {
        e.textContent = text;
      }
      return e;
    };
    el.textContent = "";
    el.appendChild(make("p", `evn-verdict evn-verdict-${v.kind}`, v.headline));
    el.appendChild(make("p", "evn-verdict-reason", v.reason));
    if (!v.lines.length) {
      return;
    }
    const dl = make("dl", "evn-verdict-lines");
    for (const l of v.lines) {
      dl.appendChild(make("dt", "evn-verdict-label", l.label));
      dl.appendChild(make("dd", "evn-verdict-value", l.value));
      if (l.note !== void 0) {
        dl.appendChild(make("dd", "evn-verdict-note", l.note));
      }
    }
    el.appendChild(dl);
  }

  // scripts/verify_page_entry.js
  var CHECKING = "Checking...";
  var FAILED = "This page could not check the badge. Reload and try again.";
  var UNREADABLE = "This file could not be read. Paste the badge instead.";
  var MAX_FILE_BYTES = 64 * 1024;
  var TOO_LARGE = "This file is too large to be an EVN badge (over 64 KB). Choose the badge's own file, or paste the badge.";
  function start() {
    const text = document.getElementById("badge");
    const file = document.getElementById("file");
    const button = document.getElementById("check");
    const out = document.getElementById("verdict");
    if (!text || !file || !button || !out) {
      return;
    }
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0];
      if (!f) {
        return;
      }
      if (f.size > MAX_FILE_BYTES) {
        out.textContent = TOO_LARGE;
        return;
      }
      try {
        text.value = await f.text();
      } catch {
        out.textContent = UNREADABLE;
      }
    });
    button.addEventListener("click", async () => {
      button.disabled = true;
      out.textContent = CHECKING;
      try {
        renderVerdict(out, await verifyBadge(text.value.trim()));
      } catch {
        out.textContent = FAILED;
      } finally {
        button.disabled = false;
      }
    });
  }
  start();
})();

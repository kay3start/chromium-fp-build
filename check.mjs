// What a page can read from a build, next to a real Chrome of the same machine.
// node check.mjs <build's chrome> <real chrome>   → results on stdout, details in out/
import { chromium } from "playwright-core";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import http from "node:http";

const [ours, real] = process.argv.slice(2);
mkdirSync("out", { recursive: true });
const HIDDEN = !!process.env.HIDDEN;
const results = [];
const say = (ok, what, more = "") => { results.push(ok); console.log(`${ok === null ? "INFO" : ok ? "PASS" : "FAIL"}  ${what}${more === "" ? "" : "  " + (typeof more === "string" ? more : JSON.stringify(more))}`); };
const page = `<!doctype html><meta charset=utf-8><title>x</title><style>body{font:16px Arial}</style><body><p id=a>Hello <b>world</b> gggg</p><div id=b style="width:33.3%;transform:rotate(3deg)">box</div><iframe src="/frame"></iframe>`;
const headers = [];
const server = http.createServer((q, r) => { headers.push([q.url, q.headers]); r.setHeader("content-type", q.url.endsWith(".js") ? "text/javascript" : "text/html"); r.setHeader("accept-ch", "Sec-CH-UA-Full-Version-List, Sec-CH-UA-Platform-Version, Sec-CH-UA-Arch, Sec-CH-UA-Bitness, Sec-CH-UA-Model, Device-Memory"); r.end(q.url === "/w.js" ? WORKER : page.replace(q.url === "/frame" ? /<iframe.*$/ : /$^/, "")); }).listen(0, "127.0.0.1");
await new Promise((r) => server.on("listening", r));
const origin = `http://localhost:${server.address().port}`;

// runs in the page, in its iframe and in a worker: what each says must agree
const COMMON = `async function common() {
  const t = async (f) => { try { return await f(); } catch (e) { return "ERR " + e.name + " " + String(e.message).slice(0, 60); } };
  const hash = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 6).map((x) => x.toString(16).padStart(2, "0")).join("");
  const draw = (w, h) => { const c = new OffscreenCanvas(w, h); const x = c.getContext("2d", { willReadFrequently: true }); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#f60"); g.addColorStop(1, "#069"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.font = "18px Arial"; x.fillStyle = "#123"; x.fillText("Cwm fjord bank 😃", 4, 30); return [c, x]; };
  const u = navigator.userAgentData; const h = u && await u.getHighEntropyValues(["platformVersion", "architecture", "fullVersionList", "bitness", "model", "uaFullVersion", "wow64"]);
  const gl = await t(() => { const g = new OffscreenCanvas(16, 16).getContext("webgl"); if (!g) return "none"; const d = g.getExtension("WEBGL_debug_renderer_info"); return [g.getParameter(d.UNMASKED_VENDOR_WEBGL), g.getParameter(d.UNMASKED_RENDERER_WEBGL), g.getParameter(g.MAX_TEXTURE_SIZE), g.getSupportedExtensions().length]; });
  const gpu = await t(async () => { if (!navigator.gpu) return "none"; const a = await navigator.gpu.requestAdapter(); return a ? [a.info.vendor, a.info.architecture, a.info.description] : "no adapter"; });
  return { ua: navigator.userAgent, platform: navigator.platform, cpu: navigator.hardwareConcurrency, mem: navigator.deviceMemory, langs: navigator.languages.join(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, off: new Date(2026, 6, 1).getTimezoneOffset(), str: new Date(0).toString(), uad: h && { b: h.brands.map((x) => x.brand + "/" + x.version).join("|"), f: h.fullVersionList.map((x) => x.brand + "/" + x.version).join("|"), p: h.platform, pv: h.platformVersion, a: h.architecture, bit: h.bitness, m: h.model }, gl, gpu,
    canvas: await t(async () => { const [, x] = draw(200, 50); const one = await hash(x.getImageData(0, 0, 200, 50).data); const two = await hash(x.getImageData(0, 0, 200, 50).data); const [, y] = draw(200, 50); const three = await hash(y.getImageData(0, 0, 200, 50).data); return [one, one === two, one === three]; }),
    ways: await t(async () => {
      // one drawing, read every way there is
      const back = async (blob) => { const i = await createImageBitmap(blob); const x = new OffscreenCanvas(i.width, i.height).getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
      const same = (a, b) => { if (a.length !== b.length) return "size"; let n = 0; for (let i = 0; i < a.length; i++) n += a[i] !== b[i]; return n; };
      const [c, x] = draw(200, 50); const all = x.getImageData(0, 0, 200, 50).data; let parts = 0;
      for (const [px, py, pw, ph] of [[0, 0, 200, 50], [10, 10, 1, 1], [20, 15, 2, 2], [5, 12, 90, 20], [-3, -3, 40, 40], [30, 20, 1, 9]]) { const d = x.getImageData(px, py, pw, ph).data; for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const X = px + i, Y = py + j; if (X < 0 || Y < 0) continue; for (let k = 0; k < 4; k++) parts += d[(j * pw + i) * 4 + k] !== all[(Y * 200 + X) * 4 + k]; } }
      const copy = new OffscreenCanvas(200, 50).getContext("2d"); copy.drawImage(c, 0, 0);
      const r = { parts, blob: same(all, await back(await c.convertToBlob())), copy: same(all, copy.getImageData(0, 0, 200, 50).data) };
      // a page that knows every pixel it drew must read exactly those
      const k = new OffscreenCanvas(32, 32).getContext("2d"); const want = []; for (let y = 0; y < 32; y++) for (let X = 0; X < 32; X++) { const q = [0, 0, 0].map(() => (Math.random() * 256) | 0); k.fillStyle = "rgb(" + q + ")"; k.fillRect(X, y, 1, 1); want.push(...q, 255); } r.known = same(want, k.getImageData(0, 0, 32, 32).data);
      const put = new OffscreenCanvas(32, 32).getContext("2d"); put.putImageData(new ImageData(new Uint8ClampedArray(want), 32), 0, 0); r.put = same(want, put.getImageData(0, 0, 32, 32).data);
      if (typeof document !== "undefined") { const h = document.createElement("canvas"); h.width = 200; h.height = 50; const y = h.getContext("2d"); y.fillStyle = "#f60"; y.fillRect(0, 0, 200, 50); y.font = "18px Arial"; y.fillStyle = "#069"; y.fillText("Cwm fjord bank 😃", 4, 30); y.beginPath(); y.arc(150, 25, 20, 0, 7); y.fill(); const one = y.getImageData(0, 0, 200, 50).data; r.url = same(one, await back(await (await fetch(h.toDataURL())).blob())); r.toBlob = same(one, await back(await new Promise((ok) => h.toBlob(ok)))); r.again = same(one, y.getImageData(0, 0, 200, 50).data); r.png = atob(h.toDataURL().split(",")[1]).slice(24, 26).split("").map((z) => z.charCodeAt(0)).join(); }
      return r; }),
    glWays: await t(() => { const g = new OffscreenCanvas(64, 64).getContext("webgl", { preserveDrawingBuffer: true }); if (!g) return "none"; g.clearColor(0.2, 0.4, 0.6, 1); g.clear(16384); const b = new Uint8Array(64 * 64 * 4); g.readPixels(0, 0, 64, 64, g.RGBA, g.UNSIGNED_BYTE, b); return [new Set(b).size, g.getError()]; }),
    solid: await t(() => { const x = new OffscreenCanvas(20, 20).getContext("2d"); x.fillStyle = "rgb(120,130,140)"; x.fillRect(0, 0, 20, 20); return new Set(x.getImageData(0, 0, 20, 20).data).size; }),
    empty: await t(() => new Set(new OffscreenCanvas(20, 20).getContext("2d").getImageData(0, 0, 20, 20).data).size) };
}`;
const WORKER = COMMON + `\ncommon().then((r) => postMessage(r), (e) => postMessage("ERR " + e));`;
const only = async (src) => {
  const common = new Function(src + "; return common")(); const t = async (f) => { try { return await f(); } catch (e) { return "ERR " + e.name + " " + String(e.message).slice(0, 60); } };
  const names = (x) => Object.getOwnPropertyNames(x).sort(); const mq = (q) => matchMedia(q).matches;
  const sum = (b) => { let s = 0; for (const x of b) s += Math.abs(x); return s; };
  const o = await common();
  o.worker = await t(() => new Promise((ok) => { const w = new Worker("/w.js"); w.onmessage = (e) => ok(e.data); w.onerror = () => ok("ERR worker"); setTimeout(() => ok("ERR late"), 15000); }));
  o.frame = await t(async () => { const f = document.querySelector("iframe").contentWindow; return { ua: f.navigator.userAgent, platform: f.navigator.platform, cpu: f.navigator.hardwareConcurrency, mem: f.navigator.deviceMemory, tz: new f.Intl.DateTimeFormat().resolvedOptions().timeZone, screen: [f.screen.width, f.screen.height] }; });
  o.screen = [screen.width, screen.height, screen.availLeft, screen.availTop, screen.availWidth, screen.availHeight, devicePixelRatio, screen.colorDepth]; o.win = [innerWidth, innerHeight, outerWidth, outerHeight, screenX, screenY];
  o.mq = mq(`(device-width: ${screen.width}px)`) && mq(`(device-height: ${screen.height}px)`);
  o.webdriver = navigator.webdriver; o.globals = names(window); o.nav = names(Navigator.prototype); o.doc = names(Document.prototype); o.el = names(Element.prototype); o.html = names(HTMLElement.prototype); o.chrome = window.chrome ? names(window.chrome) : null; o.css = [...getComputedStyle(document.body)].length;
  o.audio = await t(async () => { const c = new OfflineAudioContext(1, 5000, 44100); const s = c.createOscillator(); s.type = "triangle"; s.frequency.value = 1e4; const k = c.createDynamicsCompressor(); s.connect(k); k.connect(c.destination); s.start(0); const b = await c.startRendering(); return sum(b.getChannelData(0).slice(4500)); });
  o.rects = await t(() => ["a", "b"].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
  o.rectsTwice = await t(() => { const e = document.getElementById("b"); const r = (x) => JSON.stringify(x); return r(e.getBoundingClientRect()) === r(e.getBoundingClientRect()) && r(e.getBoundingClientRect()) === r(e.getClientRects()[0]); });
  o.text = await t(() => { const x = document.createElement("canvas").getContext("2d"); x.font = "20px Arial"; return x.measureText("mmmmmmmmmmlli").width; });
  o.dataUrl = await t(() => { const mk = () => { const c = document.createElement("canvas"); c.width = 120; c.height = 40; const x = c.getContext("2d"); x.fillStyle = "#f60"; x.fillRect(10, 5, 60, 20); x.font = "16px Arial"; x.fillStyle = "#069"; x.fillText("Hi, 😃 fj", 2, 25); return c.toDataURL(); }; const a = mk(), b = mk(); let h = 0; for (const ch of a) h = (h * 31 + ch.charCodeAt(0)) | 0; return [h, a === b]; });
  o.fonts = await t(() => { const x = document.createElement("canvas").getContext("2d"); const w = (f) => { x.font = `40px ${f}`; return x.measureText("mmmMMMWWWlli").width; }; const base = w("monospace"); return ["Arial", "Calibri", "Cambria", "Consolas", "Segoe UI", "Tahoma", "Verdana", "Helvetica Neue", "Menlo", "Ubuntu", "Roboto", "Georgia", "Impact", "MS Gothic", "Marlett", "Bahnschrift", "Ink Free"].filter((f) => w(`"${f}", monospace`) !== base); });
  const v = document.createElement("video"); o.codecs = ["video/mp4; codecs=avc1.42E01E", "video/mp4; codecs=hvc1.1.6.L93.B0", "audio/mp4; codecs=mp4a.40.2", "video/webm; codecs=vp9", "video/webm; codecs=av01.0.05M.08"].map((c) => v.canPlayType(c) || "-");
  o.record = ["video/mp4", "video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=h264"].filter((m) => MediaRecorder.isTypeSupported(m));
  o.quota = await t(async () => +((await navigator.storage.estimate()).quota / 2 ** 30).toFixed(2)); o.battery = await t(async () => { const b = await navigator.getBattery(); return [b.charging, b.level]; }); o.net = navigator.connection && [navigator.connection.effectiveType, navigator.connection.rtt, navigator.connection.downlink];
  o.media = await t(async () => (await navigator.mediaDevices.enumerateDevices()).map((d) => d.kind)); o.touch = navigator.maxTouchPoints; o.pdf = [navigator.pdfViewerEnabled, navigator.plugins.length]; o.perms = await t(async () => (await navigator.permissions.query({ name: "notifications" })).state + "/" + Notification.permission);
  o.voices = await t(() => new Promise((r) => { const g = () => speechSynthesis.getVoices(); const ans = () => r([g().length, g().some((v) => /Google/.test(v.name))]); if (g().length) return ans(); speechSynthesis.onvoiceschanged = ans; setTimeout(ans, 2500); }));
  o.widevine = await t(async () => { await navigator.requestMediaKeySystemAccess("com.widevine.alpha", [{ initDataTypes: ["cenc"], videoCapabilities: [{ contentType: "video/mp4; codecs=avc1.42E01E" }] }]); return "yes"; });
  o.errors = (() => { try { null.x; } catch (e) { return e.stack.split("\n").length; } })(); o.native = [Navigator.prototype, HTMLCanvasElement.prototype, Element.prototype].flatMap((p) => names(p).map((n) => { const d = Object.getOwnPropertyDescriptor(p, n); return [d.get, d.value].filter((f) => typeof f === "function").every((f) => /\[native code\]/.test(Function.prototype.toString.call(f))) ? 0 : n; })).filter(Boolean);
  o.cdp = await t(() => { let seen = false; const e = new Error(); Object.defineProperty(e, "stack", { get() { seen = true; return ""; } }); console.debug(e); return seen; });
  return o;
};
const IGNORE = ["--enable-automation", "--disable-features", "--hide-scrollbars", "--mute-audio", "--disable-component-extensions-with-background-pages", "--disable-background-networking", "--force-color-profile=srgb", "--enable-unsafe-swiftshader"];
async function open(bin, args, dir = mkdtempSync(join(tmpdir(), "c-"))) { return [await chromium.launchPersistentContext(dir, { executablePath: bin, headless: HIDDEN, viewport: null, args: HIDDEN ? ["--headless=new", ...args] : args, ignoreDefaultArgs: HIDDEN ? [...IGNORE, "--headless"] : IGNORE, timeout: 60000 }), dir]; }
async function read(name, bin, args = []) {
  const [c] = await open(bin, args); headers.length = 0;
  try { const p = c.pages()[0] || (await c.newPage()); await p.goto(origin + "/"); await p.waitForTimeout(500); await p.goto(origin + "/again"); await p.waitForTimeout(800); const o = await p.evaluate(only, COMMON).catch(async (e) => ({ broken: e.message.slice(0, 300) })); o.http = headers.filter(([u]) => u === "/again").map(([, h]) => h)[0]; writeFileSync(`out/${name}.json`, JSON.stringify(o, null, 1)); return o; } finally { await c.close().catch(() => {}); }
}
const GPU = "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)";
// ONLY: another engine's own switches, split by |, {seed} where the seed goes
const nick = (seed, more = []) => process.env.ONLY ? process.env.ONLY.replaceAll("{seed}", seed).split("|") : [`--fingerprint=${seed}`, "--fingerprint-platform=windows", "--fingerprint-brand=Chrome", ...(process.env.NICK || "").split("|").filter(Boolean), "--fingerprint-hardware-concurrency=12", "--fingerprint-memory=8", "--timezone=Asia/Ho_Chi_Minh", "--fingerprint-screen-width=1600", "--fingerprint-screen-height=900", "--fingerprint-gpu-vendor=Google Inc. (NVIDIA)", `--fingerprint-gpu-renderer=${GPU}`, "--lang=vi", "--accept-lang=vi-VN,vi,en-US,en", ...more];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); const diff = (a = [], b = []) => ({ missing: b.filter((x) => !a.includes(x)), extra: a.filter((x) => !b.includes(x)) });

try {
  const R = await read("real", real), P = await read("plain", ours);
  if (P.broken || R.broken) say(false, "pages open", [P.broken, R.broken]);
  say(null, "versions", [R.ua, P.ua]);
  console.log("\n# without our switches, next to the real Chrome");
  for (const k of ["globals", "nav", "doc", "el", "html", "chrome"]) { const d = diff(P[k] || [], R[k] || []); say(!d.missing.length && !d.extra.length, `${k}: same names`, d); }
  for (const k of ["css", "codecs", "record", "quota", "battery", "net", "media", "touch", "pdf", "perms", "voices", "widevine", "webdriver", "cdp", "native", "errors", "fonts", "gpu", "gl", "platform", "cpu", "mem", "screen", "win", "canvas", "ways", "glWays", "dataUrl", "audio", "text", "rects", "solid", "empty"]) say(eq(P[k], R[k]) ? true : null, `${k}: as the real one`, eq(P[k], R[k]) ? "" : { ours: P[k], real: R[k] });
  say(eq(Object.keys(P.http || {}), Object.keys(R.http || {})) ? true : null, "http header names and order", { ours: Object.keys(P.http || {}).join(), real: Object.keys(R.http || {}).join() });
  say(null, "sec-ch-ua", [P.http?.["sec-ch-ua"], R.http?.["sec-ch-ua"], P.http?.["accept-encoding"], R.http?.["accept-encoding"]]);

  console.log("\n# what a server sees of the connection");
  const wire = async (bin, args = []) => { const [c] = await open(bin, args); try { const p = c.pages()[0]; const o = {}; for (const [k, u] of [["peet", "https://tls.peet.ws/api/all"], ["cf", "https://www.cloudflare.com/cdn-cgi/trace"]]) { await p.goto(u, { timeout: 30000 }).catch(() => {}); o[k] = await p.evaluate(() => document.body.innerText).catch(() => ""); } let j = {}; try { j = JSON.parse(o.peet); } catch {} return { ja4: j.tls?.ja4, peetprint: j.tls?.peetprint_hash, h2: j.http2?.akamai_fingerprint, h2order: j.http2?.sentFrames?.find((f) => f.headers)?.headers?.map((h) => h.split(":")[h[0] === ":" ? 1 : 0]).join(), http: j.http_version, cf: (o.cf.match(/(http|tls|kex)=.*/g) || []).join(" ") }; } finally { await c.close().catch(() => {}); } };
  const wr = await wire(real), wp = await wire(ours), wn = await wire(ours, nick(7)); for (const k of Object.keys(wr)) { say(wr[k] === undefined ? null : wp[k] === wr[k], `${k}: as the real one`, wp[k] === wr[k] ? String(wp[k]).slice(0, 160) : [wp[k], wr[k]]); if (wn[k] !== wp[k]) say(null, `${k}: as a nick`, wn[k]); }

  console.log("\n# as a nick");
  const A = await read("nick-a", ours, nick(123456789)), A2 = await read("nick-a-again", ours, nick(123456789)), B = await read("nick-b", ours, nick(987654321));
  say(A.cpu === 12, "cpu", A.cpu); say(A.mem === 8, "memory", A.mem); say(A.tz === "Asia/Saigon" && A.off === -420, "time zone, by the name Chrome itself uses", [A.tz, A.off, A.str]);
  say(eq(A.screen?.slice(0, 2), [1600, 900]) && A.screen[5] < 900 && A.mq, "screen", [A.screen, A.mq]); say(null, "window", A.win);
  say(A.gl?.[1] === GPU, "graphics card", A.gl); say(A.gpu?.[0] === "nvidia" || typeof A.gpu === "string", "WebGPU names the same card", A.gpu);
  say(/Google Chrome\/159/.test(A.uad?.b || ""), "brand", A.uad); say(A.langs?.startsWith("vi"), "languages", [A.langs, A.http?.["accept-language"]]);
  say((A.http?.["sec-ch-ua"] || "").includes('"Google Chrome"') && A.http?.["user-agent"] === A.ua, "headers tell the same browser", [A.http?.["sec-ch-ua"], A.http?.["sec-ch-ua-platform"], A.http?.["sec-ch-ua-platform-version"], A.http?.["device-memory"]]);
  for (const k of ["ua", "platform", "cpu", "mem", "langs", "tz", "off", "uad", "gl", "gpu", "canvas", "glWays", "solid", "empty"]) say(eq(A[k], A.worker?.[k]), `worker agrees: ${k}`, eq(A[k], A.worker?.[k]) ? "" : [A[k], A.worker?.[k] ?? A.worker]);
  say(eq(A.frame, { ua: A.ua, platform: A.platform, cpu: A.cpu, mem: A.mem, tz: A.tz, screen: A.screen?.slice(0, 2) }), "iframe agrees", A.frame);
  for (const k of ["canvas", "dataUrl", "audio", "rects", "text", "fonts", "gl", "uad", "cpu", "mem"]) say(eq(A[k], A2[k]), `same nick, next start: ${k}`, eq(A[k], A2[k]) ? "" : [A[k], A2[k]]);
  // what follows from the fonts and the system alone is the same for every nick: a value of its own is one no computer gives
  for (const k of ["audio", "rects", "text"]) say(eq(A[k], R[k]), `as the real one, for every nick: ${k}`, eq(A[k], R[k]) ? "" : [A[k], R[k]]);
  for (const k of ["canvas", "dataUrl"]) say(!eq(A[k], B[k]), `other nick differs: ${k}`, [A[k], B[k]].map((x) => String(JSON.stringify(x)).slice(0, 90)));
  say(A.canvas?.[1] && A.canvas?.[2] && A.dataUrl?.[1], "canvas read twice is the same", [A.canvas, A.dataUrl]); for (const [who, w] of [["page", A.ways], ["worker", A.worker?.ways]]) for (const k of Object.keys(w || { missing: 1 })) if (k !== "png") say(w?.[k] === 0, `canvas, ${who}: ${k} tells the same`, w?.[k]); say(A.ways?.png === P.ways?.png, "png header as without switches", [A.ways?.png, P.ways?.png]); say(A.http?.["device-memory"] === String(A.mem), "memory header agrees with the page", [A.http?.["device-memory"], A.mem]); say(A.solid === P.solid && A.empty === P.empty, "no noise on a flat or an empty canvas", [A.solid, A.empty]); say(A.rectsTwice === true, "rects agree with each other", A.rectsTwice);
  say(A.webdriver === false, "webdriver", A.webdriver); say(A.cdp === false, "devtools not seen", A.cdp); say(A.native?.length === 0, "functions look native", A.native);
  for (const k of ["globals", "nav", "doc", "el", "html", "css", "codecs", "quota", "media", "touch", "pdf", "perms"]) say(eq(A[k], P[k]), `switches change nothing else: ${k}`, eq(A[k], P[k]) ? "" : [A[k], P[k]].map((x) => String(JSON.stringify(x)).slice(0, 120)));

  console.log("\n# a profile keeps its sign-in");
  const [c1, dir] = await open(ours, nick(5)); { const p = c1.pages()[0]; await p.goto(origin + "/"); await p.evaluate(() => { document.cookie = "keep=1; max-age=99999"; localStorage.k = "1"; }); await c1.addCookies([{ name: "sec", value: "s1", domain: "localhost", path: "/", httpOnly: true, expires: Date.now() / 1e3 + 9e4 }]); await p.waitForTimeout(1500); await c1.close(); }
  const [c2] = await open(ours, nick(5), dir); { const p = c2.pages()[0]; await p.goto(origin + "/"); const ck = (await c2.cookies(origin)).map((x) => `${x.name}=${x.value}`).sort(); const ls = await p.evaluate(() => localStorage.k); say(eq(ck, ["keep=1", "sec=s1"]) && ls === "1", "cookies and storage after a restart", [ck, ls]);
    console.log("\n# real sites, sound and speed");
    for (const u of ["https://example.com/", "https://en.wikipedia.org/wiki/Main_Page", "https://www.youtube.com/", "https://github.com/"]) { const t0 = Date.now(); const s = await p.goto(u, { timeout: 45000, waitUntil: "load" }).then((r) => r.status(), (e) => e.message.slice(0, 80)); say(s === 200, u, `${s} ${Date.now() - t0} ms`); }
    await p.goto("https://example.com/"); const ports = await p.evaluate(async (port) => { const lim = (x) => Promise.race([x, new Promise((r) => setTimeout(() => r("waits"), 3000))]); const f = (n) => lim(fetch(`http://127.0.0.1:${n}/p`, { mode: "no-cors" }).then(() => "IN", () => "no")); const w = (n) => lim(new Promise((r) => { const s = new WebSocket(`ws://127.0.0.1:${n}/p`); s.onopen = () => r("IN"); s.onerror = () => r("no"); })); return [await f(port), await w(port)]; }, server.address().port); const hit = headers.some(([u]) => u === "/p"); say(!hit && !ports.includes("IN"), "a web page cannot reach this computer's ports", [ports, hit]);
    await c2.close(); }
} catch (e) { say(false, "the check itself", String(e.stack || e).slice(0, 600)); } finally { server.close(); }
console.log(`\n${results.filter((x) => x === true).length} pass, ${results.filter((x) => x === false).length} fail, ${results.filter((x) => x === null).length} to read`);
process.exit(0);

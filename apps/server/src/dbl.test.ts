// @ts-nocheck -- throwaway e2e proof, #63705: double click rename, single click and second send in the packaged macOS app, real mouse and keys
import * as CP from "node:child_process"; import * as P from "node:path"; import * as RL from "node:readline"; import { it } from "vite-plus/test";
import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts"; import * as K from "./e2eKit.ts"; import * as X from "./e2ePack.ts"; import * as M from "./e2eMore.ts";
const L = D.LABEL, osa = (s) => { const r = CP.spawnSync("osascript", ["-e", s], { encoding: "utf8", timeout: 30_000 }); if (r.status) out(`${L} osascript ${r.stderr.slice(0, 200)}`); return r.stdout.trim(); };
it("double click right after Send, packaged app", async () => {
  D.os(); const root = D.tmp("dbl"), bin = P.join(root, "mouse"); D.sh("swiftc", ["-O", P.join(import.meta.dirname, "e2eMouse.swift"), "-o", bin]);
  const m = CP.spawn(bin, { stdio: ["pipe", "pipe", "inherit"] }), waiting = []; RL.createInterface({ input: m.stdout }).on("line", () => waiting.shift()?.());
  const hw = (s) => new Promise((r) => { waiting.push(r); m.stdin.write(s + "\n"); });
  D.build(L); const shop = D.gitRepo(P.join(root, "shop")); let a;
  try {
    a = await X.launchPacked(root, { providerInstances: D.acp(null) }); const { page } = a; await a.onboarded(); out(`${L} network prompt ${D.declineNetwork()}`); D.addProject(a.home, shop);
    const front = () => osa('tell application "System Events" to set frontmost of (first process whose name starts with "T3 Code") to true'); front();
    osa('tell application "System Events" to tell (first process whose name starts with "T3 Code")\nset position of window 1 to {0, 30}\nset size of window 1 to {1024, 730}\nend tell'); await sleep(1500);
    const was = {}; for (const n of ["Tidy docs", "Rename config loader", "Add usage chart", "Fix login form"]) { was[await K.start(a.home, shop, `Say hello about ${n}`, "e2e", "reply-1", "--title", n)] = n; await sleep(1500); }
    const ids = Object.keys(was), idOf = (k) => ids.find((id) => String(k).includes(id)), nameOf = (k) => was[idOf(k)] ?? k, opened = () => nameOf(decodeURIComponent(page.url().split("#")[1] ?? ""));
    const db = M.db(a.home), titles = () => Object.fromEntries(db("select thread_id i, title t from orchestration_v2_projection_threads").filter((r) => was[r.i]).map((r) => [r.i, r.t]));
    await a.go(`#/${a.environmentId}/${ids[0]}`); await sleep(2500);
    const rows = () => page.evaluate((ids) => [...document.querySelectorAll("li[data-thread-item]")].filter((e) => ids.some((id) => e.dataset.threadItem.includes(id))).map((e) => { const b = e.getBoundingClientRect(), y0 = screenY + (outerHeight - innerHeight); return { key: e.dataset.threadItem, section: e.dataset.sidebarSection, edit: e.querySelector("input")?.value ?? null, p: [Math.round(screenX + b.x + b.width * 0.4), Math.round(y0 + b.y + b.height / 2)] }; }), ids);
    const fmt = (r) => r.map((x) => `${nameOf(x.key)}[${x.section}@${x.p[1]}${x.edit === null ? "" : ` edit "${x.edit}"`}]`).join(" | ");
    out(`${L} titles ${JSON.stringify(Object.values(titles()))}, rows ${fmt(await rows())}`);
    /* every Enter and press with its row, and every change of the list, on the page's own clock */
    await page.evaluate(() => { window.__ent = []; window.__p = []; window.__h = []; const row = (e) => e.target.closest?.("li[data-thread-item]")?.dataset.threadItem ?? e.target.tagName;
      addEventListener("keydown", (e) => { if (e.key === "Enter") window.__ent.push([performance.now(), e.isTrusted]); }, true);
      for (const t of ["pointerdown", "click", "dblclick"]) addEventListener(t, (e) => window.__p.push([performance.now(), t, row(e), e.isTrusted]), true);
      let last = ""; const f = () => { const v = JSON.stringify([...document.querySelectorAll("li[data-thread-item]")].map((e) => [e.dataset.threadItem, e.dataset.sidebarSection])); if (v !== last) window.__h.push([performance.now(), v]); last = v; requestAnimationFrame(f); }; f(); });
    const click = async (p) => { await hw(`move ${p.join(" ")}`); await sleep(120); await hw(`down ${p.join(" ")}`); await sleep(40); await hw(`up ${p.join(" ")}`); }, box = page.locator('[contenteditable="true"]').filter({ visible: true }).last();
    const setup = async () => { await K.until(async () => { const r = await rows(); return r.length === 4 && r.every((x) => x.section === "active"); }, 45_000, "four idle threads"); await sleep(2600); front(); await sleep(400); await click((await rows())[0].p); await sleep(1500);
      const b = await box.boundingBox(), o = await page.evaluate(() => [screenX, screenY + (outerHeight - innerHeight)]); await click([Math.round(o[0] + b.x + 60), Math.round(o[1] + b.y + b.height / 2)]); await page.keyboard.insertText("LONG please check this"); await sleep(400);
      const r = await rows(); if (opened() !== nameOf(r[0].key)) throw new Error(`open is ${opened()}, not ${nameOf(r[0].key)}`); await hw(`move ${r[1].p.join(" ")}`); await sleep(900); await page.evaluate(() => { window.__ent = []; window.__p = []; window.__h = []; }); return { open: r[0], aim: r[1], r }; };
    const enter = async () => { const n = await page.evaluate(() => window.__ent.length); await hw("key 36"); await page.waitForFunction((n) => window.__ent.length > n, n, { timeout: 3000, polling: 5 }); };
    const el = (k = 0) => page.evaluate((k) => performance.now() - window.__ent[k][0], k), upTo = async (t, k = 0) => { for (;;) { const n = await el(k); if (n >= t) return Math.round(n); await sleep(Math.min(12, t - n)); } };
    const log = () => page.evaluate(() => ({ e: window.__ent, p: window.__p, h: window.__h })), leftAt = (l, key, k = 0) => { const x = l.h.find(([t, v]) => t > l.e[0][0] && JSON.parse(v).some(([i, s]) => i === key && s !== "active")); return x ? Math.round(x[0] - l.e[k][0]) : "never"; };
    const tell = (l, k = 0) => { out(`${L}   presses ${l.p.map(([t, n, key, r]) => `${Math.round(t - l.e[k][0])} ${n} ${nameOf(key)}${r ? "" : " NOT REAL"}`).join(", ")}`); for (const [t, v] of l.h.filter(([t]) => t > l.e[0][0])) out(`${L}   +${Math.round(t - l.e[k][0])} ${JSON.parse(v).map(([i, s]) => `${nameOf(i)}[${s}]`).join(" | ")}`); };

    let n = 0;
    const dbl = (who, ms, gap) => { const tag = `dbl-${who}-${ms}-${gap}-${++n}`, next = `New name ${n}`; return D.part(page, tag, async () => {
      const s = await setup(), aim = who === "sent" ? s.open : s.aim, before = titles(); await enter(); await upTo(ms - 170);
      /* aim at where the row is now, as a person would */ const q = (await rows()).find((r) => r.key === aim.key); await hw(`move ${q.p.join(" ")}`); await upTo(ms - 8); await hw(`dbl ${q.p.join(" ")} ${gap}`);
      const ed = await page.locator("li[data-thread-item] input").first().waitFor({ timeout: 2500 }).then(() => true, () => false), at = (await rows()).find((r) => r.edit !== null), edit = at ? nameOf(at.key) : "NONE";
      if (ed) { osa('tell application "System Events" to keystroke "a" using command down'); osa(`tell application "System Events" to keystroke "${next}"`); } const typed = fmt(await rows()); await D.screen(tag, 1024); await upTo(4800); const still = fmt(await rows()), l = await log(); if (ed) await hw("key 36"); await sleep(1500);
      const now = titles(), changed = ids.filter((i) => now[i] !== before[i]).map((i) => `${was[i]} -> ${now[i]}`), ok = now[idOf(aim.key)] === next && changed.length === 1, d = l.p.filter((x) => x[1] === "pointerdown");
      out(`${L} RESULT ${tag}: sent to ${nameOf(s.open.key)}, double click on ${nameOf(aim.key)} (${who}) measured ${Math.round(d[0]?.[0] - l.e[0][0])} ms after a real Enter, ${Math.round(d[1]?.[0] - d[0]?.[0])} ms apart; editor on ${edit}; saved: ${changed.join(", ") || "nothing"}; ${ok ? "RIGHT" : "WRONG"}; sent row left Active at ${leftAt(l, s.open.key)} ms; open ${opened()}`);
      tell(l); out(`${L}   typed ${typed}`); out(`${L}   before save ${still}`); if (!ed) await hw("key 53"); }); };
    const single = (ms) => D.part(page, `click-${ms}-${++n}`, async () => { const s = await setup(); await enter(); await upTo(ms - 8); await hw(`down ${s.aim.p.join(" ")}`); await sleep(40); await hw(`up ${s.aim.p.join(" ")}`); await sleep(1300); const at = opened(); await D.screen(`click-${ms}-${n}`, 1024); await upTo(4000); const l = await log(), d = l.p.find((x) => x[1] === "pointerdown");
      out(`${L} RESULT click-${ms}: measured ${Math.round(d[0] - l.e[0][0])} ms after a real Enter, resting pointer aimed at ${nameOf(s.aim.key)}, opened ${at}, ${at === nameOf(s.aim.key) ? "RIGHT" : at === nameOf(s.open.key) ? "NOT SWITCHED" : "WRONG THREAD"}; sent row left Active at ${leftAt(l, s.open.key)} ms`); tell(l); });
    const second = (after) => D.part(page, `second-${after}-${++n}`, async () => { const s = await setup(); await enter(); await upTo(1200); await page.keyboard.insertText("LONG and also this"); await sleep(80); await enter(); let at = null; if (after) { await upTo(after - 8, 1); await hw(`down ${s.aim.p.join(" ")}`); await sleep(40); await hw(`up ${s.aim.p.join(" ")}`); await sleep(1300); at = opened(); await D.screen(`second-${after}-${n}`, 1024); } await upTo(4500, 1);
      const l = await log(), d = l.p.find((x) => x[1] === "pointerdown"); out(`${L} RESULT second send ${after ? "with click" : "no click"}: ${l.e.length} real Enters ${l.e.map((x) => x[1])}, second ${Math.round(l.e[1][0] - l.e[0][0])} ms after the first; row left Active ${leftAt(l, s.open.key)} ms after the first, ${leftAt(l, s.open.key, 1)} ms after the second${after ? `; click ${Math.round(d[0] - l.e[1][0])} ms after the second aimed at ${nameOf(s.aim.key)}, opened ${at}, ${at === nameOf(s.aim.key) ? "RIGHT" : at === nameOf(s.open.key) ? "NOT SWITCHED" : "WRONG THREAD"}` : ""}`); tell(l, 1); });
    for (const gap of [120, 200, 300]) await dbl("below", 900, gap);
    for (const gap of [120, 200, 300]) await dbl("sent", 1950, gap);
    for (const gap of [120, 200, 300]) await dbl("below", 1950, gap);
    await single(900); await single(1700); await second(1500); await second(0);
    for (const gap of [120, 200, 300]) await dbl("below", 600, gap);
    for (const gap of [200, 300]) await dbl("sent", 2050, gap);
    await dbl("sent", 900, 200); await single(700); await second(1500);
  } catch (e) { out(`${L} STOPPED ${String(e.stack ?? e).slice(0, 1200)}`); await D.screen("stopped", 1024); } finally { m.kill(); await a?.close(); out(`${L} done`); }
}, 2_400_000);

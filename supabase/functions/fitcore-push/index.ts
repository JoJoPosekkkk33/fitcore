// FITCORE: envia os lembretes por notificação (web push) para iPhone e navegadores.
// Chamada a cada 5 minutos pelo pg_cron (cabeçalho x-cron-key) ou pelo app, para o teste (token do usuário).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

let ready: Promise<{ cron: string }> | null = null;
function init() {
  if (!ready) ready = (async () => {
    const { data, error } = await sb.rpc("fitcore_push_secrets");
    if (error || !data) throw new Error("segredos indisponíveis");
    webpush.setVapidDetails("https://fitcore-oficial.github.io/fitcore/", data.fitcore_vapid_public, data.fitcore_vapid_private);
    return { cron: data.fitcore_cron_key };
  })();
  return ready;
}

type Sub = { endpoint: string; user_id: string; p256dh: string; auth: string; tz: string; cfg: Record<string, unknown> };
type Msg = { title: string; body: string; page: string; tag: string };

const toMin = (v: unknown) => { const [h, m] = String(v || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const WD: Record<string, number> = { Sun: 1, Mon: 2, Tue: 3, Wed: 4, Thu: 5, Fri: 6, Sat: 7 };

function localNow(at: Date, tz: string) {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(at); }
  catch { parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour12: false, hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(at); }
  const g = (t: string) => parts.find(p => p.type === t)?.value || "0";
  return { min: (+g("hour") % 24) * 60 + +g("minute"), wd: WD[g("weekday")] || 1 };
}

// Lembretes cujo horário caiu nos últimos 5 minutos (janela do agendador).
function dueMessages(cfg: Record<string, any>, min: number, wd: number): Msg[] {
  const inWin = (t: number) => { const d = (min - t + 1440) % 1440; return d >= 0 && d < 5; };
  const out: Msg[] = [];
  if (cfg.water) {
    const every = Math.max(30, +cfg.waterEvery || 120), end = toMin(cfg.waterTo);
    const msgs = ["Hora de um copo de água 💧", "Bora hidratar? Um copo agora ajuda a bater a meta.", "Pausa rápida: beba água e registre no FITCORE.", "Seu corpo agradece: um copo de água agora."];
    for (let t = toMin(cfg.waterFrom), i = 0; t <= end && i < 20; t += every, i++) if (inWin(t)) out.push({ title: "Beber água", body: msgs[i % msgs.length], page: "hidratacao", tag: "agua" });
  }
  ([["breakfast", "Café da manhã", "Comece o dia bem: registre seu café da manhã."], ["lunch", "Almoço", "Hora do almoço! Não esqueça de registrar a refeição."], ["snack", "Lanche da tarde", "Um lanche com proteína ajuda a bater a meta do dia."], ["dinner", "Jantar", "Hora do jantar. Confira quanto falta das suas metas."]] as const)
    .forEach(([k, title, body]) => { if (cfg[k] && inWin(toMin(cfg[k + "T"]))) out.push({ title, body, page: "alimentacao", tag: k }); });
  if (cfg.workout && Array.isArray(cfg.days) && cfg.days.map(Number).includes(wd) && inWin(toMin(cfg.workoutT)))
    out.push({ title: "Hora do treino 🏋️", body: pick(["Bora treinar! Abra sua ficha e registre as séries.", "O treino de hoje te espera. Consistência é tudo.", "Hora de evoluir: vamos para o treino?"]), page: "treinos", tag: "treino" });
  if (cfg.bed && inWin(toMin(cfg.bedT))) out.push({ title: "Hora de desacelerar 😴", body: "Dormir bem faz parte do treino. Que tal ir se preparando para dormir?", page: "sono", tag: "sono" });
  if (cfg.morning && inWin(toMin(cfg.morningT))) out.push({ title: "Bom dia! ☀️", body: "Como foi sua noite? Faça o check-in de sono no FITCORE.", page: "painel", tag: "bomdia" });
  return out;
}

async function send(s: Sub, m: Msg) {
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(m), { TTL: 1800, urgency: "normal" });
    return true;
  } catch (e: any) {
    if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb.from("fitcore_push").delete().eq("endpoint", s.endpoint);
    return false;
  }
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let keys; try { keys = await init(); } catch { return json({ error: "config" }, 500); }

  // Teste pedido pelo app: manda uma notificação agora para os aparelhos da própria pessoa.
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (req.headers.get("x-cron-key") !== keys.cron) {
    const { data: u } = token ? await sb.auth.getUser(token) : { data: null };
    if (!u || !u.user) return json({ error: "não autorizado" }, 401);
    const { data: subs } = await sb.from("fitcore_push").select("*").eq("user_id", u.user.id);
    let ok = 0;
    for (const s of (subs || []) as Sub[]) if (await send(s, { title: "FITCORE", body: "Tudo certo! É assim que seus lembretes vão aparecer. 💪", page: "painel", tag: "teste" })) ok++;
    return json({ enviados: ok, aparelhos: (subs || []).length });
  }

  // Rodada do agendador.
  const at = new Date(Math.floor(Date.now() / 60000) * 60000);
  const { data: subs, error } = await sb.from("fitcore_push").select("*");
  if (error) return json({ error: error.message }, 500);
  let sent = 0;
  await Promise.all(((subs || []) as Sub[]).map(async s => {
    const { min, wd } = localNow(at, s.tz);
    for (const m of dueMessages(s.cfg || {}, min, wd)) if (await send(s, m)) sent++;
  }));
  return json({ aparelhos: (subs || []).length, enviados: sent });
});

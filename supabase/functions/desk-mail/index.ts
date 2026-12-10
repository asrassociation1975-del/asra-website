// ASRA Board Desk mail and access function.
// Sends mail from the ASRA Gmail account and manages the board list.
// Secrets needed: GMAIL_USER, GMAIL_APP_PASSWORD, SITE_URL (the website address, no slash at the end).
// Deploy with: supabase functions deploy desk-mail --no-verify-jwt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";
import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const GMAIL_USER = Deno.env.get("GMAIL_USER")!;
const GMAIL_PASS = (Deno.env.get("GMAIL_APP_PASSWORD") || "").replace(/\s+/g, "");
const SITE = (Deno.env.get("SITE_URL") || "").replace(/\/$/, "");

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const admin = createClient(SB_URL, SB_SERVICE, { auth: { persistSession: false } });

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Att = { filename: string; content: string; encoding: "base64" };
async function sendMail(opts: { to: string[]; cc?: string[]; bcc?: string[]; subject: string; html: string; attachments?: Att[] }) {
  const client = new SMTPClient({
    connection: { hostname: "smtp.gmail.com", port: 465, tls: true, auth: { username: GMAIL_USER, password: GMAIL_PASS } },
  });
  try {
    await client.send({
      from: `American Special Risks Association <${GMAIL_USER}>`,
      to: opts.to, cc: opts.cc?.length ? opts.cc : undefined, bcc: opts.bcc?.length ? opts.bcc : undefined,
      subject: opts.subject, content: "Please view this message in an email program that shows HTML.", html: opts.html,
      attachments: opts.attachments?.length ? opts.attachments : undefined,
    });
  } finally { await client.close(); }
}

async function caller(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const u = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data } = await u.auth.getUser();
  const email = data?.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: m } = await admin.from("board_members").select("*").ilike("email", email).maybeSingle();
  if (!m || m.status === "paused") return null;
  return m as { email: string; role: string; status: string; can_email: boolean };
}

function memberHtml(name: string, link: string) {
  const hi = name ? `Hi ${name},` : "Hello,";
  return `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#132639"><p>${hi}</p><p>You have been invited to join the American Special Risks Association Member Collaboration Forum and the member resources on our website. Use the button below to choose your password. Your username is this email address. After you choose your password you will be asked to set up your member profile, and after that you can sign in any time with your email and password.</p><p><a href="${link}" style="background:#0b78bd;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Choose my password</a></p><p>If the button does not work, copy this link into your browser:<br>${link}</p><p>American Special Risks Association</p></div>`;
}

const esc = (x: unknown) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as Record<string, string>)[c]);
const ASRA_INBOX = "ASRAssociation@Outlook.com";
const clip = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);

async function inviteMember(email: string, nm: string) {
  const redirectTo = `${SITE}/signin/`;
  let r = await admin.auth.admin.generateLink({ type: "invite", email, options: { redirectTo, data: nm ? { full_name: nm } : {} } } as any);
  if (r.error) r = await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } } as any);
  if (r.error) throw new Error(r.error.message);
  const link = (r.data as any).properties.action_link as string;
  await sendMail({ to: [email], subject: "You are invited to the ASRA Member Collaboration Forum", html: memberHtml(nm, link) });
}

function appRows(r: any) {
  const row = (k: string, v: string) => v ? `<tr><td style="padding:3px 14px 3px 0;color:#5b6b79;vertical-align:top">${k}</td><td style="padding:3px 0">${esc(v)}</td></tr>` : "";
  return `<table style="border-collapse:collapse;font-size:11pt">${row("Name", r.name)}${row("Email", r.email)}${row("Company", r.company)}${row("Title", r.title)}${row("Role", r.role_type)}${row("Lines of business", r.lines)}${row("Cities", r.cities)}${row("Note", r.note)}</table>`;
}

function inviteHtml(name: string, link: string, kind: "invite" | "reset") {
  const hi = name ? `Hi ${name},` : "Hello,";
  const body = kind === "invite"
    ? "You have been invited to the American Special Risks Association board desk. Use the button below to choose your password. After that you can sign in any time at the board desk page."
    : "Use the button below to choose a new password for the ASRA board desk.";
  return `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#132639"><p>${hi}</p><p>${body}</p><p><a href="${link}" style="background:#0b78bd;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Choose my password</a></p><p>If the button does not work, copy this address into your browser:<br>${link}</p><p>This link works once. If you did not expect this email, you can ignore it.</p><p>Jamie Landsman<br>Treasurer / ASRA<br>973-327-0212</p></div>`;
}

async function linkFor(email: string, prefer: "invite" | "recovery") {
  const redirectTo = `${SITE}/board-desk/`;
  let r = await admin.auth.admin.generateLink({ type: prefer, email, options: { redirectTo } } as any);
  if (r.error && prefer === "invite") r = await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } } as any);
  if (r.error) throw new Error(r.error.message);
  return (r.data as any).properties.action_link as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json();
    const action = String(b.action || "");

    if (action === "reset") {
      const email = String(b.email || "").trim().toLowerCase();
      if (EMAIL_RE.test(email)) {
        const { data: m } = await admin.from("board_members").select("*").ilike("email", email).maybeSingle();
        if (m && m.status !== "paused") {
          const link = await linkFor(email, "recovery");
          await sendMail({ to: [email], subject: "ASRA board desk: choose a new password", html: inviteHtml(m.name || "", link, "reset") });
        }
      }
      return json({ ok: true });
    }

    if (action === "joinsubmit") {
      if (b.hp) return json({ ok: true });
      const email = clip(b.email, 200).toLowerCase(), name = clip(b.name, 120), company = clip(b.company, 160);
      if (!name || !company || !EMAIL_RE.test(email)) return json({ error: "Please fill in your name, email and company." }, 400);
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { count } = await admin.from("join_requests").select("id", { count: "exact", head: true }).ilike("email", email).gte("created_at", since);
      if ((count || 0) >= 3) return json({ ok: true });
      const token = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "");
      const rec = { token, name, email, company, title: clip(b.title, 120), role_type: clip(b.type, 120), lines: clip(b.lines, 200), cities: clip(b.cities, 200), note: clip(b.note, 2000) };
      const ins = await admin.from("join_requests").insert(rec);
      if (ins.error) throw new Error(ins.error.message);
      const ap = `${SITE}/approve/?t=${token}`;
      await sendMail({ to: [ASRA_INBOX], subject: `Membership application: ${name}, ${company}`, html:
        `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#132639"><p>A new membership application came in through the website.</p>${appRows(rec)}<p style="margin-top:18px"><a href="${ap}" style="background:#1a7a3d;color:#fff;padding:11px 20px;border-radius:6px;text-decoration:none;display:inline-block;font-weight:bold">Approve this application</a> &nbsp; <a href="${ap}&a=decline" style="color:#9b2c2c">Decline</a></p><p style="color:#5b6b79;font-size:10pt">The link opens a page that shows these details and asks you to confirm. Approving emails ${esc(name)} an invitation to choose a password. Anyone with access to this inbox can use the link, and it works once.</p></div>` });
      await sendMail({ to: [email], subject: "We received your ASRA membership application", html:
        `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#132639"><p>Hi ${esc(name)},</p><p>Thank you for applying to join the American Special Risks Association. We received your application and the board will review it. You will receive another email from us once it has been reviewed.</p><p>If you have questions in the meantime, reply to this email.</p><p>American Special Risks Association</p></div>` });
      return json({ ok: true });
    }
    if (action === "joinview" || action === "joindecide") {
      const token = clip(b.token, 100);
      const { data: r } = token ? await admin.from("join_requests").select("*").eq("token", token).maybeSingle() : { data: null };
      if (!r) return json({ error: "This link is not valid." }, 404);
      const info = { name: r.name, email: r.email, company: r.company, title: r.title, role_type: r.role_type, lines: r.lines, cities: r.cities, note: r.note, status: r.status };
      if (action === "joinview") return json({ ok: true, request: info });
      if (r.status !== "pending") return json({ ok: true, request: info, already: true });
      const decision = b.decision === "approve" ? "approve" : "decline";
      if (decision === "approve") await inviteMember(r.email, r.name);
      const status = decision === "approve" ? "approved" : "declined";
      await admin.from("join_requests").update({ status, decided_at: new Date().toISOString() }).eq("id", r.id);
      return json({ ok: true, request: { ...info, status } });
    }

    const me = await caller(req);
    if (!me) return json({ error: "Please sign in again." }, 401);
    if (action === "send" && me.role !== "admin" && !me.can_email) return json({ error: "You have not been given permission to send email from this account." }, 403);
    if (action !== "send" && me.role !== "admin") return json({ error: "Only the Master Admin can do that." }, 403);

    if (action === "send") {
      const clean = (a: unknown) => (Array.isArray(a) ? a : []).map((x) => String(x).trim()).filter(Boolean);
      const to = clean(b.to), cc = clean(b.cc), bcc = clean(b.bcc);
      const bad = [...to, ...cc, ...bcc].find((x) => !EMAIL_RE.test(x));
      if (bad) return json({ error: `That address looks wrong: ${bad}` }, 400);
      if (!to.length && !bcc.length) return json({ error: "Add a recipient first." }, 400);
      if (!b.subject || !b.html) return json({ error: "A subject and message are needed." }, 400);
      // Attachments come from the private File Room bucket. The sender must be able to open the folder each file is in.
      const atts: Att[] = [];
      let total = 0;
      for (const a of (Array.isArray(b.attachments) ? b.attachments : []).slice(0, 25)) {
        const path = String(a?.path || "");
        const { data: doc } = await admin.from("fr_docs").select("folder_id,file_name,file_size,storage_path").eq("storage_path", path).maybeSingle();
        if (!doc) return json({ error: "One of the files could not be found." }, 404);
        const { data: f } = await admin.from("fr_folders").select("restricted").eq("id", doc.folder_id).maybeSingle();
        if (f?.restricted && me.role !== "admin") {
          const { data: acc } = await admin.from("fr_folder_access").select("email").eq("folder_id", doc.folder_id).ilike("email", me.email).maybeSingle();
          if (!acc) return json({ error: "You do not have access to one of those files." }, 403);
        }
        total += Number(doc.file_size || 0);
        if (total > 18 * 1024 * 1024) return json({ error: "Those files add up to more than 18 MB, which Gmail may refuse. Send them as links instead." }, 400);
        const dl = await admin.storage.from("fileroom").download(path);
        if (dl.error || !dl.data) return json({ error: "A file could not be read from storage." }, 500);
        atts.push({ filename: doc.file_name || "file", content: encodeBase64(new Uint8Array(await dl.data.arrayBuffer())), encoding: "base64" });
      }
      await sendMail({ to: to.length ? to : [GMAIL_USER], cc, bcc, subject: String(b.subject), html: String(b.html), attachments: atts });
      return json({ ok: true });
    }

    if (action === "list") {
      const { data, error } = await admin.from("board_members").select("email,role,name,status,invited_at,can_email");
      if (error) throw new Error(error.message);
      const users = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const seen = new Set((users.data?.users || []).filter((u: any) => u.last_sign_in_at).map((u: any) => (u.email || "").toLowerCase()));
      const members = (data || []).map((m: any) => (m.status === "invited" && seen.has(m.email.toLowerCase()) ? { ...m, status: "active" } : m));
      for (const m of members) if (m.status === "active" && (data || []).find((d: any) => d.email === m.email)?.status === "invited") await admin.from("board_members").update({ status: "active" }).eq("email", m.email);
      return json({ members });
    }

    if (action === "memberstatus") {
      const accounts: string[] = [], pending: string[] = [];
      const banned: Record<string, string> = {}, lastIn: Record<string, string> = {}, idEm: Record<string, string> = {};
      for (let page = 1; page <= 10; page++) {
        const ul = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        const list = (ul.data?.users || []) as any[];
        for (const x of list) { const em = String(x.email || "").toLowerCase(); if (em) { idEm[x.id] = em; (x.last_sign_in_at ? accounts : pending).push(em); if (x.last_sign_in_at) lastIn[em] = x.last_sign_in_at; if (x.banned_until && new Date(x.banned_until).getTime() > Date.now()) banned[em] = x.banned_until; } }
        if (list.length < 1000) break;
      }
      const profiles: any[] = [];
      const pr = await admin.from("member_profiles").select("user_id,display_name,company,role_title");
      for (const r of (pr.data || []) as any[]) { const em = idEm[r.user_id]; if (em && String(r.display_name || "").trim()) profiles.push({ email: em, name: r.display_name, company: r.company || "", title: r.role_title || "" }); }
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { count } = await admin.from("desk_docs").select("id", { count: "exact", head: true }).eq("collection", "memberInvites").gte("updated_at", since);
      return json({ ok: true, accounts, pending, banned, lastIn, profiles, sentLast24h: count || 0 });
    }

    const email = String(b.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return json({ error: "Type a valid email address." }, 400);

    if (action === "membersuspend" || action === "memberreinstate" || action === "memberterminate") {
      if (email === me.email.toLowerCase()) return json({ error: "You cannot change your own access." }, 400);
      let uid = "";
      for (let page = 1; page <= 10 && !uid; page++) {
        const ul = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        const list = (ul.data?.users || []) as any[];
        const f = list.find((x) => String(x.email || "").toLowerCase() === email);
        if (f) uid = f.id;
        if (list.length < 1000) break;
      }
      if (!uid) return json({ error: "That person does not have an account yet." }, 404);
      let dur = "none";
      if (action === "membersuspend") {
        const hrs = Math.round(Number(b.days) * 24);
        if (!(hrs >= 24 && hrs <= 24 * 730)) return json({ error: "Choose between 1 and 730 days." }, 400);
        dur = hrs + "h";
      }
      if (action === "memberterminate") dur = "876000h";
      const r = await admin.auth.admin.updateUserById(uid, { ban_duration: dur } as any);
      if (r.error) throw new Error(r.error.message);
      await admin.from("desk_docs").upsert({ collection: "memberAccess", id: email + "|" + Date.now(), data: { email, action, days: action === "membersuspend" ? Number(b.days) : null, by: me.email, at: new Date().toISOString() }, updated_at: new Date().toISOString() }, { onConflict: "collection,id" });
      return json({ ok: true });
    }
    if (action === "memberinvite") {
      const nm = String(b.name || "").trim();
      await inviteMember(email, nm);
      await admin.from("desk_docs").upsert({ collection: "memberInvites", id: email, data: { email, name: nm, sentAt: new Date().toISOString(), by: me.email, bulk: !!b.bulk }, updated_at: new Date().toISOString() }, { onConflict: "collection,id" });
      return json({ ok: true });
    }
    if (action === "invite" || action === "resend") {
      if (action === "invite") {
        const { error } = await admin.from("board_members").upsert(
          { email, role: "viewer", name: String(b.name || "").trim() || null, status: "invited" },
          { onConflict: "email", ignoreDuplicates: true });
        if (error) throw new Error(error.message);
      }
      const { data: m } = await admin.from("board_members").select("*").ilike("email", email).maybeSingle();
      if (!m) return json({ error: "That email is not on the list." }, 404);
      const link = await linkFor(email, "invite");
      await sendMail({ to: [email], subject: "You are invited to the ASRA board desk", html: inviteHtml(m.name || "", link, "invite") });
      return json({ ok: true });
    }
    if (email === me.email.toLowerCase()) return json({ error: "You cannot change your own access." }, 400);
    if (action === "pause" || action === "resume") {
      const { error } = await admin.from("board_members").update({ status: action === "pause" ? "paused" : "active" }).ilike("email", email);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }
    if (action === "canemail" || action === "noemail") {
      const { error } = await admin.from("board_members").update({ can_email: action === "canemail" }).ilike("email", email);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }
    if (action === "remove") {
      const { error } = await admin.from("board_members").delete().ilike("email", email);
      if (error) throw new Error(error.message);
      return json({ ok: true });
    }
    return json({ error: "Unknown request." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message || "Something went wrong." }, 500);
  }
});

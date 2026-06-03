/* eslint-disable */
import { useState, useEffect, useMemo } from "react";

/* ─────────────────────────────────────────
   🔧 SUPABASE CONFIG — replace these two values
   after following the setup guide
──────────────────────────────────────────*/
const SUPABASE_URL = "https://vgjfpjfsutgltxamjhbi.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnamZwamZzdXRnbHR4YW1qaGJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0OTI2OTQsImV4cCI6MjA5NjA2ODY5NH0.6S2Fj3tJOetUf3yJkC26s-DZ9DqW9BKL441XaVw-TOQ";

/* ── Supabase REST helper (no SDK needed) ── */
const sb = {
  headers: () => ({
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    Prefer: "return=representation",
  }),
  url: (table, query = "") => `${SUPABASE_URL}/rest/v1/${table}${query}`,

  async getAll() {
    const r = await fetch(sb.url("applications", "?order=applied_date.desc"), { headers: sb.headers() });
    return r.json();
  },
  async insert(app) {
    const r = await fetch(sb.url("applications"), {
      method: "POST", headers: sb.headers(),
      body: JSON.stringify(toRow(app)),
    });
    const rows = await r.json();
    return Array.isArray(rows) ? fromRow(rows[0]) : null;
  },
  async update(id, app) {
    const r = await fetch(sb.url("applications", `?id=eq.${id}`), {
      method: "PATCH", headers: sb.headers(),
      body: JSON.stringify(toRow(app)),
    });
    const rows = await r.json();
    return Array.isArray(rows) ? fromRow(rows[0]) : null;
  },
  async remove(id) {
    await fetch(sb.url("applications", `?id=eq.${id}`), {
      method: "DELETE", headers: sb.headers(),
    });
  },
};

/* map app obj ↔ DB row */
const toRow = (a) => ({
  company: a.company, role: a.role, source: a.source, status: a.status,
  applied_date: a.applied || null, interview_date: a.interview || null,
  salary: a.salary, location: a.location, notes: a.notes,
  tags: typeof a.tags === "string" ? a.tags : (a.tags || []).join(", "),
});
const fromRow = (r) => r ? ({
  id: r.id, company: r.company, role: r.role, source: r.source, status: r.status,
  applied: r.applied_date || "", interview: r.interview_date || "",
  salary: r.salary || "", location: r.location || "", notes: r.notes || "",
  tags: r.tags || "",
}) : null;

const isConfigured = () => SUPABASE_URL !== "YOUR_SUPABASE_URL" && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";

/* ── Google Fonts ── */
const FONT_LINK = "https://fonts.googleapis.com/css2?family=Cabinet+Grotesk:wght@400;500;700;800;900&family=Instrument+Mono:wght@300;400&display=swap";

const C = {
  bg: "#07080d", panel: "#0f1018", card: "#13151f",
  border: "#1e2133", border2: "#262a40",
  accent: "#4f8cff", teal: "#00d4aa", amber: "#ffb547",
  rose: "#ff5577", violet: "#a78bfa",
  text: "#e2e4f0", sub: "#8890aa", muted: "#4a5068",
  head: "'Cabinet Grotesk', sans-serif",
  mono: "'Instrument Mono', monospace",
};

const STATUS = {
  Applied:   { color: C.accent, bg: "#4f8cff22", icon: "📤" },
  Screening: { color: C.violet, bg: "#a78bfa22", icon: "🔍" },
  Interview: { color: C.teal,   bg: "#00d4aa22", icon: "🎙️" },
  Offer:     { color: C.amber,  bg: "#ffb54722", icon: "🏆" },
  Rejected:  { color: C.rose,   bg: "#ff557722", icon: "✖"  },
  Ghosted:   { color: C.muted,  bg: "#4a506822", icon: "👻" },
};

const SOURCE_ICONS = {
  Gmail: "✉️", LinkedIn: "💼", Naukri: "🔶", Website: "🌐", Manual: "✏️",
};

const today = () => new Date().toISOString().split("T")[0];
const fmt   = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }) : "—";
const daysAgo   = (d) => Math.floor((Date.now() - new Date(d)) / 86400000);
const daysUntil = (d) => Math.ceil((new Date(d) - Date.now()) / 86400000);

/* ── localStorage fallback (used when Supabase not configured) ── */
function useLocalApps() {
  const [apps, setApps] = useState(() => {
    try { return JSON.parse(localStorage.getItem("jd_apps_v3") || "[]"); } catch { return []; }
  });
  const save = (a) => { setApps(a); localStorage.setItem("jd_apps_v3", JSON.stringify(a)); };
  return [apps, save];
}

/* ── MiniBar ── */
function MiniBar({ pct, color }) {
  return (
    <div style={{ height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
    </div>
  );
}

/* ── Donut ── */
function Donut({ data, size = 110 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let offset = 0;
  const r = 40, cx = size / 2, cy = size / 2, stroke = 12, circ = 2 * Math.PI * r;
  const slices = data.map((d) => {
    const dash = (d.value / total) * circ;
    const s = { ...d, dash, gap: circ - dash, offset };
    offset += dash; return s;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.border} strokeWidth={stroke} />
      {slices.filter(s => s.value > 0).map((s, i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={stroke}
          strokeDasharray={`${s.dash} ${s.gap}`} strokeDashoffset={-s.offset}
          transform={`rotate(-90 ${cx} ${cy})`} style={{ transition: "stroke-dasharray 0.5s" }} />
      ))}
      <text x={cx} y={cy - 5} textAnchor="middle" fill={C.text} fontSize={18} fontFamily={C.head} fontWeight={800}>{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill={C.sub} fontSize={9} fontFamily={C.mono}>TOTAL</text>
    </svg>
  );
}

/* ── Setup Banner ── */
function SetupBanner() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background: "#ffb54715", border: `1px solid ${C.amber}44`, borderRadius: 10, padding: "12px 16px", marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 18 }}>⚠️</span>
          <div>
            <div style={{ fontFamily: C.head, fontWeight: 700, fontSize: 13, color: C.amber }}>Supabase not connected — data saved locally only</div>
            <div style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>Connect Supabase to sync data across all devices</div>
          </div>
        </div>
        <button onClick={() => setOpen(!open)} style={{ background: C.amber, border: "none", borderRadius: 7, color: "#000", padding: "6px 14px", fontFamily: C.head, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>
          {open ? "Hide Guide" : "Setup Guide"}
        </button>
      </div>
      {open && (
        <div style={{ marginTop: 16, background: C.card, borderRadius: 8, padding: 16, fontFamily: C.mono, fontSize: 12, lineHeight: 1.9 }}>
          <div style={{ color: C.teal, fontWeight: 600, marginBottom: 8 }}>📋 5-minute Supabase Setup</div>
          {[
            ["1", "Go to", "supabase.com", "https://supabase.com", "→ New Project → free tier"],
            ["2", "In SQL Editor, run the schema below", "", "", ""],
            ["3", "Go to Project Settings → API", "", "", ""],
            ["4", 'Copy "Project URL" and "anon public" key', "", "", ""],
            ["5", "Paste them into job_dashboard.jsx top (SUPABASE_URL, SUPABASE_ANON_KEY)", "", "", ""],
          ].map(([n, t, link, href, rest]) => (
            <div key={n} style={{ marginBottom: 4, display: "flex", gap: 10 }}>
              <span style={{ color: C.accent, minWidth: 16 }}>{n}.</span>
              <span style={{ color: C.sub }}>{t} {link && <a href={href} target="_blank" rel="noreferrer" style={{ color: C.accent }}>{link}</a>} {rest}</span>
            </div>
          ))}
          <div style={{ marginTop: 12, background: C.panel, borderRadius: 6, padding: 12, color: C.teal, fontSize: 11 }}>
{`-- Run this in Supabase SQL Editor:
create table applications (
  id uuid default gen_random_uuid() primary key,
  company text not null,
  role text,
  source text default 'Manual',
  status text default 'Applied',
  applied_date date,
  interview_date date,
  salary text,
  location text,
  notes text,
  tags text,
  created_at timestamptz default now()
);
alter table applications enable row level security;
create policy "public access" on applications for all using (true);`}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Add/Edit Modal ── */
function Modal({ app, onClose, onSave, saving }) {
  const blank = { company: "", role: "", source: "Manual", status: "Applied", applied: today(), interview: "", salary: "", location: "", notes: "", tags: "" };
  const [form, setForm] = useState(app?.id ? app : blank);
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const inp = { background: C.card, border: `1px solid ${C.border2}`, color: C.text, padding: "8px 11px", borderRadius: 7, fontFamily: C.mono, fontSize: 12, width: "100%", outline: "none" };
  const lbl = { color: C.sub, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 4, display: "block", fontFamily: C.mono };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000b", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.panel, border: `1px solid ${C.border2}`, borderRadius: 14, padding: 24, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ fontFamily: C.head, fontWeight: 800, fontSize: 18, marginBottom: 20 }}>{app?.id ? "✏️ Edit Application" : "➕ Add Application"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[["company","Company Name"],["role","Role / Position"]].map(([k,l]) => (
            <div key={k}><label style={lbl}>{l}</label><input style={inp} value={form[k]} onChange={f(k)} placeholder={l} /></div>
          ))}
          <div><label style={lbl}>Source</label>
            <select style={inp} value={form.source} onChange={f("source")}>
              {Object.keys(SOURCE_ICONS).map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div><label style={lbl}>Status</label>
            <select style={inp} value={form.status} onChange={f("status")}>
              {Object.keys(STATUS).map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div><label style={lbl}>Applied Date</label><input type="date" style={inp} value={form.applied} onChange={f("applied")} /></div>
          <div><label style={lbl}>Interview Date</label><input type="date" style={inp} value={form.interview} onChange={f("interview")} /></div>
          <div><label style={lbl}>Expected Salary</label><input style={inp} value={form.salary} onChange={f("salary")} placeholder="e.g. 25 LPA" /></div>
          <div><label style={lbl}>Location</label><input style={inp} value={form.location} onChange={f("location")} placeholder="Remote / Bangalore" /></div>
        </div>
        <div style={{ marginTop: 12 }}><label style={lbl}>Tags (comma separated)</label><input style={inp} value={form.tags} onChange={f("tags")} placeholder="React, Node.js, TypeScript" /></div>
        <div style={{ marginTop: 12 }}><label style={lbl}>Notes</label>
          <textarea style={{ ...inp, minHeight: 70, resize: "vertical" }} value={form.notes} onChange={f("notes")} placeholder="Any notes about this application..." />
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={() => onSave(form)} disabled={saving || !form.company} style={{ flex: 1, padding: "11px", background: C.accent, border: "none", borderRadius: 8, color: "#fff", fontFamily: C.head, fontWeight: 700, fontSize: 13, cursor: "pointer", opacity: saving || !form.company ? 0.6 : 1 }}>
            {saving ? "Saving…" : app?.id ? "Save Changes" : "Add Application"}
          </button>
          <button onClick={onClose} style={{ padding: "11px 16px", background: C.card, border: `1px solid ${C.border2}`, borderRadius: 8, color: C.sub, fontFamily: C.mono, fontSize: 12, cursor: "pointer" }}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/* ── Gmail Parser Modal ── */
function GmailParser({ onAdd, onClose }) {
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState(null);
  const [loading, setLoading] = useState(false);
  const parse = async () => {
    if (!raw.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 500,
          messages: [{ role: "user", content: `Extract job application info from this email. Return ONLY JSON with keys: company, role, status (Applied/Screening/Interview/Offer/Rejected), applied (YYYY-MM-DD), interview (YYYY-MM-DD or ""), salary ("" if unknown), location ("" if unknown), notes (1 sentence). If not a job email: {"error":"not a job email"}.\n\nEMAIL:\n${raw}` }],
        }),
      });
      const data = await res.json();
      const obj = JSON.parse(data.content?.[0]?.text?.replace(/```json|```/g,"").trim() || "{}");
      if (obj.error) alert("Doesn't look like a job email. Try another.");
      else setParsed({ ...obj, source: "Gmail", tags: "" });
    } catch { alert("Parsing failed. Try again."); }
    setLoading(false);
  };
  const inp = { width: "100%", background: C.card, border: `1px solid ${C.border2}`, color: C.text, padding: "10px 12px", borderRadius: 8, fontFamily: C.mono, fontSize: 12, resize: "vertical", outline: "none" };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000b", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.panel, border: `1px solid ${C.border2}`, borderRadius: 14, padding: 24, width: "100%", maxWidth: 540 }}>
        <div style={{ fontFamily: C.head, fontWeight: 800, fontSize: 18, marginBottom: 6 }}>✉️ Parse Gmail Email</div>
        <div style={{ color: C.sub, fontSize: 12, fontFamily: C.mono, marginBottom: 14 }}>Paste any job email — Claude auto-extracts all details.</div>
        {!parsed ? (
          <>
            <textarea value={raw} onChange={e => setRaw(e.target.value)} style={{ ...inp, minHeight: 180 }}
              placeholder={"Paste the full email here...\n\nE.g: Subject: Interview Invitation — Senior Dev at Razorpay\nDear Rahul, We'd like to invite you for a technical interview on June 5th..."} />
            <button onClick={parse} disabled={loading} style={{ marginTop: 12, width: "100%", padding: "11px", background: C.accent, border: "none", borderRadius: 8, color: "#fff", fontFamily: C.head, fontWeight: 700, fontSize: 13, cursor: "pointer", opacity: loading ? 0.6 : 1 }}>
              {loading ? "⏳ Parsing with Claude…" : "⚡ Extract Details"}
            </button>
          </>
        ) : (
          <>
            <div style={{ background: C.card, border: `1px solid ${C.border2}`, borderRadius: 8, padding: 14, fontFamily: C.mono, fontSize: 12 }}>
              {Object.entries(parsed).filter(([k]) => k !== "tags").map(([k, v]) => (
                <div key={k} style={{ display: "flex", gap: 10, marginBottom: 6 }}>
                  <span style={{ color: C.sub, minWidth: 80, textTransform: "capitalize" }}>{k}:</span>
                  <span style={{ color: C.text }}>{v || "—"}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button onClick={() => { onAdd(parsed); onClose(); }} style={{ flex: 1, padding: "11px", background: C.teal, border: "none", borderRadius: 8, color: "#000", fontFamily: C.head, fontWeight: 700, fontSize: 13, cursor: "pointer" }}>✅ Add to Dashboard</button>
              <button onClick={() => setParsed(null)} style={{ padding: "11px 14px", background: C.card, border: `1px solid ${C.border2}`, borderRadius: 8, color: C.sub, fontFamily: C.mono, fontSize: 12, cursor: "pointer" }}>Re-parse</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════════ */
export default function JobDashboard() {
  const [apps, setAppsLocal] = useLocalApps();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState("dashboard");
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState({ status: "All", source: "All", search: "" });
  const [sort, setSort] = useState("applied_desc");
  const configured = isConfigured();

  /* load from Supabase on mount */
  useEffect(() => {
    if (!configured) return;
    setLoading(true);
    sb.getAll().then(rows => {
      if (Array.isArray(rows)) setAppsLocal(rows.map(fromRow).filter(Boolean));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  /* ── CRUD ── */
  const saveApp = async (form) => {
    setSaving(true);
    if (configured) {
      if (form.id) {
        const updated = await sb.update(form.id, form);
        if (updated) setAppsLocal(prev => prev.map(a => a.id === form.id ? updated : a));
      } else {
        const created = await sb.insert(form);
        if (created) setAppsLocal(prev => [created, ...prev]);
      }
    } else {
      const tags = typeof form.tags === "string" ? form.tags : (form.tags||[]).join(", ");
      if (form.id) {
        setAppsLocal(prev => prev.map(a => a.id === form.id ? { ...form, tags } : a));
      } else {
        setAppsLocal(prev => [{ ...form, tags, id: Date.now() }, ...prev]);
      }
    }
    setSaving(false);
    setModal(null);
  };

  const deleteApp = async (id) => {
    if (!window.confirm("Remove this application?")) return;
    if (configured) await sb.remove(id);
    setAppsLocal(prev => prev.filter(a => a.id !== id));
  };

  const updateStatus = async (id, status) => {
    setAppsLocal(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    if (configured) await sb.update(id, apps.find(a => a.id === id) || {});
  };

  /* ── computed ── */
  const statusCounts = useMemo(() => {
    const c = {}; Object.keys(STATUS).forEach(k => c[k] = 0);
    apps.forEach(a => { c[a.status] = (c[a.status]||0)+1; }); return c;
  }, [apps]);

  const sourceCounts = useMemo(() => {
    const c = {}; apps.forEach(a => { c[a.source] = (c[a.source]||0)+1; }); return c;
  }, [apps]);

  const responseRate = useMemo(() => {
    const responded = apps.filter(a => ["Screening","Interview","Offer","Rejected"].includes(a.status)).length;
    return apps.length ? Math.round((responded/apps.length)*100) : 0;
  }, [apps]);

  const upcomingInterviews = useMemo(() =>
    apps.filter(a => a.interview && daysUntil(a.interview) >= 0)
        .sort((a,b) => new Date(a.interview)-new Date(b.interview)).slice(0,4),
  [apps]);

  const filteredApps = useMemo(() => {
    let r = [...apps];
    if (filter.status !== "All") r = r.filter(a => a.status === filter.status);
    if (filter.source !== "All") r = r.filter(a => a.source === filter.source);
    if (filter.search) { const q = filter.search.toLowerCase(); r = r.filter(a => a.company.toLowerCase().includes(q)||a.role.toLowerCase().includes(q)); }
    if (sort === "applied_desc") r.sort((a,b) => new Date(b.applied)-new Date(a.applied));
    if (sort === "applied_asc")  r.sort((a,b) => new Date(a.applied)-new Date(b.applied));
    if (sort === "company") r.sort((a,b) => a.company.localeCompare(b.company));
    return r;
  }, [apps, filter, sort]);

  const pill = (color, bg) => ({ display:"inline-block", padding:"2px 9px", borderRadius:20, fontSize:10, fontFamily:C.mono, color, background:bg, border:`1px solid ${color}44` });
  const navBtn = (v) => ({ padding:"7px 16px", borderRadius:7, border:"none", cursor:"pointer", fontFamily:C.head, fontWeight:700, fontSize:12, background: view===v ? C.accent : "transparent", color: view===v ? "#fff" : C.sub, transition:"all 0.2s" });

  /* ── Empty state ── */
  const Empty = () => (
    <div style={{ textAlign:"center", padding:"60px 20px", color:C.muted }}>
      <div style={{ fontSize:48, marginBottom:16 }}>📭</div>
      <div style={{ fontFamily:C.head, fontWeight:700, fontSize:16, color:C.sub, marginBottom:8 }}>No applications yet</div>
      <div style={{ fontSize:12, marginBottom:20 }}>Add your first one using the button above, or paste a Gmail email to auto-import.</div>
      <button onClick={() => setModal("add")} style={{ padding:"10px 24px", background:C.accent, border:"none", borderRadius:8, color:"#fff", fontFamily:C.head, fontWeight:700, fontSize:13, cursor:"pointer" }}>
        + Add First Application
      </button>
    </div>
  );

  return (
    <div style={{ background:C.bg, color:C.text, minHeight:"100vh", fontFamily:C.mono }}>
      <link rel="stylesheet" href={FONT_LINK} />

      {/* Header */}
      <div style={{ borderBottom:`1px solid ${C.border}`, padding:"14px 24px", display:"flex", alignItems:"center", gap:16, flexWrap:"wrap" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, background:`linear-gradient(135deg,${C.accent},${C.violet})`, borderRadius:9, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>📋</div>
          <div>
            <div style={{ fontFamily:C.head, fontWeight:900, fontSize:17, letterSpacing:-0.3 }}>Job Pipeline</div>
            <div style={{ color:C.sub, fontSize:10 }}>
              {configured ? `☁️ Synced · ${apps.length} applications` : `💾 Local · ${apps.length} applications`}
            </div>
          </div>
        </div>

        <div style={{ display:"flex", gap:4, background:C.card, padding:4, borderRadius:9, border:`1px solid ${C.border}`, marginLeft:8 }}>
          {[["dashboard","📊 Dashboard"],["pipeline","🔄 Pipeline"],["list","📋 All Apps"]].map(([v,l]) => (
            <button key={v} style={navBtn(v)} onClick={() => setView(v)}>{l}</button>
          ))}
        </div>

        <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
          {loading && <div style={{ color:C.sub, fontSize:11, alignSelf:"center" }}>⏳ Loading…</div>}
          <button onClick={() => setModal("gmail")} style={{ padding:"8px 14px", background:C.card, border:`1px solid ${C.border2}`, borderRadius:8, color:C.sub, fontFamily:C.mono, fontSize:11, cursor:"pointer" }}>✉️ Parse Email</button>
          <button onClick={() => setModal("add")} style={{ padding:"8px 16px", background:C.accent, border:"none", borderRadius:8, color:"#fff", fontFamily:C.head, fontWeight:700, fontSize:12, cursor:"pointer" }}>+ Add Application</button>
        </div>
      </div>

      <div style={{ padding:"20px 24px" }}>
        {!configured && <SetupBanner />}

        {/* ══ DASHBOARD ══ */}
        {view === "dashboard" && (
          apps.length === 0 ? <Empty /> : <div>
            {/* Stat cards */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:10, marginBottom:20 }}>
              {[
                { label:"Total Applied", val:apps.length,            color:C.accent, icon:"📤" },
                { label:"Active",        val:statusCounts.Applied + statusCounts.Screening + statusCounts.Interview, color:C.teal, icon:"⚡" },
                { label:"Interviews",    val:statusCounts.Interview,  color:C.violet, icon:"🎙️" },
                { label:"Offers",        val:statusCounts.Offer,      color:C.amber,  icon:"🏆" },
                { label:"Response Rate", val:`${responseRate}%`,      color:responseRate>40?C.teal:C.amber, icon:"📈" },
              ].map(s => (
                <div key={s.label} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:10, padding:"14px 16px" }}>
                  <div style={{ fontSize:18, marginBottom:6 }}>{s.icon}</div>
                  <div style={{ fontFamily:C.head, fontWeight:800, fontSize:24, color:s.color }}>{s.val}</div>
                  <div style={{ color:C.sub, fontSize:10, marginTop:2 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:16 }}>
              {/* Status breakdown */}
              <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:18 }}>
                <div style={{ fontFamily:C.head, fontWeight:800, fontSize:14, marginBottom:16 }}>Status Breakdown</div>
                <div style={{ display:"flex", alignItems:"center", gap:20 }}>
                  <Donut size={110} data={Object.entries(STATUS).map(([k,s]) => ({ value:statusCounts[k]||0, color:s.color }))} />
                  <div style={{ flex:1 }}>
                    {Object.entries(STATUS).map(([k,s]) => (
                      <div key={k} style={{ marginBottom:8 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                          <span style={{ fontSize:11, color:C.sub }}>{s.icon} {k}</span>
                          <span style={{ fontSize:11, color:s.color, fontWeight:600 }}>{statusCounts[k]||0}</span>
                        </div>
                        <MiniBar pct={apps.length ? ((statusCounts[k]||0)/apps.length)*100 : 0} color={s.color} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Source breakdown */}
              <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:18 }}>
                <div style={{ fontFamily:C.head, fontWeight:800, fontSize:14, marginBottom:16 }}>Source Breakdown</div>
                {Object.entries(SOURCE_ICONS).map(([src,icon]) => {
                  const n = sourceCounts[src]||0;
                  return (
                    <div key={src} style={{ marginBottom:10 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                        <span style={{ fontSize:11, color:C.sub }}>{icon} {src}</span>
                        <span style={{ fontSize:11, color:C.text }}>{n}</span>
                      </div>
                      <MiniBar pct={apps.length ? (n/apps.length)*100 : 0} color={C.accent} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Upcoming interviews */}
            <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:18, marginBottom:16 }}>
              <div style={{ fontFamily:C.head, fontWeight:800, fontSize:14, marginBottom:14 }}>🗓️ Upcoming Interviews</div>
              {upcomingInterviews.length === 0
                ? <div style={{ color:C.muted, fontSize:12, textAlign:"center", padding:"12px 0" }}>No upcoming interviews scheduled</div>
                : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))", gap:10 }}>
                    {upcomingInterviews.map(a => {
                      const d = daysUntil(a.interview);
                      return (
                        <div key={a.id} style={{ background:C.panel, border:`1px solid ${d<=2?C.amber+"66":C.border}`, borderRadius:9, padding:14 }}>
                          <div style={{ fontFamily:C.head, fontWeight:700, fontSize:13 }}>{a.company}</div>
                          <div style={{ color:C.sub, fontSize:11, marginTop:2 }}>{a.role}</div>
                          <div style={{ marginTop:8, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                            <span style={{ color:C.teal, fontSize:11 }}>{fmt(a.interview)}</span>
                            <span style={pill(d<=2?C.amber:C.teal, d<=2?C.amber+"22":C.teal+"22")}>{d===0?"Today!":`in ${d}d`}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
              }
            </div>

            {/* Company overview */}
            <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:18 }}>
              <div style={{ fontFamily:C.head, fontWeight:800, fontSize:14, marginBottom:14 }}>🏢 Recent Applications</div>
              <div style={{ display:"grid", gap:8 }}>
                {apps.slice(0,6).map(a => {
                  const sc = STATUS[a.status];
                  return (
                    <div key={a.id} onClick={() => setModal(a)} style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 12px", background:C.panel, borderRadius:8, border:`1px solid ${C.border}`, cursor:"pointer" }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = sc.color}
                      onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
                      <div style={{ width:34, height:34, background:sc.bg, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>{sc.icon}</div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontFamily:C.head, fontWeight:700, fontSize:13 }}>{a.company}</div>
                        <div style={{ color:C.sub, fontSize:11, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{a.role}</div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={pill(sc.color, sc.bg)}>{a.status}</div>
                        <div style={{ color:C.muted, fontSize:10, marginTop:4 }}>{fmt(a.applied)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ══ PIPELINE ══ */}
        {view === "pipeline" && (
          apps.length === 0 ? <Empty /> :
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
            {Object.entries(STATUS).map(([status,sc]) => {
              const cols = apps.filter(a => a.status===status);
              return (
                <div key={status} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                    <div style={{ fontFamily:C.head, fontWeight:700, fontSize:13 }}>{sc.icon} {status}</div>
                    <span style={pill(sc.color, sc.bg)}>{cols.length}</span>
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    {cols.map(a => (
                      <div key={a.id} onClick={() => setModal(a)} style={{ background:C.panel, border:`1px solid ${C.border2}`, borderRadius:9, padding:12, cursor:"pointer", transition:"border-color 0.2s" }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = sc.color}
                        onMouseLeave={e => e.currentTarget.style.borderColor = C.border2}>
                        <div style={{ fontFamily:C.head, fontWeight:700, fontSize:12 }}>{a.company}</div>
                        <div style={{ color:C.sub, fontSize:11, marginTop:2 }}>{a.role}</div>
                        <div style={{ display:"flex", justifyContent:"space-between", marginTop:8, alignItems:"center" }}>
                          <span style={{ fontSize:10, color:C.muted }}>{SOURCE_ICONS[a.source]} {a.source}</span>
                          <span style={{ fontSize:10, color:C.muted }}>{daysAgo(a.applied)}d ago</span>
                        </div>
                        {a.interview && <div style={{ marginTop:6, fontSize:10, color:C.teal }}>🗓 {fmt(a.interview)}</div>}
                      </div>
                    ))}
                    {cols.length===0 && <div style={{ color:C.muted, fontSize:11, textAlign:"center", padding:"16px 0" }}>Empty</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ══ LIST ══ */}
        {view === "list" && (
          <div>
            <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap", alignItems:"center" }}>
              <input value={filter.search} onChange={e => setFilter(p=>({...p,search:e.target.value}))} placeholder="🔍 Search company or role…"
                style={{ background:C.card, border:`1px solid ${C.border2}`, color:C.text, padding:"8px 12px", borderRadius:8, fontFamily:C.mono, fontSize:12, outline:"none", flex:1, minWidth:160 }} />
              {[["status",["All",...Object.keys(STATUS)]],["source",["All",...Object.keys(SOURCE_ICONS)]]].map(([k,opts]) => (
                <select key={k} value={filter[k]} onChange={e => setFilter(p=>({...p,[k]:e.target.value}))}
                  style={{ background:C.card, border:`1px solid ${C.border2}`, color:C.text, padding:"8px 10px", borderRadius:8, fontFamily:C.mono, fontSize:12, outline:"none" }}>
                  {opts.map(o => <option key={o}>{o}</option>)}
                </select>
              ))}
              <select value={sort} onChange={e => setSort(e.target.value)}
                style={{ background:C.card, border:`1px solid ${C.border2}`, color:C.text, padding:"8px 10px", borderRadius:8, fontFamily:C.mono, fontSize:12, outline:"none" }}>
                <option value="applied_desc">Newest First</option>
                <option value="applied_asc">Oldest First</option>
                <option value="company">Company A–Z</option>
              </select>
            </div>

            {filteredApps.length === 0 ? <Empty /> :
              <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden" }}>
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr style={{ background:C.panel }}>
                      {["Company","Role","Source","Status","Applied","Interview","Salary","Actions"].map(h => (
                        <th key={h} style={{ padding:"10px 12px", textAlign:"left", color:C.muted, fontSize:10, textTransform:"uppercase", letterSpacing:"0.7px", fontFamily:C.mono, fontWeight:400, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApps.map((a,i) => {
                      const sc = STATUS[a.status];
                      return (
                        <tr key={a.id} style={{ borderBottom:`1px solid ${C.border}`, background: i%2===0?"transparent":C.panel+"88" }}
                          onMouseEnter={e => e.currentTarget.style.background = C.border+"44"}
                          onMouseLeave={e => e.currentTarget.style.background = i%2===0?"transparent":C.panel+"88"}>
                          <td style={{ padding:"10px 12px", fontFamily:C.head, fontWeight:700, fontSize:12 }}>{a.company}</td>
                          <td style={{ padding:"10px 12px", fontSize:11, color:C.sub, maxWidth:150, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{a.role}</td>
                          <td style={{ padding:"10px 12px", fontSize:12 }}>{SOURCE_ICONS[a.source]} {a.source}</td>
                          <td style={{ padding:"10px 12px" }}>
                            <select value={a.status} onChange={e => updateStatus(a.id, e.target.value)}
                              style={{ background:sc.bg, border:`1px solid ${sc.color}44`, color:sc.color, padding:"3px 7px", borderRadius:6, fontFamily:C.mono, fontSize:11, cursor:"pointer", outline:"none" }}>
                              {Object.keys(STATUS).map(s => <option key={s} style={{ background:C.card, color:C.text }}>{s}</option>)}
                            </select>
                          </td>
                          <td style={{ padding:"10px 12px", fontSize:11, color:C.sub }}>{fmt(a.applied)}</td>
                          <td style={{ padding:"10px 12px", fontSize:11, color:a.interview?C.teal:C.muted }}>{a.interview?fmt(a.interview):"—"}</td>
                          <td style={{ padding:"10px 12px", fontSize:11, color:C.sub }}>{a.salary||"—"}</td>
                          <td style={{ padding:"10px 12px" }}>
                            <div style={{ display:"flex", gap:6 }}>
                              <button onClick={() => setModal(a)} style={{ padding:"4px 10px", background:"transparent", border:`1px solid ${C.border2}`, borderRadius:6, color:C.sub, cursor:"pointer", fontSize:11, fontFamily:C.mono }}>Edit</button>
                              <button onClick={() => deleteApp(a.id)} style={{ padding:"4px 8px", background:"transparent", border:`1px solid ${C.rose}44`, borderRadius:6, color:C.rose, cursor:"pointer", fontSize:11 }}>✕</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            }
          </div>
        )}
      </div>

      {/* Modals */}
      {modal === "gmail" && <GmailParser onAdd={saveApp} onClose={() => setModal(null)} />}
      {(modal === "add" || (modal && modal.id)) && <Modal app={modal==="add"?null:modal} onClose={() => setModal(null)} onSave={saveApp} saving={saving} />}
    </div>
  );
}

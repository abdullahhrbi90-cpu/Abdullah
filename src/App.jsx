import { useState, useEffect, useRef, useMemo } from "react";
import { storage } from "./storage.js";
import {
  Github, Linkedin, Mail, ExternalLink, Lock, Unlock, Plus, Trash2,
  X, Check, Terminal, FileCode2, FileText, FileJson, Send, ChevronRight,
  Calendar, Tag, Eye, EyeOff, AlertCircle, BadgeCheck, ShieldCheck,
  Twitter, Instagram, FolderOpen, Briefcase
} from "lucide-react";

/* ============================================================
   DATA — edit this to make it yours. Everything else is wired up.
   ============================================================ */
const PROFILE = {
  name: "Abdullah Alharbi",
  role: "Software Engineering Student",
  tagline: "Software Engineering Student at University of Jeddah.",
  location: "Jeddah, SA",
  status: "Currently studying",
  // To add your own photo: paste an image URL here (e.g. "https://yoursite.com/photo.jpg").
  // Leave it as null to keep showing your initials instead.
  avatarUrl: "https://cdn.discordapp.com/attachments/733346581537095840/1517447586833760306/profile_image_.jpeg?ex=6a3650b1&is=6a34ff31&hm=1bbf37fa6d751df065df9b2e24fc4f0046f55fc0117aafca946e91d9016d2662",
  email: "Abmalharbi@hotmail.com",
  linkedin: "https://www.linkedin.com/in/abdullah-alharbi0/",
  twitter: "https://x.com/AbdullahHrbim",
  instagram: "https://www.instagram.com/i3lk0/",
  bio: [
    "I'm a Software Engineering student at the University of Jeddah, currently building up my skills across programming, web development, and security fundamentals.",
    "I write about what I'm learning as I go — networking concepts, coursework topics, and anything that clicks (or doesn't, at first).",
    "I don't have shipped projects or work experience yet, but that's actively changing — check back as I add things here.",
  ],
  skills: [
    { group: "Programming Languages", items: ["Java", "HTML/CSS"] },
    { group: "Web Development", items: ["MongoDB"] },
    { group: "Languages", items: ["Arabic (Native)", "English (Intermediate)"] },
  ],
};

// Projects are managed from the admin panel (#/forge-7x2), same as Articles.
// This stays empty until you add your first one — no code edits needed.
const PROJECTS_SEED = [];

// Experience is empty for now — add real entries here once you have them.
const EXPERIENCE = [];

const EDUCATION = {
  school: "University of Jeddah",
  degree: "B.Sc. Software Engineering",
  period: "Currently studying",
  highlights: [],
};

const CERTIFICATIONS = [
  {
    id: "c1",
    name: "Security Principles",
    issuer: "ISC2 (via Coursera)",
    date: "2025-01",
    credentialUrl: "https://coursera.org/verify/DH5103ZVJBXN",
    status: "active",
  },
  {
    id: "c2",
    name: "Network and Communications Security",
    issuer: "ISC2 (via Coursera)",
    date: "2025-01",
    credentialUrl: "https://coursera.org/verify/7GU3HNCEMXE1",
    status: "active",
  },
];

/* ============================================================
   ADMIN CONFIG
   ============================================================ */
const ADMIN_ROUTE_HASH = "#/forge-7x2"; // hidden route — not linked anywhere in the UI
const PASSCODE_STORAGE_KEY = "portfolio_admin_passcode_hash";
const SESSION_KEY = "portfolio_admin_session";
const ARTICLES_KEY = "portfolio_articles_v1";
const PROJECTS_KEY = "portfolio_projects_v1";
const SESSION_DURATION_MS = 1000 * 60 * 30; // 30 min

// Lightweight non-cryptographic hash — fine for "keep casual visitors out", not real security.
function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return `h${h}`;
}

const SEED_ARTICLES = [
  {
    id: "a1",
    title: "How Computer Networks Work",
    date: "2025-04-21",
    tags: ["computernetworks", "networking", "learning"],
    excerpt: "Today, I'm studying computer networks. This chapter covers how networks work, what the Internet is, and how protocols allow devices to communicate with each other.",
    body: "Computer networks show how data moves between devices like computers, smartphones, and servers. Every message, image, or video sent over the Internet passes through multiple systems before reaching its destination.\n\nWhat is a Protocol?\n\nA protocol is a set of rules that devices follow to communicate with each other.\n\nMain Protocols\n\nTCP (Transmission Control Protocol) ensures complete and correct data delivery. Used for email, file downloads, and web pages.\n\nIP (Internet Protocol) routes data to the correct address (IP address). Example: 192.168.1.1 — like a phone number for devices.\n\nNetwork Parts\n\nEdge (User Side): Creates data (emails, files, requests), receives data, and runs applications like browsers and email clients. Examples: your computer, phone, laptop.\n\nCore (Middle): Forwards packets across the network, decides the next hop (best route). Does not run applications — only moves data. Examples: routers and servers.\n\nThe Internet: A Nuts and Bolts View\n\nThe Internet is a network of networks connecting billions of devices worldwide.\n\nPacket Switches: Data is divided into packets, forwarded by routers and switches, each packet finds its own path to the destination.\n\nCommunication Links: Fiber optic cables (fastest), copper wires, wireless signals (WiFi, mobile), satellite links.\n\nNetworks: Collections of devices connected by routers and communication links.\n\nSimple Examples\n\nTCP + IP: You send an email → TCP ensures it arrives complete → IP sends it to the right address.\n\nHTTP: You click a link → web page loads on your browser.\n\nEdge: Your home WiFi router.\n\nCore: Internet service provider (ISP) servers.",
  },
];

/* ============================================================
   SHARED UI ATOMS
   ============================================================ */
function Tag_({ children }) {
  return (
    <span className="pf-pill">{children}</span>
  );
}

function StatusDot({ status }) {
  const isShipped = status === "shipped";
  return (
    <span className="pf-status">
      <span className={`pf-status-dot ${isShipped ? "is-shipped" : "is-progress"}`} />
      {isShipped ? "shipped" : "in progress"}
    </span>
  );
}

/* ============================================================
   FILE TAB NAV (the signature element)
   ============================================================ */
const TABS = [
  { id: "about", label: "about.md", icon: FileText },
  { id: "projects", label: "projects.json", icon: FileJson },
  { id: "articles", label: "posts.log", icon: Terminal },
  { id: "resume", label: "resume.pdf", icon: FileCode2 },
  { id: "certs", label: "certs.yml", icon: ShieldCheck },
  { id: "contact", label: "contact.sh", icon: Send },
];

function FileTabBar({ active, onChange }) {
  return (
    <div className="pf-tabbar" role="tablist" aria-label="Site sections">
      <div className="pf-tabbar-traffic" aria-hidden="true">
        <span /><span /><span />
      </div>
      <div className="pf-tabbar-tabs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const isActive = active === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={isActive}
              className={`pf-tab ${isActive ? "is-active" : ""}`}
              onClick={() => onChange(t.id)}
            >
              <Icon size={15} strokeWidth={2} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   SECTION: HERO / ABOUT
   ============================================================ */
function Avatar({ size = 96 }) {
  const initials = PROFILE.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (PROFILE.avatarUrl) {
    return (
      <div className="pf-avatar" style={{ width: size, height: size }}>
        <img src={PROFILE.avatarUrl} alt={PROFILE.name} />
      </div>
    );
  }

  return (
    <div className="pf-avatar pf-avatar-initials" style={{ width: size, height: size }} aria-label={PROFILE.name}>
      {initials}
    </div>
  );
}

function Hero({ onNavigate }) {
  const [typed, setTyped] = useState("");
  const full = `const engineer = require("${PROFILE.name.split(" ")[0].toLowerCase()}");`;

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setTyped(full.slice(0, i));
      if (i >= full.length) clearInterval(id);
    }, 35);
    return () => clearInterval(id);
  }, [full]);

  return (
    <section className="pf-hero">
      <div className="pf-hero-top">
        <div className="pf-hero-text">
          <div className="pf-hero-eyebrow">
            <span className="pf-status-dot is-shipped" />
            {PROFILE.status}
            <span className="pf-dim"> · {PROFILE.location}</span>
          </div>
          <h1 className="pf-hero-title">
            {PROFILE.name}
            <span className="pf-cursor" aria-hidden="true">_</span>
          </h1>
          <p className="pf-hero-role">{PROFILE.role}</p>
          <p className="pf-hero-tagline">{PROFILE.tagline}</p>
        </div>
        <Avatar size={104} />
      </div>

      <div className="pf-code-line" aria-hidden="true">
        <span className="pf-code-kw">{typed}</span>
        <span className="pf-blink">|</span>
      </div>

      <div className="pf-hero-cta">
        <button className="pf-btn pf-btn-primary" onClick={() => onNavigate("projects")}>
          View projects <ChevronRight size={15} />
        </button>
        <button className="pf-btn pf-btn-ghost" onClick={() => onNavigate("contact")}>
          Get in touch
        </button>
      </div>

      <div className="pf-hero-socials">
        <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={18} /></a>
        <a href={PROFILE.twitter} target="_blank" rel="noreferrer" aria-label="X (Twitter)"><Twitter size={18} /></a>
        <a href={PROFILE.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={18} /></a>
        <a href={`mailto:${PROFILE.email}`} aria-label="Email"><Mail size={18} /></a>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="pf-section">
      <SectionHeader file="about.md" title="About" />
      <div className="pf-about-grid">
        <div className="pf-about-text">
          {PROFILE.bio.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="pf-skills">
          {PROFILE.skills.map((group) => (
            <div key={group.group} className="pf-skill-group">
              <div className="pf-skill-label">{group.group}</div>
              <div className="pf-skill-pills">
                {group.items.map((s) => <Tag_ key={s}>{s}</Tag_>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionHeader({ file, title, meta }) {
  return (
    <div className="pf-section-head">
      <div className="pf-section-file">{file}</div>
      <h2 className="pf-section-title">{title}</h2>
      {meta && <div className="pf-section-meta">{meta}</div>}
    </div>
  );
}

/* ============================================================
   SECTION: PROJECTS (admin-managed, same pattern as Articles)
   ============================================================ */
function useProjects() {
  const [projects, setProjects] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await storage.get(PROJECTS_KEY);
        if (mounted) setProjects(res?.value ? JSON.parse(res.value) : PROJECTS_SEED);
      } catch {
        if (mounted) setProjects(PROJECTS_SEED);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const save = async (next) => {
    const result = await storage.set(PROJECTS_KEY, JSON.stringify(next));
    if (result) {
      setProjects(next);
      return true;
    }
    return false;
  };

  return { projects, save, loading: projects === null };
}

function Projects({ projectsState }) {
  const { projects, loading } = projectsState;
  const list = projects || [];

  return (
    <section className="pf-section">
      <SectionHeader file="projects.json" title="Projects" meta={loading ? undefined : `${list.length} ${list.length === 1 ? "entry" : "entries"}`} />
      {loading ? (
        <p className="pf-dim">Loading…</p>
      ) : list.length === 0 ? (
        <div className="pf-empty">
          <FolderOpen size={22} style={{ marginBottom: 10, opacity: 0.6 }} />
          <p>No projects yet. New work will show up here as it's built.</p>
        </div>
      ) : (
        <div className="pf-projects-grid">
          {list.map((p) => (
            <article key={p.id} className="pf-project-card">
              <div className="pf-project-top">
                <h3>{p.name}</h3>
                <StatusDot status={p.status} />
              </div>
              <p className="pf-project-desc">{p.desc}</p>
              <div className="pf-project-stack">
                {(p.stack || []).map((s) => <Tag_ key={s}>{s}</Tag_>)}
              </div>
              <div className="pf-project-links">
                {p.link && p.link !== "#" && (
                  <a href={p.link} target="_blank" rel="noreferrer">Live <ExternalLink size={13} /></a>
                )}
                {p.repo && p.repo !== "#" && (
                  <a href={p.repo} target="_blank" rel="noreferrer">Source <Github size={13} /></a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================================================
   SECTION: RESUME
   ============================================================ */
function Resume() {
  return (
    <section className="pf-section">
      <SectionHeader file="resume.pdf" title="Experience & Education" />

      <div className="pf-resume-block">
        <h3 className="pf-resume-heading">Experience</h3>
        {EXPERIENCE.length === 0 ? (
          <div className="pf-empty">
            <Briefcase size={20} style={{ marginBottom: 8, opacity: 0.6 }} />
            <p>No experience listed yet — this section will fill in over time.</p>
          </div>
        ) : (
          <div className="pf-timeline">
            {EXPERIENCE.map((e, i) => (
              <div key={i} className="pf-timeline-item">
                <div className="pf-timeline-top">
                  <div>
                    <div className="pf-timeline-role">{e.role}</div>
                    <div className="pf-timeline-org">{e.org}</div>
                  </div>
                  <div className="pf-timeline-period">{e.period}</div>
                </div>
                <ul className="pf-timeline-points">
                  {e.points.map((pt, j) => <li key={j}>{pt}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pf-resume-block">
        <h3 className="pf-resume-heading">Education</h3>
        <div className="pf-timeline-item">
          <div className="pf-timeline-top">
            <div>
              <div className="pf-timeline-role">{EDUCATION.degree}</div>
              <div className="pf-timeline-org">{EDUCATION.school}</div>
            </div>
            <div className="pf-timeline-period">{EDUCATION.period}</div>
          </div>
          {EDUCATION.highlights.length > 0 && (
            <ul className="pf-timeline-points">
              {EDUCATION.highlights.map((h, i) => <li key={i}>{h}</li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   SECTION: CERTIFICATIONS
   ============================================================ */
function formatMonthYear(ym) {
  try {
    const [y, m] = ym.split("-");
    return new Date(Number(y), Number(m) - 1).toLocaleDateString("en-US", { year: "numeric", month: "short" });
  } catch {
    return ym;
  }
}

function Certifications() {
  return (
    <section className="pf-section">
      <SectionHeader file="certs.yml" title="Certifications" meta={`${CERTIFICATIONS.length} credentials`} />
      <div className="pf-certs-grid">
        {CERTIFICATIONS.map((c) => (
          <article key={c.id} className="pf-cert-card">
            <div className="pf-cert-icon"><BadgeCheck size={18} /></div>
            <div className="pf-cert-body">
              <h3>{c.name}</h3>
              <p className="pf-cert-issuer">{c.issuer}</p>
              <div className="pf-cert-meta">
                <span className="pf-cert-date">{formatMonthYear(c.date)}</span>
                {c.credentialUrl && c.credentialUrl !== "#" && (
                  <a href={c.credentialUrl} target="_blank" rel="noreferrer">
                    Verify <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ============================================================
   SECTION: ARTICLES (public view)
   ============================================================ */
function useArticles() {
  const [articles, setArticles] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await storage.get(ARTICLES_KEY);
        if (mounted) setArticles(res?.value ? JSON.parse(res.value) : SEED_ARTICLES);
      } catch {
        if (mounted) setArticles(SEED_ARTICLES);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const save = async (next) => {
    const result = await storage.set(ARTICLES_KEY, JSON.stringify(next));
    if (result) {
      setArticles(next);
      return true;
    }
    return false;
  };

  return { articles, save, loading: articles === null };
}

function Articles({ articlesState }) {
  const { articles, loading } = articlesState;
  const [openId, setOpenId] = useState(null);

  if (loading) {
    return (
      <section className="pf-section">
        <SectionHeader file="posts.log" title="Latest Posts" />
        <p className="pf-dim">Loading entries…</p>
      </section>
    );
  }

  const sorted = [...(articles || [])].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <section className="pf-section">
      <SectionHeader file="posts.log" title="Latest Posts" meta={`${sorted.length} entries`} />
      {sorted.length === 0 ? (
        <div className="pf-empty">
          <p>No entries yet. New write-ups will show up here.</p>
        </div>
      ) : (
        <div className="pf-articles-list">
          {sorted.map((a) => {
            const isOpen = openId === a.id;
            return (
              <article key={a.id} className={`pf-article-row ${isOpen ? "is-open" : ""}`}>
                <button
                  className="pf-article-summary"
                  onClick={() => setOpenId(isOpen ? null : a.id)}
                  aria-expanded={isOpen}
                >
                  <div className="pf-article-meta">
                    <span className="pf-article-date"><Calendar size={12} /> {formatDate(a.date)}</span>
                    <div className="pf-article-tags">
                      {a.tags?.map((t) => <span key={t} className="pf-pill pf-pill-sm"><Tag size={10} />{t}</span>)}
                    </div>
                  </div>
                  <h3 className="pf-article-title">{a.title}</h3>
                  {!isOpen && <p className="pf-article-excerpt">{a.excerpt}</p>}
                  <ChevronRight size={16} className={`pf-article-chevron ${isOpen ? "is-rot" : ""}`} />
                </button>
                {isOpen && (
                  <div className="pf-article-body">
                    {a.body.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function formatDate(iso) {
  try {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

/* ============================================================
   SECTION: CONTACT
   ============================================================ */
const FORMSPREE_ENDPOINT = "https://formspree.io/f/maqzrqqr";

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const submit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setStatus("sent");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <section className="pf-section">
        <SectionHeader file="contact.sh" title="Get in touch" />
        <div className="pf-sent">
          <Check size={28} />
          <h3>Message sent</h3>
          <p className="pf-dim">
            Thanks for reaching out — it's on its way to my inbox. I'll get back to you soon.
          </p>
          <a className="pf-btn pf-btn-primary" href={`mailto:${PROFILE.email}`}>
            <Mail size={15} /> Email {PROFILE.email}
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="pf-section">
      <SectionHeader file="contact.sh" title="Get in touch" />
      <div className="pf-contact-grid">
        <form className="pf-form" onSubmit={submit}>
          <label className="pf-field">
            <span>Name</span>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
          </label>
          <label className="pf-field">
            <span>Email</span>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="your.email@example.com" />
          </label>
          <label className="pf-field">
            <span>Message</span>
            <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Let's talk about..." />
          </label>
          {status === "error" && (
            <div className="pf-admin-error"><AlertCircle size={14} /> Something went wrong sending that. Try again, or email me directly below.</div>
          )}
          <button className="pf-btn pf-btn-primary pf-btn-block" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending..." : <>Send message <Send size={14} /></>}
          </button>
        </form>
        <div className="pf-contact-side">
          <p className="pf-dim">Prefer email or socials? I check these more often:</p>
          <a className="pf-contact-link" href={`mailto:${PROFILE.email}`}><Mail size={15} /> {PROFILE.email}</a>
          <a className="pf-contact-link" href={PROFILE.linkedin} target="_blank" rel="noreferrer"><Linkedin size={15} /> LinkedIn</a>
          <a className="pf-contact-link" href={PROFILE.twitter} target="_blank" rel="noreferrer"><Twitter size={15} /> X (Twitter)</a>
          <a className="pf-contact-link" href={PROFILE.instagram} target="_blank" rel="noreferrer"><Instagram size={15} /> Instagram</a>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   ADMIN — hidden route, passcode gated, manages articles
   ============================================================ */
function useAdminSession() {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      // NOTE: sessionStorage works in real browsers; artifacts preview may block it.
      if (raw) {
        const { exp } = JSON.parse(raw);
        if (exp > Date.now()) setUnlocked(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const unlock = () => {
    setUnlocked(true);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ exp: Date.now() + SESSION_DURATION_MS }));
    } catch {
      // ignore — in-memory unlock still works for this session
    }
  };

  const lock = () => {
    setUnlocked(false);
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  };

  return { unlocked, unlock, lock };
}

function AdminGate({ onUnlock }) {
  const [hasPasscode, setHasPasscode] = useState(null);
  const [input, setInput] = useState("");
  const [confirmInput, setConfirmInput] = useState("");
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PASSCODE_STORAGE_KEY);
      setHasPasscode(!!stored);
    } catch {
      setHasPasscode(false);
    }
  }, []);

  const now = Date.now();
  const isLockedOut = lockedUntil > now;

  const handleSetup = (e) => {
    e.preventDefault();
    setError("");
    if (input.length < 6) {
      setError("Use at least 6 characters — this is the only thing standing between the public and your editor.");
      return;
    }
    if (input !== confirmInput) {
      setError("Passcodes don't match.");
      return;
    }
    try {
      localStorage.setItem(PASSCODE_STORAGE_KEY, simpleHash(input));
      onUnlock();
    } catch {
      setError("Couldn't save the passcode in this browser. Try a normal browser tab instead of the preview.");
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (isLockedOut) return;
    setError("");
    let stored = "";
    try {
      stored = localStorage.getItem(PASSCODE_STORAGE_KEY) || "";
    } catch {}
    if (simpleHash(input) === stored) {
      setAttempts(0);
      onUnlock();
    } else {
      const next = attempts + 1;
      setAttempts(next);
      if (next >= 5) {
        setLockedUntil(Date.now() + 30_000);
        setError("Too many attempts. Locked for 30 seconds.");
      } else {
        setError(`Incorrect passcode. ${5 - next} attempt${5 - next === 1 ? "" : "s"} left.`);
      }
    }
  };

  if (hasPasscode === null) return null;

  return (
    <div className="pf-admin-shell">
      <div className="pf-admin-gate">
        <div className="pf-admin-icon"><Lock size={20} /></div>
        <h1>{hasPasscode ? "Admin access" : "Set an admin passcode"}</h1>
        <p className="pf-dim">
          {hasPasscode
            ? "This route is hidden from the public site. Enter your passcode to manage articles."
            : "This is the first time you're opening this route in this browser. Choose a passcode to protect the article editor."}
        </p>

        <form onSubmit={hasPasscode ? handleLogin : handleSetup} className="pf-admin-form">
          <label className="pf-field">
            <span>Passcode</span>
            <div className="pf-pw-wrap">
              <input
                type={showPw ? "text" : "password"}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                autoFocus
                disabled={isLockedOut}
                placeholder="••••••••"
              />
              <button type="button" className="pf-pw-toggle" onClick={() => setShowPw((s) => !s)} aria-label="Toggle visibility">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          {!hasPasscode && (
            <label className="pf-field">
              <span>Confirm passcode</span>
              <input
                type={showPw ? "text" : "password"}
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder="••••••••"
              />
            </label>
          )}

          {error && (
            <div className="pf-admin-error"><AlertCircle size={14} /> {error}</div>
          )}

          <button className="pf-btn pf-btn-primary pf-btn-block" type="submit" disabled={isLockedOut}>
            <Unlock size={14} /> {hasPasscode ? "Unlock" : "Set passcode & continue"}
          </button>
        </form>

        <p className="pf-admin-footnote">
          Heads up: this gate is client-side, stored in this browser only. It keeps casual visitors out — it isn't
          a substitute for real auth if this ever needs to be properly secure.
        </p>
      </div>
    </div>
  );
}

function AdminPanel({ articlesState, projectsState, onExit }) {
  const [tab, setTab] = useState("articles"); // "articles" | "projects"
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const isArticles = tab === "articles";
  const { articles, save: saveArticles, loading: loadingArticles } = articlesState;
  const { projects, save: saveProjects, loading: loadingProjects } = projectsState;

  const list = isArticles ? (articles || []) : (projects || []);
  const loading = isArticles ? loadingArticles : loadingProjects;

  const blankArticle = () => ({
    id: `a${Date.now()}`,
    title: "",
    date: new Date().toISOString().slice(0, 10),
    tags: [],
    excerpt: "",
    body: "",
  });

  const blankProject = () => ({
    id: `p${Date.now()}`,
    name: "",
    desc: "",
    stack: [],
    status: "in-progress",
    link: "",
    repo: "",
  });

  const switchTab = (t) => { setTab(t); setEditing(null); setConfirmDelete(null); };

  const handleSave = async (item) => {
    let ok;
    if (isArticles) {
      const exists = (articles || []).some((a) => a.id === item.id);
      const next = exists ? (articles || []).map((a) => (a.id === item.id ? item : a)) : [item, ...(articles || [])];
      ok = await saveArticles(next);
      if (ok) showToast(exists ? "Post updated" : "Post published");
    } else {
      const exists = (projects || []).some((p) => p.id === item.id);
      const next = exists ? (projects || []).map((p) => (p.id === item.id ? item : p)) : [item, ...(projects || [])];
      ok = await saveProjects(next);
      if (ok) showToast(exists ? "Project updated" : "Project added");
    }
    if (ok) {
      setEditing(null);
    } else {
      showToast("Save failed — check your connection and try again");
    }
  };

  const handleDelete = async (id) => {
    let ok;
    if (isArticles) {
      ok = await saveArticles((articles || []).filter((a) => a.id !== id));
      if (ok) showToast("Post deleted");
    } else {
      ok = await saveProjects((projects || []).filter((p) => p.id !== id));
      if (ok) showToast("Project deleted");
    }
    if (ok) {
      setConfirmDelete(null);
    } else {
      showToast("Delete failed — check your connection and try again");
    }
  };

  return (
    <div className="pf-admin-shell">
      <div className="pf-admin-panel">
        <div className="pf-admin-header">
          <div>
            <div className="pf-section-file">{isArticles ? "posts.log" : "projects.json"} — editor</div>
            <h1>Manage content</h1>
          </div>
          <button className="pf-btn pf-btn-ghost" onClick={onExit}>
            <Lock size={14} /> Lock & exit
          </button>
        </div>

        <div className="pf-admin-tabs">
          <button className={`pf-admin-tab ${isArticles ? "is-active" : ""}`} onClick={() => switchTab("articles")}>
            <Terminal size={14} /> Posts
          </button>
          <button className={`pf-admin-tab ${!isArticles ? "is-active" : ""}`} onClick={() => switchTab("projects")}>
            <FolderOpen size={14} /> Projects
          </button>
        </div>

        {!editing ? (
          <>
            <button className="pf-btn pf-btn-primary" onClick={() => setEditing(isArticles ? blankArticle() : blankProject())}>
              <Plus size={15} /> {isArticles ? "New post" : "New project"}
            </button>

            {loading ? (
              <p className="pf-dim" style={{ marginTop: 16 }}>Loading…</p>
            ) : (
              <div className="pf-admin-list">
                {list.length === 0 && (
                  <p className="pf-dim" style={{ marginTop: 16 }}>
                    {isArticles ? "No posts yet. Create your first one above." : "No projects yet. Add your first one above."}
                  </p>
                )}
                {isArticles
                  ? [...list].sort((a, b) => new Date(b.date) - new Date(a.date)).map((a) => (
                      <div key={a.id} className="pf-admin-row">
                        <div>
                          <div className="pf-admin-row-title">{a.title || "Untitled"}</div>
                          <div className="pf-dim" style={{ fontSize: 13 }}>{formatDate(a.date)} · {(a.tags || []).join(", ") || "no tags"}</div>
                        </div>
                        <div className="pf-admin-row-actions">
                          <button className="pf-icon-btn" onClick={() => setEditing(a)} aria-label="Edit"><FileText size={15} /></button>
                          <button className="pf-icon-btn pf-icon-btn-danger" onClick={() => setConfirmDelete(a.id)} aria-label="Delete"><Trash2 size={15} /></button>
                        </div>
                      </div>
                    ))
                  : list.map((p) => (
                      <div key={p.id} className="pf-admin-row">
                        <div>
                          <div className="pf-admin-row-title">{p.name || "Untitled"}</div>
                          <div className="pf-dim" style={{ fontSize: 13 }}>{(p.stack || []).join(", ") || "no stack listed"} · {p.status}</div>
                        </div>
                        <div className="pf-admin-row-actions">
                          <button className="pf-icon-btn" onClick={() => setEditing(p)} aria-label="Edit"><FileText size={15} /></button>
                          <button className="pf-icon-btn pf-icon-btn-danger" onClick={() => setConfirmDelete(p.id)} aria-label="Delete"><Trash2 size={15} /></button>
                        </div>
                      </div>
                    ))}
              </div>
            )}
          </>
        ) : isArticles ? (
          <ArticleEditor article={editing} onCancel={() => setEditing(null)} onSave={handleSave} />
        ) : (
          <ProjectEditor project={editing} onCancel={() => setEditing(null)} onSave={handleSave} />
        )}

        {confirmDelete && (
          <div className="pf-modal-overlay" onClick={() => setConfirmDelete(null)}>
            <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
              <h3>Delete this {isArticles ? "post" : "project"}?</h3>
              <p className="pf-dim">This can't be undone.</p>
              <div className="pf-modal-actions">
                <button className="pf-btn pf-btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
                <button className="pf-btn pf-btn-danger" onClick={() => handleDelete(confirmDelete)}>Delete</button>
              </div>
            </div>
          </div>
        )}

        {toast && <div className="pf-toast"><Check size={14} /> {toast}</div>}
      </div>
    </div>
  );
}

function ArticleEditor({ article, onCancel, onSave }) {
  const [draft, setDraft] = useState(article);
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState("");

  const update = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !draft.tags.includes(t)) update("tags", [...draft.tags, t]);
    setTagInput("");
  };

  const removeTag = (t) => update("tags", draft.tags.filter((x) => x !== t));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.body.trim()) {
      setError("Title and body are required.");
      return;
    }
    onSave({ ...draft, excerpt: draft.excerpt.trim() || draft.body.slice(0, 140) + "…" });
  };

  return (
    <form className="pf-editor" onSubmit={handleSubmit}>
      <label className="pf-field">
        <span>Title</span>
        <input value={draft.title} onChange={(e) => update("title", e.target.value)} placeholder="What did you learn?" autoFocus />
      </label>

      <label className="pf-field">
        <span>Date</span>
        <input type="date" value={draft.date} onChange={(e) => update("date", e.target.value)} />
      </label>

      <label className="pf-field">
        <span>Tags</span>
        <div className="pf-tag-input-row">
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
            placeholder="press Enter to add"
          />
          <button type="button" className="pf-btn pf-btn-ghost" onClick={addTag}>Add</button>
        </div>
        <div className="pf-skill-pills" style={{ marginTop: 8 }}>
          {draft.tags.map((t) => (
            <span key={t} className="pf-pill pf-pill-removable">
              {t} <button type="button" onClick={() => removeTag(t)} aria-label={`Remove ${t}`}><X size={11} /></button>
            </span>
          ))}
        </div>
      </label>

      <label className="pf-field">
        <span>Excerpt (optional — shown in the list view)</span>
        <textarea rows={2} value={draft.excerpt} onChange={(e) => update("excerpt", e.target.value)} placeholder="One or two sentences that hook a reader" />
      </label>

      <label className="pf-field">
        <span>Body</span>
        <textarea rows={10} value={draft.body} onChange={(e) => update("body", e.target.value)} placeholder="Write the article. Leave a blank line between paragraphs." />
      </label>

      {error && <div className="pf-admin-error"><AlertCircle size={14} /> {error}</div>}

      <div className="pf-editor-actions">
        <button type="button" className="pf-btn pf-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="pf-btn pf-btn-primary"><Check size={14} /> Save post</button>
      </div>
    </form>
  );
}

function ProjectEditor({ project, onCancel, onSave }) {
  const [draft, setDraft] = useState(project);
  const [stackInput, setStackInput] = useState("");
  const [error, setError] = useState("");

  const update = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  const addStackItem = () => {
    const t = stackInput.trim();
    if (t && !draft.stack.includes(t)) update("stack", [...draft.stack, t]);
    setStackInput("");
  };

  const removeStackItem = (t) => update("stack", draft.stack.filter((x) => x !== t));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.desc.trim()) {
      setError("Name and description are required.");
      return;
    }
    onSave({ ...draft, link: draft.link.trim(), repo: draft.repo.trim() });
  };

  return (
    <form className="pf-editor" onSubmit={handleSubmit}>
      <label className="pf-field">
        <span>Project name</span>
        <input value={draft.name} onChange={(e) => update("name", e.target.value)} placeholder="campus-eats" autoFocus />
      </label>

      <label className="pf-field">
        <span>Description</span>
        <textarea rows={3} value={draft.desc} onChange={(e) => update("desc", e.target.value)} placeholder="What does it do, and why did you build it?" />
      </label>

      <label className="pf-field">
        <span>Tech stack</span>
        <div className="pf-tag-input-row">
          <input
            value={stackInput}
            onChange={(e) => setStackInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStackItem(); } }}
            placeholder="e.g. React — press Enter to add"
          />
          <button type="button" className="pf-btn pf-btn-ghost" onClick={addStackItem}>Add</button>
        </div>
        <div className="pf-skill-pills" style={{ marginTop: 8 }}>
          {draft.stack.map((t) => (
            <span key={t} className="pf-pill pf-pill-removable">
              {t} <button type="button" onClick={() => removeStackItem(t)} aria-label={`Remove ${t}`}><X size={11} /></button>
            </span>
          ))}
        </div>
      </label>

      <label className="pf-field">
        <span>Status</span>
        <select value={draft.status} onChange={(e) => update("status", e.target.value)}>
          <option value="in-progress">In progress</option>
          <option value="shipped">Shipped</option>
        </select>
      </label>

      <label className="pf-field">
        <span>Live link (optional)</span>
        <input value={draft.link} onChange={(e) => update("link", e.target.value)} placeholder="https://..." />
      </label>

      <label className="pf-field">
        <span>Source / repo link (optional)</span>
        <input value={draft.repo} onChange={(e) => update("repo", e.target.value)} placeholder="https://github.com/..." />
      </label>

      {error && <div className="pf-admin-error"><AlertCircle size={14} /> {error}</div>}

      <div className="pf-editor-actions">
        <button type="button" className="pf-btn pf-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="pf-btn pf-btn-primary"><Check size={14} /> Save project</button>
      </div>
    </form>
  );
}

/* ============================================================
   ROOT APP
   ============================================================ */
export default function PortfolioSite() {
  const [route, setRoute] = useState(() => window.location.hash || "");
  const [active, setActive] = useState("about");
  const session = useAdminSession();
  const articlesState = useArticles();
  const projectsState = useProjects();

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash || "");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const isAdminRoute = route === ADMIN_ROUTE_HASH;

  if (isAdminRoute) {
    return (
      <div className="pf-root">
        <GlobalStyles />
        {session.unlocked ? (
          <AdminPanel articlesState={articlesState} projectsState={projectsState} onExit={() => { session.lock(); }} />
        ) : (
          <AdminGate onUnlock={session.unlock} />
        )}
      </div>
    );
  }

  return (
    <div className="pf-root">
      <GlobalStyles />
      <div className="pf-page">
        <FileTabBar active={active} onChange={setActive} />
        <div className="pf-content">
          {active === "about" && (<><Hero onNavigate={setActive} /><About /></>)}
          {active === "projects" && <Projects projectsState={projectsState} />}
          {active === "resume" && <Resume />}
          {active === "certs" && <Certifications />}
          {active === "articles" && <Articles articlesState={articlesState} />}
          {active === "contact" && <Contact />}
        </div>
        <footer className="pf-footer">
          <span>Website's {PROFILE.name}</span>
        </footer>
      </div>
    </div>
  );
}

/* ============================================================
   STYLES
   ============================================================ */
function GlobalStyles() {
  return (
    <style>{`
      :root {
        --bg: #0c0b0a;
        --surface: #14120f;
        --surface-2: #1b1815;
        --border: #2c2722;
        --text: #f0ebe3;
        --text-dim: #a89b8a;
        --text-faint: #6b6155;
        --accent: #e8943a;
        --accent-2: #c97a2c;
        --teal: #3a8f8f;
        --green: #5ba87a;
        --red: #e0594a;
        --amber: #d9a544;
        --radius: 10px;
        --mono: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
        --display: 'Space Grotesk', ui-sans-serif, sans-serif;
        --body: 'Inter', ui-sans-serif, system-ui, sans-serif;
      }

      html, body, #root {
        margin: 0;
        padding: 0;
        background: var(--bg);
        min-height: 100%;
      }

      .pf-root {
        background: var(--bg);
        color: var(--text);
        font-family: var(--body);
        min-height: 100vh;
        background-image:
          radial-gradient(ellipse 800px 500px at 50% -10%, rgba(232,148,58,0.07), transparent),
          radial-gradient(ellipse 600px 400px at 100% 10%, rgba(58,143,143,0.06), transparent);
      }

      .pf-page { max-width: 1180px; margin: 0 auto; padding: 32px 28px 70px; }

      *:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
        border-radius: 4px;
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }
      }

      /* ---------- Tab bar ---------- */
      .pf-tabbar {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        overflow: hidden;
        position: sticky;
        top: 12px;
        z-index: 20;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35);
      }
      .pf-tabbar-traffic {
        display: flex; gap: 6px;
        padding: 10px 12px 0;
      }
      .pf-tabbar-traffic span {
        width: 9px; height: 9px; border-radius: 50%;
        background: var(--border);
      }
      .pf-tabbar-traffic span:nth-child(1) { background: #f85149; opacity: 0.5; }
      .pf-tabbar-traffic span:nth-child(2) { background: #d29922; opacity: 0.5; }
      .pf-tabbar-traffic span:nth-child(3) { background: #3fb950; opacity: 0.5; }
      .pf-tabbar-tabs {
        display: flex;
        overflow-x: auto;
        scrollbar-width: none;
        padding: 6px 6px 0;
        gap: 2px;
      }
      .pf-tabbar-tabs::-webkit-scrollbar { display: none; }
      .pf-tab {
        display: flex; align-items: center; gap: 9px;
        padding: 13px 19px;
        background: transparent;
        border: none;
        border-radius: 8px 8px 0 0;
        color: var(--text-dim);
        font-family: var(--mono);
        font-size: 14.5px;
        white-space: nowrap;
        cursor: pointer;
        transition: color 0.15s ease, background 0.15s ease;
        border-bottom: 2px solid transparent;
      }
      .pf-tab:hover { color: var(--text); background: rgba(255,255,255,0.03); }
      .pf-tab.is-active {
        color: var(--text);
        background: var(--surface-2);
        border-bottom: 2px solid var(--accent);
      }

      .pf-content { padding-top: 36px; }

      /* ---------- Hero ---------- */
      .pf-hero { padding: 28px 4px 40px; }
      .pf-hero-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
      .pf-hero-text { flex: 1; min-width: 0; }

      .pf-avatar {
        border-radius: 16px;
        flex-shrink: 0;
        overflow: hidden;
        border: 1px solid var(--border);
      }
      .pf-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .pf-avatar-initials {
        display: flex; align-items: center; justify-content: center;
        background: linear-gradient(145deg, rgba(232,148,58,0.16), rgba(58,143,143,0.14));
        color: var(--accent);
        font-family: var(--display);
        font-size: 34px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }

      @media (max-width: 600px) {
        .pf-hero-top { flex-direction: column-reverse; gap: 18px; }
      }
      .pf-hero-eyebrow {
        display: inline-flex; align-items: center; gap: 7px;
        font-family: var(--mono); font-size: 12.5px; color: var(--green);
        background: rgba(63,185,80,0.08);
        border: 1px solid rgba(63,185,80,0.25);
        padding: 5px 11px; border-radius: 20px;
        margin-bottom: 22px;
      }
      .pf-status-dot {
        width: 6px; height: 6px; border-radius: 50%; display: inline-block;
      }
      .pf-status-dot.is-shipped { background: var(--green); box-shadow: 0 0 8px var(--green); }
      .pf-status-dot.is-progress { background: var(--amber); box-shadow: 0 0 8px var(--amber); }
      .pf-hero-title {
        font-family: var(--display);
        font-size: clamp(36px, 7vw, 58px);
        font-weight: 600;
        letter-spacing: -0.02em;
        margin: 0 0 6px;
        line-height: 1.05;
      }
      .pf-cursor { color: var(--accent); animation: pf-blink 1.1s step-end infinite; }
      .pf-hero-role {
        font-family: var(--mono);
        font-size: 16px;
        color: var(--accent);
        margin: 0 0 14px;
      }
      .pf-hero-tagline {
        font-size: 17px;
        color: var(--text-dim);
        max-width: 480px;
        line-height: 1.6;
        margin: 0 0 26px;
      }
      .pf-code-line {
        font-family: var(--mono);
        font-size: 13.5px;
        color: var(--text-faint);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 12px 16px;
        max-width: fit-content;
        margin-bottom: 28px;
      }
      .pf-code-kw { color: var(--teal); }
      .pf-blink { animation: pf-blink 1s step-end infinite; color: var(--accent); }
      @keyframes pf-blink { 50% { opacity: 0; } }

      .pf-hero-cta { display: flex; gap: 12px; margin-bottom: 28px; flex-wrap: wrap; }
      .pf-hero-socials { display: flex; gap: 16px; color: var(--text-dim); }
      .pf-hero-socials a { color: inherit; transition: color 0.15s ease, transform 0.15s ease; display: inline-flex; }
      .pf-hero-socials a:hover { color: var(--text); transform: translateY(-2px); }

      /* ---------- Buttons ---------- */
      .pf-btn {
        display: inline-flex; align-items: center; gap: 8px;
        font-family: var(--body);
        font-size: 14px; font-weight: 500;
        padding: 10px 18px;
        border-radius: 8px;
        border: 1px solid transparent;
        cursor: pointer;
        transition: transform 0.12s ease, box-shadow 0.15s ease, background 0.15s ease, border-color 0.15s ease;
      }
      .pf-btn:active { transform: translateY(1px); }
      .pf-btn-primary {
        background: var(--accent);
        color: #1a1208;
        font-weight: 600;
      }
      .pf-btn-primary:hover { box-shadow: 0 0 0 1px rgba(232,148,58,0.4), 0 8px 20px rgba(232,148,58,0.25); }
      .pf-btn-ghost {
        background: transparent;
        border-color: var(--border);
        color: var(--text);
      }
      .pf-btn-ghost:hover { background: var(--surface-2); border-color: var(--text-faint); }
      .pf-btn-danger {
        background: var(--red); color: #fff;
      }
      .pf-btn-block { width: 100%; justify-content: center; }
      .pf-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      /* ---------- Sections (shared) ---------- */
      .pf-section { padding: 10px 4px 56px; border-top: 1px solid var(--border); margin-top: 8px; }
      .pf-section-head { margin-bottom: 28px; padding-top: 28px; }
      .pf-section-file { font-family: var(--mono); font-size: 12px; color: var(--text-faint); margin-bottom: 6px; }
      .pf-section-title { font-family: var(--display); font-size: 30px; font-weight: 600; margin: 0; }
      .pf-section-meta { font-family: var(--mono); font-size: 12px; color: var(--text-faint); margin-top: 4px; }
      .pf-dim { color: var(--text-dim); }

      /* ---------- About ---------- */
      .pf-about-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 40px; }
      .pf-about-text p { color: var(--text-dim); line-height: 1.75; margin: 0 0 16px; font-size: 16.5px; }
      .pf-skill-group { margin-bottom: 18px; }
      .pf-skill-label { font-family: var(--mono); font-size: 11.5px; color: var(--text-faint); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px; }
      .pf-skill-pills { display: flex; flex-wrap: wrap; gap: 7px; }
      .pf-pill {
        font-family: var(--mono); font-size: 12px;
        background: var(--surface-2); border: 1px solid var(--border);
        color: var(--text-dim);
        padding: 4px 10px; border-radius: 6px;
        display: inline-flex; align-items: center; gap: 5px;
      }
      .pf-pill-sm { font-size: 11px; padding: 3px 8px; }
      .pf-pill-removable button { background: none; border: none; color: var(--text-faint); cursor: pointer; display: inline-flex; padding: 0; }
      .pf-pill-removable button:hover { color: var(--red); }

      @media (max-width: 720px) {
        .pf-about-grid { grid-template-columns: 1fr; gap: 28px; }
      }

      /* ---------- Projects ---------- */
      .pf-projects-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
      .pf-project-card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 20px;
        transition: border-color 0.18s ease, transform 0.18s ease;
      }
      .pf-project-card:hover { border-color: var(--accent); transform: translateY(-3px); }
      .pf-project-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
      .pf-project-top h3 { font-family: var(--mono); font-size: 15px; margin: 0; color: var(--text); }
      .pf-status { font-family: var(--mono); font-size: 11px; color: var(--text-faint); display: inline-flex; align-items: center; gap: 5px; }
      .pf-project-desc { color: var(--text-dim); font-size: 14px; line-height: 1.6; margin: 0 0 14px; }
      .pf-project-stack { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
      .pf-project-links { display: flex; gap: 16px; }
      .pf-project-links a {
        font-size: 13px; color: var(--accent); text-decoration: none;
        display: inline-flex; align-items: center; gap: 5px;
      }
      .pf-project-links a:hover { text-decoration: underline; }

      /* ---------- Resume ---------- */
      .pf-resume-block { margin-bottom: 32px; }
      .pf-resume-heading { font-family: var(--display); font-size: 18px; color: var(--text); margin: 0 0 16px; }
      .pf-timeline { display: flex; flex-direction: column; gap: 22px; }
      .pf-timeline-item {
        border-left: 2px solid var(--border);
        padding-left: 18px;
        position: relative;
      }
      .pf-timeline-item::before {
        content: ""; position: absolute; left: -5px; top: 4px;
        width: 8px; height: 8px; border-radius: 50%;
        background: var(--accent); box-shadow: 0 0 0 3px rgba(232,148,58,0.18);
      }
      .pf-timeline-top { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 6px; }
      .pf-timeline-role { font-weight: 600; font-size: 15px; }
      .pf-timeline-org { color: var(--text-dim); font-size: 13.5px; }
      .pf-timeline-period { font-family: var(--mono); font-size: 12px; color: var(--text-faint); white-space: nowrap; }
      .pf-timeline-points { margin: 8px 0 0; padding-left: 18px; color: var(--text-dim); font-size: 14px; line-height: 1.7; }

      /* ---------- Certifications ---------- */
      .pf-certs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
      .pf-cert-card {
        display: flex; gap: 14px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        padding: 18px 20px;
        transition: border-color 0.18s ease, transform 0.18s ease;
      }
      .pf-cert-card:hover { border-color: var(--teal); transform: translateY(-3px); }
      .pf-cert-icon {
        width: 36px; height: 36px; flex-shrink: 0;
        border-radius: 8px;
        background: rgba(58,143,143,0.12);
        border: 1px solid rgba(58,143,143,0.3);
        color: var(--teal);
        display: flex; align-items: center; justify-content: center;
      }
      .pf-cert-body h3 { font-size: 15px; font-weight: 600; margin: 0 0 4px; line-height: 1.4; }
      .pf-cert-issuer { color: var(--text-dim); font-size: 13px; margin: 0 0 10px; }
      .pf-cert-meta { display: flex; align-items: center; gap: 14px; }
      .pf-cert-date { font-family: var(--mono); font-size: 11.5px; color: var(--text-faint); }
      .pf-cert-meta a { font-size: 12.5px; color: var(--teal); text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
      .pf-cert-meta a:hover { text-decoration: underline; }

      /* ---------- Articles ---------- */
      .pf-articles-list { display: flex; flex-direction: column; gap: 10px; }
      .pf-article-row {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        overflow: hidden;
        transition: border-color 0.15s ease;
      }
      .pf-article-row.is-open { border-color: var(--accent); }
      .pf-article-summary {
        width: 100%; text-align: left;
        background: none; border: none; cursor: pointer;
        padding: 18px 20px; color: var(--text);
        display: grid; grid-template-columns: 1fr auto; gap: 4px 12px;
        position: relative;
      }
      .pf-article-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; grid-column: 1 / -1; margin-bottom: 4px; }
      .pf-article-date { font-family: var(--mono); font-size: 11.5px; color: var(--text-faint); display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0; }
      .pf-article-tags { display: flex; gap: 6px; flex-wrap: wrap; }
      .pf-article-title { font-family: var(--display); font-size: 17px; font-weight: 600; margin: 0; grid-column: 1; }
      .pf-article-excerpt { color: var(--text-dim); font-size: 14px; margin: 6px 0 0; grid-column: 1 / -1; line-height: 1.6; }
      .pf-article-chevron { position: absolute; right: 18px; top: 18px; color: var(--text-faint); transition: transform 0.2s ease; }
      .pf-article-chevron.is-rot { transform: rotate(90deg); }
      .pf-article-body { padding: 0 20px 22px; color: var(--text-dim); font-size: 14.5px; line-height: 1.75; }
      .pf-article-body p { margin: 0 0 14px; }
      .pf-empty { border: 1px dashed var(--border); border-radius: var(--radius); padding: 32px; text-align: center; color: var(--text-dim); display: flex; flex-direction: column; align-items: center; }

      /* ---------- Contact ---------- */
      .pf-contact-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 32px; }
      .pf-form { display: flex; flex-direction: column; gap: 16px; }
      .pf-field { display: flex; flex-direction: column; gap: 6px; }
      .pf-field > span { font-size: 12.5px; color: var(--text-dim); font-weight: 500; }
      .pf-field input, .pf-field textarea {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 10px 13px;
        color: var(--text);
        font-family: var(--body);
        font-size: 14px;
        resize: vertical;
        transition: border-color 0.15s ease;
      }
      .pf-field input:focus, .pf-field textarea:focus { border-color: var(--accent); outline: none; }
      .pf-contact-side { display: flex; flex-direction: column; gap: 12px; padding-top: 4px; }
      .pf-contact-link { display: flex; align-items: center; gap: 9px; color: var(--text); text-decoration: none; font-size: 14px; }
      .pf-contact-link:hover { color: var(--accent); }
      .pf-sent { text-align: center; padding: 40px 20px; color: var(--green); display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .pf-sent h3 { color: var(--text); margin: 4px 0; }
      .pf-sent p { max-width: 420px; margin: 0 0 16px; }

      @media (max-width: 720px) {
        .pf-contact-grid { grid-template-columns: 1fr; }
      }

      /* ---------- Footer ---------- */
      .pf-footer {
        display: flex; justify-content: space-between;
        font-family: var(--mono); font-size: 12px;
        color: var(--text-faint);
        padding: 24px 4px 0;
        border-top: 1px solid var(--border);
      }

      /* ---------- Admin ---------- */
      .pf-admin-shell { min-height: 100vh; display: flex; align-items: flex-start; justify-content: center; padding: 60px 20px; }
      .pf-admin-gate {
        max-width: 380px; width: 100%;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 32px;
        text-align: center;
      }
      .pf-admin-icon {
        width: 44px; height: 44px; border-radius: 50%;
        background: var(--surface-2); border: 1px solid var(--border);
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 18px; color: var(--accent);
      }
      .pf-admin-gate h1 { font-family: var(--display); font-size: 20px; margin: 0 0 8px; }
      .pf-admin-gate > p { color: var(--text-dim); font-size: 13.5px; line-height: 1.6; margin: 0 0 22px; }
      .pf-admin-form { display: flex; flex-direction: column; gap: 14px; text-align: left; }
      .pf-pw-wrap { position: relative; display: flex; }
      .pf-pw-wrap input { flex: 1; padding-right: 38px; }
      .pf-pw-toggle { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--text-faint); cursor: pointer; }
      .pf-admin-error {
        display: flex; align-items: flex-start; gap: 7px;
        color: var(--red); font-size: 12.5px; line-height: 1.5;
        background: rgba(248,81,73,0.08); border: 1px solid rgba(248,81,73,0.25);
        padding: 9px 11px; border-radius: 7px;
      }
      .pf-admin-footnote { font-size: 11.5px; color: var(--text-faint); line-height: 1.6; margin-top: 20px; }

      .pf-admin-panel { max-width: 720px; width: 100%; }
      .pf-admin-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; gap: 16px; flex-wrap: wrap; }
      .pf-admin-tabs { display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border); padding-bottom: 0; }
      .pf-admin-tab {
        display: flex; align-items: center; gap: 7px;
        background: none; border: none;
        color: var(--text-dim);
        font-family: var(--mono); font-size: 13px;
        padding: 9px 4px 11px;
        margin-right: 18px;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        transition: color 0.15s ease, border-color 0.15s ease;
      }
      .pf-admin-tab:hover { color: var(--text); }
      .pf-admin-tab.is-active { color: var(--accent); border-bottom-color: var(--accent); }
      .pf-field select {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 10px 13px;
        color: var(--text);
        font-family: var(--body);
        font-size: 14px;
      }
      .pf-field select:focus { border-color: var(--accent); outline: none; }
      .pf-admin-header h1 { font-family: var(--display); font-size: 24px; margin: 4px 0 0; }
      .pf-admin-list { display: flex; flex-direction: column; gap: 8px; margin-top: 20px; }
      .pf-admin-row {
        display: flex; justify-content: space-between; align-items: center;
        flex-wrap: wrap; gap: 10px;
        background: var(--surface); border: 1px solid var(--border);
        border-radius: 9px; padding: 14px 16px;
      }
      .pf-admin-row-title { font-weight: 600; font-size: 14.5px; margin-bottom: 3px; }
      .pf-admin-row-actions { display: flex; gap: 6px; }
      .pf-icon-btn {
        background: var(--surface-2); border: 1px solid var(--border); color: var(--text-dim);
        width: 32px; height: 32px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; transition: color 0.15s ease, border-color 0.15s ease;
      }
      .pf-icon-btn:hover { color: var(--accent); border-color: var(--accent); }
      .pf-icon-btn-danger:hover { color: var(--red); border-color: var(--red); }

      .pf-editor { display: flex; flex-direction: column; gap: 16px; margin-top: 8px; }
      .pf-tag-input-row { display: flex; gap: 8px; }
      .pf-tag-input-row input { flex: 1; }
      .pf-editor-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }

      .pf-modal-overlay {
        position: fixed; inset: 0; background: rgba(0,0,0,0.6);
        display: flex; align-items: center; justify-content: center; z-index: 100;
        padding: 20px;
      }
      .pf-modal {
        background: var(--surface); border: 1px solid var(--border);
        border-radius: 12px; padding: 24px; max-width: 320px; width: 100%;
      }
      .pf-modal h3 { margin: 0 0 6px; font-family: var(--display); }
      .pf-modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }

      .pf-toast {
        position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
        background: var(--green); color: #06240c; font-weight: 600; font-size: 13.5px;
        padding: 10px 18px; border-radius: 8px; display: flex; align-items: center; gap: 8px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.4); z-index: 200;
        animation: pf-toast-in 0.2s ease;
        max-width: calc(100vw - 32px);
        text-align: center;
      }
      @keyframes pf-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }
    `}</style>
  );
}

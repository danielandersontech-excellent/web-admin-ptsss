/**
 * PT Sopiak Satria Saga — Web Admin Dashboard v18
 * MAJOR UPDATE: Klien Login Portal, Real File Upload Berkas, Enhanced Panic,
 * Map Picker, Auto QR, Improved Filters, Modal fixes, Klien Monitoring
 */
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  createContext,
  useContext,
  useRef,
} from "react";
import {
  Routes,
  Route,
  NavLink,
  useNavigate,
  Navigate,
} from "react-router-dom";
import {
  authApi,
  apiFetch,
  apiUploadFile,
  getToken,
  clearAuth,
  getUser,
  usersApi,
  absensiApi,
  patroliApi,
  laporanHarianApi,
  laporanKejadianApi,
  lokasiApi,
  posJagaApi,
  checkpointsApi,
  routesApi,
  jadwalApi,
  shiftAssignApi,
  clientsApi,
  broadcastsApi,
  serahTerimaApi,
  panicApi,
  reportExportsApi,
  dashboardApi,
  geofenceApi,
  backupApi,
  ROLE_MENUS,
  isMenuAllowed,
  API_URL,
} from "./lib/api";
import {
  initSocketIO,
  onRealtimeEvent,
  disconnectSocket,
} from "./lib/socketClient";
import {
  exportToExcel,
  exportAbsensiPDF,
  exportLaporanPDF,
  exportPatroliPDF,
  fetchAbsensiForExport,
  fetchLaporanForExport,
  fetchPatroliForExport,
} from "./lib/reportExport";
import PWAUpdatePrompt from "./components/PWAUpdatePrompt";

type ToastType = "success" | "error" | "info" | "warning";
interface Toast {
  id: number;
  type: ToastType;
  msg: string;
}
type Lang = "id" | "en";

const AppSettingsCtx = createContext<{
  isDark: boolean;
  toggleDark: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}>({
  isDark: false,
  toggleDark: () => {},
  lang: "id",
  setLang: () => {},
  t: (k) => k,
});
function useSettings() {
  return useContext(AppSettingsCtx);
}

const i18n: Record<Lang, Record<string, string>> = {
  id: {
    dashboard: "Dashboard",
    lokasi: "Lokasi",
    klien_mgmt: "Klien",
    personil: "Personil",
    absensi: "Absensi",
    patroli: "Patroli",
    lap_harian: "Lap. Harian",
    lap_kejadian: "Lap. Kejadian",
    serah_terima: "Serah Terima",
    checkpoint: "Checkpoint",
    rute_patroli: "Rute Patroli",
    pos_jaga: "Pos Jaga",
    jadwal_shift: "Jadwal Shift",
    penugasan_shift: "Penugasan Shift",
    broadcast: "Broadcast",
    panic_alert: "Panic Alert",
    export: "Export",
    utama: "Utama",
    operasional: "Operasional",
    konfigurasi: "Konfigurasi",
    lainnya: "Lainnya",
    logout: "Logout",
    masuk: "Masuk",
    tambah: "Tambah",
    edit: "Edit",
    hapus: "Hapus",
    simpan: "Simpan",
    batal: "Batal",
    semua: "Semua",
    cari: "Cari nama / NRP...",
    total_personil: "Total Personil",
    sedang_bertugas: "Sedang Bertugas",
    absensi_hari_ini: "Absensi Hari Ini",
    laporan_pending: "Laporan Pending",
    panic_aktif: "Panic Aktif",
    lokasi_klien: "Lokasi Klien",
    aktivitas_terbaru: "Aktivitas Terbaru",
    absensi_7hari: "Absensi 7 Hari Terakhir",
    semua_lokasi: "Semua Lokasi",
    filter_lokasi: "Filter Lokasi",
    periode: "Periode",
    export_laporan: "Export Laporan",
    riwayat_export: "Riwayat Export",
    dark_mode: "Mode Gelap",
    light_mode: "Mode Terang",
    bahasa: "Bahasa",
    backup: "Backup DB",
    backup_restore: "Backup & Restore",
    buat_backup: "Buat Backup",
    restore_db: "Restore Database",
    upload_gdrive: "Upload ke Google Drive",
    backup_berhasil: "Backup berhasil!",
    restore_berhasil: "Restore berhasil!",
    jadwal_backup: "Jadwal Backup Otomatis",
    riwayat_backup: "Riwayat Backup",
  },
  en: {
    dashboard: "Dashboard",
    lokasi: "Locations",
    klien_mgmt: "Clients",
    personil: "Personnel",
    absensi: "Attendance",
    patroli: "Patrol",
    lap_harian: "Daily Reports",
    lap_kejadian: "Incident Reports",
    serah_terima: "Shift Handover",
    checkpoint: "Checkpoint",
    rute_patroli: "Patrol Routes",
    pos_jaga: "Guard Posts",
    jadwal_shift: "Shift Schedule",
    penugasan_shift: "Shift Assignment",
    broadcast: "Broadcast",
    panic_alert: "Panic Alert",
    export: "Export",
    utama: "Main",
    operasional: "Operational",
    konfigurasi: "Configuration",
    lainnya: "Others",
    logout: "Logout",
    masuk: "Sign In",
    tambah: "Add",
    edit: "Edit",
    hapus: "Delete",
    simpan: "Save",
    batal: "Cancel",
    semua: "All",
    cari: "Search name / ID...",
    total_personil: "Total Personnel",
    sedang_bertugas: "On Duty",
    absensi_hari_ini: "Attendance Today",
    laporan_pending: "Pending Reports",
    panic_aktif: "Active Panic",
    lokasi_klien: "Client Locations",
    aktivitas_terbaru: "Recent Activity",
    absensi_7hari: "Attendance Last 7 Days",
    semua_lokasi: "All Locations",
    filter_lokasi: "Filter Location",
    periode: "Period",
    export_laporan: "Export Reports",
    riwayat_export: "Export History",
    dark_mode: "Dark Mode",
    light_mode: "Light Mode",
    bahasa: "Language",
    backup: "Backup DB",
    backup_restore: "Backup & Restore",
    buat_backup: "Create Backup",
    restore_db: "Restore Database",
    upload_gdrive: "Upload to Google Drive",
    backup_berhasil: "Backup successful!",
    restore_berhasil: "Restore successful!",
    jadwal_backup: "Auto Backup Schedule",
    riwayat_backup: "Backup History",
  },
};

function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("ptsss_theme") === "dark",
  );
  const [lang, setLangState] = useState<Lang>(
    () => (localStorage.getItem("ptsss_lang") as Lang) || "id",
  );
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      isDark ? "dark" : "light",
    );
    localStorage.setItem("ptsss_theme", isDark ? "dark" : "light");
  }, [isDark]);
  const toggleDark = () => setIsDark((p) => !p);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("ptsss_lang", l);
  };
  const t = (key: string) => i18n[lang][key] || i18n.id[key] || key;
  return (
    <AppSettingsCtx.Provider value={{ isDark, toggleDark, lang, setLang, t }}>
      {children}
    </AppSettingsCtx.Provider>
  );
}

const ToastCtx = createContext<{
  toast: (msg: string, type?: ToastType) => void;
}>({ toast: () => {} });
function useToast() {
  return useContext(ToastCtx);
}
function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const toast = useCallback((msg: string, type: ToastType = "success") => {
    const id = ++idRef.current;
    setToasts((p) => [...p, { id, type, msg }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);
  const icons: Record<string, string> = {
    success: "fa-check-circle",
    error: "fa-times-circle",
    info: "fa-info-circle",
    warning: "fa-exclamation-triangle",
  };
  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <i className={`fas ${icons[t.type]} toast-icon`} />
            <span className="toast-msg">{t.msg}</span>
            <button
              className="toast-close"
              onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function ConfirmDialog({
  title,
  msg,
  onConfirm,
  onCancel,
}: {
  title: string;
  msg: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="confirm-overlay">
      <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
        <h4>{title}</h4>
        <p>{msg}</p>
        <div className="confirm-btns">
          <button className="btn btn-outline" onClick={onCancel}>
            Batal
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
}

/* MODAL — only closes via X button, NOT by clicking overlay */
function Modal({
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="modal-overlay">
      <div
        className={`modal-content ${wide ? "modal-wide" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

const fmtDate = (d: string) =>
  d
    ? new Date(d).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
const fmtTime = (d: string) =>
  d
    ? new Date(d).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";
const fmtDateTime = (d: string) => (d ? `${fmtDate(d)} ${fmtTime(d)}` : "-");
const statusColor = (s: string) =>
  ({
    hadir: "success",
    on_duty: "success",
    active: "success",
    approved: "success",
    completed: "success",
    aman: "success",
    terlambat: "warning",
    pending: "warning",
    patroli: "info",
    break: "warning",
    ada_masalah: "warning",
    perhatian_khusus: "warning",
    sedang: "warning",
    tinggi: "warning",
    revision: "warning",
    masalah: "warning",
    perhatian: "warning",
    kritis: "danger",
    urgent: "danger",
    danger: "danger",
    rejected: "danger",
    tidak_hadir: "danger",
    off_duty: "default",
    inactive: "default",
    draft: "default",
    resolved: "info",
    false_alarm: "default",
    cancelled: "default",
    rendah: "info",
    normal: "info",
    returned: "success",
    expired: "warning",
    belum_ditempatkan: "warning",
    ditempatkan: "success",
    nonaktif: "danger",
  })[s] || "default";
const avatarUrl = (url: string | null) =>
  url && url.startsWith("http")
    ? url
    : "https://ui-avatars.com/api/?name=U&background=e2e8f0&color=64748b&size=80";

function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = getToken();
    const u = getUser();
    if (token && u) {
      setUser(u);
      initSocketIO(token);
    }
    setLoading(false);
    return () => disconnectSocket();
  }, []);
  return { user, loading };
}

// ============ LOGIN ============
function LoginPage() {
  const [nrp, setNrp] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.login(nrp, pin);
      nav("/");
      window.location.reload();
    } catch (err: any) {
      setError(err.message || "Login gagal");
    }
    setLoading(false);
  };
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <img
            src="/logo-ptsss.png"
            alt="PT Sopiak Satria Saga"
            style={{ width: 90, height: 90, objectFit: "contain" }}
          />
        </div>
        <h2>PT Sopiak Satria Saga</h2>
        <p className="login-sub">Admin Dashboard & Klien Portal</p>
        <form onSubmit={handle}>
          <input
            placeholder="NRP / ID / Kode Klien"
            value={nrp}
            onChange={(e) => setNrp(e.target.value)}
            required
          />
          <input
            placeholder="PIN (6 digit)"
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            required
          />
          {error && <div className="login-error">{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? "Loading..." : "Masuk"}
          </button>
          <p
            className="muted"
            style={{ textAlign: "center", marginTop: 10, fontSize: 11 }}
          >
            Klien: Gunakan Kode Klien untuk login
          </p>
        </form>
      </div>
    </div>
  );
}

// ============ SIDEBAR ============
function Sidebar() {
  const nav = useNavigate();
  const { isDark, toggleDark, lang, setLang, t } = useSettings();
  const [counts, setCounts] = useState({ pending: 0, panic: 0 });
  const refreshCounts = useCallback(async () => {
    try {
      const [lh, lk, pa] = await Promise.all([
        laporanHarianApi.list("status=pending"),
        laporanKejadianApi.list("status=pending"),
        panicApi.list("status=active"),
      ]);
      setCounts({
        pending: (lh?.length || 0) + (lk?.length || 0),
        panic: pa?.length || 0,
      });
    } catch {}
  }, []);
  useEffect(() => {
    refreshCounts();
    const unsub = onRealtimeEvent((ev) => {
      if (
        [
          "laporan:new",
          "laporan:validated",
          "panic:alert",
          "panic:resolved",
          "stats:update",
        ].includes(ev)
      )
        refreshCounts();
    });
    return unsub;
  }, []);
  const userRole = getUser()?.role || "anggota";
  const isKlien = userRole === "klien";
  const menu = isKlien
    ? [
        {
          s: "Monitoring",
          items: [
            { p: "/", i: "fa-th-large", l: t("dashboard") },
            { p: "/live-map", i: "fa-map-marked-alt", l: "Live Map Anggota" },
          ],
        },
        {
          s: t("operasional"),
          items: [
            { p: "/absensi", i: "fa-fingerprint", l: t("absensi") },
            { p: "/patroli", i: "fa-route", l: t("patroli") },
            { p: "/laporan-harian", i: "fa-file-alt", l: t("lap_harian") },
            {
              p: "/laporan-kejadian",
              i: "fa-exclamation-triangle",
              l: t("lap_kejadian"),
            },
          ],
        },
        {
          s: t("lainnya"),
          items: [
            {
              p: "/panic",
              i: "fa-bell",
              l: t("panic_alert"),
              b: counts.panic || undefined,
            },
            { p: "/export", i: "fa-download", l: t("export") },
          ],
        },
      ]
    : [
        {
          s: t("utama"),
          items: [
            { p: "/", i: "fa-th-large", l: t("dashboard") },
            { p: "/live-map", i: "fa-map-marked-alt", l: "Live Map" },
            { p: "/lokasi", i: "fa-building", l: t("lokasi") },
            { p: "/clients", i: "fa-user-tie", l: "Klien" },
            { p: "/personil", i: "fa-users", l: t("personil") },
          ],
        },
        {
          s: t("operasional"),
          items: [
            { p: "/absensi", i: "fa-fingerprint", l: t("absensi") },
            { p: "/patroli", i: "fa-route", l: t("patroli") },
            {
              p: "/laporan-harian",
              i: "fa-file-alt",
              l: t("lap_harian"),
              b: counts.pending || undefined,
            },
            {
              p: "/laporan-kejadian",
              i: "fa-exclamation-triangle",
              l: t("lap_kejadian"),
            },
            { p: "/serah-terima", i: "fa-handshake", l: t("serah_terima") },
            { p: "/geofence", i: "fa-shield-alt", l: "Geofence" },
          ],
        },
        {
          s: t("konfigurasi"),
          items: [
            { p: "/checkpoint", i: "fa-map-marker-alt", l: t("checkpoint") },
            { p: "/routes", i: "fa-project-diagram", l: t("rute_patroli") },
            { p: "/pos-jaga", i: "fa-map-pin", l: t("pos_jaga") },
            { p: "/jadwal", i: "fa-calendar-alt", l: t("jadwal_shift") },
            {
              p: "/shift-assignment",
              i: "fa-user-clock",
              l: t("penugasan_shift"),
            },
          ],
        },
        {
          s: t("lainnya"),
          items: [
            { p: "/broadcast", i: "fa-bullhorn", l: t("broadcast") },
            {
              p: "/panic",
              i: "fa-bell",
              l: t("panic_alert"),
              b: counts.panic || undefined,
            },
            { p: "/analytics", i: "fa-chart-bar", l: "Analytics" },
            { p: "/qr-generator", i: "fa-qrcode", l: "QR Generator" },
            { p: "/export", i: "fa-download", l: t("export") },
            { p: "/backup", i: "fa-database", l: t("backup") },
          ],
        },
      ];
  const allowedPaths = ROLE_MENUS[userRole] || ROLE_MENUS.anggota;
  const filteredMenu = menu
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => allowedPaths.includes(item.p)),
    }))
    .filter((section) => section.items.length > 0);
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <img
            src="/logo-ptsss.png"
            alt="Logo"
            style={{ width: 40, height: 40, objectFit: "contain" }}
          />
        </div>
        <div>
          <h2>PT Sopiak Satria Saga</h2>
          <small>
            {isKlien ? `Klien: ${getUser()?.nama || "Portal"}` : "Admin Panel"}
          </small>
        </div>
      </div>
      {filteredMenu.map((s) => (
        <div key={s.s} className="nav-section">
          <div className="nav-label">{s.s}</div>
          {s.items.map((i) => (
            <NavLink
              key={i.p}
              to={i.p}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
              end={i.p === "/"}
            >
              <i className={`fas ${i.i}`} />
              <span>{i.l}</span>
              {(i as any).b && (
                <span className="nav-badge">{(i as any).b}</span>
              )}
            </NavLink>
          ))}
        </div>
      ))}
      <div
        className="nav-section"
        style={{ borderTop: "1px solid rgba(255,255,255,.08)", paddingTop: 12 }}
      >
        <button className="nav-item" onClick={toggleDark}>
          <i className={`fas ${isDark ? "fa-sun" : "fa-moon"}`} />
          <span>{isDark ? t("light_mode") : t("dark_mode")}</span>
        </button>
        <button
          className="nav-item"
          onClick={() => setLang(lang === "id" ? "en" : "id")}
        >
          <i className="fas fa-globe" />
          <span>
            {t("bahasa")}: {lang.toUpperCase()}
          </span>
        </button>
      </div>
      <div
        className="nav-section"
        style={{
          marginTop: "auto",
          borderTop: "1px solid rgba(255,255,255,.08)",
          paddingTop: 16,
        }}
      >
        <button
          className="nav-item"
          onClick={() => {
            authApi.logout();
            nav("/login");
            window.location.reload();
          }}
        >
          <i className="fas fa-sign-out-alt" />
          <span>{t("logout")}</span>
        </button>
      </div>
    </aside>
  );
}

// ============ DASHBOARD ============
function DashboardPage() {
  const [s, setS] = useState<any>({});
  const [act, setAct] = useState<any[]>([]);
  const [weekly, setWeekly] = useState<any[]>([]);
  const { t } = useSettings();
  const loadDashboard = useCallback(async () => {
    try {
      const stats = await dashboardApi.stats();
      setS(stats);
      const absData = await absensiApi.today();
      setAct(Array.isArray(absData) ? absData.slice(0, 8) : []);
    } catch {}
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d.toISOString().split("T")[0]);
    }
    try {
      const weekData = await Promise.all(
        days.map(async (day) => {
          const d = await absensiApi.byDate(day);
          return {
            day: new Date(day).toLocaleDateString("id-ID", {
              weekday: "short",
              day: "2-digit",
            }),
            count: Array.isArray(d) ? d.length : 0,
          };
        }),
      );
      setWeekly(weekData);
    } catch {}
  }, []);
  useEffect(() => {
    loadDashboard();
    const unsub = onRealtimeEvent((ev) => {
      if (
        [
          "absensi:new",
          "patroli:update",
          "laporan:new",
          "panic:alert",
          "panic:resolved",
          "stats:update",
          "user:status",
        ].includes(ev)
      )
        loadDashboard();
    });
    return unsub;
  }, []);
  const maxW = Math.max(...weekly.map((w) => w.count), 1);
  const kpis = [
    {
      label: t("total_personil"),
      value: s.total_personil || s.total || 0,
      icon: "fa-users",
      color: "blue",
    },
    {
      label: t("sedang_bertugas"),
      value: s.on_duty || s.onDuty || 0,
      icon: "fa-user-check",
      color: "green",
    },
    {
      label: t("absensi_hari_ini"),
      value: s.absensi_today || s.absToday || 0,
      icon: "fa-fingerprint",
      color: "purple",
    },
    {
      label: t("laporan_pending"),
      value: s.pending_reports || s.pending || 0,
      icon: "fa-file-alt",
      color: "orange",
    },
    {
      label: t("panic_aktif"),
      value: s.active_panic || s.panic || 0,
      icon: "fa-bell",
      color: "red",
    },
    {
      label: t("lokasi_klien"),
      value: s.total_lokasi || s.lokasi || 0,
      icon: "fa-building",
      color: "blue",
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-th-large" />
          {t("dashboard")}
        </h1>
        <span className="muted">
          {new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>
      <div className="kpi-grid">
        {kpis.map((k, i) => (
          <div key={i} className={`kpi-card ${k.color}`}>
            <div className="kpi-icon">
              <i className={`fas ${k.icon}`} />
            </div>
            <div>
              <div className="kpi-val">{k.value}</div>
              <div className="kpi-label">{k.label}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="section-card">
          <h3 style={{ marginBottom: 12 }}>📊 {t("absensi_7hari")}</h3>
          <div className="bar-chart">
            {weekly.map((w, i) => (
              <div key={i} className="bar-col">
                <div className="bar-val">{w.count}</div>
                <div
                  className="bar-fill"
                  style={{
                    height: `${(w.count / maxW) * 140}px`,
                    background: "var(--primary)",
                  }}
                />
                <div className="bar-label">{w.day}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="section-card">
          <h3 style={{ marginBottom: 12 }}>📋 {t("aktivitas_terbaru")}</h3>
          <table>
            <thead>
              <tr>
                <th>Personil</th>
                <th>Tipe</th>
                <th>Waktu</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {act.map((a: any) => (
                <tr key={a.id}>
                  <td className="user-cell">
                    <img
                      className="avatar avatar-sm"
                      src={avatarUrl(a.users?.foto_url || a.foto_url)}
                    />
                    <span>{a.users?.nama || a.nama || "-"}</span>
                  </td>
                  <td>
                    <span
                      className={`badge badge-${a.tipe === "masuk" ? "success" : "info"}`}
                    >
                      {a.tipe}
                    </span>
                  </td>
                  <td>{fmtTime(a.waktu)}</td>
                  <td>
                    <span className={`badge badge-${statusColor(a.status)}`}>
                      {a.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============ LOKASI — with Map Picker & Klien Name Dropdown ============
function LokasiPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [klienUsers, setKlienUsers] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    nama: "",
    alamat: "",
    latitude: "-6.2088",
    longitude: "106.8456",
    radius: "500",
    status: "active",
    client_id: "",
  });
  const load = async () => {
    try {
      const d = await lokasiApi.list();
      setData(Array.isArray(d) ? d : []);
    } catch {}
    try {
      const u = await clientsApi.list();
      setKlienUsers(Array.isArray(u) ? u : []);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.data?.t === "lok-map")
        setForm((f: any) => ({
          ...f,
          latitude: e.data.lat,
          longitude: e.data.lng,
        }));
    };
    window.addEventListener("message", h);
    return () => window.removeEventListener("message", h);
  }, []);
  const openNew = () => {
    setEdit(null);
    setForm({
      nama: "",
      alamat: "",
      latitude: "-6.2088",
      longitude: "106.8456",
      radius: "500",
      status: "active",
      client_id: "",
    });
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nama: r.nama,
      alamat: r.alamat,
      latitude: String(r.latitude),
      longitude: String(r.longitude),
      radius: String(r.radius || 500),
      status: r.status,
      client_id: r.client_id ? String(r.client_id) : "",
    });
    setModal(true);
  };
  const handleKlienSelect = (klienId: string) => {
    const kl = klienUsers.find((k) => String(k.id) === klienId);
    if (kl)
      setForm((f) => ({ ...f, nama: kl.nama_klien, client_id: String(kl.id) }));
    else setForm((f) => ({ ...f, client_id: "" }));
  };
  const save = async () => {
    if (!form.nama) return toast("Nama lokasi wajib diisi", "warning");
    const payload: any = {
      nama: form.nama,
      alamat: form.alamat,
      latitude: parseFloat(form.latitude),
      longitude: parseFloat(form.longitude),
      radius: parseInt(form.radius) || 500,
      status: form.status,
      client_id: form.client_id ? parseInt(form.client_id) : null,
    };
    try {
      if (edit) {
        await lokasiApi.update(edit.id, payload);
        toast("Lokasi berhasil diperbarui");
      } else {
        await lokasiApi.create(payload);
        toast("Lokasi baru berhasil ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await lokasiApi.del(del.id);
      toast("Lokasi berhasil dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const filtered = data.filter(
    (r) =>
      !search ||
      r.nama?.toLowerCase().includes(search.toLowerCase()) ||
      r.alamat?.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-building" />
          Lokasi / Klien
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah Lokasi
        </button>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari lokasi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="muted">{filtered.length} lokasi</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Nama Lokasi</th>
              <th>Klien</th>
              <th>Alamat</th>
              <th>Koordinat</th>
              <th>Radius</th>
              <th>Status</th>
              <th>Dibuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const kl = klienUsers.find((k) => k.id == r.client_id);
              return (
                <tr key={r.id}>
                  <td>
                    <strong>{r.nama}</strong>
                  </td>
                  <td>
                    {kl ? (
                      <span className="badge badge-info">{kl.nama_klien}</span>
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                  <td>{r.alamat}</td>
                  <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                    {r.latitude?.toFixed?.(4)}, {r.longitude?.toFixed?.(4)}
                  </td>
                  <td>
                    <strong>{r.radius || 500}m</strong>
                  </td>
                  <td>
                    <span className={`badge badge-${statusColor(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>{fmtDate(r.created_at)}</td>
                  <td>
                    <div className="btn-group">
                      <button
                        className="btn-icon"
                        title="Edit"
                        onClick={() => openEdit(r)}
                      >
                        <i className="fas fa-pen" />
                      </button>
                      <button
                        className="btn-icon"
                        title="Hapus"
                        onClick={() => setDel(r)}
                        style={{ color: "var(--danger)" }}
                      >
                        <i className="fas fa-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">
                  Tidak ada data lokasi
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={edit ? "Edit Lokasi" : "Tambah Lokasi"}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Pilih Klien *</label>
            <select
              className="form-select"
              value={form.client_id}
              onChange={(e) => handleKlienSelect(e.target.value)}
            >
              <option value="">-- Pilih Klien --</option>
              {klienUsers.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama_klien} ({k.kode_klien})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nama Lokasi *</label>
            <input
              className="form-input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Nama lokasi / perusahaan klien"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Alamat *</label>
            <textarea
              className="form-textarea"
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              📍 Pilih Lokasi di Peta (klik pada peta)
            </label>
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 8,
                overflow: "hidden",
                height: 280,
                marginTop: 4,
              }}
            >
              <iframe
                title="lok-map"
                style={{ width: "100%", height: "100%", border: "none" }}
                srcDoc={`<!DOCTYPE html><html><head><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script><style>body{margin:0}#m{height:100vh}</style></head><body><div id="m"></div><script>var la=${form.latitude || 0},ln=${form.longitude || 0},r=${form.radius || 500};var m=L.map('m').setView([la||-0.5,ln||101.4],la?14:5);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(m);var mk=null,ci=null;function up(a,b){if(mk)m.removeLayer(mk);if(ci)m.removeLayer(ci);mk=L.marker([a,b]).addTo(m);ci=L.circle([a,b],{radius:r,color:'#3388ff',fillOpacity:0.12}).addTo(m)}if(la&&ln)up(la,ln);m.on('click',function(e){up(e.latlng.lat,e.latlng.lng);window.parent.postMessage({t:'lok-map',lat:e.latlng.lat.toFixed(6),lng:e.latlng.lng.toFixed(6)},'*')})<\/script></body></html>`}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input
                className="form-input"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input
                className="form-input"
                value={form.longitude}
                onChange={(e) =>
                  setForm({ ...form, longitude: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Radius Geofence (meter)</label>
            <input
              type="number"
              className="form-input"
              value={form.radius}
              onChange={(e) => setForm({ ...form, radius: e.target.value })}
              min="50"
              max="5000"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="form-chip-row">
              {["active", "inactive"].map((s) => (
                <button
                  key={s}
                  className={`form-chip ${form.status === s ? "active" : ""}`}
                  onClick={() => setForm({ ...form, status: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Lokasi?"
          msg={`"${del.nama}" akan dihapus permanen.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

// ============ PERSONIL — with Berkas/Document Detail Tab ============
function PersonilPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("");
  const [filterPenempatan, setFilterPenempatan] = useState("");
  const [filterLokasi, setFilterLokasi] = useState("");
  const [berkasModal, setBerkasModal] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<"info" | "berkas">("info");
  const emptyForm = {
    nrp: "",
    nama: "",
    no_hp: "",
    role: "anggota",
    shift: "06:00-14:00",
    lokasi_id: "",
    skor: "80",
    foto_url: "",
    no_ktp: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    alamat_rumah: "",
    pendidikan: "",
    jenis_kelamin: "L",
    golongan_darah: "",
    agama: "",
    catatan_personil: "",
    status_penempatan: "belum_ditempatkan",
  };
  const [form, setForm] = useState(emptyForm);
  const [berkasForm, setBerkasForm] = useState({
    berkas_ktp: "",
    berkas_ijazah: "",
    berkas_skck: "",
    berkas_sertifikat: "",
    berkas_cv: "",
  });
  const load = async () => {
    try {
      const d = await usersApi.list();
      setData(Array.isArray(d) ? d : []);
    } catch {}
    try {
      const d = await lokasiApi.list("status=active");
      setLokasi(Array.isArray(d) ? d : []);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const filtered = data.filter((u) => {
    const q = search.toLowerCase();
    return (
      (!q ||
        u.nama?.toLowerCase().includes(q) ||
        u.nrp?.toLowerCase().includes(q)) &&
      (!filterRole || u.role === filterRole) &&
      (!filterPenempatan || u.status_penempatan === filterPenempatan) &&
      (!filterLokasi || u.lokasi_id === filterLokasi)
    );
  });
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nrp: r.nrp,
      nama: r.nama,
      no_hp: r.no_hp || "",
      role: r.role,
      shift: r.shift || "06:00-14:00",
      lokasi_id: r.lokasi_id || "",
      skor: String(r.skor || 80),
      foto_url: r.foto_url || "",
      no_ktp: r.no_ktp || "",
      tempat_lahir: r.tempat_lahir || "",
      tanggal_lahir: r.tanggal_lahir?.split?.("T")?.[0] || "",
      alamat_rumah: r.alamat_rumah || "",
      pendidikan: r.pendidikan || "",
      jenis_kelamin: r.jenis_kelamin || "L",
      golongan_darah: r.golongan_darah || "",
      agama: r.agama || "",
      catatan_personil: r.catatan_personil || "",
      status_penempatan: r.status_penempatan || "belum_ditempatkan",
    });
    setModal(true);
  };
  const save = async () => {
    if (!form.nama || !form.nrp)
      return toast("Nama dan NRP wajib diisi", "warning");
    try {
      const payload: any = {
        nama: form.nama,
        no_hp: form.no_hp,
        role: form.role,
        shift: form.shift,
        lokasi_id: form.lokasi_id || null,
        skor: parseInt(form.skor),
        foto_url: form.foto_url || null,
        no_ktp: form.no_ktp || null,
        tempat_lahir: form.tempat_lahir || null,
        tanggal_lahir: form.tanggal_lahir || null,
        alamat_rumah: form.alamat_rumah || null,
        pendidikan: form.pendidikan || null,
        jenis_kelamin: form.jenis_kelamin || null,
        golongan_darah: form.golongan_darah || null,
        agama: form.agama || null,
        catatan_personil: form.catatan_personil || null,
        status_penempatan: form.lokasi_id
          ? "ditempatkan"
          : form.status_penempatan || "belum_ditempatkan",
      };
      if (edit) {
        await usersApi.update(edit.id, payload);
        toast(`Data ${form.nama} berhasil diperbarui`);
      } else {
        await authApi.register({ nrp: form.nrp, ...payload });
        toast(
          `${form.nama} (${form.role}) berhasil ditambahkan. Login: ${form.nrp} / PIN: 123456`,
        );
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await usersApi.del(del.id);
      toast(`${del.nama} berhasil dihapus`);
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const openBerkas = (u: any) => {
    setBerkasModal(u);
    setBerkasForm({
      berkas_ktp: u.berkas_ktp || "",
      berkas_ijazah: u.berkas_ijazah || "",
      berkas_skck: u.berkas_skck || "",
      berkas_sertifikat: u.berkas_sertifikat || "",
      berkas_cv: u.berkas_cv || "",
    });
  };
  const saveBerkas = async () => {
    try {
      await usersApi.updateBerkas(berkasModal.id, berkasForm);
      toast("Berkas personil berhasil diperbarui");
      setBerkasModal(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const roles = ["anggota", "komandan", "supervisor", "admin"];
  const shifts = ["06:00-14:00", "14:00-22:00", "22:00-06:00"];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-users" />
          Personil
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-user-plus" /> Tambah Personil
        </button>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari nama / NRP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="">Semua Role</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterPenempatan}
            onChange={(e) => setFilterPenempatan(e.target.value)}
          >
            <option value="">Semua Penempatan</option>
            <option value="belum_ditempatkan">Belum Ditempatkan</option>
            <option value="ditempatkan">Ditempatkan</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterLokasi}
            onChange={(e) => setFilterLokasi(e.target.value)}
          >
            <option value="">Semua Lokasi</option>
            {lokasi.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nama}
              </option>
            ))}
          </select>
          <span className="muted">{filtered.length} personil</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Personil</th>
              <th>NRP</th>
              <th>Role</th>
              <th>Lokasi</th>
              <th>Penempatan</th>
              <th>Shift</th>
              <th>No HP</th>
              <th>Status</th>
              <th>Skor</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="user-cell">
                    <img
                      className="avatar"
                      src={avatarUrl(u.foto_url)}
                      alt=""
                    />
                    <div>
                      <div className="user-name">{u.nama}</div>
                      <div className="user-sub">
                        Bergabung {fmtDate(u.tanggal_bergabung || u.created_at)}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <code>{u.nrp}</code>
                </td>
                <td>
                  <span
                    className={`badge badge-${u.role === "admin" ? "danger" : u.role === "supervisor" ? "purple" : u.role === "komandan" ? "info" : "default"}`}
                  >
                    {u.role}
                  </span>
                </td>
                <td>
                  {u.lokasi?.nama || u.lokasi_nama || (
                    <span className="muted">Belum</span>
                  )}
                </td>
                <td>
                  <span
                    className={`badge badge-${statusColor(u.status_penempatan || "belum_ditempatkan")}`}
                  >
                    {u.status_penempatan || "belum_ditempatkan"}
                  </span>
                </td>
                <td>{u.shift}</td>
                <td>{u.no_hp || "-"}</td>
                <td>
                  <span className={`status-dot ${u.status}`} />
                  {u.status?.replace("_", " ")}
                </td>
                <td>
                  <strong>{u.skor}</strong>
                </td>
                <td>
                  <div className="btn-group">
                    <button
                      className="btn-icon"
                      title="Detail"
                      onClick={() => {
                        setDetail(u);
                        setDetailTab("info");
                      }}
                    >
                      <i className="fas fa-eye" />
                    </button>
                    <button
                      className="btn-icon"
                      title="Berkas"
                      onClick={() => openBerkas(u)}
                      style={{ color: "var(--purple)" }}
                    >
                      <i className="fas fa-folder-open" />
                    </button>
                    <button
                      className="btn-icon"
                      title="Edit"
                      onClick={() => openEdit(u)}
                    >
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      title="Hapus"
                      onClick={() => setDel(u)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="empty-row">
                  Tidak ada data personil
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* DETAIL MODAL with TABS */}
      {detail && (
        <Modal title="Detail Personil" onClose={() => setDetail(null)} wide>
          <div style={{ textAlign: "center", marginBottom: 16 }}>
            <img
              className="avatar avatar-lg"
              src={avatarUrl(detail.foto_url)}
              style={{ width: 80, height: 80 }}
            />
            <h3 style={{ marginTop: 8 }}>{detail.nama}</h3>
            <span
              className={`badge badge-${detail.role === "admin" ? "danger" : "info"}`}
            >
              {detail.role}
            </span>{" "}
            <span
              className={`badge badge-${statusColor(detail.status_penempatan || "belum_ditempatkan")}`}
            >
              {detail.status_penempatan || "belum_ditempatkan"}
            </span>
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              marginBottom: 16,
              borderBottom: "2px solid var(--border)",
              paddingBottom: 8,
            }}
          >
            <button
              className={`form-chip ${detailTab === "info" ? "active" : ""}`}
              onClick={() => setDetailTab("info")}
            >
              📋 Info Personil
            </button>
            <button
              className={`form-chip ${detailTab === "berkas" ? "active" : ""}`}
              onClick={() => setDetailTab("berkas")}
            >
              📁 Berkas & Dokumen
            </button>
          </div>
          {detailTab === "info" && (
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">NRP</div>
                <div className="detail-value">{detail.nrp}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">No HP</div>
                <div className="detail-value">{detail.no_hp || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">No KTP</div>
                <div className="detail-value">{detail.no_ktp || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Jenis Kelamin</div>
                <div className="detail-value">
                  {detail.jenis_kelamin === "P" ? "Perempuan" : "Laki-laki"}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Tempat Lahir</div>
                <div className="detail-value">{detail.tempat_lahir || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Tanggal Lahir</div>
                <div className="detail-value">
                  {detail.tanggal_lahir ? fmtDate(detail.tanggal_lahir) : "-"}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Alamat Rumah</div>
                <div className="detail-value">{detail.alamat_rumah || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Pendidikan</div>
                <div className="detail-value">{detail.pendidikan || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Agama</div>
                <div className="detail-value">{detail.agama || "-"}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Golongan Darah</div>
                <div className="detail-value">
                  {detail.golongan_darah || "-"}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Shift</div>
                <div className="detail-value">{detail.shift}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Lokasi</div>
                <div className="detail-value">
                  {detail.lokasi?.nama || detail.lokasi_nama || "-"}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`status-dot ${detail.status}`} />
                  {detail.status}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Skor</div>
                <div className="detail-value">
                  <strong>{detail.skor}</strong>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Tanggal Bergabung</div>
                <div className="detail-value">
                  {fmtDate(detail.tanggal_bergabung || detail.created_at)}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Terakhir Online</div>
                <div className="detail-value">
                  {fmtDateTime(detail.last_seen)}
                </div>
              </div>
              {detail.catatan_personil && (
                <div className="detail-item" style={{ gridColumn: "1/-1" }}>
                  <div className="detail-label">Catatan</div>
                  <div className="detail-value">{detail.catatan_personil}</div>
                </div>
              )}
            </div>
          )}
          {detailTab === "berkas" && (
            <div>
              <p className="muted" style={{ marginBottom: 12 }}>
                📁 Folder Berkas: <strong>/personil/{detail.nrp}/</strong>
              </p>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">📄 KTP</div>
                  <div className="detail-value">
                    {detail.berkas_ktp ? (
                      <a
                        href={
                          detail.berkas_ktp.startsWith("http")
                            ? detail.berkas_ktp
                            : `${API_URL}/${detail.berkas_ktp}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-success"
                      >
                        ✅ Tersedia
                      </a>
                    ) : (
                      <span className="badge badge-default">Belum ada</span>
                    )}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">🎓 Ijazah</div>
                  <div className="detail-value">
                    {detail.berkas_ijazah ? (
                      <a
                        href={
                          detail.berkas_ijazah.startsWith("http")
                            ? detail.berkas_ijazah
                            : `${API_URL}/${detail.berkas_ijazah}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-success"
                      >
                        ✅ Tersedia
                      </a>
                    ) : (
                      <span className="badge badge-default">Belum ada</span>
                    )}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">📋 SKCK</div>
                  <div className="detail-value">
                    {detail.berkas_skck ? (
                      <a
                        href={
                          detail.berkas_skck.startsWith("http")
                            ? detail.berkas_skck
                            : `${API_URL}/${detail.berkas_skck}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-success"
                      >
                        ✅ Tersedia
                      </a>
                    ) : (
                      <span className="badge badge-default">Belum ada</span>
                    )}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">📑 Sertifikat</div>
                  <div className="detail-value">
                    {detail.berkas_sertifikat ? (
                      <a
                        href={
                          detail.berkas_sertifikat.startsWith("http")
                            ? detail.berkas_sertifikat
                            : `${API_URL}/${detail.berkas_sertifikat}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-success"
                      >
                        ✅ Tersedia
                      </a>
                    ) : (
                      <span className="badge badge-default">Belum ada</span>
                    )}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">📝 CV</div>
                  <div className="detail-value">
                    {detail.berkas_cv ? (
                      <a
                        href={
                          detail.berkas_cv.startsWith("http")
                            ? detail.berkas_cv
                            : `${API_URL}/${detail.berkas_cv}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="badge badge-success"
                      >
                        ✅ Tersedia
                      </a>
                    ) : (
                      <span className="badge badge-default">Belum ada</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: 12 }}
                onClick={() => openBerkas(detail)}
              >
                <i className="fas fa-upload" /> Upload/Edit Berkas
              </button>
            </div>
          )}
        </Modal>
      )}
      {/* BERKAS UPLOAD MODAL */}
      {berkasModal && (
        <Modal
          title={`📁 Berkas Personil — ${berkasModal.nama}`}
          onClose={() => setBerkasModal(null)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setBerkasModal(null)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={saveBerkas}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <p className="muted" style={{ marginBottom: 14 }}>
            Upload file berkas langsung (PDF, JPG, PNG). Folder berkas:{" "}
            <strong>/personil/{berkasModal.nrp}/</strong>
          </p>
          {[
            { k: "berkas_ktp", l: "📄 KTP", p: "Upload berkas KTP" },
            { k: "berkas_ijazah", l: "🎓 Ijazah", p: "Upload berkas ijazah" },
            { k: "berkas_skck", l: "📋 SKCK", p: "Upload berkas SKCK" },
            {
              k: "berkas_sertifikat",
              l: "📑 Sertifikat",
              p: "Upload berkas sertifikat",
            },
            { k: "berkas_cv", l: "📝 CV", p: "Upload berkas CV" },
          ].map((f) => (
            <div key={f.k} className="form-group">
              <label className="form-label">{f.l}</label>
              {(berkasForm as any)[f.k] && (
                <div style={{ marginBottom: 4 }}>
                  <a
                    href={
                      (berkasForm as any)[f.k].startsWith("http")
                        ? (berkasForm as any)[f.k]
                        : `${API_URL}/${(berkasForm as any)[f.k]}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="badge badge-success"
                    style={{ fontSize: 11 }}
                  >
                    ✅ File ada — klik untuk lihat
                  </a>
                </div>
              )}
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  className="form-input"
                  value={(berkasForm as any)[f.k]}
                  onChange={(e) =>
                    setBerkasForm({ ...berkasForm, [f.k]: e.target.value })
                  }
                  placeholder={`URL atau path file`}
                  style={{ flex: 1 }}
                />
                <label
                  className="btn btn-outline btn-sm"
                  style={{ cursor: "pointer", whiteSpace: "nowrap" }}
                >
                  <i className="fas fa-upload" /> Upload
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    style={{ display: "none" }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const res = await apiUploadFile(
                          `/api/data/upload?folder=personil/${berkasModal.nrp}`,
                          file,
                        );
                        setBerkasForm((prev) => ({ ...prev, [f.k]: res.url }));
                        toast(`${f.l} berhasil diupload`);
                      } catch (err: any) {
                        toast(err.message, "error");
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </Modal>
      )}
      {/* ADD/EDIT MODAL */}
      {modal && (
        <Modal
          title={edit ? "Edit Personil" : "Tambah Personil Baru"}
          onClose={() => setModal(false)}
          wide
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          {!edit && (
            <div
              style={{
                background: "var(--primary-light)",
                padding: 12,
                borderRadius: 8,
                marginBottom: 14,
                fontSize: 12,
                color: "var(--primary)",
              }}
            >
              <i className="fas fa-info-circle" /> Personil baru akan mendapat
              akun: NRP / PIN: 123456. Data berkas bisa dilengkapi nanti.
            </div>
          )}
          <h4 style={{ marginBottom: 10, color: "var(--primary)" }}>
            📋 Data Utama
          </h4>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nama *</label>
              <input
                className="form-input"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">NRP *</label>
              <input
                className="form-input"
                value={form.nrp}
                onChange={(e) => setForm({ ...form, nrp: e.target.value })}
                disabled={!!edit}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">No HP</label>
              <input
                className="form-input"
                value={form.no_hp}
                onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">No KTP</label>
              <input
                className="form-input"
                value={form.no_ktp}
                onChange={(e) => setForm({ ...form, no_ktp: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <div className="form-chip-row">
              {roles.map((r) => (
                <button
                  key={r}
                  className={`form-chip ${form.role === r ? "active" : ""}`}
                  onClick={() => setForm({ ...form, role: r })}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="form-row">
            {["anggota", "komandan"].includes(form.role) && (
            <div className="form-group">
              <label className="form-label">Shift (Jam Kerja)</label>
              <select
                className="form-select"
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value })}
              >
                {shifts.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <small className="muted">Hanya untuk Anggota & Komandan</small>
            </div>
            )}
            <div className="form-group">
              <label className="form-label">Penempatan di Perusahaan Klien</label>
              <select
                className="form-select"
                value={form.lokasi_id}
                onChange={(e) =>
                  setForm({ ...form, lokasi_id: e.target.value })
                }
              >
                <option value="">-- Belum Ditempatkan --</option>
                {lokasi.map((l) => (
                  <option key={l.id} value={l.id}>
                    📍 {l.nama}
                  </option>
                ))}
              </select>
              <small className="muted" style={{marginTop:4,display:'block'}}>Pilih perusahaan klien tempat personil akan ditugaskan</small>
            </div>
          </div>
          <h4 style={{ margin: "16px 0 10px", color: "var(--primary)" }}>
            👤 Data Pribadi (Opsional)
          </h4>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Jenis Kelamin</label>
              <div className="form-chip-row">
                {[
                  { v: "L", l: "Laki-laki" },
                  { v: "P", l: "Perempuan" },
                ].map((g) => (
                  <button
                    key={g.v}
                    className={`form-chip ${form.jenis_kelamin === g.v ? "active" : ""}`}
                    onClick={() => setForm({ ...form, jenis_kelamin: g.v })}
                  >
                    {g.l}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Golongan Darah</label>
              <select
                className="form-select"
                value={form.golongan_darah}
                onChange={(e) =>
                  setForm({ ...form, golongan_darah: e.target.value })
                }
              >
                <option value="">-</option>
                {["A", "B", "AB", "O"].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tempat Lahir</label>
              <input
                className="form-input"
                value={form.tempat_lahir}
                onChange={(e) =>
                  setForm({ ...form, tempat_lahir: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tanggal Lahir</label>
              <input
                className="form-input"
                type="date"
                value={form.tanggal_lahir}
                onChange={(e) =>
                  setForm({ ...form, tanggal_lahir: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Alamat Rumah</label>
            <textarea
              className="form-textarea"
              value={form.alamat_rumah}
              onChange={(e) =>
                setForm({ ...form, alamat_rumah: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Pendidikan</label>
              <select
                className="form-select"
                value={form.pendidikan}
                onChange={(e) =>
                  setForm({ ...form, pendidikan: e.target.value })
                }
              >
                <option value="">-</option>
                {["SD", "SMP", "SMA/SMK", "D3", "S1", "S2", "S3"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Agama</label>
              <select
                className="form-select"
                value={form.agama}
                onChange={(e) => setForm({ ...form, agama: e.target.value })}
              >
                <option value="">-</option>
                {[
                  "Islam",
                  "Kristen",
                  "Katolik",
                  "Hindu",
                  "Buddha",
                  "Konghucu",
                ].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Skor</label>
              <input
                className="form-input"
                type="number"
                value={form.skor}
                onChange={(e) => setForm({ ...form, skor: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Foto</label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="form-input"
                  value={form.foto_url}
                  onChange={(e) =>
                    setForm({ ...form, foto_url: e.target.value })
                  }
                  placeholder="URL foto..."
                  style={{ flex: 1 }}
                />
                <label
                  className="btn btn-outline btn-sm"
                  style={{ cursor: "pointer", whiteSpace: "nowrap" }}
                >
                  <i className="fas fa-camera" />
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const res = await apiUploadFile(
                          `/api/data/upload?folder=personil/${form.nrp || "temp"}`,
                          file,
                        );
                        setForm((f) => ({ ...f, foto_url: res.url }));
                        toast("Foto berhasil diupload");
                      } catch (err: any) {
                        toast(err.message, "error");
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Catatan Personil</label>
            <textarea
              className="form-textarea"
              value={form.catatan_personil}
              onChange={(e) =>
                setForm({ ...form, catatan_personil: e.target.value })
              }
            />
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Personil?"
          msg={`${del.nama} (${del.nrp}) akan dihapus.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

// ============ ABSENSI ============
function AbsensiPage() {
  const [data, setData] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filterTipe, setFilterTipe] = useState("");
  useEffect(() => {
    absensiApi
      .list()
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  const filtered = data.filter(
    (r) =>
      (!search ||
        (r.users?.nama || r.nama || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (r.users?.nrp || r.nrp || "")
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (!filterTipe || r.tipe === filterTipe),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-clipboard-check" />
          Absensi
        </h1>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari nama/NRP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterTipe}
            onChange={(e) => setFilterTipe(e.target.value)}
          >
            <option value="">Semua Tipe</option>
            <option value="masuk">Masuk</option>
            <option value="pulang">Pulang</option>
          </select>
          <span className="muted">{filtered.length} record</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Personil</th>
              <th>NRP</th>
              <th>Tipe</th>
              <th>Waktu</th>
              <th>Status</th>
              <th>Pos Jaga</th>
              <th>Alamat</th>
              <th>Koordinat</th>
              <th>Foto</th>
              <th>Dibuat</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(r.users?.foto_url)}
                  />
                  <span>{r.users?.nama || r.nama}</span>
                </td>
                <td>
                  <code>{r.users?.nrp || r.nrp || "-"}</code>
                </td>
                <td>
                  <span
                    className={`badge badge-${r.tipe === "masuk" ? "success" : "warning"}`}
                  >
                    {r.tipe}
                  </span>
                </td>
                <td>{fmtTime(r.waktu)}</td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>{r.pos_jaga || "-"}</td>
                <td
                  style={{
                    maxWidth: 150,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.alamat || "-"}
                </td>
                <td style={{ fontFamily: "monospace", fontSize: 11 }}>
                  {r.latitude
                    ? `${Number(r.latitude).toFixed(4)}, ${Number(r.longitude).toFixed(4)}`
                    : "-"}
                </td>
                <td>
                  {r.foto_url ? (
                    <img
                      src={r.foto_url}
                      className="foto-thumb"
                      style={{
                        width: 40,
                        height: 40,
                        objectFit: "cover",
                        borderRadius: 6,
                      }}
                    />
                  ) : (
                    "-"
                  )}
                </td>
                <td>{fmtDate(r.created_at)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="empty-row">
                  Tidak ada data absensi
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============ LAPORAN HARIAN ============
function LaporanHarianPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  useEffect(() => {
    laporanHarianApi
      .list()
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  const validate = async (id: string, status: string) => {
    try {
      await laporanHarianApi.validate(id, status, authApi.getUserId());
      toast(`Laporan ${status}`);
      setDetail(null);
      setData((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const counts: Record<string, number> = {};
  data.forEach((r) => {
    counts[r.status] = (counts[r.status] || 0) + 1;
  });
  const filtered = data.filter(
    (r) =>
      (!search ||
        (r.users?.nama || "").toLowerCase().includes(search.toLowerCase())) &&
      (!filterStatus || r.status === filterStatus),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-file-alt" />
          Laporan Harian
        </h1>
      </div>
      <div className="section-card" style={{ overflowX: "auto" }}>
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari pelapor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {["", "pending", "approved", "revision"].map((s) => (
            <button
              key={s}
              className={`form-chip ${filterStatus === s ? "active" : ""}`}
              onClick={() => setFilterStatus(s)}
            >
              {s || "Semua"} {s ? `(${counts[s] || 0})` : `(${data.length})`}
            </button>
          ))}
        </div>
        <table style={{ minWidth: 900 }}>
          <thead>
            <tr>
              <th>Pelapor</th>
              <th>Tanggal</th>
              <th>Kondisi</th>
              <th>Aktivitas</th>
              <th>Perhatian Khusus</th>
              <th>Status</th>
              <th>Foto</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(r.users?.foto_url)}
                  />
                  <span>{r.users?.nama}</span>
                </td>
                <td>{fmtDate(r.tanggal)}</td>
                <td>
                  <span className={`badge badge-${statusColor(r.kondisi)}`}>
                    {r.kondisi}
                  </span>
                </td>
                <td
                  style={{
                    maxWidth: 200,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.aktivitas || "-"}
                </td>
                <td
                  style={{
                    maxWidth: 180,
                    wordBreak: "break-word",
                    whiteSpace: "normal",
                  }}
                >
                  {r.perhatian_khusus || "-"}
                </td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  {r.foto_dokumentasi?.length > 0
                    ? `${r.foto_dokumentasi.length} 📷`
                    : "-"}
                </td>
                <td>
                  <button className="btn-icon" onClick={() => setDetail(r)}>
                    <i className="fas fa-eye" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">
                  Tidak ada laporan harian
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <Modal
          title="Detail Laporan Harian"
          onClose={() => setDetail(null)}
          footer={
            detail.status === "pending" ? (
              <>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => validate(detail.id, "revision")}
                >
                  <i className="fas fa-undo" /> Revisi
                </button>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => validate(detail.id, "approved")}
                >
                  <i className="fas fa-check" /> Setujui
                </button>
              </>
            ) : undefined
          }
        >
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Pelapor</div>
              <div className="detail-value">
                {detail.users?.nama} ({detail.users?.nrp})
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tanggal</div>
              <div className="detail-value">{fmtDate(detail.tanggal)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Kondisi</div>
              <div className="detail-value">
                <span className={`badge badge-${statusColor(detail.kondisi)}`}>
                  {detail.kondisi}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${statusColor(detail.status)}`}>
                  {detail.status}
                </span>
              </div>
            </div>
          </div>
          {detail.aktivitas && (
            <div className="detail-item" style={{ marginTop: 12 }}>
              <div className="detail-label">Aktivitas</div>
              <div className="detail-value" style={{ whiteSpace: "pre-wrap" }}>
                {detail.aktivitas}
              </div>
            </div>
          )}
          {detail.perhatian_khusus && (
            <div className="detail-item" style={{ marginTop: 12 }}>
              <div className="detail-label">Perhatian Khusus</div>
              <div className="detail-value" style={{ whiteSpace: "pre-wrap" }}>
                {detail.perhatian_khusus}
              </div>
            </div>
          )}
          {detail.foto_dokumentasi?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="detail-label">
                Foto Dokumentasi ({detail.foto_dokumentasi.length})
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                {detail.foto_dokumentasi.map((f: string, i: number) => (
                  <div
                    key={i}
                    style={{
                      position: "relative",
                      borderRadius: 8,
                      overflow: "hidden",
                      border: "1px solid var(--border)",
                      aspectRatio: "4/3",
                    }}
                  >
                    <img
                      src={f}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                      onClick={() => window.open(f, "_blank")}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: 4,
                        left: 4,
                        background: "rgba(0,0,0,0.6)",
                        color: "#fff",
                        fontSize: 10,
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      #{i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ============ LAPORAN KEJADIAN ============
function LaporanKejadianPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  useEffect(() => {
    laporanKejadianApi
      .list()
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  const validate = async (id: string, status: string) => {
    try {
      await laporanKejadianApi.validate(id, status, authApi.getUserId());
      toast(`Laporan ${status}`);
      setDetail(null);
      setData((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const filtered = data.filter(
    (r) =>
      (!search ||
        (r.users?.nama || "").toLowerCase().includes(search.toLowerCase())) &&
      (!filterStatus || r.status === filterStatus),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-exclamation-triangle" />
          Laporan Kejadian
        </h1>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari pelapor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {["", "pending", "approved", "revision"].map((s) => (
            <button
              key={s}
              className={`form-chip ${filterStatus === s ? "active" : ""}`}
              onClick={() => setFilterStatus(s)}
            >
              {s || "Semua"}
            </button>
          ))}
        </div>
        <table>
          <thead>
            <tr>
              <th>Pelapor</th>
              <th>Jenis</th>
              <th>Prioritas</th>
              <th>Lokasi</th>
              <th>Waktu</th>
              <th>Kronologi</th>
              <th>Bukti</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(r.users?.foto_url)}
                  />
                  <span>{r.users?.nama}</span>
                </td>
                <td>
                  <strong>{r.jenis}</strong>
                </td>
                <td>
                  <span className={`badge badge-${statusColor(r.prioritas)}`}>
                    {r.prioritas}
                  </span>
                </td>
                <td>{r.lokasi_text || "-"}</td>
                <td>{fmtDateTime(r.waktu_kejadian)}</td>
                <td
                  style={{
                    maxWidth: 200,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.kronologi || "-"}
                </td>
                <td>
                  {r.bukti_media?.length > 0
                    ? `${r.bukti_media.length} foto`
                    : "-"}
                </td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  <button className="btn-icon" onClick={() => setDetail(r)}>
                    <i className="fas fa-eye" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="empty-row">
                  Tidak ada laporan kejadian
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <Modal
          title="Detail Laporan Kejadian"
          onClose={() => setDetail(null)}
          footer={
            detail.status === "pending" ? (
              <>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => validate(detail.id, "revision")}
                >
                  <i className="fas fa-undo" /> Revisi
                </button>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => validate(detail.id, "approved")}
                >
                  <i className="fas fa-check" /> Setujui
                </button>
              </>
            ) : undefined
          }
        >
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Pelapor</div>
              <div className="detail-value">
                {detail.users?.nama} ({detail.users?.nrp})
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Jenis</div>
              <div className="detail-value">
                <strong>{detail.jenis}</strong>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Prioritas</div>
              <div className="detail-value">
                <span
                  className={`badge badge-${statusColor(detail.prioritas)}`}
                >
                  {detail.prioritas}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Waktu</div>
              <div className="detail-value">
                {fmtDateTime(detail.waktu_kejadian)}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Lokasi</div>
              <div className="detail-value">{detail.lokasi_text || "-"}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Koordinat</div>
              <div className="detail-value" style={{ fontFamily: "monospace" }}>
                {detail.latitude
                  ? `${Number(detail.latitude).toFixed(5)}, ${Number(detail.longitude).toFixed(5)}`
                  : "-"}
              </div>
            </div>
          </div>
          {detail.kronologi && (
            <div className="detail-item" style={{ marginTop: 12 }}>
              <div className="detail-label">Kronologi</div>
              <div className="detail-value" style={{ whiteSpace: "pre-wrap" }}>
                {detail.kronologi}
              </div>
            </div>
          )}
          {detail.bukti_media?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="detail-label">
                Bukti Media ({detail.bukti_media.length})
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                {detail.bukti_media.map((f: string, i: number) => (
                  <div
                    key={i}
                    style={{
                      position: "relative",
                      borderRadius: 8,
                      overflow: "hidden",
                      border: "1px solid var(--border)",
                      aspectRatio: "4/3",
                    }}
                  >
                    <img
                      src={f}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        cursor: "pointer",
                      }}
                      onClick={() => window.open(f, "_blank")}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: 4,
                        left: 4,
                        background: "rgba(0,0,0,0.6)",
                        color: "#fff",
                        fontSize: 10,
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      #{i + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
function PatroliPage() {
  const [data, setData] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [search, setSearch] = useState("");
  useEffect(() => {
    patroliApi
      .list()
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  const filtered = data.filter(
    (r) =>
      !search ||
      (r.users?.nama || "").toLowerCase().includes(search.toLowerCase()) ||
      (r.route_name || "").toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-route" />
          Riwayat Patroli
        </h1>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari petugas/rute..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Petugas</th>
              <th>NRP</th>
              <th>Rute</th>
              <th>Mulai</th>
              <th>Selesai</th>
              <th>Checkpoint</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(p.users?.foto_url)}
                  />
                  <span>{p.users?.nama || p.nama}</span>
                </td>
                <td>
                  <code>{p.users?.nrp || "-"}</code>
                </td>
                <td>{p.route_name || "-"}</td>
                <td>{fmtDateTime(p.start_time)}</td>
                <td>
                  {p.end_time ? (
                    fmtDateTime(p.end_time)
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
                <td>
                  {p.checkpoint_scanned || p.patrol_scans?.length || 0}/
                  {p.checkpoint_total || "?"}
                </td>
                <td>
                  <span className={`badge badge-${statusColor(p.status)}`}>
                    {p.status}
                  </span>
                </td>
                <td>
                  <button className="btn-icon" onClick={() => setDetail(p)}>
                    <i className="fas fa-eye" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">
                  Belum ada data patroli
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <Modal title="Detail Patroli" onClose={() => setDetail(null)}>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Petugas</div>
              <div className="detail-value">
                {detail.users?.nama} ({detail.users?.nrp})
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Rute</div>
              <div className="detail-value">{detail.route_name || "-"}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${statusColor(detail.status)}`}>
                  {detail.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Mulai</div>
              <div className="detail-value">
                {fmtDateTime(detail.start_time)}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Selesai</div>
              <div className="detail-value">
                {detail.end_time ? fmtDateTime(detail.end_time) : "-"}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Checkpoint</div>
              <div className="detail-value">
                {detail.checkpoint_scanned || 0}/{detail.checkpoint_total || 0}
              </div>
            </div>
          </div>
          {detail.patrol_scans?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div className="detail-label">Scan Log</div>
              <table style={{ marginTop: 6 }}>
                <thead>
                  <tr>
                    <th>Checkpoint</th>
                    <th>Waktu</th>
                    <th>Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.patrol_scans.map((s: any) => (
                    <tr key={s.id}>
                      <td>{s.checkpoints?.nama || s.checkpoint_nama || "-"}</td>
                      <td>{fmtTime(s.scan_time)}</td>
                      <td>
                        {s.foto_url ? (
                          <img src={s.foto_url} className="foto-thumb" />
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function SerahTerimaPage() {
  const [data, setData] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  useEffect(() => {
    serahTerimaApi
      .list()
      .then((d) => setData(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-handshake" />
          Serah Terima
        </h1>
      </div>
      <div className="section-card">
        <table>
          <thead>
            <tr>
              <th>Penyerah</th>
              <th>Penerima</th>
              <th>Kondisi</th>
              <th>Catatan</th>
              <th>Dikonfirmasi</th>
              <th>Waktu</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(r.user?.foto_url)}
                  />
                  <span>{r.user?.nama || r.dari_nama || "-"}</span>
                </td>
                <td>{r.penerima?.nama || r.ke_nama || "-"}</td>
                <td>
                  <span
                    className={`badge badge-${statusColor(r.kondisi_area)}`}
                  >
                    {r.kondisi_area}
                  </span>
                </td>
                <td
                  style={{
                    maxWidth: 200,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.catatan || "-"}
                </td>
                <td>{r.dikonfirmasi ? "✅" : "⏳"}</td>
                <td>{fmtDateTime(r.created_at)}</td>
                <td>
                  <button className="btn-icon" onClick={() => setDetail(r)}>
                    <i className="fas fa-eye" />
                  </button>
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  Belum ada serah terima
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <Modal title="Detail Serah Terima" onClose={() => setDetail(null)}>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Penyerah</div>
              <div className="detail-value">
                {detail.user?.nama || detail.dari_nama}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Penerima</div>
              <div className="detail-value">
                {detail.penerima?.nama || detail.ke_nama || "-"}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Kondisi</div>
              <div className="detail-value">
                <span
                  className={`badge badge-${statusColor(detail.kondisi_area)}`}
                >
                  {detail.kondisi_area}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Dikonfirmasi</div>
              <div className="detail-value">
                {detail.dikonfirmasi ? "✅ Ya" : "⏳ Belum"}
              </div>
            </div>
          </div>
          {detail.catatan && (
            <div className="detail-item" style={{ marginTop: 12 }}>
              <div className="detail-label">Catatan</div>
              <div className="detail-value">{detail.catatan}</div>
            </div>
          )}
          {detail.fotos?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="detail-label">Foto</div>
              <div className="foto-gallery" style={{ marginTop: 8 }}>
                {detail.fotos.map((f: string, i: number) => (
                  <img
                    key={i}
                    src={f}
                    style={{
                      width: 120,
                      height: 90,
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ============ CHECKPOINT — Auto QR, Lokasi Name Display ============
function CheckpointPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterLok, setFilterLok] = useState("");
  const emptyForm = {
    nama: "",
    area: "",
    lokasi_id: "",
    latitude: "",
    longitude: "",
    radius: "15",
    qr_code: "",
    status: "active",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      setData(await checkpointsApi.list());
    } catch {}
    try {
      setLokasi(await lokasiApi.list());
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.data?.t === "cp-map")
        setForm((f: any) => ({
          ...f,
          latitude: e.data.lat,
          longitude: e.data.lng,
        }));
    };
    window.addEventListener("message", h);
    return () => window.removeEventListener("message", h);
  }, []);
  const lokasiName = (id: string) =>
    lokasi.find((l: any) => l.id === id)?.nama || "-";
  const autoQR = (nama: string, lokId: string) => {
    const lok = lokasi.find((l: any) => l.id === lokId);
    const ln = (lok?.nama || "SITE").replace(/[^A-Z0-9]/gi, "").substring(0, 6);
    const cn = nama.replace(/[^A-Z0-9]/gi, "").substring(0, 8);
    const uid = Date.now().toString(36).toUpperCase().slice(-4);
    return `CP-${ln}-${cn}-${uid}`.toUpperCase();
  };
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nama: r.nama,
      area: r.area || "",
      lokasi_id: r.lokasi_id || "",
      latitude: String(r.latitude || ""),
      longitude: String(r.longitude || ""),
      radius: String(r.radius || 15),
      qr_code: r.qr_code || "",
      status: r.status,
    });
    setModal(true);
  };
  const save = async () => {
    try {
      const qr = form.qr_code || autoQR(form.nama, form.lokasi_id);
      const payload = {
        ...form,
        qr_code: qr,
        latitude: parseFloat(form.latitude) || 0,
        longitude: parseFloat(form.longitude) || 0,
        radius: parseInt(form.radius) || 15,
      };
      if (edit) {
        await checkpointsApi.update(edit.id, payload);
        toast("Checkpoint diperbarui");
      } else {
        await checkpointsApi.create(payload);
        toast("Checkpoint ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await checkpointsApi.del(del.id);
      toast("Checkpoint dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const filtered = data.filter(
    (r) =>
      (!filterLok || r.lokasi_id === filterLok) &&
      (!search || r.nama?.toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-map-marker-alt" />
          Checkpoint
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah
        </button>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari checkpoint..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterLok}
            onChange={(e) => setFilterLok(e.target.value)}
          >
            <option value="">Semua Lokasi</option>
            {lokasi.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nama}
              </option>
            ))}
          </select>
          <span className="muted">{filtered.length} checkpoint</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Lokasi/Klien</th>
              <th>Area</th>
              <th>Koordinat</th>
              <th>Radius</th>
              <th>QR Code</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.nama}</strong>
                </td>
                <td>{lokasiName(r.lokasi_id)}</td>
                <td>{r.area || "-"}</td>
                <td style={{ fontFamily: "monospace", fontSize: 11 }}>
                  {r.latitude?.toFixed?.(4)}, {r.longitude?.toFixed?.(4)}
                </td>
                <td>{r.radius}m</td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <code style={{ fontSize: 10 }}>{r.qr_code}</code>
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=50x50&data=${encodeURIComponent(r.qr_code)}`} 
                      alt="QR"
                      style={{ width: 40, height: 40, borderRadius: 4, background: '#fff', padding: 2 }}
                    />
                  </div>
                </td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  <div className="btn-group">
                    <button className="btn-icon" onClick={() => openEdit(r)}>
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => setDel(r)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={`${edit ? "Edit" : "Tambah"} Checkpoint`}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Lokasi / Klien *</label>
            <select
              className="form-select"
              value={form.lokasi_id}
              onChange={(e) => setForm({ ...form, lokasi_id: e.target.value })}
            >
              <option value="">-- Pilih Lokasi --</option>
              {lokasi.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nama Checkpoint *</label>
              <input
                className="form-input"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Area</label>
              <input
                className="form-input"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="cth: Gedung A"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">📍 Pilih di Peta</label>
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 8,
                overflow: "hidden",
                height: 220,
                marginTop: 4,
              }}
            >
              <iframe
                title="cp-map"
                style={{ width: "100%", height: "100%", border: "none" }}
                srcDoc={`<!DOCTYPE html><html><head><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script><style>body{margin:0}#m{height:100vh}</style></head><body><div id="m"></div><script>var la=${form.latitude || 0},ln=${form.longitude || 0};var m=L.map('m').setView([la||-0.5,ln||101.4],la?16:5);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(m);var mk=null;if(la&&ln)mk=L.marker([la,ln]).addTo(m);m.on('click',function(e){if(mk)m.removeLayer(mk);mk=L.marker([e.latlng.lat,e.latlng.lng]).addTo(m);window.parent.postMessage({t:'cp-map',lat:e.latlng.lat.toFixed(6),lng:e.latlng.lng.toFixed(6)},'*')})<\/script></body></html>`}
              />
            </div>
          </div>
          <p className="muted" style={{ fontSize: 11, margin: '8px 0', padding: '8px 12px', background: 'var(--primary-light)', borderRadius: 8 }}>💡 Klik pada peta di atas untuk menentukan koordinat otomatis, atau isi manual di bawah</p>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input
                className="form-input"
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input
                className="form-input"
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) =>
                  setForm({ ...form, longitude: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Radius (m)</label>
              <input
                className="form-input"
                type="number"
                value={form.radius}
                onChange={(e) => setForm({ ...form, radius: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">
              QR Code{" "}
              <small className="muted">
                (kosongkan = auto-generate unik berdasarkan nama lokasi)
              </small>
            </label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <input
                className="form-input"
                value={form.qr_code}
                onChange={(e) => setForm({ ...form, qr_code: e.target.value })}
                placeholder="Otomatis jika kosong"
              />
              {form.qr_code && (
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(form.qr_code)}`} 
                  alt="QR Preview"
                  style={{ width: 40, height: 40, borderRadius: 4, background: '#fff', padding: 2, border: '1px solid var(--border)' }}
                />
              )}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="form-chip-row">
              {["active", "inactive"].map((s) => (
                <button
                  key={s}
                  className={`form-chip ${form.status === s ? "active" : ""}`}
                  onClick={() => setForm({ ...form, status: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Checkpoint?"
          msg={`"${del.nama}" akan dihapus.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

// ============ ROUTES — Select checkpoints from selected lokasi ============
function RoutesPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [checkpoints, setCheckpoints] = useState<any[]>([]);
  const [jadwalList, setJadwalList] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [search, setSearch] = useState("");
  const emptyForm = {
    nama: "",
    lokasi_id: "",
    checkpoint_ids: [] as string[],
    waktu_estimasi: "30",
    assigned_shift: "",
    status: "active",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      setData(await routesApi.list());
    } catch {}
    try {
      setLokasi(await lokasiApi.list());
    } catch {}
    try {
      setCheckpoints(await checkpointsApi.list());
    } catch {}
    try {
      setJadwalList(await jadwalApi.list());
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const lokasiName = (id: string) =>
    lokasi.find((l: any) => l.id === id)?.nama || "-";
  const filteredCp = checkpoints.filter(
    (c: any) => c.lokasi_id === form.lokasi_id && c.status === "active",
  );
  const filteredShifts = jadwalList.filter(
    (s: any) => s.lokasi_id === form.lokasi_id,
  );
  const toggleCp = (cpId: string) => {
    setForm((f) => ({
      ...f,
      checkpoint_ids: f.checkpoint_ids.includes(cpId)
        ? f.checkpoint_ids.filter((i) => i !== cpId)
        : [...f.checkpoint_ids, cpId],
    }));
  };
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nama: r.nama,
      lokasi_id: r.lokasi_id || "",
      checkpoint_ids: r.checkpoint_ids || [],
      waktu_estimasi: String(r.waktu_estimasi || 30),
      assigned_shift: r.assigned_shift || "",
      status: r.status,
    });
    setModal(true);
  };
  const save = async () => {
    try {
      const payload = {
        ...form,
        waktu_estimasi: parseInt(form.waktu_estimasi) || 30,
      };
      if (edit) {
        await routesApi.update(edit.id, payload);
        toast("Rute diperbarui");
      } else {
        await routesApi.create(payload);
        toast("Rute ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await routesApi.del(del.id);
      toast("Rute dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const filtered = data.filter(
    (r) => !search || r.nama?.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-project-diagram" />
          Rute Patroli
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah
        </button>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari rute..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Nama Rute</th>
              <th>Lokasi/Klien</th>
              <th>Checkpoint</th>
              <th>Estimasi</th>
              <th>Shift</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.nama}</strong>
                </td>
                <td>{lokasiName(r.lokasi_id)}</td>
                <td>{(r.checkpoint_ids || []).length} titik</td>
                <td>{r.waktu_estimasi} mnt</td>
                <td>{r.assigned_shift || "-"}</td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  <div className="btn-group">
                    <button className="btn-icon" onClick={() => openEdit(r)}>
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => setDel(r)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={`${edit ? "Edit" : "Tambah"} Rute Patroli`}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">
              Lokasi / Klien *{" "}
              <small className="muted">
                (pilih dulu, baru checkpoint muncul)
              </small>
            </label>
            <select
              className="form-select"
              value={form.lokasi_id}
              onChange={(e) =>
                setForm({
                  ...form,
                  lokasi_id: e.target.value,
                  checkpoint_ids: [],
                })
              }
            >
              <option value="">-- Pilih Lokasi --</option>
              {lokasi.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nama Rute *</label>
            <input
              className="form-input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
            />
          </div>
          {form.lokasi_id && (
            <div className="form-group">
              <label className="form-label">
                Pilih Checkpoint ({form.checkpoint_ids.length} dipilih)
              </label>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 6,
                  marginTop: 4,
                }}
              >
                {filteredCp.length > 0 ? (
                  filteredCp.map((c) => (
                    <button
                      key={c.id}
                      className={`form-chip ${form.checkpoint_ids.includes(c.id) ? "active" : ""}`}
                      onClick={() => toggleCp(c.id)}
                    >
                      <i
                        className={`fas fa-${form.checkpoint_ids.includes(c.id) ? "check-circle" : "circle"}`}
                        style={{ marginRight: 4 }}
                      />
                      {c.nama}
                    </button>
                  ))
                ) : (
                  <span className="muted" style={{padding:'12px',background:'var(--warning-light)',borderRadius:8,display:'block',width:'100%'}}>
                    {form.lokasi_id ? "⚠️ Tidak ada checkpoint aktif untuk lokasi ini. Buat dulu di menu Checkpoint." : "👆 Pilih Lokasi/Klien dulu untuk melihat daftar checkpoint."}
                  </span>
                )}
              </div>
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Estimasi (menit)</label>
              <input
                className="form-input"
                type="number"
                value={form.waktu_estimasi}
                onChange={(e) =>
                  setForm({ ...form, waktu_estimasi: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Shift</label>
              <select
                className="form-select"
                value={form.assigned_shift}
                onChange={(e) =>
                  setForm({ ...form, assigned_shift: e.target.value })
                }
              >
                <option value="">-- Semua Shift --</option>
                {filteredShifts.length > 0 ? (
                  filteredShifts.map((s) => (
                    <option
                      key={s.id}
                      value={`${s.waktu_mulai}-${s.waktu_selesai}`}
                    >
                      {s.nama} ({s.waktu_mulai}-{s.waktu_selesai})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="06:00-14:00">06:00-14:00</option>
                    <option value="14:00-22:00">14:00-22:00</option>
                    <option value="22:00-06:00">22:00-06:00</option>
                  </>
                )}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="form-chip-row">
              {["active", "inactive"].map((s) => (
                <button
                  key={s}
                  className={`form-chip ${form.status === s ? "active" : ""}`}
                  onClick={() => setForm({ ...form, status: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Rute?"
          msg={`"${del.nama}" akan dihapus.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

// ============ POS JAGA, JADWAL, SHIFT ASSIGNMENT, BROADCAST ============
function PosJagaPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const emptyForm = {
    nama: "",
    lokasi_id: "",
    radius: "100",
    latitude: "",
    longitude: "",
    status: "active",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      setData(await posJagaApi.list());
    } catch {}
    try {
      setLokasi(await lokasiApi.list());
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.data?.t === "pj-map")
        setForm((f: any) => ({
          ...f,
          latitude: e.data.lat,
          longitude: e.data.lng,
        }));
    };
    window.addEventListener("message", h);
    return () => window.removeEventListener("message", h);
  }, []);
  const lokasiName = (id: string) =>
    lokasi.find((l: any) => l.id === id)?.nama || "-";
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nama: r.nama,
      lokasi_id: r.lokasi_id || "",
      radius: String(r.radius || 100),
      latitude: String(r.latitude || ""),
      longitude: String(r.longitude || ""),
      status: r.status,
    });
    setModal(true);
  };
  const save = async () => {
    try {
      const payload = {
        ...form,
        radius: parseInt(form.radius) || 100,
        latitude: parseFloat(form.latitude) || null,
        longitude: parseFloat(form.longitude) || null,
      };
      if (edit) {
        await posJagaApi.update(edit.id, payload);
        toast("Pos Jaga diperbarui");
      } else {
        await posJagaApi.create(payload);
        toast("Pos Jaga ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await posJagaApi.del(del.id);
      toast("Pos Jaga dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-map-pin" />
          Pos Jaga
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah
        </button>
      </div>
      <div className="section-card">
        <p className="muted" style={{ marginBottom: 12, fontSize: 12 }}>
          <i className="fas fa-info-circle" />{" "}
          <strong>Perbedaan Pos Jaga vs Checkpoint:</strong>
          <br />
          <br />
          🏢 <strong>Pos Jaga</strong> = Tempat berjaga tetap (gate, lobby,
          parkir). Anggota <em>berdiam</em> di pos ini dan harus tetap dalam
          radius pos. Absensi dilakukan dari pos jaga. Contoh: Gate Utama,
          Parkir Basement, Lobby Lt.1
          <br />
          <br />
          📍 <strong>Checkpoint</strong> = Titik yang harus di-scan saat{" "}
          <em>patroli keliling</em>. Anggota berjalan menuju checkpoint, scan
          QR, lalu lanjut ke checkpoint berikutnya sesuai rute. Contoh: Gudang
          A, Area Loading, Server Room
        </p>
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Lokasi/Klien</th>
              <th>Radius</th>
              <th>Koordinat</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.nama}</strong>
                </td>
                <td>{lokasiName(r.lokasi_id)}</td>
                <td>{r.radius}m</td>
                <td style={{ fontFamily: "monospace", fontSize: 11 }}>
                  {r.latitude?.toFixed?.(4)}, {r.longitude?.toFixed?.(4)}
                </td>
                <td>
                  <span className={`badge badge-${statusColor(r.status)}`}>
                    {r.status}
                  </span>
                </td>
                <td>
                  <div className="btn-group">
                    <button className="btn-icon" onClick={() => openEdit(r)}>
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => setDel(r)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={`${edit ? "Edit" : "Tambah"} Pos Jaga`}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Lokasi / Klien *</label>
            <select
              className="form-select"
              value={form.lokasi_id}
              onChange={(e) => setForm({ ...form, lokasi_id: e.target.value })}
            >
              <option value="">-- Pilih --</option>
              {lokasi.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nama Pos Jaga *</label>
            <input
              className="form-input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">
              📍 Pilih di Peta (klik pada peta)
            </label>
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 8,
                overflow: "hidden",
                height: 220,
                marginTop: 4,
              }}
            >
              <iframe
                title="pj-map"
                style={{ width: "100%", height: "100%", border: "none" }}
                srcDoc={`<!DOCTYPE html><html><head><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script><style>body{margin:0}#m{height:100vh}</style></head><body><div id="m"></div><script>var la=${form.latitude || 0},ln=${form.longitude || 0},r=${form.radius || 100};var m=L.map('m').setView([la||-0.5,ln||101.4],la?16:5);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(m);var mk=null,ci=null;function up(a,b){if(mk)m.removeLayer(mk);if(ci)m.removeLayer(ci);mk=L.marker([a,b]).addTo(m);ci=L.circle([a,b],{radius:r,color:'#e74c3c',fillOpacity:0.12}).addTo(m)}if(la&&ln)up(la,ln);m.on('click',function(e){up(e.latlng.lat,e.latlng.lng);window.parent.postMessage({t:'pj-map',lat:e.latlng.lat.toFixed(6),lng:e.latlng.lng.toFixed(6)},'*')})<\/script></body></html>`}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input
                className="form-input"
                type="number"
                step="any"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input
                className="form-input"
                type="number"
                step="any"
                value={form.longitude}
                onChange={(e) =>
                  setForm({ ...form, longitude: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Radius (m)</label>
              <input
                className="form-input"
                type="number"
                value={form.radius}
                onChange={(e) => setForm({ ...form, radius: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="form-chip-row">
              {["active", "inactive"].map((s) => (
                <button
                  key={s}
                  className={`form-chip ${form.status === s ? "active" : ""}`}
                  onClick={() => setForm({ ...form, status: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Pos Jaga?"
          msg={`"${del.nama}" akan dihapus.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

function JadwalPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const emptyForm = {
    nama: "",
    lokasi_id: "",
    waktu_mulai: "06:00",
    waktu_selesai: "14:00",
    warna: "#2980b9",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      setData(await jadwalApi.list());
    } catch {}
    try {
      setLokasi(await lokasiApi.list());
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const lokasiName = (id: string) =>
    lokasi.find((l: any) => l.id === id)?.nama || "-";
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      nama: r.nama,
      lokasi_id: r.lokasi_id || "",
      waktu_mulai: r.waktu_mulai || "06:00",
      waktu_selesai: r.waktu_selesai || "14:00",
      warna: r.warna || "#2980b9",
    });
    setModal(true);
  };
  const save = async () => {
    try {
      if (edit) {
        await jadwalApi.update(edit.id, form);
        toast("Jadwal Shift diperbarui");
      } else {
        await jadwalApi.create(form);
        toast("Jadwal Shift ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await jadwalApi.del(del.id);
      toast("Jadwal dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-calendar-alt" />
          Jadwal Shift
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah
        </button>
      </div>
      <div className="section-card">
        <p className="muted" style={{ marginBottom: 12, fontSize: 12 }}>
          <i className="fas fa-info-circle" /> <strong>Jadwal Shift</strong> =
          Mendefinisikan jam kerja di setiap lokasi klien. Contoh: "Shift Pagi"
          jam 06:00-14:00 di PT Chevron.
          <br />
          <br />
          📌 <strong>Langkah-langkah:</strong>
          <br />
          1️⃣ Pilih Lokasi/Klien tempat shift berlaku
          <br />
          2️⃣ Beri nama shift (mis: "Shift Pagi", "Shift Malam")
          <br />
          3️⃣ Tentukan jam mulai dan selesai
          <br />
          4️⃣ Setelah jadwal dibuat, buka menu <strong>
            Penugasan Shift
          </strong>{" "}
          untuk menugaskan personil ke shift ini pada tanggal tertentu
        </p>
        <table>
          <thead>
            <tr>
              <th>Nama Shift</th>
              <th>Lokasi/Klien</th>
              <th>Mulai</th>
              <th>Selesai</th>
              <th>Durasi</th>
              <th>Warna</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => {
              const durasi = (() => {
                const [h1, m1] = (r.waktu_mulai || "06:00")
                  .split(":")
                  .map(Number);
                const [h2, m2] = (r.waktu_selesai || "14:00")
                  .split(":")
                  .map(Number);
                let d = h2 * 60 + m2 - (h1 * 60 + m1);
                if (d <= 0) d += 1440;
                return `${Math.floor(d / 60)}j ${d % 60}m`;
              })();
              return (
                <tr key={r.id}>
                  <td>
                    <strong>{r.nama}</strong>
                  </td>
                  <td>{lokasiName(r.lokasi_id)}</td>
                  <td>{r.waktu_mulai}</td>
                  <td>{r.waktu_selesai}</td>
                  <td>{durasi}</td>
                  <td>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <div
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 4,
                          background: r.warna,
                        }}
                      />
                      <small className="muted">{r.warna}</small>
                    </div>
                  </td>
                  <td>
                    <div className="btn-group">
                      <button className="btn-icon" onClick={() => openEdit(r)}>
                        <i className="fas fa-pen" />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => setDel(r)}
                        style={{ color: "var(--danger)" }}
                      >
                        <i className="fas fa-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={`${edit ? "Edit" : "Tambah"} Jadwal Shift`}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Lokasi / Klien *</label>
            <select
              className="form-select"
              value={form.lokasi_id}
              onChange={(e) => setForm({ ...form, lokasi_id: e.target.value })}
            >
              <option value="">-- Pilih --</option>
              {lokasi.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Nama Shift *</label>
            <input
              className="form-input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="cth: Shift Pagi"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Waktu Mulai</label>
              <input
                className="form-input"
                type="time"
                value={form.waktu_mulai}
                onChange={(e) =>
                  setForm({ ...form, waktu_mulai: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Waktu Selesai</label>
              <input
                className="form-input"
                type="time"
                value={form.waktu_selesai}
                onChange={(e) =>
                  setForm({ ...form, waktu_selesai: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Warna</label>
              <input
                type="color"
                value={form.warna}
                onChange={(e) => setForm({ ...form, warna: e.target.value })}
                style={{
                  width: 50,
                  height: 36,
                  border: "none",
                  cursor: "pointer",
                }}
              />
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Jadwal?"
          msg={`"${del.nama}" akan dihapus.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

function ShiftAssignmentPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [posJaga, setPosJaga] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [filterDate, setFilterDate] = useState("");
  const emptyForm = {
    tanggal: new Date().toISOString().split("T")[0],
    user_id: "",
    shift_id: "",
    pos_jaga_id: "",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      setData(await shiftAssignApi.list());
    } catch {}
    try {
      setUsers(await usersApi.list());
    } catch {}
    try {
      setShifts(await jadwalApi.list());
    } catch {}
    try {
      setPosJaga(await posJagaApi.list());
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const userName = (id: string) => {
    const u = users.find((u: any) => u.id === id);
    return u ? `${u.nama} (${u.nrp})` : "-";
  };
  const shiftName = (id: string) => {
    const s = shifts.find((s: any) => s.id === id);
    return s ? `${s.nama} (${s.waktu_mulai}-${s.waktu_selesai})` : "-";
  };
  const posName = (id: string) =>
    posJaga.find((p: any) => p.id === id)?.nama || "-";
  const anggota = users.filter((u: any) =>
    ["anggota", "komandan"].includes(u.role),
  );
  const filtered = filterDate
    ? data.filter((r) => r.tanggal?.startsWith(filterDate))
    : data;
  const openNew = () => {
    setEdit(null);
    setForm(emptyForm);
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      tanggal: r.tanggal?.split?.("T")?.[0] || "",
      user_id: r.user_id || "",
      shift_id: r.shift_id || "",
      pos_jaga_id: r.pos_jaga_id || "",
    });
    setModal(true);
  };
  const save = async () => {
    try {
      if (edit) {
        await shiftAssignApi.update(edit.id, form);
        toast("Penugasan diperbarui");
      } else {
        await shiftAssignApi.create(form);
        toast("Penugasan ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await shiftAssignApi.del(del.id);
      toast("Penugasan dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-user-clock" />
          Penugasan Shift
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah
        </button>
      </div>
      <div className="section-card">
        <p className="muted" style={{ marginBottom: 12, fontSize: 12 }}>
          <i className="fas fa-info-circle" />{" "}
          <strong>Cara kerja Penugasan Shift:</strong>
          <br />
          <br />
          📌 <strong>Langkah-langkah:</strong>
          <br />
          1️⃣ Pilih <strong>tanggal</strong> penugasan
          <br />
          2️⃣ Pilih <strong>personil</strong> (anggota/komandan) yang akan
          ditugaskan
          <br />
          3️⃣ Pilih <strong>shift</strong> yang sudah dibuat di menu Jadwal Shift
          (otomatis menentukan jam kerja)
          <br />
          4️⃣ <em>Opsional:</em> Pilih <strong>Pos Jaga</strong> — lokasi tepat
          dimana personil bertugas
          <br />
          <br />
          💡 Personil yang ditugaskan otomatis terikat ke lokasi dari shift yang
          dipilih. Radius geofence mengikuti lokasi tersebut.
        </p>
        <div className="filters-row">
          <input
            type="date"
            className="form-input"
            style={{ width: "auto" }}
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
          <span className="muted">{filtered.length} penugasan</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Personil</th>
              <th>Shift</th>
              <th>Pos Jaga</th>
              <th>Dibuat</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{fmtDate(r.tanggal)}</strong>
                </td>
                <td>{userName(r.user_id)}</td>
                <td>{shiftName(r.shift_id)}</td>
                <td>{posName(r.pos_jaga_id)}</td>
                <td>{fmtDate(r.created_at)}</td>
                <td>
                  <div className="btn-group">
                    <button className="btn-icon" onClick={() => openEdit(r)}>
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      onClick={() => setDel(r)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">
                  Tidak ada data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={`${edit ? "Edit" : "Tambah"} Penugasan`}
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Tanggal *</label>
            <input
              className="form-input"
              type="date"
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Personil *</label>
            <select
              className="form-select"
              value={form.user_id}
              onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            >
              <option value="">-- Pilih --</option>
              {anggota.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama} ({u.nrp}) — {u.role}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Shift *</label>
            <select
              className="form-select"
              value={form.shift_id}
              onChange={(e) => setForm({ ...form, shift_id: e.target.value })}
            >
              <option value="">-- Pilih --</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} ({s.waktu_mulai}-{s.waktu_selesai})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Pos Jaga (opsional)</label>
            <select
              className="form-select"
              value={form.pos_jaga_id}
              onChange={(e) =>
                setForm({ ...form, pos_jaga_id: e.target.value })
              }
            >
              <option value="">-- Tidak ada --</option>
              {posJaga.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Penugasan?"
          msg="Data penugasan akan dihapus."
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

function BroadcastPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    judul: "",
    pesan: "",
    prioritas: "normal",
    target: "all",
  });
  const load = async () => {
    try {
      const d = await broadcastsApi.list();
      setData(Array.isArray(d) ? d : []);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const send = async () => {
    try {
      const uid = authApi.getUserId();
      await broadcastsApi.create({ pengirim_id: uid, ...form });
      toast("Broadcast dikirim 📢");
      setModal(false);
      setForm({ judul: "", pesan: "", prioritas: "normal", target: "all" });
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-bullhorn" />
          Broadcast
        </h1>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          <i className="fas fa-paper-plane" /> Kirim
        </button>
      </div>
      <div className="section-card">
        <table>
          <thead>
            <tr>
              <th>Judul</th>
              <th>Pesan</th>
              <th>Pengirim</th>
              <th>Prioritas</th>
              <th>Target</th>
              <th>Waktu</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.judul}</strong>
                </td>
                <td
                  style={{
                    maxWidth: 300,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.pesan}
                </td>
                <td>{r.pengirim?.nama || r.pengirim_nama || "-"}</td>
                <td>
                  <span className={`badge badge-${statusColor(r.prioritas)}`}>
                    {r.prioritas}
                  </span>
                </td>
                <td>{r.target}</td>
                <td>{fmtDateTime(r.created_at)}</td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">
                  Tidak ada broadcast
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title="Kirim Broadcast"
          onClose={() => setModal(false)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={send}>
                <i className="fas fa-paper-plane" /> Kirim
              </button>
            </>
          }
        >
          <div className="form-group">
            <label className="form-label">Judul *</label>
            <input
              className="form-input"
              value={form.judul}
              onChange={(e) => setForm({ ...form, judul: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Pesan *</label>
            <textarea
              className="form-textarea"
              value={form.pesan}
              onChange={(e) => setForm({ ...form, pesan: e.target.value })}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Prioritas</label>
              <div className="form-chip-row">
                {["normal", "urgent"].map((p) => (
                  <button
                    key={p}
                    className={`form-chip ${form.prioritas === p ? "active" : ""}`}
                    onClick={() => setForm({ ...form, prioritas: p })}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Target</label>
              <select
                className="form-select"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
              >
                <option value="all">Semua</option>
                <option value="anggota">Anggota</option>
                <option value="komandan">Komandan</option>
              </select>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ============ PANIC PAGE — Enhanced with full data ============
function PanicPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const load = async () => {
    try {
      const d = await panicApi.list();
      // Normalize flat backend data into nested user/resolver objects for frontend
      const normalized = (Array.isArray(d) ? d : []).map((p: any) => ({
        ...p,
        user: {
          nama: p.nama_pelapor || p.user?.nama || '-',
          nrp: p.nrp_pelapor || p.user?.nrp || '-',
          no_hp: p.no_hp || p.user?.no_hp || '-',
          foto_url: p.foto_pelapor || p.user?.foto_url || null,
          role: p.role_pelapor || p.user?.role || '-',
        },
        resolver: {
          nama: p.resolver_nama || p.resolver?.nama || null,
        },
        lokasi_nama: p.lokasi_nama || null,
      }));
      setData(normalized);
    } catch {}
  };
  useEffect(() => {
    load();
    const unsub = onRealtimeEvent((ev) => {
      if (ev.includes("panic")) load();
    });
    return unsub;
  }, []);
  const resolve = async (id: string, status: string, catatan?: string) => {
    try {
      const uid = authApi.getUserId();
      await panicApi.resolve(id, status, uid, catatan);
      toast(status === "resolved" ? "Panic resolved ✓" : "False alarm");
      setDetail(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const active = data.filter((d) => d.status === "active");
  const filtered = data.filter(
    (r) =>
      (!filterStatus || r.status === filterStatus) &&
      (!search ||
        (r.user?.nama || r.nama || "")
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-bell" />
          Panic Alerts
        </h1>
        {active.length > 0 && (
          <span
            className="badge badge-danger"
            style={{ fontSize: 14, padding: "6px 14px" }}
          >
            {active.length} AKTIF
          </span>
        )}
      </div>
      {active.length > 0 && (
        <div
          className="section-card"
          style={{ borderLeft: "4px solid var(--danger)", marginBottom: 16 }}
        >
          <h3 style={{ color: "var(--danger)", marginBottom: 12 }}>
            🚨 AKTIF — Butuh Respons Segera
          </h3>
          {active.map((p) => (
            <div
              key={p.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 14,
                background: "var(--danger-light)",
                borderRadius: 8,
                marginBottom: 8,
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div className="user-cell">
                <img className="avatar" src={avatarUrl(p.user?.foto_url)} />
                <div>
                  <strong>{p.user?.nama || "Unknown"}</strong> (
                  {p.user?.nrp || "-"}) —{" "}
                  <span
                    className={`badge badge-${p.user?.role === "komandan" ? "info" : "default"}`}
                  >
                    {p.user?.role || "-"}
                  </span>
                  <br />
                  <span className="muted">{fmtDateTime(p.created_at)}</span>
                  {p.pesan && (
                    <>
                      <br />
                      <span style={{ color: "var(--danger)", fontWeight: 600 }}>
                        💬 {p.pesan}
                      </span>
                    </>
                  )}
                  {p.jenis_darurat && p.jenis_darurat !== "umum" && (
                    <>
                      <br />
                      <span className="badge badge-warning">
                        {p.jenis_darurat}
                      </span>
                    </>
                  )}
                  {p.alamat && (
                    <>
                      <br />
                      <span className="muted">
                        <i className="fas fa-map-marker-alt" /> {p.alamat}
                      </span>
                    </>
                  )}
                  {p.lokasi_text && (
                    <>
                      <br />
                      <span className="muted">📍 {p.lokasi_text}</span>
                    </>
                  )}
                  {p.latitude && (
                    <>
                      <br />
                      <span style={{ fontFamily: "monospace", fontSize: 11 }}>
                        GPS: {p.latitude?.toFixed?.(6)},{" "}
                        {p.longitude?.toFixed?.(6)}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="btn-group">
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setDetail(p)}
                >
                  <i className="fas fa-eye" /> Detail
                </button>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => resolve(p.id, "resolved")}
                >
                  ✓ Resolved
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => resolve(p.id, "false_alarm")}
                >
                  False Alarm
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="section-card" style={{ overflowX: "auto" }}>
        <h3 style={{ marginBottom: 12 }}>Riwayat Semua Panic Alert</h3>
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari personil..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {["", "active", "resolved", "false_alarm"].map((s) => (
            <button
              key={s}
              className={`form-chip ${filterStatus === s ? "active" : ""}`}
              onClick={() => setFilterStatus(s)}
            >
              {s || "Semua"}
            </button>
          ))}
        </div>
        <table>
          <thead>
            <tr>
              <th>Personil</th>
              <th>NRP</th>
              <th>Role</th>
              <th>No. HP</th>
              <th>Pesan / Jenis</th>
              <th>Lokasi / Alamat</th>
              <th>GPS</th>
              <th>Waktu Lapor</th>
              <th>Status</th>
              <th>Ditangani Oleh</th>
              <th>Waktu Respon</th>
              <th>Catatan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="user-cell">
                  <img
                    className="avatar avatar-sm"
                    src={avatarUrl(p.user?.foto_url)}
                  />
                  <span>{p.user?.nama || "?"}</span>
                </td>
                <td>
                  <code>{p.user?.nrp || "-"}</code>
                </td>
                <td>
                  <span
                    className={`badge badge-${p.user?.role === "komandan" ? "info" : "default"}`}
                  >
                    {p.user?.role || "-"}
                  </span>
                </td>
                <td
                  style={{
                    maxWidth: 120,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {p.pesan || "-"}
                </td>
                <td>{p.jenis_darurat || "umum"}</td>
                <td
                  style={{
                    maxWidth: 120,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {p.alamat || p.lokasi_text || "-"}
                </td>
                <td style={{ fontFamily: "monospace", fontSize: 10 }}>
                  {p.latitude
                    ? `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}`
                    : "-"}
                </td>
                <td>{fmtDateTime(p.created_at)}</td>
                <td>
                  <span className={`badge badge-${statusColor(p.status)}`}>
                    {p.status}
                  </span>
                </td>
                <td>
                  {p.resolver?.nama || (p.resolved_by ? "..." : "-")}
                  {p.resolved_at && (
                    <>
                      <br />
                      <span className="muted" style={{ fontSize: 10 }}>
                        {fmtDateTime(p.resolved_at)}
                      </span>
                    </>
                  )}
                </td>
                <td
                  style={{
                    maxWidth: 100,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {p.catatan_resolver || "-"}
                </td>
                <td>
                  <button className="btn-icon" onClick={() => setDetail(p)}>
                    <i className="fas fa-eye" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={12} className="empty-row">
                  Tidak ada panic alert
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <Modal title="🚨 Detail Panic Alert" onClose={() => setDetail(null)} wide>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Personil</div>
              <div className="detail-value">
                {detail.user?.nama} ({detail.user?.nrp})
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Role</div>
              <div className="detail-value">
                <span
                  className={`badge badge-${detail.user?.role === "komandan" ? "info" : "default"}`}
                >
                  {detail.user?.role}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Waktu</div>
              <div className="detail-value">
                {fmtDateTime(detail.created_at)}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${statusColor(detail.status)}`}>
                  {detail.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Jenis Darurat</div>
              <div className="detail-value">
                {detail.jenis_darurat || "Umum"}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Nomor Kontak</div>
              <div className="detail-value">
                {detail.nomor_kontak || detail.user?.no_hp || "-"}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Lokasi/Alamat</div>
              <div className="detail-value">
                {detail.alamat || detail.lokasi_text || "-"}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">GPS</div>
              <div className="detail-value" style={{ fontFamily: "monospace" }}>
                {detail.latitude ? (
                  <a href={`https://www.google.com/maps?q=${detail.latitude},${detail.longitude}`} target="_blank" rel="noreferrer" style={{color:'var(--primary)',textDecoration:'underline'}}>
                    {detail.latitude?.toFixed?.(6)}, {detail.longitude?.toFixed?.(6)} 🗺️
                  </a>
                ) : "-"}
              </div>
            </div>
            {detail.resolved_at && detail.created_at && (
              <div className="detail-item">
                <div className="detail-label">Waktu Respon</div>
                <div className="detail-value" style={{fontWeight:700,color:'var(--success)'}}>
                  {(() => { const diff = (new Date(detail.resolved_at).getTime() - new Date(detail.created_at).getTime()) / 60000; return diff < 60 ? `${Math.round(diff)} menit` : `${Math.floor(diff/60)} jam ${Math.round(diff%60)} menit`; })()}
                </div>
              </div>
            )}
            {detail.pesan && (
              <div className="detail-item" style={{ gridColumn: "1/-1" }}>
                <div className="detail-label">Pesan Darurat</div>
                <div
                  className="detail-value"
                  style={{ color: "var(--danger)", fontWeight: 600 }}
                >
                  {detail.pesan}
                </div>
              </div>
            )}
            {detail.foto_url && (
              <div className="detail-item" style={{ gridColumn: "1/-1" }}>
                <div className="detail-label">Foto</div>
                <div className="detail-value">
                  <img
                    src={detail.foto_url}
                    style={{ maxWidth: 300, borderRadius: 8 }}
                  />
                </div>
              </div>
            )}
            {detail.resolved_by && (
              <>
                <div className="detail-item">
                  <div className="detail-label">Resolved By</div>
                  <div className="detail-value">
                    {detail.resolver?.nama || detail.resolved_by}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Resolved At</div>
                  <div className="detail-value">
                    {fmtDateTime(detail.resolved_at)}
                  </div>
                </div>
              </>
            )}
            {detail.catatan_resolver && (
              <div className="detail-item" style={{ gridColumn: "1/-1" }}>
                <div className="detail-label">Catatan Resolver</div>
                <div className="detail-value">{detail.catatan_resolver}</div>
              </div>
            )}
            {detail.respon_detail && (
              <div className="detail-item" style={{ gridColumn: "1/-1" }}>
                <div className="detail-label">Detail Respon</div>
                <div className="detail-value">{detail.respon_detail}</div>
              </div>
            )}
          </div>
          {detail.status === "active" && (
            <div style={{ marginTop: 16, padding: 16, background: 'var(--danger-light)', borderRadius: 12 }}>
              <label className="form-label" style={{marginBottom:8}}>Catatan Penanganan (opsional)</label>
              <textarea
                className="form-textarea"
                id="panic-catatan"
                placeholder="Jelaskan bagaimana situasi ditangani..."
                style={{marginBottom:12,minHeight:60}}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-success"
                  onClick={() => {
                    const cat = (document.getElementById('panic-catatan') as HTMLTextAreaElement)?.value || 'Ditangani';
                    resolve(detail.id, "resolved", cat);
                  }}
                >
                  ✓ Tandai Resolved
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => resolve(detail.id, "false_alarm", "False alarm")}
                >
                  Tandai False Alarm
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

// ============ KLIEN MANAGEMENT (separate table) ============
function ClientsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [del, setDel] = useState<any>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const emptyForm = {
    kode_klien: "",
    nama_klien: "",
    jenis_kelamin: "Lainnya/Instansi",
    kontak_person: "",
    nomor_telepon: "",
    email: "",
    alamat_klien: "",
    jenis_jasa: "",
    tgl_mulai_kontrak: "",
    tgl_habis_kontrak: "",
    status_klien: "Aktif",
    path_kontrak_pdf: "",
  };
  const [form, setForm] = useState(emptyForm);
  const load = async () => {
    try {
      const d = await clientsApi.list();
      setData(Array.isArray(d) ? d : []);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const openNew = () => {
    const newCode = `CLI-${Date.now().toString().slice(-6)}`;
    setEdit(null);
    setForm({ ...emptyForm, kode_klien: newCode });
    setModal(true);
  };
  const openEdit = (r: any) => {
    setEdit(r);
    setForm({
      kode_klien: r.kode_klien || "",
      nama_klien: r.nama_klien || "",
      jenis_kelamin: r.jenis_kelamin || "Lainnya/Instansi",
      kontak_person: r.kontak_person || "",
      nomor_telepon: r.nomor_telepon || "",
      email: r.email || "",
      alamat_klien: r.alamat_klien || "",
      jenis_jasa: r.jenis_jasa || "",
      tgl_mulai_kontrak: r.tgl_mulai_kontrak?.split?.("T")?.[0] || "",
      tgl_habis_kontrak: r.tgl_habis_kontrak?.split?.("T")?.[0] || "",
      status_klien: r.status_klien || "Aktif",
      path_kontrak_pdf: r.path_kontrak_pdf || "",
    });
    setModal(true);
  };
  const save = async () => {
    if (!form.nama_klien) return toast("Nama klien wajib diisi", "warning");
    try {
      const payload: any = {
        ...form,
        nrp_login: form.kode_klien, // Auto-set login ID = kode_klien
        tgl_mulai_kontrak: form.tgl_mulai_kontrak || null,
        tgl_habis_kontrak: form.tgl_habis_kontrak || null,
      };
      if (edit) {
        await clientsApi.update(edit.id, payload);
        toast("Data klien berhasil diperbarui");
      } else {
        await clientsApi.create(payload);
        toast("Klien baru berhasil ditambahkan");
      }
      setModal(false);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const doDelete = async () => {
    try {
      await clientsApi.del(del.id);
      toast("Klien berhasil dihapus");
      setDel(null);
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const filtered = data.filter(
    (r) =>
      (!search ||
        r.nama_klien?.toLowerCase().includes(search.toLowerCase()) ||
        r.kode_klien?.toLowerCase().includes(search.toLowerCase())) &&
      (!filterStatus || r.status_klien === filterStatus),
  );
  const statusBadge = (s: string) =>
    s === "Aktif" ? "success" : s === "Non-Aktif" ? "default" : "danger";
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-handshake" />
          Manajemen Klien
        </h1>
        <button className="btn btn-primary" onClick={openNew}>
          <i className="fas fa-plus" /> Tambah Klien
        </button>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <div className="search-box">
            <i className="fas fa-search" />
            <input
              placeholder="Cari klien..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Non-Aktif">Non-Aktif</option>
            <option value="Blacklist">Blacklist</option>
          </select>
          <span className="muted">{filtered.length} klien</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Klien</th>
              <th>Kontak Person</th>
              <th>Telepon</th>
              <th>Email</th>
              <th>Jenis Jasa</th>
              <th>Kontrak</th>
              <th>Login ID</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <code>{r.kode_klien}</code>
                </td>
                <td>
                  <strong>{r.nama_klien}</strong>
                </td>
                <td>{r.kontak_person || "-"}</td>
                <td>{r.nomor_telepon || "-"}</td>
                <td>{r.email || "-"}</td>
                <td>{r.jenis_jasa || "-"}</td>
                <td>
                  {r.tgl_mulai_kontrak
                    ? `${fmtDate(r.tgl_mulai_kontrak)} - ${fmtDate(r.tgl_habis_kontrak)}`
                    : "-"}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <code
                        style={{
                          fontSize: 10,
                          background: "var(--hover)",
                          padding: "2px 6px",
                          borderRadius: 4,
                        }}
                      >
                        {r.nrp_login || r.kode_klien}
                      </code>
                      <span className="muted" style={{ fontSize: 9, marginTop: 2 }}>
                        PIN: 123456
                      </span>
                    </div>
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=50x50&data=${encodeURIComponent(r.nrp_login || r.kode_klien)}`} 
                      alt="Login QR"
                      style={{ width: 32, height: 32, borderRadius: 4, background: '#fff', border: '1px solid var(--border)' }}
                    />
                  </div>
                </td>
                <td>
                  <span
                    className={`badge badge-${statusBadge(r.status_klien)}`}
                  >
                    {r.status_klien}
                  </span>
                </td>
                <td>
                  <div className="btn-group">
                    <button
                      className="btn-icon"
                      title="Edit"
                      onClick={() => openEdit(r)}
                    >
                      <i className="fas fa-pen" />
                    </button>
                    <button
                      className="btn-icon"
                      title="Hapus"
                      onClick={() => setDel(r)}
                      style={{ color: "var(--danger)" }}
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="empty-row">
                  Tidak ada data klien
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <Modal
          title={edit ? "Edit Klien" : "Tambah Klien Baru"}
          onClose={() => setModal(false)}
          wide
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setModal(false)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={save}>
                <i className="fas fa-save" /> Simpan
              </button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Kode Klien (Auto-Generate)</label>
              <input
                className="form-input"
                value={form.kode_klien}
                readOnly
                disabled
                style={{ background: "var(--hover)", fontWeight: 'bold', cursor: 'not-allowed' }}
                placeholder="Auto-generated"
              />
              <small className="muted">Kode klien dibuat otomatis, tidak bisa diubah</small>
            </div>
            <div className="form-group">
              <label className="form-label">Nama Klien *</label>
              <input
                className="form-input"
                value={form.nama_klien}
                onChange={(e) =>
                  setForm({ ...form, nama_klien: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Jenis Kelamin / Tipe</label>
              <select
                className="form-select"
                value={form.jenis_kelamin}
                onChange={(e) =>
                  setForm({ ...form, jenis_kelamin: e.target.value })
                }
              >
                <option value="Lainnya/Instansi">Instansi / Perusahaan</option>
                <option value="Laki-Laki">Laki-Laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Kontak Person</label>
              <input
                className="form-input"
                value={form.kontak_person}
                onChange={(e) =>
                  setForm({ ...form, kontak_person: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nomor Telepon</label>
              <input
                className="form-input"
                value={form.nomor_telepon}
                onChange={(e) =>
                  setForm({ ...form, nomor_telepon: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Alamat</label>
            <textarea
              className="form-textarea"
              value={form.alamat_klien}
              onChange={(e) =>
                setForm({ ...form, alamat_klien: e.target.value })
              }
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Jenis Jasa</label>
              <select
                className="form-select"
                value={form.jenis_jasa}
                onChange={(e) =>
                  setForm({ ...form, jenis_jasa: e.target.value })
                }
              >
                <option value="">-- Pilih Jenis Jasa --</option>
                <option value="Jasa Keamanan">Jasa Keamanan</option>
                <option value="Pengawalan">Pengawalan</option>
                <option value="Jasa Security">Jasa Security</option>
                <option value="Penjagaan">Penjagaan</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status Klien</label>
              <div className="form-chip-row">
                {["Aktif", "Non-Aktif", "Blacklist"].map((s) => (
                  <button
                    key={s}
                    className={`form-chip ${form.status_klien === s ? "active" : ""}`}
                    onClick={() => setForm({ ...form, status_klien: s })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <h4 style={{ margin: "16px 0 10px", color: "var(--primary)" }}>
            📋 Kontrak
          </h4>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tanggal Mulai Kontrak</label>
              <input
                className="form-input"
                type="date"
                value={form.tgl_mulai_kontrak}
                onChange={(e) =>
                  setForm({ ...form, tgl_mulai_kontrak: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tanggal Habis Kontrak</label>
              <input
                className="form-input"
                type="date"
                value={form.tgl_habis_kontrak}
                onChange={(e) =>
                  setForm({ ...form, tgl_habis_kontrak: e.target.value })
                }
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">File Kontrak PDF</label>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    toast("Mengunggah file...", "info");
                    const up = await apiUploadFile("/api/data/upload?folder=kontrak", file);
                    setForm({ ...form, path_kontrak_pdf: up.url });
                    toast("File berhasil diunggah");
                  } catch (err: any) {
                    toast(err.message, "error");
                  }
                }}
                className="form-input"
              />
              {form.path_kontrak_pdf && (
                <a
                  href={form.path_kontrak_pdf}
                  target="_blank"
                  className="btn btn-sm btn-outline"
                  style={{ whiteSpace: "nowrap" }}
                >
                  Lihat Berkas
                </a>
              )}
            </div>
            {form.path_kontrak_pdf && (
              <small className="success" style={{ marginTop: 4, display: "block" }}>
                ✓ {form.path_kontrak_pdf}
              </small>
            )}
          </div>
          <h4 style={{ margin: "16px 0 10px", color: "var(--success)" }}>
            🔐 Login Klien (Monitoring Mobile/Web)
          </h4>
          <div
            style={{
              background: "var(--primary-light)",
              padding: 12,
              borderRadius: 8,
              marginBottom: 10,
              fontSize: 12,
              color: "var(--primary)",
            }}
          >
            <i className="fas fa-info-circle" /> Klien bisa login ke web/mobile
            untuk monitoring perusahaannya. Berikan kode akses berikut. Default
            PIN: <strong>123456</strong>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID Login Klien *</label>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <input
                    className="form-input"
                    value={form.kode_klien}
                    disabled
                    style={{ background: "var(--hover)", fontWeight: 'bold' }}
                  />
                  <small className="muted">
                    Gunakan ID ini untuk login di aplikasi mobile
                  </small>
                </div>
                {(form.kode_klien) && (
                  <div style={{ textAlign: 'center' }}>
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(form.kode_klien)}`} 
                      alt="Login QR"
                      style={{ width: 60, height: 60, borderRadius: 4, background: '#fff', padding: 2, border: '1px solid var(--border)' }}
                    />
                    <div style={{ fontSize: 9, color: 'var(--primary)', marginTop: 2 }}>Scan Login</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
      {del && (
        <ConfirmDialog
          title="Hapus Klien?"
          msg={`"${del.nama_klien}" akan dihapus permanen.`}
          onConfirm={doDelete}
          onCancel={() => setDel(null)}
        />
      )}
    </div>
  );
}

// ============ EXPORT, LIVE MAP, GEOFENCE, BACKUP ============
function ExportPage() {
  const { toast } = useToast();
  const { t } = useSettings();
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [loading, setLoading] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [filterLokasi, setFilterLokasi] = useState("");
  const loadHistory = async () => {
    try {
      const d = await reportExportsApi.list();
      setHistory(Array.isArray(d) ? d : []);
    } catch {}
  };
  useEffect(() => {
    loadHistory();
    lokasiApi
      .list("status=active")
      .then((d) => setLokasi(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  const handle = async (type: string, format: string) => {
    setLoading(`${type}-${format}`);
    try {
      const uid = authApi.getUserId();
      if (type === "absensi") {
        const d = await fetchAbsensiForExport(
          startDate,
          endDate,
          filterLokasi || undefined,
        );
        if (format === "pdf") exportAbsensiPDF(d, `${startDate} - ${endDate}`);
        else
          exportToExcel(
            d.map((r: any) => ({
              Nama: r.users?.nama || r.nama,
              NRP: r.users?.nrp || r.nrp,
              Tipe: r.tipe,
              Waktu: r.waktu,
              Status: r.status,
              Pos_Jaga: r.pos_jaga,
              Alamat: r.alamat,
            })),
            `Absensi_${startDate}`,
          );
      }
      if (type === "laporan") {
        const { harian, kejadian } = await fetchLaporanForExport(
          startDate,
          endDate,
        );
        if (format === "pdf")
          exportLaporanPDF(harian, kejadian, `${startDate} - ${endDate}`);
        else
          exportToExcel(
            [
              ...harian.map((h: any) => ({
                Tipe: "Harian",
                Pelapor: h.users?.nama,
                Kondisi: h.kondisi,
                Status: h.status,
                Tanggal: h.tanggal,
              })),
              ...kejadian.map((k: any) => ({
                Tipe: "Kejadian",
                Pelapor: k.users?.nama,
                Jenis: k.jenis,
                Prioritas: k.prioritas,
                Status: k.status,
              })),
            ],
            `Laporan_${startDate}`,
          );
      }
      if (type === "patroli") {
        const d = await fetchPatroliForExport(startDate, endDate);
        if (format === "pdf") exportPatroliPDF(d, `${startDate} - ${endDate}`);
        else
          exportToExcel(
            d.map((r: any) => ({
              Petugas: r.users?.nama,
              NRP: r.users?.nrp,
              Rute: r.route_name,
              Status: r.status,
              Checkpoint: `${r.checkpoint_scanned || 0}/${r.checkpoint_total || 0}`,
              Mulai: r.start_time,
            })),
            `Patroli_${startDate}`,
          );
      }
      await reportExportsApi.create({
        tipe: type,
        lokasi_id: filterLokasi || null,
        periode_start: startDate,
        periode_end: endDate,
        file_url: `${type}_${startDate}_${endDate}.${format}`,
        generated_by: uid,
      });
      toast(`Export ${type} (${format.toUpperCase()}) berhasil! 📥`);
      loadHistory();
    } catch (err: any) {
      toast(`Error: ${err.message}`, "error");
    }
    setLoading("");
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-download" />
          {t("export_laporan")}
        </h1>
      </div>
      <div className="section-card">
        <div className="filters-row">
          <label className="form-label" style={{ margin: 0 }}>
            {t("periode")}:
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="form-input"
            style={{ width: "auto" }}
          />
          <span>s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="form-input"
            style={{ width: "auto" }}
          />
          <select
            className="form-select"
            style={{ width: "auto", minWidth: 180 }}
            value={filterLokasi}
            onChange={(e) => setFilterLokasi(e.target.value)}
          >
            <option value="">{t("semua_lokasi")}</option>
            {lokasi.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="export-grid">
          {[
            { type: "absensi", icon: "📋", label: t("absensi") },
            { type: "laporan", icon: "📝", label: t("lap_harian") },
            { type: "patroli", icon: "🚶", label: t("patroli") },
          ].map((e) => (
            <div key={e.type} className="export-card">
              <h4>
                {e.icon} {e.label}
              </h4>
              <div className="export-btns">
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handle(e.type, "pdf")}
                  disabled={!!loading}
                >
                  📄 PDF
                </button>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => handle(e.type, "excel")}
                  disabled={!!loading}
                >
                  📊 Excel
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LiveMapPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [selLok, setSelLok] = useState("");
  const [loading, setLoading] = useState(true);
  const loadMap = useCallback(async () => {
    try {
      const d = await geofenceApi.liveMap(selLok || undefined);
      setData(d);
    } catch (e: any) {
      toast(e.message, "error");
    }
    setLoading(false);
  }, [selLok]);
  useEffect(() => {
    lokasiApi
      .list("status=active")
      .then((d) => setLokasi(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);
  useEffect(() => {
    loadMap();
    const t = setInterval(loadMap, 15000);
    const unsub = onRealtimeEvent((ev) => {
      if (ev.includes("geofence") || ev.includes("location")) loadMap();
    });
    return () => {
      clearInterval(t);
      unsub();
    };
  }, [selLok]);
  const mapHtml = useMemo(() => {
    if (!data) return "";
    const p = data.personnel || [];
    const locs = data.lokasi || [];
    const cLat = locs[0]?.latitude || p[0]?.latitude || -0.5;
    const cLng = locs[0]?.longitude || p[0]?.longitude || 101.4;
    const markers = p
      .map((u: any) => {
        const c = !u.dalam_radius
          ? "#ef4444"
          : u.status === "on_duty"
            ? "#22c55e"
            : "#64748b";
        return `L.circleMarker([${u.latitude},${u.longitude}],{radius:8,fillColor:'${c}',color:'#fff',weight:2,fillOpacity:0.9}).addTo(m).bindPopup('<b>${(u.nama || "").replace(/'/g, "\\\\'")}</b><br>${u.status}<br>${u.lokasi_nama || ""}<br>Jarak: ${u.jarak || 0}m');`;
      })
      .join("\n");
    const circles = locs
      .map((l: any) =>
        l.latitude
          ? `L.circle([${l.latitude},${l.longitude}],{radius:${l.radius || 500},color:'#3b82f6',fillOpacity:0.08,weight:2,dashArray:'5,5'}).addTo(m).bindPopup('${(l.nama || "").replace(/'/g, "\\\\'")} (${l.radius || 500}m)');`
          : "",
      )
      .join("\n");
    return `<!DOCTYPE html><html><head><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><style>body{margin:0}#m{height:100vh}</style></head><body><div id="m"></div><script>var m=L.map('m').setView([${cLat},${cLng}],14);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(m);${circles}${markers}</script></body></html>`;
  }, [data]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-map-marked-alt" />
          Live Map — Posisi Real-time
        </h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select
            className="form-select"
            style={{ width: 200 }}
            value={selLok}
            onChange={(e) => setSelLok(e.target.value)}
          >
            <option value="">Semua Lokasi</option>
            {lokasi.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nama}
              </option>
            ))}
          </select>
          <button className="btn btn-outline btn-sm" onClick={loadMap}>
            <i className="fas fa-sync-alt" />
          </button>
        </div>
      </div>
      {data && (
        <div
          style={{
            display: "flex",
            gap: 12,
            marginBottom: 16,
            flexWrap: "wrap",
          }}
        >
          <div className="kpi-card blue" style={{ flex: 1 }}>
            <div className="kpi-icon">
              <i className="fas fa-users" />
            </div>
            <div>
              <div className="kpi-val">{data.personnel?.length || 0}</div>
              <div className="kpi-label">Tertrack</div>
            </div>
          </div>
          <div className="kpi-card green" style={{ flex: 1 }}>
            <div className="kpi-icon">
              <i className="fas fa-check-circle" />
            </div>
            <div>
              <div className="kpi-val">{data.total_online || 0}</div>
              <div className="kpi-label">Online</div>
            </div>
          </div>
          <div className="kpi-card red" style={{ flex: 1 }}>
            <div className="kpi-icon">
              <i className="fas fa-exclamation-circle" />
            </div>
            <div>
              <div className="kpi-val">{data.total_outside || 0}</div>
              <div className="kpi-label">Di Luar Radius</div>
            </div>
          </div>
        </div>
      )}
      <div className="section-card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ textAlign: "center", padding: 80 }}>Memuat peta...</div>
        ) : (
          <iframe
            srcDoc={mapHtml}
            style={{ width: "100%", height: 550, border: "none" }}
            title="live-map"
          />
        )}
      </div>
      {data?.personnel?.length > 0 && (
        <div className="section-card" style={{ marginTop: 16 }}>
          <h3 style={{ marginBottom: 12 }}>
            📋 Daftar Personil ({data.personnel.length})
          </h3>
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>NRP</th>
                <th>Role</th>
                <th>Status</th>
                <th>Lokasi</th>
                <th>Jarak</th>
                <th>Dalam Radius</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {data.personnel.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nama}</strong>
                  </td>
                  <td>
                    <code>{p.nrp}</code>
                  </td>
                  <td>{p.role}</td>
                  <td>
                    <span className={`badge badge-${statusColor(p.status)}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>{p.lokasi_nama || "-"}</td>
                  <td>{p.jarak !== null ? `${p.jarak}m` : "-"}</td>
                  <td>{p.dalam_radius ? "✅" : "❌"}</td>
                  <td>{fmtDateTime(p.last_seen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function GeofencePage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"izin" | "violations">("izin");
  const [izinList, setIzinList] = useState<any[]>([]);
  const [violations, setViolations] = useState<any[]>([]);
  const [approveModal, setApproveModal] = useState<any>(null);
  const [durasi, setDurasi] = useState(30);
  const [catatan, setCatatan] = useState("");
  const loadData = useCallback(async () => {
    try {
      const [iz, vi] = await Promise.all([
        geofenceApi.izinList(),
        geofenceApi.violations(),
      ]);
      setIzinList(iz);
      setViolations(vi);
    } catch {}
  }, []);
  useEffect(() => {
    loadData();
    const unsub = onRealtimeEvent((ev) => {
      if (ev.includes("geofence")) loadData();
    });
    return unsub;
  }, []);
  const handleApprove = async () => {
    if (!approveModal) return;
    try {
      await geofenceApi.izinApprove(approveModal.id, durasi, catatan);
      toast("Izin disetujui!");
      setApproveModal(null);
      loadData();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const handleReject = async (id: string) => {
    try {
      await geofenceApi.izinReject(id, "Ditolak");
      toast("Izin ditolak");
      loadData();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  const handleAck = async (id: string) => {
    try {
      await geofenceApi.ackViolation(id);
      toast("Pelanggaran ditanggapi");
      loadData();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-shield-alt" />
          Geofence & Izin Keluar
        </h1>
      </div>
      <p className="muted" style={{ marginBottom: 16 }}>
        Kelola izin keluar radius bagi anggota. Jika anggota ingin keluar dari
        radius lokasi, mereka harus minta izin ke komandan. Setelah disetujui,
        ada batas waktu. Jika keluar tanpa izin, muncul pelanggaran.
      </p>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          className={`btn ${tab === "izin" ? "btn-primary" : "btn-outline"}`}
          onClick={() => setTab("izin")}
        >
          📋 Izin Keluar (
          {izinList.filter((i) => i.status === "pending").length} pending)
        </button>
        <button
          className={`btn ${tab === "violations" ? "btn-danger" : "btn-outline"}`}
          onClick={() => setTab("violations")}
        >
          ⚠️ Pelanggaran ({violations.filter((v) => !v.acknowledged).length}{" "}
          belum)
        </button>
      </div>
      {tab === "izin" && (
        <div className="section-card">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>NRP</th>
                <th>Alasan</th>
                <th>Durasi</th>
                <th>Batas Waktu</th>
                <th>Status</th>
                <th>Waktu</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {izinList.map((iz) => (
                <tr key={iz.id}>
                  <td>
                    <strong>{iz.user_nama}</strong>
                  </td>
                  <td>
                    <code>{iz.nrp}</code>
                  </td>
                  <td>{iz.alasan}</td>
                  <td>{iz.durasi_menit ? `${iz.durasi_menit} mnt` : "-"}</td>
                  <td>{iz.batas_waktu ? fmtDateTime(iz.batas_waktu) : "-"}</td>
                  <td>
                    <span className={`badge badge-${statusColor(iz.status)}`}>
                      {iz.status}
                    </span>
                  </td>
                  <td>{fmtDateTime(iz.created_at)}</td>
                  <td>
                    {iz.status === "pending" && (
                      <div className="btn-group">
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            setApproveModal(iz);
                            setDurasi(30);
                            setCatatan("");
                          }}
                        >
                          ✓ Setujui
                        </button>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => handleReject(iz.id)}
                          style={{ color: "var(--danger)" }}
                        >
                          ✗ Tolak
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {izinList.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-row">
                    Tidak ada data izin
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {tab === "violations" && (
        <div className="section-card">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Tipe</th>
                <th>Jarak</th>
                <th>Lokasi</th>
                <th>Waktu</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {violations.map((v) => (
                <tr key={v.id}>
                  <td>
                    <strong>{v.user_nama}</strong>
                  </td>
                  <td>
                    {v.tipe === "no_permission" ? (
                      <span className="badge badge-danger">Tanpa Izin</span>
                    ) : (
                      <span className="badge badge-warning">Overtime</span>
                    )}
                  </td>
                  <td>{v.jarak_dari_pusat}m</td>
                  <td>{v.lokasi_nama || "-"}</td>
                  <td>{fmtDateTime(v.created_at)}</td>
                  <td>
                    {v.acknowledged ? (
                      <span className="badge badge-success">Ditanggapi</span>
                    ) : (
                      <span className="badge badge-warning">Belum</span>
                    )}
                  </td>
                  <td>
                    {!v.acknowledged && (
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => handleAck(v.id)}
                      >
                        Tanggapi
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {violations.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">
                    Tidak ada pelanggaran
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {approveModal && (
        <Modal
          title={`Setujui Izin — ${approveModal.user_nama}`}
          onClose={() => setApproveModal(null)}
          footer={
            <>
              <button
                className="btn btn-outline"
                onClick={() => setApproveModal(null)}
              >
                Batal
              </button>
              <button className="btn btn-primary" onClick={handleApprove}>
                Setujui
              </button>
            </>
          }
        >
          <p className="muted" style={{ marginBottom: 12 }}>
            Tentukan berapa menit anggota boleh keluar dari radius. Setelah
            waktu habis, status izin menjadi expired.
          </p>
          <div className="form-group">
            <label className="form-label">Durasi (menit) *</label>
            <input
              type="number"
              className="form-input"
              value={durasi}
              onChange={(e) => setDurasi(parseInt(e.target.value) || 0)}
              min={1}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Catatan</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}

function BackupPage() {
  const { toast } = useToast();
  const { t } = useSettings();
  const [backups, setBackups] = useState<any[]>([]);
  const [loading, setLoading] = useState("");
  const load = async () => {
    try {
      const d = await backupApi.list();
      setBackups(Array.isArray(d) ? d : []);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);
  const createBackup = async () => {
    setLoading("create");
    try {
      await backupApi.create();
      toast(t("backup_berhasil"));
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
    setLoading("");
  };
  const uploadDrive = async (filename: string) => {
    setLoading(filename);
    try {
      await backupApi.uploadDrive(filename);
      toast("Upload berhasil!");
      load();
    } catch (e: any) {
      toast(e.message, "error");
    }
    setLoading("");
  };
  const restoreDB = async (filename: string) => {
    if (
      !window.confirm(
        "PERHATIAN: Restore akan menimpa database saat ini. Lanjutkan?",
      )
    )
      return;
    setLoading("restore");
    try {
      await backupApi.restore(filename);
      toast(t("restore_berhasil"));
    } catch (e: any) {
      toast(e.message, "error");
    }
    setLoading("");
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <i className="fas fa-database" />
          {t("backup_restore")}
        </h1>
        <button
          className="btn btn-primary"
          onClick={createBackup}
          disabled={loading === "create"}
        >
          {loading === "create" ? (
            "Backup..."
          ) : (
            <>
              <i className="fas fa-plus" /> {t("buat_backup")}
            </>
          )}
        </button>
      </div>
      <div className="section-card">
        <h3 style={{ marginBottom: 12 }}>📁 {t("riwayat_backup")}</h3>
        <table>
          <thead>
            <tr>
              <th>File</th>
              <th>Ukuran</th>
              <th>Tanggal</th>
              <th>Google Drive</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {backups.map((b: any, i: number) => (
              <tr key={i}>
                <td>
                  <code>{b.filename}</code>
                </td>
                <td>{b.size || "-"}</td>
                <td>{b.created_at ? fmtDateTime(b.created_at) : "-"}</td>
                <td>
                  {b.drive_url ? (
                    <a
                      href={b.drive_url}
                      target="_blank"
                      rel="noreferrer"
                      className="badge badge-success"
                    >
                      ✅ Uploaded
                    </a>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
                <td>
                  <div className="btn-group">
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => uploadDrive(b.filename)}
                      disabled={!!loading}
                      title="Upload Drive"
                    >
                      <i className="fas fa-cloud-upload-alt" />
                    </button>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => restoreDB(b.filename)}
                      disabled={!!loading}
                      title="Restore"
                      style={{ color: "var(--warning)" }}
                    >
                      <i className="fas fa-undo" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {backups.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-row">
                  Belum ada backup. Klik "Buat Backup" untuk membuat backup
                  pertama.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="section-card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 8 }}>ℹ️ Informasi</h3>
        <p
          style={{ color: "var(--text-muted)", fontSize: 13, lineHeight: 1.6 }}
        >
          Database: <strong>PostgreSQL (Laragon)</strong> — ptsss_db
          <br />
          Backup menggunakan <code>pg_dump</code> (atau SQL fallback). File
          disimpan di <code>backend/backups/</code>
          <br />
          Jika pg_dump tidak tersedia, backup dilakukan via SQL query otomatis.
        </p>
      </div>
    </div>
  );
}

// ============ ANALYTICS PAGE ============
function AnalyticsPage() {
  const { toast } = useToast();
  const { t } = useSettings();
  const [stats, setStats] = useState<any>(null);
  const [absensiData, setAbsensiData] = useState<any[]>([]);
  const [laporanH, setLaporanH] = useState<any[]>([]);
  const [laporanK, setLaporanK] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [patroliData, setPatroliData] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      try { const s = await dashboardApi.stats(); setStats(s); } catch {}
      try { setAbsensiData(await absensiApi.list()); } catch {}
      try { setLaporanH(await laporanHarianApi.list()); } catch {}
      try { setLaporanK(await laporanKejadianApi.list()); } catch {}
      try { setUsers(await usersApi.list()); } catch {}
      try { setPatroliData(await patroliApi.list()); } catch {}
    })();
  }, []);

  const totalPersonil = users.length;
  const absensiMasuk = absensiData.filter((a: any) => a.tipe === "masuk");
  const hadir = absensiMasuk.filter((a: any) => a.status === "hadir").length;
  const terlambat = absensiMasuk.filter((a: any) => a.status === "terlambat").length;
  const tidakHadir = absensiMasuk.filter((a: any) => a.status === "tidak_hadir").length;
  const kehadiranPct = absensiMasuk.length > 0 ? Math.round(((hadir + terlambat) / absensiMasuk.length) * 100) : 0;
  const lhApproved = laporanH.filter((l: any) => l.status === "approved").length;
  const lhPending = laporanH.filter((l: any) => l.status === "pending").length;
  const lhRevision = laporanH.filter((l: any) => l.status === "revision").length;
  const lkOpen = laporanK.filter((l: any) => l.status !== "approved").length;
  const lkResolved = laporanK.filter((l: any) => l.status === "approved").length;
  const lkKritis = laporanK.filter((l: any) => l.prioritas === "kritis").length;
  const patroliCompleted = patroliData.filter((p: any) => p.status === "completed").length;
  const topPerformers = [...users].filter((u: any) => u.role === "anggota" || u.role === "komandan").sort((a: any, b: any) => (b.skor || 0) - (a.skor || 0)).slice(0, 10);

  const barStyle = (value: number, max: number, color: string) => ({
    width: `${max > 0 ? Math.min((value / max) * 100, 100) : 0}%`,
    height: "18px",
    backgroundColor: color,
    borderRadius: "4px",
    transition: "width 0.5s ease",
    minWidth: value > 0 ? "4px" : "0",
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><i className="fas fa-chart-bar" /> Analytics</h1>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Total Personil", value: totalPersonil, icon: "fa-users", color: "var(--primary)" },
          { label: "Kehadiran", value: `${kehadiranPct}%`, icon: "fa-check-circle", color: "var(--success)" },
          { label: "Total Insiden", value: laporanK.length, icon: "fa-exclamation-triangle", color: "var(--warning)" },
          { label: "Patroli Selesai", value: patroliCompleted, icon: "fa-route", color: "var(--primary)" },
          { label: "Laporan Pending", value: lhPending, icon: "fa-clock", color: "var(--warning)" },
          { label: "Insiden Kritis", value: lkKritis, icon: "fa-fire", color: "var(--danger)" },
        ].map((kpi, i) => (
          <div key={i} className="section-card" style={{ textAlign: "center", padding: 16 }}>
            <i className={`fas ${kpi.icon}`} style={{ fontSize: 24, color: kpi.color, marginBottom: 8 }} />
            <div style={{ fontSize: 28, fontWeight: 800, color: kpi.color }}>{kpi.value}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Statistik Absensi */}
      <div className="section-card">
        <h3 style={{ marginBottom: 12 }}><i className="fas fa-fingerprint" /> Statistik Absensi</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { label: "Hadir", value: hadir, color: "var(--success)" },
            { label: "Terlambat", value: terlambat, color: "var(--warning)" },
            { label: "Tidak Hadir", value: tidakHadir, color: "var(--danger)" },
          ].map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 90, fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{item.label}</span>
              <div style={{ flex: 1, height: 18, backgroundColor: "var(--bg-gray)", borderRadius: 4, overflow: "hidden" }}>
                <div style={barStyle(item.value, absensiMasuk.length || 1, item.color)} />
              </div>
              <span style={{ width: 40, fontSize: 13, fontWeight: 700, textAlign: "right" }}>{item.value}</span>
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 8, marginTop: 8, display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)" }}>
          <span>Total masuk: {absensiMasuk.length}</span>
          <span>Kehadiran: {kehadiranPct}%</span>
        </div>
      </div>

      {/* Statistik Laporan */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
        <div className="section-card">
          <h3 style={{ marginBottom: 12 }}><i className="fas fa-file-alt" /> Laporan Harian</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "Disetujui", value: lhApproved, color: "var(--success)" },
              { label: "Pending", value: lhPending, color: "var(--warning)" },
              { label: "Revisi", value: lhRevision, color: "var(--danger)" },
            ].map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 80, fontSize: 12, fontWeight: 600 }}>{item.label}</span>
                <div style={{ flex: 1, height: 14, backgroundColor: "var(--bg-gray)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={barStyle(item.value, laporanH.length || 1, item.color)} />
                </div>
                <span style={{ width: 30, fontSize: 12, fontWeight: 700, textAlign: "right" }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="section-card">
          <h3 style={{ marginBottom: 12 }}><i className="fas fa-exclamation-triangle" /> Insiden</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "Open", value: lkOpen, color: "var(--warning)" },
              { label: "Resolved", value: lkResolved, color: "var(--success)" },
              { label: "Kritis", value: lkKritis, color: "var(--danger)" },
            ].map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 80, fontSize: 12, fontWeight: 600 }}>{item.label}</span>
                <div style={{ flex: 1, height: 14, backgroundColor: "var(--bg-gray)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={barStyle(item.value, laporanK.length || 1, item.color)} />
                </div>
                <span style={{ width: 30, fontSize: 12, fontWeight: 700, textAlign: "right" }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Performers */}
      <div className="section-card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12 }}><i className="fas fa-trophy" /> Top Performers</h3>
        <table>
          <thead><tr><th>Rank</th><th>Nama</th><th>Role</th><th>Shift</th><th>Skor</th></tr></thead>
          <tbody>
            {topPerformers.map((u: any, i) => (
              <tr key={u.id}>
                <td><span className={`badge badge-${i === 0 ? "warning" : i < 3 ? "info" : "default"}`}>#{i + 1}</span></td>
                <td className="user-cell"><img className="avatar avatar-sm" src={avatarUrl(u.foto_url)} /><span>{u.nama}</span></td>
                <td><span className="badge badge-default">{u.role}</span></td>
                <td>{u.shift || "-"}</td>
                <td><span className="badge badge-success">{u.skor || 0}</span></td>
              </tr>
            ))}
            {topPerformers.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--text-muted)" }}>Belum ada data</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============ QR GENERATOR PAGE ============
function QRGeneratorPage() {
  const { toast } = useToast();
  const [checkpoints, setCheckpoints] = useState<any[]>([]);
  const [lokasi, setLokasi] = useState<any[]>([]);
  const [filterLokasi, setFilterLokasi] = useState("");
  const [generated, setGenerated] = useState<Set<string>>(new Set());
  useEffect(() => {
    (async () => {
      try { setCheckpoints(await checkpointsApi.list()); } catch {}
      try { setLokasi(await lokasiApi.list()); } catch {}
    })();
  }, []);

  const filtered = filterLokasi ? checkpoints.filter((c: any) => c.lokasi_id === filterLokasi) : checkpoints;

  const generateAll = () => {
    setGenerated(new Set(checkpoints.map((c: any) => c.id)));
    toast(`${checkpoints.length} QR Code berhasil digenerate`);
  };

  const printAll = () => {
    const cps = filtered.length > 0 ? filtered : checkpoints;
    const cards = cps.map((cp: any) => {
      const qrData = encodeURIComponent(cp.kode_qr || cp.id);
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrData}`;
      return `<div class="qr-card"><img src="${qrUrl}" width="180" height="180" /><div class="qr-name">${cp.nama}</div><div class="qr-area">${cp.area || ""}</div><div class="qr-code">${cp.kode_qr || cp.id}</div></div>`;
    }).join("");
    const html = `<!DOCTYPE html><html><head><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:sans-serif;padding:20px}.header{text-align:center;margin-bottom:20px;border-bottom:2px solid #2980b9;padding-bottom:10px}.header h1{font-size:18px;color:#2980b9}.grid{display:flex;flex-wrap:wrap;gap:16px;justify-content:center}.qr-card{width:220px;border:1px solid #ddd;border-radius:10px;padding:12px;text-align:center;page-break-inside:avoid}.qr-name{font-size:12px;font-weight:700;margin-top:8px}.qr-area{font-size:10px;color:#888}.qr-code{font-size:9px;color:#2980b9;font-weight:600;margin-top:4px;font-family:monospace}</style></head><body><div class="header"><h1>QR Checkpoint — PT Sopiak Satria Saga</h1><p>Dicetak: ${new Date().toLocaleDateString("id-ID")} • Total: ${cps.length}</p></div><div class="grid">${cards}</div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); setTimeout(() => win.print(), 1000); }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><i className="fas fa-qrcode" /> QR Generator</h1>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={generateAll}><i className="fas fa-magic" /> Generate Semua</button>
          <button className="btn btn-outline" onClick={printAll}><i className="fas fa-print" /> Print Semua</button>
        </div>
      </div>
      <div className="section-card" style={{ marginBottom: 16 }}>
        <p className="muted" style={{ marginBottom: 12 }}>Generate dan cetak QR Code untuk setiap checkpoint. QR ini digunakan oleh anggota saat patroli untuk scan checkpoint.</p>
        <div className="filters-row">
          <select className="form-select" value={filterLokasi} onChange={(e) => setFilterLokasi(e.target.value)}>
            <option value="">Semua Lokasi</option>
            {lokasi.map((l: any) => <option key={l.id} value={l.id}>{l.nama}</option>)}
          </select>
        </div>
      </div>
      <div className="section-card" style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>QR Code</th><th>Nama</th><th>Area</th><th>Lokasi</th><th>Kode QR</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {filtered.map((cp: any) => {
              const isGen = generated.has(cp.id);
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(cp.kode_qr || cp.id)}`;
              return (
                <tr key={cp.id}>
                  <td>{isGen ? <img src={qrUrl} width={60} height={60} style={{ borderRadius: 4 }} alt="QR" /> : <span style={{ color: "var(--text-muted)", fontSize: 12 }}>—</span>}</td>
                  <td style={{ fontWeight: 600 }}>{cp.nama}</td>
                  <td>{cp.area || "-"}</td>
                  <td>{lokasi.find((l: any) => l.id === cp.lokasi_id)?.nama || "-"}</td>
                  <td><code style={{ fontSize: 11, color: "var(--primary)" }}>{cp.kode_qr || cp.id}</code></td>
                  <td><span className={`badge badge-${isGen ? "success" : "default"}`}>{isGen ? "Ready" : "Pending"}</span></td>
                  <td>
                    {!isGen ? (
                      <button className="btn btn-sm btn-primary" onClick={() => setGenerated(prev => new Set(prev).add(cp.id))}><i className="fas fa-magic" /> Generate</button>
                    ) : (
                      <button className="btn btn-sm btn-outline" onClick={() => {
                        const html = `<!DOCTYPE html><html><head><style>body{display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif}.card{text-align:center;border:2px solid #2980b9;border-radius:16px;padding:30px}h2{color:#2980b9;font-size:16px}.area{color:#888;font-size:12px;margin-bottom:16px}code{font-family:monospace;font-size:14px;color:#2980b9;font-weight:700}</style></head><body><div class="card"><h2>${cp.nama}</h2><div class="area">${cp.area || ""}</div><img src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(cp.kode_qr || cp.id)}" width="280" /><br/><code>${cp.kode_qr || cp.id}</code></div></body></html>`;
                        const win = window.open("", "_blank"); if (win) { win.document.write(html); win.document.close(); setTimeout(() => win.print(), 1000); }
                      }}><i className="fas fa-print" /> Print</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-muted)" }}>Tidak ada checkpoint. Buat dulu di menu Checkpoint.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============ ROLE GUARD ============
function RoleGuard({
  children,
  path,
}: {
  children: React.ReactNode;
  path: string;
}) {
  if (!isMenuAllowed(path)) {
    return (
      <div
        className="section-card"
        style={{ textAlign: "center", padding: 60 }}
      >
        <i
          className="fas fa-lock"
          style={{ fontSize: 48, color: "var(--danger)", marginBottom: 16 }}
        />
        <h2>Akses Ditolak</h2>
        <p style={{ color: "var(--text-muted)" }}>
          Anda tidak memiliki izin untuk mengakses halaman ini.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

// ============ MAIN APP ============
export default function App() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className="loading">
        <div className="spinner" />
        Memuat...
      </div>
    );
  if (!user)
    return (
      <AppSettingsProvider>
        <ToastProvider>
          <Routes>
            <Route path="*" element={<LoginPage />} />
          </Routes>
        </ToastProvider>
      </AppSettingsProvider>
    );
  return (
    <AppSettingsProvider>
      <ToastProvider>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route
                path="/lokasi"
                element={
                  <RoleGuard path="/lokasi">
                    <LokasiPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/personil"
                element={
                  <RoleGuard path="/personil">
                    <PersonilPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/absensi"
                element={
                  <RoleGuard path="/absensi">
                    <AbsensiPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/patroli"
                element={
                  <RoleGuard path="/patroli">
                    <PatroliPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/laporan-harian"
                element={
                  <RoleGuard path="/laporan-harian">
                    <LaporanHarianPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/laporan-kejadian"
                element={
                  <RoleGuard path="/laporan-kejadian">
                    <LaporanKejadianPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/serah-terima"
                element={
                  <RoleGuard path="/serah-terima">
                    <SerahTerimaPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/checkpoint"
                element={
                  <RoleGuard path="/checkpoint">
                    <CheckpointPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/routes"
                element={
                  <RoleGuard path="/routes">
                    <RoutesPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/pos-jaga"
                element={
                  <RoleGuard path="/pos-jaga">
                    <PosJagaPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/jadwal"
                element={
                  <RoleGuard path="/jadwal">
                    <JadwalPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/shift-assignment"
                element={
                  <RoleGuard path="/shift-assignment">
                    <ShiftAssignmentPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/broadcast"
                element={
                  <RoleGuard path="/broadcast">
                    <BroadcastPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/panic"
                element={
                  <RoleGuard path="/panic">
                    <PanicPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/export"
                element={
                  <RoleGuard path="/export">
                    <ExportPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/live-map"
                element={
                  <RoleGuard path="/live-map">
                    <LiveMapPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/geofence"
                element={
                  <RoleGuard path="/geofence">
                    <GeofencePage />
                  </RoleGuard>
                }
              />
              <Route
                path="/backup"
                element={
                  <RoleGuard path="/backup">
                    <BackupPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/clients"
                element={
                  <RoleGuard path="/clients">
                    <ClientsPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/analytics"
                element={
                  <RoleGuard path="/analytics">
                    <AnalyticsPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/qr-generator"
                element={
                  <RoleGuard path="/qr-generator">
                    <QRGeneratorPage />
                  </RoleGuard>
                }
              />
              <Route path="/login" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
        <PWAUpdatePrompt />
      </ToastProvider>
    </AppSettingsProvider>
  );
}

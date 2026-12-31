// Satu-satunya pintu ke Supabase. Halaman lain mengimpor dari sini.
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";
import { KONTEN_AWAL } from "./konten-awal.js";

export const siap = !SUPABASE_KEY.startsWith("TEMPEL");
// Dibaca sebelum client dibuat, karena client membersihkan alamat setelah memakainya
export const dariEmail = new URLSearchParams(location.hash.slice(1));
export const db = siap ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const TERJEMAH = [
  ["Invalid login credentials", "Email atau password salah."],
  ["already registered", "Email ini sudah punya akun. Silakan log in."],
  ["Email not confirmed", "Email belum dikonfirmasi. Cek kotak masuk atau folder spam."],
  ["rate limit", "Terlalu banyak permintaan email. Coba lagi nanti atau hubungi admin."],
  ["Password should be", "Password minimal 8 karakter."],
  ["should be different", "Password baru harus berbeda dari yang lama."],
  ["validate email", "Format email belum benar."],
  ["invalid format", "Format email belum benar."],
  ["Auth session missing", "Sesi sudah berakhir. Silakan log in lagi."],
  ["Failed to fetch", "Tidak bisa terhubung ke server. Cek koneksi internetmu."],
  ["instagram_check", "Username Instagram hanya boleh huruf, angka, titik, dan garis bawah."],
  ["order_satu_menunggu", "Member ini masih punya order yang menunggu. Proses dulu order itu."],
  ["mime type", "Jenis file ini tidak didukung."],
  ["row-level security", "Akunmu tidak punya izin untuk tindakan ini."],
  ["data_modul_lapak", "Lapak ini masih berisi modul. Pindahkan atau hapus modulnya dulu."],
  ["data_lapak_pkey", "Nama lapak ini sudah ada."],
  ["TOTP code", "Kodenya salah atau sudah berganti. Ketik kode terbaru dari aplikasi."],
  ["maximum allowed size", "Ukuran file terlalu besar (batas paket gratis Supabase 50 MB)."]
];
export function pesanError(e) {
  const m = String(e?.message || e);
  return (TERJEMAH.find(([k]) => m.toLowerCase().includes(k.toLowerCase())) || [0, m])[1];
}

/* Jalankan query: kembalikan datanya, atau lempar error berbahasa Indonesia */
export async function ambil(query) {
  const { data, error } = await query;
  if (error) throw new Error(pesanError(error));
  return data;
}

/* Edge Function "akun": login nomor WhatsApp, kode password, email sambutan. Tetap terkirim walau halaman berpindah */
export async function layanan(tugas, isi = {}, token = SUPABASE_KEY) {
  let r;
  try { r = await fetch(SUPABASE_URL + "/functions/v1/akun", { method: "POST", keepalive: true, headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", ...(token === SUPABASE_KEY ? {} : { Authorization: "Bearer " + token }) }, body: JSON.stringify({ tugas, ...isi }) }); }
  catch { throw new Error("Tidak bisa terhubung ke server. Cek koneksi internetmu."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.pesan || "Layanan ini belum aktif. Pakai email, atau chat admin.");
  return d;
}

/* API membatasi 1.000 baris sekali ambil, jadi ambil berhalaman */
export async function ambilSemua(buatQuery) {
  const hasil = [];
  for (let i = 0; ; i += 1000) {
    const bagian = await ambil(buatQuery().range(i, i + 999));
    hasil.push(...bagian);
    if (bagian.length < 1000) return hasil;
  }
}

/* 0812..., 62812..., +62 812-... Sama dengan aturan di database */
export const nomorBenar = t => { const n = String(t || "").replace(/\D/g, "").replace(/^(62|0)+/, "").length; return n >= 9 && n <= 14; };

/* Siapa yang sedang membuka web? null jika belum masuk.
   "premium" di sini hanya untuk tampilan, kunci sebenarnya ada di RLS. */
let sayaCache;
export function saya(segar) {
  if (!sayaCache || segar) sayaCache = (async () => {
    if (!db) return null;
    const { data: { session } } = await db.auth.getSession();
    if (!session) return null;
    const p = await ambil(db.from("data_member").select("*").eq("id", session.user.id).maybeSingle());
    if (!p) { await db.auth.signOut({ scope: "local" }); return null; }
    const aktif = p.status === "premium" && (!p.premium_sampai || new Date(p.premium_sampai) > new Date());
    return { ...p, admin: p.peran === "admin", premium: p.peran === "admin" || aktif, tanpaNomor: p.peran !== "admin" && !nomorBenar(p.no_whatsapp) };
  })();
  return sayaCache;
}

/* Keadaan satu modul untuk member ini: terbuka, tuntas, lulus, nilai quiz (dihitung database) */
export const tahapnya = t => ({ soal: t?.jumlah_soal || 0, terbuka: t?.terbuka ?? true, lulus: !!t?.lulus, nilai: t?.nilai ?? null });
/* Modul sebelumnya di jalur yang sama yang belum lulus. null = modul ini terbuka */
export const penghalang = (m, daftar) => m.terbuka ? null : daftar.find(x => x.jalur === m.jalur && !x.lulus && (x.level - m.level || x.tahap - m.tahap) < 0) || null;

/* Lapak industri yang tampil, sesuai urutan admin */
let lapakCache;
export const lapakSemua = () => lapakCache ||= ambil(db.from("data_lapak").select("*").eq("tampil", true).order("urutan").order("nama")).catch(() => ["Bisnis", "Trading"].map(nama => ({ nama, keterangan: "", dipelajari: "", cocok_untuk: "", hasil: "", ikon: "bintang" })));

/* Modul yang tayang, lengkap dengan daftar judul videonya. Urut per level, jalur, lalu tahap */
/* Pengunjung hanya melihat lapak yang sudah ada modulnya */
export const lapakBerisi = (lapak, modul) => lapak.filter(l => modul.some(m => m.jalur === l.nama));
export async function katalog() {
  const [modul, video, tahap] = await Promise.all([
    ambil(db.from("data_modul").select("*").eq("status", "tayang").order("level").order("jalur").order("tahap").order("urutan").order("judul")),
    ambil(db.rpc("lihat_daftar_video")), ambil(db.rpc("lihat_tahap"))]);
  return modul.map(m => ({ ...m, ...tahapnya(tahap.find(t => t.modul_id === m.id)), video: video.filter(v => v.modul_id === m.id) })).filter(m => m.video.length);
}

/* Isi yang belum pernah disimpan admin memakai isi awal, sampai ke tiap kolomnya */
const lengkapi = isi => Object.fromEntries(Object.entries(KONTEN_AWAL).map(([k, awal]) => { const x = isi[k]; return [k, x === undefined || x === null ? awal : Array.isArray(awal) || Array.isArray(x) ? x : { ...awal, ...x }]; }));

/* Isi web: tampilkan salinan terakhir dulu, lalu perbarui dari database */
export async function konten(pakai) {
  const KUNCI = "bti-isi-website";
  let lama = null;
  try { lama = localStorage.getItem(KUNCI); } catch {}
  if (lama) pakai(lengkapi(JSON.parse(lama)));
  try {
    if (!db) throw 0;
    const baris = await ambil(db.from("isi_website").select("bagian,isi").order("bagian"));
    const baru = JSON.stringify(Object.fromEntries(baris.map(b => [b.bagian, b.isi])));
    if (baru === lama) return;
    try { localStorage.setItem(KUNCI, baru); } catch {}
    pakai(lengkapi(JSON.parse(baru)));
  } catch {
    if (!lama) pakai(KONTEN_AWAL);
  }
}

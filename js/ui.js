// Komponen yang dipakai semua halaman
import { db, siap, saya, ambil, nomorBenar } from "./db.js";

export const $ = (s, el = document) => el.querySelector(s);
export const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const LEVEL = { 1: "Rookie", 2: "Pro", 3: "Elite" };
export const KET_LEVEL = { 1: "Fondasi. Mulai dari sini walau belum tahu apa-apa.", 2: "Strategi. Ubah dasar menjadi cara kerja yang rapi.", 3: "Sistem. Untuk yang sudah jalan dan ingin lebih terukur." };
export const namaLevel = n => "Level " + n + " " + LEVEL[n];
/* Teks beberapa baris dari admin menjadi daftar */
export const perBaris = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean);

/* Gambar garis kecil. Nama-nama ini yang bisa dipilih admin untuk lapak */
const GARIS = {
  bintang: "M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.300-.8z", toko: "M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5", grafik: "M4 4v16h16M8 16v-4M12 16V8M16 16v-6M8 9V7M12 6V4M16 7V5",
  buku: "M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4zM20 5h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5z", kode: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16", pengeras: "M4 10v4h4l8 5V5l-8 5zM19 9v6M6 14v6h3v-5", obrolan: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
  malam: "M20 14a8 8 0 1 1-9-11 7 7 0 0 0 9 11z", harga: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14v3", relasi: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M16 11a3 3 0 1 0 0-6M2 20c0-4 2-6 6-6s6 2 6 6M17 14c3 0 5 2 5 6", lapak: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  uang: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M6 10v4M18 10v4", kamera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6", hukum: "M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z", sehat: "M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z", gedung: "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3", kunci: "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z", perisai: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"
};
export const PILIHAN_IKON = [["bintang", "Bintang"], ["toko", "Toko"], ["grafik", "Grafik"], ["buku", "Buku"], ["kode", "Kode komputer"], ["pengeras", "Pengeras suara"], ["uang", "Uang"], ["kamera", "Kamera"], ["hukum", "Timbangan hukum"], ["sehat", "Hati"], ["gedung", "Gedung"], ["relasi", "Orang"], ["obrolan", "Obrolan"]];
export function ikon(nama, kelas = "ikon") {
  const el = h("i." + kelas, { "aria-hidden": "true" });
  el.innerHTML = `<svg viewBox="0 0 24 24"><path d="${GARIS[nama] || GARIS.bintang}"/></svg>`;
  return el;
}

/* h("a.btn", {href:"#"}, "Teks"): teks selalu masuk sebagai teks, jadi aman dari kode titipan */
export function h(tag, isi = {}, ...anak) {
  const [nama, ...kelas] = tag.split(".");
  const el = document.createElement(nama || "div");
  if (kelas.length) el.className = kelas.join(" ");
  for (const [k, v] of Object.entries(isi || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el[k] = v;
    else if (k === "value" || k === "checked") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...anak.flat(9).filter(a => a !== null && a !== undefined && a !== false));
  return el;
}

export const rupiah = n => "Rp " + Number(n || 0).toLocaleString("id-ID");
export const tanggal = t => t ? new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";
export const jam = t => new Date(t).toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
export const linkWa = (no, pesan) => "https://wa.me/" + String(no).replace(/\D/g, "").replace(/^0/, "62") + (pesan ? "?text=" + encodeURIComponent(pesan) : "");
export const amanUrl = u => /^(https?:\/\/|img\/)/i.test(u || "") ? u : "";

let jamToast;
export function toast(teks, salah) {
  let el = $("#toast");
  if (!el) document.body.append(el = h("div", { id: "toast", role: "status", popover: "manual" }));
  el.textContent = teks;
  el.classList.toggle("salah", !!salah);
  if (el.showPopover) { if (el.matches(":popover-open")) el.hidePopover(); el.showPopover(); }
  clearTimeout(jamToast);
  jamToast = setTimeout(() => el.hidePopover?.(), 3600);
}

/* Kunci tombol selama proses berjalan, tampilkan error jika gagal */
export async function proses(tombol, teks, kerja, tempatError) {
  const asli = [...tombol.childNodes];
  if (tempatError) tempatError.hidden = true;
  tombol.disabled = true;
  tombol.replaceChildren(teks);
  try { return await kerja(); }
  catch (e) {
    if (tempatError) { tempatError.textContent = e.message; tempatError.hidden = false; }
    else toast(e.message, true);
  } finally { tombol.disabled = false; tombol.replaceChildren(...asli); }
}

/* Username Discord, bukan nama tampilan: huruf kecil, angka, titik, garis bawah, 2 sampai 32 karakter */
export function usernameDiscord(teks) {
  const n = String(teks || "").trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9._]{2,32}$/.test(n)) throw new Error("Itu bukan username Discord. Username hanya berisi huruf, angka, titik, dan garis bawah, tanpa spasi. Contoh: namamu_123");
  return n;
}
export const caraDiscord = () => h("details.cara-discord", {}, h("summary", {}, "Di mana melihat username Discord?"), h("ol", {}, h("li", {}, "Buka aplikasi Discord."), h("li", {}, "HP: ketuk foto profilmu di pojok kanan bawah. Laptop: klik namamu di pojok kiri bawah."), h("li", {}, "Ada dua nama. Yang besar itu nama tampilan. Pakai yang kecil di bawahnya, itu username-nya.")));

export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); toast("Tersalin"); }
  catch { toast("Gagal menyalin, salin manual ya", true); }
}

/* Teks sederhana: ## judul, **tebal**, - daftar, 1. daftar, > kutipan, [teks](https://...), ![ket](gambar) */
function sebaris(teks) {
  const pola = /\*\*(.+?)\*\*|`([^`]+)`|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\n/g;
  const out = [];
  let i = 0;
  for (const m of teks.matchAll(pola)) {
    out.push(teks.slice(i, m.index));
    i = m.index + m[0].length;
    if (m[1]) out.push(h("strong", {}, m[1]));
    else if (m[2]) out.push(h("code", {}, m[2]));
    else if (m[4]) out.push(amanUrl(m[4]) ? h("img", { src: m[4], alt: m[3], loading: "lazy" }) : m[0]);
    else if (m[6]) out.push(amanUrl(m[6]) ? h("a", { href: m[6], target: "_blank", rel: "noopener noreferrer" }, m[5]) : m[0]);
    else out.push(h("br"));
  }
  return [...out, teks.slice(i)];
}
export function tulisan(teks) {
  return String(teks || "").replace(/\r/g, "").split(/\n{2,}/).map(b => b.trim()).filter(Boolean).flatMap(b => {
    const judul = b.match(/^(#{1,3}) (.+)(?:\n([\s\S]+))?$/);
    if (judul) return [h("h3", {}, judul[2]), ...(judul[3] ? tulisan(judul[3]) : [])];
    const baris = b.split("\n");
    if (baris.every(x => /^[-*] /.test(x))) return h("ul", {}, baris.map(x => h("li", {}, sebaris(x.slice(2)))));
    if (baris.every(x => /^\d+[.)] /.test(x))) return h("ol", {}, baris.map(x => h("li", {}, sebaris(x.replace(/^\d+[.)] /, "")))));
    if (b.startsWith("> ")) return h("blockquote", {}, sebaris(b.replace(/^> ?/gm, "")));
    return h("p", {}, sebaris(b));
  });
}

/* YouTube, Vimeo, Google Drive, atau file video langsung */
export function video(url) {
  if (!amanUrl(url)) return null;
  const yt = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})/);
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  const gd = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  const src = yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` : vm ? `https://player.vimeo.com/video/${vm[1]}${vm[2] ? "?h=" + vm[2] : ""}` : gd ? `https://drive.google.com/file/d/${gd[1]}/preview` : "";
  return h("div.video", {}, src
    ? h("iframe", { src, title: "Video", loading: "lazy", allow: "fullscreen; picture-in-picture; encrypted-media", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })
    : h("video", { src: url, controls: true, playsinline: true, controlslist: "nodownload" }));
}

/* Sampul modul: foto jika ada, kalau tidak digambar dari judulnya (Trading: candle, Bisnis: grafik batang) */
export function sampul(m) {
  if (amanUrl(m.foto_sampul)) return h("img.sampul", { src: m.foto_sampul, alt: "", loading: "lazy" });
  let s = [...m.judul].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7, y = 112, isi = "";
  const acak = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (m.jalur === "Bisnis") {
    const titik = [];
    for (let i = 0; i < 9; i++) {
      const t = 26 + i * 11 + acak() * 24, x = 18 + i * 33;
      isi += `<rect x="${x}" y="${176 - t}" width="20" height="${t}" rx="2" fill="${i % 3 === 2 ? "#dfe3e6" : "#30363b"}" stroke="#8b9299"/>`;
      titik.push(x + 10 + " " + (160 - t));
    }
    isi += `<path d="M${titik.join("L")}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`;
  } else for (let i = 0; i < 17; i++) {
    const b = Math.max(24, Math.min(140, y - 3.4 + (acak() - .5) * 40)), a = Math.min(y, b), t = Math.max(4, Math.abs(y - b)), x = 14 + i * 18;
    isi += `<path d="M${x + 5} ${a - 5 - acak() * 9}V${a + t + 5 + acak() * 9}" stroke="#8b9299"/><rect x="${x}" y="${a}" width="10" height="${t}" fill="${b < y ? "#dfe3e6" : "#2b3035"}" stroke="#8b9299"/>`;
    y = b;
  }
  const el = h("div.sampul");
  el.innerHTML = `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${isi}</svg>`;
  return el;
}

/* Muncul halus saat digulir, sekali saja */
const pengamat = tenang ? null : new IntersectionObserver(l => {
  let i = 0; // yang sudah terlewati langsung tampil, jadi lompat lewat menu tidak menunggu antrean
  l.filter(e => e.isIntersecting).forEach(e => {
    pengamat.unobserve(e.target);
    if (e.boundingClientRect.bottom < 0) return e.target.classList.remove("muncul");
    const jeda = Math.min(i++, 5) * 70;
    e.target.style.transitionDelay = jeda + "ms";
    e.target.classList.add("tampil");
    setTimeout(() => { e.target.classList.remove("muncul", "tampil"); e.target.style.transitionDelay = ""; }, 1100 + jeda);
  });
}, { rootMargin: "99999px 0px -7% 0px" });
export function munculkan(akar = document) {
  if (pengamat) akar.querySelectorAll("[data-muncul]").forEach(el => {
    el.removeAttribute("data-muncul");
    if (el.getBoundingClientRect().top > innerHeight * .9) { el.classList.add("muncul"); pengamat.observe(el); }
  });
}

export function kosong(judul, isi, ...aksi) {
  return h("div.kosong", {}, h("h2", {}, judul), h("p", {}, isi), aksi.length ? h("div.baris", {}, aksi) : null);
}
export const lencana = (jenis, teks) => h("span.lencana." + jenis, {}, teks);
export const lencanaAkses = (akses, teks) => lencana(akses === "free" ? "hijau" : "premium", teks || akses.toUpperCase());
/* Satu modul bisa berisi video FREE dan PREMIUM sekaligus */
export function aksesModul(video) {
  if (!video.length) return [];
  const free = video.filter(v => v.akses === "free").length, premium = video.length - free;
  if (!free || !premium) return [lencanaAkses(free ? "free" : "premium")];
  return [lencanaAkses("free", free + " FREE"), lencanaAkses("premium", premium + " PREMIUM")];
}

/* Kartu modul di katalog dan dashboard. halang = modul yang harus lulus dulu */
export function kartuModul(m, selesai = new Set(), halang) {
  const n = m.video.filter(v => selesai.has(v.id)).length, menit = m.video.reduce((a, v) => a + v.menit, 0);
  return h("a.modul.sorot" + (halang ? ".kunci" : ""), { href: "modul.html?m=" + m.id, "data-muncul": true }, sampul(m), h("div.isi", {}, h("div.baris", {}, lencana(m.lulus ? "logam" : "biasa", (m.lulus ? "✓ " : "") + "Tahap " + m.tahap), aksesModul(m.video)), h("h3", {}, m.judul), h("p", {}, m.ringkasan),
    h("div.bawah", {}, [m.video.length + " materi", menit ? menit + " menit" : "", n ? n + " selesai" : ""].filter(Boolean).join(", "), n ? h("div.lajur", {}, h("i", { style: `width:${n / m.video.length * 100}%` })) : null,
      h("p.ket-tahap", {}, halang ? `Terkunci. Selesaikan dulu: ${halang.judul}` : m.lulus ? m.nilai === null ? "Selesai" : `Quiz lulus, nilai ${m.nilai}` : m.soal ? m.nilai === null ? `Diakhiri quiz ${m.soal} soal` : `Quiz belum lulus, nilai terbaik ${m.nilai}` : null))));
}

/* Foto profil member, atau inisialnya */
export const urlFoto = jalur => jalur ? db.storage.from("avatar").getPublicUrl(jalur).data.publicUrl : "";
export function avatar(nama, url) {
  return h("span.avatar", { "aria-hidden": "true" }, amanUrl(url) ? h("img", { src: url, alt: "", loading: "lazy" }) : (nama || "?").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "?");
}

/* Kecilkan gambar sebelum diunggah supaya web tetap ringan */
export async function kecilkan(file, maks, persegi) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error("File ini bukan gambar yang bisa dibaca. Pakai JPG, PNG, atau WebP."); }
  const sisi = Math.min(bmp.width, bmp.height), w = persegi ? sisi : bmp.width, t = persegi ? sisi : bmp.height, s = Math.min(1, maks / Math.max(w, t));
  const c = h("canvas", { width: Math.round(w * s), height: Math.round(t * s) });
  c.getContext("2d").drawImage(bmp, (bmp.width - w) / 2, (bmp.height - t) / 2, w, t, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/webp", .84));
  return { blob, nama: crypto.randomUUID() + (blob.type === "image/webp" ? ".webp" : ".png") };
}

/* Pergantian isi yang halus. Kalau browser menolak, isinya tetap berganti. */
export function transisi(ganti) {
  if (!document.startViewTransition || tenang || document.hidden) return ganti();
  const t = document.startViewTransition(ganti);
  t.ready.catch(() => {}); t.finished.catch(() => {});
}

/* Angka berjalan dari 0 */
export function hitungNaik(el, sampai) {
  if (tenang || !sampai) { el.textContent = sampai; return el; }
  const mulai = performance.now();
  el.textContent = 0;
  requestAnimationFrame(function langkah(t) {
    const p = Math.min(1, Math.max(0, t - mulai) / 900);
    el.textContent = Math.round(sampai * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(langkah);
  });
  return el;
}

/* Cahaya yang mengikuti kursor di kartu berkelas "sorot" */
addEventListener("pointermove", e => {
  const el = e.pointerType === "mouse" && e.target.closest?.(".sorot");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", e.clientX - r.left + "px");
  el.style.setProperty("--my", e.clientY - r.top + "px");
}, { passive: true });

/* Logo CBN. Warnanya mengikuti warna teks; tiap gambar butuh id gradasi sendiri. */
const GRADASI = [["a", "440 690 460 850", [0, .98, 1, .8]], ["b", "610 560 640 790", [0, .98, .45, .84, 1, .46]], ["c", "790 400 850 680", [0, 1, .45, .84, .75, .58, 1, .26]], ["d", "480 862 850 760", [0, .95, .45, .45, 1, .3]], ["e", "990 455 960 620", [0, .8, .5, .86, 1, 1]]];
let nomorLogo = 0;
export function gambarLogo() {
  const k = "logo" + ++nomorLogo, isi = GRADASI.map(([id, arah, s]) => {
    const [x1, y1, x2, y2] = arah.split(" "); let henti = "";
    for (let i = 0; i < s.length; i += 2) henti += `<stop offset="${s[i]}" stop-color="currentColor" stop-opacity="${s[i + 1]}"/>`;
    return `<linearGradient id="${k + id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${henti}</linearGradient>`;
  }).join("");
  const bidang = (id, d) => `<path fill="url(#${k + id})" d="${d}"/>`;
  return `<svg viewBox="244 341 811 553" aria-hidden="true"><defs>${isi}</defs>`
    + bidang("a", "M381 735 534 655 525 690 496 811 352 865z") + bidang("b", "M546 605 706 518 697 552 652 763 576 801 605 650 525 690z")
    + bidang("c", "M718 465 942 342 877 656Q812 710 733 747L780 511 697 552z") + bidang("d", "M859 729 842 797Q660 850 480 868 700 815 859 729z")
    + bidang("e", "M245 893C480 868 712 785 862 667 985 570 1030 463 929 453 1010 452 1054 492 1054 527 1054 610 950 682 859 730 690 824 480 888 245 893z") + "</svg>";
}
export function logo() {
  const a = h("a.logo", { href: "index.html" });
  a.setAttribute("aria-label", "CBN");
  a.innerHTML = gambarLogo() + "<span><b>CBN</b><span>Bisnis &amp; Trading</span></span>";
  return a;
}

/* Sisa hari premium: negatif = sudah lewat, null = tanpa batas atau bukan premium */
export const sisaHari = m => m.status === "premium" && m.premium_sampai ? Math.ceil((new Date(m.premium_sampai) - Date.now()) / 864e5) : null;

const lalu = t => { const m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 1 ? "Baru saja" : m < 60 ? m + " menit lalu" : m < 1440 ? Math.floor(m / 60) + " jam lalu" : m < 10080 ? Math.floor(m / 1440) + " hari lalu" : tanggal(t); };
const GAMBAR_NOTIF = { welcome: "M4 13l5 5L20 6", modul: "M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4zM20 5h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5z", pengumuman: "M4 10v4h4l8 5V5l-8 5zM19 9v6", event: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5", berhasil: "M4 13l5 5L20 6", kuning: "M12 7v6l4 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18", merah: "M12 5v9M12 18v1" };
/* Lonceng notifikasi di kepala halaman */
function lonceng() {
  const angka = h("span.jumlah-notif", { hidden: true }), daftar = h("ul"), panel = h("div.panel-notif", { id: "notif", popover: "auto", "aria-label": "Notifikasi" }, h("h2", {}, "Notifikasi"), daftar);
  const tombol = h("button.lonceng", { type: "button", "aria-label": "Notifikasi", popovertarget: "notif" });
  tombol.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 21h4"/></svg>';
  tombol.append(angka);
  const muat = async () => {
    const { data, error } = await db.rpc("lihat_notifikasi");
    if (error) { daftar.replaceChildren(h("li.redup", {}, "Notifikasi belum bisa dimuat.")); return; }
    const n = data.filter(x => x.baru).length;
    angka.hidden = !n; angka.textContent = n > 9 ? "9+" : n;
    tombol.classList.toggle("ada", !!n);
    tombol.setAttribute("aria-label", n ? `Notifikasi, ${n} belum dibaca` : "Notifikasi");
    if (panel.matches(":popover-open")) return;
    daftar.replaceChildren(...data.map(x => {
      const i = h("i", { "aria-hidden": "true" }); i.innerHTML = `<svg viewBox="0 0 24 24"><path d="${GAMBAR_NOTIF[x.jenis] || GAMBAR_NOTIF.pengumuman}"/></svg>`;
      return h("li", {}, h("a.notif." + x.jenis + (x.baru ? ".baru" : ""), { href: x.tautan, onclick: () => panel.hidePopover() }, i, h("span", {}, h("b", {}, x.judul), h("span", {}, x.isi), h("small", {}, lalu(x.waktu)))));
    }));
    if (!data.length) daftar.replaceChildren(h("li.redup", {}, "Belum ada notifikasi."));
  };
  panel.addEventListener("toggle", async e => {
    if (e.newState !== "open" || angka.hidden) return;
    const { error } = await db.rpc("tandai_notif_dibaca");
    if (!error) { angka.hidden = true; tombol.classList.remove("ada"); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) muat(); });
  setInterval(() => { if (!document.hidden) muat(); }, 12e4);
  muat();
  return [tombol, panel];
}

/* Menu atas hanya berisi HALAMAN. Bagian yang tinggal digulir di Beranda dikelompokkan di sini. */
export const BAGIAN_BERANDA = [["visi", "Tentang kami"], ["lapak", "Lapak industri"], ["benefit", "Benefit premium"], ["harga", "Daftar Premium"], ["tim", "Tim"], ["faq", "FAQ"]];

/* Kepala halaman menyesuaikan: pengunjung, member, atau admin */
export async function kepala(aktif) {
  const tautan = [["index.html", "Beranda"], ["modul.html", "Modul"], ["modul.html#ebook", "E-book"], ["guide.html", "Guide"]];
  const sub = h("div.sub-menu", {}, h("b", {}, "Isi halaman Beranda"), BAGIAN_BERANDA.map(([id, t]) => h("a", { href: "index.html#" + id }, t)));
  const nav = h("nav", { id: "menu", "aria-label": "Menu utama" }, tautan.map(([u, t]) => h("a", { href: u, "aria-current": u === aktif ? "page" : null }, t)), sub);
  /* E-book berada di halaman Modul, jadi penandanya mengikuti alamat */
  const tandai = () => { if (aktif === "modul.html") nav.querySelectorAll(":scope > a").forEach((a, i) => { if (i === 1 || i === 2) (location.hash === "#ebook" || /ebook=/.test(location.search)) === (i === 2) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); }); };
  tandai(); addEventListener("hashchange", tandai);
  const kanan = h("div.kanan");
  const tombol = h("button.menu", { type: "button", "aria-label": "Buka menu", "aria-expanded": "false", "aria-controls": "menu" }, h("i"), h("i"));
  const el = h("header", {}, h("div.in", {}, logo(), nav, kanan, tombol));
  const buka = v => { el.classList.toggle("buka", v); tombol.setAttribute("aria-expanded", v); };
  tombol.onclick = () => buka(!el.classList.contains("buka"));
  nav.addEventListener("click", () => buka(false));
  document.body.prepend(el);
  if (location.protocol === "file:") el.after(h("p.pita", {}, "Buka lewat Live Server atau alamat web, bukan klik dua kali filenya."));
  let s = null;
  try { s = await saya(); } catch {}
  if (s) {
    if (s.admin) sub.before(h("a", { href: "admin.html", "aria-current": aktif === "admin.html" ? "page" : null }, "Admin"));
    kanan.append(...lonceng(), h("a.btn.kecil", { href: "akun.html" }, "Dashboard"));
  } else {
    kanan.append(h("a.btn.garis.kecil.daftar", { href: "masuk.html" }, "Log in"), h("a.btn.kecil", { href: "masuk.html#daftar" }, "Mulai di sini"));
  }
  return s;
}

/* Foto latar pilihan admin, digelapkan supaya tulisan tetap terbaca */
function pasangLatar(t) {
  const url = amanUrl(t?.latar), b = document.body;
  b.classList.toggle("berlatar", !!url);
  if (!url) return;
  b.style.setProperty("--latar-foto", `url(${JSON.stringify(new URL(url, location.href).href)})`);
  b.style.setProperty("--gelap", Math.min(95, Math.max(30, Number(t.gelap) || 75)) / 100);
}

/* Nama level bisa diganti admin */
function pasangLevel(d) { d.slice(0, 3).forEach((x, i) => { if (x.nama) LEVEL[i + 1] = x.nama; KET_LEVEL[i + 1] = x.ket; }); }
/* Pita info di atas halaman, misalnya untuk promo atau perubahan jadwal */
function pasangPita(p) {
  $(".pita-info")?.remove();
  if (p.tampil !== "ya" || !p.isi) return;
  const url = amanUrl(p.tautan);
  document.body.prepend(h(url ? "a.pita-info" : "p.pita-info", url ? { href: url } : {}, p.isi));
}

export function kaki(k) {
  pasangLatar(k.tampilan); pasangLevel(k.level); pasangPita(k.pita);
  const d = k.kontak, q = k.kutipan[Math.floor(Math.random() * k.kutipan.length)];
  const wa = [d.wa_1, d.wa_2].filter(Boolean).map((n, i) => h("li", {}, h("a", { href: linkWa(n), target: "_blank", rel: "noopener noreferrer" }, "WhatsApp admin " + (i + 1))));
  const el = h("footer", {}, h("div.in", {},
    h("div.kolom", {},
      h("div", {}, logo(), h("p.kutip", {}, q?.isi || "")),
      h("div", {}, h("h3", {}, "Hubungi admin"), h("ul", {}, wa, h("li", {}, h("button.tautan", { type: "button", onclick: () => salin(d.discord_admin) }, "Discord " + d.discord_admin)))),
      h("div", {}, h("h3", {}, "Jelajahi"), h("ul", {}, h("li", {}, h("a", { href: "modul.html" }, "Modul")), h("li", {}, h("a", { href: "modul.html#ebook" }, "E-book")), h("li", {}, h("a", { href: "index.html#benefit" }, "Benefit premium")), h("li", {}, h("a", { href: "guide.html" }, "Guide: cara pakai")), h("li", {}, h("a", { href: "index.html#best-member" }, "Best Member")), h("li", {}, h("a", { href: "index.html#founder" }, "Founder")), h("li", {}, h("a", { href: amanUrl(d.discord_undangan), target: "_blank", rel: "noopener noreferrer" }, "Server Discord"))))),
    h("p.risiko", {}, k.kaki.risiko),
    h("div.akhir", {}, h("span", {}, "© " + new Date().getFullYear() + " CBN"), h("span", {}, k.kaki.kredit))));
  $("footer")?.remove();
  document.body.append(el);
}

/* Halaman yang wajib masuk. Mengembalikan null jika dialihkan. */
export async function wajibMasuk(wadah) {
  if (!siap) { wadah.replaceChildren(kosong("Database belum tersambung", "Isi publishable key di js/config.js dulu. Langkahnya ada di PANDUAN-SUPABASE.md.")); return null; }
  try {
    const s = await saya();
    if (s) return s;
    location.replace("masuk.html?ke=" + encodeURIComponent(location.pathname.split("/").pop() + location.search + location.hash));
  } catch (e) {
    wadah.replaceChildren(kosong("Belum bisa memuat akun", e.message, h("button.btn", { onclick: () => location.reload() }, "Coba lagi")));
  }
  return null;
}
export const keluar = async () => { await db.auth.signOut(); location.href = "index.html"; };

/* Paket premium dari Isi website > Harga, berapa pun jumlahnya. milikku = harga tetap member, contoh {"1": 25000} */
export function paketPremium(x, milikku) {
  const d = Array.isArray(x.paket) ? x.paket : [{ bulan: 1, harga: x.dasar }, ...(x.tiga_bulan ? [{ bulan: 3, harga: x.tiga_bulan, normal: x.tiga_normal }] : [])];
  return d.filter(p => p.tampil !== "tidak" && +p.bulan > 0).map(p => {
    const bulan = +p.bulan, harga = Math.min(+p.harga, milikku?.[bulan] ?? Infinity), normal = +p.normal || 0;
    return { nama: p.nama || bulan + " bulan", bulan, harga, normal, label: p.label || "", tetap: harga < +p.harga, hemat: Math.max(0, normal - harga), perBulan: Math.round(harga / bulan) };
  }).sort((a, b) => a.bulan - b.bulan);
}

/* Nomor WhatsApp wajib. Yang belum mengisi diarahkan ke sini dulu sebelum lanjut belajar. */
export function mintaNomor(wadah, aku, lanjut) {
  const no = h("input", { id: "nomor-wajib", type: "tel", required: true, autocomplete: "tel", maxlength: 30, placeholder: "0812xxxxxxxx" }), salah = h("p.salah-teks", { role: "alert", hidden: true }), tombol = h("button.btn.lebar", { type: "submit" }, "Simpan dan lanjutkan");
  wadah.replaceChildren(h("section.gerbang", {}, h("div.kartu.formulir", {}, ikon("obrolan", "ikon-besar"), h("h1", {}, "Satu langkah lagi"), h("p.redup", {}, `Halo ${aku.nama_discord || "member"}, akunmu belum punya nomor WhatsApp. Isi dulu supaya admin mudah menghubungimu, lalu semua materi terbuka lagi.`),
    h("form", { onsubmit: e => { e.preventDefault(); proses(tombol, "Menyimpan...", async () => {
      if (!nomorBenar(no.value)) throw new Error("Nomornya belum benar. Contoh: 081234567890");
      await ambil(db.from("data_member").update({ no_whatsapp: no.value.trim() }).eq("id", aku.id));
      await lanjut(); toast("Nomor tersimpan. Selamat belajar!");
    }, salah); } }, h("div", {}, h("label", { for: "nomor-wajib" }, "Nomor WhatsApp"), no, h("p.petunjuk", {}, "Hanya dilihat admin. Kamu juga bisa Log in memakai nomor ini.")), salah, tombol),
    h("p.pindah", {}, h("button.tautan", { type: "button", onclick: keluar }, "Log out")))));
  no.focus();
}

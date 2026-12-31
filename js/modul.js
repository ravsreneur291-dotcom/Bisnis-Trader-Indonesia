// Katalog modul (modul.html) dan ruang belajar (modul.html?m=...&p=...)
import { db, siap, ambil, ambilSemua, saya, konten, katalog, tahapnya, penghalang, lapakSemua } from "./db.js";
import { mainQuiz, rayakan } from "./quiz.js";
import { tampilFile, tutupPdf } from "./materi.js";
import { $, h, ikon, perBaris, amanUrl, transisi, KET_LEVEL, namaLevel, toast, proses, tulisan, video, sampul, lencana, lencanaAkses, aksesModul, kepala, kaki, kosong, munculkan, mintaNomor } from "./ui.js";

const utama = $("#utama");
let aku = null, selesai = new Set();
kepala("modul.html");
const kontenSiap = konten(kaki);

const ingat = { baca: k => { try { return localStorage.getItem(k); } catch { return null; } }, tulis: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const persen = (n, dari) => dari ? Math.round(n / dari * 100) : 0;
const sudah = m => m.video.filter(v => selesai.has(v.id)).length;
const menitnya = m => m.video.reduce((a, v) => a + v.menit, 0);
const bisaBuka = v => aku?.premium || v.akses === "free";

/* Pelajaran berikutnya untuk member ini, di mana pun lapaknya */
function berikutnya(daftar, lapakKini) {
  const urut = [...daftar].sort((a, b) => (b.jalur === lapakKini) - (a.jalur === lapakKini) || (sudah(b) > 0 && !b.lulus) - (sudah(a) > 0 && !a.lulus));
  for (const m of urut) {
    if (m.lulus || !m.terbuka) continue;
    const v = m.video.filter(bisaBuka), l = v.find(x => !selesai.has(x.id));
    if (l) return { m, id: l.id, judul: l.judul };
    if (m.soal && v.length) return { m, id: "quiz", judul: "Quiz: " + m.judul };
  }
  return null;
}

/* ---------- Halaman Modul: pilih lapak, lalu ikuti tahapnya dari atas ke bawah ---------- */
async function halamanKatalog() {
  const [daftar, lapak, buku] = await Promise.all([katalog(), lapakSemua(), ambil(db.rpc("lihat_ebook")).catch(() => [])]);
  const minta = new URLSearchParams(location.search).get("lapak"), ada = n => lapak.some(l => l.nama === n), jumlah = n => daftar.filter(m => m.jalur === n).length;
  let lapakKini = [minta, ingat.baca("bti-lapak"), aku?.minat].find(ada) || lapak.find(l => jumlah(l.nama))?.nama || lapak[0]?.nama;
  if (!minta && !jumlah(lapakKini)) lapakKini = lapak.find(l => jumlah(l.nama))?.nama || lapakKini;
  let akses = "";
  const isi = h("div.isi-katalog", { "aria-live": "polite" }), cari = h("input", { type: "search", placeholder: "Cari modul, pelajaran, atau e-book", "aria-label": "Cari" });

  /* Satu modul = satu baris. Tombolnya selalu menjawab "sekarang harus apa" */
  const barisModul = (m, pakaiLapak) => {
    const n = sudah(m), halang = aku && penghalang(m, daftar), menit = menitnya(m), kelas = halang ? ".kunci" : m.lulus ? ".beres" : n ? ".jalan" : "";
    return h("li.tahap" + kelas, {}, h("span.simpul", { "aria-hidden": "true" }, halang ? ikon("kunci") : m.lulus ? "✓" : m.tahap),
      h("a.kartu-tahap.sorot", { href: "modul.html?m=" + m.id }, h("div.teks-tahap", {},
        h("small.redup", {}, [pakaiLapak ? m.jalur : "", pakaiLapak ? namaLevel(m.level) : "", "Tahap " + m.tahap].filter(Boolean).join(", ")), h("h3", {}, m.judul), h("p", {}, m.ringkasan),
        h("div.baris.info", {}, aksesModul(m.video), h("span", {}, [m.video.length + " materi", menit ? menit + " menit" : "", m.soal ? "quiz " + m.soal + " soal" : ""].filter(Boolean).join(", "))),
        halang ? h("p.alasan", {}, "Terkunci. Selesaikan dulu: " + halang.judul) : m.lulus ? h("p.lulusnya", {}, m.nilai === null ? "Selesai" : "Lulus, nilai " + m.nilai) : n ? h("div.maju", {}, h("div.lajur", {}, h("i", { style: `width:${persen(n, m.video.length)}%` })), h("span", {}, n + " dari " + m.video.length)) : null),
        h("span.btn.kecil" + (halang || m.lulus ? ".garis" : ""), { "aria-hidden": "true" }, halang ? "Lihat" : m.lulus ? "Ulangi" : n ? "Lanjut" : "Mulai")));
  };
  const kartuBuku = b => h("li", {}, h("a.buku.sorot", { href: "modul.html?ebook=" + b.id }, sampulBuku(b), h("div", {}, h("div.baris", {}, lencanaAkses(b.akses)), h("h3", {}, b.judul), h("small.redup", {}, [b.lapak || b.penulis, b.halaman ? b.halaman + " halaman" : "", b.siap ? "" : "segera hadir"].filter(Boolean).join(", ")))));

  function gambarHasil(q) {
    const m = daftar.filter(m => (!akses || m.video.some(v => v.akses === akses)) && [m.judul, m.ringkasan, m.jalur, ...m.video.map(v => v.judul)].join(" ").toLowerCase().includes(q)), b = buku.filter(b => (!akses || b.akses === akses) && [b.judul, b.penulis, b.ringkasan, b.lapak].join(" ").toLowerCase().includes(q));
    isi.replaceChildren(h("h2.anak-judul", {}, m.length + b.length ? `${m.length + b.length} hasil untuk "${cari.value.trim()}"` : "Tidak ada yang cocok"), m.length ? h("ol.jalan-tahap", {}, m.map(x => barisModul(x, true))) : "", b.length ? h("ul.rak-buku", {}, b.map(kartuBuku)) : "", m.length + b.length ? "" : h("p.redup", {}, "Coba kata lain, atau hapus saringannya."));
  }
  function gambarModul() {
    const l = lapak.find(x => x.nama === lapakKini), semua = daftar.filter(m => m.jalur === lapakKini), pakai = semua.filter(m => !akses || m.video.some(v => v.akses === akses)), v = semua.flatMap(m => m.video), n = v.filter(x => selesai.has(x.id)).length;
    if (!l) return isi.replaceChildren(h("p.redup.hampa", {}, "Lapak pertama sedang disiapkan."));
    isi.replaceChildren(h("section.kepala-lapak", {}, ikon(l.ikon, "ikon-besar"), h("div", {}, h("h2", {}, "Lapak " + l.nama), h("p.redup", {}, l.keterangan)), aku && v.length ? h("div.capaian", {}, h("span", {}, h("b", {}, persen(n, v.length) + "%"), ` ${n} dari ${v.length} selesai`), h("div.lajur", {}, h("i", { style: `width:${persen(n, v.length)}%` }))) : ""),
      ...(semua.length ? [1, 2, 3].map(lv => { const d = pakai.filter(m => m.level === lv); return d.length ? h("section.level", { id: "level-" + lv }, h("div.kepala-level", {}, h("span.angka-level", { "aria-hidden": "true" }, lv), h("div", {}, h("h3", {}, namaLevel(lv)), h("p.redup", {}, KET_LEVEL[lv]))), h("ol.jalan-tahap", {}, d.map(m => barisModul(m)))) : ""; })
        : [h("section.kartu.segera", {}, h("h3", {}, "Modulnya sedang disiapkan"), h("p.redup", {}, "Ini ilmu yang akan ada di lapak " + l.nama + ":"), h("ul.ceklis", {}, perBaris(l.dipelajari).map(x => h("li", {}, x))), h("p.redup", {}, aku?.premium ? "Mau membahasnya lebih dulu?" : "Member PREMIUM sudah bisa membahas topik ini lewat diskusi malam dan One on one."), h("a.btn.garis.kecil", { href: aku?.premium ? "akun.html#bimbingan" : "index.html#benefit" }, aku?.premium ? "Minta sesi One on one" : "Lihat benefit premium"))]),
      semua.length && !pakai.length ? h("p.redup.hampa", {}, "Tidak ada modul " + akses.toUpperCase() + " di lapak ini.") : "",
      (() => { const b = buku.filter(x => x.lapak === lapakKini); return b.length ? h("section.level", {}, h("div.judul-kartu", {}, h("h3", {}, "E-book lapak " + lapakKini), h("a", { href: "#ebook" }, "Semua e-book")), h("ul.rak-buku", {}, b.slice(0, 4).map(kartuBuku))) : ""; })());
  }
  function gambarBuku() {
    const d = buku.filter(b => !akses || b.akses === akses);
    isi.replaceChildren(d.length ? h("ul.rak-buku", {}, d.map(b => kartuBuku(b))) : h("div.kartu.segera", {}, ikon("buku", "ikon-besar"), h("h3", {}, buku.length ? "Tidak ada e-book " + akses.toUpperCase() : "E-book pertama sedang disiapkan"), h("p.redup", {}, buku.length ? "Coba saringan lain." : "Begitu terbit, kamu dapat kabar di lonceng notifikasi."), h("a.btn.garis.kecil", { href: "#modul" }, "Belajar dari modul dulu")));
  }
  const rakBuku = () => location.hash === "#ebook";
  const gambar = () => { const q = cari.value.trim().toLowerCase(), b = rakBuku(); chip.hidden = b || !!q; tab.forEach((t, i) => t.toggleAttribute("data-kini", !!i === b)); lanjutEl.hidden = b || !!q; q ? gambarHasil(q) : b ? gambarBuku() : gambarModul(); munculkan(isi); };

  const chip = h("div.pilih-lapak", { role: "group", "aria-label": "Pilih lapak" }, lapak.map(l => h("button", { type: "button", "aria-pressed": String(l.nama === lapakKini), onclick: e => {
    lapakKini = l.nama; ingat.tulis("bti-lapak", l.nama); history.replaceState(null, "", "modul.html?lapak=" + encodeURIComponent(l.nama));
    chip.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget)));
    e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); transisi(gambar);
  } }, ikon(l.ikon), h("span", {}, h("b", {}, l.nama), h("small", {}, jumlah(l.nama) ? jumlah(l.nama) + " modul" : "Segera"))) ));
  const tab = [["#modul", "Modul", daftar.length], ["#ebook", "E-book", buku.length]].map(([u, t, n]) => h("a", { href: u }, t, h("span", {}, n)));
  const saring = h("div.pil", { role: "group", "aria-label": "Saring akses" }, [["", "Semua"], ["free", "FREE"], ["premium", "PREMIUM"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(!v), onclick: e => { akses = v; saring.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); transisi(gambar); } }, t)));
  const nx = aku && berikutnya(daftar, lapakKini), mulai = nx && !selesai.size;
  const lanjutEl = nx ? h("a.lanjutkan.sorot", { href: `modul.html?m=${nx.m.id}&p=${nx.id}` }, h("span.putar", { "aria-hidden": "true" }), h("div", {}, h("small", {}, mulai ? "Mulai dari sini" : "Lanjutkan belajar"), h("b", {}, nx.judul), h("span.redup", {}, `${nx.m.judul}, lapak ${nx.m.jalur}`)), h("span.btn.kecil", {}, mulai ? "Mulai" : "Lanjut"))
    : aku ? h("div") : h("div.lanjutkan", {}, h("div", {}, h("b", {}, "Mulai belajar gratis"), h("span.redup", {}, "Buat akun untuk menyimpan progres dan membuka materi FREE.")), h("a.btn.kecil", { href: "masuk.html#daftar" }, "Sign up gratis"));
  cari.oninput = gambar;
  utama.replaceChildren(h("div.in.halaman", {}, h("div.kepala-katalog", {}, h("h1", {}, "Ruang ", h("span.terang", {}, "belajar")), h("nav.dua-tab", { "aria-label": "Jenis materi" }, tab)),
    aku?.admin ? h("div.baris.alat-admin", {}, h("a.btn.kecil", { href: "admin.html#modul" }, "+ Tambah modul & materi"), h("a.btn.garis.kecil", { href: "admin.html#ebook" }, "+ Tambah e-book")) : null,
    lanjutEl, chip, h("div.alat-saring", {}, saring, cari), isi));
  gambar();
  $("[aria-pressed=true]", chip)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
  addEventListener("hashchange", () => { if (["#ebook", "#modul"].includes(location.hash)) { cari.value = ""; transisi(gambar); } });
  if (/^#level-[123]$/.test(location.hash)) $(location.hash)?.scrollIntoView({ behavior: "instant" });
}

/* ---------- E-book ---------- */
function sampulBuku(b) {
  if (amanUrl(b.foto_sampul)) return h("img.sampul-buku", { src: b.foto_sampul, alt: "", loading: "lazy" });
  return h("div.sampul-buku", { "aria-hidden": "true" }, h("span", {}, b.lapak || "E-book"), h("b", {}, b.judul), h("small", {}, b.penulis || "CBN"));
}
async function bacaBuku(id) {
  const daftar = await ambil(db.rpc("lihat_ebook")), b = daftar.find(x => x.id === id), kembali = h("a.kembali", { href: "modul.html#ebook" }, "Semua e-book");
  if (!b) return utama.replaceChildren(kosong("E-book tidak ditemukan", "Mungkin sudah dipindah.", h("a.btn", { href: "modul.html#ebook" }, "Semua e-book")));
  document.title = b.judul + " | CBN";
  const badan = h("div.isi-buku"), info = h("aside.info-buku", {}, sampulBuku(b), h("div", {}, h("div.baris", {}, lencanaAkses(b.akses), b.lapak ? lencana("biasa", "Lapak " + b.lapak) : null), h("h1", {}, b.judul), h("p.redup", {}, [b.penulis, b.halaman ? b.halaman + " halaman" : ""].filter(Boolean).join(", ")), b.ringkasan ? h("div.tulisan", {}, tulisan(b.ringkasan)) : null));
  utama.replaceChildren(h("div.in.halaman", {}, kembali, h("div.baca-buku", {}, info, badan)));
  const ke = "masuk.html?ke=" + encodeURIComponent("modul.html?ebook=" + id);
  if (!bisaBuka(b) || !aku) return badan.append(h("section.kartu.segera", {}, ikon("kunci", "ikon-besar"), h("h2", {}, b.akses === "free" ? "Log in untuk membaca" : "Khusus member PREMIUM"), h("p.redup", {}, b.akses === "free" ? "E-book ini FREE. Kamu hanya perlu akun CBN." : "Aktifkan PREMIUM untuk membuka semua e-book, semua modul, dan sesi One on one."), h("div.baris", {}, aku ? h("a.btn", { href: "akun.html#membership" }, "Upgrade ke PREMIUM") : [h("a.btn", { href: ke }, "Log in"), h("a.btn.garis", { href: ke + "#daftar" }, "Sign up gratis")])));
  const c = await ambil(db.from("data_ebook").select("tautan,daftar_file").eq("id", id).maybeSingle());
  badan.replaceChildren(...[c?.daftar_file.length ? tampilFile(c.daftar_file) : null, amanUrl(c?.tautan) ? h("a.btn", { href: c.tautan, target: "_blank", rel: "noopener noreferrer" }, "Buka e-book") : null].filter(Boolean));
  if (!badan.childNodes.length) badan.append(h("p.redup.hampa", {}, "E-book ini sedang disiapkan."));
}

/* ---------- Ruang belajar ---------- */
async function ruang(id) {
  const [m, pelajaran, semua, tahap] = await Promise.all([ambil(db.from("data_modul").select("*").eq("id", id).maybeSingle()), ambil(db.rpc("lihat_daftar_video", { p_modul: id })), katalog(), ambil(db.rpc("lihat_tahap"))]);
  if (!m) return utama.replaceChildren(kosong("Modul tidak ditemukan", "Mungkin sudah dipindah atau belum tayang.", h("a.btn", { href: "modul.html" }, "Lihat semua modul")));
  document.title = m.judul + " | CBN";
  Object.assign(m, tahapnya(tahap.find(t => t.modul_id === m.id)), { video: pelajaran });
  const QUIZ = { id: "quiz", judul: "Quiz" }, halang = aku && penghalang(m, semua);
  const berhak = l => !!aku && (aku.premium || l.akses === "free"), boleh = l => !halang && berhak(l);
  /* Member FREE tidak ditagih video PREMIUM. Aturan yang sama dijaga di database */
  const tuntas = () => m.video.some(l => selesai.has(l.id)) && m.video.every(l => selesai.has(l.id) || !berhak(l));
  const modulLanjut = () => semua.find(x => x.jalur === m.jalur && (x.level - m.level || x.tahap - m.tahap) > 0);
  const tombolTahap = x => h("a.btn", { href: "modul.html?m=" + x.id }, `Lanjut ke ${x.level === m.level ? "" : namaLevel(x.level) + ", "}Tahap ${x.tahap}`);
  const daftar = h("ol.pelajaran"), layar = h("article.layar", { tabindex: "-1" }), hitungan = h("p.redup"), lajur = h("i");
  const laci = h("aside.laci", { id: "laci", "aria-label": "Daftar pelajaran" }, h("button.tutup", { type: "button", "aria-label": "Tutup daftar", onclick: () => bukaLaci(false) }, "×"), h("b.judul-laci", {}, "Isi modul"), hitungan, h("div.lajur", {}, lajur), daftar), tabir = h("div.tabir", { onclick: () => bukaLaci(false) });
  /* HP: daftar pelajaran jadi laci dari bawah, tombolnya selalu di dekat jempol */
  const hitungBar = h("span"), tombolLaci = h("button.buka-laci", { type: "button", "aria-expanded": "false", "aria-controls": "laci", onclick: () => bukaLaci(!laci.classList.contains("buka")) }, h("b", {}, "Daftar pelajaran"), hitungBar);
  const mundur = h("button.langkah-bar", { type: "button", "aria-label": "Pelajaran sebelumnya", onclick: () => geser(-1) }, "←"), maju = h("button.langkah-bar", { type: "button", "aria-label": "Pelajaran berikutnya", onclick: () => geser(1) }, "→"), bar = h("div.bar-belajar", {}, mundur, tombolLaci, maju);
  const semuaIsi = () => [...m.video, ...m.soal ? [QUIZ] : []];
  function geser(n) { const x = semuaIsi()[semuaIsi().indexOf(sekarang) + n]; if (x) pindah(x); }
  function bukaLaci(v) { laci.classList.toggle("buka", v); tabir.classList.toggle("buka", v); tombolLaci.setAttribute("aria-expanded", v); if (v) $("[aria-current]", laci)?.scrollIntoView({ block: "nearest" }); }
  addEventListener("keydown", e => { if (e.key === "Escape") bukaLaci(false); });
  let sekarang, noMuat = 0;

  function segarkan() {
    const n = m.video.filter(l => selesai.has(l.id)).length;
    hitungan.textContent = `${n} dari ${m.video.length} pelajaran selesai`;
    const di = semuaIsi().indexOf(sekarang); hitungBar.textContent = `${di + 1} dari ${semuaIsi().length}`; mundur.disabled = di <= 0; maju.disabled = di >= semuaIsi().length - 1;
    lajur.style.width = (m.video.length ? n / m.video.length * 100 : 0) + "%";
    daftar.replaceChildren(...m.video.map((l, i) => h("li", {}, h("a", { href: `modul.html?m=${m.id}&p=${l.id}`, "aria-current": l === sekarang ? "true" : null, onclick: e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); if (l !== sekarang) pindah(l);
    } }, h("span.nomor" + (selesai.has(l.id) ? ".sudah" : ""), {}, selesai.has(l.id) ? "✓" : i + 1), h("span", {}, l.judul, h("small", {}, [l.isi_materi || "Segera hadir", l.menit ? l.menit + " menit" : "", boleh(l) || (!aku && l.akses === "free") ? "" : "terkunci"].filter(Boolean).join(", "))), berhak(l) ? "" : lencanaAkses(l.akses)))),
      m.soal ? h("li.baris-quiz", {}, h("a", { href: `modul.html?m=${m.id}&p=quiz`, "aria-current": sekarang === QUIZ ? "true" : null, onclick: e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); if (sekarang !== QUIZ) pindah(QUIZ);
      } }, h("span.nomor" + (m.lulus ? ".sudah" : ""), {}, m.lulus ? "✓" : "?"), h("span", {}, "Quiz", h("small", {}, m.lulus ? "Lulus, nilai " + m.nilai : m.soal + " soal" + (tuntas() ? "" : ", terbuka setelah pelajaran selesai"))))) : "");
  }
  function pindah(l) {
    history.pushState(null, "", `modul.html?m=${m.id}&p=${l.id}`);
    bukaLaci(false); buka(l);
    layar.focus({ preventScroll: true });
    if (layar.getBoundingClientRect().top < 0 || innerWidth < 960) layar.scrollIntoView();
  }

  async function buka(l) {
    sekarang = l;
    tutupPdf();
    segarkan();
    const no = ++noMuat, i = m.video.indexOf(l);
    if (halang) {
      const premi = !aku.premium && halang.video.every(v => v.akses === "premium");
      return layar.replaceChildren(h("div.terkunci", {}, sampul(m), h("div", {}, h("div.baris", {}, lencana("menunggu", "Terkunci")), h("h2", {}, `Tahap ${m.tahap} belum terbuka`),
        h("p", {}, `Selesaikan dulu ${halang.level === m.level ? "" : namaLevel(halang.level) + ", "}Tahap ${halang.tahap}: ${halang.judul}${halang.soal ? ", termasuk quiz-nya" : ""}. ${premi ? "Tahap itu berisi materi PREMIUM." : "Setelah lulus, modul ini langsung terbuka."}`),
        h("div.baris", {}, h("a.btn", { href: "modul.html?m=" + halang.id }, "Buka Tahap " + halang.tahap), premi ? h("a.btn.garis", { href: "akun.html#membership" }, "Upgrade ke PREMIUM") : null))));
    }
    if (l === QUIZ) return bukaQuiz();
    if (!boleh(l)) {
      const ke = "masuk.html?ke=" + encodeURIComponent(`modul.html?m=${m.id}&p=${l.id}`);
      return layar.replaceChildren(h("div.terkunci", {}, sampul(m), h("div", {}, h("div.baris", {}, lencanaAkses(l.akses)), h("h2", {}, l.judul),
        h("p", {}, aku ? "Pelajaran ini khusus member PREMIUM." : l.akses === "free" ? "Pelajaran ini FREE. Log in untuk membukanya." : "Pelajaran ini khusus member PREMIUM. Sudah punya akses? Log in dulu."),
        h("div.baris", {}, aku ? h("a.btn", { href: "akun.html#membership" }, "Upgrade ke PREMIUM") : [h("a.btn", { href: ke }, "Log in"), h("a.btn.garis", { href: ke + "#daftar" }, "Sign up gratis")]))));
    }
    layar.replaceChildren(h("div.memuat", { role: "status", "aria-label": "Memuat" }));
    let c;
    try { c = await ambil(db.from("data_video").select("link_video,tulisan,daftar_file").eq("id", l.id).maybeSingle()); }
    catch (e) { if (no === noMuat) layar.replaceChildren(kosong("Gagal memuat pelajaran", e.message, h("button.btn", { onclick: () => buka(l) }, "Coba lagi"))); return; }
    if (no !== noMuat) return;
    const sebelum = m.video[i - 1], lain = [...m.video.slice(i + 1), ...m.video.slice(0, i)].filter(boleh);
    const lanjut = lain.find(x => !selesai.has(x.id)) || (m.soal ? QUIZ : null);
    const tandai = h("button.btn" + (selesai.has(l.id) ? ".garis" : ""), { type: "button", onclick: () => proses(tandai, "Menyimpan...", async () => {
      if (selesai.has(l.id)) { await ambil(db.from("progres_belajar").delete().eq("member_id", aku.id).eq("video_id", l.id)); selesai.delete(l.id); if (!m.soal) m.lulus = false; return buka(l); }
      await ambil(db.from("progres_belajar").insert({ member_id: aku.id, video_id: l.id })); selesai.add(l.id);
      if (sekarang !== l) return segarkan();
      if (lanjut) return pindah(lanjut);
      m.lulus = true; buka(l); toast("Modul ini tamat. Kerja bagus!"); rayakan();
    }) }, selesai.has(l.id) ? "Batalkan tanda selesai" : lanjut === QUIZ ? "Selesai, lanjut ke quiz" : lanjut ? "Selesai, lanjut" : "Tandai selesai");
    const sesudah = selesai.has(l.id) && (lanjut === QUIZ && !m.lulus ? h("button.btn", { type: "button", onclick: () => pindah(QUIZ) }, "Kerjakan quiz") : m.lulus && modulLanjut() ? tombolTahap(modulLanjut()) : null);
    layar.replaceChildren(...[c?.link_video ? video(c.link_video) : null, h("div.baris", {}, h("span.redup", {}, `Pelajaran ${i + 1} dari ${m.video.length}`), lencanaAkses(l.akses)), h("h2", {}, l.judul), c?.tulisan ? h("div.tulisan", {}, tulisan(c.tulisan)) : null, c?.daftar_file.length ? tampilFile(c.daftar_file) : null,
      !c || !(c.link_video || c.tulisan || c.daftar_file.length) ? h("p.redup", {}, "Isi pelajaran ini sedang disiapkan.") : null,
      h("div.baris.navigasi", {}, sebelum ? h("button.btn.garis", { type: "button", onclick: () => pindah(sebelum) }, "Sebelumnya") : null, tandai, sesudah || null)].filter(Boolean));
  }

  /* Kartu pembuka quiz. Permainannya sendiri ada di quiz.js */
  function bukaQuiz() {
    const kartu = (judul, isi, ...aksi) => layar.replaceChildren(h("div.kartu.mulai-kuis", {}, h("div.baris", {}, lencana("biasa", "Tahap " + m.tahap), lencana("biasa", m.soal + " soal"), lencana("biasa", "Lulus minimal 70")), h("h2", {}, judul), h("p.redup", {}, isi), h("div.baris", {}, aksi)));
    if (!aku) return kartu("Quiz: " + m.judul, "Log in dulu untuk belajar dan mengerjakan quiz.", h("a.btn", { href: "masuk.html?ke=" + encodeURIComponent("modul.html?m=" + m.id) }, "Log in"));
    if (!aku.admin && !m.lulus && !tuntas()) {
      const sisa = m.video.filter(l => boleh(l) && !selesai.has(l.id));
      return kartu("Quiz: " + m.judul, sisa.length ? `Quiz terbuka setelah pelajarannya selesai. Tinggal ${sisa.length} lagi.` : "Materi di modul ini khusus member PREMIUM. Quiz terbuka setelah kamu mempelajarinya.",
        sisa.length ? h("button.btn", { type: "button", onclick: () => pindah(sisa[0]) }, "Lanjut belajar") : h("a.btn", { href: "akun.html#membership" }, "Upgrade ke PREMIUM"));
    }
    const x = modulLanjut(), lanjut = () => x ? tombolTahap(x) : h("a.btn", { href: "modul.html" }, "Lihat semua modul");
    const main = teks => h("button.btn" + (m.lulus ? ".garis" : ""), { type: "button", onclick: () => mainQuiz(m, { lanjut, saatNilai: r => { m.nilai = Math.max(m.nilai || 0, r.nilai); m.lulus ||= r.lulus; segarkan(); if (sekarang === QUIZ) bukaQuiz(); } }) }, teks);
    if (m.lulus) return kartu("Kamu sudah lulus", `Nilai terbaikmu ${m.nilai ?? "-"}. ` + (x ? "Tahap berikutnya sudah terbuka." : "Ini tahap terakhir di lapak " + m.jalur + " untuk saat ini."), lanjut(), main("Main lagi"));
    kartu("Siap uji pemahamanmu?", "Satu soal sekali tampil, langsung ketahuan benar atau salah. Lulus kalau nilaimu 70 ke atas. " + (m.detik_per_soal ? `Waktumu ${m.detik_per_soal} detik per soal, ` : "Tidak ada batas waktu, ") + "dan boleh diulang." + (m.nilai === null ? "" : ` Nilai terbaikmu sejauh ini ${m.nilai}.`), main("Mulai quiz"));
  }

  const alamatLapak = "modul.html?lapak=" + encodeURIComponent(m.jalur);
  utama.replaceChildren(h("div.in.halaman.halaman-ruang", {}, h("nav.jejak", { "aria-label": "Posisi" }, h("a", { href: "modul.html" }, "Modul"), h("a", { href: alamatLapak }, "Lapak " + m.jalur), h("span", {}, namaLevel(m.level) + ", Tahap " + m.tahap)),
    h("div.pembuka", {}, h("h1", {}, m.judul), h("p.redup", {}, m.ringkasan), h("div.baris", {}, aksesModul(m.video), m.status === "tayang" ? null : lencana("menunggu", "Belum tayang"), aku?.admin ? h("a.btn.garis.kecil", { href: "admin.html#modul/" + m.id }, "Ubah materi & quiz") : null)),
    h("div.ruang", {}, layar, tabir, laci), bar));
  if (!m.video.length) { segarkan(); return layar.replaceChildren(h("p.redup", {}, "Pelajaran sedang disiapkan.")); }
  const dariAlamat = () => [...m.video, ...m.soal ? [QUIZ] : []].find(l => l.id === new URLSearchParams(location.search).get("p"));
  addEventListener("popstate", () => buka(dariAlamat() || m.video[0]));
  buka(dariAlamat() || m.video.find(l => boleh(l) && !selesai.has(l.id)) || (m.soal && !m.lulus && tuntas() ? QUIZ : m.video[0]));
}

(async () => {
  if (!siap) return utama.replaceChildren(kosong("Modul sedang disiapkan", "Database belum tersambung. Pengelola: ikuti PANDUAN-SUPABASE.md."));
  try {
    aku = await saya();
    if (aku) selesai = new Set((await ambilSemua(() => db.from("progres_belajar").select("video_id").eq("member_id", aku.id).order("video_id"))).map(x => x.video_id));
    await kontenSiap; // nama level bisa diganti admin
    if (aku?.tanpaNomor) return mintaNomor(utama, aku, () => location.reload());
    const q = new URLSearchParams(location.search), id = q.get("m"), buku = q.get("ebook");
    if ((id || buku) && !/^[\da-f-]{36}$/i.test(id || buku)) return location.replace("modul.html");
    await (buku ? bacaBuku(buku) : id ? ruang(id) : halamanKatalog());
  } catch (e) { utama.replaceChildren(kosong("Belum bisa memuat modul", e.message, h("button.btn", { onclick: () => location.reload() }, "Coba lagi"))); }
})();

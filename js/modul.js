// Katalog modul (modul.html) dan ruang belajar (modul.html?m=...&p=...)
import { db, siap, ambil, ambilSemua, saya, konten, katalog, tahapnya, penghalang } from "./db.js";
import { $, h, tenang, transisi, JALUR, KET_LEVEL, namaLevel, toast, proses, tulisan, video, sampul, lencana, lencanaAkses, aksesModul, kartuModul, kepala, kaki, kosong, munculkan } from "./ui.js";

const utama = $("#utama");
let aku = null, selesai = new Set();
kepala("modul.html");
konten(kaki);

/* ---------- Katalog: Level > Bisnis / Trading > modul ---------- */
async function halamanKatalog() {
  const daftar = await katalog();
  const saring = { akses: "", jalur: "" }, badan = h("div.level-level", { "aria-live": "polite" });
  const cari = h("input", { type: "search", placeholder: "Cari modul atau pelajaran", "aria-label": "Cari modul" });
  const gambar = () => {
    const q = cari.value.trim().toLowerCase();
    const cocok = daftar.filter(m => (!saring.jalur || m.jalur === saring.jalur) && (!saring.akses || m.video.some(v => v.akses === saring.akses)) && (!q || [m.judul, m.ringkasan, ...m.video.map(v => v.judul)].join(" ").toLowerCase().includes(q)));
    badan.replaceChildren(...[1, 2, 3].map(l => {
      const isi = cocok.filter(m => m.level === l), v = daftar.filter(m => m.level === l).flatMap(m => m.video), n = v.filter(x => selesai.has(x.id)).length;
      if (!isi.length) return "";
      return h("section.level", { id: "level-" + l }, h("div.kepala-level", {}, h("span.angka-level", { "aria-hidden": "true" }, l), h("div", {}, h("h2", {}, namaLevel(l)), h("p.redup", {}, KET_LEVEL[l])), aku ? h("div.capaian", {}, h("span.redup", {}, `${n} dari ${v.length} selesai`), h("div.lajur", {}, h("i", { style: `width:${n / v.length * 100}%` }))) : null),
        h("div.jalur-jalur", {}, JALUR.map(j => { const m = isi.filter(x => x.jalur === j); return m.length ? h("div.jalur", {}, h("h3.nama-jalur", {}, "Jalur " + j), h("div.rak", {}, m.map(x => kartuModul(x, selesai, aku && penghalang(x, daftar))))) : null; })));
    }));
    if (!cocok.length) badan.replaceChildren(h("p.redup.hampa", {}, daftar.length ? "Tidak ada modul yang cocok. Coba saringan lain." : "Modul pertama sedang disiapkan."));
    munculkan(badan);
  };
  const pil = (kunci, label, pilihan) => { const el = h("div.pil", { role: "group", "aria-label": label }, pilihan.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(!v), onclick: e => {
    saring[kunci] = v; el.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget)));
    transisi(gambar);
  } }, t))); return el; };
  cari.oninput = gambar;
  utama.replaceChildren(h("div.in.halaman", {}, h("div.pembuka", {}, h("h1", {}, "Modul ", h("span.terang", {}, "pembelajaran")), h("p.redup", {}, "Belajar bertahap: selesaikan pelajarannya, lulus quiz, lalu tahap berikutnya terbuka. " + (aku?.premium ? "" : aku ? "Pelajaran PREMIUM butuh membership aktif." : "Log in untuk mulai dari Tahap 1."))),
    aku?.admin ? h("div.baris.alat-admin", {}, h("a.btn.kecil", { href: "admin.html#modul" }, "+ Tambah modul & video")) : null,
    h("div.alat-saring", {}, pil("akses", "Status", [["", "Semua"], ["free", "FREE"], ["premium", "PREMIUM"]]), pil("jalur", "Jalur", [["", "Semua jalur"], ...JALUR.map(j => [j, j])]), cari), badan));
  gambar();
  if (/^#level-[123]$/.test(location.hash)) $(location.hash)?.scrollIntoView({ behavior: "instant" });
}

/* Percikan perak saat satu modul tamat */
function rayakan() {
  if (tenang) return;
  const el = h("div.percik", { "aria-hidden": "true" }, Array.from({ length: 36 }, (_, i) => h("i", { style: `--a:${i * 10}deg;--j:${120 + Math.random() * 200}px;--w:${.7 + Math.random() * .6}s` })));
  document.body.append(el);
  setTimeout(() => el.remove(), 1600);
}

/* ---------- Ruang belajar ---------- */
async function ruang(id) {
  const [m, pelajaran, semua, tahap] = await Promise.all([ambil(db.from("data_modul").select("*").eq("id", id).maybeSingle()), ambil(db.rpc("lihat_daftar_video", { p_modul: id })), katalog(), ambil(db.rpc("lihat_tahap"))]);
  if (!m) return utama.replaceChildren(kosong("Modul tidak ditemukan", "Mungkin sudah dipindah atau belum tayang.", h("a.btn", { href: "modul.html" }, "Lihat semua modul")));
  document.title = m.judul + " | BTI";
  Object.assign(m, tahapnya(tahap.find(t => t.modul_id === m.id)), { video: pelajaran });
  const QUIZ = { id: "quiz", judul: "Quiz" }, halang = aku && penghalang(m, semua);
  const berhak = l => !!aku && (aku.premium || l.akses === "free"), boleh = l => !halang && berhak(l);
  /* Member FREE tidak ditagih video PREMIUM. Aturan yang sama dijaga di database */
  const tuntas = () => m.video.some(l => selesai.has(l.id)) && m.video.every(l => selesai.has(l.id) || !berhak(l));
  const modulLanjut = () => semua.find(x => x.jalur === m.jalur && (x.level - m.level || x.tahap - m.tahap) > 0);
  const tombolTahap = x => h("a.btn", { href: "modul.html?m=" + x.id }, `Lanjut ke ${x.level === m.level ? "" : namaLevel(x.level) + ", "}Tahap ${x.tahap}`);
  const daftar = h("ol.pelajaran"), layar = h("article.layar", { tabindex: "-1" }), hitungan = h("p.redup"), lajur = h("i");
  let sekarang, noMuat = 0;

  function segarkan() {
    const n = m.video.filter(l => selesai.has(l.id)).length;
    hitungan.textContent = `${n} dari ${m.video.length} pelajaran selesai`;
    lajur.style.width = (m.video.length ? n / m.video.length * 100 : 0) + "%";
    daftar.replaceChildren(...m.video.map((l, i) => h("li", {}, h("a", { href: `modul.html?m=${m.id}&p=${l.id}`, "aria-current": l === sekarang ? "true" : null, onclick: e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); if (l !== sekarang) pindah(l);
    } }, h("span.nomor" + (selesai.has(l.id) ? ".sudah" : ""), {}, selesai.has(l.id) ? "✓" : i + 1), h("span", {}, l.judul, h("small", {}, [l.ada_video ? "Video" : "Bacaan", l.menit ? l.menit + " menit" : "", boleh(l) || (!aku && l.akses === "free") ? "" : "terkunci"].filter(Boolean).join(", "))), lencanaAkses(l.akses)))),
      m.soal ? h("li.baris-quiz", {}, h("a", { href: `modul.html?m=${m.id}&p=quiz`, "aria-current": sekarang === QUIZ ? "true" : null, onclick: e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); if (sekarang !== QUIZ) pindah(QUIZ);
      } }, h("span.nomor" + (m.lulus ? ".sudah" : ""), {}, m.lulus ? "✓" : "?"), h("span", {}, "Quiz", h("small", {}, m.lulus ? "Lulus, nilai " + m.nilai : m.soal + " soal" + (tuntas() ? "" : ", terbuka setelah pelajaran selesai"))))) : "");
  }
  function pindah(l) {
    history.pushState(null, "", `modul.html?m=${m.id}&p=${l.id}`);
    buka(l);
    layar.focus({ preventScroll: true });
    if (layar.getBoundingClientRect().top < 0 || innerWidth < 960) layar.scrollIntoView();
  }

  async function buka(l) {
    sekarang = l;
    segarkan();
    const no = ++noMuat, i = m.video.indexOf(l);
    if (halang) {
      const premi = !aku.premium && halang.video.every(v => v.akses === "premium");
      return layar.replaceChildren(h("div.terkunci", {}, sampul(m), h("div", {}, h("div.baris", {}, lencana("menunggu", "Terkunci")), h("h2", {}, `Tahap ${m.tahap} belum terbuka`),
        h("p", {}, `Selesaikan dulu ${halang.level === m.level ? "" : namaLevel(halang.level) + ", "}Tahap ${halang.tahap}: ${halang.judul}${halang.soal ? ", termasuk quiz-nya" : ""}. ${premi ? "Tahap itu berisi materi PREMIUM." : "Setelah lulus, modul ini langsung terbuka."}`),
        h("div.baris", {}, h("a.btn", { href: "modul.html?m=" + halang.id }, "Buka Tahap " + halang.tahap), premi ? h("a.btn.garis", { href: "akun.html#membership" }, "Upgrade ke PREMIUM") : null))));
    }
    if (l === QUIZ) return bukaQuiz(no);
    if (!boleh(l)) {
      const ke = "masuk.html?ke=" + encodeURIComponent(`modul.html?m=${m.id}&p=${l.id}`);
      return layar.replaceChildren(h("div.terkunci", {}, sampul(m), h("div", {}, h("div.baris", {}, lencanaAkses(l.akses)), h("h2", {}, l.judul),
        h("p", {}, aku ? "Pelajaran ini khusus member PREMIUM." : l.akses === "free" ? "Pelajaran ini FREE. Log in untuk membukanya." : "Pelajaran ini khusus member PREMIUM. Sudah punya akses? Log in dulu."),
        h("div.baris", {}, aku ? h("a.btn", { href: "akun.html#membership" }, "Upgrade ke PREMIUM") : [h("a.btn", { href: ke }, "Log in"), h("a.btn.garis", { href: ke + "#daftar" }, "Sign up gratis")]))));
    }
    layar.replaceChildren(h("div.memuat", { role: "status", "aria-label": "Memuat" }));
    let c;
    try { c = await ambil(db.from("data_video").select("link_video,tulisan,file_path,file_nama").eq("id", l.id).maybeSingle()); }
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
    const berkas = c?.file_path ? h("button.berkas", { type: "button", onclick: () => {
      const tab = open("", "_blank"); // dibuka sebelum menunggu supaya tidak diblokir browser
      proses(berkas, "Membuka file...", async () => {
        try {
          const { signedUrl } = await ambil(db.storage.from("materi").createSignedUrl(c.file_path, 600));
          if (tab) { tab.opener = null; tab.location.replace(signedUrl); } else location.href = signedUrl;
        } catch (e) { tab?.close(); throw e; }
      });
    } }, h("b", {}, c.file_nama || "File materi"), h("span", {}, "Buka file")) : null;
    layar.replaceChildren(...[c?.link_video ? video(c.link_video) : null, h("div.baris", {}, lencanaAkses(l.akses), lencana("biasa", namaLevel(m.level))), h("h2", {}, l.judul), c?.tulisan ? h("div.tulisan", {}, tulisan(c.tulisan)) : null, berkas,
      !c || !(c.link_video || c.tulisan || c.file_path) ? h("p.redup", {}, "Isi pelajaran ini sedang disiapkan.") : null,
      h("div.baris.navigasi", {}, sebelum ? h("button.btn.garis", { type: "button", onclick: () => pindah(sebelum) }, "Sebelumnya") : null, tandai, sesudah || null)].filter(Boolean));
  }

  /* Quiz: soal datang tanpa kunci jawaban, dinilai database, lulus minimal 70 */
  async function bukaQuiz(no, ulang) {
    const kepalaQuiz = (...isi) => [h("div.baris", {}, lencana("biasa", "Tahap " + m.tahap), lencana("biasa", m.soal + " soal"), lencana("biasa", "Lulus minimal 70")), h("h2", {}, "Quiz: " + m.judul), ...isi];
    if (!aku) return layar.replaceChildren(...kepalaQuiz(h("p.redup", {}, "Log in dulu untuk belajar dan mengerjakan quiz."), h("div.baris", {}, h("a.btn", { href: "masuk.html?ke=" + encodeURIComponent("modul.html?m=" + m.id) }, "Log in"))));
    if (m.lulus && !ulang) {
      const x = modulLanjut();
      return layar.replaceChildren(...kepalaQuiz(h("div.hasil.lulus", {}, h("b", {}, m.nilai), h("div", {}, h("h3", {}, "Kamu sudah lulus"), h("p", {}, x ? "Tahap berikutnya sudah terbuka." : "Ini tahap terakhir di jalur " + m.jalur + " untuk saat ini."))),
        h("div.baris", {}, x ? tombolTahap(x) : h("a.btn", { href: "modul.html" }, "Lihat semua modul"), h("button.btn.garis", { type: "button", onclick: () => bukaQuiz(++noMuat, true) }, "Kerjakan lagi"))));
    }
    if (!aku.admin && !m.lulus && !tuntas()) {
      const sisa = m.video.filter(l => boleh(l) && !selesai.has(l.id));
      return layar.replaceChildren(...kepalaQuiz(h("p", {}, sisa.length ? `Quiz terbuka setelah pelajarannya selesai. Tinggal ${sisa.length} lagi.` : "Materi di modul ini khusus member PREMIUM. Quiz terbuka setelah kamu mempelajarinya."),
        h("div.baris", {}, sisa.length ? h("button.btn", { type: "button", onclick: () => pindah(sisa[0]) }, "Lanjut belajar") : h("a.btn", { href: "akun.html#membership" }, "Upgrade ke PREMIUM"))));
    }
    layar.replaceChildren(h("div.memuat", { role: "status", "aria-label": "Memuat" }));
    let soal;
    try { soal = await ambil(db.rpc("ambil_quiz", { p_modul: m.id })); }
    catch (e) { if (no === noMuat) layar.replaceChildren(kosong("Gagal memuat quiz", e.message, h("button.btn", { onclick: () => buka(QUIZ) }, "Coba lagi"))); return; }
    if (no !== noMuat) return;
    const kotak = soal.map((q, i) => h("fieldset.soal", { "data-id": q.id }, h("legend", {}, `${i + 1}. ${q.pertanyaan}`), ["A", "B", "C", "D"].filter(x => q["pilihan_" + x.toLowerCase()]).map(x =>
      h("label", { "data-huruf": x }, h("input", { type: "radio", name: q.id, value: x, required: true }), h("b", {}, x), h("span", {}, q["pilihan_" + x.toLowerCase()])))));
    const kirim = h("button.btn", { type: "submit" }, "Kirim jawaban"), salah = h("p.salah-teks", { role: "alert", hidden: true }), hasil = h("div", { role: "status" });
    const kaki = h("div.baris.navigasi", {}, kirim);
    const form = h("form.quiz", { onsubmit: e => { e.preventDefault(); proses(kirim, "Menilai...", async () => {
      const r = await ambil(db.rpc("kirim_quiz", { p_modul: m.id, p_jawaban: Object.fromEntries(new FormData(form)) }));
      m.nilai = Math.max(m.nilai || 0, r.nilai); m.lulus ||= r.lulus;
      if (no !== noMuat) return segarkan();
      const nilai = new Map(r.soal.map(x => [x.id, x]));
      kotak.forEach(k => {
        const x = nilai.get(k.dataset.id);
        k.disabled = true; k.classList.add(x.benar ? "benar" : "salah");
        if (x.jawaban) k.querySelector(`[data-huruf="${x.jawaban}"]`).classList.add("kunci");
        k.append(h("p.alasan", {}, h("b", {}, x.benar ? "Benar. " : "Belum tepat. "), x.penjelasan || ""));
      });
      const x = modulLanjut(), ulangi = () => h("button.btn" + (r.lulus ? ".garis" : ""), { type: "button", onclick: () => { bukaQuiz(++noMuat, true); layar.scrollIntoView(); } }, r.lulus ? "Kerjakan lagi" : "Coba lagi");
      const aksi = () => [r.lulus ? x ? tombolTahap(x) : h("a.btn", { href: "modul.html" }, "Lihat semua modul") : ulangi(), r.lulus ? null : h("button.btn.garis", { type: "button", onclick: () => pindah(m.video[0]) }, "Pelajari lagi")].filter(Boolean);
      hasil.replaceChildren(h("div.hasil" + (r.lulus ? ".lulus" : ""), {}, h("b", {}, r.nilai), h("div", {}, h("h3", {}, r.lulus ? "Lulus! Kerja bagus." : "Belum lulus, coba sekali lagi"),
        h("p", {}, `${r.benar} dari ${r.jumlah} jawaban benar. ` + (r.lulus ? x ? `Tahap berikutnya terbuka: ${x.judul}.` : "Kamu menamatkan tahap terakhir di jalur ini." : "Butuh nilai minimal 70. Soal yang belum tepat ditandai di bawah.")), h("div.baris", {}, aksi()))));
      kaki.replaceChildren(...aksi());
      segarkan(); layar.scrollIntoView();
      if (r.lulus) rayakan();
    }, salah); } }, kotak, salah, kaki);
    layar.replaceChildren(...kepalaQuiz(hasil, form));
  }

  utama.replaceChildren(h("div.in.halaman", {}, h("a.kembali", { href: "modul.html" }, "Semua modul"),
    h("div.pembuka", {}, h("div.baris", {}, lencana("biasa", namaLevel(m.level)), lencana("biasa", "Jalur " + m.jalur), lencana("biasa", "Tahap " + m.tahap), aksesModul(m.video), m.status === "tayang" ? null : lencana("menunggu", "Belum tayang")), h("h1", {}, m.judul), h("p.redup", {}, m.ringkasan), aku?.admin ? h("div.baris", {}, h("a.btn.garis.kecil", { href: "admin.html#modul/" + m.id }, "Ubah video & quiz")) : null),
    h("div.ruang", {}, layar, h("aside", { "aria-label": "Daftar pelajaran" }, hitungan, h("div.lajur", {}, lajur), daftar))));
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
    const id = new URLSearchParams(location.search).get("m");
    if (id && !/^[\da-f-]{36}$/i.test(id)) return location.replace("modul.html");
    await (id ? ruang(id) : halamanKatalog());
  } catch (e) { utama.replaceChildren(kosong("Belum bisa memuat modul", e.message, h("button.btn", { onclick: () => location.reload() }, "Coba lagi"))); }
})();

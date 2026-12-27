import { db, ambil, konten, saya, katalog } from "./db.js";
import { $, h, rupiah, amanUrl, tulisan, video, sampul, avatar, aksesModul, jam, munculkan, kepala, kaki, lencana, LEVEL, KET_LEVEL, JALUR, namaLevel, BAGIAN_BERANDA, paketPremium } from "./ui.js";
import { pasangGrafik, pasangKoin } from "./grafik.js";
import { kalimatBesar, bagianAkun, orbit, relPosisi, sinar } from "./hiasan.js";

const utama = $("#utama");
let bersihkan = [];
kepala("index.html");
const aman = janji => janji ? janji.catch(() => []) : Promise.resolve([]);
const modulSiap = aman(db && katalog());
const bestSiap = aman(db && ambil(db.from("best_member").select("*").eq("tampil", true).order("urutan").order("dibuat_pada", { ascending: false }).limit(7)));
const eventSiap = aman(db && ambil(db.from("data_event").select("*").gte("waktu_mulai", new Date(Date.now() - 72e5).toISOString()).order("waktu_mulai").limit(4)));

const kepalaBagian = (putih, terang, isi) => h("div.judul", { "data-muncul": true }, h("h2", {}, putih, " ", h("span.terang", {}, terang)), isi ? h("p", {}, isi) : null);
const foto = (src, alt = "") => amanUrl(src) ? h("img", { src, alt, loading: "lazy" }) : null;

function dialog(judul, kepalaTambahan, isi) {
  const d = h("dialog", { "aria-label": judul },
    h("button.tutup", { type: "button", "aria-label": "Tutup", onclick: () => d.close() }, "×"), kepalaTambahan || h("h2", {}, judul), h("div.tulisan", {}, isi));
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}

/* Daftar isi Beranda (laptop). Di HP isinya ada di menu garis tiga. */
function loncat() {
  const taut = BAGIAN_BERANDA.map(([id, t]) => h("a", { href: "#" + id }, t));
  const el = h("nav.loncat", { "aria-label": "Isi halaman Beranda" }, h("div.in", {}, h("span", {}, "Di halaman ini"), taut));
  const intip = new IntersectionObserver(d => d.forEach(e => { if (e.isIntersecting) taut.forEach(a => a.toggleAttribute("data-kini", a.hash === "#" + e.target.id)); else taut.find(a => a.hash === "#" + e.target.id)?.removeAttribute("data-kini"); }), { rootMargin: "-35% 0px -60% 0px" });
  requestAnimationFrame(() => BAGIAN_BERANDA.forEach(([id]) => { const b = document.getElementById(id); if (b) intip.observe(b); }));
  bersihkan.push(() => intip.disconnect());
  return el;
}

function hero(k) {
  const kata = [...k.hero.judul.split(" ").map(t => [t]), ...k.hero.judul_terang.split(" ").map(t => [t, 1])];
  const el = h("section.hero", {}, h("div.in", {},
    h("h1", {}, kata.flatMap(([t, terang], i) => [h(terang ? "span.kata.terang" : "span.kata", { style: `--i:${i}` }, t), " "])),
    h("p.antar", {}, k.hero.isi),
    h("div.baris.aksi", {}, h("a.btn", { href: "masuk.html#daftar" }, "Mulai di sini"), h("a.btn.garis.sudah-akun", { href: "masuk.html" }, "Sudah punya akun? Log in")),
    h("ol.alur", { "aria-label": "Alur bergabung" }, [["Sign up gratis", "Isi username Discord dan email"], ["Pilih FREE atau PREMIUM", "PREMIUM mulai " + rupiah(k.harga.dasar) + " per bulan"], ["Mulai belajar", "Buka modul, lalu kerjakan quiz"]].map(([t, x]) => h("li", {}, h("b", {}, t), h("span", {}, x)))),
    h("p.ke-guide", {}, "Masih bingung? ", h("a", { href: "guide.html" }, "Lihat cara pakainya, lengkap dengan gambar"))),
    h("small", {}, "Grafik ilustrasi, bukan data pasar"));
  if (k.tampilan.grafik === "tidak") el.lastChild.remove();
  else el.insertAdjacentHTML("afterbegin", '<svg class="grafik" aria-hidden="true"></svg>');
  return el;
}

/* Tiga level, dua jalur. Judul modul diisi menyusul dari database. */
function bagianModul() {
  const kipas = h("div.kipas", { "aria-hidden": "true" }), tangga = h("ol.tangga", {}, [1, 2, 3].map(l => h("li.anak-tangga.sorot", { "data-muncul": true }, h("span.nomor-tangga", { "aria-hidden": "true" }, l), h("h3", {}, namaLevel(l)), h("p.redup", {}, KET_LEVEL[l]), h("div.daftar-jalur"), h("a.tautan", { href: "modul.html#level-" + l }, "Lihat " + LEVEL[l]))));
  const el = h("section.bagian.cahaya", { id: "modul" }, h("div.in", {},
    kepalaBagian("Tiga level,", "dua jalur belajar", "Mulai dari Rookie, pilih Bisnis atau Trading, lalu naik saat siap. Setiap pelajaran berlabel FREE atau PREMIUM."), kipas, tangga,
    h("div.baris.tengah", {}, h("a.btn.garis", { href: "modul.html" }, "Buka semua modul"))));
  modulSiap.then(daftar => {
    [...tangga.children].forEach((li, i) => {
      $(".daftar-jalur", li).replaceChildren(...JALUR.flatMap(j => { const m = daftar.filter(x => x.level === i + 1 && x.jalur === j); return m.length ? [h("div", {}, h("b", {}, j), h("ul", {}, m.slice(0, 3).map(x => h("li", {}, h("a", { href: "modul.html?m=" + x.id }, x.judul), h("span.baris", {}, aksesModul(x.video))))))] : []; }));
    });
    const contoh = [2, 1, 3].map(l => daftar.find(m => m.level === l && m.jalur === (l === 2 ? "Trading" : "Bisnis")) || { judul: LEVEL[l], level: l });
    kipas.append(...[1, 0, 2].map(i => contoh[i]).map((m, i) => h("div.lembar", { style: `--p:${i - 1}` }, sampul(m), h("b", {}, m.judul), h("span", {}, namaLevel(m.level)))));
  });
  return el;
}

function kartuBest(b, i) {
  const isi = [h("div.foto-best", {}, avatar(b.nama_discord, b.foto)), h("div.teks-best", {}, b.periode ? h("span.redup", {}, b.periode) : null, h("h3", {}, b.nama_discord), b.gelar ? lencana("premium", b.gelar) : null, b.usaha ? h("p.usaha", {}, b.usaha) : null, b.cerita ? h("div.redup.cerita", {}, tulisan(b.cerita)) : null,
    amanUrl(b.tautan) ? h("a.tautan", { href: b.tautan, target: "_blank", rel: "noopener noreferrer" }, "Lihat usahanya") : null)];
  return h("li.best.sorot" + (i ? "" : ".pertama"), { "data-muncul": true }, isi);
}
/* Member pilihan admin. Kalau belum ada, ajak orang jadi yang pertama. */
function bagianBest() {
  const wadah = h("div.isi-best");
  bestSiap.then(d => {
    wadah.replaceChildren(d.length ? h("ul.daftar-best", {}, d.map(kartuBest)) : h("div.best-kosong", { "data-muncul": true }, h("span.piala", { "aria-hidden": "true" }), h("h3", {}, "Best Member pertama segera diumumkan"), h("p.redup", {}, "Aktif di Discord, bagikan hasil belajarmu, dan bantu member lain. Bisa jadi namamu yang tampil di sini."), h("a.btn.garis", { href: "masuk.html#daftar" }, "Sign up gratis")));
    munculkan(wadah); sesuaikan();
  });
  return h("section.bagian", { id: "best-member" }, h("div.in", {}, kepalaBagian("Best Member", "of the Community", "Member yang paling berkontribusi, beserta usaha yang sedang ia bangun."), wadah));
}
function bagianEvent() {
  const el = h("section.bagian", { id: "event", hidden: true });
  eventSiap.then(d => {
    if (!d.length) return;
    el.hidden = false;
    el.append(h("div.in", {}, kepalaBagian("Event", "terdekat"), h("ul.event", {}, d.map(e => h("li", { "data-muncul": true }, h("time", { datetime: e.waktu_mulai }, jam(e.waktu_mulai)), h("div", {}, h("h3", {}, e.judul), e.keterangan ? h("p.redup", {}, e.keterangan) : null), h("span.redup", {}, e.tempat))))));
    munculkan(el);
  });
  return el;
}
/* Yang sudah log in tidak perlu diajak mendaftar lagi */
const sesuaikan = () => saya().then(s => { if (s) utama.querySelectorAll('a[href="masuk.html#daftar"]').forEach(a => { a.href = "akun.html"; a.textContent = "Buka dashboard"; }); if (s) utama.querySelectorAll(".sudah-akun").forEach(a => { a.href = "modul.html"; a.textContent = "Lihat modul"; }); }).catch(() => {});

function render(k) {
  bersihkan.forEach(f => f()); bersihkan = [];
  const f = k.founder, d = k.kontak;
  const tautVideo = k.hero.video_url && video(k.hero.video_url);
  utama.replaceChildren(
    loncat(),
    relPosisi([["visi", "Tentang kami"], ["akun", "Kartu member"], ["modul", "Modul"], ["best-member", "Best Member"], ["manfaat", "Yang kamu dapat"], ["founder", "Founder"], ["tim", "Tim"], ["harga", "Daftar Premium"], ["faq", "FAQ"]], bersihkan),
    hero(k),
    h("div.pita-jalan", { "aria-hidden": "true" }, h("div", {}, [0, 1].map(() => h("span", {}, k.manfaat.map(m => h("i", {}, m.judul)))))),
    kalimatBesar("Dari pemula jadi *paham*. Dari ide jadi *usaha*. Clyton Business Community adalah *teman bertumbuh* kamu di dunia bisnis dan trading."),
    tautVideo ? h("section.bagian", {}, h("div.in", { "data-muncul": true }, tautVideo)) : "",
    h("section.bagian", { id: "visi" }, h("div.in.visi", {},
      h("div", { "data-muncul": true }, h("h2", {}, k.visi.judul), h("div.tulisan.redup", {}, tulisan(k.visi.isi))),
      h("div", {}, h("h2", { "data-muncul": true }, "Misi kami"), h("ul.misi", {}, k.misi.map(m => h("li", { "data-muncul": true }, h("h3", {}, m.judul), h("p", {}, m.isi))))))),
    bagianAkun(),
    bagianModul(),
    bagianBest(),
    bagianEvent(),
    h("section.bagian", { id: "manfaat" }, h("div.in", {},
      kepalaBagian("Yang kamu dapat", "di komunitas ini"),
      orbit(k.manfaat, bersihkan),
      h("ul.manfaat", {}, k.manfaat.map(m => h("li.sorot", { "data-muncul": true }, h("h3", {}, m.judul), h("p", {}, m.isi)))),
      h("div.wadah-koin", {}))),
    k.testimoni.length ? h("section.bagian", {}, h("div.in", {}, kepalaBagian("Kata", "para member"),
      h("ul.kata-member", {}, k.testimoni.map(t => h("li.kartu", { "data-muncul": true }, foto(t.foto, "Testimoni " + t.nama), h("p", {}, t.isi), h("b", {}, t.nama)))))) : "",
    h("section.bagian", { id: "founder" }, h("div.in.founder", {},
      h("div", { "data-muncul": true }, h("div.foto", {}, foto(f.foto_1, f.nama), foto(f.foto_2), foto(f.foto_3)), h("p.siapa", {}, h("b", {}, f.nama), f.jabatan),
        h("button.btn.garis.lebar", { type: "button", onclick: () => dialog(f.nama, null, tulisan(f.tentang)) }, "Baca profil & disclaimer")),
      h("div", { "data-muncul": true }, h("h2", {}, "Transparansi & ", h("span.terang", {}, "semangat komunitas")), h("div.tulisan.surat", {}, tulisan(f.surat))))),
    h("section.bagian", { id: "tim" }, h("div.in", {}, kepalaBagian("Orang di balik", "Clyton Business Community"),
      h("ul.tim", {}, k.tim.map(t => h("li", { "data-muncul": true }, h("button", { type: "button", onclick: () => dialog(t.nama, h("div.orang", {}, foto(t.foto), h("div", {}, h("h2", {}, t.nama), h("p.redup", {}, t.peran))), tulisan(t.bio)) },
        foto(t.foto), h("span.teks", {}, h("h3", {}, t.nama), h("span", {}, t.peran), h("span.ringkas", {}, t.ringkas)))))))),
    h("section.bagian.cahaya", { id: "harga" }, h("div.in", {}, kepalaBagian("Mulai gratis,", "naik saat siap"),
      h("div.harga", {},
        h("div.paket", { "data-muncul": true }, h("h3", {}, "FREE"), h("p.nominal", {}, "Rp 0"), h("ul.ceklis", {}, ["Akses server Discord komunitas", "Semua pelajaran berlabel FREE", "Dashboard dan kartu identitas member"].map(x => h("li", {}, x))), h("a.btn.garis.lebar", { href: "masuk.html#daftar" }, "Sign up gratis")),
        paketPremium(k.harga).map((p, i, semua) => h("div.paket.sorot" + (i === semua.length - 1 ? ".utama" : ""), { "data-muncul": true },
          h("div.nama-paket", {}, h("h3", {}, p.bulan === 1 ? "PREMIUM" : "PREMIUM 3 bulan"), p.hemat ? h("span.hemat", {}, "Hemat " + rupiah(p.hemat)) : null),
          h("div", {}, p.hemat ? h("s.coret", { "aria-label": "Harga normal " + rupiah(p.normal) }, rupiah(p.normal)) : null, h("p.nominal.terang", {}, rupiah(p.harga))), h("p.redup.masa", {}, "untuk " + p.bulan + " bulan"),
          h("ul.ceklis", {}, ["Semua pelajaran Level 1 sampai Level 3", "Role Member di server Discord", "Pengumuman dan event khusus premium"].map(x => h("li", {}, x))),
          h("a.btn.lebar" + (i === semua.length - 1 ? "" : ".garis"), { href: "akun.html?paket=" + p.bulan + "#membership" }, "Pilih " + p.bulan + " bulan"), h("p.petunjuk", {}, "Punya kode referral? Potongannya dihitung saat pengajuan.")))))),
    h("section.bagian", { id: "faq" }, h("div.in.tanya", {}, kepalaBagian("Tanya", "jawab"),
      h("div", {}, k.faq.map(q => h("details", { name: "faq", "data-muncul": true }, h("summary", {}, q.tanya), h("p", {}, q.jawab)))))),
    h("section.bagian.ajakan", {}, sinar(), h("div.in", { "data-muncul": true }, h("h2", {}, "Tumbuh sendirian itu lambat. ", h("span.terang", {}, h("span.utuh", {}, "Bareng-bareng"), " lebih jauh.")),
      h("div.baris.tengah", {}, h("a.btn", { href: "masuk.html#daftar" }, "Sign up gratis"), h("a.btn.garis", { href: amanUrl(d.discord_undangan), target: "_blank", rel: "noopener noreferrer" }, "Masuk server Discord")))));
  $(".wadah-koin").innerHTML = '<svg class="koin" aria-hidden="true"></svg>';
  bersihkan.push(pasangKoin($(".koin")));
  if ($(".grafik")) bersihkan.push(pasangGrafik($(".grafik")));
  kaki(k);
  munculkan();
  sesuaikan();
}

let pertama = true;
konten(k => {
  render(k);
  if (pertama && location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  pertama = false;
});
/* Lompat ke satu bagian: isinya langsung terlihat, tidak menunggu animasi */
addEventListener("click", e => {
  const id = e.target.closest?.('a[href*="#"]')?.hash.slice(1);
  if (id) document.getElementById(id)?.querySelectorAll(".muncul").forEach(x => x.classList.remove("muncul"));
});

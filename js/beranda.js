import { db, ambil, konten, saya, katalog, lapakSemua } from "./db.js";
import { $, h, rupiah, amanUrl, tulisan, video, sampul, avatar, aksesModul, jam, munculkan, ikon, kepala, kaki, lencana, LEVEL, KET_LEVEL, namaLevel, BAGIAN_BERANDA, paketPremium } from "./ui.js";
import { pasangGrafik, pasangKoin } from "./grafik.js";
import { kalimatBesar, bagianAkun, orbit, relPosisi, sinar } from "./hiasan.js";
import { pilihLapak, benefit, konsultasi, kartuHarga, bandingan } from "./premium.js";

const utama = $("#utama");
let bersihkan = [];
kepala("index.html");
const aman = janji => janji ? janji.catch(() => []) : Promise.resolve([]);
const modulSiap = aman(db && katalog());
const lapakSiap = aman(db && lapakSemua()), ebookSiap = aman(db && ambil(db.rpc("lihat_ebook")));
const bestSiap = aman(db && ambil(db.from("best_member").select("*").eq("tampil", true).order("urutan").order("dibuat_pada", { ascending: false }).limit(7)));
const eventSiap = aman(db && ambil(db.from("data_event").select("*").gte("waktu_mulai", new Date(Date.now() - 72e5).toISOString()).order("waktu_mulai").limit(4)));

const kepalaBagian = (putih, terang, isi) => h("div.judul", { "data-muncul": true }, h("h2", {}, putih, " ", h("span.terang", {}, terang)), isi ? h("p", {}, isi) : null);
const judulBagian = (k, id) => kepalaBagian(k.teks[id + "_1"], k.teks[id + "_2"], k.teks[id + "_isi"]);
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
function loncat(ada) {
  const taut = BAGIAN_BERANDA.filter(([id]) => ada.has(id)).map(([id, t]) => h("a", { href: "#" + id }, t));
  const el = h("nav.loncat", { "aria-label": "Isi halaman Beranda" }, h("div.in", {}, h("span", {}, "Di halaman ini"), taut));
  const muncul = () => el.classList.toggle("tampak", scrollY > innerHeight * .8); addEventListener("scroll", muncul, { passive: true }); bersihkan.push(() => removeEventListener("scroll", muncul));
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
    h("div.baris.aksi", {}, h("a.btn", { href: "masuk.html#daftar" }, k.teks.tombol_daftar), h("a.btn.garis.sudah-akun", { href: "masuk.html" }, "Sudah punya akun? Log in")),
    h("ol.alur", { "aria-label": "Alur bergabung" }, k.alur.map(a => [a.judul, a.isi.replace("{harga}", paketPremium(k.harga).slice(0, 1).map(p => rupiah(p.harga) + " untuk " + p.nama).join())]).map(([t, x]) => h("li", {}, h("b", {}, t), h("span", {}, x)))),
    h("p.ke-guide", {}, "Masih bingung? ", h("a", { href: "guide.html" }, "Lihat cara pakainya, lengkap dengan gambar"))),
    h("small", {}, "Grafik ilustrasi, bukan data pasar"));
  if (k.tampilan.grafik === "tidak") el.lastChild.remove();
  else el.insertAdjacentHTML("afterbegin", '<svg class="grafik" aria-hidden="true"></svg>');
  return el;
}

/* Tiga level. Judul modul diisi menyusul dari database. */
function bagianModul(k) {
  const kipas = h("div.kipas", { "aria-hidden": "true" }), tangga = h("ol.tangga", {}, [1, 2, 3].map(l => h("li.anak-tangga.sorot", { "data-muncul": true }, h("span.nomor-tangga", { "aria-hidden": "true" }, l), h("h3", {}, namaLevel(l)), h("p.redup", {}, KET_LEVEL[l]), h("div.daftar-jalur"), h("a.tautan", { href: "modul.html#level-" + l }, "Lihat " + LEVEL[l]))));
  const el = h("section.bagian.cahaya", { id: "modul" }, h("div.in", {},
    judulBagian(k, "modul"), kipas, tangga,
    h("div.baris.tengah", {}, h("a.btn.garis", { href: "modul.html" }, "Buka semua modul"))));
  Promise.all([modulSiap, lapakSiap]).then(([daftar, lapak]) => {
    const JALUR = lapak.map(l => l.nama);
    [...tangga.children].forEach((li, i) => {
      $(".daftar-jalur", li).replaceChildren(...JALUR.flatMap(j => { const m = daftar.filter(x => x.level === i + 1 && x.jalur === j); return m.length ? [h("div", {}, h("b", {}, j), h("ul", {}, m.slice(0, 2).map(x => h("li", {}, h("a", { href: "modul.html?m=" + x.id }, x.judul), h("span.baris", {}, aksesModul(x.video))))))] : []; }).slice(0, 3));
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
function bagianBest(k) {
  const wadah = h("div.isi-best");
  bestSiap.then(d => {
    wadah.replaceChildren(d.length ? h("ul.daftar-best", {}, d.map(kartuBest)) : h("div.best-kosong", { "data-muncul": true }, h("span.piala", { "aria-hidden": "true" }), h("h3", {}, "Best Member pertama segera diumumkan"), h("p.redup", {}, "Aktif di Discord, bagikan hasil belajarmu, dan bantu member lain. Bisa jadi namamu yang tampil di sini."), h("a.btn.garis", { href: "masuk.html#daftar" }, "Sign up gratis")));
    munculkan(wadah); sesuaikan();
  });
  return h("section.bagian", { id: "best-member" }, h("div.in", {}, judulBagian(k, "best"), wadah));
}
function bagianEvent(k) {
  const el = h("section.bagian", { id: "event", hidden: true });
  eventSiap.then(d => {
    if (!d.length) return;
    el.hidden = false;
    el.append(h("div.in", {}, judulBagian(k, "event"), h("ul.event", {}, d.map(e => h("li", { "data-muncul": true }, h("time", { datetime: e.waktu_mulai }, jam(e.waktu_mulai)), h("div", {}, h("h3", {}, e.judul), e.keterangan ? h("p.redup", {}, e.keterangan) : null), h("span.redup", {}, e.tempat))))));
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
  /* Setiap bagian punya nama. Urutan dan tampil tidaknya diatur admin di Isi website > Susunan halaman */
  const BAGIAN = {
    kalimat: () => [kalimatBesar(k.kalimat.isi), tautVideo ? h("section.bagian", {}, h("div.in", { "data-muncul": true }, tautVideo)) : ""],
    visi: () => h("section.bagian", { id: "visi" }, h("div.in.visi", {},
      h("div", { "data-muncul": true }, h("h2", {}, k.visi.judul), h("div.tulisan.redup", {}, tulisan(k.visi.isi))),
      h("div", {}, h("h2", { "data-muncul": true }, k.teks.misi), h("ul.misi", {}, k.misi.map(m => h("li", { "data-muncul": true }, h("h3", {}, m.judul), h("p", {}, m.isi))))))),
    akun: () => bagianAkun(k),
    lapak: () => {
      const wadah = h("div.wadah-lapak");
      Promise.all([lapakSiap, modulSiap, ebookSiap]).then(([l, m, e]) => { if (l.length) wadah.replaceChildren(pilihLapak(l, m, e)); else wadah.closest("section").hidden = true; });
      return h("section.bagian.cahaya", { id: "lapak" }, h("div.in", {}, judulBagian(k, "lapak"), wadah));
    },
    modul: () => bagianModul(k),
    benefit: () => h("section.bagian", { id: "benefit" }, h("div.in", {}, judulBagian(k, "benefit"), benefit(k.benefit), konsultasi(k.konsultasi))),
    "best-member": () => bagianBest(k),
    event: () => bagianEvent(k),
    manfaat: () => k.manfaat.length ? h("section.bagian", { id: "manfaat" }, h("div.in", {}, judulBagian(k, "manfaat"), orbit(k.manfaat, bersihkan),
      h("ul.manfaat", {}, k.manfaat.map(m => h("li.sorot", { "data-muncul": true }, h("h3", {}, m.judul), h("p", {}, m.isi)))), h("div.wadah-koin", {}))) : "",
    testimoni: () => k.testimoni.length ? h("section.bagian", { id: "testimoni" }, h("div.in", {}, judulBagian(k, "testimoni"),
      h("ul.kata-member", {}, k.testimoni.map(t => h("li.kartu", { "data-muncul": true }, foto(t.foto, "Testimoni " + t.nama), h("p", {}, t.isi), h("b", {}, t.nama)))))) : "",
    founder: () => h("section.bagian", { id: "founder" }, h("div.in.founder", {},
      h("div", { "data-muncul": true }, h("div.foto", {}, foto(f.foto_1, f.nama), foto(f.foto_2), foto(f.foto_3)), h("p.siapa", {}, h("b", {}, f.nama), f.jabatan),
        h("button.btn.garis.lebar", { type: "button", onclick: () => dialog(f.nama, null, tulisan(f.tentang)) }, "Baca profil & disclaimer")),
      h("div", { "data-muncul": true }, h("h2", {}, k.teks.founder_1, " ", h("span.terang", {}, k.teks.founder_2)), h("div.tulisan.surat", {}, tulisan(f.surat))))),
    tim: () => k.tim.length ? h("section.bagian", { id: "tim" }, h("div.in", {}, judulBagian(k, "tim"),
      h("ul.tim", {}, k.tim.map(t => h("li", { "data-muncul": true }, h("button", { type: "button", onclick: () => dialog(t.nama, h("div.orang", {}, foto(t.foto), h("div", {}, h("h2", {}, t.nama), h("p.redup", {}, t.peran))), tulisan(t.bio)) },
        foto(t.foto), h("span.teks", {}, h("h3", {}, t.nama), h("span", {}, t.peran), h("span.ringkas", {}, t.ringkas)))))))) : "",
    harga: () => h("section.bagian.cahaya", { id: "harga" }, h("div.in", {}, judulBagian(k, "harga"), kartuHarga(k),
      h("p.janji-harga", { "data-muncul": true }, ikon("kunci"), h("span", {}, k.isi_paket.catatan)), k.bandingan.length ? bandingan(k.bandingan) : null, h("p.petunjuk.tengah-teks", {}, "Punya kode referral? Potongannya dihitung saat pengajuan."))),
    faq: () => k.faq.length ? h("section.bagian", { id: "faq" }, h("div.in.tanya", {}, judulBagian(k, "faq"),
      h("div", {}, k.faq.map(q => h("details", { name: "faq", "data-muncul": true }, h("summary", {}, q.tanya), h("p", {}, q.jawab)))))) : "",
    penutup: () => h("section.bagian.ajakan", { id: "penutup" }, sinar(), h("div.in", { "data-muncul": true }, h("h2", {}, k.teks.penutup_1, " ", h("span.terang", {}, k.teks.penutup_2)),
      h("div.baris.tengah", {}, h("a.btn", { href: "masuk.html#daftar" }, "Sign up gratis"), h("a.btn.garis", { href: amanUrl(d.discord_undangan), target: "_blank", rel: "noopener noreferrer" }, k.teks.tombol_discord))))
  };
  const urut = k.susunan.filter(x => BAGIAN[x.bagian]), semuaBagian = [...urut, ...Object.keys(BAGIAN).filter(b => !urut.some(x => x.bagian === b)).map(bagian => ({ bagian }))].filter(x => x.tampil !== "tidak");
  const jadi = semuaBagian.flatMap(x => BAGIAN[x.bagian]()).filter(Boolean), ada = new Set(jadi.map(el => el.id));
  const NAMA = { visi: "Tentang kami", akun: "Kartu member", lapak: "Lapak industri", modul: "Modul", benefit: "Benefit premium", "best-member": "Best Member", manfaat: "Yang kamu dapat", founder: "Founder", tim: "Tim", harga: "Daftar Premium", faq: "FAQ" };
  utama.replaceChildren(
    loncat(ada),
    relPosisi(jadi.filter(el => NAMA[el.id]).map(el => [el.id, NAMA[el.id]]), bersihkan),
    hero(k),
    k.manfaat.length ? h("div.pita-jalan", { "aria-hidden": "true" }, h("div", {}, [0, 1].map(() => h("span", {}, [...k.benefit, ...k.manfaat].map(m => h("i", {}, m.judul)))))) : "",
    ...jadi);
  if ($(".wadah-koin")) {
    $(".wadah-koin").innerHTML = '<svg class="koin" aria-hidden="true"></svg>';
    bersihkan.push(pasangKoin($(".koin")));
  }
  if ($(".grafik")) bersihkan.push(pasangGrafik($(".grafik")));
  kaki(k);
  munculkan();
  sesuaikan();
  // Animasi di bagian yang tidak terlihat dihentikan, supaya HP tidak berat dan baterai awet
  const mata = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle("diam", !e.isIntersecting)), { rootMargin: "120px 0px" });
  utama.querySelectorAll(":scope > section, :scope > .pita-jalan").forEach(el => mata.observe(el));
  bersihkan.push(() => mata.disconnect());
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

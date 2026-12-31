// Bagian Beranda untuk lapak industri, benefit premium, konsultasi, dan harga
import { $, h, ikon, perBaris, rupiah, paketPremium, LEVEL, transisi } from "./ui.js";

const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Lapak: pilih satu, isinya terbuka di bawahnya ---------- */
export function pilihLapak(daftar, modul, ebook) {
  let kini = 0;
  const panel = h("div.lapak-panel", { id: "lapak-panel", role: "tabpanel", tabindex: 0 });
  const tab = daftar.map((l, i) => h("button.lapak-tab", { type: "button", role: "tab", id: "lapak-tab-" + i, "aria-controls": "lapak-panel", onclick: () => pilih(i) }, h("span.no", { "aria-hidden": "true" }, String(i + 1).padStart(2, "0")), ikon(l.ikon), h("b", {}, l.nama)));
  const baris = h("div.lapak-baris", { role: "tablist", "aria-label": "Lapak industri", onkeydown: e => {
    const arah = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!arah) return;
    e.preventDefault(); pilih((kini + arah + daftar.length) % daftar.length); tab[kini].focus();
  } }, tab);
  function isi(i) {
    const l = daftar[i], m = modul.filter(x => x.jalur === l.nama), e = ebook.filter(x => x.lapak === l.nama), alamat = "modul.html?lapak=" + encodeURIComponent(l.nama);
    return [h("div.lapak-kepala", {}, h("span.lapak-angka", { "aria-hidden": "true" }, String(i + 1).padStart(2, "0")), h("div", {}, h("h3", {}, "Lapak " + l.nama), h("p.redup", {}, l.keterangan)), h("a.btn", { href: alamat }, "Buka lapak")),
      h("div.lapak-kolom", {},
        h("div", {}, h("h4", {}, "Ilmu yang bisa dipelajari"), h("ul.ceklis", {}, perBaris(l.dipelajari).map(x => h("li", {}, x)))),
        h("div", {}, h("h4", {}, "Cocok untuk"), h("ul.titik", {}, perBaris(l.cocok_untuk).map(x => h("li", {}, x)))),
        h("div", {}, h("h4", {}, "Isi lapaknya"), m.length || e.length ? h("ul.isi-lapak", {}, m.slice(0, 3).map(x => h("li", {}, h("a", { href: "modul.html?m=" + x.id }, ikon("buku"), h("span", {}, x.judul, h("small", {}, LEVEL[x.level] + ", " + x.video.length + " materi"))))), e.slice(0, 2).map(x => h("li", {}, h("a", { href: "modul.html?ebook=" + x.id }, ikon("lapak"), h("span", {}, x.judul, h("small", {}, "E-book")))))) : h("p.redup", {}, "Materinya sedang disiapkan. Sambil menunggu, topik ini sudah bisa kamu bahas di diskusi dan sesi One on one."))),
      l.hasil ? h("p.lapak-hasil", {}, h("span", {}, "Setelah selesai"), h("b", {}, l.hasil)) : null].filter(Boolean);
  }
  function pilih(i, awal) {
    kini = i;
    tab.forEach((t, n) => { t.setAttribute("aria-selected", n === i); t.tabIndex = n === i ? 0 : -1; });
    panel.setAttribute("aria-labelledby", "lapak-tab-" + i);
    if (awal) return panel.replaceChildren(...isi(i));
    baris.scrollTo({ left: tab[i].offsetLeft - (baris.clientWidth - tab[i].offsetWidth) / 2, behavior: tenang ? "instant" : "smooth" });
    panel.replaceChildren(...isi(i));
    if (!tenang) panel.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  if (daftar.length) pilih(0, true);
  return h("div.lapak", {}, baris, panel);
}

/* ---------- Benefit premium: tiap kartu punya gambar bergerak kecil ---------- */
const GAMBAR = {
  obrolan: () => h("div.g-obrolan", {}, h("span", {}, "Aku bingung mau buka cabang atau fokus online dulu."), h("span.balas", {}, "Coba kita lihat angkanya bareng. Biaya sewanya berapa per bulan?"), h("span.jadwal", {}, h("i"), "Jadwal disepakati: Kamis, 19.30 WIB")),
  malam: () => h("div.g-malam", {}, ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((t, i) => h("span" + (i === 6 ? "" : ".ada"), { style: "--t:" + i }, h("i"), t))),
  harga: () => { const d = h("div.g-harga"); d.innerHTML = '<svg viewBox="0 0 320 120" preserveAspectRatio="none"><path class="naik" pathLength="1" d="M0 92H70V70H150V48H230V22H320"/><path class="tetap" pathLength="1" d="M0 92H320"/></svg>'; d.append(h("span.a", {}, "Harga member baru"), h("span.b", {}, "Harga kamu")); return d; },
  lapak: () => h("div.g-lapak", {}, ["toko", "grafik", "buku", "kode", "pengeras"].map((x, i) => { const el = ikon(x, "kotak-ikon"); el.style.setProperty("--t", i); return el; })),
  buku: () => h("div.g-buku", {}, [0, 1, 2, 3].map(i => h("i", { style: "--t:" + i }))),
  relasi: () => h("div.g-relasi", {}, ["AR", "DN", "SF", "RK", "MA"].map((x, i) => h("span", { style: "--t:" + i }, x)))
};
export const PILIHAN_GAMBAR = [["obrolan", "Obrolan One on one"], ["malam", "Jadwal malam"], ["harga", "Grafik harga tetap"], ["lapak", "Ikon lapak"], ["buku", "Rak buku"], ["relasi", "Lingkaran orang"], ["", "Tanpa gambar"]];
export const benefit = d => h("ul.benefit", {}, d.map(b => h("li.sorot" + (b.gambar ? ".b-" + b.gambar : ""), { "data-muncul": true }, GAMBAR[b.gambar] ? h("div.gambar", { "aria-hidden": "true" }, GAMBAR[b.gambar]()) : null, h("h3", {}, b.judul), h("p", {}, b.isi))));

/* Posisi kami jelas: konsultasi, bukan mentor */
export const konsultasi = k => h("div.konsultasi", { "data-muncul": true }, h("div", {}, h("h3", {}, k.judul, " ", h("span.terang", {}, k.judul_terang)), h("p.redup", {}, k.isi)),
  h("div.dua-sisi", {}, [["Yang kami lakukan", k.kami, ""], ["Yang tetap di tanganmu", k.kamu, ".milikmu"]].map(([t, d, kelas]) => h("div" + kelas, {}, h("h4", {}, t), h("ul.ceklis", {}, perBaris(d).map(x => h("li", {}, x)))))));

/* ---------- Harga ---------- */
export function kartuHarga(k) {
  const paket = paketPremium(k.harga), i0 = paket.findIndex(p => p.label), utama = i0 < 0 ? paket.length - 1 : i0;
  return h("div.harga", { "data-n": paket.length + 1 },
    h("div.paket", { "data-muncul": true }, h("h3", {}, "FREE"), h("p.nominal", {}, "Rp 0"), h("p.redup.masa", {}, "selamanya"), h("ul.ceklis", {}, perBaris(k.isi_paket.free).map(x => h("li", {}, x))), h("a.btn.garis.lebar", { href: "masuk.html#daftar" }, "Sign up gratis")),
    paket.map((p, i) => h("div.paket.sorot" + (i === utama ? ".utama" : ""), { "data-muncul": true },
      h("div.nama-paket", {}, h("h3", {}, "PREMIUM " + p.nama), p.label ? h("span.hemat", {}, p.label) : null),
      h("div", {}, p.hemat ? h("p.baris-coret", {}, h("s.coret", { "aria-label": "Harga normal " + rupiah(p.normal) }, rupiah(p.normal)), " Hemat " + rupiah(p.hemat)) : null, h("p.nominal.terang", {}, rupiah(p.harga))),
      h("p.redup.masa", {}, p.bulan === 1 ? "untuk 1 bulan" : `untuk ${p.bulan} bulan, setara ${rupiah(p.perBulan)} per bulan`),
      h("ul.ceklis", {}, perBaris(k.isi_paket.premium).map(x => h("li", {}, x))),
      h("a.btn.lebar" + (i === utama ? "" : ".garis"), { href: "akun.html?paket=" + p.bulan + "#membership" }, "Pilih " + p.nama))));
}
const nilai = v => v === "ya" ? h("span.ya", { role: "img", "aria-label": "Ada" }) : v === "tidak" || !v ? h("span.tidak", { role: "img", "aria-label": "Tidak ada" }) : v;
export const bandingan = d => h("table.bandingan", { "data-muncul": true }, h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Yang kamu dapat"), h("th", { scope: "col" }, "FREE"), h("th", { scope: "col" }, "PREMIUM"))),
  h("tbody", {}, d.map(b => h("tr", {}, h("th", { scope: "row" }, b.hal), h("td", {}, nilai(b.free)), h("td", {}, nilai(b.premium))))));

// Dashboard member: kartu identitas, progres belajar, membership, daftar member, dan profil
import { db, ambil, ambilSemua, saya, konten, katalog, penghalang, nomorBenar, lapakSemua } from "./db.js";
import { $, h, gambarLogo, LEVEL, namaLevel, rupiah, tanggal, jam, linkWa, amanUrl, toast, proses, salin, lencana, lencanaAkses, kartuModul, avatar, urlFoto, kecilkan, hitungNaik, sisaHari, munculkan, tulisan, transisi, kepala, kaki, wajibMasuk, keluar, usernameDiscord, caraDiscord, paketPremium, ikon, perBaris, mintaNomor } from "./ui.js";

const utama = $("#utama");
const isi = h("div.panel");
let k, aku, order, modul, selesai, event, pengumuman, discord, hargaTetap, permintaan, lapak, ubahKode = false;
kepala("akun.html");
const kontenSiap = new Promise(r => konten(x => { k = x; kaki(x); r(); }));

async function muat(segar) {
  aku = await saya(segar);
  const kemarin = new Date(Date.now() - 2 * 36e5).toISOString();
  const [o, m, p, e, u, r, t, q, l] = await Promise.all([
    ambil(db.from("order_bti").select("*").eq("member_id", aku.id).order("tanggal", { ascending: false })),
    katalog(),
    ambilSemua(() => db.from("progres_belajar").select("video_id,selesai_pada").eq("member_id", aku.id).order("video_id")),
    ambil(db.from("data_event").select("*").gte("waktu_mulai", kemarin).order("waktu_mulai").limit(4)),
    ambil(db.from("pengumuman").select("*").order("dibuat_pada", { ascending: false }).limit(4)),
    db.from("data_discord").select("keadaan").eq("member_id", aku.id).maybeSingle(),
    db.rpc("harga_saya"),
    ambil(db.from("permintaan_member").select("*").eq("member_id", aku.id).order("dibuat_pada", { ascending: false }).limit(30)), lapakSemua()]);
  order = o; modul = m; event = e; pengumuman = u; discord = r.data?.keadaan; hargaTetap = t.data; permintaan = q; lapak = l;
  selesai = new Map(p.map(x => [x.video_id, x.selesai_pada]));
}

/* ---------- Hitungan ---------- */
const menunggu = () => order.find(o => o.status === "menunggu");
const boleh = v => aku.premium || v.akses === "free";
const semuaVideo = () => modul.flatMap(m => m.video.map(v => ({ ...v, modul: m })));
const jumlahSelesai = m => m.video.filter(v => selesai.has(v.id)).length;
const tamat = level => { const d = modul.filter(m => m.level === level); return !!d.length && d.every(m => m.lulus); };
/* Yang bisa dikerjakan sekarang: pelajaran di tahap yang terbuka, lalu quiz-nya */
const langkah = () => modul.filter(m => m.terbuka).flatMap(m => { const v = m.video.filter(boleh), sisa = v.filter(x => !selesai.has(x.id)); return sisa.length ? sisa.map(x => ({ ...x, modul: m })) : m.soal && !m.lulus && v.length ? [{ id: "quiz", judul: "Quiz: " + m.judul, modul_id: m.id, modul: m }] : []; });
const rank = () => LEVEL[tamat(1) ? tamat(2) ? 3 : 2 : 1];
function beruntun() {
  const hari = new Set([...selesai.values()].map(t => new Date(t).toDateString())), d = new Date();
  if (!hari.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (hari.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/* Perpanjangan dibuka 7 hari sebelum habis, sama dengan aturan di database */
const bolehPerpanjang = () => !aku.admin && sisaHari(aku) !== null && sisaHari(aku) <= 7;
const ISIAN = ["foto", "nama_lengkap", "no_whatsapp", "kota", "minat", "usaha", "bio"];
const kelengkapan = () => Math.round((ISIAN.filter(x => aku[x]).length + 1) / (ISIAN.length + 1) * 100);
const statusku = () => aku.admin ? ["admin", "ADMIN"] : aku.premium ? ["premium", "PREMIUM"] : ["biasa", "FREE"];
const nama = () => aku.nama_discord || aku.email.split("@")[0];

/* ---------- Kartu identitas ---------- */
function kartuMember() {
  const [jenis, teks] = statusku();
  const batas = aku.premium && aku.premium_sampai ? tanggal(aku.premium_sampai) : aku.premium ? "Selamanya" : "-";
  const data = (l, v) => h("div", {}, h("dt", {}, l), h("dd", {}, v || "-"));
  const merek = () => { const m = h("span.merek"); m.innerHTML = gambarLogo(); m.append(h("span", {}, h("b", {}, "CBN"), "Bisnis & Trading")); return m; };
  const air = h("span.air", { "aria-hidden": "true" }); air.innerHTML = gambarLogo();
  const chip = h("span.chip", { "aria-hidden": "true" });
  chip.innerHTML = '<svg viewBox="0 0 46 34"><rect x=".5" y=".5" width="45" height="33" rx="6"/><path d="M0 11h15v12H0M46 11H31v12h15M15 0v34M31 0v34"/></svg>';
  const depan = h("div.sisi", {}, air, h("div.atas", {}, merek(), h("span.jenis", {}, teks)),
    h("div.tengah-kartu", {}, avatar(nama(), urlFoto(aku.foto)), h("div", {}, h("p.nama", {}, nama()), h("p.lengkap", {}, aku.nama_lengkap || "Member komunitas")), chip),
    h("dl", {}, data("No. member", aku.nomor_member), data("Rank", rank()), data("Bergabung", tanggal(aku.bergabung_pada))));
  const belakang = h("div.sisi.belakang", { inert: true }, air.cloneNode(true), h("div.atas", {}, h("b", {}, "KARTU IDENTITAS MEMBER")), h("dl.dua-kolom", {}, data("Discord", aku.nama_discord), data("Kota", aku.kota), data("Minat", aku.minat), data("Usaha", aku.usaha), data("Status", teks), data("Premium sampai", batas)), h("p.moto", {}, "We don't grow alone. We grow together."));
  const papan = h("div.papan", {}, depan, belakang), el = h("div.kartu-member." + jenis, {}, papan);
  el.onpointermove = e => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(); el.style.setProperty("--x", (e.clientX - r.left) / r.width); el.style.setProperty("--y", (e.clientY - r.top) / r.height); };
  el.onpointerleave = () => { el.style.removeProperty("--x"); el.style.removeProperty("--y"); };
  const balik = h("button.btn.garis.kecil", { type: "button", "aria-pressed": "false", onclick: () => {
    const v = el.classList.toggle("balik");
    depan.inert = v; belakang.inert = !v; balik.setAttribute("aria-pressed", v);
  } }, "Balik kartu");
  return h("div.wadah-kartu", {}, el, h("div.baris", {}, balik, h("button.btn.garis.kecil", { type: "button", onclick: () => salin(aku.nomor_member) }, "Salin nomor member")));
}

/* ---------- Tab Dashboard ---------- */
function cincin(persen) {
  const el = h("div.cincin", { role: "img", "aria-label": persen + " persen materi selesai" });
  el.innerHTML = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="isi-cincin" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${persen} 100"/></svg>`;
  el.append(h("div", {}, h("b", {}, hitungNaik(h("span"), persen), "%"), h("span", {}, "selesai")));
  return el;
}
const LAMBANG = {
  langkah: "M5 3l14 9-14 9z", api: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z", puncak: "M2 20L9 7l4 7 3-4 6 10z",
  orang: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 10a9 9 0 0 1 18 0z", mahkota: "M2 7l5 5 5-8 5 8 5-5-2 13H4z", topi: "M12 3L1 9l11 6 9-5v7h2V9zM5 13v5c4 4 10 4 14 0v-5l-7 4z"
};
function pencapaian() {
  const v = semuaVideo(), n = v.filter(x => selesai.has(x.id)).length;
  const daftar = [["langkah", "Langkah pertama", "Selesaikan 1 pelajaran", n > 0], ["api", "Konsisten", "Belajar 3 hari beruntun", beruntun() >= 3], ["orang", "Dikenal komunitas", "Lengkapi semua profil", kelengkapan() === 100],
    ["puncak", "Setengah jalan", "Selesaikan 50% materi", n > 0 && n >= v.length / 2], ["topi", "Lulus Rookie", "Lulus semua quiz Level 1", tamat(1)], ["mahkota", "Premium member", "Aktifkan premium", aku.premium]];
  return h("section.kartu", {}, h("div.judul-kartu", {}, h("h2", {}, "Pencapaian"), h("span.redup", {}, daftar.filter(x => x[3]).length + " dari " + daftar.length)),
    h("ul.lambang", {}, daftar.map(([g, t, s, ada]) => {
      const i = h("i", { "aria-hidden": "true" }); i.innerHTML = `<svg viewBox="0 0 24 24"><path d="${LAMBANG[g]}"/></svg>`;
      return h("li" + (ada ? ".ada" : ""), {}, i, h("b", {}, t), h("span", {}, ada ? "Tercapai" : s));
    })));
}
function kalender(e) {
  const f = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ""), selesaiJam = new Date(+new Date(e.waktu_mulai) + 36e5);
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: e.judul, dates: f(e.waktu_mulai) + "/" + f(selesaiJam), details: [e.keterangan, e.tautan].filter(Boolean).join("\n"), location: e.tempat });
}
const barisEvent = e => { const d = new Date(e.waktu_mulai); return h("li", {}, h("span.tgl", {}, h("b", {}, d.getDate()), d.toLocaleDateString("id-ID", { month: "short" })), h("div", {}, h("b", {}, e.judul, e.untuk === "premium" ? [" ", lencanaAkses("premium")] : null), h("p.redup", {}, jam(e.waktu_mulai) + ", " + e.tempat), e.keterangan ? h("p", {}, e.keterangan) : null,
  h("div.baris", {}, amanUrl(e.tautan) ? h("a", { href: e.tautan, target: "_blank", rel: "noopener noreferrer" }, "Buka link acara") : null, h("a", { href: kalender(e), target: "_blank", rel: "noopener noreferrer" }, "Simpan ke Google Calendar")))); };

function dashboard() {
  const v = semuaVideo(), n = v.filter(x => selesai.has(x.id)).length, persen = v.length ? Math.round(n / v.length * 100) : 0;
  const terakhir = [...selesai].sort((a, b) => a[1] < b[1] ? 1 : -1)[0]?.[0], modulAkhir = v.find(x => x.id === terakhir)?.modul_id;
  const sisa = langkah(), lanjut = sisa.find(x => x.modul_id === modulAkhir) || sisa.find(x => x.modul.jalur === aku.minat) || sisa[0];
  const menit = v.filter(x => selesai.has(x.id)).reduce((a, x) => a + x.menit, 0);
  const o = menunggu(), lengkap = kelengkapan();
  return [h("div.judul-panel", {}, h("div", {}, h("h1", {}, "Halo, " + nama()), h("p.redup", {}, aku.premium ? "Belajar bertahap: selesaikan pelajaran, lulus quiz, lanjut tahap berikutnya." : "Kamu member FREE. Mulai dari Tahap 1, lalu lulus quiz untuk membuka tahap berikutnya.")), aku.admin ? h("a.btn.kecil", { href: "admin.html" }, "Buka halaman admin") : null),
    o ? h("a.catatan.berlampu", { href: "#membership" }, h("i", { "aria-hidden": "true" }), `Order ${o.order_id} menunggu verifikasi admin. Lihat detail`) : null,
    !o && bolehPerpanjang() ? h("a.catatan" + (aku.premium ? "" : ".merah"), { href: "#membership" }, aku.premium ? `Premium habis ${sisaHari(aku) <= 1 ? "dalam 24 jam" : sisaHari(aku) + " hari lagi"} (${tanggal(aku.premium_sampai)}). Perpanjang sekarang` : `Masa premium habis pada ${tanggal(aku.premium_sampai)}. Perpanjang sekarang`) : null,
    aku.premium && !aku.admin && ["tidak_ditemukan", "keluar_server", "sudah_dipakai"].includes(discord) ? h("a.catatan", { href: discord === "keluar_server" ? "#membership" : "#profil" }, roleDiscord()) : null,
    h("div.identitas", {}, kartuMember(), h("section.kartu.ringkas", {}, cincin(persen), h("dl", {}, [["Pelajaran selesai", n, " / " + v.length], ["Menit belajar", menit, ""], ["Hari beruntun", beruntun(), ""], ["Profil lengkap", lengkap, "%"]].map(([t, a, s]) => h("div", {}, h("dt", {}, t), h("dd", {}, hitungNaik(h("span"), a), s)))))),
    lanjut ? h("a.lanjutkan.sorot", { href: `modul.html?m=${lanjut.modul_id}&p=${lanjut.id}` }, h("span.putar", { "aria-hidden": "true" }), h("div", {}, h("small", {}, n ? "Lanjutkan belajar" : "Mulai dari sini"), h("b", {}, lanjut.judul), h("span.redup", {}, `${lanjut.modul.judul}, ${namaLevel(lanjut.modul.level)}, Tahap ${lanjut.modul.tahap}`)), h("span.btn.kecil", {}, n ? "Lanjut" : "Mulai"))
      : v.length ? h("div.lanjutkan", {}, h("div", {}, h("b", {}, aku.premium ? "Semua materi sudah selesai. Keren!" : "Semua materi FREE sudah selesai. Keren!"), h("span.redup", {}, aku.premium ? "Materi baru akan muncul di sini." : "Buka premium untuk lanjut ke materi berikutnya.")), aku.premium ? null : h("a.btn.kecil", { href: "#membership" }, "Lihat premium")) : null,
    h("div.dua-kartu", {},
      h("section.kartu", {}, h("h2", {}, "Pengumuman"), pengumuman.length ? h("ul.kabar", {}, pengumuman.map(p => h("li", {}, h("b", {}, p.judul), h("small", {}, tanggal(p.dibuat_pada)), h("div.tulisan", {}, tulisan(p.isi))))) : h("p.redup", {}, "Belum ada pengumuman.")),
      h("section.kartu", {}, h("h2", {}, "Event terdekat"), event.length ? h("ul.acara", {}, event.map(barisEvent)) : h("p.redup", {}, "Belum ada jadwal. Info acara juga dibagikan di Discord."))),
    aku.premium && !aku.admin ? h("a.lanjutkan.sorot", { href: "#bimbingan" }, ikon("obrolan", "ikon-besar"), h("div", {}, h("b", {}, "Butuh teman berpikir?"), h("span.redup", {}, "Minta sesi One on one kapan saja, atau usulkan topik untuk diskusi malam.")), h("span.btn.garis.kecil", {}, "Buka")) : null,
    pencapaian()];
}

/* ---------- Tab Modul saya ---------- */
function belajar() {
  const bagian = [["Sedang dipelajari", m => !m.lulus && jumlahSelesai(m) > 0], ["Belum dipelajari", m => !m.lulus && !jumlahSelesai(m)], ["Sudah selesai", m => m.lulus]];
  return [h("div.judul-panel", {}, h("div", {}, h("h1", {}, "Modul saya"), h("p.redup", {}, "Modul yang sudah dan belum kamu pelajari.")), h("a.btn.garis.kecil", { href: "modul.html" }, "Semua modul")),
    modul.length ? bagian.map(([t, cocok]) => { const d = modul.filter(cocok); return d.length ? h("section.kelompok", {}, h("div.judul-kartu", {}, h("h2", {}, t), h("span.redup", {}, d.length + " modul")), h("div.rak", {}, d.map(m => { const el = kartuModul(m, new Set(selesai.keys()), penghalang(m, modul)); $(".baris", el).append(lencana("biasa", namaLevel(m.level))); return el; }))) : null; }) : h("p.redup.hampa", {}, "Modul pertama sedang disiapkan.")];
}

/* ---------- Tab Membership ---------- */
const pesanAdmin = o => `Halo Admin CBN, saya ${aku.nama_lengkap || aku.nama_discord || "member CBN"}. Saya mau ${aku.status === "premium" ? "memperpanjang" : "mengaktifkan"} akses premium ${o.bulan || 1} bulan.\n\nOrder ID: ${o.order_id}\nNo. member: ${aku.nomor_member}\nDiscord: ${aku.nama_discord || "-"}\nEmail: ${aku.email}\nNominal: ${rupiah(o.total_bayar)}${o.kode_referral ? `\nKode referral: ${o.kode_referral}` : ""}\n\nMohon info cara pembayarannya. Terima kasih.`;

/* Role Member di Discord diberikan otomatis oleh Edge Function "discord" */
const roleDiscord = () => ({
  aktif: "Role Member di Discord sudah aktif.",
  tidak_ditemukan: `Username Discord "${aku.nama_discord}" belum ditemukan di server CBN. Gabung ke servernya dulu, atau betulkan username di Profil. Role Member masuk sendiri setelah itu.`,
  keluar_server: "Kamu sedang tidak ada di server Discord CBN. Gabung lagi, lalu role Member masuk sendiri dalam beberapa menit.",
  sudah_dipakai: "Username Discord ini sudah dipakai akun website lain. Betulkan di Profil atau hubungi admin."
})[discord] || "Role Member di Discord sedang diproses, biasanya kurang dari 5 menit.";

function kotakPremium() {
  const o = menunggu(), d = k.kontak;
  if (aku.premium && !bolehPerpanjang()) return h("section.kartu", { id: "premium" }, h("h2", {}, "Membership PREMIUM"), h("div.lampu.hijau", { role: "status" }, h("i", { "aria-hidden": "true" }), h("div", {}, h("b", {}, "Premium aktif"), h("span", {}, "Semua modul PREMIUM sudah terbuka."))), h("p.redup", {}, (aku.premium_sampai ? "Berlaku sampai " + tanggal(aku.premium_sampai) + ". " : "Berlaku tanpa batas waktu. ") + (aku.admin ? "" : roleDiscord())),
    h("div.baris", {}, h("a.btn", { href: "modul.html" }, "Mulai belajar"), aku.admin ? null : h("a.btn.garis", { href: "#bimbingan" }, "Minta One on one"), ["tidak_ditemukan", "sudah_dipakai"].includes(discord) ? h("a.btn.garis", { href: "#profil" }, "Betulkan username") : null, h("a.btn.garis", { href: amanUrl(d.discord_undangan), target: "_blank", rel: "noopener noreferrer" }, "Buka Discord")));
  if (o && !ubahKode) {
    const pesan = pesanAdmin(o);
    return h("section.kartu", { id: "premium" }, h("h2", {}, "Selesaikan lewat admin"),
      h("div.lampu", { role: "status" }, h("i", { "aria-hidden": "true" }), h("div", {}, h("b", {}, "Menunggu verifikasi admin"), h("span", {}, "Tidak perlu refresh. Warna kuning ini berubah hijau sendiri begitu admin memverifikasi."))),
      h("ol.langkah", {}, h("li.sudah", {}, "Order dibuat"), h("li.kini", {}, "Bayar lewat admin"), h("li", {}, "Premium aktif")),
      h("p.redup", {}, "Kirim pesan ini ke admin. Cara pembayaran diberikan langsung di chat, dan akses terbuka setelah admin memverifikasi."),
      h("dl.rincian", {}, h("div", {}, h("dt", {}, "Order ID"), h("dd", {}, o.order_id)), o.diskon ? h("div", {}, h("dt", {}, "Potongan referral"), h("dd", {}, rupiah(o.diskon))) : null, h("div.total", {}, h("dt", {}, `Nominal untuk ${o.bulan || 1} bulan`), h("dd", {}, rupiah(o.total_bayar)))),
      h("div.pilihan", {}, [d.wa_1, d.wa_2].filter(Boolean).map((n, i) => h("a.btn" + (i ? ".garis" : ""), { href: linkWa(n, pesan), target: "_blank", rel: "noopener noreferrer" }, "WhatsApp admin " + (i + 1))),
        h("button.btn.garis", { type: "button", onclick: () => salin(pesan) }, "Salin pesan untuk Discord")),
      h("p.petunjuk", {}, "Discord admin: ", h("button.tautan", { type: "button", onclick: () => salin(d.discord_admin) }, d.discord_admin)),
      h("div.baris.ujung", {}, h("button.tautan", { type: "button", onclick: () => { ubahKode = true; tampil(); } }, "Ganti paket atau kode referral"), h("a", { href: "guide.html#premium" }, "Lihat cara daftar premium")));
  }
  const kode = h("input", { id: "kode", maxlength: 40, autocomplete: "off", autocapitalize: "characters", value: o?.kode_referral || "" });
  const paket = paketPremium(k.harga, hargaTetap), mau = +(o?.bulan || new URLSearchParams(location.search).get("paket"));
  let pilih = paket.find(p => p.bulan === mau) || paket[0];
  const untuk = h("dt", {}, `Nominal untuk ${pilih.bulan} bulan`), total = h("dd", { "aria-live": "polite" }, rupiah(pilih.harga)), ket = h("p.petunjuk", { role: "status" }), salah = h("p.salah-teks", { role: "alert", hidden: true });
  let jamHitung, urut = 0;
  const hitung = async () => {
    const no = ++urut, isian = kode.value.trim();
    untuk.textContent = `Nominal untuk ${pilih.bulan} bulan`;
    if (!isian) { total.textContent = rupiah(pilih.harga); ket.textContent = ""; return; }
    try {
      const r = await ambil(db.rpc("cek_kode_referral", { p_kode: isian, p_bulan: pilih.bulan }));
      if (no !== urut) return;
      const tetap = pilih.tetap && r.berlaku && pilih.harga <= r.total;
      total.textContent = rupiah(Math.min(r.total, pilih.harga));
      ket.textContent = tetap ? "Harga lamamu sudah lebih murah, jadi kode ini tidak dipakai." : r.berlaku ? "Kode berlaku, potongan " + rupiah(r.harga - r.total) + "." : "Kode tidak ditemukan. Cek lagi atau kosongkan.";
    } catch (e) { if (no === urut) ket.textContent = e.message; }
  };
  kode.oninput = () => { clearTimeout(jamHitung); salah.hidden = true; jamHitung = setTimeout(hitung, 350); };
  if (kode.value) hitung();
  const pilihan = h("fieldset.paket-paket", {}, h("legend", {}, "Pilih paket"), paket.map(p => h("label", {}, h("input", { type: "radio", name: "paket", value: p.bulan, checked: p === pilih, onchange: () => { pilih = p; hitung(); } }),
    h("span", {}, h("b", {}, p.nama), p.tetap ? h("span.hemat", {}, "Harga tetapmu") : p.hemat ? h("span.hemat", {}, "Hemat " + rupiah(p.hemat)) : p.label ? h("span.hemat", {}, p.label) : null), h("span.harga-paket", {}, p.hemat ? h("s.coret", { "aria-label": "Harga normal " + rupiah(p.normal) }, rupiah(p.normal)) : null, h("b", {}, rupiah(p.harga))))));
  const tombol = h("button.btn.lebar", { type: "submit" }, "Ajukan premium");
  return h("section.kartu", { id: "premium" }, h("h2", {}, aku.status === "premium" ? "Perpanjang premium" : "Upgrade ke PREMIUM"),
    order[0]?.status === "ditolak" ? h("p.salah-teks", {}, "Order " + order[0].order_id + " ditolak admin. Hubungi admin atau ajukan lagi.") : null,
    h("ul.ceklis", {}, perBaris(k.isi_paket.premium).map(x => h("li", {}, x))),
    h("form", { onsubmit: e => { e.preventDefault(); clearTimeout(jamHitung); proses(tombol, "Membuat order...", async () => { await ambil(db.rpc("buat_order", { p_kode: kode.value.trim() || null, p_bulan: pilih.bulan })); ubahKode = false; await muat(); tampil(); $("#premium").scrollIntoView({ block: "center" }); }, salah); } },
      hargaTetap ? h("p.petunjuk", {}, "Harga lamamu tetap berlaku selama langgananmu tidak terputus lebih dari 7 hari.") : h("p.petunjuk", {}, k.isi_paket.catatan),
      paket.length > 1 ? pilihan : null, h("div", {}, h("label", { for: "kode" }, "Kode referral (opsional)"), kode, ket),
      h("dl.rincian", {}, h("div.total", {}, untuk, total)), salah, tombol, h("p.petunjuk", {}, "Baru pertama kali? ", h("a", { href: "guide.html#premium" }, "Lihat cara daftar premium, lengkap dengan gambar"))));
}
const STATUS_ORDER = { menunggu: "Menunggu", lunas: "Lunas", ditolak: "Ditolak", gratis: "Free" };
function membership() {
  return [h("div.judul-panel", {}, h("div", {}, h("h1", {}, "Membership"), h("p.redup", {}, "Status sekarang: " + statusku()[1] + (aku.premium && aku.premium_sampai ? ", berlaku sampai " + tanggal(aku.premium_sampai) : "")))), kotakPremium(),
    h("section.kartu", {}, h("h2", {}, "Riwayat order"), order.length ? h("ul.riwayat", {}, order.map(o => h("li", {}, h("div", {}, h("b", {}, o.order_id), h("small", {}, tanggal(o.tanggal))), h("span", {}, o.total_bayar === null ? "" : rupiah(o.total_bayar)), lencana(o.status === "lunas" ? "hijau" : o.status === "gratis" ? "biasa" : o.status, STATUS_ORDER[o.status])))) : h("p.redup", {}, "Belum ada order."))];
}

/* ---------- Tab Member ---------- */
async function daftarMember() {
  const semua = await ambil(db.rpc("lihat_daftar_member")), hasil = h("ul.orang-orang"), cari = h("input", { type: "search", placeholder: "Cari nama, kota, atau usaha", "aria-label": "Cari member" });
  let minat = "";
  const gambar = () => {
    const q = cari.value.trim().toLowerCase(), c = semua.filter(m => (!minat || m.minat.includes(minat)) && (!q || [m.nama_discord, m.kota, m.usaha, m.bio].join(" ").toLowerCase().includes(q)));
    hasil.replaceChildren(...c.map(m => h("li.kartu.sorot", {}, h("div.orang", {}, avatar(m.nama_discord, urlFoto(m.foto)), h("div", {}, h("b", {}, m.nama_discord), h("small", {}, [m.nomor_member, m.kota].filter(Boolean).join(", ")))), m.usaha ? h("p.usaha", {}, m.usaha) : null, m.bio ? h("p.redup", {}, m.bio) : null,
      h("div.baris", {}, m.status === "free" ? null : lencana(m.status, m.status.toUpperCase()), m.minat ? lencana("biasa", m.minat) : null, m.instagram ? h("a", { href: "https://instagram.com/" + encodeURIComponent(m.instagram), target: "_blank", rel: "noopener noreferrer" }, "@" + m.instagram) : null, h("button.tautan", { type: "button", onclick: () => salin(m.nama_discord) }, "Salin Discord")))));
    if (!c.length) hasil.replaceChildren(h("li.hampa.redup", {}, semua.length ? "Tidak ada yang cocok." : "Belum ada member yang tampil. Jadilah yang pertama lewat tab Profil."));
  };
  const pil = h("div.pil", { role: "group", "aria-label": "Saring minat" }, [["", "Semua"], ...lapak.map(l => [l.nama, l.nama])].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(v === minat), onclick: e => { minat = v; pil.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); gambar(); } }, t)));
  cari.oninput = gambar; gambar();
  return [h("div.judul-panel", {}, h("div", {}, h("h1", {}, "Member"), h("p.redup", {}, "Cari teman diskusi atau partner usaha. Hanya member yang setuju tampil yang muncul di sini.")), aku.tampil_di_daftar ? null : h("a.btn.garis.kecil", { href: "#profil" }, "Tampilkan profilku")), h("div.saring", {}, pil, cari), hasil];
}

/* ---------- Tab Profil ---------- */
function profil() {
  const tombol = h("button.btn", { type: "submit" }, "Simpan profil"), salah = h("p.salah-teks", { role: "alert", hidden: true });
  const kolom = (id, label, el, petunjuk) => { el.id = el.name = id; if (el.tagName !== "SELECT") el.value = aku[id]; return h("div", {}, h("label", { for: id }, label), el, petunjuk ? h("p.petunjuk", {}, petunjuk) : null); };
  const minat = h("select", {}, [["", "Pilih minat"], ...new Set([...lapak.map(l => l.nama), "Bisnis & Trading", aku.minat].filter(Boolean))].map(x => [x].flat()).map(([v, t]) => h("option", { value: v }, t || v)));
  minat.value = aku.minat;
  const setuju = h("input", { type: "checkbox", checked: aku.tampil_di_daftar });
  const file = h("input", { type: "file", accept: "image/*", id: "foto" }), lihat = h("div.foto-profil", {}, avatar(nama(), urlFoto(aku.foto))), status = h("p.petunjuk", { role: "status" }, "Dipotong persegi otomatis.");
  const gantiFoto = async jalur => {
    const lama = aku.foto;
    await ambil(db.from("data_member").update({ foto: jalur }).eq("id", aku.id));
    if (lama) await db.storage.from("avatar").remove([lama]);
    aku = await saya(true); // isian lain yang belum disimpan dibiarkan
    lihat.replaceChildren(avatar(nama(), urlFoto(aku.foto))); buang.hidden = !aku.foto;
  };
  file.onchange = async () => {
    if (!file.files[0]) return;
    status.textContent = "Mengunggah...";
    try {
      const { blob, nama: n } = await kecilkan(file.files[0], 400, true), jalur = aku.id + "/" + n;
      await ambil(db.storage.from("avatar").upload(jalur, blob, { contentType: blob.type, cacheControl: "31536000" }));
      await gantiFoto(jalur); status.textContent = ""; toast("Foto profil diganti");
    } catch (e) { status.textContent = e.message; }
    file.value = "";
  };
  const buang = h("button.tautan", { type: "button", hidden: !aku.foto, onclick: () => proses(buang, "Menghapus...", () => gantiFoto("")) }, "Hapus foto");
  const form = h("form.kartu", { onsubmit: e => { e.preventDefault(); proses(tombol, "Menyimpan...", async () => {
    const d = Object.fromEntries([...new FormData(form)].map(([a, b]) => [a, b.trim()]));
    d.instagram = d.instagram.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "");
    if (d.nama_discord !== aku.nama_discord) d.nama_discord = usernameDiscord(d.nama_discord);
    if (!aku.admin && !nomorBenar(d.no_whatsapp)) throw new Error("Nomor WhatsApp belum benar. Contoh: 081234567890");
    d.tampil_di_daftar = setuju.checked;
    await ambil(db.from("data_member").update(d).eq("id", aku.id));
    aku = await saya(true); tampil(); toast("Profil tersimpan");
  }, salah); } },
    h("div.dua", {}, h("div.kolom-discord", {}, kolom("nama_discord", "Username Discord", h("input", { maxlength: 60, required: true, autocapitalize: "none" }), "Salin persis dari Discord."), caraDiscord()), kolom("nama_lengkap", "Nama lengkap", h("input", { maxlength: 80, autocomplete: "name" }))),
    h("div.dua", {}, kolom("no_whatsapp", "Nomor WhatsApp", h("input", { type: "tel", maxlength: 30, autocomplete: "tel", required: true }), "Wajib. Hanya dilihat admin."), kolom("kota", "Kota", h("input", { maxlength: 60 }))),
    h("div.dua", {}, kolom("minat", "Minat", minat), kolom("usaha", "Usaha atau kegiatan", h("input", { maxlength: 80, placeholder: "contoh: PT Software House" }))),
    kolom("instagram", "Instagram (opsional)", h("input", { maxlength: 80, placeholder: "username", autocapitalize: "none" })),
    kolom("bio", "Tentang kamu", h("textarea", { maxlength: 300, placeholder: "Sedang membangun apa? Mau belajar apa?" })),
    h("label.centang", {}, setuju, "Tampilkan profilku di daftar Member. Email dan nomor WhatsApp tetap tersembunyi."), salah, h("div.baris", {}, tombol));
  return [h("div.judul-panel", {}, h("div", {}, h("h1", {}, "Profil"), h("p.redup", {}, `${kelengkapan()}% lengkap. Email: ${aku.email}`))),
    h("section.kartu.foto-baris", {}, lihat, h("div", {}, h("label", { for: "foto" }, "Foto profil"), file, h("div.baris", {}, status, buang))), form];
}

/* ---------- Tab One on one: minta sesi dan usulkan topik malam ---------- */
const STATUS_MINTA = { menunggu: ["menunggu", "Menunggu jawaban"], dijadwalkan: ["hijau", "Dijadwalkan"], selesai: ["biasa", "Selesai"], ditolak: ["ditolak", "Belum bisa"] };
function bimbingan() {
  const kepalaTab = h("div.judul-panel", {}, h("div", {}, h("h1", {}, "One on one"), h("p.redup", {}, "Minta sesi berdua, atau usulkan topik untuk diskusi malam.")));
  if (!aku.premium) return [kepalaTab, h("section.kartu.kunci-premium", {}, ikon("kunci", "ikon-besar"), h("h2", {}, "Khusus member PREMIUM"), h("p.redup", {}, k.konsultasi.isi), h("ul.ceklis", {}, k.benefit.map(b => h("li", {}, b.judul))), h("a.btn", { href: "#membership" }, "Lihat paket PREMIUM"))];
  const formulir = (jenis, isian, setuju, teksTombol) => {
    const salah = h("p.salah-teks", { role: "alert", hidden: true }), tombol = h("button.btn.lebar", { type: "submit" }, teksTombol);
    return h("form", { onsubmit: e => { e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)); proses(tombol, "Mengirim...", async () => {
      await ambil(db.rpc("buat_permintaan", { p_jenis: jenis, p_topik: d.topik, p_keterangan: d.keterangan || "", p_waktu: d.waktu || "", p_setuju: !!d.setuju }));
      await muat(); await tampil(); toast(jenis === "bimbingan" ? "Permintaan terkirim. Admin akan mengabari jadwalnya." : "Usulan topik terkirim"); $("#riwayat-minta")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, salah); } }, isian, setuju, salah, tombol);
  };
  const isian = (id, label, el, ket) => { el.id = id; return h("div", {}, h("label", { for: id }, label), el, ket ? h("p.petunjuk", {}, ket) : null); };
  return [kepalaTab, h("div.dua-form", {},
    h("section.kartu", {}, ikon("obrolan", "ikon-besar"), h("h2", {}, "Minta sesi One on one"), h("p.redup", {}, "Bisa diminta kapan saja. Waktunya disepakati bersama."), formulir("bimbingan", [
      isian("bk-topik", "Apa yang ingin kamu bahas?", h("input", { name: "topik", required: true, minlength: 5, maxlength: 200, placeholder: "contoh: Harga jual kopi susu saya terlalu murah?" })),
      isian("bk-ket", "Ceritakan kondisinya (opsional)", h("textarea", { name: "keterangan", maxlength: 1000, placeholder: "Usahanya apa, sudah jalan berapa lama, kendalanya di mana" })),
      isian("bk-waktu", "Kapan kamu bisa?", h("input", { name: "waktu", required: true, maxlength: 160, placeholder: "contoh: Selasa atau Kamis, setelah jam 7 malam" })),
      h("div.posisi", {}, h("b", {}, "Ini konsultasi, bukan mentoring"), h("span.redup", {}, "Kami membantu kamu melihat pilihan. Semua tindakan dan keputusan tetap di tanganmu, tanpa paksaan atau tekanan."))],
      h("label.centang.setuju", {}, h("input", { type: "checkbox", name: "setuju", required: true }), h("span", {}, "Aku paham, keputusan akhir ada di tanganku.")), "Kirim permintaan")),
    h("div.tumpuk", {}, h("section.kartu", {}, ikon("malam", "ikon-besar"), h("h2", {}, "Usul topik diskusi malam"), h("p.redup", {}, "Mau membahas apa malam ini atau besok?"), formulir("topik", [
      isian("tp-topik", "Topiknya", h("input", { name: "topik", required: true, minlength: 5, maxlength: 200, placeholder: "contoh: Cara mencari supplier pertama" })),
      isian("tp-ket", "Yang ingin kamu tahu (opsional)", h("textarea", { name: "keterangan", maxlength: 1000 }))], null, "Kirim usulan")),
      h("section.kartu", {}, h("h2", {}, "Diskusi terdekat"), event.length ? h("ul.acara", {}, event.map(barisEvent)) : h("p.redup", {}, "Jadwal berikutnya diumumkan di sini dan di Discord.")))),
    h("section.kartu", { id: "riwayat-minta" }, h("h2", {}, "Permintaanku"), permintaan.length ? h("ul.permintaan", {}, permintaan.map(p => {
      const [j, t] = STATUS_MINTA[p.status], batal = p.status === "menunggu" ? h("button.tautan", { type: "button", onclick: () => proses(batal, "Membatalkan...", async () => { await ambil(db.from("permintaan_member").delete().eq("id", p.id)); await muat(); await tampil(); toast("Permintaan dibatalkan"); }) }, "Batalkan") : null;
      return h("li", {}, h("div", {}, h("b", {}, p.topik), h("small.redup", {}, " " + (p.jenis === "bimbingan" ? "One on one" : "Topik malam") + ", " + tanggal(p.dibuat_pada))), lencana(j, t), p.jadwal && p.status === "dijadwalkan" ? h("p", {}, h("b", {}, jam(p.jadwal))) : null, p.balasan ? h("p.balasan", {}, "Admin: " + p.balasan) : null, batal);
    })) : h("p.redup", {}, "Belum ada permintaan."))];
}

/* ---------- Kerangka ---------- */
const TAB = { dashboard: ["Dashboard", dashboard], belajar: ["Modul saya", belajar], bimbingan: ["One on one", bimbingan], membership: ["Membership", membership], member: ["Member", daftarMember], profil: ["Profil", profil] };
const samping = h("nav.samping", { "aria-label": "Menu dashboard" });
let noTampil = 0;
const tabKini = () => { const t = location.hash.slice(1); return t === "premium" ? "membership" : t === "premium-ku" ? "bimbingan" : TAB[t] ? t : "dashboard"; };
async function tampil() {
  const no = ++noTampil, kini = tabKini();
  samping.replaceChildren(...Object.entries(TAB).map(([a, [t]]) => h("a", { href: "#" + a, "aria-current": a === kini ? "page" : null }, t)), h("button.keluar", { type: "button", onclick: keluar }, "Log out"));
  samping.scrollLeft = $("[aria-current]", samping).offsetLeft - 20;
  let anak;
  try { anak = await TAB[kini][1](); } catch (e) { anak = [h("p.salah-teks", {}, e.message)]; }
  if (no !== noTampil) return;
  isi.replaceChildren(...anak.flat().filter(Boolean));
  munculkan(isi);
}

(async () => {
  if (!await wajibMasuk(utama)) return;
  try { await Promise.all([muat(), kontenSiap]); } catch (e) { utama.replaceChildren(h("div.in.halaman", {}, h("p.salah-teks", {}, e.message))); return; }
  /* Akun lama yang belum punya nomor WhatsApp diarahkan mengisinya dulu */
  if (aku.tanpaNomor) return mintaNomor(utama, aku, () => location.reload());
  utama.replaceChildren(h("div.in.ruang-admin", {}, samping, isi));
  tampil();
  addEventListener("hashchange", () => { ubahKode = false; transisi(tampil); scrollTo({ top: 0, behavior: "instant" }); });
  /* Selama order menunggu, status dicek sendiri tiap 10 detik dan saat member kembali dari WhatsApp */
  let mengecek = false;
  const pantau = async () => {
    const o = menunggu();
    if (mengecek || document.hidden || !o || ubahKode || tabKini() === "profil") return;
    mengecek = true;
    try {
      const kini = await ambil(db.from("order_bti").select("status").eq("order_id", o.order_id).maybeSingle());
      if (kini?.status !== "menunggu") { await muat(true); tampil(); toast(aku.premium ? "Premium sudah aktif" : "Status order berubah", !aku.premium); }
    } catch {} finally { mengecek = false; }
  };
  setInterval(pantau, 10000);
  document.addEventListener("visibilitychange", pantau);
})();

// Halaman pengelola. Semua izin tetap diperiksa oleh database (RLS), bukan oleh file ini.
import { db, ambil, ambilSemua, konten } from "./db.js";
import { MAKS_MB, NAMA_JENIS, TERIMA, jenisFile, ukuranFile, tolakFile, ikonFile } from "./materi.js";
import { KONTEN_AWAL } from "./konten-awal.js";
import { PILIHAN_GAMBAR } from "./premium.js";
import { kunciDua, butuhKode, mintaKode, kolomKode, cekKode } from "./keamanan.js";
import { $, h, ikon, PILIHAN_IKON, usernameDiscord, caraDiscord, salin, namaLevel, rupiah, tanggal, jam, linkWa, amanUrl, toast, proses, tulisan, video, lencana, lencanaAkses, aksesModul, avatar, urlFoto, kecilkan, sisaHari, kepala, kosong, wajibMasuk } from "./ui.js";

const utama = $("#utama");
const isi = h("div.panel");
let aku, isiWeb, lapak = [], belumSimpan = false, noTampil = 0;
kepala("admin.html");
const kontenSiap = konten(k => { isiWeb = k; });

/* ---------- Alat bantu ---------- */
const STATUS = { premium: "Premium", segera: "Segera habis", menunggu: "Menunggu", free: "Free", kedaluwarsa: "Kedaluwarsa", admin: "Admin", lunas: "Lunas", ditolak: "Ditolak", gratis: "Free" };
const cap = s => lencana({ free: "biasa", gratis: "biasa", lunas: "hijau", segera: "menunggu" }[s] || s, STATUS[s]);
const tombol = (teks, kerja, kelas = "garis.kecil") => { const b = h("button.btn." + kelas, { type: "button", onclick: () => proses(b, "Sebentar...", kerja) }, teks); return b; };
const nomorWa = t => /^[+\d][\d\s-]{7,}$/.test(t || "") ? t : "";
const wa = (no, pesan, teks) => nomorWa(no) ? h("a.btn.garis.kecil", { href: linkWa(no, pesan), target: "_blank", rel: "noopener noreferrer" }, teks || "WhatsApp") : null;
const akhirHari = v => v ? new Date(v + "T23:59:59").toISOString() : null;
const tglInput = t => t ? new Date(new Date(t) - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : "";
/* Premium 1 bulan atau sesuai paket. Kalau masih aktif, ditambah dari sisa masanya. */
const sebulanLagi = (m, n = 1) => { const d = new Date(Math.max(Date.now(), m?.status === "premium" && m.premium_sampai ? new Date(m.premium_sampai) : 0)), tgl = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== tgl) d.setDate(0); return tglInput(d); };
const judul = (teks, ket, ...aksi) => h("div.judul-panel", {}, h("div", {}, h("h1", {}, teks), ket ? h("p.redup", {}, ket) : null), h("div.baris", {}, aksi));

function tabel(kolom, baris, saatKosong) {
  if (!baris.length) return h("p.redup.hampa", {}, saatKosong);
  return h("table", {}, h("thead", {}, h("tr", {}, kolom.map(k => h("th", { scope: "col" }, k)))),
    h("tbody", {}, baris.map(b => h("tr" + (b.kelas ? "." + b.kelas : ""), {}, b.map((s, i) => h("td", { "data-l": kolom[i] }, s ?? "-"))))));
}
function pil(pilihan, saat) {
  let nilai = pilihan[0][0];
  const el = h("div.pil", { role: "group", "aria-label": "Saring" }, pilihan.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(v === nilai), onclick: e => {
    nilai = v; el.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); saat(v);
  } }, t)));
  return el;
}

/* Dialog berisi formulir. kerja() dijalankan saat Simpan, dialog menutup jika berhasil. */
function dialog(teks, badan, tulisanSimpan, kerja, kelasSimpan = "") {
  const salah = h("p.salah-teks", { role: "alert", hidden: true }), kirim = h("button.btn" + kelasSimpan, { type: "submit" }, tulisanSimpan);
  const d = h("dialog", { "aria-label": teks }, h("button.tutup", { type: "button", "aria-label": "Tutup", onclick: () => d.close() }, "×"), h("h2", {}, teks),
    h("form", { onsubmit: e => { e.preventDefault(); proses(kirim, "Menyimpan...", async () => { await kerja(); d.close(); }, salah); } }, badan, salah, h("div.baris", {}, kirim, h("button.btn.garis", { type: "button", onclick: () => d.close() }, "Batal"))));
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
  return d;
}
const yakin = (teks, ket, tulisanAksi, kerja) => dialog(teks, h("p", {}, ket), tulisanAksi, kerja, ".garis.bahaya");

let noKolom = 0;
function kolom(label, el, petunjuk) {
  el.id = "k" + ++noKolom;
  if (petunjuk) el.setAttribute("aria-describedby", el.id + "p");
  return h("div", {}, h("label", { for: el.id }, label), el, petunjuk ? h("p.petunjuk", { id: el.id + "p" }, petunjuk) : null);
}
const pilih = (nilai, pilihan) => { const s = h("select", {}, pilihan.map(([v, t]) => h("option", { value: v }, t))); s.value = nilai; return s; };
const centang = (label, nilai) => { const i = h("input", { type: "checkbox", checked: nilai }); return { i, el: h("label.centang", {}, i, label) }; };

/* Unggah gambar: diperkecil dulu supaya web tetap ringan */
async function unggahGambar(file) {
  const { blob, nama } = await kecilkan(file, 1600);
  await ambil(db.storage.from("situs").upload(nama, blob, { contentType: blob.type, cacheControl: "31536000" }));
  return db.storage.from("situs").getPublicUrl(nama).data.publicUrl;
}
function kolomGambar(label, nilai, saat) {
  const lihat = h("div.lihat-gambar"), file = h("input", { type: "file", accept: "image/*" });
  const buang = h("button.tautan", { type: "button", onclick: () => atur("") }, "Hapus gambar");
  const atur = v => { nilai = v; lihat.replaceChildren(amanUrl(v) ? h("img", { src: v, alt: "" }) : "Belum ada gambar"); buang.hidden = !v; saat?.(v); };
  const status = h("span.petunjuk", { role: "status" });
  file.onchange = async () => {
    if (!file.files[0]) return;
    status.textContent = "Mengunggah...";
    try { atur(await unggahGambar(file.files[0])); status.textContent = "Terunggah. Jangan lupa Simpan."; } catch (e) { status.textContent = e.message; }
    file.value = "";
  };
  const el = kolom(label, file);
  el.append(lihat, h("div.baris", {}, buang, status));
  const awal = saat; saat = null; atur(nilai || ""); saat = awal;
  return { el, nilai: () => nilai };
}

/* Unduh data sebagai file CSV yang bisa dibuka di Excel atau Google Sheet */
function unduhCsv(nama, kolom, baris) {
  const sel = v => { let t = String(v ?? ""); if (/^[=+\-@\t]/.test(t) && !/^\+?\d[\d\s-]*$/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const url = URL.createObjectURL(new Blob(["\uFEFF" + [kolom, ...baris].map(b => b.map(sel).join(",")).join("\r\n")], { type: "text/csv" }));
  h("a", { href: url, download: `${nama}-${tglInput(new Date())}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------- Ringkasan ---------- */
async function ringkasan() {
  const [m, o, v, p] = await Promise.all([semuaMember(), semuaOrder(), ambil(db.from("data_video").select("id,judul,nama_modul,akses,link_video,tulisan,daftar_file")), ambilSemua(() => db.from("progres_belajar").select("video_id").order("member_id").order("video_id"))]);
  const jml = s => m.filter(x => x.keadaan === s).length, lunas = o.filter(x => x.status === "lunas"), tunggu = o.filter(x => x.status === "menunggu"), kosongNominal = lunas.filter(x => x.total_bayar === null).length;
  const bulan = [5, 4, 3, 2, 1, 0].map(i => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return [d.toLocaleDateString("id-ID", { month: "short" }), o.filter(x => x.tanggal && new Date(x.tanggal).getMonth() === d.getMonth() && new Date(x.tanggal).getFullYear() === d.getFullYear()).length]; }), maks = Math.max(1, ...bulan.map(b => b[1]));
  const hitung = new Map(); p.forEach(x => hitung.set(x.video_id, (hitung.get(x.video_id) || 0) + 1));
  const populer = v.filter(x => hitung.has(x.id)).sort((a, b) => hitung.get(b.id) - hitung.get(a.id)).slice(0, 5);
  const cocok = m.filter(x => x.lama), kosongMateri = v.filter(x => !isiMateri(x).length).length;
  return [judul("Ringkasan"),
    h("dl.angka", {}, [["Akun website", m.length], ["Premium aktif", jml("premium") + jml("segera")], ["Order menunggu", tunggu.length], ["Order lunas", lunas.length], ["Total pembayaran", rupiah(lunas.reduce((a, x) => a + (x.total_bayar || 0), 0))], ["Perlu perpanjang", m.filter(perluDiingatkan).length]].map(([t, n]) => h("div", {}, h("dt", {}, t), h("dd", {}, n)))),
    kosongNominal ? h("p.petunjuk", {}, `${kosongNominal} order lunas belum ada nominalnya, jadi belum ikut dihitung. Lengkapi lewat tab Order BTI.`) : null,
    h("h2", {}, "Perlu dicek"), tabelOrder(tunggu, m, "Tidak ada order yang menunggu."),
    h("h2", {}, "Masa premium"), tabelMasa(m.filter(perluDiingatkan)),
    cocok.length ? h("p.catatan", {}, `${cocok.length} akun cocok dengan orang yang dulu sudah bayar. `, h("a", { href: "#member" }, "Hubungkan di tab Member")) : null,
    kosongMateri ? h("p.catatan", {}, `${kosongMateri} materi belum ada isinya. `, h("a", { href: "#modul" }, "Isi sekarang")) : null,
    h("div.dua-kartu", {},
      h("section.kartu", {}, h("h2", {}, "Pendaftar per bulan"), h("ul.batang", {}, bulan.map(([t, n]) => h("li", {}, h("b", {}, n), h("i", { style: `height:${Math.round(n / maks * 110) + 3}px` }), h("span", {}, t))))),
      h("section.kartu", {}, h("h2", {}, "Paling banyak diselesaikan"), populer.length ? h("ol.populer", {}, populer.map(x => h("li", {}, h("div", {}, x.judul, h("small", {}, x.nama_modul)), h("b", {}, hitung.get(x.id) + " member")))) : h("p.redup", {}, "Muncul setelah member mulai belajar.")))];
}

/* ---------- Member ---------- */
/* 0812..., 62812..., +62 812-... dianggap nomor yang sama */
const perluDiingatkan = m => m.peran !== "admin" && (m.keadaan === "segera" || (sisaHari(m) !== null && sisaHari(m) <= 0 && sisaHari(m) > -14));
const teksSisa = m => { const s = sisaHari(m); return s === null ? null : s > 1 ? `${s} hari lagi` : s === 1 ? "Kurang dari 1 hari" : s > -1 ? "Habis hari ini" : `Lewat ${-s} hari`; };
const warnaMasa = m => m.peran === "admin" ? "" : m.keadaan === "segera" ? "baris-kuning" : sisaHari(m) !== null && sisaHari(m) <= 0 ? "baris-merah" : "";
const pesanMasa = m => `Halo ${m.nama_discord}, ini admin CBN. Masa premium kamu ${sisaHari(m) > 0 ? "akan habis" : "sudah habis"} pada ${tanggal(m.premium_sampai)}. Kalau mau lanjut, buka ${new URL("akun.html#membership", location.href).href} lalu klik Ajukan premium. Terima kasih!`;
function tabelMasa(d) {
  return tabel(["Member", "Berlaku sampai", "Sisa", ""], d.sort((a, b) => a.premium_sampai < b.premium_sampai ? -1 : 1).map(m => Object.assign([h("div", {}, h("b", {}, m.nama_discord || m.email), h("small", {}, m.no_whatsapp || m.email)), tanggal(m.premium_sampai), lencana(sisaHari(m) > 0 ? "menunggu" : "kedaluwarsa", teksSisa(m)),
    h("div.baris", {}, wa(m.no_whatsapp, pesanMasa(m), "Ingatkan"), tombol("Atur", () => aturMember(m)))], { kelas: warnaMasa(m) })), "Tidak ada premium yang segera habis.");
}
const rapiNama = t => (t || "").trim().toLowerCase().replace(/^@/, "").replace(/#\d{4}$/, "");
const kunciNomor = t => /@/.test(t || "") ? "" : (t || "").replace(/\D/g, "").replace(/^(62|0)+/, "");
const ROLE = { aktif: "Role Discord aktif", proses: "Role Discord diproses", tidak_ditemukan: "Username tidak ada di Discord", keluar_server: "Tidak ada di server Discord", sudah_dipakai: "Discord dipakai akun lain" };
async function semuaMember() {
  const [m, o, r] = await Promise.all([ambilSemua(() => db.from("data_member").select("*").order("bergabung_pada", { ascending: false }).order("id")), semuaOrder(), db.from("data_discord").select("member_id,keadaan").limit(1000)]);
  const role = new Map((r.data || []).map(x => [x.member_id, ROLE[x.keadaan]]));
  const lama = o.filter(x => !x.member_id && x.status === "lunas"), tunggu = new Set(o.filter(x => x.status === "menunggu").map(x => x.member_id));
  return m.map(x => {
    const aktif = x.status === "premium" && (!x.premium_sampai || new Date(x.premium_sampai) > new Date()), nomor = kunciNomor(x.no_whatsapp);
    return { ...x, role: aktif && x.peran !== "admin" ? role.get(x.id) || ROLE.proses : null, keadaan: x.peran === "admin" ? "admin" : aktif ? sisaHari(x) !== null && sisaHari(x) <= 7 ? "segera" : "premium" : tunggu.has(x.id) ? "menunggu" : x.status === "premium" ? "kedaluwarsa" : "free",
      lama: aktif || x.peran === "admin" ? null : lama.find(l => (x.email && l.kontak.toLowerCase() === x.email.toLowerCase()) || (nomor && kunciNomor(l.kontak) === nomor) || (x.nama_discord && rapiNama(l.nama_discord) === rapiNama(x.nama_discord))) };
  });
}
async function member() {
  const [semua, video, progres] = await Promise.all([semuaMember(), ambil(db.rpc("lihat_daftar_video")), ambilSemua(() => db.from("progres_belajar").select("member_id").order("member_id").order("video_id"))]);
  semua.sort((a, b) => !!warnaMasa(b) - !!warnaMasa(a)); // yang perlu diingatkan di atas
  const selesai = new Map(); progres.forEach(p => selesai.set(p.member_id, (selesai.get(p.member_id) || 0) + 1));
  const hasil = h("div"), cari = h("input", { type: "search", placeholder: "Cari nama, email, nomor, atau kota", "aria-label": "Cari member" });
  let status = "", batas = 50;
  const cocok = () => { const q = cari.value.trim().toLowerCase(); return semua.filter(m => (!status || m.keadaan === status) && (!q || [m.nomor_member, m.nama_discord, m.nama_lengkap, m.email, m.no_whatsapp, m.kota, m.usaha].join(" ").toLowerCase().includes(q))); };
  const gambar = () => {
    const c = cocok();
    hasil.replaceChildren(tabel(["Member", "Kontak", "Status", "Belajar", ""], c.slice(0, batas).map(m => Object.assign([
      h("div.orang", {}, avatar(m.nama_discord, urlFoto(m.foto)), h("div", {}, h("b", {}, m.nama_discord || "(tanpa nama)"), h("small", {}, m.nomor_member + ", " + tanggal(m.bergabung_pada)), h("button.tautan.ganti-nama", { type: "button", "aria-label": "Ganti nama " + (m.nama_discord || m.email), onclick: () => gantiNama(m) }, "Ganti nama"))), h("div", {}, m.email, h("small", {}, m.no_whatsapp || "-")),
      h("div", {}, cap(m.keadaan), m.status === "premium" && m.premium_sampai ? h("small", {}, `s.d. ${tanggal(m.premium_sampai)}, ${teksSisa(m).toLowerCase()}`) : null, m.role ? h("small", {}, m.role) : null, m.lama ? h("small", {}, "Dulu sudah bayar") : null),
      `${selesai.get(m.id) || 0} dari ${video.length}`,
      h("div.baris", {}, m.lama ? tombol("Hubungkan", () => hubungkan(m), "kecil") : null, warnaMasa(m) ? wa(m.no_whatsapp, pesanMasa(m), "Ingatkan") : null, tombol("Atur", () => aturMember(m)), m.peran === "admin" ? null : tombol("Hapus", () => hapusMember(m), "garis.kecil.bahaya"))], { kelas: warnaMasa(m) })), semua.length ? "Tidak ada yang cocok." : "Belum ada akun."),
      c.length > batas ? h("div.lagi", {}, h("button.btn.garis.kecil", { type: "button", onclick: () => { batas += 100; gambar(); } }, `Tampilkan lagi (${c.length - batas})`)) : "");
  };
  cari.oninput = () => { batas = 50; gambar(); };
  gambar();
  const n = s => semua.filter(m => m.keadaan === s).length;
  const unduh = () => unduhCsv("data-member-bti", ["No. member", "Discord", "Nama lengkap", "Email", "WhatsApp", "Status", "Premium sampai", "Kota", "Minat", "Usaha", "Bergabung"], cocok().map(m => [m.nomor_member, m.nama_discord, m.nama_lengkap, m.email, m.no_whatsapp, STATUS[m.keadaan], m.premium_sampai ? tanggal(m.premium_sampai) : "", m.kota, m.minat, m.usaha, tanggal(m.bergabung_pada)]));
  return [judul("Data member", "Satu baris satu orang: akun yang sudah Sign up. Catatan bayarnya ada di Order BTI.", tombol("Unduh CSV", unduh)), h("div.saring", {}, pil([["", `Semua ${semua.length}`], ...["premium", "segera", "kedaluwarsa", "menunggu", "free", "admin"].map(s => [s, `${STATUS[s]} ${n(s)}`])], v => { status = v; batas = 50; gambar(); }), cari), hasil];
}
function hubungkan(m) {
  const o = m.lama, s = h("input", { type: "date", required: true, min: tglInput(new Date()), value: sebulanLagi() });
  dialog("Hubungkan order lama?", [h("p", {}, `Order ${o.order_id} atas nama ${o.nama_discord || "-"} (${o.kontak}) sudah lunas dan cocok dengan akun ${m.nama_discord || m.email}. Pastikan orangnya sama. Setelah ini akunnya langsung PREMIUM.`), kolom("Berlaku sampai", s, "Terisi 1 bulan dari hari ini. Bisa diubah.")], "Hubungkan, jadikan PREMIUM", async () => {
    await ambil(db.rpc("admin_hubungkan_order", { p_order: o.order_id, p_member: m.id, p_sampai: akhirHari(s.value) })); toast("Akun sudah PREMIUM"); tampil();
  });
}
function pilihMasa(status, sampai) {
  const t = pilih(status, [["free", "FREE"], ["premium", "PREMIUM"]]), s = h("input", { type: "date", value: tglInput(sampai) });
  const masa = kolom("Berlaku sampai", s, "Biasanya 1 bulan. Kosongkan hanya jika tanpa batas waktu.");
  t.onchange = () => { masa.hidden = t.value !== "premium"; if (status === "free" && !s.value) s.value = sebulanLagi(); };
  t.onchange();
  return { t, s, masa };
}
/* Member salah menulis nama: dibetulkan admin, nama di ordernya ikut berubah */
function gantiNama(m) {
  const n = h("input", { required: true, maxlength: 60, value: m.nama_discord, autocapitalize: "none", spellcheck: "false", placeholder: "contoh: namamu_123" });
  dialog("Ganti nama Discord", [h("p.petunjuk", {}, [m.nomor_member, m.email, m.no_whatsapp].filter(Boolean).join(", ")), kolom("Username Discord yang benar", n, "Nama di ordernya ikut berubah. Email dan password-nya tetap sama."), caraDiscord()], "Simpan nama", async () => {
    await ambil(db.rpc("admin_ganti_nama", { p_member: m.id, p_nama: usernameDiscord(n.value) }));
    toast("Nama sudah diganti"); tampil();
  });
  n.select();
}
function hapusMember(m) {
  dialog("Hapus " + (m.nama_discord || m.email) + "?", [h("p", {}, [m.nomor_member, m.email, m.no_whatsapp].filter(Boolean).join(", ")),
    ["premium", "segera"].includes(m.keadaan) ? h("p.catatan", {}, "Member ini masih PREMIUM" + (m.premium_sampai ? " sampai " + tanggal(m.premium_sampai) : "") + ".") : null,
    h("p", {}, "Akun, progres belajar, dan nilai quiz-nya hilang dan tidak bisa dikembalikan. Catatan bayarnya tetap ada di Order BTI, dan order yang masih menunggu otomatis ditolak.")], "Hapus member", async () => {
    if (m.foto) await db.storage.from("avatar").remove([m.foto]);
    await ambil(db.rpc("admin_hapus_member", { p_member: m.id }));
    toast("Member sudah dihapus"); tampil();
  }, ".garis.bahaya");
}
function aturMember(m) {
  const p = pilihMasa(m.status, m.premium_sampai), peran = pilih(m.peran, [["member", "Member"], ["admin", "Admin (akses penuh)"]]);
  const info = [["No. member", m.nomor_member], ["Nama lengkap", m.nama_lengkap], ["Kota", m.kota], ["Minat", m.minat], ["Usaha", m.usaha], ["Tentang", m.bio]].filter(x => x[1]);
  dialog(m.nama_discord || m.email, [h("dl.rincian", {}, info.map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b)))), h("button.tautan", { type: "button", onclick: e => { e.target.closest("dialog").close(); gantiNama(m); } }, "Ganti nama Discord"), h("div.dua", {}, kolom("Status", p.t), kolom("Peran", peran)), p.masa, h("div.baris", {}, wa(m.no_whatsapp, `Halo ${m.nama_discord}, ini admin CBN.`))], "Simpan", async () => {
    await ambil(db.rpc("admin_atur_member", { p_member: m.id, p_status: p.t.value, p_sampai: p.t.value === "premium" ? akhirHari(p.s.value) : null, p_peran: peran.value }));
    toast("Member diperbarui"); tampil();
  });
}

/* ---------- Order BTI ---------- */
const semuaOrder = () => ambilSemua(() => db.from("order_bti").select("*").order("tanggal", { ascending: false, nullsFirst: false }).order("order_id"));
function tabelOrder(daftar, akun, saatKosong) {
  return tabel(["Order", "Member", "Nominal", "Status", ""], daftar.map(o => {
    const m = akun.find(x => x.id === o.member_id);
    return [h("div", {}, h("b", {}, o.order_id), h("small", {}, tanggal(o.tanggal))),
      h("div", {}, m?.nama_discord || o.nama_discord || "-", h("small", {}, m?.email || o.kontak || "-"), h("small", {}, m ? "Member " + m.nomor_member : "Tidak terhubung ke akun")), h("div", {}, o.jenis === "free" ? "Free" : o.total_bayar === null ? "Belum diisi" : rupiah(o.total_bayar), o.jenis === "premium" && o.member_id ? h("small", {}, `Paket ${o.bulan || 1} bulan`) : null, o.kode_referral ? h("small", {}, "Kode " + o.kode_referral) : null), cap(o.status),
      h("div.baris", {}, o.status === "menunggu" ? [tombol("Verifikasi", () => verifikasi(o, m), "kecil"), tombol("Tolak", () => { yakin("Tolak order?", `${o.order_id} atas nama ${o.nama_discord || o.kontak}. Member bisa mengajukan lagi.`, "Tolak", async () => { await ambil(db.rpc("admin_proses_order", { p_order: o.order_id, p_status: "ditolak" })); toast("Order ditolak"); tampil(); }); }, "garis.kecil.bahaya")] : null,
        o.jenis === "premium" ? tombol("Ubah", () => ubahOrder(o)) : null, wa(m?.no_whatsapp || o.kontak, m ? pesanOrder(o, m) : undangan(o), m ? "WhatsApp" : "Undang"))];
  }), saatKosong);
}
const pesanOrder = (o, m) => `Halo ${o.nama_discord}, ini admin CBN. ` + (o.status === "lunas" ? `Pembayaran order ${o.order_id} sudah kami terima${m.premium_sampai ? ` dan premium kamu aktif sampai ${tanggal(m.premium_sampai)}` : ""}. Selamat belajar!` : o.status === "menunggu" ? `Order ${o.order_id} sebesar ${rupiah(o.total_bayar)} sudah masuk. Ini cara pembayarannya: ` : `Order ${o.order_id} belum bisa kami verifikasi. Boleh kirim bukti pembayarannya?`);
const undangan = o => `Halo dari CBN! Sekarang modul belajar ada di website. Sign up di ${new URL("masuk.html#daftar", location.href).href} ` + (o.status === "lunas" && o.nama_discord ? `pakai username Discord ${rapiNama(o.nama_discord)} dan email yang aktif. Kamu sudah pernah bayar, jadi PREMIUM-mu langsung aktif.` : "pakai username Discord kamu dan email yang aktif ya.");
function ubahOrder(o) {
  const t = h("input", { type: "number", min: 0, value: o.total_bayar ?? "" }), k = h("input", { maxlength: 40, value: o.kode_referral || "" }), c = h("textarea", { maxlength: 400, value: o.catatan }), n = h("input", { maxlength: 60, autocapitalize: "none", spellcheck: "false", value: o.nama_discord });
  dialog("Order " + o.order_id, [o.member_id ? null : kolom("Username Discord", n, "Harus sama persis dengan yang ia pakai waktu Sign up. Kalau order ini lunas dan namanya cocok, PREMIUM langsung aktif sendiri."), kolom("Total bayar (rupiah)", t), kolom("Kode referral", k), kolom("Catatan admin", c)], "Simpan", async () => {
    const nama = o.member_id || n.value === o.nama_discord ? {} : { nama_discord: usernameDiscord(n.value) };
    await ambil(db.from("order_bti").update({ ...nama, total_bayar: t.value === "" ? null : +t.value, kode_referral: k.value.trim().toUpperCase() || null, catatan: c.value.trim() }).eq("order_id", o.order_id));
    toast("Order tersimpan"); tampil();
  });
}
function verifikasi(o, m) {
  const s = h("input", { type: "date", required: true, min: tglInput(new Date()), value: sebulanLagi(m, o.bulan) });
  dialog("Verifikasi pembayaran", [h("p", {}, `Pastikan ${o.total_bayar === null ? "pembayaran" : rupiah(o.total_bayar)} dari ${o.nama_discord || o.kontak} sudah masuk. ${o.member_id ? "Setelah ini akunnya menjadi PREMIUM dan semua pelajaran terbuka." : "Orang ini belum punya akun website. PREMIUM aktif sendiri setelah ia Sign up dengan username Discord yang sama."}`), o.member_id ? kolom("Berlaku sampai", s, m?.status === "premium" ? `Terisi ${o.bulan || 1} bulan sesuai paketnya, ditambah sisa masa aktifnya kalau masih ada.` : `Terisi ${o.bulan || 1} bulan sesuai paketnya, dari hari ini. Bisa diubah.`) : null], "Sudah masuk, aktifkan", async () => {
    await ambil(db.rpc("admin_proses_order", { p_order: o.order_id, p_status: "lunas", p_sampai: o.member_id ? akhirHari(s.value) : null }));
    toast(o.member_id ? "PREMIUM aktif. Role Member di Discord masuk otomatis." : "Order ditandai lunas"); tampil();
  });
}
async function pesanan() {
  const [semua, akun] = await Promise.all([semuaOrder(), semuaMember()]), hasil = h("div"), cari = h("input", { type: "search", placeholder: "Cari order, nama, atau kontak", "aria-label": "Cari order" });
  const n = s => semua.filter(o => o.status === s).length;
  let status = "", batas = 50;
  const cocok = () => { const q = cari.value.trim().toLowerCase(); return semua.filter(o => (!status || o.status === status) && (!q || [o.order_id, o.nama_discord, o.kontak, o.kode_referral].join(" ").toLowerCase().includes(q))); };
  const gambar = () => { const c = cocok(); hasil.replaceChildren(tabelOrder(c.slice(0, batas), akun, "Belum ada order di sini."), c.length > batas ? h("div.lagi", {}, h("button.btn.garis.kecil", { type: "button", onclick: () => { batas += 100; gambar(); } }, `Tampilkan lagi (${c.length - batas})`)) : ""); };
  cari.oninput = () => { batas = 50; gambar(); };
  gambar();
  const unduh = () => unduhCsv("order-bti", ["Order ID", "Tanggal", "Nama Discord", "Kontak", "Jenis", "Paket (bulan)", "Status", "Harga normal", "Diskon", "Total bayar", "Kode referral", "Catatan"], cocok().map(o => [o.order_id, tanggal(o.tanggal), o.nama_discord, o.kontak, o.jenis, o.jenis === "premium" ? o.bulan || 1 : "", STATUS[o.status], o.harga_normal, o.diskon, o.total_bayar, o.kode_referral, o.catatan]));
  return [judul("Order BTI", "Semua order: pindahan Google Sheet dan order baru dari website. Verifikasi setelah uangnya benar-benar masuk.", tombol("Unduh CSV", unduh)), h("div.saring", {}, pil([["", "Semua " + semua.length], ...["menunggu", "lunas", "ditolak", "gratis"].map(s => [s, `${STATUS[s]} ${n(s)}`])], v => { status = v; batas = 50; gambar(); }), cari), hasil];
}

/* ---------- Modul & video ---------- */
/* Geser urutan: nomori ulang semuanya supaya selalu rapi */
async function geser(nama, daftar, i, arah, kunci = "id") {
  const baru = [...daftar], [x] = baru.splice(i, 1);
  baru.splice(i + arah, 0, x);
  await Promise.all(baru.map((b, n) => b.urutan === n + 1 ? null : ambil(db.from(nama).update({ urutan: n + 1 }).eq(kunci, b[kunci]))));
  if (nama === "data_lapak") await muatLapak();
  tampil();
}
const panah = (nama, daftar, i, kunci) => h("span.panah", {}, [[-1, "↑", "Naikkan"], [1, "↓", "Turunkan"]].map(([a, t, l]) => {
  const b = h("button", { type: "button", "aria-label": `${l} ${daftar[i].judul || daftar[i].nama_discord || daftar[i].nama}`, onclick: () => proses(b, t, () => geser(nama, daftar, i, a, kunci)) }, t);
  b.disabled = !daftar[i + a];
  return b;
}));
const hapusMateri = async jalur => { if (jalur.length) await db.storage.from("materi").remove(jalur); };
const capStatus = m => lencana(m.status === "tayang" ? "biasa" : "menunggu", m.status === "tayang" ? "Tayang" : "Draf");

let lapakAdmin = "";
async function modul(id) {
  if (id) return editorModul(id);
  const [daftar, semuaVideo, soal] = await Promise.all([ambil(db.from("data_modul").select("*").order("tahap").order("urutan").order("dibuat_pada")), ambil(db.from("data_video").select("*").order("urutan").order("judul")), ambil(db.from("data_quiz").select("modul_id"))]);
  const jumlah = n => daftar.filter(m => m.jalur === n).length;
  if (!lapak.some(l => l.nama === lapakAdmin)) lapakAdmin = lapak.find(l => jumlah(l.nama))?.nama || lapak[0]?.nama;
  if (!lapakAdmin) return [judul("Modul & video", "Buat lapak dulu, baru isi modulnya.", h("a.btn.kecil", { href: "#lapak" }, "Buat lapak"))];
  const j = lapakAdmin;
  return [judul("Modul & video", "Tempat menaruh video, PDF, file, dan quiz. Member belajar berurutan: Tahap 1, lulus quiz, lalu Tahap 2 terbuka.", tombol("Tambah modul", () => formModul(null, { daftar, jalur: j }), "kecil")), panduan(),
    h("div.pil", { role: "group", "aria-label": "Pilih lapak" }, lapak.map(l => h("button", { type: "button", "aria-pressed": String(l.nama === j), onclick: () => { lapakAdmin = l.nama; tampil(); } }, `${l.nama} ${jumlah(l.nama)}`))),
    [1, 2, 3].map(l => { const d = daftar.filter(m => m.level === l && m.jalur === j); return h("section.kartu.level-admin", {},
      h("div", {}, h("div.judul-kartu", {}, h("h2", {}, namaLevel(l)), h("button.tautan", { type: "button", onclick: () => formModul(null, { level: l, jalur: j, daftar }) }, "Tambah modul di sini")),
        d.length ? h("ul.daftar", {}, d.map(m => { const v = semuaVideo.filter(x => x.modul_id === m.id), q = soal.filter(x => x.modul_id === m.id).length; return h("li.berisi", {}, lencana("logam", "Tahap " + m.tahap), h("div.utama", {}, h("a", { href: "#modul/" + m.id }, m.judul), h("small", {}, v.length ? v.length + " materi" : "Belum ada materi")), aksesModul(v), capStatus(m), h("a.btn.garis.kecil", { href: "#modul/" + m.id }, "Kelola"), tombol("+ Tambah video / file", () => formMateri(m, null, { urutan: v.length + 1 }), "kecil"),
          v.length ? h("ul.isi-modul", {}, v.map(x => h("li", {}, h("span", {}, x.judul, h("small", {}, isiMateri(x).join(", ") || "Belum ada isi")), lencanaAkses(x.akses), tombolIsi(m, x)))) : null,
          h("div.isi-modul.baris-soal", {}, h("span", {}, q ? `Quiz: ${q} soal` : "Quiz: belum ada soal"), h("a.tautan" + (q ? "" : ".perlu"), { href: "#modul/" + m.id + "/quiz" }, q ? "Ubah quiz" : "Buat quiz"))); })) : h("p.redup", {}, "Belum ada modul."))); })].flat();
}
/* Apa saja isi satu materi, contoh: ["Video", "PDF"] */
const isiMateri = x => [...new Set([x.link_video ? "Video" : "", ...x.daftar_file.map(f => NAMA_JENIS[jenisFile(f.path)] || "File"), x.tulisan ? "Tulisan" : ""].filter(Boolean))];
const tombolIsi = (m, x) => { const kosong = !isiMateri(x).length, teks = kosong ? "Isi materinya" : x.link_video && !x.daftar_file.length ? "Ganti link video" : "Ubah isinya"; return h("button.tautan" + (kosong ? ".perlu" : ""), { type: "button", "aria-label": teks + " " + x.judul, onclick: () => formMateri(m, x) }, teks); };

/* Panduan singkat untuk mentor. Terbuka sampai ditutup sekali. */
function panduan() {
  let tutup = false;
  try { tutup = localStorage.getItem("bti-panduan-mentor") === "tutup"; } catch {}
  const el = h("details.kartu.panduan", { open: !tutup, ontoggle: () => { try { localStorage.setItem("bti-panduan-mentor", el.open ? "buka" : "tutup"); } catch {} } }, h("summary", {}, "Cara memasang materi"),
    h("ol", {}, [["Pilih modulnya", "Klik nama modul di bawah. Belum ada? Klik Tambah modul."], ["Taruh materinya", "Seret PDF atau file ke kotak putus-putus, atau klik Link video. Bisa beberapa file sekaligus."], ["Pilih FREE atau PREMIUM", "FREE untuk semua yang punya akun, PREMIUM untuk yang sudah bayar."], ["Buat quiz", "Sebaiknya 5 soal atau lebih. Bisa tempel banyak soal sekaligus."], ["Klik Tayangkan", "Sebelum itu, member belum bisa melihat modulnya."]].map(([t, k]) => h("li", {}, h("b", {}, t), h("span", {}, k)))),
    h("p.redup", {}, "PDF, gambar, dan audio langsung terbuka di website. PowerPoint dan Word harus diunduh member dulu, jadi lebih enak kalau disimpan sebagai PDF. Video panjang: unggah ke YouTube sebagai Tidak publik (Unlisted), lalu tempel link-nya."));
  return el;
}
function formModul(m, awal = {}) {
  const t = h("input", { required: true, maxlength: 120, value: m?.judul || "" }), r = h("textarea", { maxlength: 400, value: m?.ringkasan || "" });
  const th = pilih(m?.tahap || 1, Array.from({ length: Math.max(12, m?.tahap || 0) }, (_, i) => [i + 1, "Tahap " + (i + 1)]));
  const l = pilih(m?.level || awal.level || 1, [1, 2, 3].map(x => [x, namaLevel(x)])), j = pilih(m?.jalur || awal.jalur || lapak[0].nama, lapak.map(x => [x.nama, x.nama])), g = kolomGambar("Sampul (opsional, 16:9)", m?.foto_sampul);
  /* Modul baru: sarankan tahap setelah yang terakhir di level dan lapak itu */
  const saran = () => { if (!m) th.value = Math.min(12, 1 + Math.max(0, ...(awal.daftar || []).filter(x => x.level === +l.value && x.jalur === j.value).map(x => x.tahap))); };
  l.onchange = j.onchange = saran; saran();
  dialog(m ? "Ubah modul" : "Modul baru", [kolom("Judul", t), kolom("Ringkasan", r), h("div.dua", {}, kolom("Level", l), kolom("Lapak", j)), kolom("Tahap", th, "Urutan belajar di level dan lapak ini. Tahap 2 terbuka setelah Tahap 1 lulus."), g.el, m ? null : h("p.petunjuk", {}, "FREE atau PREMIUM dipilih nanti, di setiap materi.")], "Simpan", async () => {
    const data = { judul: t.value.trim(), ringkasan: r.value.trim(), level: +l.value, jalur: j.value, tahap: +th.value, foto_sampul: g.nilai() };
    if (m) { await ambil(db.from("data_modul").update(data).eq("id", m.id)); toast("Modul tersimpan"); tampil(); }
    else { const b = await ambil(db.from("data_modul").insert({ ...data, urutan: +th.value }).select().single()); location.hash = "modul/" + b.id; }
  });
}
async function editorModul(id) {
  const [m, p, q, hasil] = await Promise.all([ambil(db.from("data_modul").select("*").eq("id", id).maybeSingle()), ambil(db.from("data_video").select("*").eq("modul_id", id).order("urutan").order("judul")),
    ambil(db.from("data_quiz").select("*").eq("modul_id", id).order("urutan").order("dibuat_pada")), ambilSemua(() => db.from("hasil_quiz").select("lulus").eq("modul_id", id).order("member_id"))]);
  if (!m) return [kosong("Modul tidak ditemukan", "Mungkin sudah dihapus.", h("a.btn", { href: "#modul" }, "Semua modul"))];
  return [h("a.kembali", { href: "#modul" }, "Semua modul"),
    judul(m.judul, m.ringkasan, tombol("Ubah info", () => formModul(m)), h("a.btn.garis.kecil", { href: "modul.html?m=" + m.id, target: "_blank" }, "Lihat"),
      tombol(m.status === "tayang" ? "Jadikan draf" : "Tayangkan", async () => { if (m.status === "draf" && !p.length) throw new Error("Taruh minimal satu materi dulu."); await ambil(db.from("data_modul").update({ status: m.status === "tayang" ? "draf" : "tayang" }).eq("id", m.id)); toast(m.status === "tayang" ? "Modul disembunyikan" : "Modul sudah tayang"); tampil(); }, "kecil")),
    h("div.baris", {}, lencana("biasa", namaLevel(m.level)), lencana("biasa", "Lapak " + m.jalur), lencana("biasa", "Tahap " + m.tahap), aksesModul(p), capStatus(m)),
    h("ol.langkah.langkah-modul", {}, [["Taruh materi", p.length ? p.length + " materi" : "Seret file atau link video", p.length], ["Buat quiz", q.length ? q.length + " soal" : "Sebaiknya 5 soal atau lebih", q.length], ["Tayangkan", m.status === "tayang" ? "Sudah dilihat member" : "Belum terlihat member", m.status === "tayang"]].map(([t, k, beres], i, d) => h("li" + (beres ? ".sudah" : d.slice(0, i).every(x => x[2]) ? ".kini" : ""), {}, h("b", {}, (beres ? "✓ " : i + 1 + ". ") + t), h("small", {}, k)))),
    h("div.judul-panel.anak", {}, h("h2", {}, "Materi")),
    kotakSeret("Seret PDF atau file lain ke sini", f => f.length > 1 ? formBanyak(m, f, p.length + 1) : formMateri(m, null, { urutan: p.length + 1, file: f }), tombol("Link video", () => formMateri(m, null, { urutan: p.length + 1, buka: "video" })), tombol("Tulisan", () => formMateri(m, null, { urutan: p.length + 1, buka: "tulisan" }))),
    p.length ? h("ul.daftar", {}, p.map((l, i) => h("li", {}, panah("data_video", p, i), h("div.utama", {}, h("b", {}, l.judul), h("small", {}, [...isiMateri(l), l.menit ? l.menit + " menit" : ""].filter(Boolean).join(", ") || "Belum ada isi")),
      lencanaAkses(l.akses), tombol(l.akses === "free" ? "Jadikan PREMIUM" : "Jadikan FREE", async () => { await ambil(db.from("data_video").update({ akses: l.akses === "free" ? "premium" : "free" }).eq("id", l.id)); tampil(); }), tombol("Ubah", () => formMateri(m, l)),
      tombol("Hapus", () => { yakin("Hapus materi?", `"${l.judul}" beserta isi dan progres member di dalamnya akan hilang permanen.`, "Hapus", async () => { await ambil(db.from("data_video").delete().eq("id", l.id)); await hapusMateri(l.daftar_file.map(f => f.path)); toast("Materi dihapus"); tampil(); }); }, "garis.kecil.bahaya")))) : "",
    h("div.judul-panel.anak", { id: "quiz" }, h("div", {}, h("h2", {}, "Quiz"), h("p.redup", {}, "Member memainkannya setelah pelajaran selesai. Nilai minimal 70 untuk lulus. Buat 5 sampai 8 soal." + (hasil.length ? ` ${hasil.filter(x => x.lulus).length} dari ${hasil.length} member yang mencoba sudah lulus.` : ""))), q.length && p.length ? h("a.btn.garis.kecil", { href: `modul.html?m=${m.id}&p=quiz`, target: "_blank" }, "Coba mainkan") : null, tombol("Tempel banyak soal", () => formTempel(m, q.length)), tombol("+ Tambah soal", () => formSoal(m, null, q.length + 1, p), "kecil")),
    kolomWaktu(m),
    q.length ? h("ul.daftar", {}, q.map((s, i) => h("li", {}, panah("data_quiz", q.map(x => ({ ...x, judul: x.pertanyaan })), i), h("div.utama", {}, h("b", {}, s.pertanyaan), h("small", {}, "Jawaban: " + kunciSoal(s))), lencana("biasa", JENIS_SOAL[s.jenis][0]), tombol("Ubah", () => formSoal(m, s, 0, p)),
      tombol("Hapus", () => { yakin("Hapus soal?", `"${s.pertanyaan}" akan hilang permanen.`, "Hapus", async () => { await ambil(db.from("data_quiz").delete().eq("id", s.id)); toast("Soal dihapus"); tampil(); }); }, "garis.kecil.bahaya")))) : h("p.redup.hampa", {}, "Belum ada soal. Tanpa quiz, tahap berikutnya terbuka setelah semua pelajaran selesai."),
    h("div.bahaya-zona", {}, tombol("Hapus modul ini", () => { yakin("Hapus modul?", `"${m.judul}" dan ${p.length} isinya akan hilang permanen. Kalau hanya ingin menyembunyikan, pakai Jadikan draf.`, "Hapus modul", async () => { await ambil(db.from("data_modul").delete().eq("id", m.id)); await hapusMateri(p.flatMap(x => x.daftar_file.map(f => f.path))); location.hash = "modul"; toast("Modul dihapus"); }); }, "garis.kecil.bahaya"))];
}
/* Formulir soal dibuat mirip layar quiz: kotak warna, ketuk bulatan di jawaban yang benar */
const JENIS_SOAL = { pilihan: ["Pilihan ganda", "Pilih 1 dari 4"], benar_salah: ["Benar / salah", "Paling cepat dibuat"], urutkan: ["Urutkan", "Susun langkahnya"], jodohkan: ["Jodohkan", "Cocokkan pasangannya"], isian: ["Isian", "Ketik jawabannya"] };
const kunciSoal = s => ["urutkan", "jodohkan", "isian"].includes(s.jenis) ? [s.pilihan_a, s.pilihan_b, s.pilihan_c, s.pilihan_d].filter(Boolean).join({ urutkan: " → ", jodohkan: "; ", isian: " atau " }[s.jenis]) : s["pilihan_" + s.jawaban.toLowerCase()];
function formSoal(m, s, urutan, video) {
  let jenis = s?.jenis || "pilihan", benar = s && ["pilihan", "benar_salah"].includes(jenis) ? s.jawaban : "";
  const t = h("textarea", { required: true, maxlength: 300, value: s?.pertanyaan || "", placeholder: "contoh: Apa itu support?" }), g = kolomGambar("Gambar (opsional), misalnya tangkapan layar grafik", s?.gambar);
  const teks = ["a", "b", "c", "d"].map(x => h("input", { maxlength: 120, value: s && !["benar_salah", "jodohkan"].includes(jenis) ? s["pilihan_" + x] : "" }));
  const jodoh = ["a", "b", "c", "d"].map((x, i) => (s && jenis === "jodohkan" ? s["pilihan_" + x].split(" = ") : ["", ""]).concat("").slice(0, 2).map((v, n) => h("input", { maxlength: 60, value: v, placeholder: (n ? "Pasangannya" : "Kiri " + (i + 1)) + (i > 2 ? " (boleh kosong)" : ""), "aria-label": (n ? "Pasangan " : "Kiri ") + (i + 1) })));
  const lagi = centang("Setelah disimpan, langsung buat soal berikutnya", false), badan = h("div.isi-soal");
  const campur = video.some(v => v.akses === "free") && video.some(v => v.akses === "premium");
  const bulatan = (x, nama) => h("label.tandai", {}, h("input", { type: "radio", name: "benar", value: x, checked: benar === x, "aria-label": nama + " adalah jawaban yang benar", onchange: () => { benar = x; } }), h("span", {}, "Benar"));
  const gambar = () => badan.replaceChildren(...jenis === "jodohkan" ? [h("p.label", {}, "Pasangannya"), h("p.petunjuk", {}, "Tulis kiri dan pasangannya di baris yang sama, minimal 3 pasang. Website yang mengacak."), ...jodoh.map((d, i) => h("div.kotak-isi.w" + (i + 1), {}, d[0], h("b", { "aria-hidden": "true" }, "="), d[1]))]
    : jenis === "isian" ? [h("p.label", {}, "Jawaban yang diterima"), h("p.petunjuk", {}, "Tulis juga cara penulisan lain yang tetap dianggap benar. Huruf besar dan spasi tidak berpengaruh."), ...teks.map((el, i) => { el.placeholder = i ? "Penulisan lain (boleh kosong)" : "contoh: stop loss"; el.setAttribute("aria-label", i ? "Penulisan lain " + i : "Jawaban"); return h("div.kotak-isi.w" + (i + 1), {}, el); })]
    : jenis === "urutkan" ? [h("p.label", {}, "Langkah-langkahnya"), h("p.petunjuk", {}, "Tulis dari yang pertama sampai terakhir, minimal 3. Website yang mengacak untuk member."), ...teks.map((el, i) => { el.placeholder = i < 3 ? "Langkah " + (i + 1) : "Langkah 4 (boleh kosong)"; el.setAttribute("aria-label", "Langkah " + (i + 1)); return h("div.kotak-isi.w" + (i + 1), {}, h("b", {}, i + 1), el); })]
    : [h("p.label", {}, "Jawaban"), h("p.petunjuk", {}, jenis === "benar_salah" ? "Klik jawaban yang benar." : "Tulis pilihannya, lalu klik bulatan di jawaban yang benar. Minimal 2 pilihan, dan urutannya diacak otomatis."),
      ...jenis === "benar_salah" ? ["Benar", "Salah"].map((x, i) => h("label.kotak-isi.w" + (i + 1), {}, h("input", { type: "radio", name: "benar", value: "AB"[i], checked: benar === "AB"[i], onchange: () => { benar = "AB"[i]; } }), h("span", {}, x)))
        : teks.map((el, i) => { el.placeholder = i < 2 ? "Pilihan " + (i + 1) : "Pilihan " + (i + 1) + " (boleh kosong)"; el.setAttribute("aria-label", "Pilihan " + (i + 1)); return h("div.kotak-isi.w" + (i + 1), {}, el, bulatan("ABCD"[i], "Pilihan " + (i + 1))); })]);
  const pilihJenis = h("div.jenis-soal", { role: "radiogroup", "aria-label": "Bentuk soal" }, Object.entries(JENIS_SOAL).map(([k, [nama, ket]]) => h("label", {}, h("input", { type: "radio", name: "jenis", value: k, checked: jenis === k, onchange: () => { jenis = k; if (k === "benar_salah" && !"AB".includes(benar)) benar = ""; gambar(); } }), h("span", {}, h("b", {}, nama), h("small", {}, ket)))));
  gambar();
  dialog(s ? "Ubah soal" : "Soal baru", [campur ? h("p.catatan", {}, "Member FREE juga mengerjakan quiz ini. Tanyakan hal yang ada di materi FREE saja.") : null, h("div", {}, h("p.label", {}, "Bentuk soal"), pilihJenis), kolom("Pertanyaan", t), badan,
    h("details", {}, h("summary", {}, "Tambah gambar"), g.el), s ? null : lagi.el], "Simpan soal", async () => {
    let p = teks.map(x => x.value.trim()), kunci = benar;
    if (jenis === "benar_salah") { p = ["Benar", "Salah", "", ""]; if (!kunci) throw new Error("Klik dulu mana yang benar: Benar atau Salah."); }
    else if (jenis === "jodohkan") {
      const d = jodoh.map(x => x.map(i => i.value.trim())).filter(x => x[0] || x[1]);
      if (d.length < 3 || d.some(x => !x[0] || !x[1])) throw new Error("Isi minimal 3 pasang, kiri dan kanan.");
      if (d.flat().some(x => x.includes("="))) throw new Error("Jangan pakai tanda = di dalam isian.");
      if ([0, 1].some(n => new Set(d.map(x => x[n].toLowerCase())).size < d.length)) throw new Error("Ada isian yang sama. Buat semuanya berbeda.");
      p = [...d.map(x => x.join(" = ")), ""].slice(0, 4); kunci = "A";
    } else {
      const terisi = p.filter(Boolean);
      if (new Set(terisi.map(x => x.toLowerCase())).size < terisi.length) throw new Error("Ada isian yang sama. Buat semuanya berbeda.");
      if (jenis === "isian") {
        if (!terisi.length) throw new Error("Tulis jawabannya dulu.");
        p = [...terisi, "", "", ""].slice(0, 4); kunci = "A";
      } else if (jenis === "urutkan") {
        if (terisi.length < 3) throw new Error("Tulis minimal 3 langkah.");
        p = [...terisi, ""].slice(0, 4); kunci = "ABCD".slice(0, terisi.length);
      } else {
        if (terisi.length < 2) throw new Error("Tulis minimal 2 pilihan.");
        const jawab = p["ABCD".indexOf(kunci)];
        if (!kunci || !jawab) throw new Error("Klik bulatan di jawaban yang benar dulu.");
        p = [...terisi, "", ""].slice(0, 4); kunci = "ABCD"[p.indexOf(jawab)]; // kotak kosong di tengah dirapikan
      }
    }
    const data = { jenis, pertanyaan: t.value.trim(), pilihan_a: p[0], pilihan_b: p[1], pilihan_c: p[2], pilihan_d: p[3], jawaban: kunci, gambar: g.nilai() };
    await ambil(s ? db.from("data_quiz").update(data).eq("id", s.id) : db.from("data_quiz").insert({ ...data, modul_id: m.id, urutan }));
    toast("Soal tersimpan"); tampil();
    if (lagi.i.checked) setTimeout(() => formSoal(m, null, urutan + 1, video));
  });
}
/* Kotak seret file. saatPilih menerima daftar file yang lolos pemeriksaan */
function kotakSeret(teks, saatPilih, ...tombolLain) {
  const pilih = h("input", { type: "file", multiple: true, accept: TERIMA, hidden: true, "aria-label": "Pilih file materi", onchange: () => { terima([...pilih.files]); pilih.value = ""; } }), salah = h("p.salah-teks", { role: "alert", hidden: true });
  const terima = daftar => {
    const tolak = daftar.map(tolakFile).filter(Boolean), lolos = daftar.filter(f => !tolakFile(f));
    salah.textContent = tolak.join(" "); salah.hidden = !tolak.length;
    if (lolos.length) saatPilih(lolos);
  };
  let dalam = 0;
  const el = h("div.seret", {
    ondragenter: e => { e.preventDefault(); dalam++; el.classList.add("siap"); }, ondragover: e => e.preventDefault(), ondragleave: () => { if (!--dalam) el.classList.remove("siap"); },
    ondrop: e => { e.preventDefault(); dalam = 0; el.classList.remove("siap"); terima([...e.dataTransfer.files]); }
  }, h("b", {}, teks), h("small", {}, `PDF, PowerPoint, Word, Excel, gambar, audio, video, ZIP. Maksimal ${MAKS_MB} MB per file.`), h("div.baris", {}, h("button.btn.kecil", { type: "button", onclick: () => pilih.click() }, "Pilih file"), tombolLain), pilih, salah);
  return el;
}
const judulDariFile = nama => { const t = nama.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim(); return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 140); };
async function unggahMateri(m, file) {
  const path = `${m.id}/${crypto.randomUUID()}${file.name.match(/\.[a-z0-9]{1,8}$/i)[0].toLowerCase()}`;
  await ambil(db.storage.from("materi").upload(path, file, { contentType: file.type || "application/octet-stream" }));
  return { nama: file.name, path, ukuran: file.size };
}
/* Unggah berurutan. Kalau satu gagal, yang sudah terkirim dibersihkan lagi. */
async function unggahSemua(m, daftar, kabar) {
  const jadi = [];
  try { for (const [i, f] of daftar.entries()) { kabar(`Mengunggah ${i + 1} dari ${daftar.length}: ${f.name}`); jadi.push(await unggahMateri(m, f)); } return jadi; }
  catch (e) { await hapusMateri(jadi.map(x => x.path)); throw e; }
  finally { kabar(""); }
}
const kartuAkses = (nilai, nama = "akses") => {
  const el = h("div.jenis-soal.dua-pilihan", { role: "radiogroup", "aria-label": "Untuk siapa" }, [["free", "FREE", "Semua yang punya akun"], ["premium", "PREMIUM", "Hanya yang sudah bayar"]].map(([v, t, k]) => h("label", {}, h("input", { type: "radio", name: nama, value: v, checked: v === nilai, onchange: () => { nilai = v; } }), h("span", {}, h("b", {}, t), h("small", {}, k)))));
  return { el, nilai: () => nilai };
};

/* Satu materi: boleh berisi link video, file, dan tulisan sekaligus */
function formMateri(m, l, { urutan = 1, file = [], buka } = {}) {
  const c = l || { daftar_file: [] };
  const t = h("input", { required: true, maxlength: 140, value: c.judul || "", placeholder: "contoh: Cara membaca candlestick" }), menit = h("input", { type: "number", min: 0, max: 999, value: c.menit || "" }), akses = kartuAkses(c.akses || "premium");
  /* Link video, dengan contoh tampilan langsung */
  const v = h("input", { type: "url", placeholder: "https://youtu.be/...", value: c.link_video || "" }), layar = h("div.cek-link", { role: "status" });
  const cekLink = () => {
    const u = v.value.trim(), el = u && video(u), kenal = el && (el.querySelector("iframe") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u));
    layar.replaceChildren(...!u ? [] : kenal ? [h("p.petunjuk", {}, "Link terbaca. Coba putar di bawah ini:"), el] : [h("p.salah-teks", {}, "Link ini bukan link video yang dikenali. Pakai link video YouTube, Vimeo, Google Drive (file), atau file .mp4.")]);
    return !u || kenal;
  };
  v.oninput = cekLink; cekLink();
  /* File: yang lama punya path, yang baru punya asli */
  let berkas = c.daftar_file.map(f => ({ ...f })); const barisFile = h("ul.daftar-file"), kabar = h("p.petunjuk.kabar", { role: "status" });
  const gambarFile = () => barisFile.replaceChildren(...berkas.map((f, i) => h("li", {}, ikonFile(f.asli?.name || f.path), h("input", { value: f.nama, maxlength: 120, "aria-label": "Nama file yang dilihat member", oninput: e => { f.nama = e.target.value; } }), h("small", {}, ukuranFile(f.ukuran)),
    h("button.tautan.bahaya", { type: "button", "aria-label": "Buang " + f.nama, onclick: () => { berkas.splice(i, 1); gambarFile(); } }, "Buang"))));
  const tambahFile = daftar => { berkas.push(...daftar.map(f => ({ nama: f.name, ukuran: f.size, asli: f }))); if (!t.value) t.value = judulDariFile(daftar[0].name); gambarFile(); };
  /* Tulisan */
  const b = h("textarea.besar", { value: c.tulisan || "" }), pratinjau = h("div.tulisan.pratinjau", { hidden: true });
  const lihat = h("button.tautan", { type: "button", onclick: () => { pratinjau.hidden = !pratinjau.hidden; lihat.textContent = pratinjau.hidden ? "Lihat hasil tulisan" : "Tutup hasil tulisan"; pratinjau.replaceChildren(...tulisan(b.value)); } }, "Lihat hasil tulisan");
  b.oninput = () => { if (!pratinjau.hidden) pratinjau.replaceChildren(...tulisan(b.value)); };
  const sisip = (kiri, kanan = "", contoh = "") => () => { const s = b.selectionStart, e = b.selectionEnd, isi = b.value.slice(s, e) || contoh, awal = !kanan && s && b.value[s - 1] !== "\n" ? "\n\n" : ""; b.setRangeText(awal + kiri + isi + kanan, s, e, "end"); b.focus(); b.oninput(); };
  const alatTulis = h("div.alat-tulis", {}, [["Judul", sisip("## ", "", "Judul bagian")], ["Tebal", sisip("**", "**", "teks tebal")], ["Daftar", sisip("- ", "", "poin pertama")], ["Kutipan", sisip("> ", "", "kalimat penting")], ["Link", sisip("[", "](https://)", "teks link")]].map(([n, f]) => h("button", { type: "button", onclick: f }, n)));
  const BAGIAN = {
    video: ["Link video", "YouTube, Drive, Vimeo", h("div", {}, kolom("Link video", v, "Tempel link YouTube (Tidak publik/Unlisted), Vimeo, atau Google Drive."), layar), () => v.value.trim()],
    file: ["PDF / file", "Seret dari komputer", h("div", {}, h("p.label", {}, "File"), barisFile, kotakSeret("Seret file ke sini", tambahFile), kabar), () => berkas.length],
    tulisan: ["Tulisan", "Ketik langsung", h("div", {}, kolom("Tulisan", b), alatTulis, lihat, pratinjau), () => b.value.trim()]
  };
  const terbuka = new Set(Object.keys(BAGIAN).filter(k => BAGIAN[k][3]() || k === buka || (k === "file" && file.length)));
  const pilihan = h("div.jenis-soal", { role: "group", "aria-label": "Isi materi" }, Object.entries(BAGIAN).map(([k, [nama, ket, el, ada]]) => {
    const i = h("input", { type: "checkbox", checked: terbuka.has(k), onchange: () => { if (!i.checked && ada()) { i.checked = true; return toast("Kosongkan dulu bagian " + nama + " sebelum menutupnya.", true); } el.hidden = !i.checked; if (i.checked) el.querySelector("input:not([hidden]), textarea")?.focus(); } });
    el.hidden = !terbuka.has(k);
    return h("label", {}, i, h("span", {}, h("b", {}, nama), h("small", {}, ket)));
  }));
  if (file.length) tambahFile(file); else gambarFile();
  const jendela = dialog(l ? "Ubah materi" : "Materi baru", [h("div", {}, h("p.label", {}, "Mau taruh apa? Boleh lebih dari satu."), pilihan), ...Object.values(BAGIAN).map(x => x[2]), kolom("Judul", t), h("div", {}, h("p.label", {}, "Untuk siapa"), akses.el), kolom("Perkiraan lama belajar, dalam menit (opsional)", menit)], "Simpan", async () => {
    if (!cekLink()) throw new Error("Periksa lagi link videonya.");
    if (!Object.values(BAGIAN).some(x => x[3]())) throw new Error("Materinya masih kosong. Isi link video, file, atau tulisan.");
    const baru = berkas.filter(f => f.asli), jadi = await unggahSemua(m, baru.map(f => f.asli), x => { kabar.textContent = x; });
    const daftar_file = berkas.map(f => { const x = f.asli ? jadi[baru.indexOf(f)] : f; return { nama: f.nama.trim() || x.nama, path: x.path, ukuran: x.ukuran || 0 }; });
    const data = { judul: t.value.trim(), menit: +menit.value || 0, akses: akses.nilai(), link_video: v.value.trim(), tulisan: b.value.trim(), daftar_file };
    try { await ambil(l ? db.from("data_video").update(data).eq("id", l.id) : db.from("data_video").insert({ ...data, modul_id: m.id, urutan })); }
    catch (e) { await hapusMateri(jadi.map(x => x.path)); throw e; }
    await hapusMateri(c.daftar_file.map(f => f.path).filter(p => !daftar_file.some(f => f.path === p)));
    toast(l ? "Materi tersimpan" : "Materi ditambahkan"); tampil();
  });
  jendela.addEventListener("close", () => layar.replaceChildren()); // videonya ikut berhenti
  if (buka === "video") v.focus();
}
/* Beberapa file sekaligus: tiap file menjadi satu materi */
function formBanyak(m, file, urutan) {
  const kabar = h("p.petunjuk.kabar", { role: "status" }), baris = file.map(f => ({ f, t: h("input", { required: true, maxlength: 140, value: judulDariFile(f.name), "aria-label": "Judul untuk " + f.name }), a: pilih("premium", [["free", "FREE"], ["premium", "PREMIUM"]]) }));
  const semua = v => () => baris.forEach(x => { x.a.value = v; });
  const gabung = h("button.tautan", { type: "button", onclick: () => { jendela.close(); formMateri(m, null, { urutan, file }); } }, "Gabungkan jadi 1 materi saja");
  const jendela = dialog(file.length + " materi baru", [h("p.petunjuk", {}, "Setiap file menjadi satu materi. Periksa judulnya, lalu pilih FREE atau PREMIUM."), h("ul.daftar-file", {}, baris.map(x => { x.a.setAttribute("aria-label", "Untuk siapa: " + x.f.name); return h("li", {}, ikonFile(x.f.name), x.t, x.a); })),
    h("div.baris", {}, h("button.tautan", { type: "button", onclick: semua("free") }, "Semua FREE"), h("button.tautan", { type: "button", onclick: semua("premium") }, "Semua PREMIUM"), gabung), kabar], "Simpan semua", async () => {
    const jadi = await unggahSemua(m, file, x => { kabar.textContent = x; });
    try { await ambil(db.from("data_video").insert(baris.map((x, i) => ({ modul_id: m.id, urutan: urutan + i, judul: x.t.value.trim(), akses: x.a.value, daftar_file: [jadi[i]] })))); }
    catch (e) { await hapusMateri(jadi.map(x => x.path)); throw e; }
    toast(file.length + " materi ditambahkan"); tampil();
  });
}

/* Batas waktu ala Kahoot, diatur per modul */
function kolomWaktu(m) {
  const s = pilih(String(m.detik_per_soal), [["0", "Tanpa batas waktu"], ...[10, 15, 20, 30, 45, 60, 90].map(x => [String(x), x + " detik per soal"])]);
  s.onchange = async () => { try { await ambil(db.from("data_modul").update({ detik_per_soal: +s.value }).eq("id", m.id)); m.detik_per_soal = +s.value; toast("Waktu quiz tersimpan"); } catch (e) { s.value = String(m.detik_per_soal); toast(e.message, true); } };
  return h("div.waktu-quiz", {}, kolom("Waktu menjawab", s));
}

/* Tempel banyak soal. Soal dipisah baris kosong, jawaban benar diberi tanda bintang. */
const CONTOH_SOAL = "Apa itu support?\n*Area tempat harga sering berhenti turun\nArea tempat harga sering berhenti naik\nHarga penutupan kemarin\n\nSatu candle sudah cukup untuk mengambil keputusan.\nBenar\n*Salah";
export function bacaSoal(teks) {
  return teks.replace(/\r/g, "").split(/\n\s*\n/).map(b => b.split("\n").map(x => x.trim()).filter(Boolean)).filter(b => b.length).map(b => {
    const s = { pertanyaan: b[0].replace(/^(?:soal\s*)?\d+\s*[.):]\s*/i, "").replace(/\*\*/g, ""), pilihan: [], benar: [] };
    for (let x of b.slice(1)) {
      if (/^(?:penjelasan|pembahasan)\s*:/i.test(x)) continue; // quiz tidak menampilkan penjelasan
      const bintang = /^\*(?!\*)|^(?:[a-d][.)]|-)\s*\*/i.test(x) || /\(benar\)$/i.test(x);
      x = x.replace(/^\*\s*/, "").replace(/^(?:[a-d][.)]|[-•])\s*/i, "").replace(/^\*\s*/, "").replace(/\s*\(benar\)$/i, "").replace(/\*\*/g, "").trim();
      if (bintang) s.benar.push(s.pilihan.length);
      s.pilihan.push(x);
    }
    const n = s.pilihan.length;
    s.salah = n < 2 ? "butuh minimal 2 pilihan" : n > 4 ? "maksimal 4 pilihan" : s.benar.length !== 1 ? "beri tanda * di satu jawaban yang benar" : new Set(s.pilihan.map(x => x.toLowerCase())).size < n ? "ada pilihan yang sama" : s.pertanyaan.length > 300 || s.pilihan.some(x => x.length > 120) ? "teksnya terlalu panjang" : "";
    s.jenis = n === 2 && s.pilihan.map(x => x.toLowerCase()).sort().join() === "benar,salah" ? "benar_salah" : "pilihan";
    return s;
  });
}
function formTempel(m, jumlah) {
  const t = h("textarea.besar", { placeholder: CONTOH_SOAL }), hasil = h("div.baca-soal", { role: "status" });
  const baca = () => {
    const d = bacaSoal(t.value), rusak = d.filter(s => s.salah).length;
    hasil.replaceChildren(...d.length ? [h("b", {}, rusak ? `${d.length - rusak} soal siap, ${rusak} perlu diperbaiki` : d.length + " soal siap disimpan"), h("ol", {}, d.map(s => h("li" + (s.salah ? ".rusak" : ""), {}, s.pertanyaan, h("small", {}, s.salah ? "Perbaiki: " + s.salah : "Jawaban: " + s.pilihan[s.benar[0]]))))] : []);
    return d;
  };
  t.oninput = baca;
  const perintah = () => `Buatkan 8 soal quiz bahasa Indonesia untuk pemula dari materi di bawah. Ikuti format ini persis, tanpa teks lain:\n\n${CONTOH_SOAL}\n\nAturan: pisahkan setiap soal dengan satu baris kosong. Beri tanda * tepat di depan satu jawaban yang benar. Pilihan 2 sampai 4, singkat, dan posisi jawaban benar bervariasi. Buat 2 soal berbentuk Benar / Salah.\n\nMateri (${m.judul}):\n[tempel isi materimu di sini]`;
  dialog("Tempel banyak soal", [h("p.petunjuk", {}, "Tulis pertanyaan, lalu pilihannya di baris bawahnya. Beri tanda * di depan jawaban yang benar. Pisahkan tiap soal dengan baris kosong."), h("div.baris", {}, h("button.tautan", { type: "button", onclick: () => { t.value = CONTOH_SOAL; baca(); } }, "Isi contohnya"), h("button.tautan", { type: "button", onclick: () => salin(perintah()) }, "Salin perintah untuk ChatGPT")), kolom("Soal-soalnya", t), hasil], "Simpan semua soal", async () => {
    const d = baca();
    if (!d.length) throw new Error("Belum ada soal yang ditempel.");
    if (d.some(s => s.salah)) throw new Error("Masih ada soal yang perlu diperbaiki.");
    await ambil(db.from("data_quiz").insert(d.map((s, i) => {
      const p = s.jenis === "benar_salah" ? ["Benar", "Salah"] : s.pilihan, benar = s.jenis === "benar_salah" ? +(s.pilihan[s.benar[0]].toLowerCase() === "salah") : s.benar[0];
      return { modul_id: m.id, urutan: jumlah + i + 1, jenis: s.jenis, pertanyaan: s.pertanyaan, pilihan_a: p[0], pilihan_b: p[1], pilihan_c: p[2] || "", pilihan_d: p[3] || "", jawaban: "ABCD"[benar] };
    })));
    toast(d.length + " soal ditambahkan"); tampil();
  });
}

/* ---------- Best Member, Event, Pengumuman, Lapak, E-book: pola yang sama ---------- */
/* Pilih file untuk e-book. simpan() mengunggah yang baru dan membersihkan yang dibuang */
function kolomFile(nilai) {
  let berkas = (nilai || []).map(f => ({ ...f })); const daftar = h("ul.daftar-file"), kabar = h("p.petunjuk.kabar", { role: "status" });
  const gambar = () => daftar.replaceChildren(...berkas.map((f, i) => h("li", {}, ikonFile(f.asli?.name || f.path), h("input", { value: f.nama, maxlength: 120, "aria-label": "Nama file yang dilihat member", oninput: e => { f.nama = e.target.value; } }), h("small", {}, ukuranFile(f.ukuran)), h("button.tautan.bahaya", { type: "button", "aria-label": "Buang " + f.nama, onclick: () => { berkas.splice(i, 1); gambar(); } }, "Buang"))));
  gambar();
  return { el: h("div", {}, h("p.label", {}, "File e-book"), daftar, kotakSeret("Seret PDF e-book ke sini", d => { berkas.push(...d.map(f => ({ nama: f.name, ukuran: f.size, asli: f }))); gambar(); }), kabar), simpan: async () => {
    const baru = berkas.filter(f => f.asli), jadi = await unggahSemua({ id: "ebook" }, baru.map(f => f.asli), x => { kabar.textContent = x; });
    const isi = berkas.map(f => { const x = f.asli ? jadi[baru.indexOf(f)] : f; return { nama: f.nama.trim() || x.nama, path: x.path, ukuran: x.ukuran || 0 }; });
    return { isi, batal: () => hapusMateri(jadi.map(x => x.path)), beres: () => hapusMateri((nilai || []).map(f => f.path).filter(p => !isi.some(f => f.path === p))) };
  } };
}
const isoLokal = t => t ? new Date(new Date(t) - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";
const UNTUK = [["semua", "Semua member"], ["premium", "Khusus PREMIUM"]];
const KELOLA = {
  best_member: { judul: "Best Member", ket: "Member pilihan yang tampil di halaman depan. Yang paling atas mendapat kartu besar.", satu: "Best Member", nama: "nama_discord", urut: q => q.order("urutan").order("dibuat_pada", { ascending: false }), geser: true,
    bidang: [["nama_discord", "Nama Discord", "wajib"], ["gelar", "Gelar, contoh: Member paling aktif"], ["usaha", "Usaha atau kegiatan, contoh: PT Software House"], ["periode", "Periode, contoh: Januari 2027"], ["cerita", "Kenapa ia terpilih", "panjang"], ["tautan", "Link usahanya (opsional)", "tautan"], ["foto", "Foto (opsional)", "gambar"], ["tampil", "Tampilkan di website", "centang"]],
    kecil: b => [b.gelar, b.usaha].filter(Boolean).join(", ") || "-", cap: b => lencana(b.tampil ? "hijau" : "menunggu", b.tampil ? "Tampil" : "Disembunyikan") },
  data_event: { judul: "Event", ket: "Jadwal acara. Muncul di dashboard member, dan di halaman depan kalau untuk semua.", satu: "event", nama: "judul", urut: q => q.order("waktu_mulai", { ascending: false }),
    bidang: [["judul", "Nama acara", "wajib"], ["waktu_mulai", "Waktu mulai", "waktu"], ["tempat", "Tempat, contoh: Discord CBN"], ["keterangan", "Keterangan", "panjang"], ["tautan", "Link acara (opsional)", "tautan"], ["untuk", "Untuk siapa", UNTUK]],
    kecil: b => jam(b.waktu_mulai) + ", " + b.tempat, cap: b => [new Date(b.waktu_mulai) < new Date() ? lencana("biasa", "Sudah lewat") : null, b.untuk === "premium" ? lencanaAkses("premium") : null] },
  pengumuman: { judul: "Pengumuman", ket: "Muncul di dashboard member.", satu: "pengumuman", nama: "judul", urut: q => q.order("dibuat_pada", { ascending: false }),
    bidang: [["judul", "Judul", "wajib"], ["isi", "Isi", "panjang"], ["untuk", "Untuk siapa", UNTUK]], kecil: b => tanggal(b.dibuat_pada), cap: b => b.untuk === "premium" ? lencanaAkses("premium") : lencana("biasa", "Semua member") },
  data_lapak: { judul: "Lapak industri", ket: "Setiap lapak menjelaskan ilmu yang bisa dipelajari. Modul dan e-book dikelompokkan ke lapak ini.", satu: "lapak", nama: "nama", kunci: "nama", urut: q => q.order("urutan").order("nama"), geser: true,
    bidang: [["nama", "Nama lapak, contoh: Hukum", "wajib"], ["ikon", "Gambar kecil", PILIHAN_IKON], ["keterangan", "Kalimat pembuka, contoh: Mencatat uang usaha dengan rapi."], ["dipelajari", "Ilmu yang bisa dipelajari (satu baris satu ilmu)", "panjang"], ["cocok_untuk", "Cocok untuk siapa (satu baris satu)", "panjang"], ["hasil", "Hasil setelah selesai"], ["tampil", "Tampilkan di website", "centang"]],
    kecil: b => b.keterangan || "-", cap: b => lencana(b.tampil ? "hijau" : "menunggu", b.tampil ? "Tampil" : "Disembunyikan") },
  data_ebook: { judul: "E-book", ket: "Rak e-book di halaman Modul. File PDF langsung terbuka di website.", satu: "e-book", nama: "judul", urut: q => q.order("urutan").order("dibuat_pada", { ascending: false }), geser: true,
    bidang: [["judul", "Judul", "wajib"], ["penulis", "Penulis (opsional)"], ["ringkasan", "Ringkasan (opsional)", "panjang"], ["lapak", "Lapak", () => [["", "Umum"], ...lapak.map(l => [l.nama, l.nama])]], ["akses", "Untuk siapa", [["premium", "Khusus PREMIUM"], ["free", "FREE, semua yang punya akun"]]], ["daftar_file", "File", "file"], ["tautan", "Atau tempel link e-book (opsional)", "tautan"], ["halaman", "Jumlah halaman (opsional)", "angka"], ["foto_sampul", "Sampul (opsional, tegak 3:4)", "gambar"], ["tampil", "Tampilkan di website", "centang"]],
    cek: d => { if (!d.daftar_file.length && !d.tautan) throw new Error("Taruh file e-booknya, atau tempel link-nya."); }, kecil: b => [b.lapak || "Umum", b.penulis, b.daftar_file.length ? b.daftar_file.length + " file" : b.tautan ? "Link" : "Belum ada file"].filter(Boolean).join(", "), cap: b => [lencanaAkses(b.akses), b.tampil ? null : lencana("menunggu", "Disembunyikan")] }
};
const ULANG = [["1", "Sekali saja"], ["5", "Setiap malam, 5 hari"], ["7", "Setiap malam, 7 hari"], ["14", "Setiap malam, 14 hari"], ["30", "Setiap malam, 30 hari"]];
const kelola = tabelNama => async () => {
  const K = KELOLA[tabelNama], kunci = K.kunci || "id", d = await ambil(K.urut(db.from(tabelNama).select("*")));
  if (tabelNama === "data_lapak") lapak = d;
  return [judul(K.judul, K.ket, tombol("Tambah " + K.satu, () => formKelola(tabelNama, null, d.length), "kecil")),
    d.length ? h("ul.daftar", {}, d.map((b, i) => h("li", {}, K.geser ? panah(tabelNama, d, i, kunci) : null, tabelNama === "data_lapak" ? ikon(b.ikon) : null, h("div.utama", {}, h("b", {}, b[K.nama]), h("small", {}, K.kecil(b))), K.cap(b), tombol("Ubah", () => formKelola(tabelNama, b)),
      tombol("Hapus", () => { yakin("Hapus " + K.satu + "?", `"${b[K.nama]}" akan hilang permanen.`, "Hapus", async () => { await ambil(db.from(tabelNama).delete().eq(kunci, b[kunci])); if (b.daftar_file) await hapusMateri(b.daftar_file.map(f => f.path)); toast("Terhapus"); tampil(); }); }, "garis.kecil.bahaya")))) : h("p.redup.hampa", {}, "Belum ada data.")];
};
/* awal = isian yang sudah terisi untuk data baru, misalnya event dari usulan topik */
function formKelola(tabelNama, b, jumlah = 0, awal = {}) {
  const K = KELOLA[tabelNama], kunci = K.kunci || "id", a = b || awal;
  const isian = K.bidang.map(([k, label, jenis]) => {
    if (typeof jenis === "function") jenis = jenis();
    if (jenis === "gambar") { const g = kolomGambar(label, a[k]); return [k, g.el, g.nilai]; }
    if (jenis === "file") { const f = kolomFile(a[k]); return [k, f.el, null, f]; }
    if (jenis === "centang") { const c = centang(label, a[k] ?? true); return [k, c.el, () => c.i.checked]; }
    if (Array.isArray(jenis)) { const s = pilih(a[k] || jenis[0][0], jenis); return [k, kolom(label, s), () => s.value || (k === "lapak" ? null : "")]; }
    const el = jenis === "panjang" ? h("textarea", { maxlength: 1500, value: a[k] || "" }) : h("input", { type: { waktu: "datetime-local", tautan: "url", angka: "number" }[jenis] || "text", min: jenis === "angka" ? 0 : null, maxlength: k === "nama" ? 40 : 200, required: jenis === "wajib" || jenis === "waktu", value: jenis === "waktu" ? isoLokal(a[k]) : a[k] ?? (k === "tempat" ? "Discord CBN" : "") });
    return [k, kolom(label, el), () => jenis === "waktu" ? new Date(el.value).toISOString() : jenis === "angka" ? Math.round(+el.value) || 0 : el.value.trim()];
  });
  const ulang = tabelNama === "data_event" && !b ? pilih("1", ULANG) : null;
  dialog((b ? "Ubah " : "Tambah ") + K.satu, [...isian.map(x => x[1]), ulang ? kolom("Ulangi", ulang, "Untuk diskusi malam rutin. Jamnya sama setiap hari, dan tiap malam bisa diubah sendiri nanti.") : null], "Simpan", async () => {
    const data = Object.fromEntries(isian.filter(x => x[2]).map(([k, , nilai]) => [k, nilai()])), file = isian.find(x => x[3]), naik = file && await file[3].simpan();
    if (naik) data[file[0]] = naik.isi;
    try {
      K.cek?.(data);
      const baris = K.geser ? { ...data, urutan: jumlah + 1 } : data;
      await ambil(b ? db.from(tabelNama).update(data).eq(kunci, b[kunci]) : db.from(tabelNama).insert(ulang ? Array.from({ length: +ulang.value }, (_, i) => { const w = new Date(data.waktu_mulai); w.setDate(w.getDate() + i); return { ...data, waktu_mulai: w.toISOString() }; }) : baris));
    } catch (e) { await naik?.batal(); throw e; }
    await naik?.beres(); if (tabelNama === "data_lapak") await muatLapak();
    toast(K.judul + " tersimpan"); tampil();
  });
}

/* ---------- Permintaan member: One on one dan topik malam ---------- */
const STATUS_MINTA = { menunggu: ["menunggu", "Menunggu"], dijadwalkan: ["hijau", "Dijadwalkan"], selesai: ["biasa", "Selesai"], ditolak: ["ditolak", "Ditolak"] };
async function permintaan() {
  const [d, akun] = await Promise.all([ambilSemua(() => db.from("permintaan_member").select("*").order("dibuat_pada", { ascending: false }).order("id")), semuaMember()]), hasil = h("div");
  let saringan = "menunggu"; const n = f => d.filter(f).length, cocok = p => !saringan || p.status === saringan || p.jenis === saringan;
  const gambar = () => { const c = d.filter(cocok); hasil.replaceChildren(tabel(["Permintaan", "Member", "Status", ""], c.map(p => {
    const m = akun.find(x => x.id === p.member_id) || {}, [j, t] = STATUS_MINTA[p.status];
    return [h("div", {}, h("b", {}, p.topik), h("small", {}, (p.jenis === "bimbingan" ? "One on one" : "Topik malam") + ", " + tanggal(p.dibuat_pada)), p.keterangan ? h("small", {}, p.keterangan) : null, p.waktu_usulan ? h("small", {}, "Bisa: " + p.waktu_usulan) : null), h("div", {}, m.nama_discord || "-", h("small", {}, m.no_whatsapp || m.email || "")), h("div", {}, lencana(j, t), p.jadwal ? h("small", {}, jam(p.jadwal)) : null),
      h("div.baris", {}, tombol(p.status === "menunggu" ? "Jawab" : "Ubah", () => jawab(p, m), p.status === "menunggu" ? "kecil" : "garis.kecil"), wa(m.no_whatsapp, `Halo ${m.nama_discord}, ini admin CBN soal permintaanmu: "${p.topik}". `), p.status === "dijadwalkan" ? tombol("Tandai selesai", async () => { await ambil(db.from("permintaan_member").update({ status: "selesai" }).eq("id", p.id)); tampil(); }) : null)];
  }), saringan === "menunggu" ? "Tidak ada permintaan yang menunggu." : "Belum ada permintaan di sini.")); };
  gambar();
  return [judul("Permintaan member", "Sesi One on one dan usulan topik diskusi malam dari member PREMIUM."), pil([["menunggu", "Menunggu " + n(p => p.status === "menunggu")], ["dijadwalkan", "Dijadwalkan " + n(p => p.status === "dijadwalkan")], ["bimbingan", "One on one " + n(p => p.jenis === "bimbingan")], ["topik", "Topik malam " + n(p => p.jenis === "topik")], ["", "Semua " + d.length]], v => { saringan = v; gambar(); }), hasil];
}
function jawab(p, m) {
  const s = pilih(p.status === "menunggu" ? "dijadwalkan" : p.status, [["dijadwalkan", "Jadwalkan"], ["selesai", "Sudah selesai"], ["ditolak", "Belum bisa dipenuhi"], ["menunggu", "Masih menunggu"]]), w = h("input", { type: "datetime-local", value: isoLokal(p.jadwal) }), b = h("textarea", { maxlength: 600, value: p.balasan, placeholder: "contoh: Ketemu di voice Discord ya, siapkan data penjualan bulan lalu." });
  const umum = centang("Umumkan sebagai event khusus PREMIUM", p.jenis === "topik" && !p.jadwal), waktu = h("div.tumpuk", {}, kolom("Hari dan jam", w), p.jenis === "topik" ? umum.el : null);
  s.onchange = () => { waktu.hidden = s.value !== "dijadwalkan"; }; s.onchange();
  dialog(p.jenis === "bimbingan" ? "Jawab permintaan One on one" : "Jawab usulan topik", [h("div.posisi", {}, h("b", {}, p.topik), p.keterangan ? h("span", {}, p.keterangan) : null, h("span.redup", {}, [m.nama_discord, p.waktu_usulan ? "Bisa: " + p.waktu_usulan : ""].filter(Boolean).join(". "))), kolom("Keputusan", s), waktu, kolom("Pesan untuk member (opsional)", b, "Member menerima notifikasi berisi jadwal dan pesan ini.")], "Simpan jawaban", async () => {
    const jadwal = s.value === "dijadwalkan";
    if (jadwal && !w.value) throw new Error("Pilih hari dan jamnya dulu.");
    await ambil(db.from("permintaan_member").update({ status: s.value, jadwal: w.value && s.value !== "ditolak" && s.value !== "menunggu" ? new Date(w.value).toISOString() : null, balasan: b.value.trim() }).eq("id", p.id));
    if (jadwal && p.jenis === "topik" && umum.i.checked) await ambil(db.from("data_event").insert({ judul: "Diskusi malam: " + p.topik.slice(0, 120), waktu_mulai: new Date(w.value).toISOString(), tempat: "Discord CBN", keterangan: p.keterangan, untuk: "premium" }));
    toast("Jawaban terkirim ke member"); tampil();
  });
}

/* ---------- Isi web ---------- */
// [nama kolom, label, jenis]. Jenis: teks, panjang, gambar, angka, tautan, atau daftar pilihan
const TAMPIL = [["ya", "Tampilkan"], ["tidak", "Sembunyikan"]];
const HARGA_CEK = d => `${d.nama || "Paket"} = ${rupiah(d.harga)}` + (+d.bulan > 1 ? `, setara ${rupiah(Math.round(d.harga / d.bulan))} per bulan` : "") + (+d.normal > +d.harga ? `, hemat ${rupiah(d.normal - d.harga)}` : "");
const JUDUL = [["akun", "Kartu member", 1], ["lapak", "Lapak industri", 1], ["modul", "Modul dan level", 1], ["benefit", "Benefit premium", 1], ["harga", "Harga", 1], ["best", "Best Member", 1], ["event", "Event"], ["manfaat", "Manfaat"], ["testimoni", "Testimoni"], ["founder", "Founder"], ["tim", "Tim"], ["faq", "Tanya jawab"], ["penutup", "Ajakan penutup"]];
const SKEMA = {
  harga: ["Harga & paket", [["nama", "Nama paket, contoh: 1 tahun"], ["bulan", "Lama paket dalam bulan (1 tahun = 12)", "angka"], ["harga", "Harga jual (rupiah)", "angka"], ["normal", "Harga coret (rupiah, 0 kalau tidak ada)", "angka"], ["label", "Label kecil, contoh: Paling hemat (boleh kosong)"], ["tampil", "Tampilkan di website", TAMPIL]], "paket", { akar: "paket", ket: "Tambah paket sebanyak yang kamu mau. Member lama tetap memakai harga pertamanya, jadi harga baru hanya untuk member baru.", info: HARGA_CEK, baru: { nama: "", bulan: 12, harga: 500000, normal: 0, label: "", tampil: "ya" } }],
  isi_paket: ["Isi paket", [["free", "Isi paket FREE (satu baris satu poin)", "panjang"], ["premium", "Isi paket PREMIUM (satu baris satu poin)", "panjang"], ["catatan", "Kalimat janji harga tetap", "panjang"]]],
  benefit: ["Benefit premium", [["judul", "Judul"], ["isi", "Isi", "panjang"], ["gambar", "Gambar bergerak", PILIHAN_GAMBAR]], "benefit"],
  konsultasi: ["Konsultasi", [["judul", "Judul putih"], ["judul_terang", "Judul perak"], ["isi", "Penjelasan", "panjang"], ["kami", "Yang kami lakukan (satu baris satu poin)", "panjang"], ["kamu", "Yang tetap di tangan member (satu baris satu poin)", "panjang"]]],
  bandingan: ["Tabel FREE vs PREMIUM", [["hal", "Yang dibandingkan"], ["free", "Isi kolom FREE (tulis ya, tidak, atau teks bebas)"], ["premium", "Isi kolom PREMIUM (tulis ya, tidak, atau teks bebas)"]], "baris"],
  susunan: ["Susunan halaman", [], "", { ket: "Atur urutan bagian di halaman depan, atau sembunyikan yang belum dipakai." }],
  tampilan: ["Latar", [["latar", "Foto latar belakang (kosong = hitam polos)", "gambar"], ["gelap", "Seberapa gelap fotonya, 30 sampai 95", "angka"], ["grafik", "Grafik candlestick di halaman depan", TAMPIL]]],
  pita: ["Pita info", [["tampil", "Pita di paling atas semua halaman", TAMPIL], ["isi", "Tulisannya, contoh: Harga naik mulai 1 Februari"], ["tautan", "Tautan saat diklik (opsional)", "tautan"]]],
  hero: ["Bagian atas", [["judul", "Judul putih"], ["judul_terang", "Judul perak"], ["isi", "Kalimat pembuka", "panjang"], ["video_url", "Tautan video perkenalan (opsional)", "tautan"]]],
  alur: ["Alur bergabung", [["judul", "Judul"], ["isi", "Isi. Tulis {harga} untuk menampilkan harga paket terkecil"]], "langkah"],
  kalimat: ["Kalimat besar", [["isi", "Kalimatnya. Kata di antara *bintang* diberi warna perak", "panjang"]]],
  teks: ["Judul bagian", [...JUDUL.flatMap(([k, n, isi]) => [[k + "_1", n + ": judul putih"], [k + "_2", n + ": judul perak"], ...(isi ? [[k + "_isi", n + ": kalimat di bawahnya"]] : [])]), ["misi", "Judul misi"], ["tombol_daftar", "Tombol utama di bagian atas"], ["tombol_discord", "Tombol Discord"]]],
  fitur: ["Tiga fitur akun", [["judul", "Judul"], ["isi", "Isi"]], "fitur"],
  level: ["Nama level", [["nama", "Nama level"], ["ket", "Penjelasan"]], "", { ket: "Tiga level belajar. Yang diubah hanya nama dan penjelasannya, isi modulnya tetap.", tetap: true }],
  visi: ["Visi", [["judul", "Judul"], ["isi", "Isi", "panjang"]]],
  misi: ["Misi", [["judul", "Judul"], ["isi", "Isi", "panjang"]], "misi"],
  manfaat: ["Manfaat", [["judul", "Judul"], ["isi", "Isi", "panjang"]], "manfaat"],
  founder: ["Founder", [["nama", "Nama"], ["jabatan", "Jabatan", "panjang"], ["surat", "Surat di halaman depan", "panjang"], ["tentang", "Profil & disclaimer lengkap", "panjang"], ["foto_1", "Foto utama", "gambar"], ["foto_2", "Foto kedua", "gambar"], ["foto_3", "Foto ketiga", "gambar"]]],
  tim: ["Tim", [["nama", "Nama"], ["peran", "Peran"], ["ringkas", "Ringkasan", "panjang"], ["bio", "Bio lengkap", "panjang"], ["foto", "Foto", "gambar"]], "anggota"],
  testimoni: ["Testimoni", [["nama", "Nama"], ["isi", "Testimoni", "panjang"], ["foto", "Tangkapan layar (opsional)", "gambar"]], "testimoni"],
  faq: ["Tanya jawab", [["tanya", "Pertanyaan"], ["jawab", "Jawaban", "panjang"]], "pertanyaan"],
  kontak: ["Kontak", [["wa_1", "WhatsApp admin 1"], ["wa_2", "WhatsApp admin 2"], ["discord_admin", "Username Discord admin"], ["discord_undangan", "Tautan undangan Discord", "tautan"]]],
  kutipan: ["Kutipan kaki", [["isi", "Kutipan"]], "kutipan"],
  kaki: ["Kaki halaman", [["risiko", "Peringatan risiko", "panjang"], ["kredit", "Tulisan kecil di pojok bawah"]]]
};
const KELOMPOK = [["Jualan", ["harga", "isi_paket", "benefit", "konsultasi", "bandingan"]], ["Halaman", ["susunan", "pita", "hero", "alur", "kalimat", "teks", "tampilan"]], ["Isi", ["visi", "misi", "manfaat", "fitur", "level", "founder", "tim", "testimoni", "faq"]], ["Kaki", ["kontak", "kutipan", "kaki"]]];
const NAMA_BAGIAN = { kalimat: "Kalimat besar dan video", visi: "Visi dan misi", akun: "Kartu member", lapak: "Lapak industri", modul: "Modul dan level", benefit: "Benefit premium dan konsultasi", harga: "Harga dan tabel perbandingan", "best-member": "Best Member", event: "Event terdekat", manfaat: "Manfaat (orbit)", testimoni: "Testimoni", founder: "Founder", tim: "Tim", faq: "Tanya jawab", penutup: "Ajakan penutup" };
async function web(kunci = "harga") {
  if (!SKEMA[kunci]) kunci = "harga";
  const [nama, bidang, satuan, opsi = {}] = SKEMA[kunci];
  const baris = await ambil(db.from("isi_website").select("isi").eq("bagian", kunci).maybeSingle());
  const awal = KONTEN_AWAL[kunci], punya = baris?.isi; // kolom yang belum pernah diisi memakai isi awal
  let nilai = structuredClone(!punya ? awal : Array.isArray(awal) ? punya : { ...awal, ...punya });
  if (opsi.akar) nilai = nilai[opsi.akar];
  if (kunci === "susunan") nilai = [...nilai.filter(x => NAMA_BAGIAN[x.bagian]), ...awal.filter(x => !nilai.some(y => y.bagian === x.bagian))];
  const ubah = () => { belumSimpan = true; };
  const bidangEl = data => bidang.map(([k, label, jenis]) => {
    if (jenis === "gambar") return kolomGambar(label, data[k], v => { data[k] = v; ubah(); }).el;
    if (Array.isArray(jenis)) { const s = pilih(data[k] || jenis[0][0], jenis); s.onchange = () => { data[k] = s.value; ubah(); }; return kolom(label, s); }
    const el = jenis === "panjang" ? h("textarea", { value: data[k] ?? "" }) : h("input", { type: { angka: "number", tautan: "url" }[jenis] || "text", min: jenis === "angka" ? 0 : null, required: jenis === "angka", value: data[k] ?? "" });
    el.oninput = () => { data[k] = jenis === "angka" ? Math.round(+el.value) : el.value; ubah(); };
    return kolom(label, el);
  });
  /* Susunan halaman: geser dan sembunyikan */
  const susun = () => h("ol.susun", {}, nilai.map((x, i) => { const pindah = a => { [nilai[i], nilai[i + a]] = [nilai[i + a], nilai[i]]; ubah(); gambar(); }, naik = h("button", { type: "button", "aria-label": "Naikkan " + NAMA_BAGIAN[x.bagian], onclick: () => pindah(-1) }, "↑"), turun = h("button", { type: "button", "aria-label": "Turunkan " + NAMA_BAGIAN[x.bagian], onclick: () => pindah(1) }, "↓"); naik.disabled = !i; turun.disabled = i === nilai.length - 1;
    return h("li" + (x.tampil === "tidak" ? ".mati" : ""), {}, h("span.panah", {}, naik, turun), h("b", {}, NAMA_BAGIAN[x.bagian]), h("button.btn.garis.kecil", { type: "button", onclick: () => { x.tampil = x.tampil === "tidak" ? "ya" : "tidak"; ubah(); gambar(); } }, x.tampil === "tidak" ? "Tampilkan" : "Sembunyikan")); }));
  const info = d => { if (!opsi.info) return null; const el = h("p.catatan", { role: "status" }, opsi.info(d)); setTimeout(() => el.closest("fieldset")?.addEventListener("input", () => { el.textContent = opsi.info(d); })); return el; };
  const badan = h("div.butir-butir");
  const gambar = () => kunci === "susunan" ? badan.replaceChildren(susun()) : opsi.tetap ? badan.replaceChildren(...nilai.map((d, i) => h("fieldset", {}, h("legend", {}, "Level " + (i + 1)), bidangEl(d)))) : badan.replaceChildren(...(satuan ? [...nilai.map((d, i) => {
    const pindah = a => { [nilai[i], nilai[i + a]] = [nilai[i + a], nilai[i]]; ubah(); gambar(); };
    const naik = h("button", { type: "button", "aria-label": "Naikkan", onclick: () => pindah(-1) }, "↑"), turun = h("button", { type: "button", "aria-label": "Turunkan", onclick: () => pindah(1) }, "↓");
    naik.disabled = !i; turun.disabled = i === nilai.length - 1;
    return h("fieldset", {}, h("legend", {}, `${i + 1}. ${d[bidang[0][0]] || "Baru"}`.slice(0, 60)), h("div.baris", {}, h("span.panah", {}, naik, turun), h("button.tautan.bahaya", { type: "button", onclick: () => { nilai.splice(i, 1); ubah(); gambar(); } }, "Hapus")), bidangEl(d), info(d));
  }), h("button.btn.garis.kecil", { type: "button", onclick: () => { nilai.push(opsi.baru ? { ...opsi.baru } : Object.fromEntries(bidang.map(([k, , j]) => [k, Array.isArray(j) ? j[0][0] : ""]))); ubah(); gambar(); $("fieldset:last-of-type input, fieldset:last-of-type textarea", badan)?.focus(); } }, "Tambah " + satuan)] : bidangEl(nilai)));
  gambar();
  const simpan = h("button.btn", { type: "submit" }, "Simpan perubahan");
  return [judul("Isi website", "Perubahan langsung tampil di halaman depan.", h("a.btn.garis.kecil", { href: "index.html", target: "_blank" }, "Lihat web")),
    h("nav.kelompok-web", { "aria-label": "Bagian web" }, KELOMPOK.map(([t, d]) => h("div", {}, h("b", {}, t), h("div.pil", {}, d.map(k => h("a", { href: "#web/" + k, "aria-current": k === kunci ? "page" : null }, SKEMA[k][0])))))),
    h("form.kartu", { onsubmit: e => { e.preventDefault(); proses(simpan, "Menyimpan...", async () => { await ambil(db.from("isi_website").upsert({ bagian: kunci, isi: opsi.akar ? { [opsi.akar]: nilai } : nilai, diubah_pada: new Date().toISOString() })); belumSimpan = false; toast(nama + " tersimpan"); }); } }, h("h2", {}, nama), opsi.ket ? h("p.redup", {}, opsi.ket) : null, badan, h("div.simpan", {}, simpan))];
}

/* ---------- Kode referral ---------- */
async function kode() {
  const [daftar, order] = await Promise.all([ambil(db.from("kode_referral").select("*").order("dibuat_pada").order("kode")), semuaOrder()]);
  const form = () => {
    const k = h("input", { required: true, maxlength: 40, autocapitalize: "characters" }), p = h("input", { type: "number", required: true, min: 1, value: 5000 }), c = h("input", { maxlength: 120, placeholder: "contoh: kode milik Clyton" });
    dialog("Kode baru", [kolom("Kode", k), kolom("Potongan (rupiah)", p), kolom("Keterangan (opsional)", c)], "Simpan", async () => {
      const baru = k.value.trim().toUpperCase();
      if (daftar.some(x => x.kode === baru)) throw new Error("Kode ini sudah ada.");
      await ambil(db.from("kode_referral").insert({ kode: baru, potongan: +p.value, keterangan: c.value.trim() })); toast("Kode ditambahkan"); tampil();
    });
  };
  return [judul("Kode referral", "Kode tidak terlihat oleh member, hanya bisa dicek satu per satu.", tombol("Tambah kode", form, "kecil")),
    tabel(["Kode", "Potongan", "Dipakai", "Status", ""], daftar.map(k => { const o = order.filter(x => x.kode_referral === k.kode); return [h("div", {}, h("b", {}, k.kode), k.keterangan ? h("small", {}, k.keterangan) : null), rupiah(k.potongan), h("div", {}, o.length + " order", h("small", {}, o.filter(x => x.status === "lunas").length + " lunas")), lencana(k.aktif ? "hijau" : "biasa", k.aktif ? "Aktif" : "Mati"), h("div.baris", {}, tombol(k.aktif ? "Matikan" : "Aktifkan", async () => { await ambil(db.from("kode_referral").update({ aktif: !k.aktif }).eq("kode", k.kode)); tampil(); }),
      tombol("Hapus", () => { yakin("Hapus kode?", `Kode ${k.kode} tidak bisa dipakai lagi. Order lama tetap tersimpan.`, "Hapus", async () => { await ambil(db.from("kode_referral").delete().eq("kode", k.kode)); tampil(); }); }, "garis.kecil.bahaya"))]; }), "Belum ada kode.")];
}

/* ---------- Keamanan ---------- */
const LANGKAH_AMAN = [
  ["github", "Kode dua langkah di GitHub", "Yang masuk GitHub-mu bisa mengganti seluruh isi website.", "https://github.com/settings/security"],
  ["supabase", "Kode dua langkah di Supabase", "Semua data member ada di sini. Ini yang paling penting.", "https://supabase.com/dashboard/account/security"],
  ["cloudflare", "Kode dua langkah di Cloudflare", "Mengatur alamat kbtindonesia.id. Tanpa ini domain bisa dibajak.", "https://dash.cloudflare.com/profile/authentication"],
  ["google", "Verifikasi 2 langkah di Google", "Email pengelola bisa dipakai untuk mereset semua akun di atas.", "https://myaccount.google.com/signinoptions/twosv"],
  ["advisor", "Cek Security Advisor di Supabase", "Buka sebulan sekali. Kalau ada tulisan merah, jangan diabaikan.", "https://supabase.com/dashboard/project/_/advisors/security"],
  ["cadangan", "Simpan cadangan data tiap minggu", "Klik Unduh CSV di Data member dan Order BTI, lalu simpan di tempat pribadi.", "#member"]
];
async function keamanan() {
  const [punya, admin, catatan, tanpa] = await Promise.all([kunciDua(), ambil(db.from("data_member").select("nama_discord,email,terakhir:bergabung_pada").eq("peran", "admin")), ambil(db.from("catatan_admin").select("*").order("waktu", { ascending: false }).limit(60)), ambilSemua(() => db.from("data_member").select("id,no_whatsapp").neq("peran", "admin").order("id"))]);
  let beres = {}; try { beres = JSON.parse(localStorage.getItem("bti-aman") || "{}"); } catch {}
  const belumNomor = tanpa.filter(m => !m.no_whatsapp).length;
  return [judul("Keamanan", "Kerjakan dari atas ke bawah. Semakin banyak yang hijau, semakin aman data membermu."),
    h("section.kartu", {}, h("h2", {}, "Kode dua langkah untuk admin website"), punya ? h("div.lampu.hijau", { role: "status" }, h("i", { "aria-hidden": "true" }), h("div", {}, h("b", {}, "Sudah aktif di akunmu"), h("span", {}, "Password-mu bocor pun, orang lain tidak bisa membuka data member tanpa HP-mu."))) : h("div.lampu", { role: "status" }, h("i", { "aria-hidden": "true" }), h("div", {}, h("b", {}, "Belum dipasang"), h("span", {}, "Pasang sekarang, sekitar 2 menit. Kamu butuh aplikasi Google Authenticator di HP."))),
      punya ? tombol("Lepas kode dua langkah", () => { yakin("Lepas kode dua langkah?", "Setelah ini admin cukup memakai password, jadi lebih mudah dibobol.", "Lepas", async () => { await ambil(db.auth.mfa.unenroll({ factorId: punya.id })); await db.auth.refreshSession(); toast("Kode dua langkah dilepas"); tampil(); }); }, "garis.kecil.bahaya") : tombol("Pasang sekarang", pasangKode, "kecil")),
    h("section.kartu", {}, h("h2", {}, "Akun di luar website"), h("p.redup", {}, "Tandai sendiri kalau sudah. Tandanya hanya tersimpan di perangkat ini."), h("ul.daftar-aman", {}, LANGKAH_AMAN.map(([k, t, ket, u]) => { const c = h("input", { type: "checkbox", checked: !!beres[k], "aria-label": "Sudah: " + t, onchange: () => { beres[k] = c.checked; li.classList.toggle("beres", c.checked); try { localStorage.setItem("bti-aman", JSON.stringify(beres)); } catch {} } }), li = h("li" + (beres[k] ? ".beres" : ""), {}, c, h("div", {}, h("b", {}, t), h("p", {}, ket)), h("a.btn.garis.kecil", u[0] === "#" ? { href: u } : { href: u, target: "_blank", rel: "noopener noreferrer" }, "Buka")); return li; }))),
    h("div.dua-kartu", {}, h("section.kartu", {}, h("h2", {}, "Yang punya akses admin"), h("ul.populer", {}, admin.map(a => h("li", {}, h("div", {}, h("b", {}, a.nama_discord || "-"), h("small", {}, a.email))))), h("p.petunjuk", {}, "Tidak kenal? Buka Data member, klik Atur, lalu ubah perannya menjadi Member.")),
      h("section.kartu", {}, h("h2", {}, "Nomor WhatsApp member"), h("p", {}, belumNomor ? `${belumNomor} akun belum punya nomor. Mereka otomatis diminta mengisinya sebelum bisa lanjut belajar.` : "Semua member sudah punya nomor WhatsApp."))),
    h("section.kartu", {}, h("h2", {}, "Catatan perubahan"), h("p.redup", {}, "Siapa mengubah apa. Catatan ini tidak bisa dihapus dari website."), tabel(["Waktu", "Oleh", "Yang dilakukan"], catatan.map(c => [new Date(c.waktu).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), c.oleh, h("div", {}, c.aksi, h("small", {}, c.rincian))]), "Belum ada perubahan tercatat."))];
}
async function pasangKode() {
  const { data: lama } = await db.auth.mfa.listFactors(); // bersihkan pemasangan yang tidak selesai
  for (const f of lama?.all || []) if (f.status !== "verified") await db.auth.mfa.unenroll({ factorId: f.id });
  const d = await ambil(db.auth.mfa.enroll({ factorType: "totp", friendlyName: "CBN admin", issuer: "CBN" })), kode = kolomKode();
  dialog("Pasang kode dua langkah", [h("ol.langkah-kode", {}, h("li", {}, "Pasang aplikasi Google Authenticator di HP-mu."), h("li", {}, "Di aplikasinya, klik tanda +, lalu Pindai kode QR."), h("li", {}, "Arahkan ke gambar ini, lalu ketik 6 angka yang muncul.")),
    h("div.pasang-kode", {}, h("div.qr", {}, h("img", { src: d.totp.qr_code, alt: "Kode QR untuk aplikasi Authenticator" })), h("div.rahasia", {}, h("b", {}, "Kunci cadangan"), h("p", {}, d.totp.secret), h("p.petunjuk", {}, "Tulis di kertas dan simpan. Dipakai kalau HP-mu hilang. Jangan kirim ke siapa pun."))), kolom("6 angka dari aplikasi", kode)], "Aktifkan", async () => {
    await cekKode(d.id, kode.value); toast("Kode dua langkah aktif"); tampil();
  });
}

/* ---------- Kerangka ---------- */
const TAB = { ringkasan: ["Ringkasan", ringkasan], order: ["Order BTI", pesanan], permintaan: ["Permintaan", permintaan], member: ["Data member", member], modul: ["Modul & video", modul], ebook: ["E-book", kelola("data_ebook")], lapak: ["Lapak industri", kelola("data_lapak")], event: ["Event", kelola("data_event")], pengumuman: ["Pengumuman", kelola("pengumuman")], best: ["Best Member", kelola("best_member")], web: ["Isi website", web], kode: ["Kode referral", kode], keamanan: ["Keamanan", keamanan] };
const GRUP = { ringkasan: "Setiap hari", modul: "Materi", event: "Kabar", web: "Pengaturan" };
const muatLapak = async () => { lapak = await ambil(db.from("data_lapak").select("*").order("urutan").order("nama")); };
const samping = h("nav.samping", { "aria-label": "Menu admin" });
async function tampil() {
  const [{ count: tunggu }, { count: minta }] = await Promise.all([db.from("order_bti").select("order_id", { count: "exact", head: true }).eq("status", "menunggu"), db.from("permintaan_member").select("id", { count: "exact", head: true }).eq("status", "menunggu")]), angka = { order: tunggu, permintaan: minta };
  const no = ++noTampil, [awal, sub, bagian] = location.hash.slice(1).split("/"), nama = TAB[awal] ? awal : "ringkasan";
  samping.replaceChildren(...Object.entries(TAB).flatMap(([k, [t]]) => [GRUP[k] ? h("span.grup", {}, GRUP[k]) : "", h("a", { href: "#" + k, "aria-current": k === nama ? "page" : null }, t, angka[k] ? h("span.jumlah", { title: "Menunggu jawabanmu" }, angka[k]) : null)]));
  const kini = $("[aria-current]", samping);
  samping.scrollLeft = kini.offsetLeft - 20;
  if (isi.dataset.di !== location.hash) isi.replaceChildren(h("div.memuat", { role: "status", "aria-label": "Memuat" }));
  try {
    const anak = await TAB[nama][1](sub);
    if (no !== noTampil) return;
    isi.replaceChildren(...anak.flat().filter(Boolean));
  } catch (e) { if (no === noTampil) isi.replaceChildren(kosong("Gagal memuat", e.message, h("button.btn", { onclick: tampil }, "Coba lagi"))); return; }
  if (bagian && isi.dataset.di !== location.hash) document.getElementById(bagian)?.scrollIntoView({ behavior: "instant" });
  isi.dataset.di = location.hash;
}
let hashKini = location.hash;
addEventListener("hashchange", () => {
  if (location.hash === hashKini) return;
  if (belumSimpan && !confirm("Perubahan isi web belum disimpan. Tinggalkan?")) { history.replaceState(null, "", hashKini || "#ringkasan"); return; }
  belumSimpan = false; hashKini = location.hash;
  document.querySelectorAll("dialog").forEach(d => d.close());
  tampil(); scrollTo({ top: 0, behavior: "instant" });
});
addEventListener("beforeunload", e => { if (belumSimpan) e.preventDefault(); });

(async () => {
  aku = await wajibMasuk(utama);
  if (!aku) return;
  if (!aku.admin) return utama.replaceChildren(kosong("Khusus admin", "Akun ini tidak punya akses ke halaman pengelola.", h("a.btn", { href: "akun.html" }, "Dashboard")));
  if (await butuhKode()) return mintaKode(utama, () => location.reload());
  await Promise.all([muatLapak(), kontenSiap]);
  utama.replaceChildren(h("div.in.ruang-admin", {}, samping, isi));
  tampil();
})();

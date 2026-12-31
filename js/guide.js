// Halaman Guide: cara pakai website, satu topik per layar supaya tidak pusing
import { konten, saya } from "./db.js";
import { $, h, rupiah, linkWa, salin, kepala, kaki, paketPremium } from "./ui.js";

const utama = $("#utama");
const masuk = kepala("guide.html").catch(() => null);

/* Gambar: img/guide/<nama>-l.jpg untuk laptop, <nama>-h.jpg untuk HP. Lingkaran kuning sudah menyatu di gambar. */
const TOPIK = {
  akun: { nama: "Buat akun", ket: "Gratis, sekitar 1 menit", judul: "Cara membuat akun", langkah: k => [
    ["Klik Mulai di sini", "Tombolnya ada di pojok kanan atas dan di tengah halaman Beranda.", "akun-1"],
    ["Isi username Discord", "Salin persis dari Discord, bukan nama buatan sendiri. Di Discord, buka profilmu. Username-nya tulisan kecil di bawah nama tampilan, contohnya namamu_123.", "akun-discord"],
    ["Isi sisanya, lalu klik Sign up", "Email, nomor WhatsApp, dan password wajib diisi. Buat password yang benar-benar baru, bukan password emailmu. Setelah itu catat email dan password-nya.", "akun-2"],
    ["Selesai, kamu masuk ke Dashboard", "Akunmu langsung aktif. Tidak ada email konfirmasi yang perlu ditunggu.", "akun-3"]],
    aksi: ["masuk.html#daftar", "Buat akun sekarang", "akun.html", "Buka Dashboard"] },
  belajar: { nama: "Mulai belajar", ket: "Modul, PDF, video, dan quiz", judul: "Cara belajar di modul", langkah: () => [
    ["Klik Modul di menu atas", "Di HP, klik garis tiga di pojok kanan atas dulu, lalu pilih Modul. Belum masuk akun? Klik Log in dulu.", "buka-modul"],
    ["Pilih lapak, lalu klik Mulai", "Pilih lapak yang kamu minati, misalnya Bisnis atau Trading. Mulai dari Level 1 Tahap 1. Modul bergambar gembok terbuka setelah tahap sebelumnya lulus.", "belajar-1"],
    ["Pelajari, lalu klik Selesai", "Tonton videonya atau baca PDF-nya langsung di halaman itu. Klik Selesai untuk lanjut ke pelajaran berikutnya.", "belajar-2"],
    ["Kerjakan quiz", "Quiz terbuka setelah semua pelajaran yang bisa kamu buka selesai. Hijau berarti benar, merah berarti salah.", "belajar-3"],
    ["Nilai 70 ke atas, tahap berikutnya terbuka", "Di akhir kamu melihat nilaimu dan nomor yang salah. Belum lulus? Klik Ulangi quiz.", "belajar-4"]],
    aksi: ["modul.html", "Buka modul"] },
  premium: { nama: "Daftar Premium", ket: "Buka semua modul", judul: "Cara daftar PREMIUM", langkah: k => [
    ["Klik Dashboard", "Tombolnya ada di pojok kanan atas, di semua halaman. Belum ada tombolnya? Klik Log in dulu, atau buat akun.", "buka-dashboard"],
    ["Klik Membership", "Di laptop, menunya ada di sebelah kiri. Di HP, menunya ada di bagian atas Dashboard.", "buka-membership"],
    ["Klik Ajukan premium", `Pilih paketnya dulu: ${paketPremium(k.harga).map(p => rupiah(p.harga) + " untuk " + p.nama).join(", atau ")}. Punya kode referral? Isi sebelum mengajukan.`, "premium-1"],
    ["Chat admin dan bayar", "Klik WhatsApp admin. Pesannya sudah terisi, kamu tinggal kirim. Admin membalas dengan cara pembayarannya.", "premium-2"],
    ["Tunggu lampu kuning", "Kuning berarti admin sedang memeriksa pembayaranmu. Tidak perlu klik atau refresh apa pun.", "premium-3"],
    ["Lampu hijau, PREMIUM aktif", "Lampunya berubah hijau sendiri. Semua modul PREMIUM langsung terbuka.", "premium-4"]],
    aksi: ["akun.html#membership", "Daftar Premium sekarang"] },
  dashboard: { nama: "Pakai Dashboard", ket: "Progres, kartu member, profil", judul: "Cara memakai Dashboard", langkah: () => [
    ["Klik Dashboard", "Tombolnya ada di pojok kanan atas, di semua halaman. Belum ada tombolnya? Klik Log in dulu.", "buka-dashboard"],
    ["Lihat progres dan lanjutkan belajar", "Dashboard menunjukkan pelajaran terakhirmu. Klik Lanjut atau Mulai untuk meneruskan.", "dashboard-1"],
    ["Lengkapi profil", "Klik Profil untuk mengganti foto, nama, username Discord, atau nomor WhatsApp, lalu simpan.", "dashboard-2"]],
    aksi: ["akun.html", "Buka Dashboard"] }
};
const BANTUAN = [
  ["Salah menulis username Discord", ["Buka ", ["akun.html#profil", "Profil"], " di Dashboard, betulkan namanya, lalu simpan. Pakai username yang kecil di bawah nama tampilanmu di Discord."]],
  ["Tidak ada email masuk setelah Sign up", ["Itu normal. Akunmu langsung aktif tanpa konfirmasi email, jadi langsung saja Log in."]],
  ["Muncul tulisan \"Email ini sudah punya akun\"", ["Kamu sudah pernah mendaftar dengan email itu. Klik ", ["masuk.html", "Log in"], " dan pakai password yang dulu."]],
  ["Lupa email yang dipakai daftar", ["Log in pakai nomor WhatsApp-mu. Password-nya sama, dan emailmu tertulis di Profil. Masih tidak bisa? Chat admin dan sebutkan username Discord-mu."]],
  ["Diminta mengisi nomor WhatsApp", ["Nomor WhatsApp wajib untuk semua member supaya admin mudah menghubungimu. Isi sekali saja, lalu semua materi terbuka lagi. Nomormu hanya dilihat admin."]],
  ["Password apa yang harus diisi?", ["Password baru yang kamu buat khusus untuk CBN. Jangan pakai password emailmu. CBN tidak pernah meminta password email."]],
  ["Cara minta sesi One on one", ["Khusus member PREMIUM. Buka ", ["akun.html#bimbingan", "One on one"], " di Dashboard, tulis yang ingin kamu bahas dan kapan kamu bisa, lalu kirim. Admin mengabari jadwalnya lewat notifikasi. Sesi ini konsultasi bisnis, jadi keputusannya tetap di tanganmu."]],
  ["Lupa password", ["Di halaman Log in, klik Forgot password, lalu isi email yang kamu pakai waktu Sign up. Kami kirim kode 6 angka ke email itu untuk membuat password baru. Kalau tidak datang, cek folder spam atau chat admin di bawah."]],
  ["Modulnya terkunci", ["Kalau tertulis nama tahap, selesaikan dan luluskan quiz tahap itu dulu. Kalau tertulis PREMIUM, kamu perlu ", ["#premium", "daftar Premium"], "."]],
  ["Quiz belum bisa dibuka", ["Masih ada pelajaran yang belum ditandai selesai. Buka pelajarannya, lalu klik Selesai."]],
  ["Sudah bayar, tapi lampunya masih kuning", ["Admin memeriksa pembayaran satu per satu. Pastikan kamu sudah mengirim bukti bayar dan Order ID lewat WhatsApp."]],
  ["PREMIUM sudah aktif, tapi role Discord belum ada", ["Role Member masuk otomatis, paling lama sekitar 5 menit. Kalau belum, pastikan kamu sudah gabung server Discord CBN dan username Discord di profilmu benar. Masih belum juga? Kabari admin."]]
];
const URUT = [...Object.keys(TOPIK), "bantuan"];
const namaTopik = t => TOPIK[t]?.nama || "Ada kendala?";

function gambar(nama, judul) {
  const g = kelas => h("picture", {}, h("source", { media: "(max-width: 760px)", srcset: `img/guide/${nama}-h.jpg`, width: 780, height: 1320 }),
    h("img" + kelas, { src: `img/guide/${nama}-l.jpg`, width: 1475, height: 875, loading: "lazy", alt: "Contoh layar: " + judul }));
  const besar = () => {
    const d = h("dialog.foto-besar", { "aria-label": judul, onclick: () => d.close(), onclose: () => d.remove() }, g(""), h("button.tutup", { type: "button", "aria-label": "Tutup" }, "×"));
    document.body.append(d); d.showModal();
  };
  return h("button.layar-contoh", { type: "button", "aria-label": "Perbesar gambar: " + judul, onclick: besar }, g(""));
}

let isiWeb, akun;
function badanTopik(t) {
  const x = TOPIK[t], [ke, teks, keAkun, teksAkun] = x.aksi, aksi = akun && keAkun ? [keAkun, teksAkun] : [ke, teks], lanjut = URUT[URUT.indexOf(t) + 1];
  return [h("h2", { tabindex: "-1" }, x.judul), h("ol.tahapan", {}, x.langkah(isiWeb).map(([j, isi, g]) => h("li", {}, h("div.kata-kata", {}, h("h3", {}, j), h("p", {}, isi)), gambar(g, j)))),
    h("div.baris.penutup", {}, h("a.btn", { href: aksi[0] }, aksi[1]), h("a.btn.garis", { href: "#" + lanjut }, lanjut === "bantuan" ? "Ada kendala?" : "Berikutnya: " + namaTopik(lanjut)))];
}
function badanBantuan() {
  const d = isiWeb.kontak;
  return [h("h2", { tabindex: "-1" }, "Ada kendala?"), h("p.redup", {}, "Klik yang paling mirip dengan masalahmu."),
    h("div.masalah", {}, BANTUAN.map(([t, j]) => h("details", { name: "bantuan" }, h("summary", {}, t), h("p", {}, j.map(x => Array.isArray(x) ? h("a", { href: x[0] }, x[1]) : x))))),
    h("section.kartu.tanya-admin", {}, h("h3", {}, "Masih bingung? Tanya admin"), h("p.redup", {}, "Kirim foto layarmu supaya lebih cepat dibantu."),
      h("div.baris", {}, [d.wa_1, d.wa_2].filter(Boolean).map((n, i) => h("a.btn" + (i ? ".garis" : ""), { href: linkWa(n, "Halo Admin CBN, saya butuh bantuan memakai website. Kendala saya: "), target: "_blank", rel: "noopener noreferrer" }, "WhatsApp admin " + (i + 1))),
        h("button.btn.garis", { type: "button", onclick: () => salin(d.discord_admin) }, "Salin Discord admin")))];
}

const pilihan = h("nav.topik", { "aria-label": "Topik panduan" }), badan = h("section.badan");
function tampil(fokus) {
  const t = URUT.includes(location.hash.slice(1)) ? location.hash.slice(1) : "akun";
  pilihan.replaceChildren(...URUT.map((x, i) => h("a", { href: "#" + x, "aria-current": x === t ? "true" : null }, h("i", { "aria-hidden": "true" }, x === "bantuan" ? "?" : i + 1), h("span", {}, h("b", {}, namaTopik(x)), h("small", {}, TOPIK[x]?.ket || "Solusi dan kontak admin")))));
  badan.replaceChildren(...t === "bantuan" ? badanBantuan() : badanTopik(t));
  if (!fokus) return;
  pilihan.querySelector("[aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
  badan.scrollIntoView({ behavior: "instant", block: "start" });
  badan.querySelector("h2").focus({ preventScroll: true });
}
let pertama = true;
konten(async k => {
  isiWeb = k; akun = await masuk;
  if (pertama) utama.replaceChildren(h("div.in.halaman-guide", {}, h("div.pembuka", {}, h("h1", {}, "Cara pakai website CBN"), h("p.redup", {}, "Pilih yang mau kamu lakukan, lalu ikuti gambarnya. Lingkaran kuning menunjukkan tempat yang perlu diklik.")), pilihan, badan));
  tampil(pertama && location.hash.length > 1); pertama = false;
  kaki(k);
});
addEventListener("hashchange", () => tampil(true));

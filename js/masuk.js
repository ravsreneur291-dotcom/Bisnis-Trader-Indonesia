// Log in, sign up, dan lupa password dalam satu halaman
import { db, siap, dariEmail, ambil, saya, konten, layanan, nomorBenar } from "./db.js";
import { $, h, ikon, proses, kepala, kaki, kosong, usernameDiscord, caraDiscord } from "./ui.js";
import { butuhKode, mintaKode } from "./keamanan.js";

const utama = $("#utama");
const HALAMAN = /^(akun|modul|admin)(\.html)?(\?[\w=&%+-]*)?(#\w*)?$/;
const minta = new URLSearchParams(location.search).get("ke") || "";
const tujuan = HALAMAN.test(minta) ? minta : "akun.html"; // hanya halaman kita sendiri
const alamat = hal => new URL(hal, location.href).href;
let pulih = dariEmail.get("type") === "recovery";

kepala("masuk.html");
konten(kaki);

const kolom = (id, label, atribut, petunjuk) => h("div", {}, h("label", { for: id }, label),
  h("input", { id, name: id, required: true, ...atribut }), petunjuk ? h("p.petunjuk", {}, petunjuk) : null);
function kolomPassword(baru) {
  const el = kolom("password", baru ? "Password baru khusus CBN" : "Password CBN", { type: "password", autocomplete: baru ? "new-password" : "current-password", minlength: baru ? 8 : null }, baru ? "Minimal 8 karakter, ada huruf dan angka." : "Password yang kamu buat di website ini, bukan password email.");
  const lihat = h("button.lihat", { type: "button", "aria-pressed": "false" }, "Lihat");
  lihat.onclick = () => {
    const i = $("input", el), buka = i.type === "password";
    i.type = buka ? "text" : "password";
    lihat.textContent = buka ? "Tutup" : "Lihat";
    lihat.setAttribute("aria-pressed", buka);
  };
  $("input", el).after(lihat);
  el.classList.add("berpassword");
  if (!baru) return el;
  const ukur = h("div.kuat", { "aria-hidden": "true" }, [1, 2, 3, 4].map(() => h("i"))), masukan = $("input", el);
  masukan.addEventListener("input", () => { const p = masukan.value; ukur.dataset.n = !p ? 0 : p.length < 8 ? 1 : 1 + (/[a-z]/i.test(p) && /\d/.test(p)) + (p.length >= 12) + (/[^a-z\d]/i.test(p) || (/[a-z]/.test(p) && /[A-Z]/.test(p))); });
  el.append(ukur);
  return el;
}
/* Password CBN harus benar-benar baru, tidak ada hubungannya dengan akun email */
const pesanPassword = () => h("div.pesan-password", { role: "note" }, ikon("perisai"), h("div", {}, h("b", {}, "Jangan pakai password emailmu"), "Buat password yang benar-benar baru, khusus untuk CBN. CBN tidak pernah meminta password email, dan keamanan akun emailmu sepenuhnya tanggung jawabmu sendiri. Password yang kamu buat disimpan dalam bentuk acak, jadi admin pun tidak bisa membacanya."));
const setujuPassword = () => h("label.centang.setuju", {}, h("input", { type: "checkbox", name: "setuju", required: true }), h("span", {}, "Password ini baru, dan bukan password emailku."));
function periksaPassword(p, email = "") {
  const nama = email.split("@")[0].toLowerCase(), k = p.toLowerCase();
  if (p.length < 8 || !/[a-z]/i.test(p) || !/\d/.test(p)) throw new Error("Password minimal 8 karakter, berisi huruf dan angka.");
  if (nama.length > 3 && k.includes(nama)) throw new Error("Jangan pakai nama emailmu di dalam password.");
  if (/^(password|qwerty|abc|admin|bismillah|sayang|indonesia)\d{0,6}$|^(.)\2+$/.test(k)) throw new Error("Password ini terlalu mudah ditebak. Buat yang lain.");
}

function tampil(judul, isi, badan, bawah) {
  utama.replaceChildren(h("section.pintu", {},
    h("div.ajak", { "aria-hidden": "true" }, h("p", {}, "We don't grow alone."), h("p.terang", {}, "We grow together.")),
    h("div.kartu.formulir", {}, h("h1", {}, judul), isi ? h("p.redup", {}, isi) : null, badan, bawah ? h("p.pindah", {}, bawah) : null)));
}
function formulir(isi, tombol, kerja) {
  const salah = h("p.salah-teks", { role: "alert", hidden: true });
  const kirim = h("button.btn.lebar", { type: "submit" }, tombol);
  const f = h("form", { onsubmit: e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (d.email) d.email = d.email.trim().toLowerCase();
    proses(kirim, "Sebentar...", () => kerja(d), salah);
  } }, isi, salah, kirim);
  return f;
}
const cekEmail = (email, isi) => tampil("Cek emailmu", null, h("p.redup", {}, "Kami mengirim tautan ke ", h("b", {}, email), ". " + isi + " Tidak ada? Lihat folder spam."), [h("a", { href: "#masuk" }, "Kembali ke Log in")]);

/* Satu kolom untuk email atau nomor WhatsApp */
const kolomKontak = () => kolom("kontak", "Email atau nomor WhatsApp", { type: "text", autocomplete: "username", autocapitalize: "none", spellcheck: "false", maxlength: 120, pattern: ".+@.+\\..+|[+\\d][\\d\\s\\-]{8,}", title: "Contoh: nama@gmail.com atau 081234567890" });
async function logIn(kontak, password) {
  if (kontak.includes("@")) return ambil(db.auth.signInWithPassword({ email: kontak.trim().toLowerCase(), password }));
  return ambil(db.auth.setSession(await layanan("masuk", { kontak, password })));
}
let kontakKode = ""; // yang sedang dikirimi kode

const TAMPILAN = {
  masuk: () => tampil("Log in", "Lanjutkan belajarmu di CBN.", formulir([
    kolomKontak(), kolomPassword(),
    h("a.kanan-teks", { href: "#lupa" }, "Forgot password?")], "Log in", async d => {
    await logIn(d.kontak, d.password);
    if (await butuhKode()) return mintaKode(utama, () => { location.href = tujuan; });
    location.href = tujuan;
  }), ["Belum punya akun? ", h("a", { href: "#daftar" }, "Sign up gratis"), h("br"), "Tidak bisa masuk? ", h("a", { href: "guide.html#bantuan" }, "Lihat bantuan")]),

  daftar: () => tampil("Sign up", "Gratis. Satu akun untuk modul, dashboard, dan kartu member.", formulir([
    kolom("nama_discord", "Username Discord", { autocomplete: "off", maxlength: 60, autocapitalize: "none", spellcheck: "false", placeholder: "contoh: namamu_123" }, "Salin persis dari Discord. Jangan buat nama baru, karena admin memakainya untuk mencarimu di server."), caraDiscord(),
    kolom("email", "Email", { type: "email", autocomplete: "email" }, "Pakai email yang aktif dan bisa kamu buka. Kalau lupa password, kodenya hanya dikirim ke email ini."),
    kolom("no_whatsapp", "Nomor WhatsApp", { type: "tel", autocomplete: "tel", maxlength: 30, pattern: "[+\\d][\\d\\s\\-]{8,}", title: "Contoh: 081234567890", placeholder: "0812xxxxxxxx" }, "Wajib, supaya admin mudah menghubungimu. Hanya dilihat admin, dan bisa dipakai untuk Log in."),
    pesanPassword(), kolomPassword(true), setujuPassword()], "Sign up", async d => {
    if (!nomorBenar(d.no_whatsapp)) throw new Error("Nomor WhatsApp belum benar. Contoh: 081234567890");
    periksaPassword(d.password, d.email);
    const nama_discord = usernameDiscord(d.nama_discord);
    const { session } = await ambil(db.auth.signUp({ email: d.email, password: d.password,
      options: { data: { nama_discord, no_whatsapp: d.no_whatsapp.trim() }, emailRedirectTo: alamat("akun.html") } }));
    if (session) { layanan("sambut", {}, session.access_token).catch(() => {}); location.href = tujuan; }
    else cekEmail(d.email, "Klik tautan itu untuk mengaktifkan akun.");
  }), ["Sudah punya akun? ", h("a", { href: "#masuk" }, "Log in"), h("br"), "Bingung? ", h("a", { href: "guide.html#akun" }, "Lihat cara daftar")]),

  lupa: () => tampil("Forgot password", "Isi email yang kamu pakai waktu Sign up. Kami kirim kode 6 angka ke email itu.", formulir([
    kolom("email", "Email", { type: "email", autocomplete: "email", value: kontakKode })], "Kirim kode", async d => {
    await layanan("minta-kode", { kontak: d.email });
    kontakKode = d.email;
    location.hash = "kode";
  }), ["Lupa emailnya? Kamu juga bisa Log in pakai nomor WhatsApp yang terdaftar. Atau ", h("a", { href: "guide.html#bantuan" }, "minta bantuan admin"), h("br"), h("a", { href: "#masuk" }, "Kembali ke Log in")]),

  kode: () => !kontakKode ? TAMPILAN.lupa() : tampil("Masukkan kode", h("span", {}, "Kalau ", h("b", {}, kontakKode), " terdaftar, kodenya sudah dikirim dan berlaku 10 menit. Tidak ada? Lihat folder spam, dan pastikan ini email yang kamu pakai waktu Sign up."), formulir([
    kolom("kode", "Kode 6 angka", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", pattern: "\\s*(\\d\\s*){6}", maxlength: 12, title: "6 angka" }), pesanPassword(), kolomPassword(true), setujuPassword()], "Simpan password", async d => {
    periksaPassword(d.password, kontakKode);
    await layanan("ganti-password", { kontak: kontakKode, kode: d.kode, password: d.password });
    await logIn(kontakKode, d.password);
    if (await butuhKode()) return mintaKode(utama, () => { location.href = "akun.html"; });
    location.href = "akun.html";
  }), [h("a", { href: "#lupa" }, "Kirim ulang kode"), h("br"), h("a", { href: "#masuk" }, "Kembali ke Log in")]),

  baru: () => tampil("Buat password baru", null, formulir([pesanPassword(), kolomPassword(true), setujuPassword()], "Simpan password", async d => {
    periksaPassword(d.password);
    await ambil(db.auth.updateUser({ password: d.password }));
    location.href = "akun.html";
  }))
};

function pilih() {
  const nama = pulih ? "baru" : location.hash.slice(1);
  (TAMPILAN[nama] || TAMPILAN.masuk)();
  if (matchMedia("(hover: hover)").matches) $("form input", utama)?.focus();
}

async function mulai() {
  if (!siap) return utama.replaceChildren(kosong("Database belum tersambung", "Isi publishable key di js/config.js dulu. Langkahnya ada di PANDUAN-SUPABASE.md."));
  const s = await saya().catch(() => null);
  if (pulih && !s) pulih = false;
  if (s && !pulih) return location.replace(tujuan);
  pilih();
  if (dariEmail.get("error_description")) {
    const el = $(".salah-teks", utama);
    el.textContent = "Tautan dari email sudah kedaluwarsa atau pernah dipakai. Minta tautan baru lewat Forgot password.";
    el.hidden = false;
  }
  addEventListener("hashchange", pilih);
}
mulai();

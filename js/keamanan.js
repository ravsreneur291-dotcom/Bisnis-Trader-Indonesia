// Kode dua langkah untuk admin (aplikasi Authenticator). Kunci sebenarnya ada di database: private.is_admin()
import { db, ambil } from "./db.js";
import { h, proses } from "./ui.js";

/* Kunci authenticator yang sudah dipasang di akun ini, atau null */
export async function kunciDua() { const { data } = await db.auth.mfa.listFactors(); return data?.totp?.find(f => f.status === "verified") || null; }
/* true kalau akun ini memasang kode dua langkah tetapi sesi ini belum memasukkannya */
export async function butuhKode() { const { data } = await db.auth.mfa.getAuthenticatorAssuranceLevel(); return data?.nextLevel === "aal2" && data.currentLevel !== "aal2"; }

export const kolomKode = () => h("input", { id: "kode2", name: "kode2", inputmode: "numeric", autocomplete: "one-time-code", pattern: "\\s*(\\d\\s*){6}", maxlength: 9, required: true, placeholder: "6 angka", title: "6 angka dari aplikasi" });
export async function cekKode(id, kode) { await ambil(db.auth.mfa.challengeAndVerify({ factorId: id, code: kode.replace(/\s/g, "") })); }

/* Layar kode dua langkah. Dipakai setelah Log in dan di halaman admin */
export function mintaKode(wadah, lanjut) {
  const kode = kolomKode(), salah = h("p.salah-teks", { role: "alert", hidden: true }), tombol = h("button.btn.lebar", { type: "submit" }, "Lanjutkan");
  wadah.replaceChildren(h("section.gerbang", {}, h("div.kartu.formulir", {}, h("h1", {}, "Kode dua langkah"), h("p.redup", {}, "Buka aplikasi Authenticator di HP-mu, lalu ketik 6 angka untuk CBN."),
    h("form", { onsubmit: e => { e.preventDefault(); proses(tombol, "Memeriksa...", async () => { const k = await kunciDua(); await cekKode(k.id, kode.value); await lanjut(); }, salah); } }, h("div", {}, h("label", { for: "kode2" }, "Kode dari aplikasi"), kode), salah, tombol),
    h("p.pindah", {}, "HP-nya hilang? Hubungi pemilik website. ", h("button.tautan", { type: "button", onclick: async () => { await db.auth.signOut(); location.href = "masuk.html"; } }, "Log out")))));
  kode.focus();
}

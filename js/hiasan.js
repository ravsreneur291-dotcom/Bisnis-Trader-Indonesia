// Hiasan Beranda: kartu melayang, orbit, dan penunjuk posisi
import { $, h, gambarLogo } from "./ui.js";

const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const logo = kelas => { const el = h("span." + kelas, { "aria-hidden": "true" }); el.innerHTML = gambarLogo(); return el; };

/* Kalimat besar. Kata di dalam *bintang* disorot perak. */
export const kalimatBesar = teks => h("section.kalimat-besar", {}, h("p.in", { "data-muncul": true }, teks.split("*").map((t, i) => i % 2 ? h("mark", {}, t) : t)));

/* Kartu member melayang dan tiga fitur di bawahnya */
export function bagianAkun() {
  const data = (a, b) => h("div", {}, h("dt", {}, a), h("dd", {}, b));
  const kartu = h("div.pamer", {}, h("div.pamer-atas", {}, logo("pamer-logo"), h("span", {}, h("b", {}, "CLYTON"), "Business Community"), h("i", {}, "PREMIUM")),
    h("p", {}, "Nama kamu"), h("dl", {}, data("No. member", "KBTI-0000"), data("Rank", "Rookie"), data("Bergabung", "Hari ini")));
  const panggung = h("div.panggung", { "aria-hidden": "true" }, h("div.raksasa", {}, "CLYTON"),
    h("div.apung.kiri", {}, h("span.cincin-kecil", {}, "1"), h("span", {}, h("b", {}, "Level 1 Rookie"), "Tahap 1 sedang dipelajari")),
    kartu, h("div.apung.kanan-apung", {}, h("span.centang-kecil", {}), h("span", {}, h("b", {}, "Quiz lulus"), "Tahap berikutnya terbuka")));
  if (!tenang) {
    panggung.onpointermove = e => { if (e.pointerType !== "mouse") return; const r = panggung.getBoundingClientRect(); panggung.style.setProperty("--x", ((e.clientX - r.left) / r.width - .5).toFixed(3)); panggung.style.setProperty("--y", ((e.clientY - r.top) / r.height - .5).toFixed(3)); };
    panggung.onpointerleave = () => { panggung.style.removeProperty("--x"); panggung.style.removeProperty("--y"); };
  }
  const fitur = (judul, isi, gambar) => h("li.sorot", { "data-muncul": true }, h("h3", {}, judul), h("p.redup", {}, isi), h("div.ilustrasi", { "aria-hidden": "true" }, gambar));
  return h("section.bagian.satu-akun", { id: "akun" }, h("div.in", {},
    h("div.judul", { "data-muncul": true }, h("h2", {}, "Satu akun,", " ", h("span.terang", {}, "satu kartu member")), h("p", {}, "Begitu Sign up, kamu punya kartu member sendiri. Progres belajar dan quiz-mu tersimpan di akun yang sama.")),
    panggung,
    h("ul.fitur", {},
      fitur("Naik tahap demi tahap", "Selesaikan pelajaran, lalu tahap berikutnya terbuka.", h("div.undak", {}, ["Rookie", "Pro", "Master"].map((t, i) => h("span", { style: "--t:" + i }, t)))),
      fitur("Quiz di setiap tahap", "Jawab cepat, lihat skor, ulang sampai lulus.", h("div.kuis-mini", {}, ["A", "B", "C", "D"].map((t, i) => h("span", { style: "--t:" + i }, t)))),
      fitur("Progres yang kelihatan", "Pelajaran selesai, menit belajar, dan hari beruntun.", h("div.progres-mini", {}, [["Bisnis", 82], ["Trading", 56]].map(([t, n]) => h("div", {}, h("span", {}, t), h("i", { style: `--n:${n}%` }))))))));
}

/* Manfaat mengorbit logo. Di HP tetap memakai daftar biasa. */
export function orbit(daftar, bersih) {
  let sudut = 0, lama = 0, jalan = !tenang, terlihat = false, tahan = false, bingkai = 0;
  const ket = h("div.orbit-ket", { "aria-live": "polite" });
  const pilih = i => { titik.forEach((t, n) => t.setAttribute("aria-pressed", n === i)); ket.replaceChildren(h("h3", {}, daftar[i].judul), h("p", {}, daftar[i].isi)); };
  const titik = daftar.map((m, i) => h("button.planet", { type: "button", "aria-pressed": "false", onclick: () => pilih(i) }, h("i", { "aria-hidden": "true" }), h("span", {}, m.judul)));
  const jeda = h("button.jeda", { type: "button", onclick: () => { jalan = !jalan; tulis(); mulai(); } });
  const tulis = () => { jeda.setAttribute("aria-label", jalan ? "Hentikan putaran" : "Putar"); jeda.dataset.jalan = jalan; };
  const ruang = h("div.orbit-ruang", {}, h("span.lintasan"), h("span.lintasan.dalam"), logo("orbit-logo"), titik);
  const el = h("div.orbit", { "data-muncul": true }, h("p.orbit-petunjuk", {}, "Klik salah satu untuk melihat isinya"), ruang, ket, tenang ? null : jeda);
  const letak = () => titik.forEach((t, i) => {
    const a = sudut + i / titik.length * Math.PI * 2, r = i % 2 ? .64 : 1, x = Math.cos(a) * r, y = Math.sin(a) * r, dekat = (Math.sin(a) + 1) / 2;
    t.style.left = 50 + x * 36 + "%"; t.style.top = 50 + y * 40 + x * -7 + "%";
    t.style.setProperty("--dekat", dekat.toFixed(3)); t.style.zIndex = dekat > .5 ? 3 : 1;
    t.classList.toggle("sisi-kiri", x < 0);
  });
  const gerak = kini => { bingkai = 0; if (!jalan || !terlihat) return; if (!tahan) { sudut += Math.min(50, kini - lama) * .00011; letak(); } lama = kini; bingkai = requestAnimationFrame(gerak); };
  const mulai = () => { if (!bingkai && jalan && terlihat) { lama = performance.now(); bingkai = requestAnimationFrame(gerak); } };
  ruang.addEventListener("pointerover", e => { tahan = !!e.target.closest(".planet"); });
  ruang.addEventListener("pointerleave", () => { tahan = false; });
  ruang.addEventListener("focusin", () => { tahan = true; }); ruang.addEventListener("focusout", () => { tahan = false; });
  const intip = new IntersectionObserver(([e]) => { terlihat = e.isIntersecting; mulai(); });
  intip.observe(el); bersih.push(() => { intip.disconnect(); cancelAnimationFrame(bingkai); });
  tulis(); letak(); pilih(0);
  return el;
}

/* Garis posisi di tepi kiri, hanya di layar lebar */
export function relPosisi(daftar, bersih) {
  const isi = h("i"), titik = daftar.map(([id, t]) => h("a", { href: "#" + id, tabindex: -1 }, h("span", {}, t))), el = h("div.rel", { "aria-hidden": "true" }, h("div", {}, isi, titik));
  let antre = 0;
  const hitung = () => {
    antre = 0; const batas = innerHeight * .45, atas = daftar.map(([id]) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
    const n = atas.filter(y => y <= batas).length, awal = atas[n - 1] ?? -scrollY, akhir = atas[n] ?? document.documentElement.scrollHeight - scrollY - innerHeight * .55;
    const maju = n - 1 + Math.min(1, Math.max(0, (batas - awal) / Math.max(1, akhir - awal)));
    isi.style.setProperty("--maju", Math.max(0, Math.min(1, maju / (daftar.length - 1))));
    titik.forEach((a, i) => a.toggleAttribute("data-lewat", i < n)); el.classList.toggle("tampak", scrollY > innerHeight * 1.05);
  };
  const minta = () => { antre ||= requestAnimationFrame(hitung); };
  addEventListener("scroll", minta, { passive: true }); addEventListener("resize", minta);
  bersih.push(() => { removeEventListener("scroll", minta); removeEventListener("resize", minta); }); minta();
  return el;
}

export const sinar = () => h("div.sinar", { "aria-hidden": "true" }, h("span.lingkar"), logo("sinar-logo"));

// Permainan quiz: layar penuh, satu soal sekali tampil, langsung ketahuan benar atau salah.
// Kunci jawaban ada di database. Browser baru menerimanya setelah soal itu dijawab.
import { db, ambil } from "./db.js";
import { h, tenang, amanUrl, toast } from "./ui.js";

/* Percikan perak saat lulus */
export function rayakan(wadah = document.body) {
  if (tenang) return;
  const el = h("div.percik", { "aria-hidden": "true" }, Array.from({ length: 36 }, (_, i) => h("i", { style: `--a:${i * 10}deg;--j:${120 + Math.random() * 200}px;--w:${.7 + Math.random() * .6}s` })));
  wadah.append(el);
  setTimeout(() => el.remove(), 1600);
}

/* Bunyi pendek, dibuat langsung oleh browser. Bisa dimatikan */
const KUNCI_BUNYI = "bti-quiz-bunyi";
let suara, bunyi = true;
try { bunyi = localStorage.getItem(KUNCI_BUNYI) !== "mati"; } catch {}
function nada(...urutan) {
  if (!bunyi) return;
  try {
    suara ||= new AudioContext();
    urutan.forEach((f, i) => {
      const o = suara.createOscillator(), g = suara.createGain(), t = suara.currentTime + i * .1;
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
      o.connect(g).connect(suara.destination); o.start(t); o.stop(t + .24);
    });
  } catch {}
}

const PERINTAH = { pilihan: "Pilih satu jawaban", benar_salah: "Benar atau salah?", urutkan: "Ketuk sesuai urutan yang benar", jodohkan: "Jodohkan kiri dengan pasangannya di kanan", isian: "Ketik jawabanmu" };
const PUJIAN = ["Tepat sekali!", "Mantap!", "Benar!", "Keren!"];

/* judul: nama modul. lanjut: tombol setelah lulus. saatNilai dipanggil dengan {nilai, lulus} */
export async function mainQuiz(modul, { lanjut, saatNilai }) {
  const layar = h("section.kuis-isi"), kaki = h("div.kuis-kaki", { role: "status" }), maju = h("i"), beruntunEl = h("span.beruntun", { hidden: true });
  const tombolBunyi = h("button.kuis-ikon", { type: "button", onclick: () => { bunyi = !bunyi; try { localStorage.setItem(KUNCI_BUNYI, bunyi ? "nyala" : "mati"); } catch {} gambarBunyi(); nada(660); } });
  const gambarBunyi = () => { tombolBunyi.setAttribute("aria-label", bunyi ? "Matikan suara" : "Nyalakan suara"); tombolBunyi.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${bunyi ? "M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" : "M16 9.500l5 5M21 9.500l-5 5"}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`; };
  gambarBunyi();
  let soal = [], keliru = [], no = 0, beruntun = 0, terpanjang = 0, berjalan = false;
  const pergi = () => { if (!berjalan || confirm("Keluar dari quiz? Jawabanmu yang ini belum dinilai.")) d.close(); };
  const d = h("dialog.kuis", { "aria-label": "Quiz " + modul.judul }, h("header.kuis-atas", {}, h("button.kuis-ikon", { type: "button", "aria-label": "Keluar dari quiz", onclick: pergi }, "×"), h("div.kuis-maju", { role: "progressbar", "aria-label": "Kemajuan quiz", "aria-valuemin": 0 }, maju), beruntunEl, tombolBunyi), layar, kaki);
  d.oncancel = e => { e.preventDefault(); pergi(); };
  d.onclose = () => { clearInterval(jamSoal); d.remove(); document.documentElement.classList.remove("sedang-kuis"); };
  /* Tombol angka 1 sampai 4 memilih jawaban */
  d.onkeydown = e => { if (/^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey) layar.querySelectorAll(".kotak:not(:disabled)")[e.key - 1]?.click(); };
  document.body.append(d);
  document.documentElement.classList.add("sedang-kuis");
  d.showModal();

  const majukan = n => { maju.style.width = n / soal.length * 100 + "%"; maju.parentNode.setAttribute("aria-valuemax", soal.length); maju.parentNode.setAttribute("aria-valuenow", n); };
  async function mulai() {
    layar.replaceChildren(h("div.memuat", { role: "status", "aria-label": "Memuat" })); kaki.replaceChildren(); kaki.className = "kuis-kaki";
    keliru = []; clearInterval(jamSoal); beruntun = terpanjang = no = 0; beruntunEl.hidden = true;
    try { soal = await ambil(db.rpc("mulai_quiz", { p_modul: modul.id })); if (!soal.length) throw new Error("Modul ini belum punya soal."); }
    catch (e) { berjalan = false; layar.replaceChildren(h("h2", {}, "Quiz belum bisa dibuka"), h("p.redup", {}, e.message), h("div.baris", {}, h("button.btn", { type: "button", onclick: mulai }, "Coba lagi"), h("button.btn.garis", { type: "button", onclick: () => d.close() }, "Kembali"))); return; }
    berjalan = true; majukan(0); tanya();
  }

  /* Tiap bentuk soal: gambar jawabannya, panggil kirim(isi), lalu warnai() setelah dinilai */
  const PEMAIN = {
    ketuk(s, kirim) {
      const kotak = s.pilihan.map((t, i) => tombolKotak(t, i, e => { dipilih = e.currentTarget; dipilih.classList.add("terpilih"); kirim([t]); }));
      let dipilih;
      return { el: [h("div.kotak-kotak" + (s.jenis === "benar_salah" ? ".dua" : ""), {}, kotak)], kunci: v => { kotak.forEach(k => { k.disabled = v; }); if (!v) dipilih?.classList.remove("terpilih"); }, warnai: r => kotak.forEach(k => k.classList.add(k.lastChild.textContent === r.kunci[0] ? "pas" : k === dipilih ? "keliru" : "pudar")) };
    },
    urutkan(s, kirim, siap) {
      const dipilih = [], tempat = h("ol.tempat", { "aria-label": "Urutan jawabanmu" });
      const kotak = s.pilihan.map((t, i) => tombolKotak(t, i, () => { dipilih.push(i); kotak[i].disabled = true; nada(440 + dipilih.length * 60); gambar(); }));
      function gambar() {
        tempat.replaceChildren(...s.pilihan.map((_, n) => h("li" + (n < dipilih.length ? ".isi" : ""), {}, n < dipilih.length ? h("button", { type: "button", "aria-label": "Batalkan " + s.pilihan[dipilih[n]], onclick: () => { kotak[dipilih[n]].disabled = false; dipilih.splice(n, 1); gambar(); } }, s.pilihan[dipilih[n]]) : null)));
        siap(dipilih.length === s.pilihan.length && (() => kirim(dipilih.map(i => s.pilihan[i]))));
      }
      gambar();
      return { el: [tempat, h("div.kotak-kotak", {}, kotak)], kunci: v => { kotak.forEach((k, i) => { k.disabled = v || dipilih.includes(i); }); tempat.querySelectorAll("button").forEach(b => { b.disabled = v; }); }, warnai: r => tempat.querySelectorAll("li").forEach((li, n) => li.classList.add(n < dipilih.length && s.pilihan[dipilih[n]] === r.kunci[n] ? "pas" : "keliru")) };
    },
    jodohkan(s, kirim, siap) {
      const pasangan = new Map(); let aktif = 0;
      const kiri = s.kiri.map((t, i) => tombolKotak(t, i, () => { pasangan.delete(i); aktif = i; gambar(); }));
      const kanan = s.pilihan.map((t, j) => h("button.kotak.kanan", { type: "button", onclick: () => { for (const [a, b] of pasangan) if (b === j) pasangan.delete(a); pasangan.set(aktif, j); nada(440 + pasangan.size * 60); aktif = s.kiri.findIndex((_, i) => !pasangan.has(i)); gambar(); } }, h("kbd", {}), h("span", {}, t)));
      function gambar() {
        kiri.forEach((k, i) => { k.classList.toggle("aktif", i === aktif); k.setAttribute("aria-pressed", i === aktif); });
        kanan.forEach((k, j) => { const i = [...pasangan].find(x => x[1] === j)?.[0]; k.className = "kotak kanan" + (i === undefined ? "" : " w" + (i + 1)); k.firstChild.textContent = i === undefined ? "" : i + 1; k.disabled = aktif < 0; });
        siap(pasangan.size === s.kiri.length && (() => kirim(s.kiri.map((t, i) => t + " = " + s.pilihan[pasangan.get(i)]))));
      }
      gambar();
      return { el: [h("div.jodoh", {}, h("div", {}, kiri), h("div", {}, kanan))], kunci: v => { [...kiri, ...kanan].forEach(k => { k.disabled = v; }); if (!v) gambar(); }, warnai: r => kiri.forEach((k, i) => { const j = pasangan.get(i), pas = j !== undefined && r.kunci.includes(s.kiri[i] + " = " + s.pilihan[j]); [k, kanan[j]].forEach(x => x?.classList.add(pas ? "pas" : "keliru")); }) };
    },
    isian(s, kirim, siap) {
      const isi = h("input", { type: "text", maxlength: 120, autocomplete: "off", autocapitalize: "off", spellcheck: false, placeholder: "Tulis di sini", "aria-label": "Jawabanmu", oninput: () => siap(isi.value.trim() && (() => kirim([isi.value.trim()])), true) });
      const form = h("form.isian", { onsubmit: e => { e.preventDefault(); if (isi.value.trim() && !isi.disabled) kirim([isi.value.trim()]); } }, isi);
      siap(false);
      return { el: [form], fokus: isi, kunci: v => { isi.disabled = v; }, warnai: r => form.classList.add(r.benar ? "pas" : "keliru") };
    }
  };
  const tombolKotak = (t, i, onclick) => h("button.kotak.w" + (i + 1), { type: "button", onclick }, h("kbd", {}, i + 1), h("span", {}, t));
  const kunciTeks = (s, r) => ["urutkan", "jodohkan"].includes(s.jenis) ? h(s.jenis === "urutkan" ? "ol" : "ul", {}, r.kunci.map(t => h("li", {}, t))) : h("p", {}, "Jawabannya: " + r.kunci[0]);

  let jamSoal;
  function tanya() {
    const s = soal[no];
    let terkirim = false;
    clearInterval(jamSoal);
    kaki.replaceChildren(); kaki.className = "kuis-kaki";
    const siap = (kerja, diam) => { if (!kerja) return kaki.replaceChildren(); const b = h("button.btn", { type: "button", onclick: kerja }, "Periksa"); kaki.replaceChildren(b); if (!diam) b.focus(); };
    async function kirim(isi, habis) {
      if (terkirim) return;
      terkirim = true; clearInterval(jamSoal); main.kunci(true); kaki.querySelectorAll("button").forEach(b => { b.disabled = true; });
      let r;
      try { r = await ambil(db.rpc("jawab_quiz", { p_soal: s.id, p_jawaban: isi })); }
      catch (e) {
        if (!d.isConnected) return;
        if (/Mulai quiz dulu|baru saja diubah/.test(e.message)) { toast(e.message, true); return mulai(); }
        terkirim = false; main.kunci(false);
        return kaki.replaceChildren(h("p.salah-teks", { role: "alert" }, e.message), h("button.btn", { type: "button", onclick: () => kirim(isi, habis) }, "Kirim ulang"));
      }
      if (!d.isConnected) return;
      beruntun = r.benar ? beruntun + 1 : 0; terpanjang = Math.max(terpanjang, beruntun);
      beruntunEl.hidden = beruntun < 2; beruntunEl.textContent = beruntun + " beruntun";
      if (!r.benar) keliru.push([s, r]);
      r.benar ? nada(660, 880) : nada(260, 200);
      layar.classList.add(r.benar ? "benar" : "salah");
      main.warnai(r); majukan(no + 1);
      const terus = h("button.btn", { type: "button", onclick: () => { if (r.selesai) akhir(r); else if (no + 1 < soal.length) { no++; tanya(); } else mulai(); } }, r.selesai ? "Lihat hasil" : "Lanjut");
      kaki.className = "kuis-kaki " + (r.benar ? "benar" : "salah");
      kaki.replaceChildren(h("div", {}, h("b", {}, r.benar ? PUJIAN[no % PUJIAN.length] : habis ? "Waktu habis" : "Belum tepat"), r.benar ? null : kunciTeks(s, r), r.penjelasan ? h("p", {}, r.penjelasan) : null), terus);
      terus.focus();
    }
    const main = (PEMAIN[s.jenis] || PEMAIN.ketuk)(s, kirim, siap), sisa = h("i"), waktu = modul.detik_per_soal ? h("div.kuis-waktu", { role: "timer", "aria-label": "Sisa waktu" }, h("div", {}, sisa), h("b", {}, modul.detik_per_soal)) : null;
    layar.className = "kuis-isi";
    layar.replaceChildren(...[waktu, h("p.kuis-perintah", {}, `Soal ${no + 1} dari ${soal.length}. ${PERINTAH[s.jenis] || PERINTAH.pilihan}`), h("h2", { tabindex: "-1" }, s.pertanyaan), amanUrl(s.gambar) ? h("img.kuis-gambar", { src: s.gambar, alt: "" }) : null, ...main.el].filter(Boolean));
    (main.fokus || layar.querySelector("h2")).focus();
    if (!tenang) layar.animate([{ opacity: 0, transform: "translateX(40px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    if (waktu) {
      const batas = Date.now() + modul.detik_per_soal * 1000;
      const detak = () => {
        if (!d.isConnected) return clearInterval(jamSoal);
        const t = Math.max(0, batas - Date.now()), n = Math.ceil(t / 1000);
        sisa.style.width = t / modul.detik_per_soal / 10 + "%"; waktu.lastChild.textContent = n; waktu.classList.toggle("mepet", n <= 5);
        if (!t) kirim([], true);
      };
      detak(); jamSoal = setInterval(detak, 200);
    }
  }

  function akhir(r) {
    berjalan = false; saatNilai(r); beruntunEl.hidden = true;
    kaki.replaceChildren(); kaki.className = "kuis-kaki";
    const bintang = r.nilai === 100 ? 3 : r.lulus ? 2 : r.nilai >= 40 ? 1 : 0;
    layar.className = "kuis-isi tamat" + (r.lulus ? " lulus" : "");
    layar.replaceChildren(h("div.bintang", { role: "img", "aria-label": bintang + " dari 3 bintang" }, [1, 2, 3].map(n => { const b = h("i" + (n <= bintang ? ".dapat" : ""), { style: `--n:${n}` }); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1.500l3.200 6.800 7.300.9-5.400 5.100 1.400 7.300L12 18l-6.500 3.600 1.400-7.300L1.500 9.200l7.300-.9z"/></svg>'; return b; })),
      h("h2", { tabindex: "-1" }, r.lulus ? "Lulus!" : "Sedikit lagi!"), h("p.redup", {}, r.lulus ? "Tahap berikutnya sudah terbuka untukmu." : "Butuh nilai minimal 70. Coba lagi, soalnya diacak ulang."),
      h("dl.skor", {}, [["Nilai", r.nilai], ["Benar", `${r.jumlah_benar} / ${r.jumlah}`], ["Beruntun", terpanjang]].map(([t, v]) => h("div", {}, h("dt", {}, t), h("dd", {}, v)))),
      h("div.baris", {}, [r.lulus ? lanjut() : null, h("button.btn" + (r.lulus ? ".garis" : ""), { type: "button", onclick: mulai }, r.lulus ? "Main lagi" : "Coba lagi"), h("button.btn.garis", { type: "button", onclick: () => d.close() }, r.lulus ? "Tutup" : "Pelajari lagi")].filter(Boolean)),
      keliru.length ? h("details.ulasan", { open: !r.lulus }, h("summary", {}, `Lihat ${keliru.length} soal yang belum tepat`), h("ol", {}, keliru.map(([s, x]) => h("li", {}, h("b", {}, s.pertanyaan), kunciTeks(s, x), x.penjelasan ? h("p.redup", {}, x.penjelasan) : null)))) : "");
    layar.querySelector("h2").focus();
    if (r.lulus) { nada(523, 659, 784, 1047); rayakan(d); } else nada(392, 330);
  }
  await mulai();
}

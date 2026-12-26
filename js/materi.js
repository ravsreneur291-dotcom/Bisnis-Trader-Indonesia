// File materi: jenis yang boleh, dan penampilnya untuk member (PDF, gambar, audio, video, file lain)
import { db, ambil } from "./db.js";
import { h, proses } from "./ui.js";

export const MAKS_MB = 50;
const JENIS = { pdf: ["pdf"], gambar: ["png", "jpg", "jpeg", "webp", "gif"], audio: ["mp3", "m4a", "wav", "ogg"], video: ["mp4", "webm"], slide: ["ppt", "pptx", "key", "odp"], dokumen: ["doc", "docx", "odt", "txt", "rtf"], tabel: ["xls", "xlsx", "csv", "ods"], arsip: ["zip", "rar"] };
export const NAMA_JENIS = { pdf: "PDF", gambar: "Gambar", audio: "Audio", video: "Video", slide: "PowerPoint", dokumen: "Dokumen", tabel: "Excel", arsip: "ZIP" };
export const TERIMA = Object.values(JENIS).flat().map(x => "." + x).join(",");
export const jenisFile = nama => { const e = (String(nama).match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase(); return Object.keys(JENIS).find(k => JENIS[k].includes(e)) || ""; };
export const ukuranFile = b => !b ? "" : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1048576).toFixed(1).replace(".", ",") + " MB";
/* null kalau boleh, kalimat penjelasan kalau tidak */
export function tolakFile(f) {
  if (!jenisFile(f.name)) return `"${f.name}" tidak didukung. Pakai PDF, PowerPoint, Word, Excel, gambar, audio, video, atau ZIP.`;
  if (!f.size) return `"${f.name}" kosong.`;
  if (f.size > MAKS_MB * 1048576) return `"${f.name}" ${ukuranFile(f.size)}, maksimal ${MAKS_MB} MB. ${jenisFile(f.name) === "video" ? "Unggah videonya ke YouTube, lalu tempel link-nya." : "Kecilkan dulu filenya."}`;
  return null;
}
export const ikonFile = nama => h("span.ikon-file.j-" + (jenisFile(nama) || "arsip"), { "aria-hidden": "true" }, ({ pdf: "PDF", gambar: "IMG", audio: "MP3", video: "MP4", slide: "PPT", dokumen: "DOC", tabel: "XLS", arsip: "ZIP" })[jenisFile(nama)] || "FILE");

const alamat = async (path, unduh) => (await ambil(db.storage.from("materi").createSignedUrl(path, 7200, unduh ? { download: unduh } : undefined))).signedUrl;
function tombolUnduh(f) {
  const b = h("button.btn.garis.kecil", { type: "button", onclick: () => proses(b, "Menyiapkan...", async () => { const a = h("a", { href: await alamat(f.path, f.nama), download: f.nama }); document.body.append(a); a.click(); a.remove(); }) }, "Unduh");
  return b;
}

/* ---------- PDF: digambar per halaman, jadi terbuka di HP maupun laptop ---------- */
let pdfTerbuka = [];
export const tutupPdf = () => { pdfTerbuka.forEach(t => t.destroy()); pdfTerbuka = []; };
async function bukaPdf(f) {
  const pdfjs = await import("../vendor/pdf.js");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.js", import.meta.url).href;
  const tugas = pdfjs.getDocument({ url: await alamat(f.path), isEvalSupported: false });
  pdfTerbuka.push(tugas);
  const doc = await tugas.promise, awal = (await doc.getPage(1)).getViewport({ scale: 1 });
  const nomor = h("span", { role: "status" }), gulung = h("div.pdf-gulung", { tabindex: 0, "aria-label": f.nama }), el = h("div.pdf");
  let zum = 1;
  const lembar = Array.from({ length: doc.numPages }, (_, i) => h("div.pdf-lembar", { "data-no": i + 1, role: "img", "aria-label": "Halaman " + (i + 1), style: `aspect-ratio:${awal.width}/${awal.height}` }));
  async function gambar(d) {
    const tanda = d.tanda = {}, hal = await doc.getPage(+d.dataset.no);
    if (d.tanda !== tanda) return;
    const asli = hal.getViewport({ scale: 1 }), v = hal.getViewport({ scale: d.clientWidth / asli.width * Math.min(devicePixelRatio || 1, 2) }), c = h("canvas", { width: Math.round(v.width), height: Math.round(v.height) });
    d.style.aspectRatio = asli.width + "/" + asli.height;
    await hal.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
    if (d.tanda === tanda) d.replaceChildren(c);
  }
  /* Hanya halaman di dekat layar yang digambar, supaya PDF tebal tetap ringan */
  const intip = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) gambar(e.target).catch(() => {}); else { e.target.tanda = null; e.target.replaceChildren(); } }), { root: gulung, rootMargin: "120% 0px" });
  const hitung = () => { const t = gulung.scrollTop + gulung.clientHeight / 2, i = lembar.findLastIndex(d => d.offsetTop <= t); nomor.textContent = `Halaman ${Math.max(0, i) + 1} dari ${doc.numPages}`; };
  gulung.onscroll = hitung;
  const perbesar = n => { const posisi = gulung.scrollTop / gulung.scrollHeight; zum = Math.min(3, Math.max(1, zum + n)); gulung.style.setProperty("--zum", zum); gulung.scrollTop = posisi * gulung.scrollHeight; intip.disconnect(); lembar.forEach(d => intip.observe(d)); kecil.disabled = zum === 1; besar.disabled = zum === 3; };
  const kecil = h("button.kuis-ikon", { type: "button", "aria-label": "Perkecil", disabled: true, onclick: () => perbesar(-.5) }, "−"), besar = h("button.kuis-ikon", { type: "button", "aria-label": "Perbesar", onclick: () => perbesar(.5) }, "+");
  const penuh = el.requestFullscreen ? h("button.btn.garis.kecil", { type: "button", onclick: () => document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen() }, "Layar penuh") : null;
  el.onfullscreenchange = () => { penuh.replaceChildren(document.fullscreenElement ? "Tutup layar penuh" : "Layar penuh"); perbesar(0); };
  gulung.append(...lembar);
  el.append(...[h("div.pdf-alat", {}, nomor, h("span.pdf-zum", {}, kecil, besar), penuh, tombolUnduh(f)), gulung].filter(Boolean));
  requestAnimationFrame(() => { lembar.forEach(d => intip.observe(d)); hitung(); });
  return el;
}

/* Semua file satu materi. PDF pertama langsung terbuka. */
export function tampilFile(daftar) {
  let pdfPertama = true;
  return h("div.file-file", {}, daftar.map(f => {
    const j = jenisFile(f.path), isi = h("div.file-isi"), kotak = h("section.file", { "aria-label": f.nama }, h("div.file-kepala", {}, ikonFile(f.path), h("div", {}, h("b", {}, f.nama), h("small", {}, [NAMA_JENIS[j] || "File", ukuranFile(f.ukuran)].filter(Boolean).join(", ")))), isi);
    const gagal = e => isi.replaceChildren(h("p.salah-teks", {}, "File belum bisa dibuka. " + e.message), tombolUnduh(f));
    const muat = async buat => { isi.replaceChildren(h("div.memuat.kecil", { role: "status", "aria-label": "Memuat file" })); try { isi.replaceChildren(await buat()); } catch (e) { if (isi.isConnected) gagal(e); } };
    if (j === "pdf") {
      const buka = () => muat(() => bukaPdf(f));
      if (pdfPertama) { pdfPertama = false; buka(); } else isi.append(h("div.baris", {}, h("button.btn.kecil", { type: "button", onclick: buka }, "Baca di sini"), tombolUnduh(f)));
    } else if (j === "gambar") muat(async () => h("img.file-gambar", { src: await alamat(f.path), alt: f.nama }));
    else if (j === "audio" || j === "video") muat(async () => h(j, { src: await alamat(f.path), controls: true, playsinline: true, preload: "metadata" }));
    else kotak.querySelector(".file-kepala").append(tombolUnduh(f));
    return kotak;
  }));
}

// Gambar bergerak di halaman depan: candlestick dan tumpukan koin (ilustrasi, bukan data pasar)
import { tenang } from "./ui.js";
const NAIK = "#e6e8ea", TURUN = "#6f767d";

export function pasangGrafik(svg) {
  const mulai = performance.now(), hero = svg.parentElement;
  const cari = s => svg.querySelector(s);
  let akhir = null, lilin = [];

  function gambar() {
    const W = svg.clientWidth, H = svg.clientHeight, kecil = W < 940;
    if (!W) return;
    const langkah = kecil ? 21 : 32, n = Math.ceil(W / langkah) + 1, lebar = langkah * .6;
    let bibit = 11;
    const acak = () => (bibit = bibit * 16807 % 2147483647) / 2147483647;
    // Mendatar di bawah teks, lalu naik ke kanan atas
    const dasar = H - (kecil ? 62 : 90), puncak = kecil ? H - 215 : H * .2;
    const arah = x => dasar - (dasar - puncak) * Math.pow(Math.max(0, (x / W - (kecil ? .1 : .4)) / (kecil ? .9 : .6)), 1.45);
    let lalu = arah(0), isi = "", tengah = [];
    const lewat = performance.now() - mulai;
    lilin = [];
    for (let i = 0; i < n; i++) {
      const x = i * langkah + langkah / 2, ujung = x + langkah > W - (kecil ? 14 : 50), ayun = kecil ? 26 : 44;
      let tutup = arah(x) + (acak() - .5) * ayun;
      if (i % 4 === 2) tutup = lalu + 8 + acak() * ayun * .4;
      tutup = Math.min(tutup, H - 34);
      if (ujung) tutup = Math.min(tutup, lalu - 24);
      const naik = tutup <= lalu, y = Math.min(lalu, tutup), t = Math.max(4, Math.abs(lalu - tutup)), c = naik ? NAIK : TURUN;
      const atas = y - 6 - acak() * 16, bawah = Math.min(H - 24, y + t + 6 + acak() * 14);
      lilin.push({ x, y: tutup, naik });
      isi += `<g class="lilin${ujung ? " akhir" : ""}" style="animation-delay:${Math.round(350 + i * 28 - lewat)}ms"><line x1="${x}" x2="${x}" y1="${atas}" y2="${bawah}" stroke="${c}" stroke-width="2"/><rect x="${x - lebar / 2}" y="${y}" width="${lebar}" height="${t}" rx="1.5" fill="${naik ? "url(#perak)" : "#1c2023"}" stroke="${c}" stroke-width="1.5"/></g>`;
      tengah.push([x, (lalu + tutup) / 2]);
      if (ujung) {
        akhir = { buka: lalu, tutup };
        isi += `<line class="garis-harga" x1="${x}" x2="${W}" y1="${tutup}" y2="${tutup}" stroke="${NAIK}" stroke-width="1.5" stroke-dasharray="4 5"/>`;
        break;
      }
      lalu = tutup;
    }
    const rata = tengah.map((p, i) => { const s = tengah.slice(Math.max(0, i - 5), i + 1); return p[0] + "," + s.reduce((a, b) => a + b[1], 0) / s.length; });
    svg.innerHTML = `<defs><linearGradient id="perak"><stop stop-color="#fff"/><stop offset=".45" stop-color="#b3b8bd"/><stop offset="1" stop-color="#eceeef"/></linearGradient></defs>
      <polyline class="rata" style="animation-delay:${Math.round(300 - lewat)}ms" pathLength="1" points="${rata.join(" ")}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>${isi}
      <g class="bidik" opacity="0" stroke="#fff" stroke-opacity=".5" stroke-dasharray="3 5"><line y1="0" y2="${H}"/><line x1="0" x2="${W}"/><circle r="6" fill="#060708" stroke-opacity="1" stroke-width="2" stroke-dasharray="none"/><text fill="#fff" stroke="none" font-size="14" font-weight="600"></text></g>`;
  }

  function denyut() {
    const g = cari(".akhir");
    if (!g || document.hidden || !akhir) return;
    const y = akhir.tutup + (Math.random() - .5) * 34, naik = y <= akhir.buka, c = naik ? NAIK : TURUN;
    const r = g.querySelector("rect"), l = g.querySelector("line"), p = cari(".garis-harga");
    r.setAttribute("fill", naik ? "url(#perak)" : "#1c2023"); r.setAttribute("stroke", c); l.setAttribute("stroke", c);
    r.style.y = Math.min(y, akhir.buka) + "px"; r.style.height = Math.max(4, Math.abs(y - akhir.buka)) + "px";
    p.setAttribute("y1", y); p.setAttribute("y2", y);
  }

  hero.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !lilin.length) return;
    const x = e.clientX - hero.getBoundingClientRect().left;
    const c = lilin.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), balik = c.x > hero.clientWidth - 90;
    const [tegak, datar] = svg.querySelectorAll(".bidik line"), bulat = cari(".bidik circle"), teks = cari(".bidik text");
    const isi = (el, o) => Object.entries(o).forEach(([k, v]) => el.setAttribute(k, v));
    isi(tegak, { x1: c.x, x2: c.x }); isi(datar, { y1: c.y, y2: c.y }); isi(bulat, { cx: c.x, cy: c.y });
    isi(teks, { x: c.x + (balik ? -14 : 14), y: c.y - 14, "text-anchor": balik ? "end" : "start" });
    teks.textContent = c.naik ? "Naik" : "Turun";
    cari(".bidik").setAttribute("opacity", 1);
  });
  hero.addEventListener("pointerleave", () => cari(".bidik")?.setAttribute("opacity", 0));
  const ukur = new ResizeObserver(gambar);
  ukur.observe(svg);
  const jam = tenang ? 0 : setInterval(denyut, 1100);
  return () => { ukur.disconnect(); clearInterval(jam); };
}

export function pasangKoin(svg) {
  function gambar() {
    const W = svg.clientWidth, H = svg.clientHeight, n = W < 600 ? 5 : 9;
    if (!W) return;
    const petak = W / n, rx = petak * .4, ry = rx * .27, t = Math.max(7, rx * .24), maks = Math.floor((H - ry * 2 - 6) / t);
    const tinggi = n === 5 ? [.16, .22, .5, .64, 1] : [.16, .27, .22, .38, .5, .43, .64, .8, 1];
    let isi = "";
    tinggi.forEach((p, i) => {
      const jumlah = Math.max(2, Math.round(maks * p));
      for (let k = 0; k < jumlah; k++) {
        const x = petak * (i + .5) + Math.sin(k * 2.3 + i) * rx * .045, y = H - k * t;
        isi += `<g style="animation-delay:${i * 90 + k * 38}ms"><path d="M${x - rx} ${y - t}v${t}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-t}z" fill="#24282c"/><path d="M${x - rx} ${y - t}v${t}a${rx} ${ry} 0 0 0 ${rx * .75} ${ry * .93}v${-t}z" fill="#7d858c"/><ellipse cx="${x}" cy="${y - t}" rx="${rx}" ry="${ry}" fill="#cfd4d8" stroke="#5b6269" stroke-width=".8"/>`;
        if (k === jumlah - 1) isi += `<ellipse cx="${x}" cy="${y - t}" rx="${rx * .78}" ry="${ry * .76}" fill="none" stroke="#4b5157" stroke-width="1.5"/><text x="${x}" y="${(y - t) * 2}" transform="scale(1 .5)" text-anchor="middle" dominant-baseline="central" font-size="${rx * .5}" font-weight="800" fill="#23272b">Rp</text>`;
        isi += "</g>";
      }
    });
    svg.innerHTML = isi;
  }
  const ukur = new ResizeObserver(gambar);
  ukur.observe(svg);
  const lihat = new IntersectionObserver(l => {
    if (!l.some(e => e.isIntersecting)) return;
    svg.classList.add("jalan");
    setTimeout(() => svg.classList.add("diam"), 3500);
    lihat.disconnect();
  }, { threshold: .3 });
  lihat.observe(svg);
  return () => { ukur.disconnect(); lihat.disconnect(); };
}

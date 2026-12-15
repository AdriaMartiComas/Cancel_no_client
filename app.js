/* Les cancel·lacions que no són de clients - lògica dels gràfics.
   Dades: window.DADES (data.js, generat per exporta_dades.R). */

const D = window.DADES;
const css = getComputedStyle(document.documentElement);
const C = {
  tinta: css.getPropertyValue("--tinta").trim(),
  tinta2: css.getPropertyValue("--tinta-2").trim(),
  tinta3: css.getPropertyValue("--tinta-3").trim(),
  linia: css.getPropertyValue("--linia").trim(),
  context: css.getPropertyValue("--context").trim(),
  contextClar: css.getPropertyValue("--context-clar").trim(),
  accent: css.getPropertyValue("--accent").trim(),
  superficie: css.getPropertyValue("--superficie").trim(),
  font: css.getPropertyValue("--font-titols").trim(),
};

// Taxa de cancel·lació amb totes les reserves i sense els blocs no reemborsables
const taxaTotes = (r) => r.canc / r.n;
const taxaSense = (r) => (r.canc - r.canc_nr) / (r.n - r.n_nr);
const pct = (v, dec = 0) => (v * 100).toLocaleString("ca-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + " %";
const mil = (v) => v.toLocaleString("ca-ES");
const dataCat = (s) => new Date(s + "T00:00:00").toLocaleDateString("ca-ES", { day: "numeric", month: "short", year: "numeric" });

// ---- Configuració comuna de Plotly -------------------------------------------
// Noms de mesos i dies en català per als eixos de dates
Plotly.register({
  moduleType: "locale",
  name: "ca",
  dictionary: {},
  format: {
    days: ["Diumenge", "Dilluns", "Dimarts", "Dimecres", "Dijous", "Divendres", "Dissabte"],
    shortDays: ["Dg", "Dl", "Dt", "Dc", "Dj", "Dv", "Ds"],
    months: ["Gener", "Febrer", "Març", "Abril", "Maig", "Juny", "Juliol", "Agost", "Setembre", "Octubre", "Novembre", "Desembre"],
    shortMonths: ["Gen", "Febr", "Març", "Abr", "Maig", "Juny", "Jul", "Ag", "Set", "Oct", "Nov", "Des"],
    date: "%d/%m/%Y",
    decimal: ",",
    thousands: "."
  }
});
const CONFIG = { displayModeBar: false, responsive: true, locale: "ca" };
const eix = (extra = {}) => ({
  gridcolor: C.linia, linecolor: C.linia, zeroline: false,
  tickfont: { color: C.tinta2, size: 13 }, fixedrange: true, ...extra,
});
const base = (extra = {}) => ({
  font: { family: C.font, color: C.tinta, size: 14 },
  paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
  margin: { l: 10, r: 20, t: 10, b: 30 },
  showlegend: false,
  hoverlabel: { bgcolor: "#fff", bordercolor: C.linia, font: { family: C.font, color: C.tinta, size: 13 } },
  ...extra,
});

function taula(id, capcalera, files) {
  const th = capcalera.map(([t, n]) => `<th class="${n ? "n" : ""}">${t}</th>`).join("");
  const tr = files.map((f) => "<tr>" + f.map((v, i) => `<td class="${capcalera[i][1] ? "n" : ""}">${v}</td>`).join("") + "</tr>").join("");
  document.getElementById(id).innerHTML = `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

// ---- 1. Taxa global i per hotel ----------------------------------------------
function dibuixa1() {
  const r = D.resum[0];
  document.getElementById("kpi-global").textContent = pct(taxaTotes(r));
  document.getElementById("kpi-n").textContent = mil(r.n);

  const h = [...D.hotels].reverse();
  const v = h.map(taxaTotes);
  Plotly.newPlot("g1", [{
    type: "bar", orientation: "h", x: v, y: h.map((d) => d.nom),
    marker: { color: C.context },
    text: v.map((t) => pct(t)), textposition: "outside", cliponaxis: false,
    textfont: { color: C.tinta, size: 15 },
    customdata: h.map((d) => d.n),
    hovertemplate: "<b>%{y}</b><br>Cancel·lació: %{x:.1%}<br>Reserves: %{customdata:,}<extra></extra>",
    width: 0.55,
  }], base({
    xaxis: eix({ range: [0, 0.75], tickformat: ".0%", showgrid: true }),
    yaxis: eix({ automargin: true, ticksuffix: "  ", tickfont: { size: 15, color: C.tinta } }),
    separators: ", ",
  }), CONFIG);

  taula("t1", [["Hotel"], ["Reserves", 1], ["Cancel·lades", 1], ["Taxa", 1]],
    D.hotels.map((d) => [d.nom, mil(d.n), mil(d.canc), pct(taxaTotes(d), 1)]));
}

// ---- 2. Per país (ordre fix: el de "totes les reserves") ---------------------
function dibuixa2() {
  const p = [...D.paisos].reverse();   // ordenats de més a menys a dalt
  const v = p.map(taxaTotes);
  Plotly.newPlot("g2", [{
    type: "bar", orientation: "h", x: v, y: p.map((d) => d.nom),
    marker: { color: p.map((d) => d.country === "PRT" ? C.tinta2 : C.contextClar) },
    text: p.map((d, i) => d.country === "PRT" ? "<b>" + pct(v[i]) + "</b>" : pct(v[i])),
    textposition: "outside", cliponaxis: false, textfont: { color: C.tinta2, size: 13 },
    customdata: p.map((d) => d.n),
    hovertemplate: "<b>%{y}</b><br>Cancel·lació: %{x:.1%}<br>Reserves: %{customdata:,}<extra></extra>",
  }], base({
    xaxis: eix({ range: [0, 0.7], tickformat: ".0%" }),
    yaxis: eix({ automargin: true, ticksuffix: "  " }),
    bargap: 0.3, separators: ", ",
  }), CONFIG);

  taula("t2", [["País"], ["Reserves", 1], ["Taxa", 1]],
    D.paisos.map((d) => [d.nom, mil(d.n), pct(taxaTotes(d), 1)]));
}

// ---- 3. Per tipus de dipòsit ---------------------------------------------------
function dibuixa3() {
  const etiquetes = { "No Deposit": "Sense dipòsit", "Non Refund": "No reemborsable" };
  const d = D.diposit.filter((x) => x.deposit_type in etiquetes).reverse();
  const v = d.map((x) => x.canc / x.n);
  Plotly.react("g3", [{
    type: "bar", orientation: "h", x: v, y: d.map((x) => etiquetes[x.deposit_type]),
    marker: { color: d.map((x) => x.deposit_type === "Non Refund" ? C.accent : C.context) },
    text: v.map((t) => pct(t, 1)), textposition: "outside", cliponaxis: false,
    textfont: { size: 16, color: C.tinta },
    customdata: d.map((x) => x.n),
    hovertemplate: "<b>%{y}</b><br>Cancel·lació: %{x:.1%}<br>Reserves: %{customdata:,}<extra></extra>",
    width: 0.55,
  }], base({
    xaxis: eix({ range: [0, 1.15], tickformat: ".0%", tickvals: [0, .25, .5, .75, 1] }),
    yaxis: eix({ automargin: true, ticksuffix: "  ", tickfont: { size: 15, color: C.tinta } }),
    separators: ", ",
  }), CONFIG);

  taula("t3", [["Dipòsit"], ["Reserves", 1], ["Cancel·lades", 1], ["Taxa", 1]],
    D.diposit.map((x) => [etiquetes[x.deposit_type] || "Reemborsable (omesa)", mil(x.n), mil(x.canc), pct(x.canc / x.n, 1)]));
}

// ---- 4. Cancel·lacions per dia --------------------------------------------------
function dibuixa4() {
  const x = D.diari.map((d) => d.data);
  const pic = D.pics[0];
  Plotly.newPlot("g4", [
    { type: "bar", name: "Altres cancel·lacions", x, y: D.diari.map((d) => d.altres),
      marker: { color: C.contextClar }, hovertemplate: "%{y:,}<extra>Altres</extra>" },
    { type: "bar", name: "No reemborsables", x, y: D.diari.map((d) => d.nr),
      marker: { color: C.accent }, hovertemplate: "%{y:,}<extra>No reemborsables</extra>" },
  ], base({
    barmode: "stack", bargap: 0,
    showlegend: true, legend: { orientation: "h", x: 0, y: 1.12, font: { size: 13, color: C.tinta2 } },
    margin: { l: 10, r: 20, t: 40, b: 30 },
    hovermode: "x unified",
    xaxis: eix({ type: "date", tickformat: "%b %Y", hoverformat: "%d/%m/%Y", showgrid: false }),
    yaxis: eix({ automargin: true, title: { text: "Cancel·lacions per dia", font: { size: 13, color: C.tinta2 } } }),
    annotations: [{
      x: pic.data, y: pic.n, xref: "x", yref: "y",
      text: `<b>21/10/2015</b><br>${mil(pic.n_agent)} reserves<br>d'una sola agència`,
      showarrow: true, arrowhead: 0, arrowcolor: C.tinta3, ax: 70, ay: 10,
      align: "left", font: { size: 13, color: C.tinta },
    }],
    separators: ", ",
  }), CONFIG);

  document.getElementById("pic-agent").textContent = mil(pic.n_agent);
  document.getElementById("pic-dates").textContent = pic.dates_arribada;

  const seg = { "Groups": "Grups", "Offline TA/TO": "Agències tradicionals", "Online TA": "Agències en línia" };
  taula("t4", [["Dia de la cancel·lació"], ["No reemborsables", 1], ["De l'agència principal", 1], ["Segment"], ["Dates d'arribada", 1]],
    D.pics.map((p) => [dataCat(p.data), mil(p.n),
      mil(p.n_agent) + (p.agent === "NULL" ? " (sense agència)" : ` (agent ${p.agent})`),
      seg[p.segment] || p.segment, p.dates_arribada]));
}

// ---- 5. Perfil de les reserves ---------------------------------------------------
function dibuixa5() {
  const ind = [
    ["pct_blocs5", "Forma part d'un bloc de 5 o més"],
    ["cancel_previes", "Ha cancel·lat abans"],
    ["canvis", "Modifica la reserva"],
    ["aparcament", "Demana aparcament"],
    ["peticions", "Fa peticions especials"],
  ];
  const nd = D.perfil.find((p) => p.deposit_type === "No Deposit");
  const nr = D.perfil.find((p) => p.deposit_type === "Non Refund");
  const traca = (p, nom, color) => ({
    type: "bar", orientation: "h", name: nom,
    y: ind.map((i) => i[1]), x: ind.map((i) => p[i[0]]),
    marker: { color },
    text: ind.map((i) => pct(p[i[0]], p[i[0]] < 0.01 ? 1 : 0)), textposition: "outside", cliponaxis: false,
    textfont: { size: 13, color: C.tinta2 },
    hovertemplate: `<b>%{y}</b><br>${nom}: %{x:.1%}<extra></extra>`,
  });
  Plotly.newPlot("g5", [traca(nd, "Sense dipòsit", C.context), traca(nr, "No reemborsable", C.accent)], base({
    barmode: "group", bargap: 0.35, bargroupgap: 0.08,
    showlegend: true, legend: { orientation: "h", x: 0, y: 1.1, traceorder: "reversed", font: { size: 13, color: C.tinta2 } },
    margin: { l: 10, r: 40, t: 30, b: 30 },
    xaxis: eix({ range: [0, 1.08], tickformat: ".0%" }),
    yaxis: eix({ automargin: true, ticksuffix: "  ", autorange: "reversed" }),
    separators: ", ",
  }), CONFIG);

  taula("t5", [["Indicador"], ["Sense dipòsit", 1], ["No reemborsable", 1]],
    ind.map(([k, nom]) => [nom, pct(nd[k], 1), pct(nr[k], 1)]));
}

// ---- 6. Selector «totes / sense blocs» --------------------------------------------
// Files: els dos hotels, els dos orígens i els 5 països estrangers amb més reserves.
// L'ordre és fix i no canvia en prémer el selector: així es veu què es mou.
const FILES6 = [
  ...D.hotels.map((h) => ({ nom: h.nom, r: h })),
  ...D.origen.slice().reverse().map((o) => ({
    nom: o.origen === "Portugal" ? "Clients de Portugal" : "Clients de fora de Portugal", r: o })),
  ...D.paisos.filter((p) => p.country !== "PRT").sort((a, b) => b.n - a.n).slice(0, 5)
    .map((p) => ({ nom: p.nom, r: p })),
];
let mode6 = "totes";

function dibuixa6(animat = false) {
  const city = D.hotels.find((h) => h.hotel === "City Hotel");
  document.getElementById("kpi-pes").textContent = pct(city.canc_nr / city.canc);

  const sense = mode6 === "sense";
  const noms = FILES6.map((f) => f.nom);
  const abans = FILES6.map((f) => taxaTotes(f.r));
  const ara = FILES6.map((f) => sense ? taxaSense(f.r) : taxaTotes(f.r));
  // Les files on treure els blocs canvia la taxa més de 5 punts es destaquen
  const canvia = FILES6.map((f) => taxaTotes(f.r) - taxaSense(f.r) > 0.05);

  // En mode «sense», les files que canvien porten el número dins la barra (en blanc)
  // i el valor anterior en vermell, al costat de la marca: així no se sobreposen.
  const dins = ara.map((v, i) => sense && canvia[i]);
  const barres = {
    type: "bar", orientation: "h", x: ara, y: noms,
    marker: { color: canvia.map((c) => c ? C.tinta2 : C.contextClar) },
    text: ara.map((v, i) => dins[i] ? `<b>${pct(v)}</b>` : pct(v)),
    textposition: dins.map((d) => d ? "inside" : "outside"),
    insidetextanchor: "end",
    textfont: { size: 13, color: dins.map((d) => d ? "#fff" : C.tinta) },
    cliponaxis: false,
    customdata: FILES6.map((f) => sense ? f.r.n - f.r.n_nr : f.r.n),
    hovertemplate: "<b>%{y}</b><br>Cancel·lació: %{x:.1%}<br>Reserves: %{customdata:,}<extra></extra>",
  };
  // Marca vermella: on era la barra amb totes les reserves. Només a les files que canvien.
  const marca = {
    type: "scatter", mode: "markers+text", x: abans, y: noms,
    marker: { symbol: "line-ns", size: 24, opacity: dins.map((d) => d ? 1 : 0),
      line: { color: C.accent, width: 3 } },
    text: abans.map((v, i) => dins[i] ? `abans ${pct(v)}` : ""),
    textposition: "middle right", textfont: { size: 13, color: C.accent },
    hovertemplate: "<b>%{y}</b><br>Amb totes les reserves: %{x:.1%}<extra></extra>",
    hoverinfo: sense ? undefined : "skip",
    cliponaxis: false,
  };
  // Línies fines que separen els tres grups (hotels / origen / països)
  const separador = (y) => ({ type: "line", xref: "paper", x0: -0.45, x1: 1, yref: "y", y0: y, y1: y,
    line: { color: C.linia, width: 1 } });

  const layout = base({
    margin: { l: 10, r: 20, t: 10, b: 30 },
    xaxis: eix({ range: [0, 0.8], tickformat: ".0%" }),
    yaxis: eix({ automargin: true, ticksuffix: "  ", autorange: "reversed",
      tickfont: { size: 14, color: C.tinta } }),
    bargap: 0.35,
    shapes: [separador(1.5), separador(3.5)],
    separators: ", ",
    transition: animat ? { duration: 700, easing: "cubic-in-out" } : undefined,
  });
  Plotly.react("g6", [barres, marca], layout, CONFIG);

  const porto = FILES6.find((f) => f.nom === "Clients de Portugal").r;
  // Distància entre els dos hotels (en punts) i quina part expliquen els blocs
  const resort = D.hotels.find((h) => h.hotel === "Resort Hotel");
  const puntsTotes = Math.round((taxaTotes(city) - taxaTotes(resort)) * 100);
  const puntsSense = Math.round((taxaSense(city) - taxaSense(resort)) * 100);
  const partBlocs = 1 - (taxaSense(city) - taxaSense(resort)) / (taxaTotes(city) - taxaTotes(resort));

  document.getElementById("g6-resum").innerHTML = sense
    ? `Sense els blocs, el City Hotel baixa del ${pct(taxaTotes(city))} al <strong>${pct(taxaSense(city))}</strong> i els clients de Portugal, del ${pct(taxaTotes(porto))} al <strong>${pct(taxaSense(porto))}</strong>. La distància entre Lisboa i l'Algarve passa de ${puntsTotes} a <strong>${puntsSense} punts</strong>: els blocs expliquen el <strong>${pct(partBlocs)}</strong> de la diferència entre els dos hotels. La resta gairebé no es mou. La <span class="marca-text">marca vermella</span> indica on era la barra amb totes les reserves.`
    : `Amb totes les reserves, el City Hotel cancel·la el ${pct(taxaTotes(city))}, ${puntsTotes} punts més que el Resort de l'Algarve (${pct(taxaTotes(resort))}), i els clients de Portugal, el ${pct(taxaTotes(porto))}. Prem <strong>«Sense blocs no reemborsables»</strong> per veure què passa si els traiem.`;

  taula("t6", [["Grup"], ["Totes les reserves", 1], ["Sense blocs", 1], ["Diferència (punts)", 1]],
    FILES6.map((f) => [f.nom, pct(taxaTotes(f.r), 1), pct(taxaSense(f.r), 1),
      ((taxaTotes(f.r) - taxaSense(f.r)) * 100).toLocaleString("ca-ES", { maximumFractionDigits: 1 })]));
}

document.querySelectorAll(".selector button").forEach((b) => {
  b.addEventListener("click", () => {
    if (b.dataset.mode === mode6) return;
    mode6 = b.dataset.mode;
    document.querySelectorAll(".selector button").forEach((x) =>
      x.setAttribute("aria-pressed", String(x.dataset.mode === mode6)));
    dibuixa6(true);
  });
});

// Espera que les tipografies web estiguin carregades: Plotly mesura els textos en dibuixar
document.fonts.ready.then(() => {
  dibuixa1(); dibuixa2(); dibuixa3(); dibuixa4(); dibuixa5(); dibuixa6();
});

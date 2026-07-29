# Proiect Multimedia — Vizualizare Date Eurostat

**Sandu Emanuel-Petru — Grupa 1094 — Anul 3, Multimedia**

Aplicație web care descarcă date statistice live din API-ul public Eurostat și le
reprezintă vizual în trei moduri diferite: histogramă SVG, bubble chart animat pe
Canvas 2D și tabel heatmap în HTML. Totul este scris de la zero în JavaScript
vanilla — fără nicio bibliotecă de grafice.

---

## 1. Ce face aplicația

La încărcarea paginii (`<body onload="startAplicatie()">`) se descarcă în paralel
trei seturi de date de la Eurostat, se normalizează într-o singură structură plată
și se randează cele trei vizualizări.

### Date folosite

Cele 27 de state membre UE, pe intervalul **2009–2023**:

| Indicator | Dataset Eurostat | Descriere |
|---|---|---|
| `PIB` | `sdg_08_10` (`na_item=B1GQ`, `unit=CLV20_EUR_HAB`) | PIB real per capita, euro, prețuri constante 2020 |
| `SV`  | `demo_mlexpec` (`sex=T`, `age=Y1`) | Speranța de viață la vârsta de 1 an, ambele sexe |
| `POP` | `demo_pjan` (`sex=T`, `age=TOTAL`) | Populația totală la 1 ianuarie |

### Vizualizarea 1 — Histogramă SVG (evoluție temporală)

- Construită prin **DOM SVG generat programatic** (`createElementNS`), nu prin `<img>`
  sau bibliotecă.
- Două selectoare: țara și indicatorul (PIB / SV / Populație).
- O bară `<rect>` per an, cu înălțimea scalată la `valoare / (max * 1.1)`, plus
  etichetele anilor ca elemente `<text>` și linia axei X ca `<line>`.
- **Tooltip interactiv**: fiecare bară are `mousemove` / `mouseout` care poziționează
  un `div` absolut după `e.pageX/pageY` și afișează anul + valoarea formatată cu
  unitatea de măsură corespunzătoare.
- Hover-ul pe bare (albastru → roșu) se face pur în CSS, prin `.bar:hover`.

### Vizualizarea 2 — Bubble chart pe Canvas (corelație + animație)

Grafic de dispersie cu trei dimensiuni codificate simultan:

- **X** = PIB per capita (domeniu fix 0 – 140.000 €)
- **Y** = speranța de viață (domeniu fix 70 – 88 ani, inversat pentru sistemul de
  coordonate al canvas-ului, unde Y crește în jos)
- **Raza bulei** = `sqrt(populație) / 150`, cu prag minim de 5px

Randare imperativă cu **Canvas 2D API**: `clearRect`, `beginPath`/`arc`/`fill`/`stroke`
pentru bule, `moveTo`/`lineTo` pentru axe, `fillText` pentru etichete, plus
`save()`/`translate()`/`rotate(-π/2)`/`restore()` pentru titlul rotit al axei Y.
Anul curent e desenat ca „watermark" mare în colțul din dreapta sus.

Butonul **Start Animație** parcurge anii 2009→2023 cu `setInterval` la 800 ms,
redesenând scena la fiecare pas — efectul de „Gapminder", în care se vede migrația
țărilor spre dreapta-sus în timp. Butonul se dezactivează pe durata rulării și
`clearInterval` previne pornirea a două animații suprapuse.

### Vizualizarea 3 — Tabel heatmap

Tabel HTML generat dinamic pentru anul selectat, cu **codare cromatică a valorilor**:
fiecare celulă e normalizată min-max pe coloana ei, iar procentul rezultat e mapat
pe canalul *hue* din HSL, între 0° (roșu = valoarea minimă) și 120° (verde = maximă):

```js
let procent = (valoare - min) / (max - min);
td.style.backgroundColor = `hsl(${procent * 120}, 70%, 85%)`;
```

Valorile lipsă apar ca `-` pe fundal alb. Numerele sunt formatate cu
`toLocaleString()` (separator de mii).

---

## 2. Tehnologii utilizate

| Zonă | Ce s-a folosit |
|---|---|
| Structură | HTML5 semantic, `<canvas>`, `<select>`, `<table>` |
| Stilizare | CSS3 — CSS Grid, Flexbox, `box-shadow`, `transition`, media query la 1400px |
| Logică | JavaScript ES6+ vanilla — `async/await`, `Promise.all`, spread, arrow functions, template literals |
| Rețea | Fetch API către **Eurostat Dissemination API v1.0**, format JSON-stat 2.0 |
| Grafică vectorială | SVG generat prin DOM (`createElementNS`) |
| Grafică raster | Canvas 2D Rendering Context |
| Interacțiune | Event listeners (`mousemove`, `mouseout`, `onchange`, `onclick`), `setInterval` |

**Zero dependențe.** Fără D3, Chart.js, jQuery sau bundler — se deschide direct în browser.

---

## 3. Teorie de multimedia aplicată

### Grafică vectorială vs. raster — folosite comparativ
Proiectul demonstrează intenționat ambele paradigme pe același set de date:

- **SVG (vectorial, retained mode)** — fiecare bară este un nod în DOM, deci are
  identitate proprie: poate primi event listeners, poate fi stilizată din CSS și se
  scalează fără pierdere de calitate. Costul e overhead-ul DOM-ului la multe elemente.
- **Canvas (raster, immediate mode)** — desenul este „ars" într-un bitmap; nu există
  obiecte după randare, deci orice modificare cere redesenarea completă a scenei
  (exact ce face animația). În schimb, e mult mai rapid pentru multe entități.

Această alegere este chiar compromisul clasic *retained mode vs. immediate mode*
din grafica pe calculator.

### Transformări de coordonate și scalare
Datele „din lumea reală" (euro, ani, locuitori) trebuie mapate în spațiul ecranului.
Se aplică **normalizare min-max** urmată de scalare liniară către domeniul pixel:

```
x_ecran = padding + (valoare / valoare_max) * (lățime - 2 * padding)
```

La Canvas apare în plus **inversarea axei Y** (originea este în colțul stânga-sus,
nu stânga-jos ca în matematică), rezolvată prin `y = (H - pad) - raport * (H - 2*pad)`.

### Codarea perceptuală a mărimii (area encoding)
Raza bulelor folosește **radicalul** populației, nu populația direct. Motivul e
perceptual: aria cercului crește cu pătratul razei, deci maparea liniară a valorii
pe rază ar exagera vizual diferențele de câteva ori. `r ∝ √valoare` face ca **aria**
să fie proporțională cu valoarea — regula standard din teoria vizualizării datelor
(Bertin / Cleveland).

### Spații de culoare — HSL ca variabilă vizuală
Heatmap-ul nu interpolează în RGB, ci rotește direct canalul *hue* în **HSL**,
menținând saturația și luminozitatea constante (70% / 85%). Rezultă o rampă
roșu→galben→verde uniformă perceptual, în care doar o singură variabilă vizuală
(nuanța) codifică datele — restul rămân fixe, ca să nu introducă zgomot vizual.

### Codare multi-dimensională într-un singur grafic
Bubble chart-ul suprapune **trei variabile** pe **trei canale vizuale** distincte
(poziție X, poziție Y, arie), plus a patra prin etichetă text (codul țării).
Bulele sunt sortate descrescător după populație înainte de desenare, astfel încât
cele mari să fie randate primele și să nu acopere complet cercurile mici —
o formă simplă de **z-ordering / painter's algorithm**.

### Animație și percepția mișcării
Animația pe ani rulează la 800 ms/cadru, un interval ales deliberat lent: scopul nu
e fluiditatea, ci ca privitorul să poată urmări **traiectoria** fiecărei țări în
spațiul PIB × speranță de viață. Este ideea de *animated transition* ca instrument
de comparație temporală, nu ca ornament.

### Feedback interactiv și progressive disclosure
Tooltip-ul rezolvă tensiunea dintre densitatea informației și lizibilitate: graficul
arată forma generală, iar valorile exacte apar la cerere, la hover. La fel,
etichetele bulelor sunt plasate în interior sau deasupra în funcție de
`ctx.measureText()` vs. rază — decizie de layout luată la runtime pentru a evita
suprapunerile.

### Design responsive
Grid-ul de 2 coloane colapsează la o coloană sub 1400px (media query), iar canvas-ul
își recalculează `width`/`height` din dimensiunea containerului la fiecare
redesenare — necesar pentru că rezoluția internă a unui canvas este independentă de
dimensiunea lui CSS.

### Procesarea datelor: JSON-stat 2.0
Eurostat returnează date într-un format **n-dimensional aplatizat**: un singur array
`value` plus dicționare de indecși pentru fiecare dimensiune. Reconstrucția valorii
pentru o pereche (țară, an) se face prin aritmetică de indexare *row-major*:

```
poziție = index_țară * nr_ani + index_an
```

Este exact mecanismul prin care o matrice multidimensională este stocată liniar în
memorie. Rezultatul este apoi denormalizat într-un array plat de obiecte
`{tara, an, indicator, valoare}`, ușor de filtrat cu `filter`/`map`.

---

## 4. Structura proiectului

```
3_1094_SANDU_Emanuel_Petru/
├── 3_1094_SANDU_Emanuel_Petru.html   # structura paginii, cele 3 carduri
├── 3_1094_SANDU_Emanuel_Petru.css    # layout grid/flex, stiluri bare SVG, tooltip
├── 3_1094_SANDU_Emanuel_Petru.js     # fetch, parsare JSON-stat, cele 3 randări
└── media/
    ├── eurostat.json                 # export local al datelor (1539 înregistrări)
    └── eurostat_date.json            # export local, 2009–2023 (1214 înregistrări)
```

Fișierele din `media/` sunt exporturi ale datelor în forma finală
`{tara, an, indicator, valoare}`, păstrate ca referință / backup offline.
Aplicația în forma curentă **nu le citește** — descarcă totul live de la Eurostat.

### Funcții principale (`.js`)

| Funcție | Rol |
|---|---|
| `startAplicatie()` | orchestrator: `Promise.all` pe cele 3 fetch-uri, parsare, randare inițială |
| `parseazaJson(json, indicator)` | traduce JSON-stat 2.0 în array plat de obiecte |
| `populeazaSelectoare()` | umple dropdown-urile de țări și ani (default RO / 2023) |
| `deseneazaGraficSVG()` | construiește histograma SVG + tooltip-urile |
| `deseneazaBubbleChart()` | desenează scena Canvas (axe, etichete, bule) |
| `startAnimatie()` | rulează anii secvențial cu `setInterval` |
| `genereazaTabel()` | generează rândurile tabelului pentru anul selectat |
| `creeazaCelula(val, min, max)` | normalizează valoarea și aplică fundalul HSL |

---

## 5. Rulare

Nu are nevoie de build sau server — se deschide direct
`3_1094_SANDU_Emanuel_Petru.html` în browser. E nevoie de **conexiune la internet**,
pentru că datele vin live din API-ul Eurostat.

Dacă browserul blochează cererile cross-origin la deschidere din `file://`, se poate
porni un server static local:

```bash
python -m http.server 8000
# apoi: http://localhost:8000/3_1094_SANDU_Emanuel_Petru.html
```

Zona de status din antet confirmă încărcarea („Date incarcate cu succes!") sau
semnalează eroarea.

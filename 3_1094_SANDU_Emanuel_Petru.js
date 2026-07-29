let dateFinale = []; 

const TARI = ['BE', 'BG', 'CZ', 'DK', 'DE', 'EE', 'IE', 'EL', 'ES', 'FR', 'HR', 'IT', 'CY', 'LV', 'LT', 'LU', 'HU', 'MT', 'NL', 'AT', 'PL', 'PT', 'RO', 'SI', 'SK', 'FI', 'SE'];
const ANI = ["2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023"];

const URL_PIB = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sdg_08_10?na_item=B1GQ&unit=CLV20_EUR_HAB";
const URL_SV  = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/demo_mlexpec?sex=T&age=Y1";
const URL_POP = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/demo_pjan?sex=T&age=TOTAL";

// Incarcare si procesare date
async function startAplicatie() {
    let status = document.getElementById("statusArea");
    try {
        let raspunsuri = await Promise.all([
            fetch(URL_PIB), 
            fetch(URL_SV), 
            fetch(URL_POP)
        ]);
        
        let jsonPib = await raspunsuri[0].json();
        let jsonSv  = await raspunsuri[1].json();
        let jsonPop = await raspunsuri[2].json();

        let lista1 = parseazaJson(jsonPib, "PIB");
        let lista2 = parseazaJson(jsonSv, "SV");
        let lista3 = parseazaJson(jsonPop, "POP");

        dateFinale = [...lista1, ...lista2, ...lista3];

        status.innerText = "Date incarcate cu succes!";
        status.style.color = "green";

        populeazaSelectoare();
        deseneazaGraficSVG();
        deseneazaBubbleChart();
        genereazaTabel();

    } catch (eroare) {
        status.innerText = "Eroare la incarcare!";
        console.log(eroare);
    }
}

/* Parsare date eurostat */ 
function parseazaJson(json, numeIndicator) {
    let lista = [];
    let valori = json.value;
    let indexTari = json.dimension.geo.category.index;
    let indexAni = json.dimension.time.category.index;
    let nrAniTotal = Object.keys(indexAni).length;

    for (let i = 0; i < TARI.length; i++) {
        let tara = TARI[i];
        for (let j = 0; j < ANI.length; j++) {
            let an = ANI[j];

// Verificam daca exista indecsii
            if (indexTari[tara] !== undefined && indexAni[an] !== undefined) {
                let p1 = indexTari[tara];
                let p2 = indexAni[an];
// Formula eurostat: pozitie = (tara * nr_coloane) + an
                let pozitie = (p1 * nrAniTotal) + p2;
                let val = valori[pozitie];

                if (val !== undefined && val !== null) {
                    lista.push({
                        tara: tara,
                        an: an,
                        indicator: numeIndicator,
                        valoare: val
                    });
                }
            }
        }
    }
    return lista;
}

/* Incarcare Controale */
function populeazaSelectoare() { 
    let selTara = document.getElementById("svgTara")
    TARI.forEach(tara => {
        let opt = document.createElement("option")
        opt.value = tara
        opt.innerText = tara
        selTara.appendChild(opt)
    });
    selTara.value="RO"

    let selAn1 = document.getElementById("canvasAn")
    let selAn2 = document.getElementById("tabelAn")

    ANI.forEach(an =>{
        let opt1 = document.createElement("option")
        opt1.value = an
        opt1.innerText=an
        selAn1.appendChild(opt1)

        let opt2 = document.createElement("option")
        opt2.value = an
        opt2.innerText=an
        selAn2.appendChild(opt2)
    })
    selAn1.value = "2023"
    selAn2.value = "2023"
}


// Grafic SVG
function deseneazaGraficSVG() {
    let div = document.getElementById("svgContainer");
    let tooltip = document.getElementById("tooltip");
    let taraSelectata = document.getElementById("svgTara").value;
    let indSelectat = document.getElementById("svgIndicator").value;
    div.innerHTML = ""
    const unitati = {
        "PIB" : "€",
        "SV": "ani",
        "POP" : "Locuitori"
    }

    let unitateSelectata = unitati[indSelectat]


    let dateFiltrate = dateFinale.filter(d=> d.tara === taraSelectata && d.indicator === indSelectat)

    if (dateFiltrate.length === 0) return;

    let W = div.clientWidth;
    let H = 400;
    let padding = 40;

    let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", H);
    div.appendChild(svg);

    let valori = dateFiltrate.map(d=> d.valoare)
    let valMax = Math.max(...valori) * 1.1
    let latimeBara = (W-2 * padding) / dateFiltrate.length

    dateFiltrate.forEach((item, i) =>{
        let val = item.valoare
        let an = item.an
        let inaltime = (val / valMax) * (H-2 * padding)
        let x = padding + i * latimeBara
        let y = H - padding - inaltime

        let rect = document.createElementNS("http://www.w3.org/2000/svg", "rect")
        rect.setAttribute("x", x + 5)
        rect.setAttribute("y", y)
        rect.setAttribute("width", latimeBara - 10)
        rect.setAttribute("height", inaltime)
        rect.setAttribute("class", "bar")

        // Configurare tooltip
        rect.addEventListener("mousemove", function(e) {
            tooltip.style.display = "block"
            tooltip.style.left = (e.pageX + 15) + "px"
            tooltip.style.top = (e.pageY + 15) + "px"
            tooltip.innerHTML = `An: <b>${an}</b> <br> Valoare: <b> ${val.toLocaleString()} ${unitateSelectata}</b>`
        })

        rect.addEventListener("mouseout", function() {
            tooltip.style.display = "none"
        })
        svg.appendChild(rect)

        let text = document.createElementNS("http://www.w3.org/2000/svg", "text")
        text.setAttribute("x", x + latimeBara / 2)
        text.setAttribute("y", H - 10)
        text.setAttribute("class", "axis-text")
        text.textContent = an
        svg.appendChild(text)
    })

    let linie = document.createElementNS("http://www.w3.org/2000/svg", "line")
    linie.setAttribute("x1", padding)
    linie.setAttribute("y1", H - padding)
    linie.setAttribute("x2", W - padding)
    linie.setAttribute("y2", H - padding)
    linie.setAttribute("stroke", "axis-line")
    svg.appendChild(linie)
}


//Bubble chart
function deseneazaBubbleChart() {
    let cvs = document.getElementById("canvasChart")
    let container = cvs.parentElement
    cvs.width = container.clientWidth
    cvs.height = container.clientHeight

    let ctx = cvs.getContext("2d")
    let anSelectat = document.getElementById("canvasAn").value
    let W = cvs.width
    let H = cvs.height
    let pad = 50
    ctx.clearRect(0,0,W,H)

    ctx.save()
    ctx.fillStyle = "#f0f0f0"   
    ctx.font = "bold 90px Arial"
    ctx.textAlign = "right"
    ctx.fillText(anSelectat, W - pad, pad + 25)
    ctx.restore()

    // Desenare axe
    ctx.beginPath()
    ctx.moveTo(pad, pad)
    ctx.lineTo(pad, H - pad)
    ctx.lineTo(W - pad, H - pad)
    ctx.strokeStyle = "#444"
    ctx.stroke()

    // Label-uri axe
    ctx.fillStyle = "#1b1b1bf6";
    ctx.font = "11px Arial";

    ctx.textAlign = "center";
    ctx.textBaseline = "top"; 
    ctx.fillText("0 €", pad, H - pad + 5); 
    ctx.fillText("140.000 €", W - pad, H - pad + 5);

    ctx.textAlign = "right";
    ctx.textBaseline = "middle"; 
    ctx.fillText("70 ani", pad - 8, H - pad); 
    ctx.fillText("88 ani", pad - 8, pad);

    // Etichete axe
    ctx.font = "15px Arial"
    ctx.fillStyle = "#1b1b1bf6"
    ctx.textAlign = "center"
    ctx.fillText("PIB per Capita (€)", W/2, H - 10)
    ctx.save()
    ctx.translate(15, H/2)
    ctx.rotate(-Math.PI/2)
    ctx.fillText("Speranța de Viață (ani)", 0,0)
    ctx.restore()

    let dateAgregate = {}
    dateFinale.forEach(d=>{
        if(d.an === anSelectat){
            if(!dateAgregate[d.tara]){
                dateAgregate[d.tara] = {tara: d.tara, pib:0, sv:0, pop:0};
            }

            if(d.indicator === "PIB")
                dateAgregate[d.tara].pib = d.valoare;
            else if(d.indicator === "SV")
                dateAgregate[d.tara].sv = d.valoare;
            else if(d.indicator === "POP")
                dateAgregate[d.tara].pop = d.valoare;
        }
    })

    let listaBule = Object.values(dateAgregate).filter(o=> o.pib >0 && o.sv >0 && o.pop >0)
    listaBule.sort((a,b) => b.pop - a.pop)

    const minPib = 0, maxPib = 140000, minSv = 70, maxSv = 88

    listaBule.forEach(b=> {
        let x = pad + (b.pib / maxPib) * (W - 2*pad)
        let rapSv = (b.sv - minSv) / (maxSv - minSv)
        let y = (H - pad) - (rapSv * (H - 2*pad))

        let r = Math.sqrt(b.pop) / 150
        if(r < 5)
            r = 5

        // Desenare cerc

        ctx.beginPath()
        ctx.arc(x, y, r, 0, 2 * Math.PI)
        ctx.fillStyle = "rgba(53, 139, 197, 0.4)"
        ctx.fill()
        ctx.strokeStyle = "#2980b9"
        ctx.stroke()

        ctx.fillStyle = "black"
        ctx.font = "bold 10px Arial"
        ctx.textAlign = "center"

        let latimeText = ctx.measureText(b.tara).width
        if(latimeText < r * 1.5){
            ctx.fillText(b.tara, x, y + 3)
        } else{
            ctx.fillText(b.tara, x, y - r - 2)
        }
    })
}

// Animatie bubble chart
let timer = null;

function startAnimatie() {
    let btn = document.getElementById("btnAnimatie");
    let dropdown = document.getElementById("canvasAn");
    
    if(timer) 
        clearInterval(timer);
    
    btn.disabled = true;
    btn.innerText = "Rulare..."
    let index = 0;

    timer = setInterval(function() {
        if(index >= ANI.length) {
            clearInterval(timer);
            btn.disabled = false;
            btn.innerText = "Start Animatie"
            dropdown.value = ANI[ANI.length - 1]
            deseneazaBubbleChart();
            return;
        }
        
        let anCurent = ANI[index];
        dropdown.value = anCurent;
        deseneazaBubbleChart();
        
        index++;
    }, 800);
}

// Tabel date heatmap
function genereazaTabel() {
    let anSelectat = document.getElementById("tabelAn").value;
    let tbody = document.getElementById("tabelBody");
    tbody.innerHTML = "";
    
    let dateAn = dateFinale.filter(d => d.an === anSelectat)
    let valPib = dateAn.filter(d => d.indicator === "PIB" && d.valoare > 0).map(d => d.valoare)
    let valSv = dateAn.filter(d => d.indicator === "SV" && d.valoare > 0).map(d => d.valoare)
    let valPop = dateAn.filter(d => d.indicator === "POP" && d.valoare > 0).map(d => d.valoare)

    let minPib = Math.min(...valPib), maxPib = Math.max(...valPib)
    let minSv = Math.min(...valSv), maxSv = Math.max(...valSv)
    let minPop = Math.min(...valPop), maxPop = Math.max(...valPop)
    
    let dateAgregate = {};
    dateAn.forEach(d=>{
        if(!dateAgregate[d.tara])
            dateAgregate[d.tara] = {};
        dateAgregate[d.tara][d.indicator] = d.valoare
    });

    TARI.forEach(tara => {
        let tr = document.createElement("tr");
        let tdNume = document.createElement("td");
        tdNume.innerHTML = `<b>${tara}</b>`;
        tr.appendChild(tdNume);
        let dateT = dateAgregate[tara] || {};

        tr.appendChild(creeazaCelula(dateT["PIB"], minPib, maxPib));
        tr.appendChild(creeazaCelula(dateT["SV"], minSv, maxSv));
        tr.appendChild(creeazaCelula(dateT["POP"], minPop, maxPop));
        tbody.appendChild(tr);
    })
}

function creeazaCelula(valoare, min, max){
    let td = document.createElement("td");
    if(valoare){
        td.innerText = valoare.toLocaleString();
        let procent = (valoare - min) / (max - min)
        if(isNaN(procent)) procent = 0
        let hue = procent * 120;
        td.style.backgroundColor = `hsl(${hue}, 70%, 85%)`;
    }
    else{
        td.innerText = "-";
        td.style.backgroundColor = "white";
    }
    return td;
}

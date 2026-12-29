// =========================================
// MODO CLARO / OSCURO
// =========================================
// El modo guardado se aplica en el <head> de index.html antes de pintar.
// Aqui solo se cambia al presionar el boton y se recuerda la eleccion.

function isLightTheme(){
    return document.documentElement.getAttribute('data-theme') === 'light';
}

const themeToggle = document.getElementById('themeToggle');

if(themeToggle){

    themeToggle.addEventListener('click', () => {

        const toLight = !isLightTheme();

        if(toLight){
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }

        try{
            localStorage.setItem('dg-theme', toLight ? 'light' : 'dark');
        } catch(err){
            // Navegador sin localStorage: el cambio aplica hasta recargar.
        }

    });

}


// =========================================
// SCROLL ANIMATIONS
// =========================================

const observer = new IntersectionObserver((entries) => {

    entries.forEach((entry) => {

        if(entry.isIntersecting){

            entry.target.classList.add('show-element');

        }

    });

}, {

    threshold:0.15

});


// =========================================
// ELEMENTS TO ANIMATE
// =========================================

const hiddenElements = document.querySelectorAll(

    '.info-card, .dashboard-card, .document-item, .area-card'

);


hiddenElements.forEach((el) => {

    el.classList.add('hidden-element');

    observer.observe(el);

});


// =========================================
// PREMIUM HOVER EFFECT
// =========================================

const cards = document.querySelectorAll(

    '.info-card, .dashboard-card'

);


cards.forEach(card => {

    card.addEventListener('mousemove', (e) => {

        const rect = card.getBoundingClientRect();

        const x = e.clientX - rect.left;

        const y = e.clientY - rect.top;


        // En modo claro la tarjeta es blanca; en modo oscuro, vidrio translucido.
        const base = isLightTheme()
            ? 'rgba(255,255,255,0.96)'
            : 'rgba(255,255,255,0.05)';

        card.style.background = `

            radial-gradient(

                circle at ${x}px ${y}px,

                rgba(197,15,31,0.18),

                ${base}

            )

        `;

    });


    card.addEventListener('mouseleave', () => {

        // Vuelve al fondo definido en styles.css para el modo activo.
        card.style.background = '';

    });

});


// =========================================
// NAVBAR SCROLL EFFECT
// =========================================

window.addEventListener('scroll', () => {

    const navbar =
        document.querySelector('.navbar');

    if(!navbar) return;

    if(window.scrollY > 50){

        navbar.style.background =
            'rgba(5,10,20,0.92)';

        navbar.style.borderBottom =
            '1px solid rgba(197,15,31,0.2)';
    }

    else{

        navbar.style.background =
            'rgba(10,15,25,0.7)';

        navbar.style.borderBottom =
            '1px solid rgba(255,255,255,0.08)';
    }

});

// =========================================
// HERO BUTTON EFFECT
// =========================================

const primaryButton =
    document.querySelector('.btn-primary');

if(primaryButton){

    primaryButton.addEventListener('mouseenter', () => {

        primaryButton.style.boxShadow =
            '0 0 40px rgba(197,15,31,0.5)';

    });

    primaryButton.addEventListener('mouseleave', () => {

        primaryButton.style.boxShadow = 'none';

    });

}


// =========================================
// DOCUMENT SEARCH: ver "DOCUMENT CENTER" mas abajo
// =========================================


// =========================================
// SMOOTH BUTTON CLICK EFFECT
// =========================================

const buttons =
    document.querySelectorAll('button');

buttons.forEach((button) => {

    button.addEventListener('click', () => {

        button.style.transform = 'scale(0.96)';

        setTimeout(() => {

            button.style.transform = 'scale(1)';

        }, 120);

    });

});

// =========================================
// PARALLAX EFFECT
// =========================================

document.addEventListener('mousemove', (e) => {

    const x =
        (window.innerWidth / 2 - e.clientX) / 40;

    const y =
        (window.innerHeight / 2 - e.clientY) / 40;

    const floatingCards =
        document.querySelectorAll('.floating-card');

    floatingCards.forEach((card, index) => {

        const speed = (index + 1) * 0.4;

        card.style.transform = `

            translate(
                ${x * speed}px,
                ${y * speed}px
            )

        `;

    });

});


// =========================================
// HERO TEXT REVEAL
// =========================================

window.addEventListener('load', () => {

    const heroTitle =
        document.querySelector('.hero h1');

    const heroText =
        document.querySelector('.hero p');

    const heroButtons =
        document.querySelector('.hero-buttons');

    if(heroTitle){

        heroTitle.style.opacity = '0';
        heroTitle.style.transform = 'translateY(40px)';

        setTimeout(() => {

            heroTitle.style.transition =
                '1.2s ease';

            heroTitle.style.opacity = '1';

            heroTitle.style.transform =
                'translateY(0px)';

        }, 300);

    }

    if(heroText){

        heroText.style.opacity = '0';

        setTimeout(() => {

            heroText.style.transition =
                '1.4s ease';

            heroText.style.opacity = '1';

        }, 900);

    }

    if(heroButtons){

        heroButtons.style.opacity = '0';

        setTimeout(() => {

            heroButtons.style.transition =
                '1.4s ease';

            heroButtons.style.opacity = '1';

        }, 1400);

    }

});


// =========================================
// FLOATING PARTICLES
// =========================================

function createParticle(){

    const particle =
        document.createElement('div');

    particle.classList.add('particle');

    document.body.appendChild(particle);

    const size =
        Math.random() * 6 + 2;

    particle.style.width =
        `${size}px`;

    particle.style.height =
        `${size}px`;

    particle.style.left =
        `${Math.random() * window.innerWidth}px`;

    particle.style.animationDuration =
        `${Math.random() * 12 + 8}s`;

    particle.style.opacity =
        Math.random();

    setTimeout(() => {

        particle.remove();

    }, 20000);

}

setInterval(createParticle, 50);


// =========================================
// COUNTER ANIMATION
// =========================================

const counters =
    document.querySelectorAll('.card-value');

counters.forEach(counter => {

    const target =
        parseFloat(counter.innerText);

    if(!isNaN(target)){

        let count = 0;

        const increment =
            target / 60;

        const updateCounter = () => {

            count += increment;

            if(count < target){

                counter.innerText =
                    count.toFixed(1);

                requestAnimationFrame(updateCounter);

            }

            else{

                counter.innerText = target;
            }

        };

        updateCounter();

    }

});


// =========================================
// SCROLL DEPTH EFFECT
// =========================================

window.addEventListener('scroll', () => {

    const scroll =
        window.scrollY;

    document.body.style.backgroundPositionY =
        `${scroll * 0.2}px`;

});


// =========================================
// DASHBOARD CARD GLOW
// =========================================

const dashboardCards =
    document.querySelectorAll('.dashboard-card');

dashboardCards.forEach(card => {

    card.addEventListener('mouseenter', () => {

        card.style.boxShadow = `

            0 20px 60px rgba(0,0,0,0.5),

            0 0 40px rgba(197,15,31,0.35)

        `;

    });

    card.addEventListener('mouseleave', () => {

        card.style.boxShadow = `

            0 10px 40px rgba(0,0,0,0.4)

        `;

    });

});

// =========================================
// CURSOR GLOW
// =========================================

const cursorGlow =
    document.querySelector('.cursor-glow');

if(cursorGlow){

    document.addEventListener('mousemove', (e) => {

        cursorGlow.style.left =
            `${e.clientX}px`;

        cursorGlow.style.top =
            `${e.clientY}px`;

    });

}


// =========================================
// DEPTH HOVER EFFECT
// =========================================

const premiumCards =
    document.querySelectorAll(

        '.info-card, .dashboard-card, .analytics-card'

    );

premiumCards.forEach(card => {

    card.addEventListener('mousemove', (e) => {

        const rect =
            card.getBoundingClientRect();

        const x =
            e.clientX - rect.left;

        const y =
            e.clientY - rect.top;

        const centerX =
            rect.width / 2;

        const centerY =
            rect.height / 2;

        const rotateX =
            ((y - centerY) / 20);

        const rotateY =
            ((centerX - x) / 20);

        card.style.transform = `

            perspective(1000px)

            rotateX(${rotateX}deg)

            rotateY(${rotateY}deg)

            translateY(-8px)

        `;

    });

    card.addEventListener('mouseleave', () => {

        card.style.transform = `

            perspective(1000px)

            rotateX(0deg)

            rotateY(0deg)

            translateY(0px)

        `;

    });

});

// =========================================
// ACTIVE SIDEBAR SECTION
// =========================================

const sections =
    document.querySelectorAll('section');

const navItems =
    document.querySelectorAll('.sidebar-item');

window.addEventListener('scroll', () => {

    let current = '';

    sections.forEach(section => {

        const sectionTop =
            section.offsetTop;

        if(window.scrollY >= sectionTop - 200){

            current =
                section.getAttribute('id');

        }

    });

    navItems.forEach(item => {

        item.classList.remove('active');

        if(

            item.getAttribute('href')
            .includes(current)

        ){

            item.classList.add('active');

        }

    });

});

// =========================================
// ACTIVE SECTION EFFECT
// =========================================

const animatedSections =
    document.querySelectorAll('.section');

const sectionObserver =
    new IntersectionObserver((entries) => {

        entries.forEach(entry => {

            if(entry.isIntersecting){

                entry.target.classList
                    .add('active-section');

            }

        });

    }, {

        threshold:0.2

    });

animatedSections.forEach(section => {

    sectionObserver.observe(section);

});


// =========================================
// MAGNETIC BUTTON EFFECT
// =========================================

const magneticButtons =
    document.querySelectorAll('button');

magneticButtons.forEach(button => {

    button.addEventListener('mousemove', (e) => {

        const rect =
            button.getBoundingClientRect();

        const x =
            e.clientX - rect.left;

        const y =
            e.clientY - rect.top;

        const moveX =
            (x - rect.width / 2) / 8;

        const moveY =
            (y - rect.height / 2) / 8;

        button.style.transform = `

            translate(${moveX}px, ${moveY}px)

        `;

    });

    button.addEventListener('mouseleave', () => {

        button.style.transform =
            'translate(0px,0px)';

    });

});

// =========================================
// LIVE CLOCK
// =========================================

function updateClock(){

    const clock =
        document.querySelector('.live-clock');

    if(clock){

        const now =
            new Date();

        clock.innerText =
            now.toLocaleTimeString([], {

                hour:'2-digit',
                minute:'2-digit'

            });

    }

}

setInterval(updateClock, 1000);

updateClock();


// =========================================
// CLOSE DASHBOARD
// =========================================

function closeDashboard(){

    const overlay =
        document.getElementById(

            'dashboardOverlay'

        );

    if(overlay){
        overlay.style.display =
            'none';
    }

    document.body.style.overflow =
        'auto';
}

let pageData = null;

async function getPageData(){
    if(pageData) return pageData;
    try{
        const resp = await fetch('data.json');
        if(!resp.ok) return {};
        pageData = await resp.json();
    } catch(err){
        console.error('getPageData error', err);
        pageData = {};
    }
    return pageData;
}

function openDashboard(url, title){
    const overlay =
        document.getElementById(

            'dashboardOverlay'

        );
    const titleEl = document.querySelector('.overlay-title');
    const frame = document.querySelector('.powerbi-frame');

    if(titleEl){
        titleEl.innerText = title || 'Executive Analytics Dashboard';
    }

    if(frame && url){
        frame.src = url;
    }

    if(overlay){
        overlay.style.display =
            'flex';
    }

    document.body.style.overflow =
        'hidden';
}

function createBisCard(item){
    const card = document.createElement('div');
    card.className = 'dashboard-card';
    if(item.id){
        card.id = `bis-${item.id}`;
        card.dataset.id = item.id;
    }

    const heading = document.createElement('h3');
    heading.innerText = item.title || 'BI Report';

    const description = document.createElement('p');
    description.innerText = item.description || 'Power BI report';

    const btn = document.createElement('button');
    btn.innerText = 'Open Dashboard';
    if(item.id){
        btn.dataset.biId = item.id;
    }
    btn.addEventListener('click', () => {
        if(item['bi-url']){
            openDashboard(item['bi-url'], item.title || 'BI Dashboard');
        }
    });

    card.appendChild(heading);
    card.appendChild(description);
    card.appendChild(btn);

    return card;
}

async function showBusinessItems(areaId, areaName){
    const data = await getPageData();
    const items = (data.bis || []).filter(item => item['area-of-business'] === areaId);
    const areasGrid = document.getElementById('areasGrid');
    const bisGrid = document.getElementById('bisGrid');
    const backBtn = document.getElementById('areasBackButton');

    if(!areasGrid || !bisGrid || !backBtn) return;

    areasGrid.style.display = 'none';
    bisGrid.style.display = 'grid';
    bisGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(280px, 1fr))';
    bisGrid.style.gap = '30px';
    bisGrid.innerHTML = '';
    backBtn.style.display = 'inline-flex';

    if(items.length === 0){
        const no = document.createElement('div');
        no.className = 'no-results';
        no.style.display = 'flex';
        no.style.flexDirection = 'column';
        no.style.alignItems = 'center';
        no.style.justifyContent = 'center';
        no.style.padding = '24px';
        no.style.color = 'rgba(255,255,255,0.9)';
        no.style.gap = '12px';

        const img = document.createElement('img');
        img.src = 'icons/no-result.svg';
        img.alt = 'no results';
        img.style.width = '64px';
        img.style.height = '64px';

        const msg = document.createElement('div');
        msg.innerText = `No BI available for ${areaName}`;
        msg.style.fontSize = '16px';
        msg.style.opacity = '0.95';

        no.appendChild(img);
        no.appendChild(msg);
        bisGrid.appendChild(no);
        return;
    }

    items.forEach(item => bisGrid.appendChild(createBisCard(item)));
}

function resetAreaView(){
    const areasGrid = document.getElementById('areasGrid');
    const bisGrid = document.getElementById('bisGrid');
    const backBtn = document.getElementById('areasBackButton');

    if(areasGrid) areasGrid.style.display = 'grid';
    if(bisGrid){
        bisGrid.style.display = 'none';
        bisGrid.innerHTML = '';
    }
    if(backBtn) backBtn.style.display = 'none';
}

const areasBackButton = document.getElementById('areasBackButton');
if(areasBackButton){
    areasBackButton.addEventListener('click', resetAreaView);
}

// =========================================
// DASHBOARD OVERLAY
// =========================================

// =========================================
// DOCUMENT CENTER (paneles por area + filtros de ano, area y busqueda)
// =========================================
// Todo sale de data.json:
//   "document-areas": [ { "id", "name", "color" } ]   -> paneles y filtro de area
//   "governance-documents": [ { ..., "area", "year" } ] -> documentos

const docsState = { area:'', year:'', q:'' };
let docsData = null;

function normalizarTexto(texto){
    return (texto || '').toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

// Escribe el texto en el elemento y resalta lo que coincide con la busqueda
// (sin importar mayusculas ni tildes). Usa nodos de texto: nada de HTML del JSON.
function escribirResaltado(el, texto, q){
    el.textContent = '';
    texto = texto || '';
    if(!q){
        el.textContent = texto;
        return;
    }
    let norm = '';
    const mapa = [];
    for(let i = 0; i < texto.length; i++){
        const n = normalizarTexto(texto[i]);
        for(const ch of n){
            norm += ch;
            mapa.push(i);
        }
    }
    const idx = norm.indexOf(q);
    if(idx < 0){
        el.textContent = texto;
        return;
    }
    const inicio = mapa[idx];
    const fin = mapa[idx + q.length - 1] + 1;
    const mark = document.createElement('mark');
    mark.textContent = texto.slice(inicio, fin);
    el.append(texto.slice(0, inicio), mark, texto.slice(fin));
}

// "year" puede ser un ano ("2026") o una lista de anos (["2026", "2027"]) cuando
// el mismo archivo se usa en varios anos.
function aniosDoc(doc){
    const y = doc.year;
    if(y === undefined || y === null || y === '') return [];
    return (Array.isArray(y) ? y : [y]).map(String).filter(Boolean);
}

function docCoincide(doc, filtros){
    if(filtros.area && doc.area !== filtros.area) return false;
    if(filtros.year && !aniosDoc(doc).includes(filtros.year)) return false;
    if(filtros.q){
        const texto = normalizarTexto(`${doc.title || ''} ${doc.description || ''}`);
        if(!texto.includes(filtros.q)) return false;
    }
    return true;
}

function crearFilaDocumento(doc, q){
    const fila = document.createElement(doc.url ? 'a' : 'div');
    fila.className = 'docs-item';
    if(doc.url){
        fila.href = doc.url;
        fila.target = '_blank';
        fila.rel = 'noopener';
    }
    if(doc.id){
        fila.id = `document-${doc.id}`;
        fila.dataset.id = doc.id;
    }
    fila.title = doc.description ? `${doc.title} - ${doc.description}` : (doc.title || '');

    const iconFile = (docsData.icons || {})[doc.icon] || '';
    const img = document.createElement('img');
    if(iconFile) img.src = `icons/${iconFile}`;
    img.alt = doc.icon || '';

    const texto = document.createElement('div');
    texto.className = 'docs-item-text';

    const titulo = document.createElement('div');
    titulo.className = 'docs-item-title';
    escribirResaltado(titulo, doc.title, q);

    const meta = document.createElement('div');
    meta.className = 'docs-item-meta';
    aniosDoc(doc).forEach(valor => {
        const anio = document.createElement('span');
        anio.className = 'docs-year';
        anio.textContent = valor;
        meta.appendChild(anio);
    });
    const desc = document.createElement('span');
    escribirResaltado(desc, doc.description, q);
    meta.appendChild(desc);

    texto.appendChild(titulo);
    texto.appendChild(meta);

    const abrir = document.createElement('span');
    abrir.className = 'docs-open';
    abrir.textContent = 'Abrir \u2197';

    fila.appendChild(img);
    fila.appendChild(texto);
    fila.appendChild(abrir);
    return fila;
}

function crearBotonFiltro(clase, activo, alPresionar){
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = clase + (activo ? ' on' : '');
    btn.addEventListener('click', alPresionar);
    return btn;
}

function dibujarFiltroAnios(){
    const cont = document.getElementById('docsYears');
    if(!cont) return;
    cont.innerHTML = '';
    ['', ...docsData.years].forEach(anio => {
        const btn = crearBotonFiltro('docs-seg-btn', docsState.year === anio, () => {
            docsState.year = anio;
            dibujarDocumentos();
        });
        btn.textContent = anio || 'Todos';
        cont.appendChild(btn);
    });
}

function dibujarFiltroAreas(){
    const cont = document.getElementById('docsAreas');
    if(!cont) return;
    cont.innerHTML = '';

    const etiqueta = document.createElement('span');
    etiqueta.className = 'docs-label';
    etiqueta.textContent = '\u00c1rea';
    cont.appendChild(etiqueta);

    // Los conteos respetan el ano y la busqueda, no el area.
    const base = { year:docsState.year, q:docsState.q, area:'' };
    const contar = areaId => docsData.docs.filter(d => docCoincide(d, { ...base, area:areaId })).length;

    const opciones = [{ id:'', name:'Todas', color:null }, ...docsData.areas];
    opciones.forEach(area => {
        const n = contar(area.id);
        const btn = crearBotonFiltro('docs-chip', docsState.area === area.id, () => {
            docsState.area = (docsState.area === area.id) ? '' : area.id;
            dibujarDocumentos();
        });
        if(area.id && n === 0) btn.classList.add('vacio');
        if(area.color){
            const punto = document.createElement('i');
            punto.style.background = area.color;
            btn.appendChild(punto);
        }
        btn.append(area.name);
        const cuenta = document.createElement('em');
        cuenta.textContent = n;
        btn.appendChild(cuenta);
        cont.appendChild(btn);
    });

    if(docsState.area || docsState.year || docsState.q){
        const limpiar = crearBotonFiltro('docs-clear', false, () => {
            docsState.area = '';
            docsState.year = '';
            docsState.q = '';
            const input = document.getElementById('docsSearch');
            if(input) input.value = '';
            dibujarDocumentos();
        });
        limpiar.textContent = 'Limpiar filtros \u2715';
        cont.appendChild(limpiar);
    }
}

function dibujarDocumentos(){
    if(!docsData) return;

    dibujarFiltroAnios();
    dibujarFiltroAreas();

    const grid = document.getElementById('documentsList');
    if(!grid) return;
    grid.innerHTML = '';

    const visibles = docsData.docs.filter(d => docCoincide(d, docsState));

    const contador = document.getElementById('docsCount');
    if(contador){
        contador.innerHTML = '';
        const b = document.createElement('b');
        b.textContent = visibles.length;
        contador.append(b, ` de ${docsData.docs.length} documentos`);
    }

    if(visibles.length === 0){
        const vacio = document.createElement('div');
        vacio.className = 'no-results docs-empty';
        const img = document.createElement('img');
        img.src = 'icons/no-result.svg';
        img.alt = 'sin resultados';
        const msg = document.createElement('div');
        msg.textContent = 'No hay documentos que coincidan con los filtros.';
        vacio.appendChild(img);
        vacio.appendChild(msg);
        grid.appendChild(vacio);
        return;
    }

    // Un panel por area, en el orden de "document-areas".
    // Documentos con un area que no esta en la lista van a "Otros".
    const idsAreas = docsData.areas.map(a => a.id);
    const grupos = [...docsData.areas];
    if(visibles.some(d => !idsAreas.includes(d.area))){
        grupos.push({ id:'__otros', name:'Otros', color:'#94a3b8' });
    }

    grupos.forEach(area => {
        const docs = visibles.filter(d => area.id === '__otros'
            ? !idsAreas.includes(d.area)
            : d.area === area.id);
        if(!docs.length) return;

        const panel = document.createElement('div');
        panel.className = 'docs-panel';

        const cabecera = document.createElement('div');
        cabecera.className = 'docs-panel-head';
        const punto = document.createElement('i');
        punto.style.background = area.color || '#94a3b8';
        const nombre = document.createElement('h3');
        nombre.textContent = area.name;
        const cuenta = document.createElement('span');
        cuenta.textContent = docs.length;
        cabecera.append(punto, nombre, cuenta);
        panel.appendChild(cabecera);

        docs.forEach(doc => panel.appendChild(crearFilaDocumento(doc, docsState.q)));
        grid.appendChild(panel);
    });
}

async function renderDocuments(){
    try{
        const data = await getPageData();
        const docs = data['governance-documents'] || [];
        const years = [...new Set(docs.flatMap(aniosDoc))].sort();

        docsData = {
            icons: data.icons || {},
            areas: data['document-areas'] || [],
            docs,
            years
        };

        const input = document.getElementById('docsSearch');
        if(input && !input.dataset.listo){
            input.dataset.listo = '1';
            input.addEventListener('input', () => {
                docsState.q = normalizarTexto(input.value.trim());
                dibujarDocumentos();
            });
        }

        dibujarDocumentos();

    } catch(err){
        console.error('renderDocuments error', err);
    }
}

async function renderAreas(){
    try{
        const resp = await fetch('data.json');
        if(!resp.ok) return;
        const data = await resp.json();
        const areas = data['areas-of-business'] || data['area-of-business'] || [];
        const container = document.getElementById('areasGrid') || document.querySelector('.areas-grid');
        if(!container) return;

        container.innerHTML = '';

        areas.forEach(area => {
            const item = document.createElement('div');
            item.className = 'area-card';
            item.style.backgroundImage = `url('${area['image-url'] || ''}')`;
            item.style.backgroundSize = 'cover';
            item.style.backgroundPosition = 'center';
            item.style.backgroundRepeat = 'no-repeat';
            item.style.minHeight = '200px';
            item.style.position = 'relative';
            item.style.cursor = 'pointer';

            const overlay = document.createElement('div');
            overlay.className = 'area-card-overlay';
            overlay.style.position = 'absolute';
            overlay.style.inset = '0';
            overlay.style.background = 'linear-gradient(180deg, rgba(0,0,0,0.16), rgba(0,0,0,0.72))';
            overlay.style.pointerEvents = 'none';

            const title = document.createElement('h3');
            title.innerText = area.name || area.title || '';
            title.style.position = 'relative';
            title.style.zIndex = '1';
            title.style.color = 'white';
            title.style.margin = '0';
            title.style.padding = '24px';
            title.style.fontSize = '26px';

            item.appendChild(overlay);
            item.appendChild(title);
            item.addEventListener('click', () => showBusinessItems(area.id, area.name || area.title || 'Business Area'));
            container.appendChild(item);
        });

    } catch(err){
        console.error('renderAreas error', err);
    }
}

// =========================================
// OPEN PLATFORM -> abre la Fabric App en otra pestana
// =========================================
// La URL vive en data.json ("open-platform-url").

// El boton es un enlace normal (<a target="_blank">) con la URL ya escrita en index.html,
// asi abre la pestana aunque data.json no haya cargado y ningun bloqueador de
// ventanas emergentes lo detiene. Cuando data.json carga, se usa su URL.

const openPlatformLink = document.getElementById('openPlatform');

if(openPlatformLink){

    getPageData().then(data => {
        const url = data && data['open-platform-url'];
        if(url) openPlatformLink.href = url;
    });

}

// Ejecutar (script se carga con defer)
getPageData();
renderDocuments();
renderAreas();






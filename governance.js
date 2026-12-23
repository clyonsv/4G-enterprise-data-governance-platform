// =========================================
// GOVERNANCE: Politicas + Data Products
// =========================================
// Contenido:
//   policies.json       -> politicas (se edita a mano; ver README de la seccion en el repo)
//   data-products.json  -> fichas (lo genera scripts/exportar-inventario.py desde el Excel)
// Cada politica y ficha tiene su propio enlace: #politica/<id> y #data-product/<id>.

(function(){
    'use strict';

    const GOV = { temas:[], politicas:[], dps:[], defDP:null, generado:null, extra:{} };
    const st = { tab:'politicas', pq:'', ptema:'', dq:'', destado:'', dorden:'inventario' };
    let ultimoFoco = null;

    const VEREDICTOS = {
        'solido':    { label:'S\u00f3lido',    cls:'s', color:'#16a34a' },
        'en riesgo': { label:'En riesgo', cls:'r', color:'#f59e0b' },
        'critico':   { label:'Cr\u00edtico',   cls:'c', color:'#dc2626' }
    };
    const DEFINIDA = { ok:'S\u00ed', parcial:'Parcial', no:'No', pendiente:'Sin levantar', na:'N/A', otro:'-' };
    const CUMPLE   = { ok:'S\u00ed', parcial:'Parcial', no:'No', pendiente:'Sin verificar', na:'N/A', otro:'-' };
    const CLASE_ESTADO = { ok:'ok', parcial:'pa', no:'no', pendiente:'na', na:'na', otro:'na' };
    const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

    // ---------- utilidades ----------

    function norm(s){
        return (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    function esc(s){
        return (s === undefined || s === null ? '' : String(s))
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Texto con **negrilla**; los saltos de linea se respetan por CSS (pre-line).
    function rich(s){
        return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    }

    function fecha(iso){
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
        if(!m) return iso || '';
        return `${Number(m[3])} ${MESES[Number(m[2]) - 1]} ${m[1]}`;
    }

    function pct(x){
        return (x === null || x === undefined) ? '-' : Math.round(x * 100) + '%';
    }

    function colorPct(x){
        if(x === null || x === undefined) return '#94a3b8';
        return x >= 0.8 ? '#16a34a' : x >= 0.5 ? '#f59e0b' : '#dc2626';
    }

    function veredicto(v){
        return VEREDICTOS[norm(v)] || { label:v || '-', cls:'n', color:'#94a3b8' };
    }

    function chipEstado(est, mapa){
        if(!est) return '<span class="gov-st na">-</span>';
        const cod = est.codigo || 'otro';
        return `<span class="gov-st ${CLASE_ESTADO[cod] || 'na'}" title="${esc(est.texto)}">${esc(mapa ? mapa[cod] : est.texto)}</span>`;
    }

    async function cargarJSON(url){
        try{
            const r = await fetch(url, { cache:'no-cache' });
            if(!r.ok) return null;
            return await r.json();
        } catch(err){
            console.error('governance: no se pudo leer', url, err);
            return null;
        }
    }

    const ICONO_BUSCAR = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

    function vacio(msg){
        return `<div class="gov-empty no-results"><img src="icons/no-result.svg" alt=""><div>${esc(msg)}</div></div>`;
    }

    // ---------- politicas ----------

    function tema(id){
        return GOV.temas.find(t => t.id === id) || { id, name:id || 'General', color:'#64748b' };
    }

    function abrev(t){
        if(t.abrev) return t.abrev;
        return norm(t.name).replace(/[^a-z]/g, '').slice(0, 3).toUpperCase() || 'POL';
    }

    function nombreDP(id){
        const dp = GOV.dps.find(d => d.id === id);
        return dp ? dp.nombre : id;
    }

    function textoPunto(p){
        if(typeof p === 'string') return p;
        return [p.texto, ...(p.subpuntos || [])].join(' ');
    }

    function textoBloque(b){
        if(b.tipo === 'regla') return [b.titulo, ...(b.puntos || []).map(textoPunto)].join(' ');
        if(b.tipo === 'impacto') return [b.titulo, b.subtitulo, ...(b.filas || []).map(f => Object.values(f).join(' '))].join(' ');
        if(b.tipo === 'descarga') return [b.titulo, b.texto].join(' ');
        return b.texto || '';
    }

    function textoPolitica(p){
        return [p.titulo, p.resumen, tema(p.tema).name, ...(p.bloques || []).map(textoBloque)].join(' ');
    }

    function conteoReglas(p){
        const reglas = (p.bloques || []).filter(b => b.tipo === 'regla').length;
        if(reglas) return `${reglas} ${reglas === 1 ? 'regla' : 'reglas'}`;
        const filas = (p.bloques || []).filter(b => b.tipo === 'impacto').reduce((n, b) => n + (b.filas || []).length, 0);
        return filas ? `${filas} conceptos` : '';
    }

    function tagsDP(p, clicables){
        return (p['data-products'] || []).map(id => clicables
            ? `<button type="button" class="gov-tag blue gov-link-dp" data-dp="${esc(id)}">Data product: ${esc(nombreDP(id))} &#8599;</button>`
            : `<span class="gov-tag blue">${esc(nombreDP(id))}</span>`).join('');
    }

    function construirPoliticas(){
        const panel = document.getElementById('govPanelPoliticas');
        panel.innerHTML = `
            <div class="gov-bar">
                <label class="gov-search">${ICONO_BUSCAR}<input type="text" id="govPolSearch" placeholder="Buscar una pol\u00edtica o una regla..." aria-label="Buscar pol\u00edticas"></label>
                <div class="gov-chips" id="govPolTemas"></div>
            </div>
            <div class="gov-pgrid" id="govPolGrid"></div>`;
        document.getElementById('govPolSearch').addEventListener('input', e => {
            st.pq = norm(e.target.value.trim());
            dibujarPoliticas();
        });
        dibujarPoliticas();
    }

    function dibujarPoliticas(){
        const chips = document.getElementById('govPolTemas');
        const grid = document.getElementById('govPolGrid');
        if(!chips || !grid) return;

        const porTexto = GOV.politicas.filter(p => !st.pq || norm(textoPolitica(p)).includes(st.pq));
        const visibles = porTexto.filter(p => !st.ptema || p.tema === st.ptema);

        const opciones = [{ id:'', name:'Todas' }, ...GOV.temas];
        chips.innerHTML = '<span class="gov-label">Tema</span>' + opciones.map(t => {
            const n = porTexto.filter(p => !t.id || p.tema === t.id).length;
            return `<button type="button" class="gov-chip ${st.ptema === t.id ? 'on' : ''} ${t.id && !n ? 'vacio' : ''}" data-tema="${esc(t.id)}">${t.color ? `<i style="background:${esc(t.color)}"></i>` : ''}${esc(t.name)} <em>${n}</em></button>`;
        }).join('');
        chips.querySelectorAll('.gov-chip').forEach(b => b.addEventListener('click', () => {
            st.ptema = st.ptema === b.dataset.tema ? '' : b.dataset.tema;
            dibujarPoliticas();
        }));

        if(!GOV.politicas.length){
            grid.innerHTML = vacio('A\u00fan no hay pol\u00edticas publicadas.');
            return;
        }
        if(!visibles.length){
            grid.innerHTML = vacio('No hay pol\u00edticas que coincidan con la b\u00fasqueda.');
            return;
        }

        grid.innerHTML = visibles.map(p => {
            const t = tema(p.tema);
            const coinciden = st.pq ? (p.bloques || [])
                .filter(b => b.tipo === 'regla' && norm(textoBloque(b)).includes(st.pq))
                .map(b => b.titulo) : [];
            return `
            <div class="gov-pcard" role="button" tabindex="0" data-pol="${esc(p.id)}" aria-label="Abrir ${esc(p.titulo)}">
                <div class="gov-ptop">
                    <div class="gov-pico" style="background:${esc(t.color)}">${esc(abrev(t))}</div>
                    <div><div class="gov-ptitle">${esc(p.titulo)}</div><div class="gov-pcat">${esc(t.name)}</div></div>
                </div>
                <div class="gov-psum">${rich(p.resumen)}</div>
                ${coinciden.length ? `<div class="gov-match">Coincide en: ${coinciden.map(esc).join(', ')}</div>` : ''}
                <div class="gov-pmeta">
                    <span class="gov-tag ${p.estado === 'vigente' ? 'ok' : 'amber'}">${p.estado === 'vigente' ? 'Vigente' : 'Borrador'}</span>
                    ${conteoReglas(p) ? `<span class="gov-tag">${esc(conteoReglas(p))}</span>` : ''}
                    ${(p.bloques || []).some(b => b.tipo === 'descarga') ? '<span class="gov-tag amber">&#8681; Formato descargable</span>' : ''}
                    ${tagsDP(p, false)}
                </div>
                <div class="gov-pfoot"><span>${p.fecha ? 'Actualizada: ' + esc(fecha(p.fecha)) : ''}</span><b>Ver pol\u00edtica &#8594;</b></div>
            </div>`;
        }).join('');

        grid.querySelectorAll('.gov-pcard').forEach(c => {
            const abrir = () => abrirPolitica(c.dataset.pol);
            c.addEventListener('click', abrir);
            c.addEventListener('keydown', e => {
                if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abrir(); }
            });
        });
    }

    function htmlPunto(p){
        if(typeof p === 'string') return `<li>${rich(p)}</li>`;
        return `<li>${rich(p.texto)}${(p.subpuntos || []).length ? `<ul>${p.subpuntos.map(s => `<li>${rich(s)}</li>`).join('')}</ul>` : ''}</li>`;
    }

    const EFECTO = {
        'aumenta':     ['up', '&#9650; Aumenta'],
        'disminuye':   ['down', '&#9660; Disminuye'],
        'sin cambios': ['eq', '= Sin cambios']
    };

    function htmlEfecto(v){
        const e = EFECTO[norm(v)] || ['eq', esc(v)];
        return `<span class="gov-efecto ${e[0]}">${e[1]}</span>`;
    }

    // Correo nuevo en Outlook (Microsoft 365, en el navegador): no pregunta que aplicacion usar.
    function urlOutlook(para, asunto){
        return `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(para)}&amp;subject=${encodeURIComponent(asunto)}`;
    }

    function abrirPolitica(id){
        const p = GOV.politicas.find(x => x.id === id);
        if(!p) return;
        const t = tema(p.tema);
        const bloques = p.bloques || [];
        let nRegla = 0;

        const toc = bloques.map((b, i) => {
            const titulo = b.tipo === 'regla' ? `${++nRegla}. ${b.titulo}` : (b.tipo === 'nota' ? 'Nota' : b.titulo);
            return `<button type="button" class="gov-toc-item ${i === 0 ? 'on' : ''}" data-ir="gov-b-${i}">${esc(titulo)}</button>`;
        }).join('');

        nRegla = 0;
        const cuerpo = bloques.map((b, i) => {
            if(b.tipo === 'regla'){
                nRegla++;
                return `<details class="gov-rule" id="gov-b-${i}" open>
                    <summary><span class="gov-num">${nRegla}</span>${esc(b.titulo)}</summary>
                    <ul>${(b.puntos || []).map(htmlPunto).join('')}</ul>
                </details>`;
            }
            if(b.tipo === 'impacto'){
                const cols = b.columnas || ['Concepto', 'L\u00ednea que presta', 'L\u00ednea que recibe', 'C\u00e1lculo / Observaci\u00f3n'];
                return `<div class="gov-impacto" id="gov-b-${i}">
                    <h4>${esc(b.titulo)}</h4>${b.subtitulo ? `<p class="gov-sub">${esc(b.subtitulo)}</p>` : ''}
                    <div class="gov-table-wrap"><table class="gov-table">
                        <thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
                        <tbody>${(b.filas || []).map(f => `<tr>
                            <td><strong>${esc(f.concepto)}</strong></td>
                            <td>${htmlEfecto(f.presta)}</td>
                            <td>${htmlEfecto(f.recibe)}</td>
                            <td>${rich(f.observacion)}${f.formula ? `<div class="gov-formula">${esc(f.formula)}</div>` : ''}${f.pendiente ? `<div class="gov-pendiente">${rich(f.pendiente)}</div>` : ''}</td>
                        </tr>`).join('')}</tbody>
                    </table></div>
                </div>`;
            }
            if(b.tipo === 'descarga'){
                const nombre = (b.archivo || '').split('/').pop();
                const correo = p.contacto
                    ? `<a class="gov-btn" target="_blank" rel="noopener" href="${urlOutlook(p.contacto, b.asunto || 'Consulta: ' + p.titulo)}">&#9993; Enviar por correo al equipo de datos</a>`
                    : '';
                return `<div class="gov-descarga" id="gov-b-${i}">
                    <div class="gov-desc-ico">XLSX</div>
                    <div class="gov-desc-txt">
                        <h4>${esc(b.titulo)}</h4>
                        <p>${rich(b.texto)}</p>
                        <div class="gov-desc-acc">
                            <a class="gov-btn p" href="${esc(b.archivo)}" download="${esc(nombre)}">&#8681; ${esc(b.boton || 'Descargar archivo')}</a>
                            ${correo}
                        </div>
                        <small>${esc(nombre)}</small>
                    </div>
                </div>`;
            }
            return `<div class="gov-nota" id="gov-b-${i}">${rich(b.texto)}</div>`;
        }).join('');

        // Abre un correo nuevo en Outlook (Microsoft 365, en el navegador) sin preguntar que aplicacion usar.
        // El enlace pequeno es por si alguien prefiere su aplicacion de correo de escritorio.
        const contacto = p.contacto
            ? `<span class="gov-contacto">
                <a class="gov-btn p" target="_blank" rel="noopener" href="${urlOutlook(p.contacto, 'Consulta: ' + p.titulo)}">&#9993; Consultar al equipo de datos</a>
                <a class="gov-mailto" href="mailto:${esc(p.contacto)}?subject=${encodeURIComponent('Consulta: ' + p.titulo)}">o con tu app de correo</a>
              </span>`
            : '';

        abrirDrawer(`
            <div class="gov-dr-head">
                <div class="gov-crumb"><span>Governance &#8250; Pol\u00edticas &#8250; <b>${esc(t.name)}</b></span><button type="button" class="gov-close" data-cerrar>&#10005; Cerrar</button></div>
                <h3 class="gov-dr-title" id="govDrawerTitle">${esc(p.titulo)}</h3>
                <div class="gov-pmeta">
                    <span class="gov-tag ${p.estado === 'vigente' ? 'ok' : 'amber'}">${p.estado === 'vigente' ? 'Vigente' : 'Borrador'}</span>
                    ${p.version || p.fecha ? `<span class="gov-tag">${p.version ? 'Versi\u00f3n ' + esc(p.version) : ''}${p.version && p.fecha ? ' &middot; ' : ''}${esc(fecha(p.fecha))}</span>` : ''}
                    ${tagsDP(p, true)}
                </div>
            </div>
            <div class="gov-dr-body gov-pol-body">
                ${bloques.length >= 3 ? `<nav class="gov-toc" aria-label="Contenido">${toc}</nav>` : ''}
                <div class="gov-rules">${cuerpo}</div>
            </div>
            <div class="gov-dr-foot">
                <button type="button" class="gov-btn" data-copiar>&#128279; Copiar enlace a esta pol\u00edtica</button>
                ${contacto}
            </div>`, `#politica/${p.id}`);

        const drawer = document.getElementById('govDrawer');
        drawer.querySelectorAll('.gov-toc-item').forEach(b => b.addEventListener('click', () => {
            drawer.querySelectorAll('.gov-toc-item').forEach(x => x.classList.toggle('on', x === b));
            const destino = document.getElementById(b.dataset.ir);
            if(destino){
                if(destino.tagName === 'DETAILS') destino.open = true;
                destino.scrollIntoView({ behavior:'smooth', block:'start' });
            }
        }));
    }

    // ---------- data products ----------

    function textoDP(d){
        return [d.nombre, d.tablas, d.definicion, d.preguntas, ...(d.roles || []).map(r => r.asignado)].join(' ');
    }

    function construirDataProducts(){
        const panel = document.getElementById('govPanelDataProducts');
        const cuenta = v => GOV.dps.filter(d => norm(d.veredicto) === v).length;
        const prom = GOV.dps.length
            ? GOV.dps.reduce((a, d) => a + ((d.metricas || {}).confiabilidad || 0), 0) / GOV.dps.length
            : null;

        panel.innerHTML = `
            <div class="gov-kpis">
                <div class="gov-kpi"><span>Data products</span><strong>${GOV.dps.length}</strong>
                    <div class="gov-stack">${['solido', 'en riesgo', 'critico'].map(v => `<i style="flex:${cuenta(v)};background:${VEREDICTOS[v].color}"></i>`).join('')}</div></div>
                ${['solido', 'en riesgo', 'critico'].map(v => `<div class="gov-kpi"><span><i class="gov-dot" style="background:${VEREDICTOS[v].color}"></i>${v === 'en riesgo' || cuenta(v) === 1 ? VEREDICTOS[v].label : VEREDICTOS[v].label + 's'}</span><strong>${cuenta(v)}</strong></div>`).join('')}
                <div class="gov-kpi"><span>Confiabilidad promedio</span><strong>${pct(prom)}</strong><em>documentado &times; cumplido</em></div>
            </div>
            ${GOV.defDP ? `<details class="gov-def"><summary>&#9432; \u00bfQu\u00e9 es un data product?</summary><p>${rich(GOV.defDP)}</p></details>` : ''}
            <div class="gov-bar">
                <label class="gov-search">${ICONO_BUSCAR}<input type="text" id="govDpSearch" placeholder="Buscar data product o tabla..." aria-label="Buscar data products"></label>
                <div class="gov-chips" id="govDpEstados"></div>
                <label class="gov-orden"><span class="gov-label">Orden</span>
                    <select id="govDpOrden">
                        <option value="inventario">Orden del inventario</option>
                        <option value="menor">Menor confiabilidad primero</option>
                        <option value="mayor">Mayor confiabilidad primero</option>
                        <option value="nombre">Nombre (A-Z)</option>
                    </select>
                </label>
            </div>
            <div class="gov-dgrid" id="govDpGrid"></div>`;

        document.getElementById('govDpSearch').addEventListener('input', e => {
            st.dq = norm(e.target.value.trim());
            dibujarDataProducts();
        });
        document.getElementById('govDpOrden').addEventListener('change', e => {
            st.dorden = e.target.value;
            dibujarDataProducts();
        });
        dibujarDataProducts();
    }

    function dibujarDataProducts(){
        const chips = document.getElementById('govDpEstados');
        const grid = document.getElementById('govDpGrid');
        if(!chips || !grid) return;

        const porTexto = GOV.dps.filter(d => !st.dq || norm(textoDP(d)).includes(st.dq));
        let visibles = porTexto.filter(d => !st.destado || norm(d.veredicto) === st.destado);

        const conf = d => (d.metricas || {}).confiabilidad || 0;
        if(st.dorden === 'menor') visibles = [...visibles].sort((a, b) => conf(a) - conf(b));
        else if(st.dorden === 'mayor') visibles = [...visibles].sort((a, b) => conf(b) - conf(a));
        else if(st.dorden === 'nombre') visibles = [...visibles].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        else visibles = [...visibles].sort((a, b) => (a.orden || 0) - (b.orden || 0));

        const opciones = [{ id:'', label:'Todos' }, ...['solido', 'en riesgo', 'critico'].map(v => ({ id:v, label:VEREDICTOS[v].label, color:VEREDICTOS[v].color }))];
        chips.innerHTML = '<span class="gov-label">Estado</span>' + opciones.map(o => {
            const n = porTexto.filter(d => !o.id || norm(d.veredicto) === o.id).length;
            return `<button type="button" class="gov-chip ${st.destado === o.id ? 'on' : ''} ${o.id && !n ? 'vacio' : ''}" data-estado="${esc(o.id)}">${o.color ? `<i style="background:${o.color}"></i>` : ''}${esc(o.label)} <em>${n}</em></button>`;
        }).join('');
        chips.querySelectorAll('.gov-chip').forEach(b => b.addEventListener('click', () => {
            st.destado = st.destado === b.dataset.estado ? '' : b.dataset.estado;
            dibujarDataProducts();
        }));

        if(!GOV.dps.length){
            grid.innerHTML = vacio('A\u00fan no hay data products publicados.');
            return;
        }
        if(!visibles.length){
            grid.innerHTML = vacio('No hay data products que coincidan con los filtros.');
            return;
        }

        const barra = (nombre, x) => `<div class="gov-mbar">${nombre}<div><i style="width:${pct(x)};background:${colorPct(x)}"></i></div><em>${pct(x)}</em></div>`;
        grid.innerHTML = visibles.map(d => {
            const v = veredicto(d.veredicto);
            const m = d.metricas || {};
            return `
            <div class="gov-dcard" role="button" tabindex="0" data-dp="${esc(d.id)}" aria-label="Abrir ficha de ${esc(d.nombre)}">
                <div class="gov-dhead"><div class="gov-dname">${esc(d.nombre)}</div><span class="gov-ver ${v.cls}">${esc(v.label.toUpperCase())}</span></div>
                <div class="gov-conf"><b style="color:${colorPct(m.confiabilidad)}">${pct(m.confiabilidad)}</b><span>confiabilidad</span></div>
                ${barra('Documentado', m.documentado)}
                ${barra('Cumplimiento', m.cumplimiento)}
                ${d.tablas ? `<div class="gov-dfoot" title="${esc(d.tablas)}">${esc(d.tablas)}</div>` : ''}
            </div>`;
        }).join('');

        grid.querySelectorAll('.gov-dcard').forEach(c => {
            const abrir = () => abrirDataProduct(c.dataset.dp);
            c.addEventListener('click', abrir);
            c.addEventListener('keydown', e => {
                if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); abrir(); }
            });
        });
    }

    // ---------- formulas (data-products-extra.json) ----------
    // Una expresion es un texto o una lista de textos y fracciones { "frac": [numerador, denominador] }.

    function htmlExpr(e){
        if(e === undefined || e === null) return '';
        if(Array.isArray(e)) return e.map(htmlExpr).join('');
        if(typeof e === 'object' && Array.isArray(e.frac)){
            return `<span class="gov-frac"><span>${htmlExpr(e.frac[0])}</span><span>${htmlExpr(e.frac[1])}</span></span>`;
        }
        return esc(e);
    }

    const LLAVE = '<svg viewBox="0 0 12 100" preserveAspectRatio="none" aria-hidden="true"><path d="M11 1 C5 1 6 12 6 26 C6 41 5 48 1 50 C5 52 6 59 6 74 C6 88 5 99 11 99" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';

    function htmlFormulas(f){
        if(!f) return '';
        const curva = f.curva && (f.curva.valores || []).length ? `
            <div class="gov-fx-card gov-fx-curva">
                <div class="gov-fx-name">${esc(f.curva.titulo || 'Curva de aprendizaje')}</div>
                <div class="gov-curva">${f.curva.valores.map(v => `<div><i style="height:${Math.round(4 + Number(v) * 0.5)}px"></i><b>${esc(v)}</b></div>`).join('')}</div>
            </div>` : '';
        const medidas = (f.medidas || []).map(m => `
            <div class="gov-fx-card gov-fx-${esc(m.tono || 'vino')}">
                <div class="gov-fx-name">${esc(m.nombre)}</div>
                <div class="gov-pw" role="math" aria-label="${esc(m.nombre)}">
                    <span class="gov-pw-lhs">${esc(m.variable || m.nombre)} =</span>
                    <span class="gov-pw-brace">${LLAVE}</span>
                    <div class="gov-pw-cases">${(m.casos || []).map(c => `
                        <div class="gov-pw-v">${htmlExpr(c.valor)}</div>
                        <div class="gov-pw-c">${c.otro ? '<em>en otro caso</em>' : `<em>si</em> ${htmlExpr(c.si)}`}</div>`).join('')}
                    </div>
                </div>
                ${m.nota ? `<p class="gov-fx-nota">${rich(m.nota)}</p>` : ''}
            </div>`).join('');
        const nov = f.novedades ? `
            <div class="gov-fx-card gov-fx-nov">
                <div class="gov-fx-name">${esc(f.novedades.titulo || 'Novedades consideradas')}</div>
                <div class="gov-nov">${(f.novedades.items || []).map(n => `<span title="${esc(n.detalle || '')}">${esc(n.texto)}${n.detalle ? `<small>${esc(n.detalle)}</small>` : ''}</span>`).join('')}</div>
                ${(f.novedades.codigos || []).length ? `<div class="gov-nov gov-nov-cod">${f.novedades.codigos.map(c => `<code>${esc(c)}</code>`).join('')}</div>` : ''}
            </div>` : '';
        return `
            <section class="gov-fx">
                <div class="gov-fx-head">
                    <span class="gov-fx-tag">F\u00f3rmulas</span>
                    <h4>${esc(f.titulo || 'F\u00f3rmulas')}</h4>
                    ${(f.intro || []).map(p => `<p>${rich(p)}</p>`).join('')}
                </div>
                ${curva}${medidas}${nov}
            </section>
            <div class="gov-fx-sep"></div>`;
    }

    function campo(titulo, valor){
        return valor ? `<div class="gov-campo"><span>${esc(titulo)}</span><div>${rich(valor)}</div></div>` : '';
    }

    function barraTexto(texto){
        // "67% (2 de 3)" -> barra al 67%
        const m = /(\d+(?:[.,]\d+)?)\s*%/.exec(texto || '');
        const x = m ? Number(m[1].replace(',', '.')) / 100 : null;
        return `<div class="gov-mini"><div><i style="width:${pct(x)};background:${colorPct(x)}"></i></div><span>${esc(texto || '-')}</span></div>`;
    }

    function pestanaDP(d, cual){
        const m = d.metricas || {};
        if(cual === 'resumen'){
            const relacionadas = GOV.politicas.filter(p => (p['data-products'] || []).includes(d.id));
            return `
                <div class="gov-m3">
                    ${[['Documentado', m.documentado], ['Cumplimiento', m.cumplimiento], ['Confiabilidad', m.confiabilidad]].map(x =>
                        `<div><span>${x[0]}</span><b style="color:${colorPct(x[1])}">${pct(x[1])}</b></div>`).join('')}
                </div>
                <div class="gov-qa">
                    <div><b>\u00bfQu\u00e9 preguntas responde?</b><p>${d.preguntas ? rich(d.preguntas) : '<em>Sin definir</em>'}</p></div>
                    <div><b>\u00bfQu\u00e9 decisi\u00f3n se toma?</b><p>${d.decision ? rich(d.decision) : '<em>Sin definir</em>'}</p></div>
                </div>
                ${relacionadas.length ? `<h5>Pol\u00edticas relacionadas</h5>${relacionadas.map(p =>
                    `<button type="button" class="gov-rel gov-link-pol" data-pol="${esc(p.id)}">&#128220; ${esc(p.titulo)} <span>Ver &#8594;</span></button>`).join('')}` : ''}
                <h5>Roles de gobierno</h5>
                <div class="gov-roles">${(d.roles || []).map(r => `<div><span>${esc(r.rol)}</span><strong>${esc(r.asignado || 'Sin asignar')}</strong>${r.notas ? `<p>${rich(r.notas)}</p>` : ''}</div>`).join('') || '<p class="gov-muted">Sin roles registrados.</p>'}</div>
                ${(d.resumen_categorias || []).length ? `<h5>Resumen por categor\u00eda</h5>
                <table class="gov-table gov-cat"><thead><tr><th>Categor\u00eda</th><th>\u00bfEst\u00e1 definida?</th><th>\u00bfSe cumple?</th></tr></thead>
                <tbody>${d.resumen_categorias.map(c => `<tr><td>${esc(c.categoria)}</td><td>${barraTexto(c.definida)}</td><td>${barraTexto(c.cumple)}</td></tr>`).join('')}
                ${d.resumen_total ? `<tr class="gov-total"><td>Total</td><td>${barraTexto(d.resumen_total.definida)}</td><td>${barraTexto(d.resumen_total.cumple)}</td></tr>` : ''}</tbody></table>` : ''}`;
        }
        if(cual === 'como'){
            const extra = GOV.extra[d.id] || {};
            const html = campo('Definici\u00f3n de negocio', d.definicion) + campo('F\u00f3rmula(s) de c\u00e1lculo', d.formula)
                + campo('D\u00f3nde vive t\u00e9cnicamente', d.donde_vive) + campo('Dashboards / consumidores', d.consumidores);
            return (htmlFormulas(extra.formulas) + html) || '<p class="gov-muted">Sin informaci\u00f3n registrada.</p>';
        }
        if(cual === 'fuentes'){
            const fuentes = (d.fuentes || []).map(f => `
                <div class="gov-item">
                    <div class="gov-item-head"><strong>${f.num ? esc(f.num) + '. ' : ''}${esc(f.nombre || 'Fuente')}</strong>${f.estado ? chipEstado(f.estado) : ''}</div>
                    <div class="gov-grid2">${campo('Ubicaci\u00f3n', f.ubicacion)}${campo('Formato', f.formato)}${campo('Responsable de la fuente', f.responsable)}${campo('Qui\u00e9n la diligencia', f.diligencia)}</div>
                    ${campo('Observaciones', f.observaciones)}
                </div>`).join('');
            const frec = (d.frecuencias || []).map(f => `
                <div class="gov-item">
                    <div class="gov-item-head"><strong>${esc(f.elemento || 'Elemento')}</strong>${f.estado ? chipEstado(f.estado) : ''}</div>
                    <div class="gov-grid2">${campo('Frecuencia esperada', f.frecuencia)}${campo('Mecanismo', f.mecanismo)}${campo('Responsable', f.responsable)}</div>
                    ${campo('Detalle', f.detalle)}${campo('Observaciones', f.observaciones)}
                </div>`).join('');
            return `<h5>Fuentes de datos de entrada</h5>${fuentes || '<p class="gov-muted">Sin fuentes registradas.</p>'}
                    <h5>Frecuencias y actualizaci\u00f3n</h5>${frec || '<p class="gov-muted">Sin frecuencias registradas.</p>'}`;
        }
        if(cual === 'politicas'){
            const pol = d.politicas || [];
            if(!pol.length) return '<p class="gov-muted">Sin pol\u00edticas registradas.</p>';
            const n = c => pol.filter(p => p.definida && p.definida.codigo === c).length;
            const cumple = pol.filter(p => p.cumplimiento && p.cumplimiento.codigo === 'ok').length;
            return `<div class="gov-pol-resumen"><span><b>${n('ok')}</b> de ${pol.length} definidas</span><span><b>${cumple}</b> de ${pol.length} se cumplen en todas las \u00e1reas</span></div>
                ${pol.map(p => `
                <div class="gov-item">
                    <div class="gov-item-head"><span class="gov-tag">${p.num ? '#' + esc(p.num) + ' &middot; ' : ''}${esc(p.categoria || '')}</span>
                        <span class="gov-st-pair"><small>Definida</small>${chipEstado(p.definida, DEFINIDA)}<small>Se cumple</small>${chipEstado(p.cumplimiento, CUMPLE)}</span></div>
                    <div class="gov-regla">${rich(p.regla)}</div>
                    <div class="gov-meta-line">${[p.rol && 'Responsable: ' + p.rol, p.persona && p.persona !== p.rol && p.persona, p.mecanismo && 'Verificaci\u00f3n: ' + p.mecanismo].filter(Boolean).map(esc).join(' &middot; ')}</div>
                    ${p.observaciones ? `<details class="gov-obs"><summary>Observaciones</summary><p>${rich(p.observaciones)}</p></details>` : ''}
                </div>`).join('')}`;
        }
        // historial
        const h = d.historial || [];
        if(!h.length) return '<p class="gov-muted">Sin cambios registrados.</p>';
        return `<div class="gov-hist">${h.map(x => `
            <div><span>${esc(fecha(x.fecha))}</span><p>${rich(x.cambio)}</p><small>${[x.solicitado && 'Solicitado por: ' + x.solicitado, x.aprobado && 'Aprobado por: ' + x.aprobado].filter(Boolean).map(esc).join(' &middot; ')}</small></div>`).join('')}</div>`;
    }

    function abrirDataProduct(id, pestana){
        const d = GOV.dps.find(x => x.id === id);
        if(!d) return;
        const v = veredicto(d.veredicto);
        const tabs = [
            ['resumen', 'Resumen'],
            ['como', 'C\u00f3mo funciona'],
            ['fuentes', 'Fuentes y frecuencia'],
            ['politicas', `Pol\u00edticas (${(d.politicas || []).length})`],
            ['historial', 'Historial']
        ];
        const actual = pestana || 'resumen';

        abrirDrawer(`
            <div class="gov-dr-head">
                <div class="gov-crumb"><span>Governance &#8250; Data Products &#8250; <b>${esc(d.nombre)}</b></span><button type="button" class="gov-close" data-cerrar>&#10005; Cerrar</button></div>
                <h3 class="gov-dr-title" id="govDrawerTitle">${esc(d.nombre)} <span class="gov-ver ${v.cls}">${esc(v.label.toUpperCase())}</span></h3>
                ${d.tablas ? `<div class="gov-pmeta"><span class="gov-tag gov-tag-long">${esc(d.tablas)}</span></div>` : ''}
            </div>
            <div class="gov-itabs" role="tablist">${tabs.map(t => `<button type="button" role="tab" class="${t[0] === actual ? 'on' : ''}" data-itab="${t[0]}">${esc(t[1])}</button>`).join('')}</div>
            <div class="gov-dr-body gov-dp-body" id="govDpBody">${pestanaDP(d, actual)}</div>
            <div class="gov-dr-foot">
                <button type="button" class="gov-btn" data-copiar>&#128279; Copiar enlace a esta ficha</button>
                ${GOV.generado ? `<span class="gov-muted">Ficha tomada del inventario de data products (${esc(fecha(GOV.generado))})</span>` : ''}
            </div>`, `#data-product/${d.id}`);

        const drawer = document.getElementById('govDrawer');
        drawer.querySelectorAll('[data-itab]').forEach(b => b.addEventListener('click', () => {
            drawer.querySelectorAll('[data-itab]').forEach(x => x.classList.toggle('on', x === b));
            const body = document.getElementById('govDpBody');
            body.innerHTML = pestanaDP(d, b.dataset.itab);
            body.scrollTop = 0;
            enlazarCruces(drawer);
        }));
    }

    // ---------- panel lateral ----------

    function enlazarCruces(drawer){
        drawer.querySelectorAll('.gov-link-dp').forEach(b => b.onclick = () => abrirDataProduct(b.dataset.dp));
        drawer.querySelectorAll('.gov-link-pol').forEach(b => b.onclick = () => abrirPolitica(b.dataset.pol));
    }

    function abrirDrawer(html, hash){
        const drawer = document.getElementById('govDrawer');
        const dim = document.getElementById('govDim');
        if(!drawer || !dim) return;
        if(drawer.hidden) ultimoFoco = document.activeElement;

        drawer.innerHTML = html;
        drawer.hidden = false;
        dim.hidden = false;
        document.body.classList.add('gov-drawer-abierto');
        drawer.scrollTop = 0;

        if(hash && location.hash !== hash) history.replaceState(null, '', hash);

        drawer.querySelector('[data-cerrar]').addEventListener('click', cerrarDrawer);
        const copiar = drawer.querySelector('[data-copiar]');
        if(copiar){
            copiar.addEventListener('click', () => {
                const ok = () => { copiar.textContent = '\u2713 Enlace copiado'; setTimeout(() => { copiar.innerHTML = copiar.dataset.texto; }, 1800); };
                copiar.dataset.texto = copiar.innerHTML;
                if(navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, () => prompt('Copia este enlace:', location.href));
                else prompt('Copia este enlace:', location.href);
            });
        }
        enlazarCruces(drawer);
        const cerrar = drawer.querySelector('[data-cerrar]');
        if(cerrar) cerrar.focus({ preventScroll:true });
    }

    function cerrarDrawer(){
        const drawer = document.getElementById('govDrawer');
        const dim = document.getElementById('govDim');
        if(!drawer || drawer.hidden) return;
        drawer.hidden = true;
        dim.hidden = true;
        drawer.innerHTML = '';
        document.body.classList.remove('gov-drawer-abierto');
        if(/^#(politica|data-product)\//.test(location.hash)) history.replaceState(null, '', '#governance');
        if(ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll:true });
    }

    // ---------- pestanas y enlaces ----------

    function setTab(tab){
        st.tab = tab;
        [['politicas', 'govTabPoliticas', 'govPanelPoliticas'], ['dataproducts', 'govTabDataProducts', 'govPanelDataProducts']].forEach(([t, b, p]) => {
            const btn = document.getElementById(b);
            const panel = document.getElementById(p);
            if(btn){
                btn.classList.toggle('on', t === tab);
                btn.setAttribute('aria-selected', t === tab ? 'true' : 'false');
            }
            if(panel) panel.hidden = t !== tab;
        });
    }

    function abrirDesdeHash(){
        const m = /^#(politica|data-product)\/(.+)$/.exec(location.hash);
        if(!m) return;
        const id = decodeURIComponent(m[2]);
        setTab(m[1] === 'politica' ? 'politicas' : 'dataproducts');
        const seccion = document.getElementById('governance');
        if(seccion) seccion.scrollIntoView({ block:'start' });
        if(m[1] === 'politica') abrirPolitica(id);
        else abrirDataProduct(id);
    }

    async function iniciar(){
        if(!document.getElementById('governance')) return;

        const [pol, dps, extra] = await Promise.all([cargarJSON('policies.json'), cargarJSON('data-products.json'), cargarJSON('data-products-extra.json')]);
        GOV.temas = (pol && pol.temas) || [];
        GOV.politicas = (pol && pol.politicas) || [];
        GOV.dps = (dps && dps['data-products']) || [];
        GOV.defDP = dps && dps.definicion_data_product;
        GOV.generado = dps && dps.generado;
        GOV.extra = (extra && extra['data-products']) || {};

        const cp = document.getElementById('govCountPoliticas');
        const cd = document.getElementById('govCountDataProducts');
        if(cp) cp.textContent = GOV.politicas.length;
        if(cd) cd.textContent = GOV.dps.length;

        document.querySelectorAll('.gov-tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
        document.getElementById('govDim').addEventListener('click', cerrarDrawer);
        document.addEventListener('keydown', e => { if(e.key === 'Escape') cerrarDrawer(); });
        window.addEventListener('hashchange', abrirDesdeHash);

        construirPoliticas();
        construirDataProducts();
        setTab('politicas');
        abrirDesdeHash();
    }

    iniciar();
})();

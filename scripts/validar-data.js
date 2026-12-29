// =========================================
// CANDADO DE data.json, policies.json, data-products.json y data-products-extra.json
// =========================================
// Vercel corre este script antes de publicar (ver vercel.json).
// Si data.json tiene un error, el script termina con error, Vercel
// NO publica esa version y la pagina sigue mostrando la anterior.
//
// Para probarlo a mano:  node scripts/validar-data.js

const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const archivo = path.join(raiz, 'data.json');

const errores = [];
const avisos = [];

function esTexto(valor){
    return typeof valor === 'string' && valor.trim() !== '';
}

function terminar(){
    avisos.forEach(a => console.log(`AVISO: ${a}`));

    if(errores.length){
        console.error('\n==============================================');
        console.error(' EL CONTENIDO TIENE ERRORES: NO SE PUBLICA');
        console.error(' La pagina sigue mostrando la version anterior.');
        console.error('==============================================\n');
        errores.forEach(e => console.error(`ERROR: ${e}`));
        console.error('');
        process.exit(1);
    }

    console.log('Contenido OK (data.json, policies.json, data-products.json y data-products-extra.json): se puede publicar.');
}

// 1. Que el archivo exista y sea JSON valido
let texto;
try{
    texto = fs.readFileSync(archivo, 'utf8').replace(/^\ufeff/, '');
} catch(err){
    errores.push('No se encontro data.json en la raiz del repositorio.');
    terminar();
}

let data;
try{
    data = JSON.parse(texto);
} catch(err){
    let detalle = err.message;
    const pos = /position (\d+)/.exec(err.message);
    if(pos && !/line \d+/.test(err.message)){
        const antes = texto.slice(0, Number(pos[1]));
        const linea = antes.split('\n').length;
        detalle += ` (cerca de la linea ${linea})`;
    }
    errores.push(
        `data.json no tiene formato JSON valido: ${detalle}. ` +
        'Lo mas comun: una coma de mas antes de } o ], una coma que falta entre dos elementos, ' +
        'o comillas sin cerrar.'
    );
    terminar();
}

// 2. Secciones principales
const icons = data.icons;
const areas = data['areas-of-business'];
const docs = data['governance-documents'];
const bis = data.bis;

if(!icons || typeof icons !== 'object' || Array.isArray(icons)){
    errores.push('Falta la seccion "icons" (debe ser { "excel": "excel.svg", ... }).');
}
if(!Array.isArray(areas)){
    errores.push('Falta la seccion "areas-of-business" (debe ser una lista [ ... ]).');
}
if(!Array.isArray(docs)){
    errores.push('Falta la seccion "governance-documents" (debe ser una lista [ ... ]).');
}
if(!Array.isArray(bis)){
    errores.push('Falta la seccion "bis" (debe ser una lista [ ... ]).');
}
if(errores.length) terminar();

function revisarIdsRepetidos(lista, seccion){
    const vistos = {};
    lista.forEach(item => {
        if(item && item.id !== undefined){
            const id = String(item.id);
            if(vistos[id]) avisos.push(`En "${seccion}" el id "${id}" esta repetido.`);
            vistos[id] = true;
        }
    });
}

function revisarUrl(valor, donde, campo){
    if(!esTexto(valor)){
        errores.push(`${donde}: falta "${campo}".`);
    } else if(!/^https:\/\//i.test(valor.trim())){
        errores.push(`${donde}: "${campo}" debe empezar por https://`);
    }
}

// Enlace del boton "Open Platform"
if(data['open-platform-url'] === undefined){
    avisos.push('No hay "open-platform-url": el boton "Open Platform" no hara nada.');
} else {
    revisarUrl(data['open-platform-url'], 'Boton "Open Platform"', 'open-platform-url');
    const html = fs.existsSync(path.join(raiz, 'index.html')) ? fs.readFileSync(path.join(raiz, 'index.html'), 'utf8') : '';
    const m = /id="openPlatform"\s+href="([^"]*)"/.exec(html);
    if(m && m[1] !== data['open-platform-url']) avisos.push(`El boton "Open Platform" de index.html apunta a ${m[1]} y data.json a ${data['open-platform-url']}: al cargar la pagina se usa la de data.json, pero conviene igualar las dos.`);
}

// 3. Iconos: cada archivo debe existir en la carpeta icons/
Object.keys(icons).forEach(clave => {
    const nombre = icons[clave];
    if(!esTexto(nombre)){
        errores.push(`En "icons", "${clave}" no tiene archivo.`);
    } else if(!fs.existsSync(path.join(raiz, 'icons', nombre))){
        errores.push(`En "icons", "${clave}" apunta a "${nombre}", que no existe en la carpeta icons/.`);
    }
});

// 4. Areas de negocio
const idsAreas = {};
areas.forEach((area, i) => {
    const donde = `Area #${i + 1} de "areas-of-business"${area && area.name ? ` (${area.name})` : ''}`;
    if(!area || typeof area !== 'object'){
        errores.push(`${donde}: no es un elemento valido { ... }.`);
        return;
    }
    if(!esTexto(area.id)) errores.push(`${donde}: falta "id".`);
    else idsAreas[area.id] = true;
    if(!esTexto(area.name)) errores.push(`${donde}: falta "name".`);
    if(!esTexto(area['image-url'])) avisos.push(`${donde}: no tiene "image-url"; la tarjeta saldra sin imagen.`);
});
revisarIdsRepetidos(areas, 'areas-of-business');

// 5. Areas de documentos (paneles y filtro de area de "Governance Documents")
const docAreas = data['document-areas'];
const idsDocAreas = {};
if(!Array.isArray(docAreas)){
    errores.push('Falta la seccion "document-areas" (lista de areas de los documentos: [ { "id", "name", "color" } ]).');
} else {
    docAreas.forEach((area, i) => {
        const donde = `Area #${i + 1} de "document-areas"${area && area.name ? ` (${area.name})` : ''}`;
        if(!area || typeof area !== 'object'){
            errores.push(`${donde}: no es un elemento valido { ... }.`);
            return;
        }
        if(!esTexto(area.id)) errores.push(`${donde}: falta "id".`);
        else idsDocAreas[area.id] = true;
        if(!esTexto(area.name)) errores.push(`${donde}: falta "name".`);
        if(area.color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(area.color)){
            errores.push(`${donde}: "color" debe ser un codigo como "#1da1ff".`);
        }
    });
    revisarIdsRepetidos(docAreas, 'document-areas');
}

// 6. Documentos
docs.forEach((doc, i) => {
    const donde = `Documento #${i + 1} de "governance-documents"${doc && doc.title ? ` (${doc.title})` : ''}`;
    if(!doc || typeof doc !== 'object'){
        errores.push(`${donde}: no es un elemento valido { ... }.`);
        return;
    }
    if(!esTexto(doc.title)) errores.push(`${donde}: falta "title".`);
    revisarUrl(doc.url, donde, 'url');
    if(!esTexto(doc.icon)){
        errores.push(`${donde}: falta "icon" (opciones: ${Object.keys(icons).join(', ')}).`);
    } else if(!icons[doc.icon]){
        errores.push(`${donde}: el icon "${doc.icon}" no existe (opciones: ${Object.keys(icons).join(', ')}).`);
    }
    if(!esTexto(doc.area)){
        errores.push(`${donde}: falta "area" (opciones: ${Object.keys(idsDocAreas).join(', ')}).`);
    } else if(Array.isArray(docAreas) && !idsDocAreas[doc.area]){
        errores.push(
            `${donde}: "area" es "${doc.area}", pero no esta en "document-areas" ` +
            `(opciones: ${Object.keys(idsDocAreas).join(', ')}). Ojo: mayusculas y minusculas cuentan.`
        );
    }
    const anios = Array.isArray(doc.year) ? doc.year : [doc.year === undefined ? '' : doc.year];
    if(!anios.length || anios.some(a => !/^\d{4}$/.test(String(a)))){
        errores.push(`${donde}: "year" debe ser un ano de 4 cifras, por ejemplo "2026", o una lista de anos, por ejemplo ["2026", "2027"].`);
    }
});
revisarIdsRepetidos(docs, 'governance-documents');

// 7. Power BIs
bis.forEach((bi, i) => {
    const donde = `BI #${i + 1} de "bis"${bi && bi.title ? ` (${bi.title})` : ''}`;
    if(!bi || typeof bi !== 'object'){
        errores.push(`${donde}: no es un elemento valido { ... }.`);
        return;
    }
    if(!esTexto(bi.title)) errores.push(`${donde}: falta "title".`);
    revisarUrl(bi['bi-url'], donde, 'bi-url');
    const area = bi['area-of-business'];
    if(!esTexto(area)){
        errores.push(`${donde}: falta "area-of-business".`);
    } else if(!idsAreas[area]){
        errores.push(
            `${donde}: "area-of-business" es "${area}", pero no hay ningun area con ese id ` +
            `(areas existentes: ${Object.keys(idsAreas).join(', ')}). ` +
            'Ojo: mayusculas y minusculas cuentan.'
        );
    }
});
revisarIdsRepetidos(bis, 'bis');

// 8. Politicas y data products (policies.json y data-products.json, si existen)
function leerOpcional(nombre){
    const ruta = path.join(raiz, nombre);
    if(!fs.existsSync(ruta)) return null;
    const txt = fs.readFileSync(ruta, 'utf8').replace(/^\ufeff/, '');
    try{
        return JSON.parse(txt);
    } catch(err){
        let detalle = err.message;
        const pos = /position (\d+)/.exec(err.message);
        if(pos && !/line \d+/.test(err.message)){
            detalle += ` (cerca de la linea ${txt.slice(0, Number(pos[1])).split('\n').length})`;
        }
        errores.push(`${nombre} no tiene formato JSON valido: ${detalle}.`);
        return null;
    }
}

const dpData = leerOpcional('data-products.json');
const idsDP = {};
if(dpData){
    const lista = dpData['data-products'];
    if(!Array.isArray(lista)){
        errores.push('data-products.json: falta la lista "data-products".');
    } else {
        const VEREDICTOS = ['solido', 'en riesgo', 'critico'];
        const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        lista.forEach((dp, i) => {
            const donde = `data-products.json, ficha #${i + 1}${dp && dp.nombre ? ` (${dp.nombre})` : ''}`;
            if(!dp || typeof dp !== 'object'){ errores.push(`${donde}: no es un elemento valido.`); return; }
            if(!esTexto(dp.id)) errores.push(`${donde}: falta "id".`);
            else idsDP[dp.id] = true;
            if(!esTexto(dp.nombre)) errores.push(`${donde}: falta "nombre".`);
            if(dp.veredicto !== undefined && dp.veredicto !== null && !VEREDICTOS.includes(norm(dp.veredicto))){
                avisos.push(`${donde}: el veredicto "${dp.veredicto}" no es Solido, En riesgo ni Critico.`);
            }
            const m = dp.metricas || {};
            ['documentado', 'cumplimiento', 'confiabilidad'].forEach(k => {
                if(m[k] !== undefined && m[k] !== null && !(typeof m[k] === 'number' && m[k] >= 0 && m[k] <= 1)){
                    errores.push(`${donde}: la metrica "${k}" debe ser un numero entre 0 y 1.`);
                }
            });
            ['fuentes', 'frecuencias', 'roles', 'politicas', 'historial'].forEach(k => {
                if(dp[k] !== undefined && !Array.isArray(dp[k])) errores.push(`${donde}: "${k}" debe ser una lista [ ... ].`);
            });
        });
        revisarIdsRepetidos(lista, 'data-products');
    }
}

const polData = leerOpcional('policies.json');
if(polData){
    const temas = polData.temas || [];
    const politicas = polData.politicas;
    const idsTemas = {};
    if(!Array.isArray(temas)) errores.push('policies.json: "temas" debe ser una lista [ ... ].');
    else temas.forEach((t, i) => {
        const donde = `policies.json, tema #${i + 1}`;
        if(!t || !esTexto(t.id)) errores.push(`${donde}: falta "id".`);
        else idsTemas[t.id] = true;
        if(!t || !esTexto(t.name)) errores.push(`${donde}: falta "name".`);
        if(t && t.color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(t.color)) errores.push(`${donde}: "color" debe ser un codigo como "#0b5cad".`);
    });

    if(!Array.isArray(politicas)){
        errores.push('policies.json: falta la lista "politicas".');
    } else {
        const TIPOS = ['regla', 'impacto', 'nota', 'descarga'];
        politicas.forEach((p, i) => {
            const donde = `policies.json, politica #${i + 1}${p && p.titulo ? ` (${p.titulo})` : ''}`;
            if(!p || typeof p !== 'object'){ errores.push(`${donde}: no es un elemento valido.`); return; }
            if(!esTexto(p.id)) errores.push(`${donde}: falta "id".`);
            else if(!/^[a-z0-9-]+$/.test(p.id)) errores.push(`${donde}: el "id" solo puede tener minusculas, numeros y guiones (se usa en el enlace).`);
            if(!esTexto(p.titulo)) errores.push(`${donde}: falta "titulo".`);
            if(!esTexto(p.tema)) errores.push(`${donde}: falta "tema" (opciones: ${Object.keys(idsTemas).join(', ')}).`);
            else if(!idsTemas[p.tema]) errores.push(`${donde}: el tema "${p.tema}" no esta en "temas" (opciones: ${Object.keys(idsTemas).join(', ')}).`);
            if(p.estado !== undefined && !['vigente', 'borrador'].includes(p.estado)) errores.push(`${donde}: "estado" debe ser "vigente" o "borrador".`);
            if(p.fecha !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(p.fecha)) errores.push(`${donde}: "fecha" debe tener el formato AAAA-MM-DD, por ejemplo "2027-01-15".`);
            if(p.contacto !== undefined && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.contacto)) errores.push(`${donde}: "contacto" debe ser un correo.`);
            (p['data-products'] || []).forEach(id => {
                if(dpData && !idsDP[id]) errores.push(`${donde}: el data product "${id}" no existe en data-products.json (opciones: ${Object.keys(idsDP).join(', ')}).`);
            });
            if(!Array.isArray(p.bloques) || !p.bloques.length){
                errores.push(`${donde}: "bloques" debe ser una lista con al menos un bloque.`);
                return;
            }
            p.bloques.forEach((b, j) => {
                const dondeB = `${donde}, bloque #${j + 1}`;
                if(!b || !TIPOS.includes(b.tipo)){ errores.push(`${dondeB}: "tipo" debe ser ${TIPOS.join(', ')}.`); return; }
                if(b.tipo === 'regla'){
                    if(!esTexto(b.titulo)) errores.push(`${dondeB}: falta "titulo".`);
                    if(!Array.isArray(b.puntos) || !b.puntos.length) errores.push(`${dondeB}: "puntos" debe ser una lista con al menos un texto.`);
                    else b.puntos.forEach((pt, k) => {
                        if(!esTexto(pt) && !(pt && esTexto(pt.texto))) errores.push(`${dondeB}, punto #${k + 1}: debe ser un texto o { "texto": ..., "subpuntos": [ ... ] }.`);
                    });
                }
                if(b.tipo === 'impacto'){
                    if(!esTexto(b.titulo)) errores.push(`${dondeB}: falta "titulo".`);
                    if(!Array.isArray(b.filas) || !b.filas.length) errores.push(`${dondeB}: "filas" debe ser una lista.`);
                    else b.filas.forEach((f, k) => { if(!f || !esTexto(f.concepto)) errores.push(`${dondeB}, fila #${k + 1}: falta "concepto".`); });
                }
                if(b.tipo === 'nota' && !esTexto(b.texto)) errores.push(`${dondeB}: falta "texto".`);
                if(b.tipo === 'descarga'){
                    if(!esTexto(b.titulo)) errores.push(`${dondeB}: falta "titulo".`);
                    if(!esTexto(b.archivo)) errores.push(`${dondeB}: falta "archivo" (por ejemplo "descargas/formato.xlsx").`);
                    else if(!fs.existsSync(path.join(raiz, b.archivo))) errores.push(`${dondeB}: el archivo "${b.archivo}" no existe en el repositorio (mayusculas y minusculas cuentan).`);
                }
            });
        });
        revisarIdsRepetidos(politicas, 'politicas');
    }
}

// 9. Contenido adicional de las fichas (data-products-extra.json, si existe)
const extraData = leerOpcional('data-products-extra.json');
if(extraData){
    const fichas = extraData['data-products'];
    if(!fichas || typeof fichas !== 'object' || Array.isArray(fichas)){
        errores.push('data-products-extra.json: falta el objeto "data-products" (cada clave es el id de un data product).');
    } else {
        const exprOk = e => esTexto(e) || (Array.isArray(e) && e.length > 0 && e.every(x => typeof x === 'string'
            || (x && Array.isArray(x.frac) && x.frac.length === 2 && x.frac.every(esTexto))));
        Object.keys(fichas).forEach(id => {
            const donde = `data-products-extra.json, "${id}"`;
            if(dpData && !idsDP[id]) errores.push(`${donde}: el data product "${id}" no existe en data-products.json (opciones: ${Object.keys(idsDP).join(', ')}).`);
            const f = fichas[id] && fichas[id].formulas;
            if(!f) return;
            if(!Array.isArray(f.medidas) || !f.medidas.length){ errores.push(`${donde}: "formulas.medidas" debe ser una lista con al menos una medida.`); return; }
            f.medidas.forEach((m, i) => {
                const dm = `${donde}, medida #${i + 1}${m && m.nombre ? ` (${m.nombre})` : ''}`;
                if(!m || !esTexto(m.nombre)) errores.push(`${dm}: falta "nombre".`);
                if(!m || !Array.isArray(m.casos) || !m.casos.length){ errores.push(`${dm}: "casos" debe ser una lista.`); return; }
                m.casos.forEach((c, k) => {
                    if(!c || !exprOk(c.valor)) errores.push(`${dm}, caso #${k + 1}: "valor" debe ser un texto o una lista de textos y { "frac": [arriba, abajo] }.`);
                    else if(!c.otro && !exprOk(c.si)) errores.push(`${dm}, caso #${k + 1}: falta "si" (la condicion) o "otro": true.`);
                });
            });
            if(f.curva && !(Array.isArray(f.curva.valores) && f.curva.valores.every(v => typeof v === 'number' && v >= 0 && v <= 100)))
                errores.push(`${donde}: "curva.valores" debe ser una lista de numeros entre 0 y 100.`);
        });
    }
}

terminar();

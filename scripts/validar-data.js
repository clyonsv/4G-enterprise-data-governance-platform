// =========================================
// CANDADO DE data.json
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
        console.error(' data.json TIENE ERRORES: NO SE PUBLICA');
        console.error(' La pagina sigue mostrando la version anterior.');
        console.error('==============================================\n');
        errores.forEach(e => console.error(`ERROR: ${e}`));
        console.error('');
        process.exit(1);
    }

    console.log('data.json OK: se puede publicar.');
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
    if(!/^\d{4}$/.test(String(doc.year === undefined ? '' : doc.year))){
        errores.push(`${donde}: "year" debe ser un ano de 4 cifras, por ejemplo "2026".`);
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

terminar();

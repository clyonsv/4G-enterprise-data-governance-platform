# -*- coding: utf-8 -*-
"""
Convierte el Excel de inventario de Data Products en data-products.json,
que la seccion Governance de la pagina muestra como fichas.

Uso (desde la raiz del repo):
    py scripts/exportar-inventario.py "C:/ruta/Inventario_DataProducts_4G.xlsx"

Por defecto DEPURA el contenido: reemplaza enlaces, correos y rutas de
archivos por "[enlace interno]", "[correo interno]" y "[ruta local]",
porque la pagina puede ser publica. Para conservarlos:
    py scripts/exportar-inventario.py "...xlsx" --sin-depurar

El Excel nunca se modifica (se abre en solo lectura).
Requiere: pip install openpyxl
"""

import argparse
import datetime as dt
import json
import re
import sys
import unicodedata
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "data-products.json"

SECCIONES = {
    "resumen": "RESUMEN EJECUTIVO",
    "como": "COMO FUNCIONA",
    "fuentes": "FUENTES DE DATOS",
    "frecuencias": "FRECUENCIAS Y ACTUALIZACION",
    "roles": "ROLES DE GOBIERNO",
    "politicas": "REGISTRO DE POLITICAS",
    "resumen_ficha": "RESUMEN DE ESTA FICHA",
    "historial": "HISTORIAL DE CAMBIOS",
}

# Para cada tabla: (campo, palabras que identifican su encabezado). Gana la primera coincidencia.
COLUMNAS = {
    "fuentes": [("num", ["#"]), ("nombre", ["nombre"]), ("ubicacion", ["ubicacion"]),
                ("formato", ["formato"]), ("diligencia", ["diligencia"]),
                ("responsable", ["responsable"]), ("estado", ["estado"]),
                ("observaciones", ["observaciones"])],
    "frecuencias": [("num", ["#"]), ("elemento", ["elemento"]), ("frecuencia", ["frecuencia"]),
                    ("mecanismo", ["mecanismo"]), ("detalle", ["detalle"]),
                    ("responsable", ["responsable"]), ("estado", ["estado"]),
                    ("observaciones", ["observaciones"])],
    "roles": [("rol", ["rol"]), ("asignado", ["persona", "area"]), ("notas", ["notas"])],
    "politicas": [("num", ["#"]), ("categoria", ["categoria"]), ("regla", ["politica", "regla"]),
                  ("rol", ["rol responsable"]), ("persona", ["persona"]),
                  ("mecanismo", ["mecanismo"]), ("cumplimiento", ["cumplimiento"]),
                  ("definida", ["definida", "estado"]), ("observaciones", ["observaciones"])],
    "resumen_ficha": [("categoria", ["categoria"]), ("definida", ["definida"]),
                      ("cumple", ["cumpliendo", "cumple"])],
    "historial": [("fecha", ["fecha"]), ("cambio", ["cambio"]), ("solicitado", ["solicitado"]),
                  ("aprobado", ["aprobado"])],
}

DEPURAR = True


def normalizar(texto):
    texto = unicodedata.normalize("NFD", str(texto or ""))
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    return texto.lower().strip()


def slug(texto):
    return re.sub(r"[^a-z0-9]+", "-", normalizar(texto)).strip("-")


def depurar(texto):
    if not DEPURAR:
        return texto
    texto = re.sub(r"https?://[^\s'\"<>)\]]+", "[enlace interno]", texto)
    texto = re.sub(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", "[correo interno]", texto)
    texto = re.sub(r"[A-Za-z]:\\[^\s'\"<>]+", "[ruta local]", texto)
    return texto


def valor(v):
    """Celda -> texto limpio (o None)."""
    if v is None:
        return None
    if isinstance(v, dt.datetime):
        return v.date().isoformat()
    if isinstance(v, dt.date):
        return v.isoformat()
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    texto = str(v).replace("\r\n", "\n").strip()
    return depurar(texto) if texto else None


def codigo_estado(texto):
    """'OK Completo' -> ok, '! Parcial' -> parcial, 'X Falta' -> no, '? Sin...' -> pendiente, 'N/A' -> na."""
    t = normalizar(texto)
    if not t:
        return None
    if t.startswith("ok"):
        return "ok"
    if t.startswith("!"):
        return "parcial"
    if t.startswith("x"):
        return "no"
    if t.startswith("?"):
        return "pendiente"
    if t.startswith("n/a") or t == "na":
        return "na"
    return "otro"


def estado(texto):
    if not texto:
        return None
    etiqueta = re.sub(r"^(OK|!|X|\?)\s*", "", texto).strip()
    return {"codigo": codigo_estado(texto), "texto": etiqueta or texto}


def porcentaje(v):
    try:
        return round(float(v), 4)
    except (TypeError, ValueError):
        return None


def filas(ws):
    """Lista de filas; cada fila es un dict {indice_columna: valor_crudo} sin vacios."""
    out = []
    for row in ws.iter_rows():
        celdas = {c.column: c.value for c in row if c.value not in (None, "")}
        out.append(celdas)
    return out


def primera_col(fila):
    return fila[min(fila)] if fila else None


def ubicar_secciones(rows):
    pos = {}
    for i, fila in enumerate(rows):
        primero = normalizar(primera_col(fila))
        for clave, titulo in SECCIONES.items():
            if clave not in pos and primero.startswith(normalizar(titulo)):
                pos[clave] = i
    return pos


def rango(pos, clave, total):
    """(inicio, fin) de las filas de una seccion: desde su titulo hasta la siguiente seccion."""
    if clave not in pos:
        return None
    inicio = pos[clave]
    siguientes = [p for p in pos.values() if p > inicio]
    return inicio, (min(siguientes) if siguientes else total)


def mapear_encabezado(fila, definicion):
    columnas = {}
    usados = set()
    for col in sorted(fila):
        enc = normalizar(fila[col])
        for campo, palabras in definicion:
            if campo in usados:
                continue
            if any(p == enc if p == "#" else p in enc for p in palabras):
                columnas[col] = campo
                usados.add(campo)
                break
    return columnas


def leer_tabla(rows, pos, clave):
    r = rango(pos, clave, len(rows))
    if not r:
        return []
    inicio, fin = r
    cuerpo = [f for f in rows[inicio + 1:fin] if f]
    if not cuerpo:
        return []
    encabezado, datos = cuerpo[0], cuerpo[1:]
    columnas = mapear_encabezado(encabezado, COLUMNAS[clave])
    if clave == "historial" and "fecha" not in columnas.values() and 1 not in columnas:
        columnas[1] = "fecha"  # algunas fichas no rotulan la columna de fecha
    resultado = []
    for fila in datos:
        item = {}
        for col, crudo in fila.items():
            campo = columnas.get(col)
            if campo:
                item[campo] = valor(crudo)
        item = {k: v for k, v in item.items() if v is not None}
        if item:
            resultado.append(item)
    return resultado


def leer_ficha(ws):
    rows = filas(ws)
    pos = ubicar_secciones(rows)
    ficha = {}

    # Encabezado: fila 1 "DATA PRODUCT: X", fila 2 tablas + veredicto
    titulo = valor(primera_col(rows[0])) if rows else ""
    ficha["titulo"] = re.sub(r"(?i)^data product:\s*", "", titulo or "").strip()
    if len(rows) > 1 and rows[1]:
        fila2 = rows[1]
        tablas = valor(primera_col(fila2)) or ""
        tablas = re.sub(r"\s*\|\s*Estado:?\s*$", "", tablas)
        tablas = re.sub(r"(?i)^tablas(\s+gold)?:\s*", "", tablas).strip()
        ficha["tablas"] = tablas or None
        for v in fila2.values():
            if normalizar(v) in ("critico", "en riesgo", "solido"):
                ficha["veredicto_ficha"] = normalizar(v)

    # Resumen ejecutivo y "Como funciona" se ubican por sus etiquetas (no por el titulo de
    # seccion, que algunas fichas no tienen), antes de la seccion de fuentes.
    limite = pos.get("fuentes", len(rows))
    for i, fila in enumerate(rows[:limite]):
        textos = {col: normalizar(v) for col, v in fila.items()}
        if any("preguntas responde" in t for t in textos.values()):
            respuestas = next((f for f in rows[i + 1:limite] if f), {})
            for col, t in textos.items():
                if "preguntas" in t:
                    ficha["preguntas"] = valor(respuestas.get(col))
                elif "decision" in t:
                    ficha["decision"] = valor(respuestas.get(col))
                elif "que es un data product" in t:
                    ficha["_definicion_general"] = valor(respuestas.get(col))
            continue
        if len(fila) < 2:
            continue
        cols = sorted(fila)
        etiqueta, contenido = textos[cols[0]], valor(fila[cols[1]])
        if "definicion" in etiqueta:
            ficha["definicion"] = contenido
        elif "formula" in etiqueta:
            ficha["formula"] = contenido
        elif "donde vive" in etiqueta:
            ficha["donde_vive"] = contenido
        elif "dashboard" in etiqueta or "consumidor" in etiqueta:
            ficha["consumidores"] = contenido

    ficha["fuentes"] = leer_tabla(rows, pos, "fuentes")
    ficha["frecuencias"] = leer_tabla(rows, pos, "frecuencias")
    ficha["roles"] = leer_tabla(rows, pos, "roles")
    ficha["politicas"] = leer_tabla(rows, pos, "politicas")

    resumen = leer_tabla(rows, pos, "resumen_ficha")
    ficha["resumen_categorias"] = [x for x in resumen
                                   if normalizar(x.get("categoria")) not in ("total", "veredicto")]
    total = [x for x in resumen if normalizar(x.get("categoria")) == "total"]
    if total:
        ficha["resumen_total"] = {"definida": total[0].get("definida"), "cumple": total[0].get("cumple")}

    ficha["historial"] = leer_tabla(rows, pos, "historial")

    for lista in ("fuentes", "frecuencias"):
        for item in ficha[lista]:
            item["estado"] = estado(item.get("estado"))
    for item in ficha["politicas"]:
        item["definida"] = estado(item.get("definida"))
        item["cumplimiento"] = estado(item.get("cumplimiento"))
    return ficha


def main():
    global DEPURAR
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("excel", help="Ruta del Excel de inventario de Data Products")
    ap.add_argument("--sin-depurar", action="store_true", help="Conserva enlaces, correos y rutas")
    ap.add_argument("--salida", default=str(SALIDA), help="Archivo JSON de salida")
    args = ap.parse_args()
    DEPURAR = not args.sin_depurar

    wb = openpyxl.load_workbook(args.excel, read_only=True, data_only=True)
    hojas = {normalizar(n): n for n in wb.sheetnames}

    if "resumen general" not in hojas:
        sys.exit("No se encontro la hoja 'Resumen General'.")

    productos = []
    definicion_general = None
    for fila in filas(wb[hojas["resumen general"]]):
        if not fila or not isinstance(fila.get(1), (int, float)):
            continue  # solo filas numeradas (# | Data Product | metricas | veredicto)
        nombre = valor(fila.get(2))
        if not nombre:
            continue
        dp = {
            "id": slug(nombre),
            "nombre": nombre,
            "orden": int(fila[1]),
            "veredicto": normalizar(fila.get(6)) or None,
            "metricas": {
                "documentado": porcentaje(fila.get(3)),
                "cumplimiento": porcentaje(fila.get(4)),
                "confiabilidad": porcentaje(fila.get(5)),
            },
        }
        hoja = hojas.get(normalizar(nombre))
        if hoja:
            ficha = leer_ficha(wb[hoja])
            definicion_general = definicion_general or ficha.pop("_definicion_general", None)
            ficha.pop("_definicion_general", None)
            dp.update(ficha)
        else:
            print(f"AVISO: no hay hoja para '{nombre}'; solo se publican sus metricas.")
        productos.append(dp)

    salida = {
        "generado": dt.date.today().isoformat(),
        "depurado": DEPURAR,
        "definicion_data_product": definicion_general,
        "data-products": productos,
    }
    Path(args.salida).write_text(json.dumps(salida, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {len(productos)} data products -> {args.salida} (depurado={DEPURAR})")


if __name__ == "__main__":
    main()

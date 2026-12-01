'use client';

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { botonMarca, botonSimple, campo, panel } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import {
  type CatalogoAdministrado,
  crearProducto,
  editarProducto,
  type ProductoAdministrado,
  type ProductoEditable,
  retirarFoto,
  subirFoto,
} from '@/lib/api-de-catalogo';
import { activarExistencia, desactivarExistencia } from '@/lib/api-de-inventario';
import { ErrorDeLaApi } from '@/lib/cliente-http';
import { centimosDesdeSoles } from '@/lib/montos';
import { ControlDeStock } from './control-de-stock';
import { OpcionesDelProducto } from './opciones-del-producto';
import { RecortadorDeFoto } from './recortador-de-foto';
import { editarTamano, nuevoTamano, TamanosDelProducto } from './tamanos-del-producto';
import type { EjecutarCatalogo } from './use-catalogo';

const MEDIA = '(min-width: 1024px)';
function observar(callback: () => void) {
  const consulta = window.matchMedia?.(MEDIA);
  consulta?.addEventListener('change', callback);
  return () => consulta?.removeEventListener('change', callback);
}

export function EditorDeProducto({
  catalogo,
  producto,
  seccionInicial,
  operar,
  cerrar,
  guardado,
  recargar,
}: {
  catalogo: CatalogoAdministrado;
  producto?: ProductoAdministrado;
  seccionInicial?: string;
  operar: EjecutarCatalogo;
  cerrar: () => void;
  guardado: () => void;
  recargar: () => void;
}) {
  const escritorio = useSyncExternalStore(
    observar,
    () => window.matchMedia?.(MEDIA).matches ?? false,
    () => false,
  );
  const [actual, setActual] = useState(producto);
  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '');
  const [seccionId, setSeccionId] = useState(
    producto?.seccionId ?? seccionInicial ?? catalogo.secciones[0]?.id ?? '',
  );
  const [tamanos, setTamanos] = useState(
    () => producto?.tamanos.map(editarTamano) ?? [nuevoTamano('inicial')],
  );
  const [sabores, setSabores] = useState(producto?.saborIds ?? []);
  const [toppings, setToppings] = useState(producto?.toppings ?? []);
  const [control, setControl] = useState(Boolean(producto?.stock));
  const [cantidad, setCantidad] = useState('');
  const [archivo, setArchivo] = useState<{ bytes: Blob; url: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState<{ codigo?: string; texto: string } | null>(null);
  const envio = useRef(false);
  const guardadoParcial = useRef('');
  const titulo = producto ? 'Editar producto' : 'Nuevo producto';

  useEffect(
    () => () => {
      if (archivo) URL.revokeObjectURL(archivo.url);
    },
    [archivo],
  );

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (envio.current) return;
    const filas = tamanos.map(({ clave: _, precio, ...fila }) => ({
      ...fila,
      nombre: fila.nombre.trim(),
      precioCentimos: centimosDesdeSoles(precio) ?? -1,
    }));
    const nombres = filas.map((fila) => fila.nombre.toLocaleLowerCase('es'));
    if (
      filas.some(
        (fila) => !fila.nombre || fila.precioCentimos < 0 || fila.precioCentimos > 999_999,
      ) ||
      new Set(nombres).size !== nombres.length
    ) {
      setFallo({
        codigo: 'tamanos-no-validos',
        texto: 'Usa nombres distintos y precios entre S/ 0 y S/ 9 999.99.',
      });
      return;
    }
    if (filas.some((fila) => fila.saboresMaximos > 0) && !sabores.length) {
      setFallo({ codigo: 'sabores-requeridos', texto: 'Asigna al menos un sabor.' });
      return;
    }
    if (!nombre.trim()) {
      setFallo({ codigo: 'nombre', texto: 'Escribe el nombre del producto.' });
      return;
    }
    envio.current = true;
    setOcupado(true);
    setFallo(null);
    try {
      const datos: ProductoEditable = {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || null,
        seccionId,
        tamanos: filas,
        saborIds: sabores,
        toppings,
      };
      const firma = JSON.stringify(datos);
      const respuesta =
        actual && guardadoParcial.current === firma
          ? actual
          : await operar((sub, token) =>
              actual
                ? editarProducto(sub, token, actual.id, { ...datos, version: actual.version })
                : crearProducto(sub, token, datos),
            );
      guardadoParcial.current = firma;
      setActual(respuesta);
      if (archivo) {
        const { foto } = await operar((sub, token) =>
          subirFoto(sub, token, `productos/${respuesta.id}/foto`, archivo.bytes),
        );
        setActual({ ...respuesta, foto });
        setArchivo(null);
      }
      if (control && !respuesta.stock) {
        await operar((sub, token) =>
          activarExistencia(sub, token, { productoId: respuesta.id, cantidad: Number(cantidad) }),
        );
      } else if (!control && respuesta.stock) {
        const id = respuesta.stock.id;
        await operar((sub, token) => desactivarExistencia(sub, token, id));
      }
      guardado();
    } catch (error) {
      setFallo({
        codigo: error instanceof ErrorDeLaApi ? error.problema?.codigo : undefined,
        texto: mensajeDelPersonal(error),
      });
    } finally {
      envio.current = false;
      setOcupado(false);
    }
  }

  async function guardarFoto(bytes: Blob) {
    if (!actual) {
      setArchivo({ bytes, url: URL.createObjectURL(bytes) });
      return;
    }
    const { foto } = await operar((sub, token) =>
      subirFoto(sub, token, `productos/${actual.id}/foto`, bytes),
    );
    setActual({ ...actual, foto });
  }

  async function quitarFoto() {
    if (!actual) {
      setArchivo(null);
      return;
    }
    await operar((sub, token) => retirarFoto(sub, token, `productos/${actual.id}/foto`));
    setActual({ ...actual, foto: null });
  }

  const errorDeCampo = ['tamanos-no-validos', 'sabores-requeridos', 'nombre'].includes(
    fallo?.codigo ?? '',
  );
  const contenido = (
    <form
      onSubmit={(e) => {
        void enviar(e);
      }}
      className="grid min-w-0 gap-6"
    >
      <RecortadorDeFoto
        foto={archivo?.url ?? actual?.foto ?? null}
        tipo="producto"
        guardar={guardarFoto}
        retirar={quitarFoto}
        reservado={ocupado}
      />
      <label className="grid gap-1 text-apoyo font-semibold">
        Nombre del producto
        <input
          className={campo}
          value={nombre}
          maxLength={80}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        {fallo?.codigo === 'nombre' && <span role="alert">{fallo.texto}</span>}
      </label>
      <label className="grid gap-1 text-apoyo font-semibold">
        <span className="flex justify-between">
          Descripción{' '}
          <span className="text-nota font-normal text-tinta-suave">{descripcion.length}/280</span>
        </span>
        <textarea
          className={campo}
          rows={2}
          value={descripcion}
          maxLength={280}
          onChange={(e) => setDescripcion(e.target.value)}
        />
      </label>
      <label className="grid gap-1 text-apoyo font-semibold">
        Sección
        <select
          className={campo}
          value={seccionId}
          onChange={(e) => setSeccionId(e.target.value)}
          required
        >
          {catalogo.secciones.map((seccion) => (
            <option key={seccion.id} value={seccion.id}>
              {seccion.nombre}
            </option>
          ))}
        </select>
      </label>
      <TamanosDelProducto
        tamanos={tamanos}
        actualizar={setTamanos}
        fallo={fallo?.codigo === 'tamanos-no-validos' ? fallo.texto : ''}
      />
      <OpcionesDelProducto
        catalogo={catalogo}
        sabores={sabores}
        toppings={toppings}
        cambiarSabores={setSabores}
        cambiarToppings={setToppings}
        fallo={fallo?.codigo === 'sabores-requeridos' ? fallo.texto : ''}
      />
      <ControlDeStock
        stock={actual?.stock ?? null}
        control={control}
        cantidad={cantidad}
        setControl={setControl}
        setCantidad={setCantidad}
      />
      <footer className="sticky bottom-0 z-10 grid gap-2 border-t border-linea bg-superficie py-3">
        {fallo && !errorDeCampo && (
          <p role="alert" className="text-apoyo font-semibold text-marca-texto">
            {fallo.texto}
          </p>
        )}
        {fallo?.codigo === 'producto-cambiado' && (
          <button type="button" className={botonSimple} onClick={recargar}>
            Recargar producto
          </button>
        )}
        <button type="submit" className={botonMarca} disabled={ocupado}>
          {ocupado ? 'Guardando…' : 'Guardar producto'}
        </button>
      </footer>
    </form>
  );
  const salir = () => {
    if (!envio.current) cerrar();
  };

  return escritorio ? (
    <aside
      aria-label={titulo}
      className={`${panel} sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain`}
    >
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-linea bg-superficie px-5 py-3">
        <h3 className="font-display text-3xl">{titulo}</h3>
        <button type="button" className={botonSimple} onClick={salir}>
          Cerrar
        </button>
      </header>
      <div className="p-5 pb-0">{contenido}</div>
    </aside>
  ) : (
    <HojaDelPersonal titulo={titulo} alCerrar={salir}>
      {contenido}
    </HojaDelPersonal>
  );
}

'use client';

import { useState } from 'react';
import { botonMarca, botonSimple, panel } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import { IconoMas } from '@/componentes/ui/iconos';
import {
  cambiarProducto,
  eliminarProducto,
  ordenarCatalogo,
  type ProductoAdministrado,
  type SeccionAdministrada,
} from '@/lib/api-de-catalogo';
import { AparienciaDeLaCarta } from './apariencia-de-la-carta';
import { EditorDeProducto } from './editor-de-producto';
import { ListaDeProductos } from './lista-de-productos';
import { OpcionesDelNegocio } from './opciones-del-negocio';
import { SeccionDelCatalogo } from './seccion-del-catalogo';
import { type EjecutarCatalogo, useCatalogo } from './use-catalogo';

const VISTAS = [
  ['productos', 'Productos'],
  ['sabores', 'Sabores'],
  ['toppings', 'Toppings'],
  ['apariencia', 'Apariencia'],
] as const;
type Vista = (typeof VISTAS)[number][0];
type Editor = { producto?: ProductoAdministrado; seccionId?: string; revision: number };

function mover(ids: string[], id: string, paso: number) {
  const index = ids.indexOf(id);
  const despues = index + paso;
  if (index < 0 || despues < 0 || despues >= ids.length) return ids;
  [ids[index], ids[despues]] = [ids[despues] as string, id];
  return ids;
}

export function CatalogoDelNegocio() {
  const { datos, aviso, cargar, operar } = useCatalogo();
  const [vista, setVista] = useState<Vista>('productos');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [editarSeccion, setEditarSeccion] = useState<{ seccion?: SeccionAdministrada } | null>(
    null,
  );
  const [porEliminar, setPorEliminar] = useState<ProductoAdministrado | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const secciones = datos?.secciones ?? [];

  async function ejecutar(accion: Parameters<EjecutarCatalogo>[0], despues?: () => void) {
    setOcupado(true);
    setFallo('');
    setMensaje('');
    try {
      await operar(accion);
      despues?.();
      await cargar();
    } catch (error) {
      setFallo(mensajeDelPersonal(error));
    } finally {
      setOcupado(false);
    }
  }

  function reordenar(id: string, paso: number, seccionId?: string) {
    const lista = seccionId
      ? (secciones.find((s) => s.id === seccionId)?.productos ?? [])
      : secciones;
    const ids = mover(
      lista.map((item) => item.id),
      id,
      paso,
    );
    void ejecutar((sub, token) => ordenarCatalogo(sub, token, ids, seccionId));
  }

  async function recargarProducto(id: string) {
    const datosNuevos = await cargar();
    const producto = datosNuevos?.secciones
      .flatMap(({ productos }) => productos)
      .find((p) => p.id === id);
    if (producto) setEditor((anterior) => ({ producto, revision: (anterior?.revision ?? 0) + 1 }));
    else if (datosNuevos) {
      setEditor(null);
      setFallo('El producto ya no está en el catálogo.');
    }
  }

  return (
    <section aria-labelledby="titulo-catalogo" className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="titulo-catalogo" className="font-display text-4xl tracking-tight sm:text-5xl">
          Carta
        </h2>
        {vista === 'productos' && datos && (
          <button
            type="button"
            className={botonMarca}
            disabled={!secciones.length}
            onClick={() => {
              setMensaje('');
              setEditor({ revision: (editor?.revision ?? 0) + 1 });
            }}
          >
            <IconoMas className="size-4" /> Nuevo producto
          </button>
        )}
      </header>
      <nav
        aria-label="Secciones de Carta"
        className="flex min-w-0 gap-1 overflow-x-auto rounded-full border border-linea bg-superficie p-1 sm:justify-self-start"
      >
        {VISTAS.map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            aria-pressed={vista === id}
            className="min-h-11 shrink-0 rounded-full px-2.5 text-nota font-semibold aria-pressed:bg-marca aria-pressed:text-sobre-marca min-[410px]:px-4 sm:text-apoyo"
            onClick={() => {
              setVista(id);
              setEditor(null);
              setFallo('');
              setMensaje('');
            }}
          >
            {rotulo}
          </button>
        ))}
      </nav>
      {(aviso || (fallo && !porEliminar)) && (
        <p role="alert" className={`${panel} p-4 text-apoyo font-semibold text-marca-texto`}>
          {aviso || fallo}{' '}
          {aviso && (
            <button
              type="button"
              className="underline"
              onClick={() => {
                void cargar();
              }}
            >
              Reintentar
            </button>
          )}
        </p>
      )}
      {mensaje && (
        <p role="status" className="text-apoyo font-semibold text-marca-texto">
          {mensaje}
        </p>
      )}
      {!datos && !aviso && (
        <div role="status" className={`${panel} h-28 animate-pulse`}>
          <span className="sr-only">Cargando catálogo…</span>
        </div>
      )}
      {datos && vista === 'productos' && (
        <div
          className={`grid min-w-0 items-start gap-5 ${editor ? 'lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]' : ''}`}
        >
          <ListaDeProductos
            secciones={secciones}
            ocupada={ocupado}
            seleccion={editor?.producto?.id}
            acciones={{
              crearProducto: (seccionId) => {
                setMensaje('');
                setEditor({ seccionId, revision: (editor?.revision ?? 0) + 1 });
              },
              editarProducto: (producto) => {
                setMensaje('');
                setEditor({ producto, revision: (editor?.revision ?? 0) + 1 });
              },
              cambiarProducto: (id, cambio) => {
                void ejecutar((sub, token) => cambiarProducto(sub, token, id, cambio));
              },
              moverProducto: (seccionId, id, pasos) => reordenar(id, pasos, seccionId),
              eliminarProducto: (producto) => {
                setFallo('');
                setPorEliminar(producto);
              },
              editarSeccion: (seccion) => setEditarSeccion({ seccion }),
              moverSeccion: (id, paso) => reordenar(id, paso),
            }}
          />
          {editor && (
            <EditorDeProducto
              key={editor.revision}
              catalogo={datos}
              producto={editor.producto}
              seccionInicial={editor.seccionId}
              operar={operar}
              cerrar={() => {
                setEditor(null);
                void cargar();
              }}
              guardado={() => {
                setEditor(null);
                setMensaje('Producto guardado.');
                void cargar();
              }}
              recargar={() => {
                if (editor.producto) void recargarProducto(editor.producto.id);
              }}
            />
          )}
        </div>
      )}
      {datos && (vista === 'sabores' || vista === 'toppings') && (
        <OpcionesDelNegocio
          key={vista}
          tipo={vista}
          opciones={datos[vista]}
          operar={operar}
          cargar={cargar}
        />
      )}
      {datos && vista === 'apariencia' && (
        <AparienciaDeLaCarta catalogo={datos} operar={operar} cargar={cargar} />
      )}
      {editarSeccion && (
        <SeccionDelCatalogo
          seccion={editarSeccion.seccion}
          operar={operar}
          cerrar={() => setEditarSeccion(null)}
          alGuardar={() => {
            setEditarSeccion(null);
            void cargar();
          }}
        />
      )}
      {porEliminar && (
        <HojaDelPersonal
          titulo="Eliminar producto"
          alCerrar={() => {
            if (!ocupado) {
              setFallo('');
              setPorEliminar(null);
            }
          }}
        >
          <div className="grid gap-4">
            <p>¿Eliminar «{porEliminar.nombre}» de la carta?</p>
            {fallo && (
              <p role="alert" className="text-apoyo font-semibold text-marca-texto">
                {fallo}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={botonSimple}
                disabled={ocupado}
                onClick={() => {
                  setFallo('');
                  setPorEliminar(null);
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={botonMarca}
                disabled={ocupado || Boolean(porEliminar.stock)}
                onClick={() => {
                  void ejecutar(
                    (sub, token) => eliminarProducto(sub, token, porEliminar.id),
                    () => {
                      setEditor(null);
                      setPorEliminar(null);
                    },
                  );
                }}
              >
                Confirmar eliminación
              </button>
            </div>
            {porEliminar.stock && (
              <p className="text-apoyo text-tinta-suave">
                Este producto tiene historial de stock. Puedes ocultarlo desde el menú.
              </p>
            )}
          </div>
        </HojaDelPersonal>
      )}
    </section>
  );
}

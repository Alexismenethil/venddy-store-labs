'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import { inicial } from '@/componentes/carta/foto-de-producto';
import { Precio } from '@/componentes/carta/precio';
import {
  IconoActualizar,
  IconoAnterior,
  IconoAviso,
  IconoBolsa,
  IconoCerrar,
  IconoCheck,
  IconoEnviar,
  IconoPapelera,
  IconoSiguiente,
} from '@/componentes/ui/iconos';
import type { LineaRechazada } from '@/lib/api';
import { MesaDelQr } from './mesa-del-qr';
import { MisPedidos } from './mis-pedidos';
import { usePedido } from './pedido-de-la-pestana';
import { SelectorDeCantidad } from './selector-de-cantidad';
import { nombreValido, UltimoPaso, useQuienPide } from './ultimo-paso';

const RECHAZOS: Record<LineaRechazada['motivo'], string> = {
  'producto-no-disponible': 'Producto no disponible',
  'tamano-no-disponible': 'Tamaño no disponible',
  'sabores-fuera-de-rango': 'Revisa la cantidad de sabores',
  'opcion-no-disponible': 'Una opción ya no está disponible',
  'stock-insuficiente': 'Sin stock suficiente',
};

export function HojaDelPedido() {
  const titulo = useId();
  const hoja = useRef<HTMLDialogElement>(null);
  const {
    lineas,
    mesa,
    pedidos,
    cantidad,
    total,
    envio,
    cambiarCantidad,
    quitar,
    enviar,
    nombreRecordado,
    cerrarHoja,
  } = usePedido();
  const enviando = envio.estado === 'enviando';
  const [paso, setPaso] = useState<'revisar' | 'confirmar'>('revisar');
  const quien = useQuienPide(nombreRecordado);
  const confirmando = paso === 'confirmar' && lineas.length > 0;

  useEffect(() => {
    if (envio.estado === 'rechazado' || envio.estado === 'confirmado') setPaso('revisar');
  }, [envio.estado]);

  function confirmar() {
    if (!nombreValido(quien.quien.nombre)) {
      quien.tocar();
      quien.editar();
      return;
    }
    void enviar(quien.quien);
  }

  useEffect(() => {
    const dialogo = hoja.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, []);

  return (
    <dialog
      ref={hoja}
      aria-labelledby={titulo}
      onCancel={(e) => {
        e.preventDefault();
        cerrarHoja();
      }}
      className="hoja fixed inset-x-0 top-auto bottom-0 m-0 max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-superficie text-tinta shadow-hoja backdrop:bg-noche/55 backdrop:backdrop-blur-[3px] sm:inset-0 sm:m-auto sm:max-h-[90dvh] sm:max-w-lg sm:rounded-[1.75rem]"
    >
      <header className="sticky top-0 z-10 bg-superficie flex items-start justify-between gap-4 px-6 pt-6 pb-4 sm:px-7">
        <div className="flex items-start gap-2">
          {confirmando && (
            <button
              type="button"
              disabled={enviando}
              onClick={() => setPaso('revisar')}
              aria-label="Volver a tu pedido"
              className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-tinta transition-colors duration-200 hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
            >
              <IconoAnterior className="size-5" />
            </button>
          )}
          <div>
            {confirmando ? (
              <p className="rotulo text-marca-texto">Último paso</p>
            ) : (
              cantidad > 0 && (
                <p className="rotulo text-marca-texto">
                  {cantidad} {cantidad === 1 ? 'producto seleccionado' : 'productos seleccionados'}
                </p>
              )
            )}
            <h2 id={titulo} className="mt-1 font-display text-tema text-tinta">
              {confirmando ? '¿A nombre de quién?' : 'Tu pedido'}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={cerrarHoja}
          aria-label="Cerrar pedido"
          className="grid size-11 shrink-0 place-items-center rounded-full text-tinta transition-colors duration-200 hover:bg-tinta/5 focus-visible:outline-2 focus-visible:outline-acento"
        >
          <IconoCerrar className="size-5" />
        </button>
      </header>

      <div className="space-y-5 px-6 pb-6 sm:px-7">
        {confirmando && (
          <UltimoPaso
            estado={quien}
            mesa={mesa.estado === 'valida' ? mesa.nombre : 'Tu mesa'}
            deshabilitado={enviando}
            alConfirmar={confirmar}
          />
        )}
        {!confirmando && lineas.length > 0 && (
          <>
            <MesaDelQr mesa={mesa} enPedido />
            <ul className="divide-y divide-linea">
              {lineas.map((linea, indice) => {
                const rechazo =
                  envio.estado === 'rechazado'
                    ? envio.lineas.find((dato) => dato.indice === indice)
                    : undefined;
                return (
                  <li key={linea.id} className="flex gap-3.5 py-4 first:pt-1">
                    <div className="relative size-19 shrink-0 overflow-hidden rounded-[1.2rem] bg-fondo shadow-suave">
                      {linea.foto ? (
                        <Image src={linea.foto} alt="" fill sizes="76px" className="object-cover" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="grid size-full place-items-center bg-marca font-display text-2xl text-sobre-marca"
                        >
                          {inicial(linea.producto)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 font-display text-realce leading-snug text-tinta">
                          {linea.producto}
                        </h3>
                        <Precio
                          centimos={linea.precioUnitarioCentimos * linea.solicitud.cantidad}
                          className="shrink-0 text-realce font-semibold text-tinta"
                        />
                      </div>
                      <p className="text-nota text-tinta-suave">
                        {[linea.tamano, ...linea.opciones].join(' · ')}
                      </p>
                      {linea.solicitud.nota && (
                        <p className="mt-1 text-nota italic text-marca-texto">
                          «{linea.solicitud.nota}»
                        </p>
                      )}
                      {rechazo && (
                        <p
                          role="status"
                          className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-acento/15 px-2.5 py-1 text-nota font-semibold text-tinta"
                        >
                          <IconoAviso className="size-3.5 shrink-0 text-marca-texto" />
                          {RECHAZOS[rechazo.motivo]}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center gap-2">
                        <SelectorDeCantidad
                          compacto
                          cantidad={linea.solicitud.cantidad}
                          deshabilitado={enviando}
                          alCambiar={(nueva) => cambiarCantidad(linea.id, nueva)}
                        />
                        <button
                          type="button"
                          disabled={enviando}
                          onClick={() => quitar(linea.id)}
                          aria-label={`Quitar ${linea.producto}`}
                          className="toque inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-nota font-semibold text-tinta-suave transition-colors duration-200 hover:bg-tinta/5 hover:text-tinta focus-visible:outline-2 focus-visible:outline-acento"
                        >
                          <IconoPapelera className="size-3.5" />
                          Quitar
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {envio.estado === 'confirmado' && (
          <div
            role="status"
            className="entra flex items-center gap-4 rounded-[1.4rem] bg-marca p-5 text-sobre-marca shadow-media"
          >
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-sobre-marca text-marca"
            >
              <IconoCheck className="size-6" strokeWidth={2.6} />
            </span>
            <div>
              <p className="font-display text-tema">Pedido N.º {envio.pedido.numero} recibido</p>
              <p className="mt-1 text-apoyo">Sigue su estado en Mis pedidos.</p>
            </div>
          </div>
        )}
        {envio.estado === 'error' && (
          <p
            role="status"
            className="flex items-start gap-2.5 rounded-[1.1rem] bg-acento/12 px-4 py-3 text-apoyo font-semibold text-tinta"
          >
            <IconoAviso className="mt-px size-4 shrink-0 text-marca-texto" />
            {envio.mensaje}
          </p>
        )}

        {!confirmando && <MisPedidos pedidos={pedidos} />}

        {!lineas.length && !pedidos.length && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <span
              aria-hidden="true"
              className="grid h-28 w-24 place-items-center rounded-t-full bg-marca/10 text-marca-texto"
            >
              <IconoBolsa className="size-9" strokeWidth={1.6} />
            </span>
            <p className="font-display text-tema text-tinta">Tu pedido está vacío</p>
            <p className="max-w-[30ch] text-apoyo text-tinta-suave">
              Elige algo de la carta y aparecerá aquí.
            </p>
          </div>
        )}
      </div>

      {lineas.length > 0 && (
        <footer className="sticky bottom-0 z-10 bg-superficie space-y-3.5 border-t border-linea/70 px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="rotulo text-tinta-suave">Total</p>
              <Precio
                key={total}
                centimos={total}
                className="cambia mt-1 block text-total font-medium leading-none text-tinta"
              />
            </div>
            <p className="max-w-[16ch] pb-0.5 text-right text-menudo leading-tight text-tinta-suave">
              El total se confirma al enviar
            </p>
          </div>
          <button
            type="button"
            disabled={enviando || mesa.estado !== 'valida'}
            onClick={confirmando ? confirmar : () => setPaso('confirmar')}
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[1.2rem] bg-marca px-4 text-nota font-bold uppercase tracking-[0.08em] text-sobre-marca shadow-media transition-[scale,background-color] duration-300 ease-liquido hover:bg-marca/90 active:scale-[0.98] disabled:bg-tinta/12 disabled:text-tinta-suave disabled:shadow-none"
          >
            {!confirmando ? (
              <>
                Continuar
                <IconoSiguiente className="size-4" strokeWidth={2.6} />
              </>
            ) : enviando ? (
              'Enviando…'
            ) : envio.estado === 'error' ? (
              <>
                <IconoActualizar className="size-4" strokeWidth={2.6} />
                Reintentar
              </>
            ) : (
              <>
                <IconoEnviar className="size-4" strokeWidth={2.4} />
                Enviar pedido
              </>
            )}
          </button>
        </footer>
      )}
    </dialog>
  );
}

'use client';

import Image from 'next/image';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { botonMarca, botonSimple } from '@/componentes/personal/estilos';
import { encuadre, exportarRecorte, type Punto, type TipoDeRecorte } from './recorte';

export function RecortadorDeFoto({
  foto,
  tipo,
  guardar,
  retirar,
  reservado = false,
}: {
  foto: string | null;
  tipo: TipoDeRecorte;
  guardar: (archivo: Blob) => void | Promise<void>;
  retirar?: () => void | Promise<void>;
  reservado?: boolean;
}) {
  const galeria = useRef<HTMLInputElement>(null);
  const camara = useRef<HTMLInputElement>(null);
  const imagen = useRef<HTMLImageElement>(null);
  const dedos = useRef(new Map<number, Punto>());
  const [archivo, setArchivo] = useState('');
  const [medidas, setMedidas] = useState<{ ancho: number; alto: number } | null>(null);
  const [centro, setCentro] = useState<Punto>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState('');
  const proporcion =
    tipo === 'sabor' ? 1 : tipo === 'fondo' && medidas ? medidas.ancho / medidas.alto : 4 / 5;
  const cuadro = medidas ? encuadre(medidas.ancho, medidas.alto, proporcion, zoom, centro) : null;

  useEffect(
    () => () => {
      if (archivo) URL.revokeObjectURL(archivo);
    },
    [archivo],
  );

  function elegir(seleccion: File | undefined) {
    if (!seleccion) return;
    setFallo('');
    if (!seleccion.type.startsWith('image/')) {
      setFallo('Selecciona una imagen.');
      return;
    }
    if (seleccion.size > 32 * 1024 * 1024) {
      setFallo('La imagen original supera los 32 MB.');
      return;
    }
    setMedidas(null);
    setZoom(1);
    setCentro({ x: 0, y: 0 });
    setArchivo(URL.createObjectURL(seleccion));
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const inicial = dedos.current.get(evento.pointerId);
    if (!inicial) return;
    const { clientX: x, clientY: y, pointerId } = evento;
    const otro = [...dedos.current.entries()].find(([id]) => id !== pointerId)?.[1];
    dedos.current.set(pointerId, { x, y });
    if (otro) {
      const anterior = Math.hypot(inicial.x - otro.x, inicial.y - otro.y);
      if (anterior > 0)
        setZoom((valor) =>
          Math.max(1, Math.min(4, (valor * Math.hypot(x - otro.x, y - otro.y)) / anterior)),
        );
      return;
    }
    const marco = evento.currentTarget.getBoundingClientRect();
    if (marco.width && marco.height) {
      setCentro((posicion) => ({
        x: Math.max(-2, Math.min(2, posicion.x + (x - inicial.x) / marco.width)),
        y: Math.max(-2, Math.min(2, posicion.y + (y - inicial.y) / marco.height)),
      }));
    }
  }

  async function confirmar() {
    const actual = imagen.current;
    if (!actual || !medidas) return;
    setOcupado(true);
    setFallo('');
    try {
      await guardar(await exportarRecorte(actual, tipo, zoom, centro));
      setArchivo('');
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo preparar la foto.');
    } finally {
      setOcupado(false);
    }
  }

  async function quitar() {
    setFallo('');
    setOcupado(true);
    try {
      await retirar?.();
    } catch (e) {
      setFallo(e instanceof Error ? e.message : 'No se pudo quitar la foto.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex min-w-0 flex-wrap items-start gap-3">
        <div
          className={`relative w-32 max-w-full overflow-hidden rounded-2xl border border-linea bg-fondo ${archivo && tipo !== 'fondo' ? 'touch-none cursor-grab' : ''}`}
          style={{ aspectRatio: archivo ? proporcion : tipo === 'fondo' ? 16 / 9 : proporcion }}
          onPointerDown={(e) => {
            if (!archivo || tipo === 'fondo') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          }}
          onPointerMove={mover}
          onPointerUp={(e) => {
            dedos.current.delete(e.pointerId);
          }}
          onPointerCancel={(e) => {
            dedos.current.delete(e.pointerId);
          }}
        >
          {archivo ? (
            <Image
              unoptimized
              ref={imagen}
              src={archivo}
              alt="Vista previa del recorte"
              width={medidas?.ancho ?? 120}
              height={medidas?.alto ?? 120}
              draggable={false}
              className="pointer-events-none absolute max-w-none"
              style={
                medidas && cuadro
                  ? {
                      width: `${(100 * medidas.ancho) / cuadro.ancho}%`,
                      height: `${(100 * medidas.alto) / cuadro.alto}%`,
                      left: `${(-100 * cuadro.x) / cuadro.ancho}%`,
                      top: `${(-100 * cuadro.y) / cuadro.alto}%`,
                    }
                  : { opacity: 0 }
              }
              onLoad={(e) =>
                setMedidas({
                  ancho: e.currentTarget.naturalWidth,
                  alto: e.currentTarget.naturalHeight,
                })
              }
              onError={() => setFallo('El navegador no pudo abrir la foto.')}
            />
          ) : foto ? (
            <Image src={foto} alt="Fotografía actual" fill sizes="128px" className="object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center px-2 text-center text-nota text-tinta-suave">
              Sin fotografía
            </span>
          )}
          {archivo && tipo !== 'fondo' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/3 h-1/3 border-y border-white/60"
            />
          )}
        </div>
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            ref={camara}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              elegir(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <input
            ref={galeria}
            type="file"
            accept="image/*"
            hidden
            aria-label="Archivo de la galería"
            onChange={(e) => {
              elegir(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className={botonSimple}
            disabled={ocupado || reservado}
            onClick={() => camara.current?.click()}
          >
            Tomar foto
          </button>
          <button
            type="button"
            className={botonSimple}
            disabled={ocupado || reservado}
            onClick={() => galeria.current?.click()}
          >
            Elegir de la galería
          </button>
          {foto && !archivo && retirar && (
            <button
              type="button"
              className={botonSimple}
              disabled={ocupado || reservado}
              onClick={() => {
                void quitar();
              }}
            >
              Quitar foto
            </button>
          )}
        </div>
      </div>
      {archivo && (
        <div className="grid gap-2">
          {tipo !== 'fondo' && (
            <label className="grid gap-1 text-apoyo font-semibold">
              Zoom{' '}
              <input
                type="range"
                className="accent-marca"
                min={1}
                max={4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={botonMarca}
              disabled={ocupado || reservado || !medidas}
              onClick={() => {
                void confirmar();
              }}
            >
              {ocupado ? 'Subiendo…' : 'Usar esta foto'}
            </button>
            <button
              type="button"
              className={botonSimple}
              disabled={ocupado}
              onClick={() => setArchivo('')}
            >
              Cancelar recorte
            </button>
          </div>
        </div>
      )}
      {fallo && (
        <p role="alert" className="text-apoyo font-semibold text-marca-texto">
          {fallo}
        </p>
      )}
    </div>
  );
}

'use client';

import { type FormEvent, useState } from 'react';
import { botonMarca, botonSimple, campo } from '@/componentes/personal/estilos';
import { HojaDelPersonal } from '@/componentes/personal/hoja-del-personal';
import { mensajeDelPersonal } from '@/componentes/personal/sesion-del-personal';
import type { AjusteDeExistencia, ExistenciaControlada } from '@/lib/api-de-inventario';

const TIPOS = [
  ['conteo', 'Conté'],
  ['entrada', 'Llegó'],
  ['merma', 'Merma'],
] as const;

export function HojaDeAjuste({
  existencia,
  cerrar,
  ajustar,
  historial,
}: {
  existencia: ExistenciaControlada;
  cerrar: () => void;
  ajustar: (id: string, datos: AjusteDeExistencia) => Promise<void>;
  historial: () => void;
}) {
  const [tipo, setTipo] = useState<AjusteDeExistencia['tipo']>('conteo');
  const [texto, setTexto] = useState('');
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const cantidad = texto.trim() === '' ? Number.NaN : Number(texto);
  const valida =
    Number.isInteger(cantidad) &&
    cantidad >= (tipo === 'conteo' ? 0 : 1) &&
    cantidad <= 2_147_483_647;
  const resultado =
    tipo === 'conteo' ? cantidad : existencia.cantidad + (tipo === 'merma' ? -cantidad : cantidad);
  const delta = resultado - existencia.cantidad;

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!valida || ocupado) return;
    setOcupado(true);
    setError('');
    try {
      await ajustar(existencia.id, { tipo, cantidad, nota: nota.trim() });
      cerrar();
    } catch (e) {
      setError(mensajeDelPersonal(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <HojaDelPersonal
      titulo={existencia.nombre}
      alCerrar={() => {
        if (!ocupado) cerrar();
      }}
    >
      <form
        onSubmit={(e) => {
          void enviar(e);
        }}
        className="grid gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-tinta-suave">
            <strong className="tabular-nums text-tinta">{existencia.cantidad}</strong> unidades
            disponibles
          </p>
          <button type="button" onClick={historial} className={botonSimple} disabled={ocupado}>
            Ver historial
          </button>
        </div>
        <fieldset className="grid grid-cols-3 gap-1 rounded-full border border-linea bg-fondo p-1">
          <legend className="sr-only">Tipo de ajuste</legend>
          {TIPOS.map(([valor, rotulo]) => (
            <button
              type="button"
              key={valor}
              aria-pressed={tipo === valor}
              onClick={() => setTipo(valor)}
              className="min-h-11 rounded-full px-2 font-semibold aria-pressed:bg-marca aria-pressed:text-sobre-marca"
            >
              {rotulo}
            </button>
          ))}
        </fieldset>
        <label className="grid gap-1 font-semibold">
          Cantidad
          <input
            type="number"
            className={campo}
            inputMode="numeric"
            min={tipo === 'conteo' ? 0 : 1}
            step={1}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            required
          />
        </label>
        <label className="grid gap-1 font-semibold">
          <span className="flex items-center justify-between">
            Nota <span className="text-nota font-normal text-tinta-suave">{nota.length}/140</span>
          </span>
          <textarea
            className={campo}
            maxLength={140}
            rows={2}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </label>
        {valida && (
          <p className="rounded-2xl bg-fondo px-4 py-3 text-apoyo font-semibold">
            {resultado < 0
              ? 'La merma supera el stock disponible.'
              : `Quedarán ${resultado} (${delta > 0 ? '+' : ''}${delta})`}
          </p>
        )}
        {error && (
          <p role="alert" className="text-apoyo font-semibold text-marca-texto">
            {error}
          </p>
        )}
        <button type="submit" className={botonMarca} disabled={!valida || ocupado}>
          {ocupado ? 'Registrando…' : 'Confirmar ajuste'}
        </button>
      </form>
    </HojaDelPersonal>
  );
}

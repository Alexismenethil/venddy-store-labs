'use client';

import { useState } from 'react';
import { botonMarca, botonSimple, campo } from '@/componentes/personal/estilos';
import type { Movimiento } from '@/lib/api-de-caja';
import { centimosDesdeSoles } from '@/lib/montos';
import { CampoDeMonto } from './turno-de-caja';

export function MovimientoDeCaja({
  ocupado,
  problema,
  registrar,
}: {
  ocupado: boolean;
  problema: string;
  registrar: (movimiento: Movimiento) => void;
}) {
  const [tipo, setTipo] = useState<Movimiento['tipo']>('ingreso');
  const [texto, setTexto] = useState('');
  const [concepto, setConcepto] = useState('');
  const monto = centimosDesdeSoles(texto);
  const valido = monto !== null && monto > 0 && concepto.trim().length > 0;
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valido && !ocupado)
          registrar({ tipo, montoCentimos: monto, concepto: concepto.trim() });
      }}
    >
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Tipo de movimiento</legend>
        <button
          type="button"
          aria-pressed={tipo === 'ingreso'}
          className={tipo === 'ingreso' ? botonMarca : botonSimple}
          onClick={() => setTipo('ingreso')}
        >
          Ingreso
        </button>
        <button
          type="button"
          aria-pressed={tipo === 'retiro'}
          className={tipo === 'retiro' ? botonMarca : botonSimple}
          onClick={() => setTipo('retiro')}
        >
          Retiro
        </button>
      </fieldset>
      <CampoDeMonto etiqueta="Monto del movimiento" valor={texto} cambiar={setTexto} />
      <label className="block space-y-2 text-apoyo font-semibold">
        <span>Concepto</span>
        <input
          className={campo}
          value={concepto}
          maxLength={140}
          onChange={(e) => setConcepto(e.target.value)}
        />
      </label>
      {problema && (
        <p role="alert" className="text-apoyo text-marca-texto">
          {problema}
        </p>
      )}
      <button type="submit" className={`${botonMarca} w-full`} disabled={!valido || ocupado}>
        {ocupado ? 'Registrando…' : 'Registrar movimiento'}
      </button>
    </form>
  );
}

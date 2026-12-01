'use client';

import { useState } from 'react';
import { botonMarca, campo } from '@/componentes/personal/estilos';
import type { CuentaPorCobrar } from '@/lib/api-de-caja';
import { soles } from '@/lib/montos';

type Pedido = CuentaPorCobrar['pedidos'][number];
export type Correccion =
  | { tipo: 'anulacion'; pedido: Pedido }
  | {
      tipo: 'retiro';
      pedido: Pedido;
      linea: Pedido['lineas'][number];
    };

export function EditarCuenta({
  cambio,
  ocupado,
  problema,
  confirmar,
}: {
  cambio: Correccion;
  ocupado: boolean;
  problema: string;
  confirmar: (motivo: string, cantidad: number) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [cantidad, setCantidad] = useState(
    cambio.tipo === 'retiro' ? cambio.linea.cantidad - 1 : 0,
  );
  const valido = [...motivo.trim()].length >= 10;
  const total =
    cambio.tipo === 'retiro'
      ? cambio.pedido.totalCentimos -
        (cambio.linea.cantidad - cantidad) * cambio.linea.precioUnitarioCentimos
      : 0;
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (valido && !ocupado) confirmar(motivo.trim(), cantidad);
      }}
    >
      <div className="rounded-xl border border-linea bg-fondo p-4">
        <p className="font-display text-xl">Pedido N.º {cambio.pedido.numero}</p>
        <p className="mt-2 text-apoyo text-tinta-suave">
          {cambio.tipo === 'anulacion'
            ? 'Se anularán todas las comandas. Solo vuelve al stock lo que cocina todavía no marcó listo.'
            : `Nuevo total del pedido: ${soles(total)}`}
        </p>
      </div>
      {cambio.tipo === 'retiro' && (
        <label className="block space-y-2 text-apoyo font-semibold">
          <span>Unidades que quedan</span>
          <select
            className={campo}
            value={cantidad}
            onChange={(e) => setCantidad(Number(e.target.value))}
          >
            {Array.from({ length: cambio.linea.cantidad }, (_, i) => i).map((opcion) => (
              <option key={opcion} value={opcion}>
                {opcion}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block space-y-2 text-apoyo font-semibold">
        <span>Motivo</span>
        <textarea
          value={motivo}
          className={campo}
          rows={3}
          maxLength={140}
          placeholder="Ej. El cliente se retiró"
          onChange={(e) => setMotivo(e.target.value)}
        />
      </label>
      {problema && (
        <p role="alert" className="text-apoyo text-marca-texto">
          {problema}
        </p>
      )}
      <button className={`${botonMarca} w-full`} type="submit" disabled={ocupado || !valido}>
        {ocupado
          ? 'Guardando…'
          : cambio.tipo === 'retiro'
            ? 'Confirmar retiro'
            : 'Confirmar anulación'}
      </button>
    </form>
  );
}

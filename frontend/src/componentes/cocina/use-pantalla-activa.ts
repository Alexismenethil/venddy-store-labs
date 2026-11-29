'use client';

import { useEffect } from 'react';

export function usePantallaActiva() {
  useEffect(() => {
    if (!navigator.wakeLock) return;
    let bloqueo: WakeLockSentinel | undefined;
    let pendiente = false;
    let activo = true;
    async function encender() {
      if (
        !activo ||
        pendiente ||
        document.visibilityState !== 'visible' ||
        (bloqueo && !bloqueo.released)
      )
        return;
      pendiente = true;
      try {
        const concedido = await navigator.wakeLock.request('screen');
        if (activo) bloqueo = concedido;
        else await concedido.release();
      } catch {
        // El sistema puede negar el bloqueo por batería o visibilidad.
      } finally {
        pendiente = false;
      }
    }
    void encender();
    document.addEventListener('visibilitychange', encender);
    return () => {
      activo = false;
      document.removeEventListener('visibilitychange', encender);
      void bloqueo?.release().catch(() => {});
    };
  }, []);
}

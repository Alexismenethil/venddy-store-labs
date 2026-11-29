export function leerGuardado<T>(
  almacen: 'sessionStorage' | 'localStorage',
  clave: string,
  inicial: T,
): T {
  try {
    const guardado = window[almacen].getItem(clave);
    return guardado === null ? inicial : (JSON.parse(guardado) as T);
  } catch {
    return inicial;
  }
}

export function guardar<T>(
  almacen: 'sessionStorage' | 'localStorage',
  clave: string,
  datos: T | null,
): void {
  try {
    if (datos === null) window[almacen].removeItem(clave);
    else window[almacen].setItem(clave, JSON.stringify(datos));
  } catch {
    // La pestaña sigue operativa aunque el navegador impida persistirla.
  }
}

type Rect = { left: number; top: number; width: number; height: number };
type Radios = [number, number, number, number];

const MUESTRAS = 32;
const DURACION_MS = 620;

export function curvaBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const x = (s: number) => ((ax * s + bx) * s + cx) * s;
  const dx = (s: number) => (3 * ax * s + 2 * bx) * s + cx;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let paso = 0; paso < 8; paso++) {
      const error = x(s) - t;
      const pendiente = dx(s);
      if (Math.abs(error) < 1e-5 || Math.abs(pendiente) < 1e-6) break;
      s -= error / pendiente;
    }
    return ((ay * s + by) * s + cy) * s;
  };
}

const CURVA = curvaBezier(0.3, 0.75, 0.1, 1);
const mezclar = (a: number, b: number, p: number) => a + (b - a) * p;
const tramo = (t: number, desde: number, hasta: number) => {
  const x = Math.min(1, Math.max(0, (t - desde) / (hasta - desde)));
  return x * x * (3 - 2 * x);
};

const rectDe = (elemento: Element): Rect => {
  const { left, top, width, height } = elemento.getBoundingClientRect();
  return { left, top, width, height };
};

function radiosDe(elemento: HTMLElement, { width, height }: Rect): Radios {
  const estilo = getComputedStyle(elemento);
  const tope = Math.min(width, height) / 2;
  return [
    estilo.borderTopLeftRadius,
    estilo.borderTopRightRadius,
    estilo.borderBottomRightRadius,
    estilo.borderBottomLeftRadius,
  ].map((valor) => Math.min(Number.parseFloat(valor) || 0, tope)) as Radios;
}

export function tarjetaAHoja({
  foto,
  imagen,
  hoja,
}: {
  foto: HTMLElement;
  imagen: HTMLImageElement;
  hoja: HTMLElement;
}): Promise<void> | null {
  const interior = hoja.querySelector<HTMLElement>('[data-hoja-interior]');
  const portada = hoja.querySelector<HTMLElement>('[data-plato-portada]');
  const capaFoto = portada?.querySelector<HTMLElement>('[data-plato-foto]');
  if (!interior || !portada || !capaFoto) return null;
  const texto = portada.querySelector<HTMLElement>('[data-plato-texto]');
  const arco = portada.querySelector<HTMLElement>('[data-plato-arco]');
  const controles = portada.querySelector<HTMLElement>('[data-plato-controles]');
  const cuerpo = hoja.querySelector<HTMLElement>('[data-hoja-cuerpo]');
  const pie = hoja.querySelector<HTMLElement>('[data-hoja-pie]');

  const desde = rectDe(foto);
  const final = rectDe(hoja);
  const P = rectDe(portada);
  const radiosDesde = radiosDe(foto, desde);
  const radiosHasta = radiosDe(hoja, final);
  const nw = imagen.naturalWidth || 1;
  const nh = imagen.naturalHeight || 1;
  const kPortada = Math.max(P.width / nw, P.height / nh);

  const cuadros = new Map<HTMLElement, Keyframe[]>();
  const esquinas: Keyframe[] = [];
  const agregar = (elemento: HTMLElement | null, cuadro: Keyframe) => {
    if (!elemento) return;
    cuadros.set(elemento, [...(cuadros.get(elemento) ?? []), cuadro]);
  };

  for (let i = 0; i <= MUESTRAS; i++) {
    const t = i / MUESTRAS;
    const p = CURVA(t);
    const vw = mezclar(desde.width, final.width, p);
    const vh = mezclar(desde.height, final.height, p);
    const sx = vw / final.width;
    const sy = vh / final.height;
    const fw = mezclar(desde.width, P.width, p);
    const fh = mezclar(desde.height, P.height, p);
    const fsx = fw / P.width;
    const fsy = fh / P.height;
    const u = Math.max(fw / nw, fh / nh) / kPortada;
    const bajoFoto = fh - P.height;
    const nombre = tramo(t, 0.15, 0.68);
    const contenido = tramo(t, 0.1, 0.7);
    const radios = radiosDesde.map((radio, j) => mezclar(radio, radiosHasta[j] ?? 0, p));

    agregar(hoja, {
      offset: t,
      transform: `translate(${mezclar(desde.left, final.left, p) - final.left}px, ${mezclar(desde.top, final.top, p) - final.top}px) scale(${sx}, ${sy})`,
    });
    agregar(interior, { offset: t, transform: `scale(${1 / sx}, ${1 / sy})` });
    agregar(portada, { offset: t, transform: `scale(${fsx}, ${fsy})` });
    agregar(capaFoto, { offset: t, transform: `scale(${u / fsx}, ${u / fsy})` });
    agregar(texto, {
      offset: t,
      transform: `translateY(${(1 - nombre) * 14 * fsy}px) scale(${1 / fsx}, ${1 / fsy})`,
      opacity: nombre,
      filter: `blur(${(1 - nombre) * 6}px)`,
    });
    agregar(arco, { offset: t, opacity: tramo(t, 0.2, 0.62) });
    agregar(controles, {
      offset: t,
      transform: `scale(${1 / fsx}, ${1 / fsy})`,
      opacity: tramo(t, 0.4, 0.85),
    });
    agregar(cuerpo, {
      offset: t,
      transform: `translateY(${bajoFoto + (1 - contenido) * 18}px)`,
      opacity: contenido,
    });
    agregar(pie, {
      offset: t,
      transform: `translateY(${vh - final.height}px)`,
      opacity: tramo(t, 0.18, 0.75),
    });
    esquinas.push({
      offset: t,
      borderRadius: `${radios.map((radio) => `${radio / sx}px`).join(' ')} / ${radios.map((radio) => `${radio / sy}px`).join(' ')}`,
    });
  }

  const origenes: [HTMLElement | null, string][] = [
    [hoja, '0 0'],
    [interior, '0 0'],
    [portada, '0 0'],
    [capaFoto, '50% 50%'],
    [texto, '0 100%'],
    [controles, '0 0'],
  ];
  const previos = origenes.map(([elemento]) => elemento?.style.transformOrigin ?? '');
  for (const [elemento, origen] of origenes) if (elemento) elemento.style.transformOrigin = origen;

  const opciones: KeyframeAnimationOptions = {
    duration: DURACION_MS,
    easing: 'linear',
    fill: 'backwards',
  };
  const animaciones = [
    ...[...cuadros].map(([elemento, lista]) => elemento.animate(lista, opciones)),
    hoja.animate(esquinas, opciones),
  ];

  const limpiar = () => {
    for (const animacion of animaciones) animacion.cancel();
    origenes.forEach(([elemento], indice) => {
      if (elemento) elemento.style.transformOrigin = previos[indice] ?? '';
    });
  };
  return Promise.all(animaciones.map(({ finished }) => finished)).then(limpiar, limpiar);
}

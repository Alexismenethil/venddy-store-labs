export function EsperaDelAlta({ titulo, detalle }: { titulo: string; detalle: string }) {
  return (
    <div className="alta-espera" role="status">
      <div className="alta-orbita" aria-hidden="true">
        <span className="alta-orbita-luz" />
        <span className="portada-sello">v</span>
      </div>
      <p className="alta-espera-titulo">{titulo}</p>
      <p className="alta-nota alta-espera-detalle">{detalle}</p>
    </div>
  );
}

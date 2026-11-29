export function esOrigenPermitido(origen: string, origenWeb: string): boolean {
  if (!URL.canParse(origen)) return false;
  const candidato = new URL(origen);
  const web = new URL(origenWeb);
  return (
    candidato.protocol === web.protocol &&
    candidato.port === web.port &&
    (candidato.hostname === web.hostname || candidato.hostname.endsWith(`.${web.hostname}`))
  );
}

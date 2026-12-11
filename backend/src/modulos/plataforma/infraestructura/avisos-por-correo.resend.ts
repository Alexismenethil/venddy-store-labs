import type { AvisoDeAltas } from '../aplicacion/puertos';

export class AvisosPorCorreo implements AvisoDeAltas {
  constructor(
    private readonly opciones: {
      clave: string;
      remitente: string;
      destinatarios: readonly string[];
      origenWeb: string;
    },
    private readonly pedir: typeof fetch = fetch,
  ) {}

  async avisar({
    nombre,
    subdominio,
    correo,
  }: {
    nombre: string;
    subdominio: string;
    correo: string;
  }) {
    const { clave, remitente, destinatarios, origenWeb } = this.opciones;
    if (destinatarios.length === 0) return;
    const { protocol, host } = new URL(origenWeb);
    const respuesta = await this.pedir('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: remitente,
        to: [...destinatarios],
        subject: `Nuevo negocio en Venddy: ${nombre}`,
        text: [
          `${nombre} acaba de crear su negocio en Venddy.`,
          `Carta: ${protocol}//${subdominio}.${host}`,
          `Dueño: ${correo}`,
          '',
          `Revísalo en ${origenWeb}/plataforma`,
        ].join('\n'),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!respuesta.ok) throw new Error(`Resend respondió ${respuesta.status}.`);
  }
}

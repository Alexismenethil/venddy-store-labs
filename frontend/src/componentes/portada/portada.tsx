import { type CSSProperties, Fragment } from 'react';
import { LogoDeMedio } from '@/componentes/caja/logo-de-medio';
import { MEDIOS } from '@/componentes/caja/medios-de-pago';
import { IconoChispa, IconoIrA, IconoQr } from '@/componentes/ui/iconos';
import { BotonDeIngreso } from './boton-de-ingreso';
import { EscenaDePlatos } from './escena-de-platos';
import { serifDePortada } from './fuente-de-portada';
import { PalabraQueCambia } from './palabra-que-cambia';
import { VenddyConIa } from './venddy-con-ia';
import './portada.css';

const NEGOCIOS = ['heladería', 'cafetería', 'crepería', 'juguería', 'restaurante'] as const;
const orden = (valor: number) => ({ '--orden': valor }) as CSSProperties;

function Palabras({ palabras, desde }: { palabras: string[]; desde: number }) {
  return palabras.map((palabra, indice) => (
    <Fragment key={palabra}>
      <span className="portada-entra" style={orden(desde + indice)}>
        {palabra}
      </span>{' '}
    </Fragment>
  ));
}

export function Portada() {
  return (
    <div className={`portada ${serifDePortada.variable} relative isolate overflow-hidden`}>
      <div className="relative isolate grid min-h-dvh grid-rows-[auto_1fr] overflow-hidden">
        <EscenaDePlatos />

        <header className="portada-llega relative z-20 flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
          <a href="/" aria-label="Venddy Store, inicio" className="portada-marca">
            <span aria-hidden="true" className="portada-sello">
              v
            </span>
            venddy
          </a>
          <nav aria-label="Accesos" className="flex items-center gap-6">
            <a href="/crear" className="portada-enlace inline-flex items-center gap-1.5">
              <IconoChispa className="size-4" />
              Crea tu negocio
            </a>
            <BotonDeIngreso className="portada-enlace">Ingresar</BotonDeIngreso>
          </nav>
        </header>

        <main className="relative z-20 grid place-items-center px-6 pt-8 pb-14">
          <section
            aria-labelledby="titulo-portada"
            className="flex flex-col items-center text-center"
          >
            <h1 id="titulo-portada" className="portada-titular">
              <span className="md:block">
                <Palabras palabras={['Pedidos,', 'cocina', 'y', 'caja']} desde={0} />
              </span>
              <Palabras palabras={['para', 'tu']} desde={4} />
              <span className="portada-entra" style={orden(6)}>
                <PalabraQueCambia palabras={NEGOCIOS} />
              </span>
              <span className="sr-only">negocio de comida.</span>
            </h1>
            <p className="portada-entra portada-apoyo" style={orden(9)}>
              Tus clientes piden con el QR de su mesa. La cocina y la caja lo reciben al instante.
            </p>
            <div className="portada-entra mt-10" style={orden(11)}>
              <BotonDeIngreso className="portada-boton group">
                Ingresar a mi negocio
                <span className="portada-boton-flecha">
                  <IconoIrA className="size-4" />
                </span>
              </BotonDeIngreso>
            </div>
            <p className="portada-entra portada-qr" style={orden(12)}>
              <IconoQr className="size-4" />
              ¿Vas a pedir? Escanea el QR de tu mesa.
            </p>
          </section>
        </main>
      </div>

      <VenddyConIa />

      <footer className="portada-pie relative z-20">
        <span>© 2026 Venddy Store</span>
        <span className="hidden md:inline">Carta QR · Cocina · Caja · Reportes</span>
        <span className="flex items-center gap-3">
          Cobra con
          <span className="sr-only">efectivo, Yape, Plin, tarjeta y transferencia</span>
          <span className="flex items-center gap-2">
            {MEDIOS.map(({ id }) => (
              <LogoDeMedio key={id} medio={id} className="size-5" />
            ))}
          </span>
        </span>
      </footer>
    </div>
  );
}

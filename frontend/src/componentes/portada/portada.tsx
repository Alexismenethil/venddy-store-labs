import Image from 'next/image';
import type { CSSProperties } from 'react';
import { LogoDeMedio } from '@/componentes/caja/logo-de-medio';
import { MEDIOS } from '@/componentes/caja/medios-de-pago';
import { IconoQr } from '@/componentes/ui/iconos';
import { BotonDeIngreso } from './boton-de-ingreso';
import { PalabraQueCambia } from './palabra-que-cambia';
import './portada.css';

const NEGOCIOS = ['heladería', 'cafetería', 'crepería', 'juguería', 'restaurante'] as const;
const orden = (valor: number) => ({ '--orden': valor }) as CSSProperties;

export function Portada() {
  return (
    <div className="portada relative isolate flex min-h-dvh flex-col overflow-x-clip bg-fondo text-tinta antialiased">
      <span
        aria-hidden="true"
        className="portada-cielo pointer-events-none absolute inset-0 -z-10"
      />
      <header className="mx-auto flex w-full max-w-[80rem] items-center justify-between px-6 py-6 lg:px-12">
        <a href="/" aria-label="Venddy Store, inicio" className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-[0.7rem] bg-marca font-display text-[1.15rem] text-sobre-marca italic shadow-[0_8px_18px_-8px_rgb(18_62_124/0.7)]"
          >
            v
          </span>
          <span className="portada-titulo text-[1.4rem] tracking-[-0.03em]">venddy</span>
        </a>
        <BotonDeIngreso className="inline-flex h-10 items-center rounded-full px-4 text-[0.92rem] font-semibold text-tinta/75 transition-colors hover:bg-tinta/5 hover:text-tinta">
          Ingresar
        </BotonDeIngreso>
      </header>

      <main className="mx-auto grid w-full max-w-[80rem] flex-1 items-center gap-16 px-6 pt-4 pb-20 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-8 lg:px-12 lg:pt-0 lg:pb-12">
        <section aria-labelledby="titulo-portada" className="max-w-[40rem]">
          <h1
            id="titulo-portada"
            className="portada-titulo portada-aparece text-[clamp(2.6rem,5vw,4.5rem)] leading-[1.03] tracking-[-0.04em]"
            style={orden(0)}
          >
            Pedidos, cocina y caja para tu <PalabraQueCambia palabras={NEGOCIOS} />
            <span className="sr-only">negocio de comida.</span>
          </h1>
          <p
            className="portada-aparece mt-6 max-w-[26rem] text-[1.12rem] leading-[1.6] text-tinta/65"
            style={orden(1)}
          >
            Tus clientes piden con el QR de su mesa. La cocina y la caja lo reciben al instante.
          </p>
          <div className="portada-aparece mt-10" style={orden(2)}>
            <BotonDeIngreso className="group inline-flex h-14 items-center gap-4 rounded-full bg-marca pr-2 pl-7 text-[1.02rem] font-semibold text-sobre-marca shadow-[0_18px_40px_-18px_rgb(18_62_124/0.85)] transition-transform duration-300 ease-liquido hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca">
              Ingresar a mi negocio
              <span className="grid size-10 place-items-center rounded-full bg-sobre-marca text-marca transition-transform duration-300 ease-liquido group-hover:rotate-45">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none">
                  <path
                    d="M7 17 17 7M9 7h8v8"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </BotonDeIngreso>
          </div>
          <p
            className="portada-aparece mt-8 flex items-center gap-2.5 text-[0.92rem] text-tinta/55"
            style={orden(3)}
          >
            <span className="grid size-8 place-items-center rounded-full bg-marca/8 text-marca">
              <IconoQr className="size-4" />
            </span>
            ¿Vas a pedir? Escanea el QR de tu mesa.
          </p>
        </section>
        <Escena />
      </main>

      <footer className="mx-auto flex w-full max-w-[80rem] flex-wrap items-center justify-between gap-4 px-6 pt-2 pb-7 text-[0.82rem] text-tinta/45 lg:px-12">
        <span>© 2026 Venddy Store</span>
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

function Escena() {
  return (
    <div className="portada-sube relative mx-auto w-full max-w-[44rem] lg:mr-0 lg:ml-auto">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 140"
        className="absolute -top-20 left-[8%] hidden w-[84%] text-marca/30 lg:block"
        fill="none"
      >
        <path
          d="M4 136C70 30 210 -6 396 52"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeDasharray="0.5 10"
          strokeLinecap="round"
        />
      </svg>
      <span
        aria-hidden="true"
        className="portada-flota absolute -top-[5.4rem] right-[4%] z-20 hidden size-11 lg:grid place-items-center rounded-full bg-superficie text-marca shadow-[0_14px_30px_-14px_rgb(15_23_42/0.5)]"
      >
        <IconoQr className="size-5" />
      </span>
      <Foto nombre="copa-oreo" className="-top-9 -left-3 w-[23%] -rotate-[8deg] sm:-left-10" />
      <Foto
        nombre="frappe-de-fresa"
        className="-right-3 -bottom-12 w-[21%] rotate-[7deg] [animation-delay:-3s] sm:-right-9"
      />
      <div className="portada-escenario relative aspect-[16/11] overflow-hidden rounded-[2rem] pt-[8%] pl-[24%] sm:rounded-[2.5rem]">
        <Image
          src="/portada/panel.webp"
          alt="Panel de Venddy: ventas por hora con la hora pico y los medios de pago en una dona con sus logos."
          width={1800}
          height={1125}
          priority
          sizes="(min-width: 1024px) 46rem, 100vw"
          className="portada-captura w-[122%] max-w-none rounded-tl-[1rem]"
        />
      </div>
      <div className="absolute -bottom-[9%] left-[3%] z-30 w-[33%]">
        <div className="portada-telefono relative rounded-[13%/6%] bg-[#0e1116] p-[3.2%]">
          <Image
            src="/portada/carta.webp"
            alt="Carta de un local en el teléfono, con su buscador y sus secciones."
            width={780}
            height={1688}
            sizes="(min-width: 1024px) 15rem, 33vw"
            className="w-full rounded-[11%/5%]"
          />
          <span
            aria-hidden="true"
            className="absolute top-[3.6%] left-1/2 h-[3.4%] w-[30%] -translate-x-1/2 rounded-full bg-[#0e1116]"
          />
        </div>
      </div>
    </div>
  );
}

function Foto({ nombre, className }: { nombre: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`portada-flota absolute z-20 aspect-4/5 overflow-hidden rounded-[1.3rem] border-[5px] border-white shadow-[0_26px_50px_-22px_rgb(15_23_42/0.55)] ${className}`}
    >
      <Image
        src={`/demo/productos/${nombre}.webp`}
        alt=""
        fill
        sizes="10rem"
        className="object-cover"
      />
    </span>
  );
}

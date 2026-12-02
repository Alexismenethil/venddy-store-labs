import { LogoDeMedio } from '@/componentes/caja/logo-de-medio';
import { medioDe } from '@/componentes/caja/medios-de-pago';
import { panel } from '@/componentes/personal/estilos';
import type { ReporteDeVentas } from '@/lib/api-de-reportes';
import { soles } from '@/lib/montos';
import { Dona } from './dona';
import { solesCortos } from './formato';
import { Encabezado } from './piezas';

export function MediosDePago({ medios }: { medios: ReporteDeVentas['mediosDePago'] }) {
  const usados = medios
    .filter(({ montoCentimos }) => montoCentimos > 0)
    .toSorted((a, b) => b.montoCentimos - a.montoCentimos);
  const total = usados.reduce((suma, { montoCentimos }) => suma + montoCentimos, 0);
  return (
    <section aria-labelledby="titulo-medios" className={`${panel} min-w-0 p-5 sm:p-7`}>
      <Encabezado
        id="titulo-medios"
        titulo="Medios de pago"
        detalle="Un cobro mixto suma cada parte a su medio."
      />
      <div className="mt-5">
        <Dona
          titulo="Medios de pago"
          formato={soles}
          centro={solesCortos(total)}
          rotulo="cobrado"
          partes={usados.map(({ medio, montoCentimos, cobros }) => ({
            clave: medio,
            nombre: medioDe(medio).nombre,
            valor: montoCentimos,
            color: medioDe(medio).color,
            icono: <LogoDeMedio medio={medio} className="size-9" />,
            detalle: `${cobros} ${cobros === 1 ? 'cobro' : 'cobros'}`,
          }))}
        />
      </div>
    </section>
  );
}

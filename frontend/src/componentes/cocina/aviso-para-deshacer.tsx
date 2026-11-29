import { IconoCheck } from '@/componentes/ui/iconos';

export function AvisoParaDeshacer({ numero, deshacer }: { numero: number; deshacer: () => void }) {
  return (
    <div className="cocina-deshacer fixed inset-x-4 bottom-4 z-20 mx-auto w-auto max-w-md overflow-hidden rounded-2xl bg-marca text-sobre-marca shadow-hoja">
      <div className="flex items-center gap-3 px-4 py-2.5">
        <IconoCheck className="size-5 shrink-0" />
        <p className="flex-1 text-apoyo font-semibold">Comanda {numero} lista</p>
        <button
          type="button"
          className="min-h-11 rounded-lg border border-current/40 px-3.5 text-apoyo font-bold hover:bg-sobre-marca/10"
          onClick={deshacer}
        >
          Deshacer
        </button>
      </div>
      <span aria-hidden="true" className="cocina-drenaje block h-0.5 bg-sobre-marca/75" />
    </div>
  );
}

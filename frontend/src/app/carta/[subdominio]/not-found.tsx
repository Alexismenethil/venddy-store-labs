export default function CartaNoEncontrada() {
  return (
    <main className="resplandor mx-auto grid min-h-dvh max-w-lg content-center px-6 py-12 text-center">
      <p className="rotulo text-marca-texto">Venddy Store</p>
      <h1 className="mt-3 font-display text-4xl leading-tight">Carta no encontrada</h1>
      <span aria-hidden="true" className="filete mx-auto mt-6 w-40" />
      <p className="mt-6 text-tinta-suave">
        Comprueba el enlace de la carta y vuelve a intentarlo.
      </p>
    </main>
  );
}

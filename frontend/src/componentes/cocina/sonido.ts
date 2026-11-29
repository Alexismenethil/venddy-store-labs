let contexto: AudioContext | null = null;

export async function armarSonido(): Promise<boolean> {
  if (!globalThis.AudioContext) return false;
  try {
    contexto ??= new AudioContext();
    if (contexto.state !== 'running') await contexto.resume();
    return contexto.state === 'running';
  } catch {
    return false;
  }
}

function tocar(frecuencias: readonly number[], duracion: number) {
  const audio = contexto;
  if (audio?.state !== 'running') return;
  const inicio = audio.currentTime;
  for (const [indice, frecuencia] of frecuencias.entries()) {
    const cuando = inicio + indice * duracion * 0.8;
    const oscilador = audio.createOscillator();
    const ganancia = audio.createGain();
    oscilador.frequency.value = frecuencia;
    ganancia.gain.setValueAtTime(0.001, cuando);
    ganancia.gain.exponentialRampToValueAtTime(0.12, cuando + 0.017);
    ganancia.gain.exponentialRampToValueAtTime(0.001, cuando + duracion);
    oscilador.connect(ganancia).connect(audio.destination);
    oscilador.start(cuando);
    oscilador.stop(cuando + duracion);
  }
}

export const tocarCampanilla = () => tocar([659, 880], 0.26);
export const tocarDemora = () => tocar([392, 329], 0.36);

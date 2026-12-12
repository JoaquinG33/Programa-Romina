// Datos de la clave dicotómica (separados de la interfaz para poder probarlos).
// Es una ELABORACIÓN pedagógica: cada dilema resume caracteres que las fuentes dan para cada grupo.

export interface Lead {
  text: string;
  to: string; // id de otro dilema o de un resultado («=grupo»)
}
export interface Couplet {
  id: string;
  a: Lead;
  b: Lead;
}
export const KEY: Couplet[] = [
  { id: '1', a: { text: 'Sin clorofila; se alimenta por absorción; cuerpo formado por hifas (micelio) con pared de quitina.', to: '2' }, b: { text: 'Con clorofila; hace fotosíntesis.', to: '4' } },
  { id: '2', a: { text: 'Hifas sin tabiques (cenocíticas); reproducción sexual por zigosporas.', to: '=zigomicetos' }, b: { text: 'Hifas tabicadas (septadas).', to: '3' } },
  { id: '3', a: { text: 'Esporas sexuales formadas dentro de ascas (en general 8).', to: '=ascomicetos' }, b: { text: 'Esporas sexuales formadas por fuera, sobre basidios (en general 4).', to: '=basidiomicetos' } },
  { id: '4', a: { text: 'Sin embrión retenido en la planta madre; gametangios sin cubierta de células estériles.', to: '=algas' }, b: { text: 'El embrión se desarrolla sobre la planta madre; gametangios pluricelulares con cubierta.', to: '5' } },
  { id: '5', a: { text: 'Sin tejido vascular lignificado; la planta verde que se ve es el gametofito (n).', to: '=briofitas' }, b: { text: 'Con xilema y floema; la planta dominante es el esporofito (2n).', to: '6' } },
  { id: '6', a: { text: 'Sin semillas: se dispersa por esporas.', to: '=pteridofitas' }, b: { text: 'Con semillas.', to: '7' } },
  { id: '7', a: { text: 'Óvulos expuestos sobre escamas u hojas modificadas; sin ovario ni fruto verdadero.', to: '=gimnospermas' }, b: { text: 'Óvulos encerrados en un ovario que madura en fruto; con flores.', to: '=angiospermas' } },
];
export const GROUPS: Record<string, { label: string; concept: string }> = {
  zigomicetos: { label: 'Zigomicetos', concept: 'hon-quitridios-zigos' },
  ascomicetos: { label: 'Ascomicetos', concept: 'hon-ascomicetos' },
  basidiomicetos: { label: 'Basidiomicetos', concept: 'hon-basidiomicetos' },
  algas: { label: 'Algas', concept: 'alg-concepto' },
  briofitas: { label: 'Briófitas', concept: 'bri-origen' },
  pteridofitas: { label: 'Pteridófitas (plantas vasculares sin semilla)', concept: 'pte-vascular' },
  gimnospermas: { label: 'Gimnospermas', concept: 'gim-semilla' },
  angiospermas: { label: 'Angiospermas', concept: 'ang-flor' },
};
export interface Specimen {
  name: string;
  desc: string;
  group: string;
  concept: string;
}
export const SPECIMENS: Specimen[] = [
  { name: 'Moho negro del pan (*Rhizopus*)', desc: 'Micelio algodonoso sobre pan; hifas sin tabiques con estolones y rizoides; esporangios negros; cuando se encuentran micelios + y – se forma una espora de pared gruesa.', group: 'zigomicetos', concept: 'hon-quitridios-zigos' },
  { name: 'Colmenilla (*Morchella*)', desc: 'Hongo con cuerpo fructífero alveolado; hifas tabicadas; las esporas sexuales se forman de a ocho dentro de células en forma de saco.', group: 'ascomicetos', concept: 'hon-ascomicetos' },
  { name: 'Champiñón (*Agaricus bisporus*)', desc: 'Seta con sombrero y laminillas; hifas tabicadas con fíbulas; las esporas se forman en el exterior de células en forma de maza.', group: 'basidiomicetos', concept: 'hon-basidiomicetos' },
  { name: 'Lechuga de mar (*Ulva*)', desc: 'Lámina verde de dos capas de células, fijada a las rocas del intermareal; gametos liberados al agua; sin embrión.', group: 'algas', concept: 'alg-clorofitas' },
  { name: 'Kelp (*Laminaria*)', desc: 'Talo pardo de gran tamaño con rizoide, estipe y lámina; esporas y gametos liberados al agua, sin embrión protegido.', group: 'algas', concept: 'alg-feofitas' },
  { name: '*Marchantia*', desc: 'Talo verde aplanado y ramificado con rizoides, sin vasos; los esporofitos son pequeños y crecen sobre el talo, del que dependen.', group: 'briofitas', concept: 'bri-hepaticas' },
  { name: 'Musgo (*Polytrichum*)', desc: 'Plantitas verdes con «tallitos» y «hojitas» sin vasos lignificados; sobre ellas, una cápsula sobre un pedicelo.', group: 'briofitas', concept: 'bri-musgos' },
  { name: 'Helecho', desc: 'Frondes con haces vasculares; en el envés, soros de esporangios; no forma semillas.', group: 'pteridofitas', concept: 'pte-helechos' },
  { name: 'Cola de caballo (*Equisetum*)', desc: 'Tallos articulados con vainas en los nudos; esporangióforos agrupados en estróbilos; sin semillas.', group: 'pteridofitas', concept: 'pte-equisetos' },
  { name: 'Pino (*Pinus*)', desc: 'Árbol de hojas aciculares; las semillas se forman sobre las escamas de conos leñosos, sin ovario.', group: 'gimnospermas', concept: 'gim-coniferas' },
  { name: '*Ginkgo biloba*', desc: 'Árbol de hojas en abanico; óvulos desnudos en pares sobre pedúnculos; semilla con cubierta externa carnosa (no es un fruto).', group: 'gimnospermas', concept: 'gim-ginkgo' },
  { name: 'Menta', desc: 'Tallo cuadrangular, hojas opuestas aromáticas, flores bilabiadas con ovario súpero que forma cuatro núculas.', group: 'angiospermas', concept: 'ang-lamiaceae' },
  { name: 'Maíz', desc: 'Flores reducidas en espigas; cada grano es un fruto (cariopsis) formado a partir de un ovario.', group: 'angiospermas', concept: 'ang-poaceae' },
];


/** Camino correcto desde el dilema 1 hasta un grupo, o null si la clave no lo alcanza. */
export function pathTo(group: string, from = '1'): { couplet: string; choice: 'a' | 'b' }[] | null {
  const c = KEY.find((x) => x.id === from);
  if (!c) return null;
  for (const choice of ['a', 'b'] as const) {
    const to = c[choice].to;
    if (to === '=' + group) return [{ couplet: c.id, choice }];
    if (!to.startsWith('=')) {
      const rest = pathTo(group, to);
      if (rest) return [{ couplet: c.id, choice }, ...rest];
    }
  }
  return null;
}

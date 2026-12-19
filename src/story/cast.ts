import type { SpeakerId, Text } from './types.ts';
import { L } from './types.ts';

export interface Speaker {
  /** Nombre que se muestra (`null` = sin nombre, como La Voz). El héroe usa su mote. */
  name: Text | null;
  /** Especie del retrato; el héroe usa su especie inicial y La Voz no tiene retrato. */
  speciesId: number | null;
}

/** Reparto: los personajes son Pokémon y hablan con sus retratos de SpriteCollab. */
export const CAST: Record<SpeakerId, Speaker> = {
  narrator: { name: null, speciesId: null },
  hero: { name: null, speciesId: null },
  aska: { name: L('Aska', 'Aska'), speciesId: 38 }, // Ninetales
  boreal: { name: L('Boreal', 'Boreal'), speciesId: 17 }, // Pidgeotto
  lumen: { name: L('Lumen', 'Lumen'), speciesId: 133 }, // Eevee
  brasa: { name: L('Brasa', 'Ember'), speciesId: 58 }, // Growlithe
  garra: { name: L('Garra', 'Claw'), speciesId: 52 }, // Meowth, el mercader
  savia: { name: L('Savia', 'Sap'), speciesId: 113 }, // Chansey, la curandera
  ardan: { name: L('Ardan', 'Ardan'), speciesId: 59 }, // Arcanine, el Alfa de la Manada
  ambar: { name: L('Ámbar', 'Amber'), speciesId: 241 }, // Miltank, la curandera de la Aldea
  cenizo: { name: L('Cenizo', 'Cinder'), speciesId: 228 }, // Houndour, vigía del camino del este
  chispa: { name: L('Chispa', 'Spark'), speciesId: 240 }, // Magby, cría de la Aldea
  entei: { name: L('Entei', 'Entei'), speciesId: 244 }, // el Volcán que Camina
  cefira: { name: L('Céfira', 'Zephyra'), speciesId: 334 }, // Altaria, la curandera del Paso
  nimbo: { name: L('Nimbo', 'Nimbus'), speciesId: 333 }, // Swablu, aprendiz de Vigía
  cresta: { name: L('Cresta', 'Crest'), speciesId: 22 }, // Fearow, guardiana del Mirador
  cierzo: { name: L('Cierzo', 'Gale'), speciesId: 227 }, // Skarmory, el Alto Vigía
  heliana: { name: L('Heliana', 'Heliana'), speciesId: 192 }, // Sunflora, la curandera del Risco del Alba
  ascua: { name: L('Ascua', 'Blaze'), speciesId: 663 }, // Talonflame, la Vigía del Alba
  moltres: { name: L('Moltres', 'Moltres'), speciesId: 146 }, // la Llama que Despierta el Alba
  gelida: { name: L('Gélida', 'Rime'), speciesId: 362 }, // Glalie, la Vigía de la Escarcha
  nivea: { name: L('Nívea', 'Nivea'), speciesId: 131 }, // Lapras, la curandera de la Senda de Escarcha
  calma: { name: L('Calma', 'Calm'), speciesId: 242 }, // Blissey, la curandera del Camino de la Grieta
  pelusa: { name: L('Pelusa', 'Fluff'), speciesId: 417 }, // Pachirisu, la curandera de la Llanura de la Tormenta
  tormenta: { name: L('La Tormenta del Día Partido', 'The Storm of the Sundered Day'), speciesId: 890 }, // Eternatus: lo que quedó sin decir
  silencio: { name: L('El Silencio', 'The Silence'), speciesId: 442 }, // Spiritomb: ciento ocho voces atadas en una
  vislumbre: { name: L('Vislumbre', 'Glimmer'), speciesId: 405 }, // Luxray, el Vigía del Rayo del santuario
  raikou: { name: L('Raikou', 'Raikou'), speciesId: 243 }, // la Tormenta Encarnada
  centella: { name: L('Centella', 'Flash'), speciesId: 310 }, // Manectric, la Vigía del Rayo
  zapdos: { name: L('Zapdos', 'Zapdos'), speciesId: 145 }, // el Trueno que Rasga el Cielo
  faro: { name: L('Faro', 'Beacon'), speciesId: 181 }, // Ampharos, el curandero de la Senda del Trueno
  cala: { name: L('Cala', 'Cove'), speciesId: 230 }, // Kingdra, la Vigía de la Aurora
  suicune: { name: L('Suicune', 'Suicune'), speciesId: 245 }, // la Aurora de las Aguas
  marea: { name: L('Marea', 'Tide'), speciesId: 134 }, // Vaporeon, la curandera de la Orilla de la Aurora
  forja: { name: L('Forja', 'Forge'), speciesId: 126 }, // Magmar, la guardiana de la Caldera de Entei
  fumarola: { name: L('Fumarola', 'Fumarole'), speciesId: 219 }, // Magcargo, la curandera de la Ruta de la Ceniza
  articuno: { name: L('Articuno', 'Articuno'), speciesId: 144 }, // la Escarcha Eterna
};

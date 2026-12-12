import type { SubjectPack } from '../../core/types';
import sources from './sources.json';
import { sistematica } from './units/sistematica';
import { hongos } from './units/hongos';
import { algas } from './units/algas';
import { briofitas } from './units/briofitas';
import { pteridofitas } from './units/pteridofitas';
import { gimnospermas } from './units/gimnospermas';
import { angiospermas } from './units/angiospermas';
import { visuals } from './visuals';
import { cycles } from './cycles';

/** Paquete de la asignatura. Para otra materia: crear src/subjects/<id>/index.ts con la misma forma. */
export const botanica: SubjectPack = {
  id: 'botanica',
  title: 'Botánica',
  institution: 'Unidad curricular de Botánica (programa: Contenido.pdf)',
  // Competencias específicas, textuales del programa (Contenido.pdf p. 1).
  competencies: [
    'Analiza las bases del agrupamiento de organismos vegetales en los sistemas de clasificación.',
    'Conoce la morfología y anatomía de estructuras vegetales, correspondientes a diferentes Divisiones.',
    'Comprende las relaciones existentes entre el ambiente de vida, la anatomía, la estructura y función en los diferentes organismos.',
  ],
  sources: sources.documents,
  // Orden pedagógico: sistemática es transversal; hongos y algas preceden a las plantas terrestres.
  units: [sistematica, hongos, algas, briofitas, pteridofitas, gimnospermas, angiospermas],
  visuals,
  cycles,
};

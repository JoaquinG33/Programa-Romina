// Tipos mínimos de Node usados por las pruebas (evita agregar @types/node como dependencia).
declare module 'node:fs' {
  export function readFileSync(path: string, enc: 'utf8'): string;
  export function writeFileSync(path: string, data: string): void;
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
}

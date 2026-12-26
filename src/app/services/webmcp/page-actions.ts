import { DestroyRef, inject } from '@angular/core';

/** Lo que hace una herramienta de tool-list.ts. Siempre devuelve un objeto. */
export type AgentAction_t = (input: any) => object | Promise<object>;

const actions = new Map<string, AgentAction_t>();

/**
 * Lo que hace una herramienta de tool-list.ts, mientras su página está abierta.
 * Se llama en el constructor de la página. Los argumentos los escribe el agente:
 * hay que comprobarlos.
 */
export function pageTool(name: string, action: AgentAction_t): void {
  actions.set(name, action);
  inject(DestroyRef).onDestroy(() => {
    // La página en el otro idioma se crea antes de quitar esta.
    if (actions.get(name) === action) actions.delete(name);
  });
}

export const pageAction = (name: string) => actions.get(name);

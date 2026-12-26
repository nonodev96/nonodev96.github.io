import { DOCUMENT, DestroyRef, afterNextRender, inject } from '@angular/core';

/** Una herramienta para agentes de IA. Siempre devuelve un objeto. */
export interface AgentTool_t {
  name: string;
  /** En inglés, como el resto de textos que solo leen los agentes. */
  description: string;
  /** JSON Schema de lo que recibe `execute`. */
  inputSchema: object;
  /** No cambia nada en la página. */
  readOnly?: boolean;
  /** Los argumentos los escribe el agente: hay que comprobarlos. */
  execute(input: any): object | Promise<object>;
}

type Register_t = (
  tool: object,
  options?: { signal?: AbortSignal }
) => Promise<void> | void;

/** Las dos versiones de la API. Las definiciones de TypeScript aún no las traen. */
interface AgentWindow_t {
  /** La definitiva (https://webmachinelearning.github.io/webmcp/). */
  toolManager?: { registerTool: Register_t };
  document: {
    /** La de la prueba de Chrome, que se retirará. */
    modelContext?: { registerTool: Register_t };
  };
}

const agentWindow = (document: Document) =>
  document.defaultView as unknown as AgentWindow_t | null;

/** El navegador tiene WebMCP. */
export function hasWebMcp(document: Document): boolean {
  const view = agentWindow(document);
  return !!(view?.toolManager ?? view?.document.modelContext);
}

export async function registerTool(
  document: Document,
  tool: AgentTool_t,
  signal?: AbortSignal
): Promise<void> {
  const view = agentWindow(document);
  const { name, description, inputSchema, readOnly = false } = tool;
  const execute = async (input?: object) => tool.execute(input ?? {});
  const options = signal ? { signal } : {};
  if (view?.toolManager) {
    await view.toolManager.registerTool(
      {
        name,
        naturalLanguageProperties: {
          description,
          inputSchema,
          outputSchema: { type: 'object' },
          annotations: { effectHint: readOnly ? 'none' : 'modifies' }
        },
        execute
      },
      options
    );
  } else {
    await view?.document.modelContext?.registerTool(
      {
        name,
        description,
        inputSchema,
        annotations: { readOnlyHint: readOnly },
        execute
      },
      options
    );
  }
}

/**
 * Registra una herramienta mientras la página está abierta. Se llama en el
 * constructor del componente. Sin WebMCP en el navegador no hace nada.
 */
export function pageTool(tool: AgentTool_t): void {
  const document = inject(DOCUMENT);
  const open = new AbortController();
  inject(DestroyRef).onDestroy(() => open.abort());
  afterNextRender(() => {
    if (!hasWebMcp(document)) return;
    registerTool(document, tool, open.signal).catch((error) => {
      if (!open.signal.aborted) console.error('[webmcp]', error);
    });
  });
}

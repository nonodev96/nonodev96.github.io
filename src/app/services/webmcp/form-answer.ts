/** El envío de un formulario por un agente de IA, con WebMCP. */
interface AgentSubmitEvent_t extends SubmitEvent {
  agentInvoked?: boolean;
  respondWith?: (answer: Promise<unknown>) => void;
}

/**
 * Para los formularios anotados con `toolname`: si lo ha enviado un agente de
 * IA, le devuelve el resultado. Va después de preventDefault().
 */
export function answerAgent(event: Event, answer: unknown): void {
  const submit = event as AgentSubmitEvent_t;
  if (submit.agentInvoked) submit.respondWith?.(Promise.resolve(answer));
}

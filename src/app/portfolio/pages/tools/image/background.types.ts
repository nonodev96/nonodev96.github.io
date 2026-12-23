/** Lo que se dicen la página y background.worker.ts. */
export interface MaskRequest_t {
  id: number;
  /** La imagen a 320 x 320, que es lo que admite el modelo. */
  input: ImageData;
  /** La misma con más detalle, para ajustar los bordes de la máscara. */
  guide: ImageData;
}

export type MaskResponse_t =
  | { id: number; mask: ImageData }
  | { id: number; error: string };

# u2netp

Modelo con el que el editor de imágenes quita el fondo (`/herramientas/editor-imagenes/quitar-fondo`).

- Es U²-Netp, la versión pequeña de [U²-Net](https://github.com/xuebinqin/U-2-Net), de Xuebin Qin y otros.
- Licencia: Apache 2.0, en `LICENSE`.
- Formato: TensorFlow.js (graph-model), convertido con `scripts/onnx-a-tfjs.py` a partir de `u2netp.onnx`. Cambios respecto al original: canales al final y sin las salidas auxiliares.
- Entrada: imagen de [1, 320, 320, 3]. Salida: una máscara de [1, 320, 320, 1].
- SHA-256 del ONNX de partida: `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8`

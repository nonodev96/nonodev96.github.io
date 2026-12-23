"""
Convierte U²-Netp de ONNX a un modelo de TensorFlow.js (graph-model).

    pip install onnx numpy
    python scripts/onnx-a-tfjs.py u2netp.onnx src/assets/models/u2netp

Traduce solo las operaciones que usa esa red, sin pasar por TensorFlow. Guarda
los pesos sin redondear y descarta las salidas auxiliares, que solo sirven para
entrenar. El modelo espera la imagen como [1, 320, 320, 3], con los canales al
final, y devuelve la máscara como [1, 320, 320, 1].
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import numpy_helper

SIDE = 320

source, target = Path(sys.argv[1]), Path(sys.argv[2])
graph = onnx.load(source).graph
weights = {w.name: numpy_helper.to_array(w) for w in graph.initializer}
producer = {out: node for node in graph.node for out in node.output}

nodes = []
manifest = []
data = bytearray()
sides = {}  # lado de cada tensor, que siempre es cuadrado


def attributes(node):
    return {a.name: onnx.helper.get_attribute_value(a) for a in node.attribute}


def ints(*values):
    return {"list": {"i": [str(v) for v in values]}}


def text(value):
    return {"s": base64.b64encode(value.encode()).decode()}


FLOAT = {"type": "DT_FLOAT"}
NHWC = {"data_format": text("NHWC")}


def add(name, op, inputs, **attr):
    nodes.append({"name": name, "op": op, "input": inputs, "attr": {"T": FLOAT, **attr}})


def constant(name, values):
    values = np.asarray(values)
    is_float = values.dtype.kind == "f"
    entry = {"name": name, "shape": list(values.shape), "dtype": "float32" if is_float else "int32"}
    data.extend(values.astype("<f4" if is_float else "<i4").tobytes())
    manifest.append(entry)
    kind = "DT_FLOAT" if is_float else "DT_INT32"
    shape = {"dim": [{"size": str(n)} for n in values.shape]}
    nodes.append({
        "name": name,
        "op": "Const",
        "attr": {"dtype": {"type": kind}, "value": {"tensor": {"dtype": kind, "tensorShape": shape}}},
    })
    return name


def resized_like(name):
    """El tamaño de cada ampliación se calcula en la red: se busca de qué tensor sale."""
    node = producer[name]
    if node.op_type == "Shape":
        return node.input[0]
    # El tamaño es el último dato que se junta; lo anterior son lote y canales.
    return resized_like(node.input[-1] if node.op_type == "Concat" else node.input[0])


def convert(node):
    name = node.output[0]
    attr = attributes(node)
    first = node.input[0] if node.input else None
    if node.op_type == "Conv":
        kernel = weights[node.input[1]].transpose(2, 3, 1, 0)
        assert attr["group"] == 1 and attr["strides"] == [1, 1]
        # Relleno que conserva el tamaño: lo que TensorFlow llama SAME.
        assert attr["pads"][0] == attr["dilations"][0] * (kernel.shape[0] // 2)
        add(name + "_conv", "Conv2D", [first, constant(name + "_kernel", kernel)],
            strides=ints(1, 1, 1, 1), padding=text("SAME"),
            dilations=ints(1, *attr["dilations"], 1), **NHWC)
        add(name, "BiasAdd", [name + "_conv", constant(name + "_bias", weights[node.input[2]])], **NHWC)
        sides[name] = sides[first]
    elif node.op_type == "MaxPool":
        assert attr["kernel_shape"] == attr["strides"] == [2, 2] and attr["ceil_mode"] == 1
        add(name, "MaxPool", [first], ksize=ints(1, 2, 2, 1), strides=ints(1, 2, 2, 1),
            padding=text("SAME"), **NHWC)
        sides[name] = (sides[first] + 1) // 2
    elif node.op_type == "Resize":
        assert attr["mode"] == b"linear"
        side = sides[resized_like(node.input[3])]
        size = constant(name + "_size", np.array([side, side], np.int32))
        add(name, "ResizeBilinear", [first, size],
            align_corners={"b": False}, half_pixel_centers={"b": True})
        sides[name] = side
    elif node.op_type == "Concat":
        assert attr["axis"] == 1
        axis = constant(name + "_axis", np.array(3, np.int32))
        add(name, "ConcatV2", [*node.input, axis], N={"i": str(len(node.input))},
            Tidx={"type": "DT_INT32"})
        sides[name] = sides[first]
    elif node.op_type in ("Relu", "Sigmoid"):
        add(name, node.op_type, [first])
        sides[name] = sides[first]
    elif node.op_type == "Add":
        add(name, "AddV2", list(node.input))
        sides[name] = sides[first]
    else:
        raise SystemExit(f"Operación sin traducir: {node.op_type}")


# Solo lo que hace falta para la primera salida, y sin el cálculo de tamaños.
output = graph.output[0].name
needed, pending = set(), [output]
while pending:
    node = producer.get(pending.pop())
    if node is None or node.output[0] in needed:
        continue
    needed.add(node.output[0])
    pending.extend(node.input[:1] if node.op_type in ("Resize", "Conv") else node.input)

entrada = graph.input[0].name
shape = {"dim": [{"size": str(n)} for n in (1, SIDE, SIDE, 3)]}
nodes.append({"name": entrada, "op": "Placeholder", "attr": {"dtype": FLOAT, "shape": {"shape": shape}}})
sides[entrada] = SIDE
for node in graph.node:
    if node.output[0] in needed:
        convert(node)

target.mkdir(parents=True, exist_ok=True)
(target / "pesos.bin").write_bytes(data)
(target / "model.json").write_text(json.dumps({
    "format": "graph-model",
    "generatedBy": "scripts/onnx-a-tfjs.py",
    "signature": {
        "inputs": {entrada: {"name": entrada, "dtype": "DT_FLOAT", "tensorShape": shape}},
        "outputs": {output: {"name": output, "dtype": "DT_FLOAT"}},
    },
    "modelTopology": {"node": nodes, "versions": {"producer": 1}},
    "weightsManifest": [{"paths": ["pesos.bin"], "weights": manifest}],
}, separators=(",", ":")))
print(f"{len(nodes)} nodos, {len(data) / 1e6:.1f} MB de pesos")

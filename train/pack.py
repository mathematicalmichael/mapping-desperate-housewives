"""Build a model file with the published archive's bit widths, tensor by tensor.

    train/cactus.sh --python train/pack.py --out train/out/NAME.w2.cact [--lora train/out/NAME.safetensors]
                                           [--like web/vendor/cactus/needle3.cact] [--compare]

`cactus build --lora` writes every weight matrix at 4 bits (63.4 MB). The published archive
(35.3 MB) holds most of its matrices at 2 bits. This reads the bit width of each tensor from
the archive named by --like and writes the checkpoint, with the adapter merged in if one is
given, at those widths. --compare reports, for the tensors both files hold, how many are
byte for byte the same as in the --like archive: with no adapter that is a test of whether
this is how the published archive was made. --bits N writes at N bits every matrix the
archive holds at 2; --tuned-bits N writes at N bits only the matrices the adapter changes.
"""
import argparse
import struct

import numpy as np

from cactus.model import export
from cactus.model.architecture import ConfidenceHead, effective_kv_window
from cactus.model.checkpoints import read_adapter
from cactus.model.finetune import DEFAULT_BASE, merge_lora, rung
from cactus.model.run import load_checkpoint

HDR, REC = export._HDR_FMT, export._REC_FMT


def directory(path):
    raw = open(path, "rb").read()
    count, codebook = struct.unpack_from(HDR, raw)[1:3]
    start = struct.calcsize(HDR) + codebook * 4
    recs = []
    for i in range(count):
        r = struct.unpack_from(REC, raw, start + i * export.REC_SIZE)
        recs.append({"dtype": r[0], "shape": tuple(r[3:3 + r[1]]), "offset": r[7], "bytes": r[8], "bits": r[10]})
    return raw, recs


def names(params, config):
    """The tensors the export writes, in order, without quantising anything."""
    q, f16 = export._q, export._fp16
    export._q = lambda name, mat, bits, group: export._Tensor(name, export.CQ, np.shape(mat), b"")
    export._fp16 = lambda name, arr: export._Tensor(name, export.FP16, np.shape(arr), b"")
    try:
        return [(t.name, t.dtype, tuple(t.shape)) for t in export._tensors(params, config, 4, 128)]
    finally:
        export._q, export._fp16 = q, f16


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--lora")
    ap.add_argument("--like", default="web/vendor/cactus/needle3.cact")
    ap.add_argument("--bits", type=int, help="write every matrix the --like archive holds at 2 bits at this width instead")
    ap.add_argument("--tuned-bits", type=int, help="width for the matrices the adapter changes; the rest stay as in --like")
    ap.add_argument("--compare", action="store_true")
    args = ap.parse_args()

    params, config, _ = load_checkpoint(DEFAULT_BASE, return_run=True)
    touched = set()
    if args.lora:
        import jax.numpy as jnp
        adapter = read_adapter(args.lora)
        lora = {tuple(k.split("/")): {"A": jnp.asarray(v["A"]), "B": jnp.asarray(v["B"])} for k, v in adapter["lora"].items()}
        params = merge_lora(params, lora, adapter["scale"])
        touched = {key[-2] for key in lora}
        print("  adapter   changes", ", ".join(sorted(touched)))
        params = {k: v for k, v in params.items() if k != ConfidenceHead.key}
    params, config = rung(params, config, None)

    raw, recs = directory(args.like)
    listed = names(params, config)
    widths = {}
    for (name, dtype, shape), rec in zip(listed, recs):
        if dtype != rec["dtype"] or tuple(shape) != rec["shape"]:
            raise SystemExit(f"{name}: this checkpoint has dtype {dtype} shape {shape}, {args.like} has {rec['dtype']} {rec['shape']}")
        if dtype == export.CQ:
            widths[name] = args.bits if args.bits and rec["bits"] == 2 else rec["bits"]
            if args.tuned_bits and name.split(".")[-1] in touched:
                widths[name] = args.tuned_bits
    count = {}
    for b in widths.values():
        count[b] = count.get(b, 0) + 1
    print("  widths   ", ", ".join(f"{n} matrices at {b} bits" for b, n in sorted(count.items())))
    print("  not at 2 bits:", ", ".join(f"{n} ({b})" for n, b in widths.items() if b != 2 and not args.bits and not args.tuned_bits) or "-")

    plain_q = export._q

    def q(name, mat, bits, group):
        return plain_q(name, mat, widths.get(name, bits), group)

    export._q = q
    info = export.write_export(params, config, args.out, bits=4, tokenizer=export.read_tokenizer_blob(args.like),
                               kv_window=effective_kv_window(config))
    print(f"  wrote     {info['path']}  {info['bytes'] / 1e6:.2f} MB  {info['tensors']} tensors")

    if args.compare:
        mine_raw, mine = directory(args.out)
        same = differ = 0
        first = []
        for (name, _, _), a, b in zip(listed, mine, recs):
            x = mine_raw[a["offset"]:a["offset"] + a["bytes"]]
            y = raw[b["offset"]:b["offset"] + b["bytes"]]
            if x == y:
                same += 1
            else:
                differ += 1
                if len(first) < 8:
                    n = min(len(x), len(y))
                    off = sum(1 for i in range(n) if x[i] != y[i])
                    first.append(f"{name} ({off} of {n} bytes differ)")
        print(f"  compared  {same + differ} tensors with {args.like}: {same} identical, {differ} not")
        for line in first:
            print("            ", line)
        print(f"  header    {'identical' if mine_raw[:struct.calcsize(HDR)][8:] == raw[:struct.calcsize(HDR)][8:] else 'differs'} after the tensor count")


if __name__ == "__main__":
    main()

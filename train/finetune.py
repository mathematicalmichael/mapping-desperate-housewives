"""Tune Needle on a file of examples: Cactus's own training, with a step that compiles once.

    train/cactus.sh --python train/finetune.py FILE.jsonl --out ADAPTER.safetensors
        [--epochs 3] [--lr 1e-4] [--lora-rank 16] [--lora-alpha 32] [--batch-size 16]
        [--max-len 1024] [--val-split 0.05] [--seed 0] [--variation 0] [--save-epochs 4,8] [--score]
        [--weight-bits 4|published]

`cactus finetune` builds its training step with the learning-rate schedule written into
it, so the program JAX compiles for the GPU (about twenty minutes) differs for every
number of epochs, learning rate and size of file, and what JAX keeps of it
(train/jax-cache) only ever serves an exact repeat of a run. Here the learning rate, the
adapter's scale and the base weights are handed to the step as values, so the compiled
step depends only on the adapter's rank, the batch size and the sequence length, and one
kept copy serves every run that shares those three.

Everything else is the package's: the reading and rendering of examples, the model, the
adapter's shape and start, the 4-bit numerics, the loss, the optimiser (Adam with weight
decay, gradients clipped at 1, warm-up then cosine decay), the order of the random draws,
and the adapter file. With the same seed it holds back the same examples and visits the
rest in the same order as `cactus finetune`, so the two can be compared run for run.

--variation N trains the same recipe another time: the same examples are held back (the
seed decides those), and the adapter's start and the order of the examples are drawn
afresh. Two such models are what "do two trainings agree" is asked of.
--save-epochs also writes the adapter as it stood after those epochs (ADAPTER.e4.safetensors).
--program-id prints a hash of the step's program and stops, without compiling it: two
runs that print the same hash on the same kind of machine share one compiled copy.
--score runs the package's own check of the held-back examples at the end (slow: it
compiles once per prompt length). train/fit.ts asks the same of the built model.
"""
import argparse
import os
import time

import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("jsonl_path")
    ap.add_argument("--out", required=True)
    ap.add_argument("--checkpoint", default="checkpoints/needle3.safetensors")
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--batch-size", type=int, default=16)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--lora-rank", type=int, default=16)
    ap.add_argument("--lora-alpha", type=float, default=32.0)
    ap.add_argument("--max-len", type=int, default=1024)
    ap.add_argument("--val-split", type=float, default=0.05)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--variation", type=int, default=0)
    ap.add_argument("--save-epochs", default="")
    ap.add_argument("--weight-bits", default="4", help="4 (the package's rounding) or 'published': each matrix rounded as the published archive stores it")
    ap.add_argument("--score", action="store_true")
    ap.add_argument("--program-id", action="store_true")
    args = ap.parse_args()

    import jax
    import jax.numpy as jnp
    import optax
    from cactus.model import finetune as ft
    from cactus.model.architecture import SimpleAttentionNetwork
    from cactus.model.checkpoints import write_adapter
    from cactus.model.quantize import WEIGHT_BITS, configure_deploy, cq_ste_params
    from cactus.model.run import load_checkpoint
    from cactus.model.tokenizer import get_tokenizer

    def emit(label, text):
        print(f"  {label:<9} {text}", flush=True)

    started = time.time()
    params, config = load_checkpoint(args.checkpoint)
    config.dtype = "float32"
    params = jax.device_put(jax.tree.map(lambda a: np.asarray(a).astype(np.float32), params))
    emit("backend", f"{jax.default_backend().lower()}  float32")
    emit("depth", f"{config.num_layers} layers")
    tokenizer = get_tokenizer(config.vocab_size)
    max_len = ft.fit_max_len(args.jsonl_path, tokenizer, args.max_len)
    seqs, masks, examples = ft.load_jsonl(args.jsonl_path, tokenizer, max_len)
    if len(seqs) == 0:
        raise SystemExit(f"no usable examples in {args.jsonl_path} fit in --max-len {args.max_len} tokens")
    emit("data", f"{len(seqs)} examples  seq_len {max_len}  cap {args.max_len}")

    model = SimpleAttentionNetwork(config)
    configure_deploy(act_bits=getattr(config, "act_bits", 8), kv_bits=getattr(config, "kv_bits", 8))
    if args.weight_bits == "published":
        # The published archive holds the embedding, the three mixing matrices and the confidence head at 4 bits
        # and every other matrix at 2 (train/pack.py reads the widths from it). Rounding to
        # those widths on every step teaches the adapter changes that survive them.
        from cactus.model import quantize as qz
        scheme = {"default": 2, "embedding": 4, "mhc_phi": 4, "confidence_head": 4}
        named = []
        jax.tree_util.tree_map_with_path(lambda path, leaf: named.append(qz.leaf_name(path)) if qz._is_quant_leaf(path, leaf) else None, params)
        widths = [qz.scheme_bits(name, scheme) for name in named]
        ste = lambda tree: qz._map_quant_leaves(tree, lambda w, i: qz.cq_ste(w, widths[i]))
        emit("numerics", f"CQ STE at the published widths ({sum(1 for b in widths if b == 2)} matrix groups at 2 bits, {sum(1 for b in widths if b == 4)} at 4) + A8")
        for name, b in zip(named, widths):
            emit("", f"{b} bits  {name}")
    elif args.weight_bits == "4":
        ste = lambda tree: cq_ste_params(tree, WEIGHT_BITS)
        emit("numerics", f"CQ W{WEIGHT_BITS} STE + A8 (matches export)")
    else:
        raise SystemExit("--weight-bits is 4 or published")
    paths = ft.lora_target_paths(params)
    scale = args.lora_alpha / args.lora_rank
    rng = np.random.default_rng(args.seed)
    lora = ft.init_lora(params, paths, args.lora_rank, jax.random.PRNGKey(args.seed + 1000 * args.variation))
    emit("lora", f"rank {args.lora_rank}  alpha {args.lora_alpha:g}  {len(paths)} weight groups")

    n_val = min(int(len(seqs) * args.val_split), len(seqs) - 1)
    val_examples = []
    if n_val > 0:
        order = rng.permutation(len(seqs))
        seqs, masks = seqs[order], masks[order]
        val_seqs, val_masks = seqs[:n_val], masks[:n_val]
        val_examples = [examples[i] for i in order[:n_val]]
        seqs, masks = seqs[n_val:], masks[n_val:]
        emit("holdout", f"{n_val} examples for validation")

    if args.variation:
        rng = np.random.default_rng(args.seed + 1000 * args.variation)
    batch, count = args.batch_size, len(seqs)
    steps_per_epoch = -(-count // batch)
    total_steps = args.epochs * steps_per_epoch
    warmup = min(max(1, total_steps // 20), total_steps - 1)
    schedule = optax.warmup_cosine_decay_schedule(init_value=0.0, peak_value=args.lr, warmup_steps=warmup, decay_steps=total_steps)
    rates = np.asarray(schedule(np.arange(total_steps)), np.float32)
    # optax.adamw(rate) is these two followed by a multiplication by -rate; the step does
    # the multiplication itself, with the rate as a value.
    optimizer = optax.chain(optax.clip_by_global_norm(1.0), optax.scale_by_adam(), optax.add_decayed_weights(1e-4))
    opt_state = optimizer.init(lora)
    emit("schedule", f"{total_steps} steps  warmup {warmup}  cosine decay  peak {args.lr:g}  clip 1.0  (compiling...)")

    def loss_fn(lora, params, scale, ids, mask):
        merged = ste(ft.merge_lora(params, lora, scale))
        logits = model.apply({"params": merged}, ids, quant=True)
        logits, targets, mask = logits[:, :-1], ids[:, 1:], mask[:, 1:]
        ce = optax.softmax_cross_entropy_with_integer_labels(logits, targets)
        return (ce * mask).sum() / jnp.maximum(mask.sum(), 1.0)

    @jax.jit
    def train_step(lora, opt_state, params, scale, rate, ids, mask):
        loss, grads = jax.value_and_grad(loss_fn)(lora, params, scale, ids, mask)
        updates, opt_state = optimizer.update(grads, opt_state, lora)
        updates = jax.tree.map(lambda u: -rate * u, updates)
        return optax.apply_updates(lora, updates), opt_state, loss

    eval_step = jax.jit(loss_fn)

    def full(ids, mask):
        """The last batch of an epoch is short, and a batch of another size is another
        program to compile. Fill it with copies of its first row that count for nothing:
        the loss is a sum over counted tokens divided by their number, so it is unchanged."""
        short = batch - len(ids)
        if short > 0:
            ids = np.concatenate([ids, np.repeat(ids[:1], short, axis=0)])
            mask = np.concatenate([mask, np.zeros((short, mask.shape[1]), mask.dtype)])
        return jnp.asarray(ids), jnp.asarray(mask)
    scale_value = jnp.float32(scale)

    if args.program_id:
        import hashlib
        text = train_step.lower(lora, opt_state, params, scale_value, jnp.float32(rates[0]),
                                jnp.asarray(seqs[:batch]), jnp.asarray(masks[:batch])).as_text()
        emit("program", f"{hashlib.sha256(text.encode()).hexdigest()[:16]}  ({len(text) / 1e6:.1f} MB of text)")
        return

    def save(path):
        write_adapter(path, {
            "lora": {"/".join(p): {"A": np.asarray(v["A"]), "B": np.asarray(v["B"])} for p, v in lora.items()},
            "scale": float(scale), "base": args.checkpoint, "rank": args.lora_rank, "seed": args.seed,
        })
        emit("adapter", path)

    keep = {int(e) for e in args.save_epochs.split(",") if e.strip()}
    every = max(1, total_steps // 50)
    step_i = 0
    setup = time.time() - started
    first = stepping = None
    for epoch in range(args.epochs):
        order = rng.permutation(count)
        sums, seen = 0.0, 0
        for start in range(0, count, batch):
            idx = order[start:start + batch]
            t0 = time.time()
            lora, opt_state, loss = train_step(lora, opt_state, params, scale_value, jnp.float32(rates[step_i]),
                                               *full(seqs[idx], masks[idx]))
            last = float(loss)
            if first is None:
                first = time.time() - t0
                stepping = time.time()
                emit("timing", f"set-up {setup:.0f} s; the first step, with its compiling or loading, {first:.0f} s")
            sums, seen = sums + last, seen + 1
            step_i += 1
            if step_i % every == 0:
                emit("step", f"{step_i}/{total_steps}  loss {last:.4f}")
        line = f"{epoch + 1}/{args.epochs}  loss {last:.4f}  mean {sums / seen:.4f}"
        if n_val > 0:
            val = np.mean([float(eval_step(lora, params, scale_value, *full(val_seqs[i:i + batch], val_masks[i:i + batch])))
                           for i in range(0, n_val, batch)])
            line += f"  val {val:.4f}"
        emit("epoch", line)
        if epoch + 1 in keep and epoch + 1 < args.epochs:
            save(args.out.replace(".safetensors", f".e{epoch + 1}.safetensors"))
    spent = time.time() - stepping
    emit("timing", f"the other {total_steps - 1} steps and the validation took {spent / 60:.1f} min ({spent / max(1, total_steps - 1):.2f} s a step)")

    if val_examples and args.score:
        correct, total = ft._score_quantised(model, params, lora, scale, tokenizer, val_examples)
        emit("accuracy", f"{correct}/{total} held-out calls exact, scored on the W{WEIGHT_BITS} weights the archive ships")
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    save(args.out)


if __name__ == "__main__":
    main()

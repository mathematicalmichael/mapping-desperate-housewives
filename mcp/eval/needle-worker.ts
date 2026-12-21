// One of several processes answering questions with Needle 3 at the same time (see
// `prefetch` in needle.ts). It reads a job from its standard input, answers the questions
// in order with its own engine, and prints the answers as JSON on its standard output.
// Progress goes to standard error, in numbers only: the questions may be held out.

import { loadEngine, type WorkerDone, type WorkerJob } from "./needle.ts";

const job = JSON.parse(await Bun.stdin.text()) as WorkerJob;
const engine = await loadEngine(job.tools, job.system);
const done: WorkerDone = { answers: {}, ms: 0 };
job.questions.forEach((q, i) => {
  const t0 = performance.now();
  done.answers[q] = engine.complete(q);
  done.ms += performance.now() - t0;
  if ((i + 1) % 100 === 0) console.error(`  Needle process ${job.label}: ${i + 1} of ${job.questions.length}`);
});
process.stdout.write(JSON.stringify(done));

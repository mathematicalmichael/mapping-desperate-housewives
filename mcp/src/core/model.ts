// What the tuned model (web/model/) is asked with and what is read of its reply. Nothing
// is imported here but types, so the worker that runs the model can use it without
// carrying the rules along.

import type { ToolCall } from "./types.ts";

/** How many tokens the tuned model may write for one question. The scores in
 *  web/model/README.md were measured with this; the engine's own default is 256. */
export const MODEL_MAX_NEW_TOKENS = 384;

/** The size of web/model/needle3-housewives.cact, for the download's progress bar before
 *  the server has said it. A test fails when the file and this number part ways. */
export const MODEL_BYTES = 35_297_556;

/** What the engine gives back for one question, as far as it is used. */
export interface ModelResponse {
  /** The calls the engine stands behind. */
  function_calls: ToolCall[];
  /** Calls it wrote and held back. */
  suppressed_calls?: ToolCall[];
}

/** The model's calls. The engine withholds a call when the request reads as "do not do
 *  this" ("which housewives never…"), which no question here means, so a withheld call
 *  is taken when it is all there is. */
export const modelCalls = (response: ModelResponse): ToolCall[] => (response.function_calls.length ? response.function_calls : (response.suppressed_calls ?? []));

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { equal, ok } from "node:assert/strict";
import { createRequireJSON } from "../../utl.mjs";
import type { IRenderOptions } from "../../../types/state-machine-cat.mjs";
import { TEST_PAIRS } from "./test-pairs.mjs";
import convert from "#render/dot/index.mjs";
import { parse } from "#parse/smcat/parse.mjs";

const requireJSON = createRequireJSON(import.meta.url);

describe("render/dot - integration", () => {
  for (const lPair of TEST_PAIRS) {
    it(lPair.title, () => {
      equal(
        convert(
          requireJSON(lPair.input),
          (lPair.options || {}) as IRenderOptions,
        ).replaceAll("\r\n", "\n"),
        fs.readFileSync(
          fileURLToPath(new URL(lPair.expectedOutput, import.meta.url)),
          "utf8",
        ),
      );
    });
  }
});

describe("render/dot - external ancestor/descendant transitions (#123)", () => {
  it("splits a -> b (ancestor to descendant) via a helper point outside cluster_a", () => {
    const lDOT = convert(parse("a { b; }; a -> b;"));

    ok(lDOT.includes('"self_tr_a_b_1" [shape=point style=invis'));
    ok(
      lDOT.indexOf('"self_tr_a_b_1" [shape=point') <
        lDOT.indexOf('subgraph "cluster_a"'),
    );
    ok(lDOT.includes('"a" -> "self_tr_a_b_1" ['));
    ok(lDOT.includes('ltail="cluster_a"'));
    ok(lDOT.includes('"self_tr_a_b_1" -> "b" ['));
    equal(lDOT.includes('"a" -> "b" ['), false);
  });

  it("splits d -> c (descendant to ancestor) via a helper point outside cluster_c", () => {
    const lDOT = convert(parse("c { d; }; d -> c;"));

    ok(lDOT.includes('"self_tr_d_c_1" [shape=point style=invis'));
    ok(
      lDOT.indexOf('"self_tr_d_c_1" [shape=point') <
        lDOT.indexOf('subgraph "cluster_c"'),
    );
    ok(lDOT.includes('"d" -> "self_tr_d_c_1" ['));
    ok(lDOT.includes('"self_tr_d_c_1" -> "c" ['));
    ok(lDOT.includes('lhead="cluster_c"'));
    equal(lDOT.includes('"d" -> "c" ['), false);
  });

  it("splits both directions in the issue #123 example", () => {
    const lDOT = convert(parse("a { b; }, c { d; }; a -> b; d -> c;"));

    ok(lDOT.includes('"self_tr_a_b_1" [shape=point style=invis'));
    ok(lDOT.includes('ltail="cluster_a"'));
    ok(lDOT.includes('"self_tr_d_c_2" [shape=point style=invis'));
    ok(lDOT.includes('lhead="cluster_c"'));
    equal(lDOT.includes('"a" -> "b" ['), false);
    equal(lDOT.includes('"d" -> "c" ['), false);
  });

  it("does not split internal ancestor/descendant transitions", () => {
    const lDOT = convert(
      parse(
        "a { b; }, c { d; }; a -> b [type=internal]; d -> c [type=internal];",
      ),
    );

    equal(lDOT.includes("self_tr_a_b"), false);
    equal(lDOT.includes("self_tr_d_c"), false);
    ok(lDOT.includes('"a" -> "b" ['));
    ok(lDOT.includes('"d" -> "c" ['));
  });

  it("exits cluster_outer for a deeply nested outer -> inner transition", () => {
    const lDOT = convert(parse("outer { mid { inner; }; }; outer -> inner;"));

    ok(lDOT.includes('"self_tr_outer_inner_1" [shape=point style=invis'));
    ok(
      lDOT.indexOf('"self_tr_outer_inner_1" [shape=point') <
        lDOT.indexOf('subgraph "cluster_outer"'),
    );
    ok(lDOT.includes('"outer" -> "self_tr_outer_inner_1" ['));
    ok(lDOT.includes('ltail="cluster_outer"'));
    ok(lDOT.includes('"self_tr_outer_inner_1" -> "inner" ['));
    equal(lDOT.includes('"outer" -> "inner" ['), false);
  });

  it("uses ltail and lhead when both ends are composite ancestor/descendant", () => {
    const lDOT = convert(parse("outer { mid { inner; }; }; mid -> outer;"));

    ok(lDOT.includes('"self_tr_mid_outer_1" [shape=point style=invis'));
    ok(
      lDOT.indexOf('"self_tr_mid_outer_1" [shape=point') <
        lDOT.indexOf('subgraph "cluster_outer"'),
    );
    ok(lDOT.includes('"mid" -> "self_tr_mid_outer_1" ['));
    ok(lDOT.includes('ltail="cluster_mid"'));
    ok(lDOT.includes('"self_tr_mid_outer_1" -> "outer" ['));
    ok(lDOT.includes('lhead="cluster_outer"'));
    equal(lDOT.includes('"mid" -> "outer" ['), false);
  });
});

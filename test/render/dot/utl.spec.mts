import { equal } from "node:assert/strict";
import * as utl from "#render/dot/utl.mjs";
import StateMachineModel from "#state-machine-model.mjs";

const AST = {
  states: [
    {
      name: "a",
      type: "regular",
      statemachine: {
        transitions: [
          {
            from: "a.a",
            to: "a.a",
          },
          {
            from: "a.a",
            to: "a.b",
          },
        ],
        states: [
          {
            name: "a.a",
            type: "regular",
          },
          {
            name: "a.b",
            type: "regular",
          },
        ],
      },
    },
    {
      name: "b",
      type: "regular",
    },
  ],
  transitions: [
    {
      from: "a",
      to: "b",
    },
  ],
};

describe("utl.isCompositeSelf ", () => {
  const lModel = new StateMachineModel(AST);

  it("returns false when from !== to and neither is composite", () => {
    equal(
      utl.isCompositeSelf(lModel, { from: "a.a", to: "a.b", id: 1 }),
      false,
    );
  });

  it("returns false when from !== to and both are composite", () => {
    equal(utl.isCompositeSelf(lModel, { from: "a", to: "b", id: 1 }), false);
  });

  it("returns false when from === to and it's not composite", () => {
    equal(
      utl.isCompositeSelf(lModel, { from: "a.a", to: "a.a", id: 1 }),
      false,
    );
  });

  it("returns false when from === to and it's composite but internal", () => {
    equal(
      utl.isCompositeSelf(lModel, {
        from: "a",
        to: "a",
        type: "internal",
        id: 1,
      }),
      false,
    );
  });

  it("returns true when from === to and it's composite", () => {
    equal(utl.isCompositeSelf(lModel, { from: "a", to: "a", id: 1 }), true);
  });

  it("returns true when from === to and it's composite (explicitly set)", () => {
    equal(
      utl.isCompositeSelf(lModel, {
        from: "a",
        to: "a",
        type: "external",
        id: 1,
      }),
      true,
    );
  });
});

describe("utl.isExternalAncestorDescendantTransition ", () => {
  const lModel = new StateMachineModel(AST);
  const lNestedModel = new StateMachineModel({
    states: [
      {
        name: "outer",
        type: "regular",
        statemachine: {
          states: [
            {
              name: "mid",
              type: "regular",
              statemachine: {
                states: [{ name: "inner", type: "regular" }],
              },
            },
          ],
        },
      },
    ],
  });

  it("returns true when from is an ancestor of to", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "a.a",
        id: 1,
      }),
      true,
    );
  });

  it("returns true when to is an ancestor of from", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a.a",
        to: "a",
        id: 1,
      }),
      true,
    );
  });

  it("returns true for a deeply nested ancestor/descendant pair", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lNestedModel, {
        from: "outer",
        to: "inner",
        id: 1,
      }),
      true,
    );
    equal(
      utl.isExternalAncestorDescendantTransition(lNestedModel, {
        from: "inner",
        to: "outer",
        id: 1,
      }),
      true,
    );
  });

  it("returns true when explicitly set to external", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "a.a",
        type: "external",
        id: 1,
      }),
      true,
    );
  });

  it("returns false for internal transitions between ancestor and descendant", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "a.a",
        type: "internal",
        id: 1,
      }),
      false,
    );
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a.a",
        to: "a",
        type: "internal",
        id: 1,
      }),
      false,
    );
  });

  it("returns false for sibling transitions", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a.a",
        to: "a.b",
        id: 1,
      }),
      false,
    );
  });

  it("returns false for transitions between unrelated composite states", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "b",
        id: 1,
      }),
      false,
    );
  });

  it("returns false for self transitions (isCompositeSelf handles those)", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "a",
        id: 1,
      }),
      false,
    );
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a.a",
        to: "a.a",
        id: 1,
      }),
      false,
    );
  });

  it("returns false when either state is unknown", () => {
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "a",
        to: "unknown",
        id: 1,
      }),
      false,
    );
    equal(
      utl.isExternalAncestorDescendantTransition(lModel, {
        from: "unknown",
        to: "a",
        id: 1,
      }),
      false,
    );
  });
});

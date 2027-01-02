import { deepEqual, equal } from "node:assert/strict";
import { createRequireJSON } from "./utl.mjs";
import SMModel from "#state-machine-model.mjs";

const requireJSON = createRequireJSON(import.meta.url);

describe("#StateMachineModel - findStateByName", () => {
  const lFindStateByNameTests = requireJSON(
    "./ast-massage-02-find-state-by-name.json",
  );

  for (const lPair of lFindStateByNameTests) {
    it(lPair.title, () => {
      const lSMModel = new SMModel(lPair.inputHaystack);

      deepEqual(
        lSMModel.findStateByName(lPair.inputNeedle),
        lPair.expectedOutput,
      );
    });
  }
});

describe("#StateMachineModel - flattenTransitions", () => {
  const lFlattenTransitionsTests = requireJSON(
    "./ast-massage-03-flatten-transitions.json",
  );

  for (const lPair of lFlattenTransitionsTests) {
    it(lPair.title, () => {
      const lSMModel = new SMModel(lPair.input);

      deepEqual(lSMModel.flattenedTransitions, lPair.expectedOutput);
    });
  }
});

const ANCESTOR_AST = {
  states: [
    {
      name: "a",
      type: "regular",
      statemachine: {
        states: [
          {
            name: "b",
            type: "regular",
            statemachine: {
              states: [{ name: "c", type: "regular" }],
            },
          },
          { name: "d", type: "regular" },
        ],
      },
    },
    { name: "e", type: "regular" },
  ],
  transitions: [
    { from: "a", to: "c", id: 1 },
    { from: "c", to: "a", id: 2 },
    { from: "a", to: "c", type: "internal", id: 3 },
    { from: "a", to: "a", id: 4 },
    { from: "a", to: "e", id: 5 },
    { from: "b", to: "c", id: 6 },
  ],
};

describe("#StateMachineModel - isAncestorOf", () => {
  const lModel = new SMModel(ANCESTOR_AST);

  it("returns true for a direct parent", () => {
    equal(lModel.isAncestorOf("a", "b"), true);
    equal(lModel.isAncestorOf("b", "c"), true);
  });

  it("returns true for a deeply nested descendant", () => {
    equal(lModel.isAncestorOf("a", "c"), true);
  });

  it("returns false for a descendant/descendant pair in reverse", () => {
    equal(lModel.isAncestorOf("c", "a"), false);
    equal(lModel.isAncestorOf("b", "a"), false);
  });

  it("returns false for unrelated states", () => {
    equal(lModel.isAncestorOf("a", "e"), false);
    equal(lModel.isAncestorOf("e", "c"), false);
    equal(lModel.isAncestorOf("b", "d"), false);
  });

  it("returns false when either state is unknown", () => {
    equal(lModel.isAncestorOf("a", "unknown"), false);
    equal(lModel.isAncestorOf("unknown", "c"), false);
  });
});

describe("#StateMachineModel - findExternalAncestorDescendantTransitions", () => {
  const lModel = new SMModel(ANCESTOR_AST);
  const lIds = (pStateName: string): number[] =>
    lModel
      .findExternalAncestorDescendantTransitions(pStateName)
      .map((pTransition) => pTransition.id);

  it("finds external transitions to/from descendants of the state", () => {
    deepEqual(lIds("a"), [1, 2]);
  });

  it("finds external transitions of a nested composite state", () => {
    deepEqual(lIds("b"), [6]);
  });

  it("does not find transitions for the descendant end of the transition", () => {
    deepEqual(lIds("c"), []);
  });

  it("returns an empty array for states without such transitions", () => {
    deepEqual(lIds("e"), []);
  });
});

describe("#astMassage - flattenStates", () => {
  const lFlattenStatesTests = requireJSON(
    "./ast-massage-01-flatten-states.json",
  );

  for (const lPair of lFlattenStatesTests) {
    it(lPair.title, () => {
      const lSMModel = new SMModel(lPair.input);
      const lFlattenedStatesMap = lSMModel.flattenedStates;
      const lFlattenedStatesArray = Array.from(lFlattenedStatesMap.values());
      deepEqual(lFlattenedStatesArray, lPair.expectedOutput);
    });
  }
});

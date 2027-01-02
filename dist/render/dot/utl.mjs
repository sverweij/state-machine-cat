import { escape } from "he";
import { getOptionValue } from "../../options.mjs";
const COLORABLE_STATE_TYPES = new Set([
	"initial",
	"fork",
	"join",
	"junction",
	"forkjoin",
	"terminate",
	"final",
]);
export function escapeColorString(pString) {
	return pString
		.replaceAll("\\", String.raw`\\`)
		.replaceAll('"', String.raw`\"`);
}
function getStateColor(pState, pNodeAttributes) {
	const lNodeColor = (pNodeAttributes || []).find(
		(pAttribute) => pAttribute.name === "color",
	)?.value;
	if (lNodeColor && !pState.color && COLORABLE_STATE_TYPES.has(pState.type)) {
		return escapeColorString(lNodeColor);
	}
	return escapeColorString(pState.color ?? "black");
}
function escapeString(pString) {
	return pString
		.replaceAll("\\", String.raw`\\`)
		.replaceAll(/\n\s*/g, String.raw`\l`)
		.replaceAll('"', String.raw`\"`)
		.concat(String.raw`\l`);
}
export function escapeLabelString(pString) {
	return pString
		.replaceAll("\\", String.raw`\\`)
		.replaceAll(/\n\s*/g, String.raw`   \l`)
		.replaceAll('"', String.raw`\"`)
		.concat(String.raw`   \l`);
}
export function isVertical(pDirection) {
	const lDirection = pDirection || "top-down";
	return lDirection === "top-down" || lDirection === "bottom-top";
}
export function isCompositeSelf(pStateMachineModel, pTransition) {
	return (
		pTransition.from === pTransition.to &&
		(pStateMachineModel.findStateByName(pTransition.from)?.statemachine ??
			false) &&
		pTransition.type !== "internal"
	);
}
export function isExternalAncestorDescendantTransition(
	pStateMachineModel,
	pTransition,
) {
	return (
		pTransition.type !== "internal" &&
		pTransition.from !== pTransition.to &&
		(pStateMachineModel.isAncestorOf(pTransition.from, pTransition.to) ||
			pStateMachineModel.isAncestorOf(pTransition.to, pTransition.from))
	);
}
export function noteToLabel(pNote) {
	return pNote.map(escapeString).join("");
}
export function stateNote(pState, pIndent) {
	if (pState.note) {
		const lNoteName = `note_${pState.name}`;
		let lReturnValue = `\n${pIndent}  "${lNoteName}" [color=black fontcolor=black label="${noteToLabel(pState.note)}" shape=note fontsize=10 fillcolor="#ffffcc" penwidth=1.0]`;
		lReturnValue += `\n${pIndent}  "${pState.name}" -> "${lNoteName}" [style=dashed arrowtail=none arrowhead=none]`;
		return lReturnValue;
	}
	return "";
}
export function normalizeState(pState, pOptions, pIndent) {
	const lReturnValue = structuredClone(pState);
	if (pState.color) {
		const lEscapedColor = escapeColorString(pState.color);
		lReturnValue.colorAttribute = ` color="${lEscapedColor}"`;
		lReturnValue.fontColorAttribute = ` fontcolor="${lEscapedColor}"`;
	} else {
		lReturnValue.colorAttribute = "";
		lReturnValue.fontColorAttribute = "";
	}
	lReturnValue.color = getStateColor(pState, pOptions.dotNodeAttrs);
	lReturnValue.class = pState.class
		? `state ${pState.type} ${pState.class}`
		: `state ${pState.type}`;
	lReturnValue.label = escape(pState.label ?? pState.name);
	lReturnValue.noteText = stateNote(pState, pIndent);
	if (
		!pState.isParallelArea &&
		pState.type === "parallel" &&
		(pState.statemachine?.states ?? []).length > 0
	) {
		lReturnValue.statemachine.states = pState.statemachine.states.map(
			(pChildState) => ({
				...pChildState,
				isParallelArea: pChildState.type === "regular",
			}),
		);
	}
	return lReturnValue;
}
export function formatActionType(pString) {
	return pString === "activity" ? "" : `${pString}/ `;
}
export function getTransitionPorts(pOptions, pModel, pTransition) {
	let lTailPorts = ' tailport="n" headport="n"';
	let lHeadPorts = ' tailport="n"';
	const lDirection = getOptionValue(pOptions, "direction");
	if (isVertical(lDirection)) {
		lTailPorts = ' tailport="e" headport="e"';
		lHeadPorts = ' tailport="w"';
	} else if (pModel.findStateByName(pTransition.from)?.parent ?? false) {
		lTailPorts = ' tailport="n" headport="n"';
		lHeadPorts = ' tailport="s"';
	}
	return { lTailPorts, lHeadPorts };
}

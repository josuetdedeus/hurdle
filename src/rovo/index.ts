import { HurdleOrchestrator } from '../backend/orchestrator';
import {
  createRovoActionHandlers,
  type RovoActionContext,
} from './actions';

export * from './actions';

const defaultHandlers = createRovoActionHandlers(new HurdleOrchestrator());

export async function getThesisState(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.getThesisState(payload, context);
}

export async function listTheses(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.listTheses(payload, context);
}

export async function checkIcGate(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.checkIcGate(payload, context);
}

export async function runMacroShock(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.runMacroShock(payload, context);
}

export async function previewMacroShock(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.previewMacroShock(payload, context);
}

export async function commitMacroShock(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.commitMacroShock(payload, context);
}

export async function createDiligenceTask(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.createDiligenceTask(payload, context);
}

export async function pathToClear(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.pathToClear(payload, context);
}

export async function biggestRisk(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.biggestRisk(payload, context);
}

export async function draftIcSummary(
  payload?: Record<string, unknown>,
  context?: RovoActionContext,
) {
  return defaultHandlers.draftIcSummary(payload, context);
}

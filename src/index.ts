import {
  createHurdleResolver,
  HurdleOrchestrator,
  validateDealApprovalTransition,
  type JiraUpdatedEventPayload,
  type WorkflowValidatorEvent,
} from './backend/index';
import {
  biggestRisk,
  checkIcGate,
  commitMacroShock,
  createDiligenceTask,
  draftIcSummary,
  getThesisState,
  listTheses,
  pathToClear,
  previewMacroShock,
  runMacroShock,
} from './rovo/index';

const orchestrator = new HurdleOrchestrator();
const resolver = createHurdleResolver(orchestrator);

export const handler = resolver.getDefinitions();

export async function onJiraIssueUpdated(event: JiraUpdatedEventPayload) {
  const outcome = await orchestrator.handleJiraIssueUpdatedEvent(event);
  if (outcome.handled && outcome.changed) {
    console.log(
      `[Hurdle] Jira trigger updated ${outcome.thesisId} on ${outcome.issueKey}: ${outcome.prevGateStatus ?? 'review'} -> ${outcome.nextGateStatus ?? 'tagged'}`,
    );
  }
  return outcome;
}

export async function validateDealApproval(event: WorkflowValidatorEvent) {
  return validateDealApprovalTransition(event, orchestrator);
}

export {
  getThesisState,
  listTheses,
  checkIcGate,
  runMacroShock,
  previewMacroShock,
  commitMacroShock,
  createDiligenceTask,
  pathToClear,
  biggestRisk,
  draftIcSummary,
};

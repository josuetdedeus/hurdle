import {
  createHurdleResolver,
  HurdleOrchestrator,
  type JiraUpdatedEventPayload,
} from './backend/index';
import {
  checkIcGate,
  createDiligenceTask,
  getThesisState,
  listTheses,
  runMacroShock,
} from './rovo/index';

const orchestrator = new HurdleOrchestrator();
const resolver = createHurdleResolver(orchestrator);

export const handler = resolver.getDefinitions();

export async function onJiraIssueUpdated(event: JiraUpdatedEventPayload) {
  const outcome = await orchestrator.handleJiraIssueUpdatedEvent(event);
  if (outcome.handled && outcome.changed) {
    console.log(
      `[Hurdle] Jira trigger recomputed ${outcome.thesisId} on ${outcome.issueKey}: ${outcome.prevGateStatus} -> ${outcome.nextGateStatus}`,
    );
  }
  return outcome;
}

export {
  getThesisState,
  listTheses,
  checkIcGate,
  runMacroShock,
  createDiligenceTask,
};

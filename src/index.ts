import Resolver from '@forge/resolver';
import type { ResolverHealthResponse, SiteCapabilities } from './shared/types';
import {
  checkIcGate,
  createDiligenceTask,
  getThesisState,
  listTheses,
  runMacroShock,
} from './rovo/index';

const resolver = new Resolver();

resolver.define('getHealth', async ({ context }): Promise<ResolverHealthResponse> => {
  const ext = (context.extension ?? {}) as Record<string, unknown>;
  const project = ext.project as { key?: string } | undefined;
  const issue = ext.issue as { key?: string } | undefined;
  const content = ext.content as { id?: string } | undefined;
  const space = ext.space as { key?: string } | undefined;

  const capabilities: SiteCapabilities = {
    hasJira: true,
    hasConfluence: Boolean(content?.id || space?.key),
    moduleKey: context.moduleKey ?? 'unknown',
    projectKey: project?.key,
    issueKey: issue?.key,
    contentId: content?.id,
    spaceKey: space?.key,
  };

  return {
    ok: true,
    app: 'Hurdle',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
    capabilities,
  };
});

export const handler = resolver.getDefinitions();

export async function onJiraIssueUpdated(event: unknown) {
  console.log('[Hurdle] Jira issue updated event received', JSON.stringify(event).slice(0, 300));
}

export {
  getThesisState,
  listTheses,
  checkIcGate,
  runMacroShock,
  createDiligenceTask,
};

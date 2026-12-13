import { kvs } from '@forge/kvs';
import type {
  AuditSnapshot,
  SimulationResult,
  ThesisBundle,
  ThesisGraph,
  ThesisMeta,
  ValidatorHeartbeat,
} from '../shared/types';
import { GENESIS_PREV_HASH } from './audit';

/**
 * Forge KVS enforces a strict 240 KiB (245,760 bytes) maximum per value.
 * We guard at 220 KiB so serialization overhead never triggers platform rejections.
 */
export const KVS_SAFE_MAX_BYTES = 220 * 1024;
export const MAX_AUDIT_SNAPSHOTS = 120;

export interface KvsAdapter {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface StoredAuditLog {
  anchorPrevHash: string;
  snapshots: AuditSnapshot[];
}

export interface DemoRegistryRecord {
  thesisId: string;
  thesisIds?: string[];
  projectKey: string;
  icIssueKey?: string;
  diligenceIssueKeys: string[];
  allIssueKeys?: string[];
  confluencePageId?: string;
  confluenceSpaceId?: string;
  confluenceSpaceKey?: string;
  seededAt: string;
}

const DEFAULT_KVS_ADAPTER: KvsAdapter = {
  get: <T>(key: string) => kvs.get<T>(key),
  set: <T>(key: string, value: T) => kvs.set<T>(key, value),
  delete: (key: string) => kvs.delete(key),
};

/**
 * In-memory KVS implementation enforcing Forge's key format and 240 KiB size cap.
 * Used by automated tests and local dry runs.
 */
export function createMemoryKvs(): KvsAdapter & {
  dumpKeys(): string[];
  clear(): void;
} {
  const store = new Map<string, string>();
  return {
    async get<T>(key: string): Promise<T | undefined> {
      const raw = store.get(key);
      return raw === undefined ? undefined : (JSON.parse(raw) as T);
    },
    async set<T>(key: string, value: T): Promise<void> {
      assertValidKvsKey(key);
      const serialized = JSON.stringify(value);
      const byteLength = Buffer.byteLength(serialized, 'utf8');
      if (byteLength > 240 * 1024) {
        throw new Error(
          `Forge KVS value for "${key}" exceeds 240 KiB (${byteLength} bytes).`,
        );
      }
      store.set(key, serialized);
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
    dumpKeys(): string[] {
      return Array.from(store.keys()).sort();
    },
    clear(): void {
      store.clear();
    },
  };
}

export function assertValidKvsKey(key: string): void {
  if (!key || key.length > 500 || !/^[a-zA-Z0-9:._\-#]+$/.test(key)) {
    throw new Error(`Invalid Forge KVS key format: "${key}"`);
  }
}

export function sanitizeKeyToken(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
}

export const STORAGE_KEYS = {
  thesisIndex: 'index:theses',
  demoRegistry: 'meta:demo:active',
  validatorHeartbeat: 'meta:validator:heartbeat',
  thesisMeta: (id: string) => `thesis:${sanitizeKeyToken(id)}:meta`,
  thesisGraph: (id: string) => `thesis:${sanitizeKeyToken(id)}:graph`,
  thesisLatest: (id: string) => `thesis:${sanitizeKeyToken(id)}:latest`,
  thesisAudit: (id: string) => `thesis:${sanitizeKeyToken(id)}:audit`,
  thesisImportMap: (id: string) => `thesis:${sanitizeKeyToken(id)}:importMap`,
  issueMap: (issueKey: string) =>
    `map:issue:${sanitizeKeyToken(issueKey.toUpperCase())}`,
  pageMap: (pageId: string) => `map:page:${sanitizeKeyToken(pageId)}`,
  revertCooldown: (issueKey: string) =>
    `guard:revert:${sanitizeKeyToken(issueKey.toUpperCase())}`,
};

function assertSafeValueSize(key: string, value: unknown): void {
  const bytes = Buffer.byteLength(JSON.stringify(value), 'utf8');
  if (bytes > KVS_SAFE_MAX_BYTES) {
    throw new Error(
      `Partition "${key}" is ${bytes} bytes, exceeding safe KVS cap (${KVS_SAFE_MAX_BYTES} bytes).`,
    );
  }
}

export class HurdleStore {
  constructor(private readonly adapter: KvsAdapter = DEFAULT_KVS_ADAPTER) {}

  async listThesisIds(): Promise<string[]> {
    const ids = await this.adapter.get<string[]>(STORAGE_KEYS.thesisIndex);
    return Array.isArray(ids) ? ids : [];
  }

  public async setThesisIds(ids: string[]): Promise<void> {
    const deduped = Array.from(new Set(ids));
    await this.adapter.set(STORAGE_KEYS.thesisIndex, deduped);
  }

  async getMeta(thesisId: string): Promise<ThesisMeta | undefined> {
    return this.adapter.get<ThesisMeta>(STORAGE_KEYS.thesisMeta(thesisId));
  }

  async saveMeta(meta: ThesisMeta): Promise<void> {
    const key = STORAGE_KEYS.thesisMeta(meta.id);
    assertSafeValueSize(key, meta);
    await this.adapter.set(key, meta);

    const ids = await this.listThesisIds();
    if (!ids.includes(meta.id)) {
      await this.setThesisIds([meta.id, ...ids]);
    }
    if (meta.icIssueKey) {
      await this.mapIssueToThesis(meta.icIssueKey, meta.id);
    }
    if (meta.confluencePageId) {
      await this.mapPageToThesis(meta.confluencePageId, meta.id);
    }
  }

  async getGraph(thesisId: string): Promise<ThesisGraph | undefined> {
    return this.adapter.get<ThesisGraph>(STORAGE_KEYS.thesisGraph(thesisId));
  }

  async saveGraph(graph: ThesisGraph): Promise<void> {
    const key = STORAGE_KEYS.thesisGraph(graph.thesisId);
    assertSafeValueSize(key, graph);
    await this.adapter.set(key, graph);

    const boundKeys = new Set<string>();
    for (const node of graph.nodes) {
      for (const binding of node.jiraBindings) {
        if (binding.issueKey) {
          boundKeys.add(binding.issueKey.toUpperCase());
        }
      }
    }
    for (const issueKey of boundKeys) {
      await this.mapIssueToThesis(issueKey, graph.thesisId);
    }
  }

  async getLatestResult(
    thesisId: string,
  ): Promise<SimulationResult | undefined> {
    return this.adapter.get<SimulationResult>(
      STORAGE_KEYS.thesisLatest(thesisId),
    );
  }

  async saveLatestResult(result: SimulationResult): Promise<void> {
    const key = STORAGE_KEYS.thesisLatest(result.thesisId);
    assertSafeValueSize(key, result);
    await this.adapter.set(key, result);
  }

  async getAuditLog(thesisId: string): Promise<StoredAuditLog> {
    const raw = await this.adapter.get<StoredAuditLog | AuditSnapshot[]>(
      STORAGE_KEYS.thesisAudit(thesisId),
    );
    if (!raw) {
      return { anchorPrevHash: GENESIS_PREV_HASH, snapshots: [] };
    }
    if (Array.isArray(raw)) {
      return { anchorPrevHash: GENESIS_PREV_HASH, snapshots: raw };
    }
    return {
      anchorPrevHash: raw.anchorPrevHash || GENESIS_PREV_HASH,
      snapshots: Array.isArray(raw.snapshots) ? raw.snapshots : [],
    };
  }

  async getAuditTrail(thesisId: string): Promise<AuditSnapshot[]> {
    const log = await this.getAuditLog(thesisId);
    return log.snapshots;
  }

  async appendAuditSnapshot(
    thesisId: string,
    snapshot: AuditSnapshot,
  ): Promise<AuditSnapshot[]> {
    const log = await this.getAuditLog(thesisId);
    let nextSnapshots = [...log.snapshots, snapshot];
    let anchorPrevHash = log.anchorPrevHash;

    if (nextSnapshots.length > MAX_AUDIT_SNAPSHOTS) {
      const overflow = nextSnapshots.length - MAX_AUDIT_SNAPSHOTS;
      anchorPrevHash = nextSnapshots[overflow - 1].hash;
      nextSnapshots = nextSnapshots.slice(overflow);
    }

    const updatedLog: StoredAuditLog = {
      anchorPrevHash,
      snapshots: nextSnapshots,
    };
    const key = STORAGE_KEYS.thesisAudit(thesisId);
    assertSafeValueSize(key, updatedLog);
    await this.adapter.set(key, updatedLog);
    return nextSnapshots;
  }

  async getBundle(thesisId: string): Promise<ThesisBundle | undefined> {
    const [meta, graph, latest, auditTrail] = await Promise.all([
      this.getMeta(thesisId),
      this.getGraph(thesisId),
      this.getLatestResult(thesisId),
      this.getAuditTrail(thesisId),
    ]);

    if (!meta || !graph || !latest) {
      return undefined;
    }

    return {
      meta,
      graph,
      latest,
      auditTrail,
    };
  }

  async saveBundle(
    meta: ThesisMeta,
    graph: ThesisGraph,
    latest: SimulationResult,
    auditSnapshot?: AuditSnapshot,
  ): Promise<ThesisBundle> {
    await this.saveMeta(meta);
    await this.saveGraph(graph);
    await this.saveLatestResult(latest);

    const auditTrail = auditSnapshot
      ? await this.appendAuditSnapshot(meta.id, auditSnapshot)
      : await this.getAuditTrail(meta.id);

    return {
      meta,
      graph,
      latest,
      auditTrail,
    };
  }

  async mapIssueToThesis(issueKey: string, thesisId: string): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.issueMap(issueKey), thesisId);
  }

  async findThesisIdByIssue(issueKey: string): Promise<string | undefined> {
    return this.adapter.get<string>(STORAGE_KEYS.issueMap(issueKey));
  }

  async removeIssueMapping(issueKey: string): Promise<void> {
    await this.adapter.delete(STORAGE_KEYS.issueMap(issueKey));
  }

  async mapPageToThesis(pageId: string, thesisId: string): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.pageMap(pageId), thesisId);
  }

  async findThesisIdByPage(pageId: string): Promise<string | undefined> {
    return this.adapter.get<string>(STORAGE_KEYS.pageMap(pageId));
  }

  async removePageMapping(pageId: string): Promise<void> {
    await this.adapter.delete(STORAGE_KEYS.pageMap(pageId));
  }

  async getDemoRegistry(): Promise<DemoRegistryRecord | undefined> {
    return this.adapter.get<DemoRegistryRecord>(STORAGE_KEYS.demoRegistry);
  }

  async saveDemoRegistry(record: DemoRegistryRecord): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.demoRegistry, record);
  }

  async clearDemoRegistry(): Promise<void> {
    await this.adapter.delete(STORAGE_KEYS.demoRegistry);
  }

  async getSavedImportMapping<T = Record<string, unknown>>(
    thesisId: string,
  ): Promise<T | undefined> {
    return this.adapter.get<T>(STORAGE_KEYS.thesisImportMap(thesisId));
  }

  async saveImportMapping<T = Record<string, unknown>>(
    thesisId: string,
    mapping: T,
  ): Promise<void> {
    const key = STORAGE_KEYS.thesisImportMap(thesisId);
    assertSafeValueSize(key, mapping);
    await this.adapter.set(key, mapping);
  }

  async getValidatorHeartbeat(): Promise<ValidatorHeartbeat | null> {
    const hb = await this.adapter.get<ValidatorHeartbeat>(
      STORAGE_KEYS.validatorHeartbeat,
    );
    return hb ?? null;
  }

  async getRevertCooldown(issueKey: string): Promise<number | undefined> {
    return this.adapter.get<number>(STORAGE_KEYS.revertCooldown(issueKey));
  }

  async setRevertCooldown(issueKey: string, timestampMs: number): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.revertCooldown(issueKey), timestampMs);
  }

  async recordValidatorHeartbeat(
    entry: Omit<ValidatorHeartbeat, 'totalChecks'>,
  ): Promise<ValidatorHeartbeat> {
    const prev = await this.getValidatorHeartbeat();
    const next: ValidatorHeartbeat = {
      ...entry,
      totalChecks: (prev?.totalChecks ?? 0) + 1,
    };
    await this.adapter.set(STORAGE_KEYS.validatorHeartbeat, next);
    return next;
  }

  async deleteThesis(thesisId: string): Promise<void> {
    const [meta, graph] = await Promise.all([
      this.getMeta(thesisId),
      this.getGraph(thesisId),
    ]);

    const issueKeys = new Set<string>();
    if (meta?.icIssueKey) {
      issueKeys.add(meta.icIssueKey.toUpperCase());
    }
    if (graph) {
      for (const node of graph.nodes) {
        for (const binding of node.jiraBindings) {
          issueKeys.add(binding.issueKey.toUpperCase());
        }
      }
    }

    await Promise.all([
      ...Array.from(issueKeys).map((k) => this.removeIssueMapping(k)),
      ...Array.from(issueKeys).map((k) =>
        this.adapter.delete(STORAGE_KEYS.revertCooldown(k)),
      ),
      meta?.confluencePageId
        ? this.removePageMapping(meta.confluencePageId)
        : Promise.resolve(),
      this.adapter.delete(STORAGE_KEYS.thesisMeta(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisGraph(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisLatest(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisAudit(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisImportMap(thesisId)),
    ]);

    const ids = await this.listThesisIds();
    const remaining = ids.filter((id) => id !== thesisId);
    await this.setThesisIds(remaining);
  }
}

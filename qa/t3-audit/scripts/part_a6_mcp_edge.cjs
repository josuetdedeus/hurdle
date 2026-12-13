"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// qa/t3-audit/scripts/part_a6_mcp_edge.ts
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");

// src/backend/audit.ts
var import_node_crypto = require("node:crypto");
var GENESIS_PREV_HASH = "0".repeat(64);
function sanitizeActorReference(raw) {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "Analyst";
  const lower = trimmed.toLowerCase();
  if (lower.includes("rovo")) return "Rovo assistant";
  if (lower.includes("jira") || lower.includes("trigger")) return "Jira automation";
  if (lower.includes("committee") || lower.includes("chair")) return "Committee reviewer";
  if (lower === "analyst" || lower === "demo" || lower === "system") {
    return trimmed[0].toUpperCase() + trimmed.slice(1);
  }
  if (trimmed.includes("@") || trimmed.includes(":") || /^[0-9a-f-]{16,}$/i.test(trimmed) || trimmed.length > 24) {
    return "Committee reviewer";
  }
  return trimmed;
}
function canonicalizeJson(value) {
  if (value === null || value === void 0) {
    return "null";
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return "null";
    }
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(",")}]`;
  }
  const record = value;
  const keys = Object.keys(record).filter((k) => record[k] !== void 0).sort();
  const pairs = keys.map(
    (k) => `${JSON.stringify(k)}:${canonicalizeJson(record[k])}`
  );
  return `{${pairs.join(",")}}`;
}
function extractAuditHashPayload(snapshot) {
  return {
    thesisId: snapshot.thesisId,
    timestamp: snapshot.timestamp,
    sequence: snapshot.sequence,
    prevHash: snapshot.prevHash,
    triggerSource: snapshot.triggerSource,
    actor: snapshot.actor,
    summary: snapshot.summary,
    gateStatus: snapshot.gateStatus,
    ...snapshot.prevGateStatus !== void 0 ? { prevGateStatus: snapshot.prevGateStatus } : {},
    pHurdleMet: snapshot.pHurdleMet,
    cvar5UpsidePct: snapshot.cvar5UpsidePct,
    baseUpsidePct: snapshot.baseUpsidePct,
    appliedShocks: snapshot.appliedShocks.map((s) => ({
      nodeKey: s.nodeKey,
      delta: s.delta,
      mode: s.mode
    })),
    ...snapshot.isCommitteeReview !== void 0 ? { isCommitteeReview: snapshot.isCommitteeReview } : {},
    ...snapshot.reviewLabel !== void 0 ? { reviewLabel: snapshot.reviewLabel } : {},
    ...snapshot.driverValues !== void 0 ? { driverValues: snapshot.driverValues } : {},
    ...snapshot.jiraStates !== void 0 ? { jiraStates: snapshot.jiraStates } : {},
    ...snapshot.openBlockerKeys !== void 0 ? { openBlockerKeys: snapshot.openBlockerKeys } : {}
  };
}
function computeAuditHash(payload) {
  const canonical = canonicalizeJson(extractAuditHashPayload(payload));
  return (0, import_node_crypto.createHash)("sha256").update(canonical, "utf8").digest("hex");
}
function createAuditSnapshot(input) {
  const sequence = input.previousSnapshot ? input.previousSnapshot.sequence + 1 : 1;
  const prevHash = input.previousSnapshot ? input.previousSnapshot.hash : GENESIS_PREV_HASH;
  const timestamp = input.timestamp ?? input.result.computedAt;
  const prevGateStatus = input.previousSnapshot?.gateStatus;
  const driverValues = {};
  for (const d of input.result.drivers) {
    driverValues[d.key] = d.shockedValue;
  }
  let jiraStates;
  let openBlockerKeys;
  if (input.graph) {
    jiraStates = {};
    const blockers = /* @__PURE__ */ new Set();
    for (const node of input.graph.nodes) {
      for (const b of node.jiraBindings) {
        jiraStates[b.issueKey.toUpperCase()] = b.diligenceState;
        if (b.diligenceState === "flagged" && b.isCritical) {
          blockers.add(b.issueKey.toUpperCase());
        }
      }
    }
    openBlockerKeys = Array.from(blockers).sort();
  }
  const hashPayload = {
    thesisId: input.thesisId,
    timestamp,
    sequence,
    prevHash,
    triggerSource: input.triggerSource,
    actor: sanitizeActorReference(input.actor),
    summary: input.summary,
    gateStatus: input.result.gateStatus,
    ...prevGateStatus !== void 0 ? { prevGateStatus } : {},
    pHurdleMet: input.result.pHurdleMet,
    cvar5UpsidePct: input.result.cvar5UpsidePct,
    baseUpsidePct: input.result.baseUpsidePct,
    appliedShocks: input.result.appliedShocks,
    ...input.isCommitteeReview ? { isCommitteeReview: true } : {},
    ...input.reviewLabel ? { reviewLabel: input.reviewLabel } : {},
    ...Object.keys(driverValues).length > 0 ? { driverValues } : {},
    ...jiraStates && Object.keys(jiraStates).length > 0 ? { jiraStates } : {},
    ...openBlockerKeys !== void 0 ? { openBlockerKeys } : {}
  };
  const hash = computeAuditHash(hashPayload);
  return {
    id: `aud-${input.thesisId}-${sequence}-${hash.slice(0, 8)}`,
    ...hashPayload,
    hash
  };
}
function verifyAuditChain(snapshots, expectedAnchorPrevHash = GENESIS_PREV_HASH) {
  if (snapshots.length === 0) {
    return {
      valid: true,
      checkedCount: 0,
      headHash: null
    };
  }
  for (let i = 0; i < snapshots.length; i++) {
    const snap = snapshots[i];
    const expectedPrevHash = i === 0 ? expectedAnchorPrevHash : snapshots[i - 1].hash;
    if (i === 0 && snap.sequence === 1 && snap.prevHash !== GENESIS_PREV_HASH) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Genesis snapshot #1 prevHash does not match zero anchor.`
      };
    }
    if (i > 0 && snap.sequence !== snapshots[i - 1].sequence + 1) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Sequence gap detected between #${snapshots[i - 1].sequence} and #${snap.sequence}.`
      };
    }
    if (snap.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Broken hash link at snapshot #${snap.sequence}: prevHash does not match prior snapshot hash.`
      };
    }
    const recomputed = computeAuditHash(snap);
    if (recomputed !== snap.hash) {
      return {
        valid: false,
        checkedCount: i + 1,
        headHash: snapshots[snapshots.length - 1].hash,
        brokenAtSequence: snap.sequence,
        reason: `Tampering detected at snapshot #${snap.sequence}: stored SHA-256 digest does not match payload.`
      };
    }
  }
  return {
    valid: true,
    checkedCount: snapshots.length,
    headHash: snapshots[snapshots.length - 1].hash
  };
}

// src/backend/storage.ts
var import_kvs = require("@forge/kvs");
var KVS_SAFE_MAX_BYTES = 220 * 1024;
var MAX_AUDIT_SNAPSHOTS = 120;
var DEFAULT_KVS_ADAPTER = {
  get: (key) => import_kvs.kvs.get(key),
  set: (key, value) => import_kvs.kvs.set(key, value),
  delete: (key) => import_kvs.kvs.delete(key)
};
function createMemoryKvs() {
  const store = /* @__PURE__ */ new Map();
  return {
    async get(key) {
      const raw = store.get(key);
      return raw === void 0 ? void 0 : JSON.parse(raw);
    },
    async set(key, value) {
      assertValidKvsKey(key);
      const serialized = JSON.stringify(value);
      const byteLength = Buffer.byteLength(serialized, "utf8");
      if (byteLength > 240 * 1024) {
        throw new Error(
          `Forge KVS value for "${key}" exceeds 240 KiB (${byteLength} bytes).`
        );
      }
      store.set(key, serialized);
    },
    async delete(key) {
      store.delete(key);
    },
    dumpKeys() {
      return Array.from(store.keys()).sort();
    },
    clear() {
      store.clear();
    }
  };
}
function assertValidKvsKey(key) {
  if (!key || key.length > 500 || !/^[a-zA-Z0-9:._\-#]+$/.test(key)) {
    throw new Error(`Invalid Forge KVS key format: "${key}"`);
  }
}
function sanitizeKeyToken(raw) {
  return raw.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
}
var STORAGE_KEYS = {
  thesisIndex: "index:theses",
  demoRegistry: "meta:demo:active",
  validatorHeartbeat: "meta:validator:heartbeat",
  thesisMeta: (id) => `thesis:${sanitizeKeyToken(id)}:meta`,
  thesisGraph: (id) => `thesis:${sanitizeKeyToken(id)}:graph`,
  thesisLatest: (id) => `thesis:${sanitizeKeyToken(id)}:latest`,
  thesisAudit: (id) => `thesis:${sanitizeKeyToken(id)}:audit`,
  thesisImportMap: (id) => `thesis:${sanitizeKeyToken(id)}:importMap`,
  issueMap: (issueKey) => `map:issue:${sanitizeKeyToken(issueKey.toUpperCase())}`,
  pageMap: (pageId) => `map:page:${sanitizeKeyToken(pageId)}`,
  revertCooldown: (issueKey) => `guard:revert:${sanitizeKeyToken(issueKey.toUpperCase())}`
};
function assertSafeValueSize(key, value) {
  const bytes = Buffer.byteLength(JSON.stringify(value), "utf8");
  if (bytes > KVS_SAFE_MAX_BYTES) {
    throw new Error(
      `Partition "${key}" is ${bytes} bytes, exceeding safe KVS cap (${KVS_SAFE_MAX_BYTES} bytes).`
    );
  }
}
var HurdleStore = class {
  constructor(adapter = DEFAULT_KVS_ADAPTER) {
    this.adapter = adapter;
  }
  adapter;
  async listThesisIds() {
    const ids = await this.adapter.get(STORAGE_KEYS.thesisIndex);
    return Array.isArray(ids) ? ids : [];
  }
  async setThesisIds(ids) {
    const deduped = Array.from(new Set(ids));
    await this.adapter.set(STORAGE_KEYS.thesisIndex, deduped);
  }
  async getMeta(thesisId) {
    return this.adapter.get(STORAGE_KEYS.thesisMeta(thesisId));
  }
  async saveMeta(meta) {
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
  async getGraph(thesisId) {
    return this.adapter.get(STORAGE_KEYS.thesisGraph(thesisId));
  }
  async saveGraph(graph) {
    const key = STORAGE_KEYS.thesisGraph(graph.thesisId);
    assertSafeValueSize(key, graph);
    await this.adapter.set(key, graph);
    const boundKeys = /* @__PURE__ */ new Set();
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
  async getLatestResult(thesisId) {
    return this.adapter.get(
      STORAGE_KEYS.thesisLatest(thesisId)
    );
  }
  async saveLatestResult(result) {
    const key = STORAGE_KEYS.thesisLatest(result.thesisId);
    assertSafeValueSize(key, result);
    await this.adapter.set(key, result);
  }
  async getAuditLog(thesisId) {
    const raw = await this.adapter.get(
      STORAGE_KEYS.thesisAudit(thesisId)
    );
    if (!raw) {
      return { anchorPrevHash: GENESIS_PREV_HASH, snapshots: [] };
    }
    if (Array.isArray(raw)) {
      return { anchorPrevHash: GENESIS_PREV_HASH, snapshots: raw };
    }
    return {
      anchorPrevHash: raw.anchorPrevHash || GENESIS_PREV_HASH,
      snapshots: Array.isArray(raw.snapshots) ? raw.snapshots : []
    };
  }
  async getAuditTrail(thesisId) {
    const log = await this.getAuditLog(thesisId);
    return log.snapshots;
  }
  async appendAuditSnapshot(thesisId, snapshot) {
    const log = await this.getAuditLog(thesisId);
    let nextSnapshots = [...log.snapshots, snapshot];
    let anchorPrevHash = log.anchorPrevHash;
    if (nextSnapshots.length > MAX_AUDIT_SNAPSHOTS) {
      const overflow = nextSnapshots.length - MAX_AUDIT_SNAPSHOTS;
      anchorPrevHash = nextSnapshots[overflow - 1].hash;
      nextSnapshots = nextSnapshots.slice(overflow);
    }
    const updatedLog = {
      anchorPrevHash,
      snapshots: nextSnapshots
    };
    const key = STORAGE_KEYS.thesisAudit(thesisId);
    assertSafeValueSize(key, updatedLog);
    await this.adapter.set(key, updatedLog);
    return nextSnapshots;
  }
  async getBundle(thesisId) {
    const [meta, graph, latest, auditTrail] = await Promise.all([
      this.getMeta(thesisId),
      this.getGraph(thesisId),
      this.getLatestResult(thesisId),
      this.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      return void 0;
    }
    return {
      meta,
      graph,
      latest,
      auditTrail
    };
  }
  async saveBundle(meta, graph, latest, auditSnapshot) {
    await this.saveMeta(meta);
    await this.saveGraph(graph);
    await this.saveLatestResult(latest);
    const auditTrail = auditSnapshot ? await this.appendAuditSnapshot(meta.id, auditSnapshot) : await this.getAuditTrail(meta.id);
    return {
      meta,
      graph,
      latest,
      auditTrail
    };
  }
  async mapIssueToThesis(issueKey, thesisId) {
    await this.adapter.set(STORAGE_KEYS.issueMap(issueKey), thesisId);
  }
  async findThesisIdByIssue(issueKey) {
    return this.adapter.get(STORAGE_KEYS.issueMap(issueKey));
  }
  async removeIssueMapping(issueKey) {
    await this.adapter.delete(STORAGE_KEYS.issueMap(issueKey));
  }
  async mapPageToThesis(pageId, thesisId) {
    await this.adapter.set(STORAGE_KEYS.pageMap(pageId), thesisId);
  }
  async findThesisIdByPage(pageId) {
    return this.adapter.get(STORAGE_KEYS.pageMap(pageId));
  }
  async removePageMapping(pageId) {
    await this.adapter.delete(STORAGE_KEYS.pageMap(pageId));
  }
  async getDemoRegistry() {
    return this.adapter.get(STORAGE_KEYS.demoRegistry);
  }
  async saveDemoRegistry(record) {
    await this.adapter.set(STORAGE_KEYS.demoRegistry, record);
  }
  async clearDemoRegistry() {
    await this.adapter.delete(STORAGE_KEYS.demoRegistry);
  }
  async getSavedImportMapping(thesisId) {
    return this.adapter.get(STORAGE_KEYS.thesisImportMap(thesisId));
  }
  async saveImportMapping(thesisId, mapping) {
    const key = STORAGE_KEYS.thesisImportMap(thesisId);
    assertSafeValueSize(key, mapping);
    await this.adapter.set(key, mapping);
  }
  async getValidatorHeartbeat() {
    const hb = await this.adapter.get(
      STORAGE_KEYS.validatorHeartbeat
    );
    return hb ?? null;
  }
  async getRevertCooldown(issueKey) {
    return this.adapter.get(STORAGE_KEYS.revertCooldown(issueKey));
  }
  async setRevertCooldown(issueKey, timestampMs) {
    await this.adapter.set(STORAGE_KEYS.revertCooldown(issueKey), timestampMs);
  }
  async recordValidatorHeartbeat(entry) {
    const prev = await this.getValidatorHeartbeat();
    const next = {
      ...entry,
      totalChecks: (prev?.totalChecks ?? 0) + 1
    };
    await this.adapter.set(STORAGE_KEYS.validatorHeartbeat, next);
    return next;
  }
  async deleteThesis(thesisId) {
    const [meta, graph] = await Promise.all([
      this.getMeta(thesisId),
      this.getGraph(thesisId)
    ]);
    const issueKeys = /* @__PURE__ */ new Set();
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
      meta?.confluencePageId ? this.removePageMapping(meta.confluencePageId) : Promise.resolve(),
      this.adapter.delete(STORAGE_KEYS.thesisMeta(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisGraph(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisLatest(thesisId)),
      this.adapter.delete(STORAGE_KEYS.thesisAudit(thesisId))
    ]);
    const ids = await this.listThesisIds();
    const remaining = ids.filter((id) => id !== thesisId);
    await this.setThesisIds(remaining);
  }
};

// src/backend/jira.ts
var import_api = __toESM(require("@forge/api"));

// src/engine/drivers.ts
var DEFAULT_DILIGENCE_IMPACT_RULES = {
  low: 1.25,
  medium: 1.5,
  high: 2,
  staleWideningEnabled: true,
  staleWideningFactor: 1.15
};
var DILIGENCE_MULTIPLIERS = {
  verified: 1,
  in_progress: DEFAULT_DILIGENCE_IMPACT_RULES.low,
  overdue: DEFAULT_DILIGENCE_IMPACT_RULES.medium,
  flagged: DEFAULT_DILIGENCE_IMPACT_RULES.high
};
var MAX_VARIANCE_MULTIPLIER = 2.5;
function clampNodeValue(node, value) {
  let out = Number.isFinite(value) ? value : node.baseValue;
  if (node.minValue !== void 0 && out < node.minValue) {
    out = node.minValue;
  }
  if (node.maxValue !== void 0 && out > node.maxValue) {
    out = node.maxValue;
  }
  return out;
}
function isNodeStale(node, nowMs) {
  const verifiedMs = Date.parse(node.lastVerifiedAt);
  if (!Number.isFinite(verifiedMs)) {
    return true;
  }
  const ageDays = (nowMs - verifiedMs) / (1e3 * 60 * 60 * 24);
  return ageDays > node.ttlDays;
}
function defaultImpactLevelForState(state) {
  if (state === "flagged") return "high";
  if (state === "overdue") return "medium";
  if (state === "in_progress") return "low";
  return null;
}
function formatStdDevForUnit(stdDev, unit) {
  if (unit === "percent") return `${(stdDev * 100).toFixed(1)}%`;
  if (unit === "bps") return `${Math.round(stdDev * 1e4)} bps`;
  if (unit === "multiple") return `${stdDev.toFixed(2)}x`;
  if (unit === "currency") return `$${stdDev.toFixed(2)}`;
  if (unit === "fx_rate") return stdDev.toFixed(2);
  return `${(stdDev * 100).toFixed(1)}%`;
}
function resolveDriver(node, shocks = [], nowMs = Date.now(), diligenceRules) {
  const rules = diligenceRules ?? DEFAULT_DILIGENCE_IMPACT_RULES;
  let value = node.baseValue;
  for (const shock of shocks) {
    if (shock.nodeKey !== node.key) {
      continue;
    }
    if (shock.mode === "absolute") {
      value += shock.delta;
    } else if (shock.mode === "relative_pct") {
      value = value * (1 + shock.delta / 100);
    }
  }
  let varianceMultiplier = 1;
  let totalHaircutWeight = 0;
  const flaggedIssueKeys = [];
  const criticalFlaggedIssueKeys = [];
  const nonCriticalFlaggedIssueKeys = [];
  const overdueIssueKeys = [];
  const impactReasons = [];
  for (const binding of node.jiraBindings) {
    const level = binding.diligenceState === "verified" ? null : binding.impactLevel ?? defaultImpactLevelForState(binding.diligenceState);
    const ruleMult = level ? rules[level] : 1;
    const bindingMult = binding.diligenceState === "verified" ? 1 : binding.impactLevel !== void 0 ? ruleMult : binding.varianceMultiplier && binding.varianceMultiplier > 0 ? binding.varianceMultiplier : ruleMult;
    if (bindingMult > 1) {
      varianceMultiplier *= bindingMult;
      const levelWord = level ?? "custom";
      impactReasons.push(`${binding.issueKey} (${levelWord} impact, ${bindingMult.toFixed(2)}x)`);
    }
    if (binding.diligenceState === "flagged") {
      flaggedIssueKeys.push(binding.issueKey);
      if (binding.isCritical) {
        criticalFlaggedIssueKeys.push(binding.issueKey);
      } else {
        nonCriticalFlaggedIssueKeys.push(binding.issueKey);
      }
      if (binding.downsideHaircutPct && binding.downsideHaircutPct > 0) {
        totalHaircutWeight += binding.downsideHaircutPct / 100;
      }
    } else if (binding.diligenceState === "overdue") {
      overdueIssueKeys.push(binding.issueKey);
    }
  }
  if (totalHaircutWeight > 0) {
    const cappedWeight = Math.min(1, totalHaircutWeight);
    value += cappedWeight * (node.downsideValue - node.baseValue);
  }
  const stale = isNodeStale(node, nowMs);
  if (stale && rules.staleWideningEnabled && rules.staleWideningFactor > 1) {
    varianceMultiplier *= rules.staleWideningFactor;
    impactReasons.push(
      `past review window (${rules.staleWideningFactor.toFixed(2)}x)`
    );
  }
  varianceMultiplier = Math.min(
    MAX_VARIANCE_MULTIPLIER,
    Math.max(1, varianceMultiplier)
  );
  const shockedValue = clampNodeValue(node, value);
  const effectiveStdDev = Math.max(0, node.stdDev * varianceMultiplier);
  const impactExplanation = impactReasons.length > 0 && node.stdDev > 0 ? `${impactReasons.join(", ")}: widened range from +/-${formatStdDevForUnit(node.stdDev, node.unit)} to +/-${formatStdDevForUnit(effectiveStdDev, node.unit)}` : void 0;
  const snapshot = {
    key: node.key,
    label: node.label,
    baseValue: node.baseValue,
    shockedValue,
    baseStdDev: node.stdDev,
    effectiveStdDev,
    varianceMultiplier: Number(varianceMultiplier.toFixed(4)),
    isStale: stale,
    flaggedIssueKeys,
    impactExplanation
  };
  return {
    node,
    snapshot,
    shockedValue,
    effectiveStdDev,
    varianceMultiplier,
    isStale: stale,
    criticalFlaggedIssueKeys,
    nonCriticalFlaggedIssueKeys,
    overdueIssueKeys
  };
}
function resolveDrivers(nodes, shocks = [], nowMs = Date.now(), diligenceRules) {
  return nodes.map((node) => resolveDriver(node, shocks, nowMs, diligenceRules));
}

// src/backend/jira.ts
function createDefaultProductClient() {
  return {
    requestJira: (url, init) => import_api.default.asApp().requestJira(url, init),
    requestConfluence: (url, init) => import_api.default.asApp().requestConfluence(url, init)
  };
}
var FLAGGED_LABELS = /* @__PURE__ */ new Set([
  "flagged",
  "blocked",
  "impediment",
  "hurdle-flagged",
  "ic-blocker",
  "risk-flag"
]);
var FLAGGED_STATUS_TOKENS = [
  "blocked",
  "flagged",
  "impediment",
  "on hold",
  "rejected"
];
function hasNativeJiraFlag(fields) {
  for (const [key, val] of Object.entries(fields)) {
    if (!key.startsWith("customfield_") && key.toLowerCase() !== "flagged") {
      continue;
    }
    if (!Array.isArray(val)) {
      continue;
    }
    for (const item of val) {
      if (typeof item === "string" && item.toLowerCase() === "impediment") {
        return true;
      }
      if (item && typeof item === "object") {
        const record = item;
        const text = String(record.value ?? record.name ?? "").toLowerCase();
        if (text === "impediment" || text === "flagged") {
          return true;
        }
      }
    }
  }
  return false;
}
function isDueDateOverdue(dueDate, nowMs) {
  if (!dueDate || typeof dueDate !== "string") {
    return false;
  }
  const parsed = Date.parse(`${dueDate.slice(0, 10)}T23:59:59.999Z`);
  return Number.isFinite(parsed) && parsed < nowMs;
}
function classifyJiraIssueState(issue, nowMs = Date.now()) {
  const fields = issue.fields ?? {};
  const summary = fields.summary ?? issue.key;
  const statusName = fields.status?.name ?? "To Do";
  const assigneeName = fields.assignee?.displayName?.trim() || "Unassigned";
  const statusCategoryKey = (fields.status?.statusCategory?.key ?? "").toLowerCase();
  const statusLower = statusName.toLowerCase();
  const labels = Array.isArray(fields.labels) ? fields.labels.map((l) => String(l).toLowerCase().trim()) : [];
  const updatedAt = fields.updated ?? new Date(nowMs).toISOString();
  let diligenceState = "in_progress";
  let flaggedReason;
  if (hasNativeJiraFlag(fields)) {
    diligenceState = "flagged";
    flaggedReason = "Jira native Impediment flag active";
  } else if (labels.some((l) => FLAGGED_LABELS.has(l))) {
    diligenceState = "flagged";
    const matched = labels.find((l) => FLAGGED_LABELS.has(l));
    flaggedReason = `Issue labeled "${matched}"`;
  } else if (FLAGGED_STATUS_TOKENS.some((tok) => statusLower.includes(tok))) {
    diligenceState = "flagged";
    flaggedReason = `Issue status is "${statusName}"`;
  } else if (statusCategoryKey === "done" || statusLower === "done" || statusLower === "verified" || statusLower === "closed" || statusLower === "resolved") {
    diligenceState = "verified";
  } else if (isDueDateOverdue(fields.duedate, nowMs)) {
    diligenceState = "overdue";
  } else {
    diligenceState = "in_progress";
  }
  return {
    issueKey: issue.key.toUpperCase(),
    summary,
    statusName,
    assigneeName,
    diligenceState,
    varianceMultiplier: DILIGENCE_MULTIPLIERS[diligenceState],
    updatedAt,
    flaggedReason
  };
}
function mergeClassifiedIntoBinding(existing, classified) {
  const privacySafeAssignee = classified.assigneeName ? "Assigned" : "Unassigned";
  const changed = existing.diligenceState !== classified.diligenceState || existing.statusName !== classified.statusName || existing.assigneeName !== privacySafeAssignee || existing.summary !== classified.summary || existing.varianceMultiplier !== classified.varianceMultiplier;
  const binding = {
    ...existing,
    issueKey: classified.issueKey,
    summary: classified.summary,
    statusName: classified.statusName,
    assigneeName: privacySafeAssignee,
    diligenceState: classified.diligenceState,
    varianceMultiplier: classified.varianceMultiplier,
    updatedAt: classified.updatedAt
  };
  return { binding, changed };
}
async function discoverJiraProjects(client = createDefaultProductClient()) {
  const res = await client.requestJira(
    import_api.route`/rest/api/3/project/search?maxResults=50&orderBy=name`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) {
    throw new Error(
      `Jira project discovery failed (${res.status} ${res.statusText})`
    );
  }
  const data = await res.json();
  return (data.values ?? []).map((p) => ({
    id: String(p.id),
    key: String(p.key),
    name: String(p.name),
    projectTypeKey: p.projectTypeKey
  }));
}
function selectBestIssueType(types) {
  const nonSubtasks = types.filter((t) => !t.subtask);
  const pool = nonSubtasks.length > 0 ? nonSubtasks : types;
  return pool.find((t) => t.name.toLowerCase() === "task") ?? pool.find((t) => t.name.toLowerCase() === "story") ?? pool.find((t) => t.name.toLowerCase().includes("task")) ?? pool[0];
}
async function discoverCreateIssueTypeId(projectKey, client = createDefaultProductClient()) {
  const metaRes = await client.requestJira(
    import_api.route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`,
    { headers: { Accept: "application/json" } }
  );
  if (metaRes.ok) {
    const data = await metaRes.json();
    const candidates = data.issueTypes ?? data.values ?? [];
    const chosen = selectBestIssueType(candidates);
    if (chosen) {
      return chosen.id;
    }
  }
  const projRes = await client.requestJira(
    import_api.route`/rest/api/3/project/${projectKey}`,
    { headers: { Accept: "application/json" } }
  );
  if (projRes.ok) {
    const project = await projRes.json();
    const chosen = selectBestIssueType(project.issueTypes ?? []);
    if (chosen) {
      return chosen.id;
    }
  }
  throw new Error(
    `Could not discover a creatable issue type for Jira project "${projectKey}".`
  );
}
async function getJiraIssue(issueKey, client = createDefaultProductClient()) {
  const res = await client.requestJira(import_api.route`/rest/api/3/issue/${issueKey}`, {
    headers: { Accept: "application/json" }
  });
  if (!res.ok) {
    throw new Error(
      `Failed to fetch Jira issue ${issueKey} (${res.status} ${res.statusText})`
    );
  }
  return await res.json();
}
function adfText(text, marks) {
  return marks && marks.length > 0 ? { type: "text", text, marks } : { type: "text", text };
}
function adfParagraph(...nodes) {
  return { type: "paragraph", content: nodes };
}
function adfHeading(level, text) {
  return {
    type: "heading",
    attrs: { level },
    content: [adfText(text)]
  };
}
function adfBulletList(items) {
  return {
    type: "bulletList",
    content: items.map((item) => ({
      type: "listItem",
      content: [adfParagraph(adfText(item))]
    }))
  };
}
function buildIcTicketDescriptionAdf(meta) {
  return {
    type: "doc",
    version: 1,
    content: [
      adfHeading(3, `Acquisition Approval Gate: ${meta.title} (${meta.code})`),
      adfParagraph(
        adfText(
          meta.dealDescription ?? "This Jira issue is the live Investment Committee approval gate managed by Hurdle. Open the Hurdle panel below to inspect the outcome distribution, what has to be true for the deal to pass, and open diligence checks."
        )
      ),
      adfBulletList([
        `Sector: ${meta.sector}`,
        `Target Margin Above Offer Price: >= +${meta.thresholds.targetUpsidePct}%`,
        `Minimum Chance of Clearing: >= ${(meta.thresholds.minHurdleProbability * 100).toFixed(0)}% (At risk below ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`,
        `Worst-5% Tail Limit: >= -${meta.thresholds.maxCvar5LossPct}%`
      ])
    ]
  };
}
function buildDiligenceDescriptionAdf(params) {
  return {
    type: "doc",
    version: 1,
    content: [
      adfHeading(3, `Hurdle Linked Due-Diligence Check (${params.thesisCode})`),
      adfParagraph(
        adfText("Linked Assumption Node: ", [{ type: "strong" }]),
        adfText(`${params.nodeLabel} (${params.nodeKey})`)
      ),
      adfParagraph(
        adfText(
          "This Jira issue directly controls the uncertainty multiplier for its bound assumption inside Hurdle's 5,000-trial Cholesky Student-t simulation:"
        )
      ),
      adfBulletList([
        "Done / Verified: 1.0x baseline market volatility",
        "In Progress: 1.25x uncertainty multiplier",
        "Overdue: 1.50x uncertainty multiplier",
        `Flagged (native Jira Flag or "flagged" label): 2.0x variance${params.downsideHaircutPct ? ` + ${params.downsideHaircutPct}% downside shift` : ""}${params.isCritical ? " + CRITICAL IC SHIP GATE LOCK" : ""}`
      ])
    ]
  };
}
function gateWords(status) {
  if (status === "CLEARED") return "Clears hurdle";
  if (status === "DRIFT") return "At risk";
  return "Blocked";
}
function buildGateTransitionAdfComment(params) {
  const transitionText = params.prevGateStatus && params.prevGateStatus !== params.result.gateStatus ? `${gateWords(params.prevGateStatus)} -> ${gateWords(params.result.gateStatus)}` : gateWords(params.result.gateStatus);
  const verdictLine = params.result.verdictSentence ?? `${(params.result.pHurdleMet * 100).toFixed(0)}% chance of clearing the +${params.meta.thresholds.targetUpsidePct}% hurdle; worst-5% average ${params.result.cvar5UpsidePct >= 0 ? "+" : ""}${params.result.cvar5UpsidePct.toFixed(1)}%.`;
  const topBreakevens = (params.result.breakevens ?? []).filter((b) => b.breakevenValue !== null).slice(0, 2).map((b) => b.plainSentence);
  const bullets = [
    `Chance of clearing +${params.meta.thresholds.targetUpsidePct}% offer margin: ${(params.result.pHurdleMet * 100).toFixed(1)}% (committee minimum: ${(params.meta.thresholds.minHurdleProbability * 100).toFixed(0)}%)`,
    `Average of worst 5% of outcomes: ${params.result.cvar5UpsidePct >= 0 ? "+" : ""}${params.result.cvar5UpsidePct.toFixed(1)}% (limit: -${params.meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`,
    `Open critical diligence blockers: ${params.result.openBlockerCount}`,
    ...topBreakevens
  ];
  const snapTag = params.snapshotSequence ? `Snapshot #${params.snapshotSequence} \xB7 ` : "";
  return {
    type: "doc",
    version: 1,
    content: [
      adfHeading(3, `Hurdle Gate Note: ${transitionText}`),
      adfParagraph(adfText(verdictLine)),
      adfParagraph(
        adfText("What changed: ", [{ type: "strong" }]),
        adfText(`${params.triggerLabel}. ${params.detailLine}`)
      ),
      adfBulletList(bullets),
      adfParagraph(
        adfText(`${snapTag}Verified fingerprint: `, [{ type: "strong" }]),
        adfText(params.auditHash.slice(0, 12), [{ type: "code" }])
      )
    ]
  };
}
async function createJiraIssue(input, client = createDefaultProductClient()) {
  const res = await client.requestJira(import_api.route`/rest/api/3/issue`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      fields: {
        project: { key: input.projectKey },
        issuetype: { id: input.issueTypeId },
        summary: input.summary,
        description: input.description,
        ...input.labels && input.labels.length > 0 ? { labels: input.labels } : {}
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Failed to create Jira issue in ${input.projectKey} (${res.status}): ${errText.slice(0, 240)}`
    );
  }
  const created = await res.json();
  return { id: String(created.id), key: String(created.key).toUpperCase() };
}
async function transitionJiraIssueToDone(issueKey, client = createDefaultProductClient()) {
  const listRes = await client.requestJira(
    import_api.route`/rest/api/3/issue/${issueKey}/transitions`,
    { headers: { Accept: "application/json" } }
  );
  if (!listRes.ok) {
    return { transitioned: false, statusName: "To Do" };
  }
  const data = await listRes.json();
  const transitions = data.transitions ?? [];
  const doneTransition = transitions.find(
    (t) => (t.to?.statusCategory?.key ?? "").toLowerCase() === "done"
  ) ?? transitions.find(
    (t) => ["done", "complete", "completed", "resolved", "closed"].includes(
      t.name.toLowerCase()
    )
  );
  if (!doneTransition) {
    return { transitioned: false, statusName: "To Do" };
  }
  const postRes = await client.requestJira(
    import_api.route`/rest/api/3/issue/${issueKey}/transitions`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ transition: { id: doneTransition.id } })
    }
  );
  if (!postRes.ok) {
    return { transitioned: false, statusName: "To Do" };
  }
  return {
    transitioned: true,
    statusName: doneTransition.to?.name ?? doneTransition.name ?? "Done"
  };
}
async function transitionJiraIssueToStatus(issueKey, preferredStatusName, client = createDefaultProductClient()) {
  try {
    const listRes = await client.requestJira(
      import_api.route`/rest/api/3/issue/${issueKey}/transitions`,
      { headers: { Accept: "application/json" } }
    );
    if (!listRes.ok) {
      return {
        transitioned: false,
        statusName: preferredStatusName ?? "In Review",
        reason: `Jira returned ${listRes.status} while reading transitions`
      };
    }
    const data = await listRes.json();
    const transitions = data.transitions ?? [];
    const nonDone = transitions.filter(
      (t) => (t.to?.statusCategory?.key ?? "").toLowerCase() !== "done"
    );
    const wanted = (preferredStatusName ?? "").trim().toLowerCase();
    const chosen = (wanted ? nonDone.find(
      (t) => (t.to?.name ?? "").toLowerCase() === wanted || t.name.toLowerCase() === wanted
    ) : void 0) ?? nonDone.find(
      (t) => ["in review", "review", "in progress"].includes(
        (t.to?.name ?? t.name).toLowerCase()
      )
    ) ?? nonDone.find(
      (t) => (t.to?.statusCategory?.key ?? "").toLowerCase() === "indeterminate"
    ) ?? nonDone[0];
    if (!chosen) {
      return {
        transitioned: false,
        statusName: preferredStatusName ?? "In Review",
        reason: "No non-Done return transition is available on this workflow"
      };
    }
    const postRes = await client.requestJira(
      import_api.route`/rest/api/3/issue/${issueKey}/transitions`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ transition: { id: chosen.id } })
      }
    );
    if (!postRes.ok) {
      return {
        transitioned: false,
        statusName: chosen.to?.name ?? chosen.name,
        reason: `Jira returned ${postRes.status} while transitioning back`
      };
    }
    return {
      transitioned: true,
      statusName: chosen.to?.name ?? chosen.name
    };
  } catch (err) {
    return {
      transitioned: false,
      statusName: preferredStatusName ?? "In Review",
      reason: err instanceof Error ? err.message : "Transition request failed"
    };
  }
}
function buildAutoRevertAdfComment(params) {
  const headline = params.reverted ? `Moved back to ${params.targetStatus}. This deal is blocked: ${params.reason} Attach the Hurdle approval gate to stop this before it happens.` : `This deal (${params.dealCode}) is blocked: ${params.reason} Hurdle could not move the ticket back automatically on this workflow. Attach the Hurdle approval gate to stop this transition before it happens.`;
  return {
    type: "doc",
    version: 1,
    content: [
      adfParagraph(
        adfText("Hurdle Auto-Revert Guard: ", [{ type: "strong" }]),
        adfText(headline)
      )
    ]
  };
}
async function postJiraComment(issueKey, body, client = createDefaultProductClient()) {
  const res = await client.requestJira(
    import_api.route`/rest/api/3/issue/${issueKey}/comment`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ body })
    }
  );
  return res.ok;
}
async function setJiraIssueGateProperty(issueKey, payload, client = createDefaultProductClient()) {
  try {
    const res = await client.requestJira(
      import_api.route`/rest/api/3/issue/${issueKey}/properties/hurdle-gate`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
var MAX_SPREADSHEET_BYTES = 10 * 1024 * 1024;

// src/backend/confluence.ts
var import_api2 = require("@forge/api");
var SUPPORTED_MODEL_KEYS = /* @__PURE__ */ new Set([
  "fx_rate",
  "wacc",
  "rev_cagr",
  "ebitda_margin",
  "fcf_conversion",
  "term_growth",
  "customer_retention",
  "synergy_realization",
  "exit_multiple",
  "interest_rate"
]);
function decodeHtmlEntities(input) {
  return input.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}
function stripHtmlTags(input) {
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}
function escapeXml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
var CANONICAL_KEY_ALIASES = [
  { match: /\b(fx|eur\/usd|usd\/eur|gbp\/usd|exchange\s*rate|fx_rate)\b/i, key: "fx_rate", kind: "macro", unit: "fx_rate" },
  { match: /\b(wacc|discount\s*rate)\b/i, key: "wacc", kind: "macro", unit: "percent" },
  { match: /\b(rev(enue)?\s*(cagr|growth)|rev_cagr)\b/i, key: "rev_cagr", kind: "operating", unit: "percent" },
  { match: /\b(ebitda\s*margin|ebitda_margin)\b/i, key: "ebitda_margin", kind: "operating", unit: "percent" },
  { match: /\b(fcf|free\s*cash\s*flow|fcf_conversion)\b/i, key: "fcf_conversion", kind: "operating", unit: "percent" },
  { match: /\b(term(inal)?\s*growth|term_growth)\b/i, key: "term_growth", kind: "valuation", unit: "percent" },
  { match: /\b(customer|retention|renewal|volume\s*factor|customer_retention)\b/i, key: "customer_retention", kind: "binary_catalyst", unit: "ratio" },
  { match: /\b(synerg(y|ies)|synergy_realization)\b/i, key: "synergy_realization", kind: "operating", unit: "ratio" },
  { match: /\b(exit\s*multiple|ev\/ebitda|exit_multiple)\b/i, key: "exit_multiple", kind: "valuation", unit: "multiple" },
  { match: /\b(interest\s*rate|debt\s*rate|interest_rate)\b/i, key: "interest_rate", kind: "macro", unit: "percent" }
];
function inferUnit(rawUnit, rawSample, fallback) {
  const u = (rawUnit ?? "").toLowerCase().trim();
  if (u === "percent" || u === "%" || u === "pct") return "percent";
  if (u === "bps" || u === "basis points") return "bps";
  if (u === "fx_rate" || u === "fx" || u.includes("/")) return "fx_rate";
  if (u === "multiple" || u === "x") return "multiple";
  if (u === "currency" || u === "usd" || u === "eur" || u === "gbp" || u === "$") return "currency";
  if (u === "ratio") return "ratio";
  if (rawSample.includes("%")) return "percent";
  if (/\bbps\b/i.test(rawSample)) return "bps";
  if (/\d\s*x\b/i.test(rawSample)) return "multiple";
  return fallback;
}
function parseNumericCell(raw, unit) {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const hasPercent = cleaned.includes("%");
  const hasBps = /\bbps\b/i.test(cleaned);
  const match = cleaned.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  if (!Number.isFinite(num)) return null;
  if (hasBps) {
    return num / 1e4;
  }
  if (hasPercent) {
    return num / 100;
  }
  if (unit === "percent" && Math.abs(num) > 1.5) {
    return num / 100;
  }
  return num;
}
function toSnakeKey(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
}
function extractJiraKeys(raw) {
  const matches = raw.toUpperCase().match(/\b[A-Z][A-Z0-9]+-\d+\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}
function parseConfluenceAssumptionTable(xhtml) {
  const warnings = [];
  const tableMatches = xhtml.match(/<table[\s\S]*?<\/table>/gi) ?? [];
  for (const tableHtml of tableMatches) {
    const rowMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    if (rowMatches.length < 2) {
      continue;
    }
    const extractCells = (rowHtml) => {
      const cells = rowHtml.match(/<(?:th|td)[\s\S]*?<\/(?:th|td)>/gi) ?? [];
      return cells.map((c) => stripHtmlTags(c));
    };
    const headerRow = rowMatches[0];
    if (!headerRow) {
      continue;
    }
    const headers = extractCells(headerRow).map((h) => h.toLowerCase());
    const findCol = (patterns) => headers.findIndex((h) => patterns.some((p) => p.test(h)));
    const labelCol = findCol([/assumption/, /driver/, /variable/, /metric/, /input/]);
    const keyCol = findCol([/^key$/, /node\s*key/, /slug/, /id$/]);
    const baseCol = findCol([/\bbase\b/, /expected/, /central/]);
    const downsideCol = findCol([/downside/, /bear/, /\blow\b/, /p10/]);
    const upsideCol = findCol([/upside/, /bull/, /\bhigh\b/, /p90/]);
    const unitCol = findCol([/unit/, /type/]);
    const stdCol = findCol([/std/, /sigma/, /vol(atility)?/]);
    const jiraCol = findCol([/jira/, /ticket/, /diligence/, /issue/]);
    const ttlCol = findCol([/ttl/, /expiry/, /freshness/]);
    if (baseCol === -1 || labelCol === -1 && keyCol === -1) {
      continue;
    }
    const rows = [];
    const unmappedRows = [];
    for (let r = 1; r < rowMatches.length; r++) {
      const cells = extractCells(rowMatches[r]);
      if (cells.length === 0) continue;
      const rawLabel = labelCol >= 0 ? cells[labelCol] ?? "" : "";
      const rawKey = keyCol >= 0 ? cells[keyCol] ?? "" : "";
      const label = rawLabel || rawKey;
      if (!label) continue;
      const alias = CANONICAL_KEY_ALIASES.find(
        (a) => a.match.test(rawKey) || a.match.test(label)
      ) ?? null;
      const key = rawKey ? toSnakeKey(rawKey) : alias?.key ?? toSnakeKey(label);
      if (!key) continue;
      if (!SUPPORTED_MODEL_KEYS.has(key)) {
        unmappedRows.push(label);
        warnings.push(
          `Row "${label}" (${key}) is not used by the acquisition model. Map it to a supported driver or remove it.`
        );
        continue;
      }
      const rawBase = cells[baseCol] ?? "";
      const rawDownside = downsideCol >= 0 ? cells[downsideCol] ?? "" : "";
      const rawUpside = upsideCol >= 0 ? cells[upsideCol] ?? "" : "";
      const rawUnit = unitCol >= 0 ? cells[unitCol] ?? "" : "";
      const rawStd = stdCol >= 0 ? cells[stdCol] ?? "" : "";
      const rawJira = jiraCol >= 0 ? cells[jiraCol] ?? "" : "";
      const rawTtl = ttlCol >= 0 ? cells[ttlCol] ?? "" : "";
      const unit = inferUnit(
        rawUnit,
        `${rawBase} ${rawDownside} ${rawUpside}`,
        alias?.unit ?? "ratio"
      );
      const kind = alias?.kind ?? "operating";
      const baseValue = parseNumericCell(rawBase, unit);
      if (baseValue === null) {
        warnings.push(`Skipped row "${label}": could not parse Base value "${rawBase}".`);
        continue;
      }
      const parsedDown = parseNumericCell(rawDownside, unit);
      const parsedUp = parseNumericCell(rawUpside, unit);
      const downsideValue = parsedDown ?? baseValue * 0.9;
      const upsideValue = parsedUp ?? baseValue * 1.1;
      const parsedStd = parseNumericCell(rawStd, unit);
      const span = Math.abs(upsideValue - downsideValue);
      const stdDev = parsedStd !== null && parsedStd > 0 ? parsedStd : span > 1e-6 ? Number((span / 3.29).toFixed(5)) : Math.max(5e-3, Math.abs(baseValue) * 0.05);
      const ttlMatch = rawTtl.match(/\d+/);
      const ttlDays = ttlMatch ? Number(ttlMatch[0]) : void 0;
      rows.push({
        key,
        label,
        kind,
        unit,
        baseValue,
        downsideValue,
        upsideValue,
        stdDev,
        ttlDays,
        linkedIssueKeys: extractJiraKeys(rawJira)
      });
    }
    if (rows.length > 0 || unmappedRows.length > 0) {
      return { rows, unmappedRows, warnings };
    }
  }
  warnings.push(
    'No parseable Assumption table found. Expected headers including "Assumption" and "Base".'
  );
  return { rows: [], unmappedRows: [], warnings };
}
function formatNodeValueForMemo(value, unit) {
  if (unit === "percent") {
    return `${(value * 100).toFixed(2)}%`;
  }
  if (unit === "bps") {
    return `${Math.round(value * 1e4)} bps`;
  }
  if (unit === "multiple") {
    return `${value.toFixed(2)}x`;
  }
  if (unit === "currency") {
    return `$${value.toFixed(2)}`;
  }
  return value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
function buildConfluenceMemoXhtml(bundle, auditHeadHash) {
  const { meta, graph, latest } = bundle;
  const gateColor = latest.gateStatus === "CLEARED" ? "Green" : latest.gateStatus === "DRIFT" ? "Yellow" : "Red";
  const assumptionRowsHtml = graph.nodes.map((node) => {
    const jiraText = node.jiraBindings.length > 0 ? node.jiraBindings.map((b) => `${b.issueKey} (${b.diligenceState})`).join(", ") : "None";
    return [
      "<tr>",
      `<td><strong>${escapeXml(node.label)}</strong></td>`,
      `<td><code>${escapeXml(node.key)}</code></td>`,
      `<td>${escapeXml(formatNodeValueForMemo(node.baseValue, node.unit))}</td>`,
      `<td>${escapeXml(formatNodeValueForMemo(node.downsideValue, node.unit))}</td>`,
      `<td>${escapeXml(formatNodeValueForMemo(node.upsideValue, node.unit))}</td>`,
      `<td>${escapeXml(node.unit)}</td>`,
      `<td>${escapeXml(jiraText)}</td>`,
      "</tr>"
    ].join("");
  }).join("");
  const proofListHtml = latest.gateProofs.map(
    (p) => `<li><strong>[${escapeXml(p.status.toUpperCase())}] ${escapeXml(p.label)}:</strong> ${escapeXml(p.actualText)} (Rule: ${escapeXml(p.thresholdText)})</li>`
  ).join("");
  return [
    `<p><ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${gateColor}</ac:parameter><ac:parameter ac:name="title">HURDLE GATE: ${escapeXml(latest.gateStatus)}</ac:parameter></ac:structured-macro> `,
    `<strong>${escapeXml(meta.title)} (${escapeXml(meta.code)})</strong> | Sector: ${escapeXml(meta.sector)} | IC Ticket: <code>${escapeXml(meta.icIssueKey ?? "Unlinked")}</code></p>`,
    "<h2>1. Live Quantitative Verdict</h2>",
    "<table><thead><tr><th>Metric</th><th>Value</th><th>IC Rule</th></tr></thead><tbody>",
    `<tr><td><strong>P(Hurdle Met)</strong></td><td>${(latest.pHurdleMet * 100).toFixed(1)}%</td><td>&gt;= ${(meta.thresholds.minHurdleProbability * 100).toFixed(0)}% (Drift &lt; ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)</td></tr>`,
    `<tr><td><strong>Downside CVaR (5%)</strong></td><td>${latest.cvar5UpsidePct >= 0 ? "+" : ""}${latest.cvar5UpsidePct.toFixed(1)}%</td><td>&gt;= -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%</td></tr>`,
    `<tr><td><strong>P10 / P50 / P90 Target</strong></td><td>$${latest.p10Price.toFixed(2)} / $${latest.p50Price.toFixed(2)} / $${latest.p90Price.toFixed(2)}</td><td>Current: $${graph.model.currentPrice.toFixed(2)} (Hurdle +${meta.thresholds.targetUpsidePct}%)</td></tr>`,
    `<tr><td><strong>Open Jira Blockers</strong></td><td>${latest.openBlockerCount}</td><td>Critical blockers = 0</td></tr>`,
    "</tbody></table>",
    "<h2>2. Assumption Dependency Table (Synced with Hurdle)</h2>",
    "<p>Edit any numeric assumption below and click <strong>Sync from Confluence</strong> inside Hurdle to re-run the 5,000-trial correlated Student-t simulation.</p>",
    "<table><thead><tr><th>Assumption</th><th>Key</th><th>Base</th><th>Downside</th><th>Upside</th><th>Unit</th><th>Linked Jira</th></tr></thead><tbody>",
    assumptionRowsHtml,
    "</tbody></table>",
    "<h2>3. Gate Rule Verification</h2>",
    `<ul>${proofListHtml}</ul>`,
    `<p><em>Managed by Hurdle Risk Engine. Trials: ${latest.trials} (Student-t df=${latest.degreesOfFreedom}, seed=${latest.seed}). Audit SHA-256: <code>${escapeXml((auditHeadHash ?? "pending").slice(0, 16))}</code>.</em></p>`
  ].join("");
}
async function discoverConfluenceSpaces(client = createDefaultProductClient()) {
  try {
    const res = await client.requestConfluence(
      import_api2.route`/wiki/api/v2/spaces?limit=25&status=current`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      return { available: false, spaces: [] };
    }
    const data = await res.json();
    const spaces = (data.results ?? []).map((s) => ({
      id: String(s.id),
      key: String(s.key),
      name: String(s.name),
      type: s.type
    }));
    return { available: true, spaces };
  } catch {
    return { available: false, spaces: [] };
  }
}
async function getConfluencePage(pageId, client = createDefaultProductClient()) {
  const res = await client.requestConfluence(
    import_api2.route`/wiki/api/v2/pages/${pageId}?body-format=storage`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) {
    throw new Error(
      `Failed to fetch Confluence page ${pageId} (${res.status} ${res.statusText})`
    );
  }
  const page = await res.json();
  return {
    id: String(page.id),
    title: String(page.title),
    spaceId: String(page.spaceId),
    versionNumber: Number(page.version?.number ?? 1),
    storageValue: page.body?.storage?.value ?? ""
  };
}
async function createConfluencePage(input, client = createDefaultProductClient()) {
  const res = await client.requestConfluence(import_api2.route`/wiki/api/v2/pages`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      spaceId: input.spaceId,
      status: "current",
      title: input.title,
      body: {
        representation: "storage",
        value: input.storageValue
      }
    })
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Failed to create Confluence page (${res.status}): ${errText.slice(0, 240)}`
    );
  }
  const created = await res.json();
  return {
    id: String(created.id),
    title: String(created.title),
    spaceId: String(created.spaceId)
  };
}
async function updateConfluencePage(input, client = createDefaultProductClient()) {
  const current = await getConfluencePage(input.pageId, client);
  const nextVersion = current.versionNumber + 1;
  const res = await client.requestConfluence(
    import_api2.route`/wiki/api/v2/pages/${input.pageId}`,
    {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        id: input.pageId,
        status: "current",
        title: input.title ?? current.title,
        spaceId: current.spaceId,
        body: {
          representation: "storage",
          value: input.storageValue
        },
        version: {
          number: nextVersion,
          message: input.versionMessage ?? "Synced by Hurdle IC Ship Gate"
        }
      })
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(
      `Failed to update Confluence page ${input.pageId} (${res.status}): ${errText.slice(0, 240)}`
    );
  }
  return { id: input.pageId, versionNumber: nextVersion };
}
function buildGateFooterCommentHtml(params) {
  const transition = params.prevGateLabel && params.prevGateLabel !== params.gateLabel ? `${params.prevGateLabel} -> ${params.gateLabel}` : params.gateLabel;
  const snapTag = params.snapshotSequence ? `Snapshot #${params.snapshotSequence} \xB7 ` : "";
  return [
    `<p><strong>Hurdle Gate Note (${escapeXml(params.dealCode)}): ${escapeXml(transition)}</strong></p>`,
    `<p>${escapeXml(params.verdictSentence)}</p>`,
    `<p><em>What changed:</em> ${escapeXml(params.detailLine)}</p>`,
    `<p><small>${escapeXml(snapTag)}Verified fingerprint: <code>${escapeXml(params.auditHash.slice(0, 12))}</code></small></p>`
  ].join("");
}
async function postConfluenceFooterComment(pageId, storageHtml, client = createDefaultProductClient()) {
  try {
    const res = await client.requestConfluence(
      import_api2.route`/wiki/api/v2/footer-comments`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          pageId,
          body: {
            representation: "storage",
            value: storageHtml
          }
        })
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
function buildDecisionRecordXhtml(params) {
  const acq = params.result.acquirerMetrics;
  const probPct = Math.round(params.result.pHurdleMet * 100);
  const cvarPct = params.result.cvar5UpsidePct.toFixed(1);
  const topTruths = (params.result.breakevens ?? []).slice(0, 5);
  const metricRows = [
    `<tr><th>Decision</th><td><strong>${escapeXml(params.decisionTitle)}</strong></td></tr>`,
    `<tr><th>Recorded by</th><td>${escapeXml(params.actorLabel)} (Snapshot #${params.snapshotSequence})</td></tr>`,
    `<tr><th>Chance of clearing</th><td>${probPct}% (model estimate)</td></tr>`,
    `<tr><th>Downside case (worst 5% average)</th><td>${cvarPct}%</td></tr>`,
    ...acq ? [
      `<tr><th>NPV to acquirer</th><td>${escapeXml(acq.currencySymbol)}${Math.round(acq.npvToAcquirerM).toLocaleString("en-US")}M</td></tr>`,
      `<tr><th>Deal IRR vs hurdle</th><td>${acq.baseDealIrr !== null ? (acq.baseDealIrr * 100).toFixed(1) + "%" : "N/A"} vs ${(acq.hurdleRate * 100).toFixed(1)}% hurdle</td></tr>`,
      `<tr><th>Year-3 ROIC vs WACC</th><td>${(acq.year3Roic * 100).toFixed(1)}% vs ${(acq.wacc * 100).toFixed(1)}% WACC</td></tr>`
    ] : [],
    ...params.overrideReason ? [
      `<tr><th>Written override rationale</th><td>${escapeXml(params.overrideReason)}</td></tr>`
    ] : []
  ].join("");
  const truthItems = topTruths.length > 0 ? `<ul>${topTruths.map((t) => `<li>${escapeXml(t.plainSentence)}</li>`).join("")}</ul>` : "<p>All core drivers meet committee thresholds.</p>";
  return [
    `<h1>Decision Record: ${escapeXml(params.meta.title)} (${escapeXml(params.meta.code)})</h1>`,
    `<p>${escapeXml(params.decisionSummary)}</p>`,
    `<table><tbody>${metricRows}</tbody></table>`,
    `<h2>What has to stay true</h2>`,
    truthItems,
    `<p><small>Generated by Hurdle inside Atlassian Forge. Audit fingerprint: <code>${escapeXml(params.auditHash.slice(0, 16))}</code></small></p>`
  ].join("");
}

// src/engine/math.ts
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function createNormalSampler(rng) {
  let hasSpare = false;
  let spare = 0;
  return () => {
    if (hasSpare) {
      hasSpare = false;
      return spare;
    }
    let u1 = rng();
    while (u1 <= 1e-12) {
      u1 = rng();
    }
    const u2 = rng();
    const radius = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    spare = radius * Math.sin(theta);
    hasSpare = true;
    return radius * Math.cos(theta);
  };
}
function sampleGamma(alpha, rng, nextNormal) {
  if (alpha <= 0) {
    throw new Error(`Gamma shape alpha must be > 0, received ${alpha}`);
  }
  if (alpha < 1) {
    const boost = Math.pow(Math.max(rng(), 1e-12), 1 / alpha);
    return sampleGamma(alpha + 1, rng, nextNormal) * boost;
  }
  const d = alpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x = nextNormal();
    let v = 1 + c * x;
    while (v <= 0) {
      x = nextNormal();
      v = 1 + c * x;
    }
    v = v * v * v;
    const u = Math.max(rng(), 1e-12);
    const x2 = x * x;
    if (u < 1 - 0.0331 * x2 * x2) {
      return d * v;
    }
    if (Math.log(u) < 0.5 * x2 + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
}
function sampleChiSquare(df, rng, nextNormal) {
  return 2 * sampleGamma(df / 2, rng, nextNormal);
}
function studentTVarianceScale(df) {
  if (!Number.isFinite(df) || df <= 2 || df >= 1e3) {
    return 1;
  }
  return Math.sqrt((df - 2) / df);
}
function buildCorrelationMatrix(nodeKeys, correlations) {
  const n = nodeKeys.length;
  const keyToIndex = /* @__PURE__ */ new Map();
  for (let i = 0; i < n; i++) {
    keyToIndex.set(nodeKeys[i], i);
  }
  const matrix = Array.from(
    { length: n },
    (_, i) => Array.from({ length: n }, (_2, j) => i === j ? 1 : 0)
  );
  for (const entry of correlations) {
    const i = keyToIndex.get(entry.fromKey);
    const j = keyToIndex.get(entry.toKey);
    if (i === void 0 || j === void 0 || i === j) {
      continue;
    }
    const clampedRho = Math.max(-0.999, Math.min(0.999, entry.rho));
    matrix[i][j] = clampedRho;
    matrix[j][i] = clampedRho;
  }
  return matrix;
}
function choleskyDecompose(matrix) {
  const n = matrix.length;
  const lower = Array.from(
    { length: n },
    () => new Array(n).fill(0)
  );
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += lower[i][k] * lower[j][k];
      }
      if (i === j) {
        const diag = matrix[i][i] - sum;
        if (!Number.isFinite(diag) || diag <= 1e-12) {
          return null;
        }
        lower[i][j] = Math.sqrt(diag);
      } else {
        lower[i][j] = (matrix[i][j] - sum) / lower[j][j];
      }
    }
  }
  return lower;
}
function shrinkTowardIdentity(matrix, alpha) {
  const n = matrix.length;
  const keep = 1 - alpha;
  return Array.from(
    { length: n },
    (_, i) => Array.from({ length: n }, (_2, j) => i === j ? 1 : matrix[i][j] * keep)
  );
}
function ensurePositiveDefiniteCholesky(rawMatrix) {
  const direct = choleskyDecompose(rawMatrix);
  if (direct) {
    return {
      correlationMatrix: rawMatrix.map((row) => [...row]),
      choleskyLower: direct,
      matrixRepaired: false
    };
  }
  let lo = 0;
  let hi = 1;
  let bestMatrix = shrinkTowardIdentity(rawMatrix, 1);
  let bestLower = choleskyDecompose(bestMatrix);
  for (let iter = 0; iter < 20; iter++) {
    const mid = (lo + hi) / 2;
    const candidate = shrinkTowardIdentity(rawMatrix, mid);
    const factor = choleskyDecompose(candidate);
    if (factor) {
      bestMatrix = candidate;
      bestLower = factor;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return {
    correlationMatrix: bestMatrix,
    choleskyLower: bestLower,
    matrixRepaired: true
  };
}
function computeAverageRanks(values) {
  const n = values.length;
  const indices = new Int32Array(n);
  for (let i2 = 0; i2 < n; i2++) {
    indices[i2] = i2;
  }
  indices.sort((a, b) => values[a] - values[b]);
  const ranks = new Float64Array(n);
  let i = 0;
  while (i < n) {
    let j = i;
    const val = values[indices[i]];
    while (j + 1 < n && values[indices[j + 1]] === val) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indices[k]] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}
function prepareRankStats(values) {
  const ranks = computeAverageRanks(values);
  const n = ranks.length;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += ranks[i];
  }
  const mean = n > 0 ? sum / n : 0;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const diff = ranks[i] - mean;
    ss += diff * diff;
  }
  return { ranks, mean, norm: Math.sqrt(ss) };
}
function spearmanWithPrecomputedTarget(x, target) {
  const n = x.length;
  if (n === 0 || target.norm === 0) {
    return 0;
  }
  const xStats = prepareRankStats(x);
  if (xStats.norm === 0) {
    return 0;
  }
  let cov = 0;
  for (let i = 0; i < n; i++) {
    cov += (xStats.ranks[i] - xStats.mean) * (target.ranks[i] - target.mean);
  }
  const rho = cov / (xStats.norm * target.norm);
  return Math.max(-1, Math.min(1, rho));
}
function sortedQuantile(sorted, p) {
  const n = sorted.length;
  if (n === 0) {
    return 0;
  }
  if (p <= 0) {
    return sorted[0];
  }
  if (p >= 1) {
    return sorted[n - 1];
  }
  const pos = p * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) {
    return sorted[lo];
  }
  const weight = pos - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

// src/engine/irr.ts
function computeNpv(rate, cashFlows) {
  if (!Number.isFinite(rate) || rate <= -0.9999 || cashFlows.length === 0) {
    return Number.NaN;
  }
  let npv = 0;
  let denom = 1;
  const step = 1 + rate;
  for (let t = 0; t < cashFlows.length; t++) {
    npv += cashFlows[t] / denom;
    denom *= step;
  }
  return npv;
}
function computeNpvDerivative(rate, cashFlows) {
  let d = 0;
  const step = 1 + rate;
  let denom = step;
  for (let t = 1; t < cashFlows.length; t++) {
    d -= t * cashFlows[t] / (denom * step);
    denom *= step;
  }
  return d;
}
function solveIrr(cashFlows, guess = 0.12) {
  if (cashFlows.length < 2) return null;
  let hasPositive = false;
  let hasNegative = false;
  for (let i = 0; i < cashFlows.length; i++) {
    const cf = cashFlows[i];
    if (!Number.isFinite(cf)) return null;
    if (cf > 0) hasPositive = true;
    if (cf < 0) hasNegative = true;
  }
  if (!hasPositive || !hasNegative) return null;
  let r = Number.isFinite(guess) && guess > -0.9 ? guess : 0.1;
  for (let iter = 0; iter < 30; iter++) {
    const f = computeNpv(r, cashFlows);
    if (!Number.isFinite(f)) break;
    if (Math.abs(f) < 1e-7) {
      return r;
    }
    const df = computeNpvDerivative(r, cashFlows);
    if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
    const nextR = r - f / df;
    if (!Number.isFinite(nextR) || nextR <= -0.99 || nextR > 10) break;
    if (Math.abs(nextR - r) < 1e-9) {
      if (Math.abs(computeNpv(nextR, cashFlows)) < 1e-4) {
        return nextR;
      }
      break;
    }
    r = nextR;
  }
  const grid = [
    -0.95,
    -0.75,
    -0.5,
    -0.3,
    -0.15,
    -0.05,
    0,
    0.05,
    0.1,
    0.15,
    0.25,
    0.4,
    0.6,
    1,
    1.5,
    2.5,
    5
  ];
  let lo = null;
  let hi = null;
  let fLo = 0;
  for (let i = 0; i < grid.length - 1; i++) {
    const a = grid[i];
    const b = grid[i + 1];
    const fa = computeNpv(a, cashFlows);
    const fb = computeNpv(b, cashFlows);
    if (Math.abs(fa) < 1e-7) return a;
    if (Math.abs(fb) < 1e-7) return b;
    if (fa * fb < 0) {
      lo = a;
      hi = b;
      fLo = fa;
      break;
    }
  }
  if (lo === null || hi === null) return null;
  let low = lo;
  let high = hi;
  for (let iter = 0; iter < 60; iter++) {
    const mid = 0.5 * (low + high);
    const fMid = computeNpv(mid, cashFlows);
    if (Math.abs(fMid) < 1e-8 || high - low < 1e-9) {
      return mid;
    }
    if (fLo * fMid <= 0) {
      high = mid;
    } else {
      low = mid;
      fLo = fMid;
    }
  }
  return 0.5 * (low + high);
}
function computeEpsAccretionPct(input) {
  if (!Number.isFinite(input.acquirerStandaloneEps) || input.acquirerStandaloneEps <= 0 || !Number.isFinite(input.acquirerSharesM) || input.acquirerSharesM <= 0) {
    return null;
  }
  const taxRate = Math.max(0, Math.min(0.45, input.acquirerTaxRate));
  const acquirerNetIncomeM = input.acquirerStandaloneEps * input.acquirerSharesM;
  const incrementalPreTaxM = input.targetEbitM + input.realizedSynergiesM - input.costToAchieveM - (input.incrementalAmortizationM ?? 0) - input.financingDebtM * input.financingInterestRate;
  const incrementalNetIncomeM = incrementalPreTaxM * (1 - taxRate);
  const proFormaSharesM = Math.max(
    1e-4,
    input.acquirerSharesM + Math.max(0, input.newSharesIssuedM)
  );
  const proFormaEps = (acquirerNetIncomeM + incrementalNetIncomeM) / proFormaSharesM;
  return (proFormaEps - input.acquirerStandaloneEps) / input.acquirerStandaloneEps * 100;
}
function buildHonestProbabilityBand(probability, trials) {
  const p = Math.max(0, Math.min(1, Number.isFinite(probability) ? probability : 0));
  const n = Math.max(1, trials);
  const se = Math.sqrt(p * (1 - p) / n);
  const exactPct = Math.round(p * 1e3) / 10;
  const rounded5Pct = Math.round(p * 100 / 5) * 5;
  const halfWidth = Math.max(5, Math.ceil(1.96 * se * 100 / 5) * 5);
  const bandLowPct = Math.max(0, rounded5Pct - halfWidth);
  const bandHighPct = Math.min(100, rounded5Pct + halfWidth);
  const displayText = `~${rounded5Pct}% (${bandLowPct}% to ${bandHighPct}%, model estimate)`;
  return {
    exactPct,
    rounded5Pct,
    bandLowPct,
    bandHighPct,
    standardErrorPct: Math.round(se * 1e4) / 100,
    displayText
  };
}

// src/engine/data/damodaran-jan-2026.json
var damodaran_jan_2026_default = {
  source: "Aswath Damodaran, Stern School of Business, New York University",
  asOf: "January 2026",
  fetchedAt: "2026-12-12",
  urls: {
    wacc: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wacc.html",
    margin: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html",
    optvar: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/optvar.html"
  },
  notes: "Bundled local snapshot for zero-egress Forge execution. Values are decimals (for example 0.0892 = 8.92%).",
  industryCount: 94,
  industries: [
    {
      industry: "Advertising",
      numberOfFirms: 52,
      beta: 1.21,
      costOfEquity: 0.0935,
      costOfDebt: 0.0529,
      wacc: 0.0781,
      taxRate: 0.0502,
      debtToCapital: 0.2867,
      grossMargin: 0.3624,
      ebitdaMargin: 0.1406,
      operatingMargin: 0.1007,
      netMargin: -3e-3,
      equityReturnStdDev: 0.6291,
      firmValueStdDev: 0.4888
    },
    {
      industry: "Aerospace/Defense",
      numberOfFirms: 79,
      beta: 0.95,
      costOfEquity: 0.0817,
      costOfDebt: 0.0529,
      wacc: 0.076,
      taxRate: 0.1158,
      debtToCapital: 0.1347,
      grossMargin: 0.1748,
      ebitdaMargin: 0.1069,
      operatingMargin: 0.0865,
      netMargin: 0.0499,
      equityReturnStdDev: 0.4645,
      firmValueStdDev: 0.415
    },
    {
      industry: "Air Transport",
      numberOfFirms: 23,
      beta: 1.19,
      costOfEquity: 0.0924,
      costOfDebt: 0.0529,
      wacc: 0.0672,
      taxRate: 0.0829,
      debtToCapital: 0.4769,
      grossMargin: 0.2479,
      ebitdaMargin: 0.1027,
      operatingMargin: 0.0532,
      netMargin: 0.0251,
      equityReturnStdDev: 0.59,
      firmValueStdDev: 0.3777
    },
    {
      industry: "Apparel",
      numberOfFirms: 35,
      beta: 0.94,
      costOfEquity: 0.0812,
      costOfDebt: 0.0529,
      wacc: 0.0713,
      taxRate: 0.0961,
      debtToCapital: 0.2383,
      grossMargin: 0.5688,
      ebitdaMargin: 0.1147,
      operatingMargin: 0.0911,
      netMargin: 0.0385,
      equityReturnStdDev: 0.4626,
      firmValueStdDev: 0.3764
    },
    {
      industry: "Auto & Truck",
      numberOfFirms: 33,
      beta: 1.46,
      costOfEquity: 0.1045,
      costOfDebt: 0.0529,
      wacc: 0.0938,
      taxRate: 0.0374,
      debtToCapital: 0.1645,
      grossMargin: 0.1041,
      ebitdaMargin: 0.0749,
      operatingMargin: 0.0232,
      netMargin: 0.0129,
      equityReturnStdDev: 0.6183,
      firmValueStdDev: 0.5381
    },
    {
      industry: "Auto Parts",
      numberOfFirms: 35,
      beta: 1.34,
      costOfEquity: 0.0992,
      costOfDebt: 0.0529,
      wacc: 0.0818,
      taxRate: 0.15,
      debtToCapital: 0.2931,
      grossMargin: 0.1584,
      ebitdaMargin: 0.0904,
      operatingMargin: 0.0567,
      netMargin: 72e-4,
      equityReturnStdDev: 0.4987,
      firmValueStdDev: 0.3851
    },
    {
      industry: "Bank (Money Center)",
      numberOfFirms: 15,
      beta: 0.76,
      costOfEquity: 0.0734,
      costOfDebt: 0.0473,
      wacc: 0.0498,
      taxRate: 0.1843,
      debtToCapital: 0.6215,
      grossMargin: 1,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.2889,
      equityReturnStdDev: 0.2274,
      firmValueStdDev: 0.1244
    },
    {
      industry: "Banks (Regional)",
      numberOfFirms: 568,
      beta: 0.4,
      costOfEquity: 0.0573,
      costOfDebt: 0.0473,
      wacc: 0.0498,
      taxRate: 0.1761,
      debtToCapital: 0.3425,
      grossMargin: 0.9962,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.2749,
      equityReturnStdDev: 0.2268,
      firmValueStdDev: 0.1669
    },
    {
      industry: "Beverage (Alcoholic)",
      numberOfFirms: 14,
      beta: 0.81,
      costOfEquity: 0.0757,
      costOfDebt: 0.0529,
      wacc: 0.0648,
      taxRate: 0.1235,
      debtToCapital: 0.3024,
      grossMargin: 0.4696,
      ebitdaMargin: 0.2952,
      operatingMargin: 0.2276,
      netMargin: 56e-4,
      equityReturnStdDev: 0.5596,
      firmValueStdDev: 0.4283
    },
    {
      industry: "Beverage (Soft)",
      numberOfFirms: 27,
      beta: 0.64,
      costOfEquity: 0.0681,
      costOfDebt: 0.0529,
      wacc: 0.0633,
      taxRate: 0.0685,
      debtToCapital: 0.1707,
      grossMargin: 0.5474,
      ebitdaMargin: 0.2278,
      operatingMargin: 0.2053,
      netMargin: 0.134,
      equityReturnStdDev: 0.5789,
      firmValueStdDev: 0.501
    },
    {
      industry: "Broadcasting",
      numberOfFirms: 24,
      beta: 0.47,
      costOfEquity: 0.0605,
      costOfDebt: 0.0529,
      wacc: 0.0509,
      taxRate: 0.0773,
      debtToCapital: 0.4619,
      grossMargin: 0.3813,
      ebitdaMargin: 0.1821,
      operatingMargin: 0.1233,
      netMargin: 0.0206,
      equityReturnStdDev: 0.4662,
      firmValueStdDev: 0.3033
    },
    {
      industry: "Brokerage & Investment Banking",
      numberOfFirms: 32,
      beta: 1.17,
      costOfEquity: 0.0917,
      costOfDebt: 0.0507,
      wacc: 0.0608,
      taxRate: 0.1527,
      debtToCapital: 0.5755,
      grossMargin: 0.5327,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.1445,
      equityReturnStdDev: 0.3661,
      firmValueStdDev: 0.2106
    },
    {
      industry: "Building Materials",
      numberOfFirms: 41,
      beta: 1.11,
      costOfEquity: 0.0891,
      costOfDebt: 0.0507,
      wacc: 0.0785,
      taxRate: 0.1802,
      debtToCapital: 0.2063,
      grossMargin: 0.3094,
      ebitdaMargin: 0.1732,
      operatingMargin: 0.1264,
      netMargin: 0.0742,
      equityReturnStdDev: 0.3528,
      firmValueStdDev: 0.2957
    },
    {
      industry: "Business & Consumer Services",
      numberOfFirms: 155,
      beta: 0.89,
      costOfEquity: 0.0791,
      costOfDebt: 0.0507,
      wacc: 0.0723,
      taxRate: 0.1038,
      debtToCapital: 0.1647,
      grossMargin: 0.3338,
      ebitdaMargin: 0.1565,
      operatingMargin: 0.1227,
      netMargin: 0.0703,
      equityReturnStdDev: 0.4111,
      firmValueStdDev: 0.3577
    },
    {
      industry: "Cable TV",
      numberOfFirms: 9,
      beta: 0.74,
      costOfEquity: 0.0725,
      costOfDebt: 0.0507,
      wacc: 0.052,
      taxRate: 0.1064,
      debtToCapital: 0.595,
      grossMargin: 0.6291,
      ebitdaMargin: 0.3237,
      operatingMargin: 0.1849,
      netMargin: 0.0708,
      equityReturnStdDev: 0.4404,
      firmValueStdDev: 0.248
    },
    {
      industry: "Chemical (Basic)",
      numberOfFirms: 29,
      beta: 1.01,
      costOfEquity: 0.0846,
      costOfDebt: 0.0529,
      wacc: 0.0622,
      taxRate: 0.0768,
      debtToCapital: 0.4984,
      grossMargin: 0.0931,
      ebitdaMargin: 0.1234,
      operatingMargin: 0.0267,
      netMargin: -0.0373,
      equityReturnStdDev: 0.4581,
      firmValueStdDev: 0.2866
    },
    {
      industry: "Chemical (Diversified)",
      numberOfFirms: 4,
      beta: 0.85,
      costOfEquity: 0.0774,
      costOfDebt: 0.0507,
      wacc: 0.0523,
      taxRate: 0,
      debtToCapital: 0.6378,
      grossMargin: 0.1532,
      ebitdaMargin: 0.0968,
      operatingMargin: 0.0329,
      netMargin: -0.0535,
      equityReturnStdDev: 0.3904,
      firmValueStdDev: 0.2097
    },
    {
      industry: "Chemical (Specialty)",
      numberOfFirms: 59,
      beta: 0.97,
      costOfEquity: 0.0828,
      costOfDebt: 0.0507,
      wacc: 0.0725,
      taxRate: 0.1368,
      debtToCapital: 0.2301,
      grossMargin: 0.3512,
      ebitdaMargin: 0.1801,
      operatingMargin: 0.1217,
      netMargin: 0.0291,
      equityReturnStdDev: 0.4231,
      firmValueStdDev: 0.3468
    },
    {
      industry: "Coal & Related Energy",
      numberOfFirms: 16,
      beta: 1.07,
      costOfEquity: 0.0873,
      costOfDebt: 0.0529,
      wacc: 0.0841,
      taxRate: 0.0313,
      debtToCapital: 0.0667,
      grossMargin: 0.1486,
      ebitdaMargin: 0.1304,
      operatingMargin: -0.0402,
      netMargin: -0.0213,
      equityReturnStdDev: 0.6431,
      firmValueStdDev: 0.609
    },
    {
      industry: "Computer Services",
      numberOfFirms: 64,
      beta: 1.09,
      costOfEquity: 0.088,
      costOfDebt: 0.0529,
      wacc: 0.0783,
      taxRate: 0.1053,
      debtToCapital: 0.2006,
      grossMargin: 0.2426,
      ebitdaMargin: 0.0898,
      operatingMargin: 0.0741,
      netMargin: 0.0445,
      equityReturnStdDev: 0.5343,
      firmValueStdDev: 0.45
    },
    {
      industry: "Computers/Peripherals",
      numberOfFirms: 36,
      beta: 1.35,
      costOfEquity: 0.0997,
      costOfDebt: 0.0529,
      wacc: 0.0971,
      taxRate: 0.0591,
      debtToCapital: 0.0442,
      grossMargin: 0.3836,
      ebitdaMargin: 0.2532,
      operatingMargin: 0.2248,
      netMargin: 0.1778,
      equityReturnStdDev: 0.5458,
      firmValueStdDev: 0.5265
    },
    {
      industry: "Construction Supplies",
      numberOfFirms: 40,
      beta: 1.15,
      costOfEquity: 0.0908,
      costOfDebt: 0.0507,
      wacc: 0.0829,
      taxRate: 0.1604,
      debtToCapital: 0.1498,
      grossMargin: 0.2552,
      ebitdaMargin: 0.1946,
      operatingMargin: 0.1523,
      netMargin: 0.1078,
      equityReturnStdDev: 0.3551,
      firmValueStdDev: 0.3131
    },
    {
      industry: "Diversified",
      numberOfFirms: 20,
      beta: 0.88,
      costOfEquity: 0.0788,
      costOfDebt: 0.0473,
      wacc: 0.073,
      taxRate: 0.0276,
      debtToCapital: 0.1346,
      grossMargin: 0.2581,
      ebitdaMargin: 0.3127,
      operatingMargin: 0.2273,
      netMargin: 0.1637,
      equityReturnStdDev: 0.2841,
      firmValueStdDev: 0.2539
    },
    {
      industry: "Drugs (Biotechnology)",
      numberOfFirms: 496,
      beta: 1.14,
      costOfEquity: 0.0901,
      costOfDebt: 0.0602,
      wacc: 0.0849,
      taxRate: 0.0108,
      debtToCapital: 0.1154,
      grossMargin: 0.6078,
      ebitdaMargin: 0.1538,
      operatingMargin: 0.0897,
      netMargin: -0.05,
      equityReturnStdDev: 0.7568,
      firmValueStdDev: 0.6876
    },
    {
      industry: "Drugs (Pharmaceutical)",
      numberOfFirms: 228,
      beta: 0.98,
      costOfEquity: 0.0833,
      costOfDebt: 0.0602,
      wacc: 0.0785,
      taxRate: 0.0299,
      debtToCapital: 0.1269,
      grossMargin: 0.7173,
      ebitdaMargin: 0.3359,
      operatingMargin: 0.2954,
      netMargin: 0.1854,
      equityReturnStdDev: 0.7664,
      firmValueStdDev: 0.6895
    },
    {
      industry: "Education",
      numberOfFirms: 32,
      beta: 0.78,
      costOfEquity: 0.0743,
      costOfDebt: 0.0529,
      wacc: 0.0675,
      taxRate: 0.1554,
      debtToCapital: 0.196,
      grossMargin: 0.4582,
      ebitdaMargin: 0.1657,
      operatingMargin: 0.1401,
      netMargin: 0.0879,
      equityReturnStdDev: 0.4724,
      firmValueStdDev: 0.3996
    },
    {
      industry: "Electrical Equipment",
      numberOfFirms: 112,
      beta: 1.25,
      costOfEquity: 0.0953,
      costOfDebt: 0.0602,
      wacc: 0.0899,
      taxRate: 0.0482,
      debtToCapital: 0.1072,
      grossMargin: 0.3182,
      ebitdaMargin: 0.1265,
      operatingMargin: 0.0953,
      netMargin: 94e-4,
      equityReturnStdDev: 0.7271,
      firmValueStdDev: 0.6653
    },
    {
      industry: "Electronics (Consumer & Office)",
      numberOfFirms: 8,
      beta: 0.87,
      costOfEquity: 0.0781,
      costOfDebt: 0.0602,
      wacc: 0.0763,
      taxRate: 0,
      debtToCapital: 0.0549,
      grossMargin: 0.3877,
      ebitdaMargin: -0.0265,
      operatingMargin: -0.0449,
      netMargin: -0.0942,
      equityReturnStdDev: 0.7018,
      firmValueStdDev: 0.6712
    },
    {
      industry: "Electronics (General)",
      numberOfFirms: 114,
      beta: 0.97,
      costOfEquity: 0.0828,
      costOfDebt: 0.0529,
      wacc: 0.0785,
      taxRate: 0.0804,
      debtToCapital: 0.0992,
      grossMargin: 0.2676,
      ebitdaMargin: 0.1236,
      operatingMargin: 0.1042,
      netMargin: 0.0647,
      equityReturnStdDev: 0.5184,
      firmValueStdDev: 0.4776
    },
    {
      industry: "Engineering/Construction",
      numberOfFirms: 48,
      beta: 1.21,
      costOfEquity: 0.0935,
      costOfDebt: 0.0529,
      wacc: 0.0869,
      taxRate: 0.1364,
      debtToCapital: 0.1229,
      grossMargin: 0.1546,
      ebitdaMargin: 0.0796,
      operatingMargin: 0.0649,
      netMargin: 0.0594,
      equityReturnStdDev: 0.4592,
      firmValueStdDev: 0.4145
    },
    {
      industry: "Entertainment",
      numberOfFirms: 92,
      beta: 0.83,
      costOfEquity: 0.0763,
      costOfDebt: 0.0529,
      wacc: 0.0713,
      taxRate: 0.033,
      debtToCapital: 0.1373,
      grossMargin: 0.4139,
      ebitdaMargin: 0.1777,
      operatingMargin: 0.106,
      netMargin: 0.0443,
      equityReturnStdDev: 0.4871,
      firmValueStdDev: 0.4342
    },
    {
      industry: "Environmental & Waste Services",
      numberOfFirms: 53,
      beta: 0.95,
      costOfEquity: 0.0817,
      costOfDebt: 0.0529,
      wacc: 0.0743,
      taxRate: 0.0427,
      debtToCapital: 0.1766,
      grossMargin: 0.363,
      ebitdaMargin: 0.2099,
      operatingMargin: 0.1461,
      netMargin: 0.0824,
      equityReturnStdDev: 0.5491,
      firmValueStdDev: 0.4727
    },
    {
      industry: "Farming/Agriculture",
      numberOfFirms: 35,
      beta: 1.13,
      costOfEquity: 0.0899,
      costOfDebt: 0.0529,
      wacc: 0.0727,
      taxRate: 0.0629,
      debtToCapital: 0.3414,
      grossMargin: 0.1309,
      ebitdaMargin: 0.0804,
      operatingMargin: 0.0545,
      netMargin: 0.0391,
      equityReturnStdDev: 0.5079,
      firmValueStdDev: 0.374
    },
    {
      industry: "Financial Svcs. (Non-bank & Insurance)",
      numberOfFirms: 176,
      beta: 0.97,
      costOfEquity: 0.0827,
      costOfDebt: 0.0507,
      wacc: 0.05,
      taxRate: 0.1206,
      debtToCapital: 0.7313,
      grossMargin: 0.692,
      ebitdaMargin: 0.2102,
      operatingMargin: 0.1848,
      netMargin: 0.2219,
      equityReturnStdDev: 0.4247,
      firmValueStdDev: 0.2065
    },
    {
      industry: "Food Processing",
      numberOfFirms: 78,
      beta: 0.61,
      costOfEquity: 0.0666,
      costOfDebt: 0.0507,
      wacc: 0.0579,
      taxRate: 0.1037,
      debtToCapital: 0.3043,
      grossMargin: 0.2323,
      ebitdaMargin: 0.1525,
      operatingMargin: 0.1063,
      netMargin: 0.0282,
      equityReturnStdDev: 0.4347,
      firmValueStdDev: 0.332
    },
    {
      industry: "Food Wholesalers",
      numberOfFirms: 13,
      beta: 0.87,
      costOfEquity: 0.0782,
      costOfDebt: 0.0507,
      wacc: 0.0653,
      taxRate: 0.0915,
      debtToCapital: 0.3196,
      grossMargin: 0.1544,
      ebitdaMargin: 0.0371,
      operatingMargin: 0.0261,
      netMargin: 0.0117,
      equityReturnStdDev: 0.3398,
      firmValueStdDev: 0.2557
    },
    {
      industry: "Furn/Home Furnishings",
      numberOfFirms: 27,
      beta: 0.82,
      costOfEquity: 0.0762,
      costOfDebt: 0.0529,
      wacc: 0.0653,
      taxRate: 0.1138,
      debtToCapital: 0.2974,
      grossMargin: 0.3028,
      ebitdaMargin: 0.0975,
      operatingMargin: 0.0659,
      netMargin: 0.011,
      equityReturnStdDev: 0.5151,
      firmValueStdDev: 0.3961
    },
    {
      industry: "Green & Renewable Energy",
      numberOfFirms: 15,
      beta: 0.86,
      costOfEquity: 0.0777,
      costOfDebt: 0.0602,
      wacc: 0.0604,
      taxRate: 0,
      debtToCapital: 0.5308,
      grossMargin: 0.5524,
      ebitdaMargin: 0.5845,
      operatingMargin: 0.1987,
      netMargin: -0.1083,
      equityReturnStdDev: 0.6514,
      firmValueStdDev: 0.3935
    },
    {
      industry: "Healthcare Products",
      numberOfFirms: 204,
      beta: 0.91,
      costOfEquity: 0.08,
      costOfDebt: 0.0529,
      wacc: 0.0754,
      taxRate: 0.0485,
      debtToCapital: 0.1134,
      grossMargin: 0.54,
      ebitdaMargin: 0.2034,
      operatingMargin: 0.1534,
      netMargin: 0.0961,
      equityReturnStdDev: 0.6179,
      firmValueStdDev: 0.5624
    },
    {
      industry: "Healthcare Support Services",
      numberOfFirms: 104,
      beta: 0.87,
      costOfEquity: 0.0784,
      costOfDebt: 0.0529,
      wacc: 0.0683,
      taxRate: 0.098,
      debtToCapital: 0.2616,
      grossMargin: 0.1208,
      ebitdaMargin: 0.0387,
      operatingMargin: 0.03,
      netMargin: 0.0125,
      equityReturnStdDev: 0.4724,
      firmValueStdDev: 0.376
    },
    {
      industry: "Heathcare Information and Technology",
      numberOfFirms: 115,
      beta: 1.11,
      costOfEquity: 0.0889,
      costOfDebt: 0.0529,
      wacc: 0.0822,
      taxRate: 0.0638,
      debtToCapital: 0.136,
      grossMargin: 0.4832,
      ebitdaMargin: 0.205,
      operatingMargin: 0.1471,
      netMargin: 0.0745,
      equityReturnStdDev: 0.6378,
      firmValueStdDev: 0.5692
    },
    {
      industry: "Homebuilding",
      numberOfFirms: 30,
      beta: 0.91,
      costOfEquity: 0.0801,
      costOfDebt: 0.0507,
      wacc: 0.0727,
      taxRate: 0.1699,
      debtToCapital: 0.1759,
      grossMargin: 0.227,
      ebitdaMargin: 0.1414,
      operatingMargin: 0.1257,
      netMargin: 0.0947,
      equityReturnStdDev: 0.3279,
      firmValueStdDev: 0.2825
    },
    {
      industry: "Hospitals/Healthcare Facilities",
      numberOfFirms: 31,
      beta: 0.8,
      costOfEquity: 0.0752,
      costOfDebt: 0.0529,
      wacc: 0.0619,
      taxRate: 0.1135,
      debtToCapital: 0.3747,
      grossMargin: 0.391,
      ebitdaMargin: 0.158,
      operatingMargin: 0.1336,
      netMargin: 0.063,
      equityReturnStdDev: 0.5646,
      firmValueStdDev: 0.4021
    },
    {
      industry: "Hotel/Gaming",
      numberOfFirms: 63,
      beta: 1.08,
      costOfEquity: 0.0877,
      costOfDebt: 0.0507,
      wacc: 0.0736,
      taxRate: 0.0831,
      debtToCapital: 0.2844,
      grossMargin: 0.6085,
      ebitdaMargin: 0.2445,
      operatingMargin: 0.1939,
      netMargin: 0.1038,
      equityReturnStdDev: 0.3965,
      firmValueStdDev: 0.3088
    },
    {
      industry: "Household Products",
      numberOfFirms: 110,
      beta: 0.82,
      costOfEquity: 0.0759,
      costOfDebt: 0.0529,
      wacc: 0.0703,
      taxRate: 0.065,
      debtToCapital: 0.1536,
      grossMargin: 0.5104,
      ebitdaMargin: 0.2234,
      operatingMargin: 0.1862,
      netMargin: 0.1168,
      equityReturnStdDev: 0.5546,
      firmValueStdDev: 0.4874
    },
    {
      industry: "Information Services",
      numberOfFirms: 15,
      beta: 0.92,
      costOfEquity: 0.0806,
      costOfDebt: 0.0507,
      wacc: 0.07,
      taxRate: 0.1816,
      debtToCapital: 0.2491,
      grossMargin: 0.3408,
      ebitdaMargin: 0.1728,
      operatingMargin: 0.1189,
      netMargin: 0.0653,
      equityReturnStdDev: 0.3238,
      firmValueStdDev: 0.2607
    },
    {
      industry: "Insurance (General)",
      numberOfFirms: 21,
      beta: 0.67,
      costOfEquity: 0.0695,
      costOfDebt: 0.0529,
      wacc: 0.0634,
      taxRate: 0.1277,
      debtToCapital: 0.204,
      grossMargin: 0.447,
      ebitdaMargin: 0.2357,
      operatingMargin: 0.2131,
      netMargin: 0.1237,
      equityReturnStdDev: 0.4607,
      firmValueStdDev: 0.3869
    },
    {
      industry: "Insurance (Life)",
      numberOfFirms: 20,
      beta: 0.64,
      costOfEquity: 0.0682,
      costOfDebt: 0.0507,
      wacc: 0.056,
      taxRate: 0.1519,
      debtToCapital: 0.4042,
      grossMargin: 0.2999,
      ebitdaMargin: 0.115,
      operatingMargin: 0.1061,
      netMargin: 0.078,
      equityReturnStdDev: 0.3515,
      firmValueStdDev: 0.2429
    },
    {
      industry: "Insurance (Prop/Cas.)",
      numberOfFirms: 57,
      beta: 0.48,
      costOfEquity: 0.0611,
      costOfDebt: 0.0473,
      wacc: 0.0578,
      taxRate: 0.1837,
      debtToCapital: 0.1291,
      grossMargin: 0.3019,
      ebitdaMargin: 0.1473,
      operatingMargin: 0.1525,
      netMargin: 0.1113,
      equityReturnStdDev: 0.287,
      firmValueStdDev: 0.2576
    },
    {
      industry: "Investments & Asset Management",
      numberOfFirms: 283,
      beta: 0.66,
      costOfEquity: 0.0689,
      costOfDebt: 0.0507,
      wacc: 0.0613,
      taxRate: 0.0353,
      debtToCapital: 0.2464,
      grossMargin: 0.6977,
      ebitdaMargin: 0.1165,
      operatingMargin: 0.255,
      netMargin: 0.1836,
      equityReturnStdDev: 0.3004,
      firmValueStdDev: 0.2426
    },
    {
      industry: "Machinery",
      numberOfFirms: 105,
      beta: 0.96,
      costOfEquity: 0.0825,
      costOfDebt: 0.0529,
      wacc: 0.077,
      taxRate: 0.1337,
      debtToCapital: 0.1281,
      grossMargin: 0.3747,
      ebitdaMargin: 0.1962,
      operatingMargin: 0.1586,
      netMargin: 0.1058,
      equityReturnStdDev: 0.4503,
      firmValueStdDev: 0.4047
    },
    {
      industry: "Metals & Mining",
      numberOfFirms: 73,
      beta: 1.04,
      costOfEquity: 0.086,
      costOfDebt: 0.0602,
      wacc: 0.082,
      taxRate: 0.0252,
      debtToCapital: 0.099,
      grossMargin: 0.3468,
      ebitdaMargin: 0.2936,
      operatingMargin: 0.2385,
      netMargin: 0.1052,
      equityReturnStdDev: 0.7756,
      firmValueStdDev: 0.7147
    },
    {
      industry: "Office Equipment & Services",
      numberOfFirms: 14,
      beta: 1.33,
      costOfEquity: 0.099,
      costOfDebt: 0.0507,
      wacc: 0.0792,
      taxRate: 0.123,
      debtToCapital: 0.3248,
      grossMargin: 0.4143,
      ebitdaMargin: 0.1433,
      operatingMargin: 0.1073,
      netMargin: 0.0438,
      equityReturnStdDev: 0.3961,
      firmValueStdDev: 0.2965
    },
    {
      industry: "Oil/Gas (Integrated)",
      numberOfFirms: 4,
      beta: 0.3,
      costOfEquity: 0.0529,
      costOfDebt: 0.0473,
      wacc: 0.0507,
      taxRate: 0.2824,
      debtToCapital: 0.1216,
      grossMargin: 0.3608,
      ebitdaMargin: 0.2167,
      operatingMargin: 0.1125,
      netMargin: 0.083,
      equityReturnStdDev: 0.2027,
      firmValueStdDev: 0.1832
    },
    {
      industry: "Oil/Gas (Production and Exploration)",
      numberOfFirms: 142,
      beta: 0.72,
      costOfEquity: 0.0717,
      costOfDebt: 0.0507,
      wacc: 0.0625,
      taxRate: 0.0666,
      debtToCapital: 0.2732,
      grossMargin: 0.5719,
      ebitdaMargin: 0.4321,
      operatingMargin: 0.2542,
      netMargin: 0.1463,
      equityReturnStdDev: 0.4222,
      firmValueStdDev: 0.3323
    },
    {
      industry: "Oil/Gas Distribution",
      numberOfFirms: 23,
      beta: 0.67,
      costOfEquity: 0.0693,
      costOfDebt: 0.0507,
      wacc: 0.0578,
      taxRate: 0.0917,
      debtToCapital: 0.3692,
      grossMargin: 0.4337,
      ebitdaMargin: 0.3274,
      operatingMargin: 0.2578,
      netMargin: 0.1335,
      equityReturnStdDev: 0.4224,
      firmValueStdDev: 0.3025
    },
    {
      industry: "Oilfield Svcs/Equip.",
      numberOfFirms: 97,
      beta: 0.95,
      costOfEquity: 0.0819,
      costOfDebt: 0.0529,
      wacc: 0.0704,
      taxRate: 0.0875,
      debtToCapital: 0.272,
      grossMargin: 0.1109,
      ebitdaMargin: 0.0776,
      operatingMargin: 0.0465,
      netMargin: 0.0234,
      equityReturnStdDev: 0.4832,
      firmValueStdDev: 0.3808
    },
    {
      industry: "Packaging & Container",
      numberOfFirms: 19,
      beta: 1.02,
      costOfEquity: 0.0851,
      costOfDebt: 0.0473,
      wacc: 0.0675,
      taxRate: 0.1557,
      debtToCapital: 0.3553,
      grossMargin: 0.2427,
      ebitdaMargin: 0.1436,
      operatingMargin: 0.0958,
      netMargin: 0.0448,
      equityReturnStdDev: 0.2545,
      firmValueStdDev: 0.1848
    },
    {
      industry: "Paper/Forest Products",
      numberOfFirms: 6,
      beta: 0.96,
      costOfEquity: 0.0822,
      costOfDebt: 0.0529,
      wacc: 0.0693,
      taxRate: 0.086,
      debtToCapital: 0.304,
      grossMargin: 0.1714,
      ebitdaMargin: 0.1465,
      operatingMargin: 0.0634,
      netMargin: 0.0344,
      equityReturnStdDev: 0.5694,
      firmValueStdDev: 0.4351
    },
    {
      industry: "Power",
      numberOfFirms: 46,
      beta: 0.48,
      costOfEquity: 0.061,
      costOfDebt: 0.0473,
      wacc: 0.0501,
      taxRate: 0.1275,
      debtToCapital: 0.4258,
      grossMargin: 0.4357,
      ebitdaMargin: 0.3533,
      operatingMargin: 0.2147,
      netMargin: 0.1273,
      equityReturnStdDev: 0.2538,
      firmValueStdDev: 0.1715
    },
    {
      industry: "Precious Metals",
      numberOfFirms: 56,
      beta: 0.84,
      costOfEquity: 0.0768,
      costOfDebt: 0.0602,
      wacc: 0.0747,
      taxRate: 0.0597,
      debtToCapital: 0.0679,
      grossMargin: 0.5502,
      ebitdaMargin: 0.3462,
      operatingMargin: 0.4039,
      netMargin: 0.2859,
      equityReturnStdDev: 0.6995,
      firmValueStdDev: 0.6617
    },
    {
      industry: "Publishing & Newspapers",
      numberOfFirms: 19,
      beta: 0.56,
      costOfEquity: 0.0646,
      costOfDebt: 0.0507,
      wacc: 0.0595,
      taxRate: 0.1021,
      debtToCapital: 0.1932,
      grossMargin: 0.5044,
      ebitdaMargin: 0.1318,
      operatingMargin: 0.0998,
      netMargin: 0.0819,
      equityReturnStdDev: 0.3593,
      firmValueStdDev: 0.3047
    },
    {
      industry: "R.E.I.T.",
      numberOfFirms: 190,
      beta: 0.64,
      costOfEquity: 0.0681,
      costOfDebt: 0.0473,
      wacc: 0.0532,
      taxRate: 0.0158,
      debtToCapital: 0.4579,
      grossMargin: 0.5808,
      ebitdaMargin: 0.4379,
      operatingMargin: 0.2464,
      netMargin: 0.1323,
      equityReturnStdDev: 0.2637,
      firmValueStdDev: 0.1723
    },
    {
      industry: "Real Estate (Development)",
      numberOfFirms: 14,
      beta: 0.84,
      costOfEquity: 0.0771,
      costOfDebt: 0.0529,
      wacc: 0.0582,
      taxRate: 0.0491,
      debtToCapital: 0.5045,
      grossMargin: 0.3527,
      ebitdaMargin: 0.2495,
      operatingMargin: 0.2153,
      netMargin: 0.0701,
      equityReturnStdDev: 0.521,
      firmValueStdDev: 0.3238
    },
    {
      industry: "Real Estate (General/Diversified)",
      numberOfFirms: 12,
      beta: 0.81,
      costOfEquity: 0.0756,
      costOfDebt: 0.0507,
      wacc: 0.0625,
      taxRate: 0.0465,
      debtToCapital: 0.3488,
      grossMargin: 0.5123,
      ebitdaMargin: 0.2719,
      operatingMargin: 0.2145,
      netMargin: 0.2377,
      equityReturnStdDev: 0.3121,
      firmValueStdDev: 0.2281
    },
    {
      industry: "Real Estate (Operations & Services)",
      numberOfFirms: 54,
      beta: 0.97,
      costOfEquity: 0.0826,
      costOfDebt: 0.0529,
      wacc: 0.0741,
      taxRate: 0.087,
      debtToCapital: 0.1977,
      grossMargin: 0.3221,
      ebitdaMargin: 0.0396,
      operatingMargin: 0.0285,
      netMargin: 0.0119,
      equityReturnStdDev: 0.5056,
      firmValueStdDev: 0.427
    },
    {
      industry: "Recreation",
      numberOfFirms: 49,
      beta: 1.02,
      costOfEquity: 0.0851,
      costOfDebt: 0.0529,
      wacc: 0.0676,
      taxRate: 0.1145,
      debtToCapital: 0.3865,
      grossMargin: 0.3979,
      ebitdaMargin: 0.1664,
      operatingMargin: 0.0969,
      netMargin: -0.0472,
      equityReturnStdDev: 0.4831,
      firmValueStdDev: 0.3399
    },
    {
      industry: "Reinsurance",
      numberOfFirms: 1,
      beta: 0.58,
      costOfEquity: 0.0654,
      costOfDebt: 0.0473,
      wacc: 0.0564,
      taxRate: 0.3036,
      debtToCapital: 0.303,
      grossMargin: 0.1321,
      ebitdaMargin: 0.0596,
      operatingMargin: 0.0721,
      netMargin: 0.0389,
      equityReturnStdDev: 0.1921,
      firmValueStdDev: 0.1469
    },
    {
      industry: "Restaurant/Dining",
      numberOfFirms: 64,
      beta: 0.92,
      costOfEquity: 0.0807,
      costOfDebt: 0.0507,
      wacc: 0.0716,
      taxRate: 0.0992,
      debtToCapital: 0.214,
      grossMargin: 0.3224,
      ebitdaMargin: 0.1947,
      operatingMargin: 0.1579,
      netMargin: 0.0937,
      equityReturnStdDev: 0.4115,
      firmValueStdDev: 0.3424
    },
    {
      industry: "Retail (Automotive)",
      numberOfFirms: 34,
      beta: 0.94,
      costOfEquity: 0.0812,
      costOfDebt: 0.0507,
      wacc: 0.0678,
      taxRate: 0.1077,
      debtToCapital: 0.312,
      grossMargin: 0.2196,
      ebitdaMargin: 0.0724,
      operatingMargin: 0.0624,
      netMargin: 0.0336,
      equityReturnStdDev: 0.4458,
      firmValueStdDev: 0.338
    },
    {
      industry: "Retail (Building Supply)",
      numberOfFirms: 14,
      beta: 1.54,
      costOfEquity: 0.108,
      costOfDebt: 0.0529,
      wacc: 0.0951,
      taxRate: 0.1184,
      debtToCapital: 0.1889,
      grossMargin: 0.3422,
      ebitdaMargin: 0.1421,
      operatingMargin: 0.1194,
      netMargin: 0.0784,
      equityReturnStdDev: 0.4588,
      firmValueStdDev: 0.3907
    },
    {
      industry: "Retail (Distributors)",
      numberOfFirms: 62,
      beta: 0.95,
      costOfEquity: 0.0818,
      costOfDebt: 0.0507,
      wacc: 0.0722,
      taxRate: 0.1459,
      debtToCapital: 0.2202,
      grossMargin: 0.3057,
      ebitdaMargin: 0.1137,
      operatingMargin: 0.101,
      netMargin: 0.0605,
      equityReturnStdDev: 0.3929,
      firmValueStdDev: 0.3251
    },
    {
      industry: "Retail (General)",
      numberOfFirms: 23,
      beta: 0.81,
      costOfEquity: 0.0754,
      costOfDebt: 0.0507,
      wacc: 0.0727,
      taxRate: 0.191,
      debtToCapital: 0.0736,
      grossMargin: 0.3318,
      ebitdaMargin: 0.1011,
      operatingMargin: 0.068,
      netMargin: 0.0561,
      equityReturnStdDev: 0.4334,
      firmValueStdDev: 0.4081
    },
    {
      industry: "Retail (Grocery and Food)",
      numberOfFirms: 15,
      beta: 1.12,
      costOfEquity: 0.0894,
      costOfDebt: 0.0529,
      wacc: 0.0724,
      taxRate: 0.1222,
      debtToCapital: 0.3419,
      grossMargin: 0.2631,
      ebitdaMargin: 0.054,
      operatingMargin: 0.0229,
      netMargin: 0.0132,
      equityReturnStdDev: 0.4942,
      firmValueStdDev: 0.3638
    },
    {
      industry: "Retail (REITs)",
      numberOfFirms: 26,
      beta: 0.62,
      costOfEquity: 0.0672,
      costOfDebt: 0.0473,
      wacc: 0.0557,
      taxRate: 0.016,
      debtToCapital: 0.3607,
      grossMargin: 0.7861,
      ebitdaMargin: 0.6717,
      operatingMargin: 0.4025,
      netMargin: 0.23,
      equityReturnStdDev: 0.1877,
      firmValueStdDev: 0.1356
    },
    {
      industry: "Retail (Special Lines)",
      numberOfFirms: 94,
      beta: 1.09,
      costOfEquity: 0.0881,
      costOfDebt: 0.0529,
      wacc: 0.0801,
      taxRate: 0.1007,
      debtToCapital: 0.165,
      grossMargin: 0.353,
      ebitdaMargin: 0.0985,
      operatingMargin: 0.0773,
      netMargin: 0.0519,
      equityReturnStdDev: 0.5325,
      firmValueStdDev: 0.4632
    },
    {
      industry: "Rubber& Tires",
      numberOfFirms: 3,
      beta: 0.53,
      costOfEquity: 0.0631,
      costOfDebt: 0.0529,
      wacc: 0.0448,
      taxRate: 0,
      debtToCapital: 0.7819,
      grossMargin: 0.1799,
      ebitdaMargin: 0.0873,
      operatingMargin: 0.0224,
      netMargin: -0.0949,
      equityReturnStdDev: 0.5077,
      firmValueStdDev: 0.2346
    },
    {
      industry: "Semiconductor",
      numberOfFirms: 66,
      beta: 1.52,
      costOfEquity: 0.1072,
      costOfDebt: 0.0529,
      wacc: 0.1055,
      taxRate: 0.0511,
      debtToCapital: 0.0253,
      grossMargin: 0.5897,
      ebitdaMargin: 0.3677,
      operatingMargin: 0.3533,
      netMargin: 0.3045,
      equityReturnStdDev: 0.5583,
      firmValueStdDev: 0.547
    },
    {
      industry: "Semiconductor Equip",
      numberOfFirms: 31,
      beta: 1.4,
      costOfEquity: 0.1018,
      costOfDebt: 0.0529,
      wacc: 0.0989,
      taxRate: 0.0996,
      debtToCapital: 0.0464,
      grossMargin: 0.4632,
      ebitdaMargin: 0.2906,
      operatingMargin: 0.2617,
      netMargin: 0.2132,
      equityReturnStdDev: 0.5008,
      firmValueStdDev: 0.4823
    },
    {
      industry: "Shipbuilding & Marine",
      numberOfFirms: 8,
      beta: 0.75,
      costOfEquity: 0.0731,
      costOfDebt: 0.0529,
      wacc: 0.0669,
      taxRate: 0.0526,
      debtToCapital: 0.184,
      grossMargin: 0.2708,
      ebitdaMargin: 0.2041,
      operatingMargin: 0.126,
      netMargin: 0.0948,
      equityReturnStdDev: 0.5009,
      firmValueStdDev: 0.4283
    },
    {
      industry: "Shoe",
      numberOfFirms: 11,
      beta: 1.02,
      costOfEquity: 0.0849,
      costOfDebt: 0.0529,
      wacc: 0.0801,
      taxRate: 0.1186,
      debtToCapital: 0.1067,
      grossMargin: 0.4388,
      ebitdaMargin: 0.1187,
      operatingMargin: 0.0903,
      netMargin: 0.0627,
      equityReturnStdDev: 0.5008,
      firmValueStdDev: 0.4585
    },
    {
      industry: "Software (Entertainment)",
      numberOfFirms: 77,
      beta: 1.03,
      costOfEquity: 0.0854,
      costOfDebt: 0.0529,
      wacc: 0.0844,
      taxRate: 0.0529,
      debtToCapital: 0.02,
      grossMargin: 0.6645,
      ebitdaMargin: 0.349,
      operatingMargin: 0.3385,
      netMargin: 0.2993,
      equityReturnStdDev: 0.5706,
      firmValueStdDev: 0.5615
    },
    {
      industry: "Software (Internet)",
      numberOfFirms: 29,
      beta: 1.69,
      costOfEquity: 0.1148,
      costOfDebt: 0.0529,
      wacc: 0.1066,
      taxRate: 0.0305,
      debtToCapital: 0.1095,
      grossMargin: 0.6258,
      ebitdaMargin: 0.0952,
      operatingMargin: 0.0369,
      netMargin: -93e-4,
      equityReturnStdDev: 0.5261,
      firmValueStdDev: 0.4804
    },
    {
      industry: "Software (System & Application)",
      numberOfFirms: 309,
      beta: 1.28,
      costOfEquity: 0.0964,
      costOfDebt: 0.0529,
      wacc: 0.0934,
      taxRate: 0.0551,
      debtToCapital: 0.0528,
      grossMargin: 0.7172,
      ebitdaMargin: 0.3593,
      operatingMargin: 0.3298,
      netMargin: 0.2549,
      equityReturnStdDev: 0.5679,
      firmValueStdDev: 0.544
    },
    {
      industry: "Steel",
      numberOfFirms: 19,
      beta: 1.06,
      costOfEquity: 0.0869,
      costOfDebt: 0.0507,
      wacc: 0.0776,
      taxRate: 0.0928,
      debtToCapital: 0.1904,
      grossMargin: 0.1225,
      ebitdaMargin: 0.1058,
      operatingMargin: 0.041,
      netMargin: 0.0193,
      equityReturnStdDev: 0.3851,
      firmValueStdDev: 0.3274
    },
    {
      industry: "Telecom (Wireless)",
      numberOfFirms: 12,
      beta: 0.54,
      costOfEquity: 0.0635,
      costOfDebt: 0.0507,
      wacc: 0.0548,
      taxRate: 0.0402,
      debtToCapital: 0.3419,
      grossMargin: 0.6298,
      ebitdaMargin: 0.3457,
      operatingMargin: 0.2098,
      netMargin: 0.1224,
      equityReturnStdDev: 0.4018,
      firmValueStdDev: 0.2958
    },
    {
      industry: "Telecom. Equipment",
      numberOfFirms: 57,
      beta: 0.92,
      costOfEquity: 0.0807,
      costOfDebt: 0.0529,
      wacc: 0.0772,
      taxRate: 0.0706,
      debtToCapital: 0.0844,
      grossMargin: 0.5814,
      ebitdaMargin: 0.2395,
      operatingMargin: 0.207,
      netMargin: 0.1609,
      equityReturnStdDev: 0.5526,
      firmValueStdDev: 0.5156
    },
    {
      industry: "Telecom. Services",
      numberOfFirms: 39,
      beta: 0.63,
      costOfEquity: 0.0675,
      costOfDebt: 0.0529,
      wacc: 0.0539,
      taxRate: 0.034,
      debtToCapital: 0.49,
      grossMargin: 0.5882,
      ebitdaMargin: 0.347,
      operatingMargin: 0.2047,
      netMargin: 0.142,
      equityReturnStdDev: 0.6029,
      firmValueStdDev: 0.3806
    },
    {
      industry: "Tobacco",
      numberOfFirms: 10,
      beta: 0.79,
      costOfEquity: 0.0749,
      costOfDebt: 0.0602,
      wacc: 0.0694,
      taxRate: 0.1477,
      debtToCapital: 0.1868,
      grossMargin: 0.6431,
      ebitdaMargin: 0.4222,
      operatingMargin: 0.4354,
      netMargin: 0.2665,
      equityReturnStdDev: 0.6596,
      firmValueStdDev: 0.5626
    },
    {
      industry: "Transportation",
      numberOfFirms: 19,
      beta: 0.86,
      costOfEquity: 0.0779,
      costOfDebt: 0.0507,
      wacc: 0.0672,
      taxRate: 0.0854,
      debtToCapital: 0.2671,
      grossMargin: 0.241,
      ebitdaMargin: 0.0983,
      operatingMargin: 0.0757,
      netMargin: 0.0823,
      equityReturnStdDev: 0.3813,
      firmValueStdDev: 0.3019
    },
    {
      industry: "Transportation (Railroads)",
      numberOfFirms: 4,
      beta: 0.98,
      costOfEquity: 0.083,
      costOfDebt: 0.0473,
      wacc: 0.0727,
      taxRate: 0.1698,
      debtToCapital: 0.2175,
      grossMargin: 0.5096,
      ebitdaMargin: 0.4919,
      operatingMargin: 0.3741,
      netMargin: 0.2473,
      equityReturnStdDev: 0.239,
      firmValueStdDev: 0.1982
    },
    {
      industry: "Trucking",
      numberOfFirms: 26,
      beta: 1.01,
      costOfEquity: 0.0846,
      costOfDebt: 0.0507,
      wacc: 0.0752,
      taxRate: 0.126,
      debtToCapital: 0.2015,
      grossMargin: 0.2119,
      ebitdaMargin: 0.1558,
      operatingMargin: 0.0689,
      netMargin: 0.0379,
      equityReturnStdDev: 0.3529,
      firmValueStdDev: 0.297
    },
    {
      industry: "Utility (General)",
      numberOfFirms: 14,
      beta: 0.24,
      costOfEquity: 0.0502,
      costOfDebt: 0.0473,
      wacc: 0.0436,
      taxRate: 0.1277,
      debtToCapital: 0.449,
      grossMargin: 0.4418,
      ebitdaMargin: 0.3492,
      operatingMargin: 0.2349,
      netMargin: 0.1418,
      equityReturnStdDev: 0.1496,
      firmValueStdDev: 0.0987
    },
    {
      industry: "Utility (Water)",
      numberOfFirms: 14,
      beta: 0.41,
      costOfEquity: 0.0579,
      costOfDebt: 0.0473,
      wacc: 0.0493,
      taxRate: 0.1119,
      debtToCapital: 0.3841,
      grossMargin: 0.5897,
      ebitdaMargin: 0.4573,
      operatingMargin: 0.3372,
      netMargin: 0.2116,
      equityReturnStdDev: 0.296,
      firmValueStdDev: 0.2088
    }
  ]
};

// src/engine/damodaran.ts
var DAMODARAN_SNAPSHOT = damodaran_jan_2026_default;
function findDamodaranIndustry(query) {
  const q = query.trim().toLowerCase();
  if (!q) return void 0;
  const exact = DAMODARAN_SNAPSHOT.industries.find(
    (i) => i.industry.toLowerCase() === q
  );
  if (exact) return exact;
  return DAMODARAN_SNAPSHOT.industries.find(
    (i) => i.industry.toLowerCase().includes(q)
  );
}
function buildDamodaranDefaults(industryQuery) {
  const rec = findDamodaranIndustry(industryQuery) ?? findDamodaranIndustry("Software (System & Application)") ?? DAMODARAN_SNAPSHOT.industries[0];
  const wacc = rec.wacc ?? 0.085;
  const ebitdaMargin = rec.ebitdaMargin !== null && rec.ebitdaMargin > 0.02 ? rec.ebitdaMargin : 0.22;
  const operatingMargin = rec.operatingMargin !== null && rec.operatingMargin > 0.01 ? rec.operatingMargin : Math.max(0.08, ebitdaMargin * 0.78);
  const taxRate = rec.taxRate !== null && rec.taxRate >= 0.05 && rec.taxRate <= 0.35 ? rec.taxRate : 0.21;
  const costOfDebt = rec.costOfDebt ?? 0.055;
  const firmStd = rec.firmValueStdDev ?? 0.4;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const waccStdDev = Number(clamp(4e-3 + firmStd * 0.01, 6e-3, 0.0125).toFixed(4));
  const ebitdaMarginStdDev = Number(
    clamp(firmStd * 0.055, 0.015, 0.045).toFixed(4)
  );
  const revenueCagrStdDev = Number(
    clamp(firmStd * 0.07, 0.02, 0.055).toFixed(4)
  );
  const firmCountText = rec.numberOfFirms ? `${rec.numberOfFirms} firms` : "US sample";
  return {
    industry: rec.industry,
    wacc,
    waccStdDev,
    ebitdaMargin,
    ebitdaMarginStdDev,
    operatingMargin,
    taxRate,
    costOfDebt,
    firmValueStdDev: firmStd,
    revenueCagrStdDev,
    citationWacc: `Damodaran Jan 2026 wacc.html (${rec.industry}, ${firmCountText})`,
    citationMargin: `Damodaran Jan 2026 margin.html (${rec.industry}, ${firmCountText})`,
    citationVolatility: `Damodaran Jan 2026 optvar.html (${rec.industry}, firm std dev ${(firmStd * 100).toFixed(1)}%)`
  };
}

// src/engine/valuation.ts
function compileValuationLayout(graph) {
  const indexOf = (key) => graph.nodes.findIndex((n) => n.key === key);
  return {
    revCagrIdx: indexOf("rev_cagr"),
    ebitdaMarginIdx: indexOf("ebitda_margin"),
    fcfConversionIdx: indexOf("fcf_conversion"),
    waccIdx: indexOf("wacc"),
    termGrowthIdx: indexOf("term_growth"),
    fxRateIdx: indexOf("fx_rate"),
    customerRetentionIdx: indexOf("customer_retention"),
    exitMultipleIdx: indexOf("exit_multiple"),
    interestRateIdx: indexOf("interest_rate"),
    synergyRealizationIdx: indexOf("synergy_realization")
  };
}
function readVal(values, idx, fallback) {
  return idx >= 0 ? values[idx] : fallback;
}
function evaluateValuation(model, layout, values, computeIrrAndEps = false) {
  const years = Math.max(1, Math.min(15, Math.round(model.forecastYears || 5)));
  const revCagr = readVal(values, layout.revCagrIdx, 0.08);
  const ebitdaMargin = Math.max(
    0.01,
    readVal(values, layout.ebitdaMarginIdx, 0.25)
  );
  const fxRate = Math.max(
    1e-4,
    readVal(values, layout.fxRateIdx, model.baseFxRate || 1)
  );
  const fxFactor = (model.baseFxRate || 1) / fxRate;
  const customerRetention = Math.max(
    0.2,
    readVal(values, layout.customerRetentionIdx, 1)
  );
  if (model.type === "ma_acquirer") {
    const equityPurchasePriceM = model.equityPurchasePriceM ?? Math.max(1, model.currentPrice * Math.max(1, model.sharesOutstandingM));
    const netDebtAssumedM = model.netDebtAssumedM ?? model.netDebtM ?? 0;
    const transactionFeesM = model.transactionFeesM ?? 0;
    const totalPricePaidM = Math.max(
      1,
      equityPurchasePriceM + netDebtAssumedM + transactionFeesM
    );
    const wacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.085));
    const hurdleRiskPremium = model.hurdleRiskPremium ?? 0;
    const hurdleRate = Math.max(0.03, wacc + hurdleRiskPremium);
    const termGrowth2 = Math.min(
      hurdleRate - 0.015,
      readVal(values, layout.termGrowthIdx, 0.025)
    );
    const spread2 = Math.max(0.015, hurdleRate - termGrowth2);
    const taxRate = Math.max(0, Math.min(0.45, model.taxRate ?? 0.21));
    const daPct = Math.max(0, model.daPctOfRevenue ?? 0.04);
    const capexPct = Math.max(0, model.capexPctOfRevenue ?? 0.04);
    const nwcPct = model.nwcPctOfDeltaRevenue ?? 0;
    const hasFcfConv = layout.fcfConversionIdx >= 0;
    const fcfConversion2 = hasFcfConv ? Math.max(0.05, readVal(values, layout.fcfConversionIdx, 0.65)) : 0;
    const runRateCostSynM = model.runRateCostSynergiesM ?? 0;
    const runRateRevSynM = model.runRateRevenueSynergiesM ?? 0;
    const synergyRealization = Math.max(
      0,
      readVal(values, layout.synergyRealizationIdx, 1)
    );
    const phaseIn = model.synergyPhaseIn && model.synergyPhaseIn.length > 0 ? model.synergyPhaseIn : [0.25, 0.6, 0.9, 1, 1];
    const costToAchieveM = Math.max(0, model.costToAchieveM ?? 0);
    let rev2 = model.baseRevenueM * customerRetention;
    let pvStandaloneFcf = 0;
    let pvSynergyFcf = 0;
    let lastStandaloneFcf = 0;
    let lastSteadySynFcf = 0;
    let lastEbitda = 0;
    let lastGrossSynEbitda = 0;
    let discountFactor2 = 1;
    const invStep = 1 / (1 + hurdleRate);
    let y1Ebit = 0;
    let y1Syn = 0;
    let y1Cta = 0;
    let y2Ebit = 0;
    let y2Syn = 0;
    let y2Cta = 0;
    let y3Nopat = 0;
    const y3Target = Math.min(3, years);
    const cfSchedule = computeIrrAndEps ? new Array(years + 1) : null;
    if (cfSchedule) cfSchedule[0] = -totalPricePaidM;
    for (let t = 1; t <= years; t++) {
      const prevRev = rev2;
      rev2 = rev2 * (1 + revCagr);
      const ebitda = rev2 * ebitdaMargin;
      const da = rev2 * daPct;
      const ebit = ebitda - da;
      const standaloneFcf = hasFcfConv ? ebitda * fcfConversion2 : ebit * (1 - taxRate) + da - rev2 * capexPct - Math.max(0, rev2 - prevRev) * nwcPct;
      const p = phaseIn[Math.min(t - 1, phaseIn.length - 1)] ?? 1;
      const grossSynEbitda = (runRateCostSynM + runRateRevSynM * ebitdaMargin) * p * synergyRealization;
      const ctaThisYear = t === 1 ? costToAchieveM * 0.6 : t === 2 ? costToAchieveM * 0.4 : 0;
      const netSynFcf = (grossSynEbitda - ctaThisYear) * (1 - taxRate);
      discountFactor2 *= invStep;
      pvStandaloneFcf += standaloneFcf * fxFactor * discountFactor2;
      pvSynergyFcf += netSynFcf * fxFactor * discountFactor2;
      if (t === 1) {
        y1Ebit = ebit * fxFactor;
        y1Syn = grossSynEbitda * fxFactor;
        y1Cta = ctaThisYear * fxFactor;
      }
      if (t === 2) {
        y2Ebit = ebit * fxFactor;
        y2Syn = grossSynEbitda * fxFactor;
        y2Cta = ctaThisYear * fxFactor;
      }
      if (t === y3Target) {
        y3Nopat = (ebit + grossSynEbitda) * (1 - taxRate) * fxFactor;
      }
      if (cfSchedule) {
        cfSchedule[t] = (standaloneFcf + netSynFcf) * fxFactor;
      }
      lastStandaloneFcf = standaloneFcf;
      lastSteadySynFcf = grossSynEbitda * (1 - taxRate);
      lastEbitda = ebitda;
      lastGrossSynEbitda = grossSynEbitda;
    }
    let tvStandalone = 0;
    let tvSynergy = 0;
    if (layout.exitMultipleIdx >= 0) {
      const exitMultiple = Math.max(
        1,
        readVal(values, layout.exitMultipleIdx, 10)
      );
      tvStandalone = lastEbitda * exitMultiple * fxFactor;
      tvSynergy = lastGrossSynEbitda * exitMultiple * fxFactor;
    } else {
      tvStandalone = lastStandaloneFcf * (1 + termGrowth2) / spread2 * fxFactor;
      tvSynergy = lastSteadySynFcf * (1 + termGrowth2) / spread2 * fxFactor;
    }
    const standaloneValueM = pvStandaloneFcf + tvStandalone * discountFactor2;
    const pvSynergiesM = pvSynergyFcf + tvSynergy * discountFactor2;
    const totalValueM = standaloneValueM + pvSynergiesM;
    const npvToAcquirerM = totalValueM - totalPricePaidM;
    const npvPctOfPrice = npvToAcquirerM / totalPricePaidM * 100;
    let dealIrr = null;
    let epsAccretionY1Pct = null;
    let epsAccretionY2Pct = null;
    if (cfSchedule) {
      cfSchedule[years] += tvStandalone + tvSynergy;
      dealIrr = solveIrr(cfSchedule, hurdleRate);
    }
    if (computeIrrAndEps && model.acquirerStandaloneEps && model.acquirerSharesM) {
      const acqTax = model.acquirerTaxRate ?? taxRate;
      const finDebt = model.financingDebtM ?? 0;
      const finRate = model.financingInterestRate ?? 0.055;
      const newShares = model.newSharesIssuedM ?? 0;
      epsAccretionY1Pct = computeEpsAccretionPct({
        acquirerStandaloneEps: model.acquirerStandaloneEps,
        acquirerSharesM: model.acquirerSharesM,
        newSharesIssuedM: newShares,
        financingDebtM: finDebt,
        financingInterestRate: finRate,
        acquirerTaxRate: acqTax,
        targetEbitM: y1Ebit,
        realizedSynergiesM: y1Syn,
        costToAchieveM: y1Cta
      });
      epsAccretionY2Pct = computeEpsAccretionPct({
        acquirerStandaloneEps: model.acquirerStandaloneEps,
        acquirerSharesM: model.acquirerSharesM,
        newSharesIssuedM: newShares,
        financingDebtM: finDebt,
        financingInterestRate: finRate,
        acquirerTaxRate: acqTax,
        targetEbitM: y2Ebit,
        realizedSynergiesM: y2Syn,
        costToAchieveM: y2Cta
      });
    }
    const year3Roic = y3Nopat / totalPricePaidM;
    const targetPrice2 = totalValueM;
    return {
      targetPrice: targetPrice2,
      upsidePct: npvPctOfPrice,
      totalPricePaidM,
      standaloneValueM,
      pvSynergiesM,
      npvToAcquirerM,
      dealIrr,
      year3Roic,
      wacc,
      hurdleRate,
      epsAccretionY1Pct,
      epsAccretionY2Pct
    };
  }
  if (model.type === "ev_ebitda_fx") {
    const exitMultiple = Math.max(
      1,
      readVal(values, layout.exitMultipleIdx, 10)
    );
    const hasWacc = layout.waccIdx >= 0;
    const wacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.1));
    const fwdRevenue = model.baseRevenueM * customerRetention * Math.pow(1 + revCagr, years);
    const fwdEbitda = fwdRevenue * ebitdaMargin;
    const exitEv = fwdEbitda * exitMultiple * fxFactor;
    const discountPow = hasWacc ? Math.max(0, years - 1) : 0;
    const pvEv = discountPow > 0 ? exitEv / Math.pow(1 + wacc, discountPow) : exitEv;
    const equityVal = Math.max(0, pvEv - model.netDebtM);
    const shares2 = Math.max(1e-4, model.sharesOutstandingM);
    const targetPrice2 = equityVal / shares2;
    const upsidePct2 = model.currentPrice > 0 ? (targetPrice2 - model.currentPrice) / model.currentPrice * 100 : 0;
    return { targetPrice: targetPrice2, upsidePct: upsidePct2 };
  }
  if (model.type === "credit_coverage") {
    const interestRate = Math.max(
      0.01,
      layout.interestRateIdx >= 0 ? values[layout.interestRateIdx] : readVal(values, layout.waccIdx, 0.075)
    );
    const nextYearEbitda = model.baseRevenueM * customerRetention * (1 + revCagr) * ebitdaMargin * fxFactor;
    const totalDebt = Math.max(1, Math.abs(model.netDebtM));
    const interestExpense = Math.max(0.01, totalDebt * interestRate);
    const coverageRatio = nextYearEbitda / interestExpense;
    const upsidePct2 = model.currentPrice > 0 ? (coverageRatio - model.currentPrice) / model.currentPrice * 100 : 0;
    return { targetPrice: coverageRatio, upsidePct: upsidePct2 };
  }
  const fcfConversion = Math.max(
    0.05,
    readVal(values, layout.fcfConversionIdx, 0.6)
  );
  const effectiveWacc = Math.max(0.025, readVal(values, layout.waccIdx, 0.1));
  const termGrowth = readVal(values, layout.termGrowthIdx, 0.025);
  const spread = Math.max(0.015, effectiveWacc - termGrowth);
  let rev = model.baseRevenueM * customerRetention;
  let pvFcf = 0;
  let lastFcf = 0;
  let discountFactor = 1;
  const invDiscountStep = 1 / (1 + effectiveWacc);
  for (let t = 1; t <= years; t++) {
    rev = rev * (1 + revCagr);
    const ebitda = rev * ebitdaMargin;
    const fcf = ebitda * fcfConversion;
    discountFactor *= invDiscountStep;
    pvFcf += fcf * discountFactor;
    lastFcf = fcf;
  }
  const terminalFcf = lastFcf * (1 + termGrowth);
  const terminalValue = terminalFcf / spread;
  const pvTerminal = terminalValue * discountFactor;
  const enterpriseValueReporting = (pvFcf + pvTerminal) * fxFactor;
  const equityValue = Math.max(0, enterpriseValueReporting - model.netDebtM);
  const shares = Math.max(1e-4, model.sharesOutstandingM);
  const targetPrice = equityValue / shares;
  const upsidePct = model.currentPrice > 0 ? (targetPrice - model.currentPrice) / model.currentPrice * 100 : 0;
  return { targetPrice, upsidePct };
}
function computeDriverSensitivity(model, layout, baseValues, baseEval, node, nodeIndex, effectiveStdDev) {
  const step = Math.max(effectiveStdDev, 1e-6);
  const downVec = new Float64Array(baseValues);
  downVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] - step);
  const downEval = evaluateValuation(model, layout, downVec);
  const upVec = new Float64Array(baseValues);
  upVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] + step);
  const upEval = evaluateValuation(model, layout, upVec);
  const downsideImpactPct = Number(
    (downEval.upsidePct - baseEval.upsidePct).toFixed(2)
  );
  const upsideImpactPct = Number(
    (upEval.upsidePct - baseEval.upsidePct).toFixed(2)
  );
  let unitStep = 0.01;
  let unitLabel = "+100 bps";
  if (node.unit === "fx_rate") {
    unitStep = 0.1;
    unitLabel = "+0.10 FX";
  } else if (node.unit === "multiple") {
    unitStep = 1;
    unitLabel = "+1.0x";
  } else if (node.unit === "ratio") {
    unitStep = 0.1;
    unitLabel = "+10 pp";
  } else if (node.unit === "currency") {
    unitStep = 1;
    unitLabel = "+$1.00";
  }
  const bumpVec = new Float64Array(baseValues);
  bumpVec[nodeIndex] = clampNodeValue(node, baseValues[nodeIndex] + unitStep);
  const bumpEval = evaluateValuation(model, layout, bumpVec);
  const deltaUpside = bumpEval.upsidePct - baseEval.upsidePct;
  const signUpside = deltaUpside >= 0 ? "+" : "";
  const sym = model.currencySymbol ?? "$";
  let deltaPerUnitText;
  if (model.type === "ma_acquirer") {
    const deltaNpv = (bumpEval.npvToAcquirerM ?? 0) - (baseEval.npvToAcquirerM ?? 0);
    const signNpv = deltaNpv >= 0 ? "+" : "-";
    const absM = Math.abs(deltaNpv);
    const npvFmt = absM >= 1e3 ? `${signNpv}${sym}${(absM / 1e3).toFixed(2)}B` : `${signNpv}${sym}${absM.toFixed(0)}M`;
    deltaPerUnitText = `${unitLabel} -> ${npvFmt} NPV (${signUpside}${deltaUpside.toFixed(1)}%)`;
  } else if (model.type === "credit_coverage") {
    const deltaPrice = bumpEval.targetPrice - baseEval.targetPrice;
    const signPrice = deltaPrice >= 0 ? "+" : "";
    deltaPerUnitText = `${unitLabel} -> ${signPrice}${deltaPrice.toFixed(2)}x (${signUpside}${deltaUpside.toFixed(1)}%)`;
  } else {
    const deltaPrice = bumpEval.targetPrice - baseEval.targetPrice;
    const signPrice = deltaPrice >= 0 ? "+" : "";
    deltaPerUnitText = `${unitLabel} -> ${signPrice}${sym}${deltaPrice.toFixed(2)}/sh (${signUpside}${deltaUpside.toFixed(1)}%)`;
  }
  return {
    downsideImpactPct,
    upsideImpactPct,
    deltaPerUnitText
  };
}

// src/engine/gate.ts
function uniqueKeys(keys) {
  return Array.from(new Set(keys));
}
function evaluateGate(input) {
  const { thresholds, pHurdleMet, cvar5UpsidePct, drivers, acquirerMetrics } = input;
  const criticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.criticalFlaggedIssueKeys)
  );
  const nonCriticalFlagged = uniqueKeys(
    drivers.flatMap((d) => d.nonCriticalFlaggedIssueKeys)
  );
  const overdueIssues = uniqueKeys(drivers.flatMap((d) => d.overdueIssueKeys));
  const staleNodes = drivers.filter((d) => d.isStale);
  const proofs = [];
  const pPct = pHurdleMet * 100;
  const minPct = thresholds.minHurdleProbability * 100;
  const driftPct = thresholds.driftHurdleProbability * 100;
  let probStatus = "pass";
  const metricPhrase = acquirerMetrics ? `positive NPV (IRR > ${(acquirerMetrics.hurdleRate * 100).toFixed(1)}% hurdle)` : `+${thresholds.targetUpsidePct.toFixed(1)}% margin`;
  let probDetail = `Clears committee target (>= ${driftPct.toFixed(0)}%) for ${metricPhrase}.`;
  if (pHurdleMet < thresholds.minHurdleProbability) {
    probStatus = "fail";
    probDetail = `Below committee minimum (${Math.round(pPct)}% < ${minPct.toFixed(0)}%) for ${metricPhrase}. Deal blocked.`;
  } else if (pHurdleMet < thresholds.driftHurdleProbability) {
    probStatus = "warn";
    probDetail = `Inside At risk band (${minPct.toFixed(0)}% to ${driftPct.toFixed(0)}%). Review required before approval.`;
  }
  proofs.push({
    id: "rule_hurdle_prob",
    label: acquirerMetrics ? "Chance NPV is positive" : `P(Upside >= +${thresholds.targetUpsidePct.toFixed(0)}%)`,
    status: probStatus,
    actualText: `${Math.round(pPct)}%`,
    thresholdText: `>= ${driftPct.toFixed(0)}% (Blocked < ${minPct.toFixed(0)}%)`,
    detail: probDetail
  });
  const cvarFloor = -Math.abs(thresholds.maxCvar5LossPct);
  const cvarWarnFloor = cvarFloor + 3;
  let cvarStatus = "pass";
  let cvarDetail = `Average outcome across worst 5% of scenarios (${cvar5UpsidePct.toFixed(1)}%) stays within committee limit (${cvarFloor.toFixed(1)}%).`;
  if (cvar5UpsidePct < cvarFloor) {
    cvarStatus = "fail";
    cvarDetail = `Downside case (${cvar5UpsidePct.toFixed(1)}%) breaches committee loss limit (${cvarFloor.toFixed(1)}%).`;
  } else if (cvar5UpsidePct < cvarWarnFloor) {
    cvarStatus = "warn";
    cvarDetail = `Downside case (${cvar5UpsidePct.toFixed(1)}%) sits within 3 points of loss limit (${cvarFloor.toFixed(1)}%).`;
  }
  proofs.push({
    id: "rule_cvar5",
    label: "Downside case (worst 5% average)",
    status: cvarStatus,
    actualText: `${cvar5UpsidePct >= 0 ? "+" : ""}${cvar5UpsidePct.toFixed(1)}%`,
    thresholdText: `>= ${cvarFloor.toFixed(1)}%`,
    detail: cvarDetail
  });
  if (acquirerMetrics && thresholds.minRoicSpreadBps !== void 0) {
    const spreadBps = Math.round(acquirerMetrics.year3RoicSpreadVsWacc * 1e4);
    const minSpread = thresholds.minRoicSpreadBps;
    let roicStatus = "pass";
    if (spreadBps < minSpread) {
      roicStatus = spreadBps < minSpread - 100 ? "fail" : "warn";
    }
    proofs.push({
      id: "rule_roic",
      label: "Year-3 ROIC vs WACC",
      status: roicStatus,
      actualText: `${(acquirerMetrics.year3Roic * 100).toFixed(1)}% vs ${(acquirerMetrics.wacc * 100).toFixed(1)}%`,
      thresholdText: `>= WACC ${minSpread >= 0 ? "+" : ""}${minSpread} bps`,
      detail: roicStatus === "pass" ? `Year-3 deal ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) exceeds cost of capital (${(acquirerMetrics.wacc * 100).toFixed(1)}%).` : `Year-3 deal ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) trails target spread over WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%).`
    });
  }
  if (acquirerMetrics && thresholds.minSynergyCoverageRatio !== void 0 && acquirerMetrics.premiumPaidM > 0) {
    const cov = acquirerMetrics.synergyCoverageRatio ?? 0;
    const minCov = thresholds.minSynergyCoverageRatio;
    let synStatus = "pass";
    if (cov < minCov) {
      synStatus = cov < minCov * 0.8 ? "fail" : "warn";
    }
    proofs.push({
      id: "rule_synergy_coverage",
      label: "Synergy coverage of premium",
      status: synStatus,
      actualText: `${Math.round(cov * 100)}%`,
      thresholdText: `>= ${Math.round(minCov * 100)}% of premium paid`,
      detail: acquirerMetrics.synergyCoverageSentence
    });
  }
  let jiraStatus = "pass";
  let jiraDetail = "Zero flagged Jira due-diligence blockers linked to model assumptions.";
  let jiraKeys;
  if (thresholds.blockOnCriticalJira && criticalFlagged.length > 0) {
    jiraStatus = "fail";
    jiraKeys = criticalFlagged;
    jiraDetail = `${criticalFlagged.length} critical Jira diligence issue(s) flagged (${criticalFlagged.join(", ")}), widening assumption variance and locking approval.`;
  } else if (criticalFlagged.length > 0 || nonCriticalFlagged.length > 0) {
    jiraStatus = "warn";
    jiraKeys = uniqueKeys([...criticalFlagged, ...nonCriticalFlagged]);
    jiraDetail = `${jiraKeys.length} Jira diligence issue(s) flagged (${jiraKeys.join(", ")}).`;
  }
  proofs.push({
    id: "rule_critical_jira",
    label: "Critical Jira Diligence Gate",
    status: jiraStatus,
    actualText: criticalFlagged.length > 0 ? `${criticalFlagged.length} critical flagged` : nonCriticalFlagged.length > 0 ? `${nonCriticalFlagged.length} non-critical flagged` : "0 blockers",
    thresholdText: thresholds.blockOnCriticalJira ? "0 critical flagged" : "Advisory only",
    detail: jiraDetail,
    linkedIssueKeys: jiraKeys
  });
  const hasFreshnessIssue = staleNodes.length > 0 || overdueIssues.length > 0;
  const freshnessParts = [];
  if (staleNodes.length > 0) {
    freshnessParts.push(`${staleNodes.length} expired assumption(s)`);
  }
  if (overdueIssues.length > 0) {
    freshnessParts.push(`${overdueIssues.length} overdue Jira check(s)`);
  }
  proofs.push({
    id: "rule_freshness",
    label: "Evidence freshness",
    status: hasFreshnessIssue ? "warn" : "pass",
    actualText: hasFreshnessIssue ? freshnessParts.join(", ") : "All current",
    thresholdText: "0 stale, 0 overdue",
    detail: hasFreshnessIssue ? `Items past their review window or due date: ${freshnessParts.join(" and ")}.` : "All assumptions verified within their review window and all Jira diligence checks on schedule.",
    linkedIssueKeys: overdueIssues.length > 0 ? overdueIssues : void 0
  });
  let gateStatus = "CLEARED";
  if (proofs.some((p) => p.status === "fail")) {
    gateStatus = "BLOCKED";
  } else if (proofs.some((p) => p.status === "warn")) {
    gateStatus = "DRIFT";
  }
  return {
    gateStatus,
    gateProofs: proofs,
    openBlockerCount: criticalFlagged.length + nonCriticalFlagged.length,
    staleNodeCount: staleNodes.length
  };
}

// src/engine/breakeven.ts
function round4(n) {
  return Math.round(n * 1e4) / 1e4;
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function formatDriverNum(value, unit) {
  if (unit === "percent") return `${(value * 100).toFixed(1)}%`;
  if (unit === "bps") return `${Math.round(value * 1e4)} bps`;
  if (unit === "multiple") return `${value.toFixed(2)}x`;
  if (unit === "currency") return `$${value.toFixed(2)}`;
  if (unit === "fx_rate") return value.toFixed(2);
  return `${value.toFixed(2)}x`;
}
function evaluateCandidateMean(params) {
  const {
    driverIdx,
    candidateMean,
    nodeSamples,
    baseMeans,
    resolvedDrivers,
    graph,
    layout,
    meta,
    upsideScratch,
    vectorScratch
  } = params;
  const trials = upsideScratch.length;
  const nodeCount = resolvedDrivers.length;
  const shift = candidateMean - baseMeans[driverIdx];
  const targetNode = resolvedDrivers[driverIdx].node;
  const targetUpsidePct = graph.model.type === "ma_acquirer" ? 0 : meta.thresholds.targetUpsidePct;
  let hits = 0;
  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < nodeCount; i++) {
      if (i === driverIdx) {
        vectorScratch[i] = clampNodeValue(targetNode, nodeSamples[i][t] + shift);
      } else {
        vectorScratch[i] = nodeSamples[i][t];
      }
    }
    const pt = evaluateValuation(graph.model, layout, vectorScratch);
    upsideScratch[t] = pt.upsidePct;
    if (pt.upsidePct >= targetUpsidePct) {
      hits++;
    }
  }
  upsideScratch.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let tailSum = 0;
  for (let i = 0; i < tailCount; i++) {
    tailSum += upsideScratch[i];
  }
  const pHurdle = hits / trials;
  const cvar5 = tailSum / tailCount;
  const cvarFloor = -Math.abs(meta.thresholds.maxCvar5LossPct);
  if (pHurdle < meta.thresholds.minHurdleProbability) {
    return { pHurdle, cvar5, passes: false, reason: "hurdle_prob" };
  }
  if (cvar5 < cvarFloor) {
    return { pHurdle, cvar5, passes: false, reason: "cvar5" };
  }
  return { pHurdle, cvar5, passes: true, reason: "pass" };
}
function computeBreakevens(params) {
  const {
    meta,
    graph,
    resolvedDrivers,
    tornado,
    nodeSamples,
    currentPHurdle,
    currentCvar5
  } = params;
  const nodeCount = resolvedDrivers.length;
  if (nodeCount === 0 || nodeSamples.length === 0) {
    return [];
  }
  const fullTrials = nodeSamples[0].length;
  const sampleCount = Math.min(fullTrials, 1200);
  const subSamples = sampleCount === fullTrials ? nodeSamples : nodeSamples.map((arr) => arr.subarray(0, sampleCount));
  const layout = compileValuationLayout(graph);
  const baseMeans = new Float64Array(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    baseMeans[i] = resolvedDrivers[i].shockedValue;
  }
  const upsideScratch = new Float64Array(sampleCount);
  const vectorScratch = new Float64Array(nodeCount);
  const tornadoByKey = new Map(tornado.map((t) => [t.nodeKey, t]));
  const cvarFloor = -Math.abs(meta.thresholds.maxCvar5LossPct);
  const quantPassesNow = currentPHurdle >= meta.thresholds.minHurdleProbability && currentCvar5 >= cvarFloor;
  const results = [];
  for (let i = 0; i < nodeCount; i++) {
    const driver = resolvedDrivers[i];
    const node = driver.node;
    const tRow = tornadoByKey.get(node.key);
    const currentVal = driver.shockedValue;
    const rankCorr = tRow?.rankCorrelation ?? 0;
    const varianceSharePct = tRow?.varianceSharePct ?? 0;
    const deltaPerUnitText = tRow?.deltaPerUnitText ?? "";
    let positiveHelps = rankCorr >= 0;
    if (Math.abs(rankCorr) < 0.02) {
      const eps = Math.max(1e-4, Math.abs(currentVal) * 0.01);
      const loVec = new Float64Array(baseMeans);
      const hiVec = new Float64Array(baseMeans);
      loVec[i] = clampNodeValue(node, currentVal - eps);
      hiVec[i] = clampNodeValue(node, currentVal + eps);
      const loVal = evaluateValuation(graph.model, layout, loVec).upsidePct;
      const hiVal = evaluateValuation(graph.model, layout, hiVec).upsidePct;
      positiveHelps = hiVal >= loVal;
    }
    const searchUp = quantPassesNow ? !positiveHelps : positiveHelps;
    const span = Math.max(driver.effectiveStdDev * 6, Math.abs(currentVal) * 0.45, 0.08);
    const bound = searchUp ? Math.min(node.maxValue ?? currentVal + span, currentVal + span) : Math.max(node.minValue ?? currentVal - span, currentVal - span);
    const evalAt = (candidateMean) => evaluateCandidateMean({
      driverIdx: i,
      candidateMean,
      nodeSamples: subSamples,
      baseMeans,
      resolvedDrivers,
      graph,
      layout,
      meta,
      upsideScratch,
      vectorScratch
    });
    const atBound = evalAt(bound);
    if (quantPassesNow && atBound.passes) {
      results.push({
        nodeKey: node.key,
        label: node.label,
        unit: node.unit,
        currentValue: round4(currentVal),
        breakevenValue: null,
        direction: "none",
        headroomPct: null,
        failureMode: "resilient",
        plainSentence: `${node.label} stays above the hurdle across its full modeled range.`,
        varianceSharePct,
        rankCorrelation: rankCorr,
        deltaPerUnitText
      });
      continue;
    }
    if (!quantPassesNow && !atBound.passes) {
      results.push({
        nodeKey: node.key,
        label: node.label,
        unit: node.unit,
        currentValue: round4(currentVal),
        breakevenValue: null,
        direction: "none",
        headroomPct: null,
        failureMode: "needs_recovery",
        plainSentence: `${node.label} alone cannot clear the hurdle within its modeled range.`,
        varianceSharePct,
        rankCorrelation: rankCorr,
        deltaPerUnitText
      });
      continue;
    }
    let lo = currentVal;
    let hi = bound;
    let lastFailReason = atBound.reason === "cvar5" ? "cvar5" : "hurdle_prob";
    for (let step = 0; step < 14; step++) {
      const mid = (lo + hi) / 2;
      const ev = evalAt(mid);
      if (quantPassesNow) {
        if (ev.passes) {
          lo = mid;
        } else {
          hi = mid;
          lastFailReason = ev.reason === "cvar5" ? "cvar5" : "hurdle_prob";
        }
      } else {
        if (!ev.passes) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
    }
    const breakevenValue = round4(hi);
    const headroomPct = Math.abs(currentVal) > 1e-6 ? round2((breakevenValue - currentVal) / Math.abs(currentVal) * 100) : null;
    const direction = searchUp ? "above" : "below";
    const formattedBreak = formatDriverNum(breakevenValue, node.unit);
    const formattedCurrent = formatDriverNum(currentVal, node.unit);
    let plainSentence;
    if (quantPassesNow) {
      const verb = direction === "above" ? "rises above" : "falls below";
      const headroomText = node.unit === "percent" ? `${Math.round(Math.abs(breakevenValue - currentVal) * 1e4)} bps headroom` : headroomPct !== null ? `${Math.abs(headroomPct).toFixed(1)}% headroom` : "";
      plainSentence = `Deal fails if ${node.label} ${verb} ${formattedBreak}${headroomText ? ` (${headroomText})` : ""}.`;
    } else {
      const verb = direction === "above" ? "above" : "below";
      plainSentence = `Needs ${node.label} ${verb} ${formattedBreak} to clear (today ${formattedCurrent}).`;
    }
    results.push({
      nodeKey: node.key,
      label: node.label,
      unit: node.unit,
      currentValue: round4(currentVal),
      breakevenValue,
      direction,
      headroomPct,
      failureMode: quantPassesNow ? lastFailReason : "needs_recovery",
      plainSentence,
      varianceSharePct,
      rankCorrelation: rankCorr,
      deltaPerUnitText
    });
  }
  results.sort((a, b) => b.varianceSharePct - a.varianceSharePct);
  return results;
}

// src/engine/explain.ts
function round22(n) {
  return Math.round(n * 100) / 100;
}
function computeNaiveNormalCvar5(graph, resolvedDrivers, seed, trials) {
  const n = resolvedDrivers.length;
  if (n === 0 || trials <= 0) return 0;
  const layout = compileValuationLayout(graph);
  const rng = createRng((seed ^ 2654435769) >>> 0);
  const nextNormal = createNormalSampler(rng);
  const drawn = new Float64Array(n);
  const upsides = new Float64Array(trials);
  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < n; i++) {
      const d = resolvedDrivers[i];
      const val = d.shockedValue + d.effectiveStdDev * nextNormal();
      drawn[i] = clampNodeValue(d.node, val);
    }
    upsides[t] = evaluateValuation(graph.model, layout, drawn).upsidePct;
  }
  upsides.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let sum = 0;
  for (let i = 0; i < tailCount; i++) {
    sum += upsides[i];
  }
  return round22(sum / tailCount);
}
function computeUncorrelatedSensitivity(meta, graph, resolvedDrivers, df, seed, trials) {
  const n = resolvedDrivers.length;
  if (n === 0 || trials <= 0) {
    return {
      pHurdleMet: 0,
      pNpvPositive: 0,
      cvar5UpsidePct: 0,
      rounded5Pct: 0,
      summarySentence: "Correlations off sensitivity unavailable."
    };
  }
  const layout = compileValuationLayout(graph);
  const rng = createRng((seed ^ 1367130551) >>> 0);
  const nextNormal = createNormalSampler(rng);
  const useStudentT = Number.isFinite(df) && df > 2 && df < 1e3;
  const varianceScale = studentTVarianceScale(df);
  const drawn = new Float64Array(n);
  const upsides = new Float64Array(trials);
  const targetUpsidePct = graph.model.type === "ma_acquirer" ? 0 : meta.thresholds.targetUpsidePct;
  let hurdleHits = 0;
  let npvHits = 0;
  for (let t = 0; t < trials; t++) {
    let tScale = 1;
    if (useStudentT) {
      const chi2 = sampleChiSquare(df, rng, nextNormal);
      tScale = varianceScale / Math.sqrt(chi2 / df);
    }
    for (let i = 0; i < n; i++) {
      const d = resolvedDrivers[i];
      const val = d.shockedValue + d.effectiveStdDev * nextNormal() * tScale;
      drawn[i] = clampNodeValue(d.node, val);
    }
    const pt = evaluateValuation(graph.model, layout, drawn);
    upsides[t] = pt.upsidePct;
    if (pt.upsidePct >= targetUpsidePct) hurdleHits++;
    if (pt.upsidePct > 0) npvHits++;
  }
  upsides.sort();
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let sum = 0;
  for (let i = 0; i < tailCount; i++) {
    sum += upsides[i];
  }
  const pHurdleMet = Math.round(hurdleHits / trials * 1e4) / 1e4;
  const pNpvPositive = Math.round(npvHits / trials * 1e4) / 1e4;
  const cvar5UpsidePct = round22(sum / tailCount);
  const rounded5Pct = Math.round(pHurdleMet * 100 / 5) * 5;
  const cvarStr = `${cvar5UpsidePct >= 0 ? "+" : ""}${cvar5UpsidePct.toFixed(1)}%`;
  return {
    pHurdleMet,
    pNpvPositive,
    cvar5UpsidePct,
    rounded5Pct,
    summarySentence: `With correlations off: ~${rounded5Pct}% chance of clearing, ${cvarStr} downside case.`
  };
}
function formatMoneyM(amountM, sym = "$") {
  const abs = Math.abs(amountM);
  const sign = amountM < 0 ? "-" : "";
  if (abs >= 1e3) {
    return `${sign}${sym}${(abs / 1e3).toFixed(1)}B`;
  }
  return `${sign}${sym}${abs.toFixed(0)}M`;
}
function buildSynergyCoverageSentence(params) {
  const { premiumPaidM, pvSynergiesM, synergyCoverageRatio, currencySymbol } = params;
  if (premiumPaidM <= 1e-6) {
    return `Purchase price sits at or below standalone value; no synergies are required to break even (${formatMoneyM(pvSynergiesM, currencySymbol)} modeled).`;
  }
  const premText = formatMoneyM(premiumPaidM, currencySymbol);
  const synText = formatMoneyM(pvSynergiesM, currencySymbol);
  const covPct = Math.round((synergyCoverageRatio ?? 0) * 100);
  if (covPct >= 100) {
    return `Paying ${premText} over standalone value; risk-adjusted synergies cover ${covPct}% (${synText}).`;
  }
  return `Paying ${premText} over standalone value; modeled synergies cover ${covPct}% (${synText} vs ${premText} needed).`;
}
function buildPlainVerdictSentence(params) {
  const {
    meta,
    gateStatus,
    pHurdleMet,
    cvar5UpsidePct,
    gateProofs,
    acquirerMetrics
  } = params;
  const pPct = (pHurdleMet * 100).toFixed(0);
  const minPct = (meta.thresholds.minHurdleProbability * 100).toFixed(0);
  const hurdle = meta.thresholds.targetUpsidePct.toFixed(0);
  const cvarStr = `${cvar5UpsidePct >= 0 ? "+" : ""}${cvar5UpsidePct.toFixed(1)}%`;
  const failedRules = gateProofs.filter((p) => p.status === "fail");
  const warnRules = gateProofs.filter((p) => p.status === "warn");
  const jiraBlockerRule = gateProofs.find((p) => p.id === "rule_critical_jira");
  const blockerKeys = jiraBlockerRule?.linkedIssueKeys ?? [];
  if (acquirerMetrics) {
    const rounded5 = Math.round(pHurdleMet * 100 / 5) * 5;
    const irrText = acquirerMetrics.baseDealIrr !== null ? `${(acquirerMetrics.baseDealIrr * 100).toFixed(1)}% IRR vs ${(acquirerMetrics.hurdleRate * 100).toFixed(1)}% hurdle` : `${formatMoneyM(acquirerMetrics.npvToAcquirerM, acquirerMetrics.currencySymbol)} NPV`;
    if (gateStatus === "CLEARED") {
      return `Clears hurdle: ~${rounded5}% chance of positive NPV (${irrText}), downside case ${cvarStr}, zero open blockers.`;
    }
    if (gateStatus === "BLOCKED") {
      const reasons = [];
      if (failedRules.some((r) => r.id === "rule_hurdle_prob")) {
        reasons.push(
          `~${rounded5}% chance of positive NPV (committee minimum is ${minPct}%)`
        );
      }
      if (failedRules.some((r) => r.id === "rule_cvar5")) {
        reasons.push(
          `downside case averages ${cvarStr} (limit is -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`
        );
      }
      if (failedRules.some((r) => r.id === "rule_critical_jira")) {
        const keyList = blockerKeys.length > 0 ? blockerKeys.join(", ") : "a critical check";
        reasons.push(`critical diligence ticket ${keyList} is flagged`);
      }
      if (failedRules.some((r) => r.id === "rule_roic")) {
        reasons.push(
          `Year-3 ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) sits below WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%)`
        );
      }
      if (failedRules.some((r) => r.id === "rule_synergy_coverage")) {
        reasons.push("synergies do not cover the premium paid over standalone value");
      }
      return `Approval blocked: ${reasons.join("; ")}.`;
    }
    const cautions2 = [];
    if (warnRules.some((r) => r.id === "rule_hurdle_prob")) {
      cautions2.push(
        `~${rounded5}% chance of positive NPV (target is ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`
      );
    }
    if (warnRules.some((r) => r.id === "rule_cvar5")) {
      cautions2.push(`downside case (${cvarStr}) sits near the -${meta.thresholds.maxCvar5LossPct.toFixed(0)}% limit`);
    }
    if (warnRules.some((r) => r.id === "rule_roic")) {
      cautions2.push(`Year-3 ROIC (${(acquirerMetrics.year3Roic * 100).toFixed(1)}%) is tight against WACC (${(acquirerMetrics.wacc * 100).toFixed(1)}%)`);
    }
    if (warnRules.some((r) => r.id === "rule_synergy_coverage")) {
      cautions2.push("synergy coverage is below 100% of premium paid");
    }
    if (warnRules.some((r) => r.id === "rule_freshness")) {
      cautions2.push("some assumptions or diligence checks need refresh");
    }
    if (warnRules.some((r) => r.id === "rule_critical_jira")) {
      cautions2.push(`open flagged diligence item (${blockerKeys.join(", ")})`);
    }
    return `At risk: ${cautions2.join("; ") || `~${rounded5}% chance of positive NPV (${irrText})`}.`;
  }
  if (gateStatus === "CLEARED") {
    return `${pPct}% of scenarios beat the +${hurdle}% offer margin (worst 5% average: ${cvarStr}) with zero open blockers.`;
  }
  if (gateStatus === "BLOCKED") {
    const reasons = [];
    if (failedRules.some((r) => r.id === "rule_hurdle_prob")) {
      reasons.push(
        `only ${pPct}% of scenarios clear the +${hurdle}% hurdle (committee minimum is ${minPct}%)`
      );
    }
    if (failedRules.some((r) => r.id === "rule_cvar5")) {
      reasons.push(
        `worst-5% outcomes average ${cvarStr} (limit is -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%)`
      );
    }
    if (failedRules.some((r) => r.id === "rule_critical_jira")) {
      const keyList = blockerKeys.length > 0 ? blockerKeys.join(", ") : "a critical check";
      reasons.push(`critical diligence ticket ${keyList} is flagged`);
    }
    return `Approval blocked: ${reasons.join("; ")}.`;
  }
  const cautions = [];
  if (warnRules.some((r) => r.id === "rule_hurdle_prob")) {
    cautions.push(
      `${pPct}% chance of clearing the +${hurdle}% hurdle (target is ${(meta.thresholds.driftHurdleProbability * 100).toFixed(0)}%)`
    );
  }
  if (warnRules.some((r) => r.id === "rule_cvar5")) {
    cautions.push(`worst-5% average (${cvarStr}) sits near the -${meta.thresholds.maxCvar5LossPct.toFixed(0)}% floor`);
  }
  if (warnRules.some((r) => r.id === "rule_freshness")) {
    cautions.push(`some assumptions or diligence checks need refresh`);
  }
  if (warnRules.some((r) => r.id === "rule_critical_jira")) {
    cautions.push(`open flagged diligence item (${blockerKeys.join(", ")})`);
  }
  return `At risk: ${cautions.join("; ") || `${pPct}% chance of clearing the +${hurdle}% hurdle`}.`;
}
function diffAuditSnapshots(fromSnapshot, toSnapshot, graph) {
  const pHurdleDeltaPp = round22(
    (toSnapshot.pHurdleMet - fromSnapshot.pHurdleMet) * 100
  );
  const cvar5DeltaPp = round22(
    toSnapshot.cvar5UpsidePct - fromSnapshot.cvar5UpsidePct
  );
  const baseUpsideDeltaPct = round22(
    toSnapshot.baseUpsidePct - fromSnapshot.baseUpsidePct
  );
  const gateTransition = fromSnapshot.gateStatus === toSnapshot.gateStatus ? `${toSnapshot.gateStatus} (unchanged)` : `${fromSnapshot.gateStatus} -> ${toSnapshot.gateStatus}`;
  const nodeByKey = new Map(graph.nodes.map((n) => [n.key, n]));
  const beforeDrivers = fromSnapshot.driverValues ?? {};
  const afterDrivers = toSnapshot.driverValues ?? {};
  const allDriverKeys = Array.from(
    /* @__PURE__ */ new Set([...Object.keys(beforeDrivers), ...Object.keys(afterDrivers)])
  );
  const driverChanges = [];
  for (const key of allDriverKeys) {
    const before = beforeDrivers[key];
    const after = afterDrivers[key];
    if (before !== void 0 && after !== void 0 && Math.abs(after - before) > 1e-6) {
      const node = nodeByKey.get(key);
      driverChanges.push({
        key,
        label: node?.label ?? key,
        unit: node?.unit ?? "ratio",
        before,
        after
      });
    }
  }
  const beforeJira = fromSnapshot.jiraStates ?? {};
  const afterJira = toSnapshot.jiraStates ?? {};
  const allIssueKeys = Array.from(
    /* @__PURE__ */ new Set([...Object.keys(beforeJira), ...Object.keys(afterJira)])
  );
  const jiraChanges = [];
  for (const issueKey of allIssueKeys) {
    const before = beforeJira[issueKey];
    const after = afterJira[issueKey];
    if (before !== after) {
      jiraChanges.push({ issueKey, before, after });
    }
  }
  const summaryParts = [];
  if (fromSnapshot.gateStatus !== toSnapshot.gateStatus) {
    summaryParts.push(`Gate moved from ${fromSnapshot.gateStatus} to ${toSnapshot.gateStatus}`);
  }
  if (Math.abs(pHurdleDeltaPp) >= 0.1) {
    summaryParts.push(
      `chance of clearing shifted ${pHurdleDeltaPp >= 0 ? "+" : ""}${pHurdleDeltaPp.toFixed(1)} pts`
    );
  }
  if (Math.abs(cvar5DeltaPp) >= 0.1) {
    summaryParts.push(
      `worst-5% outcomes moved ${cvar5DeltaPp >= 0 ? "+" : ""}${cvar5DeltaPp.toFixed(1)} pts`
    );
  }
  if (jiraChanges.length > 0) {
    summaryParts.push(
      `${jiraChanges.length} diligence ticket(s) changed status (${jiraChanges.map((j) => j.issueKey).join(", ")})`
    );
  }
  if (driverChanges.length > 0) {
    summaryParts.push(`${driverChanges.length} model input(s) updated`);
  }
  const plainSummary = summaryParts.length > 0 ? `Since snapshot #${fromSnapshot.sequence}: ${summaryParts.join("; ")}.` : `No material change since snapshot #${fromSnapshot.sequence}.`;
  return {
    fromSnapshot,
    toSnapshot,
    pHurdleDeltaPp,
    cvar5DeltaPp,
    baseUpsideDeltaPct,
    gateTransition,
    driverChanges,
    jiraChanges,
    plainSummary
  };
}

// src/engine/simulate.ts
var HISTOGRAM_BINS = 50;
function round23(n) {
  return Math.round(n * 100) / 100;
}
function round42(n) {
  return Math.round(n * 1e4) / 1e4;
}
function buildHistogram(sortedUpsides, var5Cutoff, targetUpsidePct) {
  const n = sortedUpsides.length;
  if (n === 0) {
    return [];
  }
  let minEdge = sortedQuantile(sortedUpsides, 5e-3);
  let maxEdge = sortedQuantile(sortedUpsides, 0.995);
  if (maxEdge - minEdge < 1e-6) {
    minEdge -= 1;
    maxEdge += 1;
  }
  const width = (maxEdge - minEdge) / HISTOGRAM_BINS;
  const counts = new Int32Array(HISTOGRAM_BINS);
  for (let i = 0; i < n; i++) {
    const val = sortedUpsides[i];
    let binIdx = Math.floor((val - minEdge) / width);
    if (binIdx < 0) {
      binIdx = 0;
    } else if (binIdx >= HISTOGRAM_BINS) {
      binIdx = HISTOGRAM_BINS - 1;
    }
    counts[binIdx]++;
  }
  const bins = new Array(HISTOGRAM_BINS);
  for (let b = 0; b < HISTOGRAM_BINS; b++) {
    const binMin = minEdge + b * width;
    const binMax = binMin + width;
    const mid = (binMin + binMax) / 2;
    const count = counts[b];
    bins[b] = {
      minUpsidePct: round23(binMin),
      maxUpsidePct: round23(binMax),
      midUpsidePct: round23(mid),
      count,
      density: round42(count / n),
      inCvarTail: mid <= var5Cutoff,
      meetsHurdle: mid >= targetUpsidePct
    };
  }
  return bins;
}
function runSimulation(meta, graph, params, nowMs = Date.now()) {
  const startTime = performance.now();
  const trials = Math.max(100, Math.min(5e4, Math.round(params.trials || 5e3)));
  const df = params.degreesOfFreedom;
  const seed = params.seed >>> 0;
  const appliedShocks = params.shocks ? [...params.shocks] : [];
  const resolvedDrivers = resolveDrivers(
    graph.nodes,
    appliedShocks,
    nowMs,
    meta.thresholds.diligenceRules
  );
  const nodeCount = resolvedDrivers.length;
  const nodeKeys = resolvedDrivers.map((d) => d.node.key);
  const rawCorr = buildCorrelationMatrix(nodeKeys, graph.correlations);
  const { correlationMatrix, choleskyLower, matrixRepaired } = ensurePositiveDefiniteCholesky(rawCorr);
  const layout = compileValuationLayout(graph);
  const baseValues = new Float64Array(nodeCount);
  const stdDevs = new Float64Array(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    baseValues[i] = resolvedDrivers[i].shockedValue;
    stdDevs[i] = resolvedDrivers[i].effectiveStdDev;
  }
  const baseEval = evaluateValuation(graph.model, layout, baseValues, true);
  const flatL = new Float64Array(nodeCount * nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    const rowOffset = i * nodeCount;
    for (let j = 0; j <= i; j++) {
      flatL[rowOffset + j] = choleskyLower[i][j];
    }
  }
  const rng = createRng(seed);
  const nextNormal = createNormalSampler(rng);
  const useStudentT = Number.isFinite(df) && df > 2 && df < 1e3;
  const varianceScale = studentTVarianceScale(df);
  const upsideTrials = new Float64Array(trials);
  const priceTrials = new Float64Array(trials);
  const nodeSamples = Array.from(
    { length: nodeCount },
    () => new Float64Array(trials)
  );
  const z = new Float64Array(nodeCount);
  const drawnValues = new Float64Array(nodeCount);
  const targetUpsidePct = graph.model.type === "ma_acquirer" ? 0 : meta.thresholds.targetUpsidePct;
  let hurdleHits = 0;
  let npvPositiveHits = 0;
  for (let t = 0; t < trials; t++) {
    for (let i = 0; i < nodeCount; i++) {
      z[i] = nextNormal();
    }
    let tScale = 1;
    if (useStudentT) {
      const chi2 = sampleChiSquare(df, rng, nextNormal);
      tScale = varianceScale / Math.sqrt(chi2 / df);
    }
    for (let i = 0; i < nodeCount; i++) {
      let corrZ = 0;
      const rowOffset = i * nodeCount;
      for (let j = 0; j <= i; j++) {
        corrZ += flatL[rowOffset + j] * z[j];
      }
      const rawDraw = baseValues[i] + stdDevs[i] * corrZ * tScale;
      const clamped = clampNodeValue(resolvedDrivers[i].node, rawDraw);
      drawnValues[i] = clamped;
      nodeSamples[i][t] = clamped;
    }
    const pt = evaluateValuation(graph.model, layout, drawnValues);
    priceTrials[t] = pt.targetPrice;
    upsideTrials[t] = pt.upsidePct;
    if (pt.upsidePct >= targetUpsidePct) {
      hurdleHits++;
    }
    if (pt.upsidePct > 0) {
      npvPositiveHits++;
    }
  }
  const upsideRankStats = prepareRankStats(upsideTrials);
  const rankCorrelations = new Float64Array(nodeCount);
  let r2Sum = 0;
  for (let i = 0; i < nodeCount; i++) {
    const rho = stdDevs[i] > 0 ? spearmanWithPrecomputedTarget(nodeSamples[i], upsideRankStats) : 0;
    rankCorrelations[i] = rho;
    r2Sum += rho * rho;
  }
  const tornado = resolvedDrivers.map((driver, idx) => {
    const rho = rankCorrelations[idx];
    const varianceSharePct = r2Sum > 1e-12 ? rho * rho / r2Sum * 100 : 0;
    const sens = computeDriverSensitivity(
      graph.model,
      layout,
      baseValues,
      baseEval,
      driver.node,
      idx,
      driver.effectiveStdDev
    );
    return {
      nodeKey: driver.node.key,
      label: driver.node.label,
      varianceSharePct: round23(varianceSharePct),
      rankCorrelation: round42(rho),
      downsideImpactPct: sens.downsideImpactPct,
      upsideImpactPct: sens.upsideImpactPct,
      deltaPerUnitText: sens.deltaPerUnitText
    };
  });
  tornado.sort((a, b) => b.varianceSharePct - a.varianceSharePct);
  upsideTrials.sort();
  priceTrials.sort();
  const p10Price = round23(sortedQuantile(priceTrials, 0.1));
  const p50Price = round23(sortedQuantile(priceTrials, 0.5));
  const p90Price = round23(sortedQuantile(priceTrials, 0.9));
  const p10UpsidePct = round23(sortedQuantile(upsideTrials, 0.1));
  const p50UpsidePct = round23(sortedQuantile(upsideTrials, 0.5));
  const p90UpsidePct = round23(sortedQuantile(upsideTrials, 0.9));
  const pHurdleMet = round42(hurdleHits / trials);
  const tailCount = Math.max(1, Math.floor(trials * 0.05));
  let tailSum = 0;
  for (let i = 0; i < tailCount; i++) {
    tailSum += upsideTrials[i];
  }
  const cvar5UpsidePct = round23(tailSum / tailCount);
  const var5Cutoff = upsideTrials[tailCount - 1];
  const histogram = buildHistogram(upsideTrials, var5Cutoff, targetUpsidePct);
  let acquirerMetrics;
  if (graph.model.type === "ma_acquirer" && baseEval.totalPricePaidM !== void 0 && baseEval.standaloneValueM !== void 0 && baseEval.pvSynergiesM !== void 0 && baseEval.npvToAcquirerM !== void 0) {
    const currencySymbol = graph.model.currencySymbol ?? "$";
    const totalPricePaidM = round23(baseEval.totalPricePaidM);
    const equityPurchasePriceM = round23(
      graph.model.equityPurchasePriceM ?? graph.model.currentPrice * Math.max(1, graph.model.sharesOutstandingM)
    );
    const netDebtAssumedM = round23(
      graph.model.netDebtAssumedM ?? graph.model.netDebtM ?? 0
    );
    const transactionFeesM = round23(graph.model.transactionFeesM ?? 0);
    const standaloneValueM = round23(baseEval.standaloneValueM);
    const pvSynergiesM = round23(baseEval.pvSynergiesM);
    const npvToAcquirerM = round23(baseEval.npvToAcquirerM);
    const premiumPaidM = round23(Math.max(0, totalPricePaidM - standaloneValueM));
    const synergyCoverageRatio = premiumPaidM > 0 ? round42(pvSynergiesM / premiumPaidM) : null;
    const wacc = round42(baseEval.wacc ?? 0.085);
    const hurdleRate = round42(baseEval.hurdleRate ?? wacc);
    const year3Roic = round42(baseEval.year3Roic ?? 0);
    const pNpvPositive = round42(npvPositiveHits / trials);
    const cvar5NpvM = round23(cvar5UpsidePct / 100 * totalPricePaidM);
    let p50DealIrr = baseEval.dealIrr !== null && baseEval.dealIrr !== void 0 ? round42(baseEval.dealIrr) : null;
    if (p50DealIrr !== null && Math.abs(p50UpsidePct - baseEval.upsidePct) > 0.05) {
      const approxShift = (p50UpsidePct - baseEval.upsidePct) / 100 / Math.max(3, graph.model.forecastYears || 5);
      p50DealIrr = round42(p50DealIrr + approxShift);
    }
    acquirerMetrics = {
      totalPricePaidM,
      equityPurchasePriceM,
      netDebtAssumedM,
      transactionFeesM,
      standaloneValueM,
      pvSynergiesM,
      npvToAcquirerM,
      npvPctOfPrice: round23(baseEval.upsidePct),
      pNpvPositive,
      pIrrBeatsHurdle: pNpvPositive,
      baseDealIrr: baseEval.dealIrr !== null && baseEval.dealIrr !== void 0 ? round42(baseEval.dealIrr) : null,
      p50DealIrr,
      wacc,
      hurdleRate,
      year3Roic,
      year3RoicSpreadVsWacc: round42(year3Roic - wacc),
      premiumPaidM,
      synergiesNeededM: premiumPaidM,
      synergyCoverageRatio,
      synergyCoverageSentence: buildSynergyCoverageSentence({
        premiumPaidM,
        pvSynergiesM,
        synergyCoverageRatio,
        currencySymbol
      }),
      cvar5NpvM,
      epsAccretionY1Pct: baseEval.epsAccretionY1Pct !== null && baseEval.epsAccretionY1Pct !== void 0 ? round23(baseEval.epsAccretionY1Pct) : null,
      epsAccretionY2Pct: baseEval.epsAccretionY2Pct !== null && baseEval.epsAccretionY2Pct !== void 0 ? round23(baseEval.epsAccretionY2Pct) : null,
      isPublicTarget: Boolean(graph.model.isPublicTarget),
      currencySymbol
    };
  }
  const probabilityEstimate = buildHonestProbabilityBand(pHurdleMet, trials);
  const gate = evaluateGate({
    thresholds: meta.thresholds,
    pHurdleMet,
    cvar5UpsidePct,
    drivers: resolvedDrivers,
    acquirerMetrics
  });
  const naiveNormalCvar5UpsidePct = computeNaiveNormalCvar5(
    graph,
    resolvedDrivers,
    seed,
    Math.min(trials, 2e3)
  );
  const uncorrelatedSensitivity = computeUncorrelatedSensitivity(
    meta,
    graph,
    resolvedDrivers,
    df,
    seed,
    Math.min(trials, 1500)
  );
  const breakevens = computeBreakevens({
    meta,
    graph,
    resolvedDrivers,
    tornado,
    nodeSamples,
    currentPHurdle: pHurdleMet,
    currentCvar5: cvar5UpsidePct
  });
  const verdictSentence = buildPlainVerdictSentence({
    meta,
    gateStatus: gate.gateStatus,
    pHurdleMet,
    cvar5UpsidePct,
    gateProofs: gate.gateProofs,
    openBlockerCount: gate.openBlockerCount,
    staleNodeCount: gate.staleNodeCount,
    acquirerMetrics
  });
  const durationMs = round23(performance.now() - startTime);
  return {
    thesisId: meta.id,
    computedAt: new Date(nowMs).toISOString(),
    durationMs,
    trials,
    degreesOfFreedom: df,
    seed,
    matrixRepaired,
    choleskyLower: choleskyLower.map((row) => row.map(round42)),
    correlationMatrix: correlationMatrix.map((row) => row.map(round42)),
    nodeKeys,
    baseTargetPrice: round23(baseEval.targetPrice),
    baseUpsidePct: round23(baseEval.upsidePct),
    p10Price,
    p50Price,
    p90Price,
    p10UpsidePct,
    p50UpsidePct,
    p90UpsidePct,
    pHurdleMet,
    probabilityEstimate,
    acquirerMetrics,
    uncorrelatedSensitivity,
    cvar5UpsidePct,
    naiveNormalCvar5UpsidePct,
    gateStatus: gate.gateStatus,
    verdictSentence,
    gateProofs: gate.gateProofs,
    histogram,
    tornado,
    breakevens,
    drivers: resolvedDrivers.map((d) => d.snapshot),
    openBlockerCount: gate.openBlockerCount,
    staleNodeCount: gate.staleNodeCount,
    appliedShocks
  };
}

// src/engine/cases/broadcom-vmware.json
var broadcom_vmware_default = {
  id: "deal-avgo-vmw",
  code: "AVGO-VMW",
  title: "Broadcom / VMware",
  sector: "Software (System & Application)",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-05-26",
  closedDate: "2023-11-22",
  dealDescription: "Cash-and-stock acquisition at $142.50 cash or 0.2520 Broadcom shares (~$61.0B equity plus ~$8.0B VMware net debt assumed = ~$69.0B EV). Broadcom publicly targeted ~$8.5B of pro forma EBITDA within three years. Illustrative case built from May 26, 2022 announcement and VMware FY2022 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Broadcom / VMware Merger Announcement & Form 8-K",
      date: "2022-05-26",
      facts: "$142.50 cash or 0.2520 AVGO shares (~$61B equity + ~$8B VMware net debt assumed); ~$8.5B pro forma EBITDA target within 3 years."
    },
    {
      document: "VMware FY2022 Form 10-K",
      date: "2022-03-24",
      facts: "FY2022 revenue $12,851M; operating income $2,389M; subscription & SaaS transition underway."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (System & Application)",
    currentPrice: 142.5,
    sharesOutstandingM: 428.1,
    equityPurchasePriceM: 61e3,
    netDebtAssumedM: 8e3,
    netDebtM: 8e3,
    transactionFeesM: 400,
    baseRevenueM: 12851,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 3400,
    runRateRevenueSynergiesM: 400,
    synergyPhaseIn: [0.3, 0.65, 1, 1, 1],
    costToAchieveM: 1300,
    taxRate: 0.16,
    daPctOfRevenue: 0.059,
    capexPctOfRevenue: 0.03,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 0
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.065,
      downsideValue: 0.02,
      upsideValue: 0.11,
      minValue: -0.08,
      maxValue: 0.22,
      tooltip: "VMware enterprise infrastructure and VCF subscription transition growth from $12,851M FY2022 base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "VMware FY2022 Form 10-K: FY2022 revenue $12,851M (+9% YoY)"
      }
    },
    {
      key: "ebitda_margin",
      label: "Standalone EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.31,
      downsideValue: 0.26,
      upsideValue: 0.36,
      minValue: 0.15,
      maxValue: 0.48,
      tooltip: "VMware FY2022 cash EBITDA margin (~31.0%, anchored to FY2022 Form 10-K $3,937M free cash flow and $12,851M revenue; GAAP operating margin was 18.6% after $1.1B stock-based comp).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "VMware FY2022 Form 10-K: Revenue $12,851M, operating cash flow $4,317M, FCF $3,937M (30.6% FCF margin; ~31% cash EBITDA)"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0934,
      downsideValue: 0.11,
      upsideValue: 0.08,
      minValue: 0.06,
      maxValue: 0.15,
      tooltip: "Industry cost of capital for Software (System & Application).",
      source: {
        kind: "damodaran",
        label: "Industry data, Damodaran Jan 2026",
        citation: "NYU Stern wacc.html: Software (System & Application), 309 firms, WACC 9.34%"
      }
    },
    {
      key: "synergy_realization",
      label: "Synergy Plan Toward $8.5B EBITDA Target",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.65,
      upsideValue: 1.15,
      minValue: 0.2,
      maxValue: 1.35,
      tooltip: "Share of Broadcom's targeted ~$3.4B annual operating cost savings and $400M revenue synergies toward its $8.5B Year-3 pro forma EBITDA target.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Broadcom May 26, 2022 announcement: ~$8.5B pro forma EBITDA target within 3 years (cash cost savings phase-in is an assumption)"
      }
    },
    {
      key: "customer_retention",
      label: "Enterprise Subscription Renewal Rate",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.88,
      upsideValue: 1.05,
      minValue: 0.7,
      maxValue: 1.1,
      tooltip: "Enterprise customer retention through perpetual-to-subscription VCF bundle transition.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models customer churn sensitivity during licensing transition"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.015,
      upsideValue: 0.032,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Perpetual post-forecast cash flow growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.35,
      rationale: "Subscription software operating leverage raises margins as top-line scales."
    },
    {
      fromKey: "customer_retention",
      toKey: "synergy_realization",
      rho: 0.3,
      rationale: "Aggressive pricing/cost rationalization must balance enterprise renewal rates."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Higher enterprise financing costs slow IT infrastructure spending."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "synergy_realization",
      summary: "Audit Year-3 $8.5B pro forma EBITDA bridge (SG&A consolidation and R&D focus)",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    },
    {
      nodeKey: "customer_retention",
      summary: "Assess top-500 enterprise renewal risk on perpetual-to-subscription shift",
      initialState: "verified",
      impactLevel: "high",
      isCritical: true
    }
  ]
};

// src/engine/cases/microsoft-activision.json
var microsoft_activision_default = {
  id: "deal-msft-atvi",
  code: "MSFT-ATVI",
  title: "Microsoft / Activision Blizzard",
  sector: "Software (Entertainment)",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-01-18",
  closedDate: "2023-10-13",
  dealDescription: "All-cash acquisition at $95.00 per share (~$68.7B net of Activision cash; ~$75.4B equity less ~$6.7B net cash). Illustrative case built from Activision Blizzard FY2021 Form 10-K, DEF 14A, and Microsoft January 18, 2022 announcement. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Microsoft / Activision Blizzard Merger Announcement & Form 8-K",
      date: "2022-01-18",
      facts: "$95.00/share all-cash; ~$68.7B net of Activision cash (~$75.4B equity less ~$6.7B net cash)."
    },
    {
      document: "Activision Blizzard FY2021 Form 10-K",
      date: "2022-02-25",
      facts: "FY2021 net revenues $8,803M, GAAP operating income $3,259M, net income $2,699M, cash & short-term investments $10.6B vs $3.6B long-term debt."
    },
    {
      document: "Activision Blizzard Proxy Statement (DEF 14A)",
      date: "2022-03-21",
      facts: "Board fairness opinion and long-range standalone financial projections."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (Entertainment)",
    currentPrice: 95,
    sharesOutstandingM: 793.7,
    equityPurchasePriceM: 75400,
    netDebtAssumedM: -6700,
    netDebtM: -6700,
    transactionFeesM: 300,
    baseRevenueM: 8803,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 600,
    runRateRevenueSynergiesM: 1800,
    synergyPhaseIn: [0.2, 0.5, 0.85, 1, 1],
    costToAchieveM: 500,
    taxRate: 0.19,
    daPctOfRevenue: 0.035,
    capexPctOfRevenue: 0.03,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.09,
      downsideValue: 0.03,
      upsideValue: 0.15,
      minValue: -0.1,
      maxValue: 0.3,
      tooltip: "Activision Blizzard FY2021 revenue grew ~9% YoY ($8,803M vs $8,086M FY2020); 5Y growth reflects franchise cadence and mobile.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Activision Blizzard FY2021 Form 10-K (p. 43): Net revenues $8,803M (+8.9% YoY)"
      }
    },
    {
      key: "ebitda_margin",
      label: "EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.392,
      downsideValue: 0.31,
      upsideValue: 0.45,
      minValue: 0.15,
      maxValue: 0.58,
      tooltip: "FY2021 operating income $3,259M (37.0% EBIT margin) plus D&A implies ~39.2% EBITDA margin.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Activision Blizzard FY2021 Form 10-K: Operating income $3,259M on $8,803M revenue"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0844,
      downsideValue: 0.102,
      upsideValue: 0.072,
      minValue: 0.055,
      maxValue: 0.15,
      tooltip: "Industry cost of capital for Software (Entertainment).",
      source: {
        kind: "damodaran",
        label: "Industry data, Damodaran Jan 2026",
        citation: "NYU Stern wacc.html: Software (Entertainment), 77 firms, WACC 8.44%"
      }
    },
    {
      key: "synergy_realization",
      label: "Game Pass & Cloud Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.55,
      upsideValue: 1.25,
      minValue: 0.15,
      maxValue: 1.5,
      tooltip: "Realization of cross-platform Game Pass distribution and studio cost efficiencies.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative synergy schedule ($600M cost, $1.8B revenue at 5Y phase-in); not disclosed in filing"
      }
    },
    {
      key: "customer_retention",
      label: "Regulatory Remedy & Console Access Retention",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.85,
      upsideValue: 1.04,
      minValue: 0.65,
      maxValue: 1.1,
      tooltip: "Impact of UK CMA cloud streaming divestiture and 10-year console parity commitments.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models regulatory remedy impact (UK CMA / US FTC review)"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.03,
      downsideValue: 0.02,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Perpetual post-forecast cash flow growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "High fixed game-development costs create strong operating leverage on franchise sales."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Tighter consumer spending and higher rates tend to move together."
    },
    {
      fromKey: "customer_retention",
      toKey: "synergy_realization",
      rho: 0.45,
      rationale: "Cloud gaming regulatory remedies directly affect Game Pass distribution synergies."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Review UK CMA cloud gaming remedy and Ubisoft streaming rights carve-out",
      initialState: "flagged",
      impactLevel: "high",
      isCritical: true
    },
    {
      nodeKey: "rev_cagr",
      summary: "Validate Call of Duty 10-year Sony PlayStation parity economics",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/novo-catalent.json
var novo_catalent_default = {
  id: "deal-novo-ctlt",
  code: "NOVO-CTLT",
  title: "Novo Holdings / Catalent (Cross-Border FX)",
  sector: "Drugs (Pharmaceutical)",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2024-02-05",
  closedDate: "2024-12-18",
  dealDescription: "Cross-border all-cash buyout at $63.50/share ($16.5B enterprise value; ~$11.5B equity + ~$5.0B net debt) with $11.0B transfer of 3 fill-finish manufacturing sites (Italy, US, Belgium) to Novo Nordisk and EUR/USD operating exposure. Illustrative case built from Feb 5, 2024 announcement and Catalent FY2023 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Novo Holdings / Catalent Merger Announcement & Form 8-K",
      date: "2024-02-05",
      facts: "$63.50/share all-cash; $16.5B enterprise value; $11.0B onward sale of 3 fill-finish sites (Anagni, Bloomington, Brussels) to Novo Nordisk."
    },
    {
      document: "Catalent FY2023 Form 10-K",
      date: "2023-12-29",
      facts: "FY2023 net revenue $4,280M; Adjusted EBITDA $714M (16.7% margin); total debt ~$5.0B."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Drugs (Pharmaceutical)",
    currentPrice: 63.5,
    sharesOutstandingM: 181.1,
    equityPurchasePriceM: 11500,
    netDebtAssumedM: 5e3,
    netDebtM: 5e3,
    transactionFeesM: 200,
    baseRevenueM: 4280,
    forecastYears: 5,
    baseFxRate: 0.92,
    currencyPair: "EUR/USD",
    reportingCurrency: "USD",
    localCurrency: "EUR",
    runRateCostSynergiesM: 350,
    runRateRevenueSynergiesM: 950,
    synergyPhaseIn: [0.2, 0.55, 0.85, 1, 1],
    costToAchieveM: 400,
    taxRate: 0.21,
    daPctOfRevenue: 0.06,
    capexPctOfRevenue: 0.08,
    nwcPctOfDeltaRevenue: 0.04,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Fill-Finish Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.11,
      downsideValue: 0.04,
      upsideValue: 0.17,
      minValue: -0.05,
      maxValue: 0.28,
      tooltip: "GLP-1 sterile fill-finish capacity ramp from Catalent FY2023 base ($4,280M).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Catalent FY2023 Form 10-K: Net revenue $4,280M"
      }
    },
    {
      key: "ebitda_margin",
      label: "CDMO Adjusted EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.24,
      downsideValue: 0.167,
      upsideValue: 0.3,
      minValue: 0.1,
      maxValue: 0.4,
      tooltip: "Normalized CDMO utilization margin recovering from FY2023 trough of 16.7% ($714M).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Catalent FY2023 Form 10-K: FY2023 Adjusted EBITDA $714M (16.7%); recovery is an analyst estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0785,
      downsideValue: 0.095,
      upsideValue: 0.068,
      minValue: 0.05,
      maxValue: 0.14,
      tooltip: "Pharmaceutical cost of capital.",
      source: {
        kind: "damodaran",
        label: "Industry data, Damodaran Jan 2026",
        citation: "NYU Stern wacc.html: Drugs (Pharmaceutical), 228 firms, WACC 7.85%"
      }
    },
    {
      key: "fx_rate",
      label: "EUR/USD Exchange Rate",
      kind: "macro",
      unit: "fx_rate",
      baseValue: 0.92,
      downsideValue: 1.02,
      upsideValue: 0.84,
      minValue: 0.72,
      maxValue: 1.25,
      tooltip: "Cross-border EUR/USD translation across European and US fill-finish sites.",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Spot EUR/USD near February 2024 announcement (~0.92)"
      }
    },
    {
      key: "synergy_realization",
      label: "Fill-Finish Capacity Utilization Synergy",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.65,
      upsideValue: 1.2,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: "Realization of dedicated GLP-1 fill-finish throughput across Anagni, Bloomington, and Brussels sites.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative capacity-synergy schedule; not disclosed in filing"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.015,
      upsideValue: 0.035,
      minValue: 5e-3,
      maxValue: 0.04,
      tooltip: "Long-term perpetual manufacturing cash flow growth.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.45,
      rationale: "Sterile fill-finish plants have high fixed overhead; utilization lifts margins directly."
    },
    {
      fromKey: "wacc",
      toKey: "fx_rate",
      rho: 0.2,
      rationale: "US rate increases strengthen USD against EUR."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "ebitda_margin",
      summary: "Verify FDA remediation closure at Bloomington and Brussels sterile fill-finish plants",
      initialState: "verified",
      impactLevel: "medium",
      isCritical: true
    }
  ]
};

// src/engine/cases/pfizer-seagen.json
var pfizer_seagen_default = {
  id: "deal-pfe-sgen",
  code: "PFE-SGEN",
  title: "Pfizer / Seagen",
  sector: "Drugs (Biotechnology)",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2023-03-13",
  closedDate: "2023-12-14",
  dealDescription: "All-cash acquisition at $229.00 per share (~$43.0B enterprise value), financed largely with $31.0B of new long-term debt (May 2023 bond offering). Illustrative case built from Pfizer & Seagen March 13, 2023 press release, Seagen FY2022 Form 10-K ($1,962M revenue), and Pfizer FY2023 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Pfizer / Seagen Merger Announcement & Form 8-K",
      date: "2023-03-13",
      facts: "$229/share cash (~$43B EV); Pfizer projected >$10B risk-adjusted 2030 revenue and ~$1B cost efficiencies in Year 3 post-close."
    },
    {
      document: "Pfizer Senior Notes Offering (Form 424B2) & FY2023 Form 10-K",
      date: "2023-12-14",
      facts: "$31B new long-term debt issued May 2023 to fund acquisition; deal completed December 14, 2023."
    },
    {
      document: "Seagen FY2022 Form 10-K",
      date: "2023-02-15",
      facts: "FY2022 total revenue $1,962M across Padcev, Adcetris, Tukysa, Tivdak, and royalty streams."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Drugs (Biotechnology)",
    currentPrice: 229,
    sharesOutstandingM: 187.8,
    equityPurchasePriceM: 43e3,
    netDebtAssumedM: 0,
    netDebtM: 0,
    transactionFeesM: 350,
    baseRevenueM: 2200,
    forecastYears: 7,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 1e3,
    runRateRevenueSynergiesM: 1200,
    synergyPhaseIn: [0.2, 0.55, 1, 1, 1, 1, 1],
    costToAchieveM: 600,
    taxRate: 0.15,
    daPctOfRevenue: 0.04,
    capexPctOfRevenue: 0.05,
    nwcPctOfDeltaRevenue: 0.08,
    hurdleRiskPremium: 5e-3,
    financingDebtM: 31e3,
    financingInterestRate: 0.051
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "7Y Oncology Revenue CAGR (to 2030)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.24,
      downsideValue: 0.14,
      upsideValue: 0.31,
      minValue: 0,
      maxValue: 0.42,
      tooltip: "Implied CAGR from ~$2.2B (2023) toward Pfizer's >$10B 2030 risk-adjusted revenue target across ADC portfolio.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Pfizer Mar 13, 2023 announcement: >$10B risk-adjusted 2030 revenue goal from ~$2.2B 2023 base"
      }
    },
    {
      key: "ebitda_margin",
      label: "Commercial Oncology EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.3359,
      downsideValue: 0.22,
      upsideValue: 0.44,
      minValue: 0.05,
      maxValue: 0.55,
      tooltip: "Mature pharma commercial EBITDA margin as ADC portfolio scales.",
      source: {
        kind: "damodaran",
        label: "Industry data, Damodaran Jan 2026",
        citation: "NYU Stern margin.html: Drugs (Pharmaceutical), 228 firms, EBITDA/Sales 33.59%"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0849,
      downsideValue: 0.105,
      upsideValue: 0.072,
      minValue: 0.055,
      maxValue: 0.15,
      tooltip: "Biotechnology cost of capital.",
      source: {
        kind: "damodaran",
        label: "Industry data, Damodaran Jan 2026",
        citation: "NYU Stern wacc.html: Drugs (Biotechnology), 496 firms, WACC 8.49%"
      }
    },
    {
      key: "synergy_realization",
      label: "Cost & Commercial Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.6,
      upsideValue: 1.2,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: "Realization of Pfizer's stated ~$1B Year-3 cost efficiencies and global oncology commercial reach.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Pfizer Mar 13, 2023 press release: ~$1B expected cost efficiencies in Year 3 post-close"
      }
    },
    {
      key: "customer_retention",
      label: "Clinical Pipeline & Padcev/Adcetris Probability",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.72,
      upsideValue: 1.15,
      minValue: 0.45,
      maxValue: 1.3,
      tooltip: "Clinical trial readout and label-expansion risk across late-stage ADC oncology assets.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models biotech clinical approval and commercial uptake dispersion"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.01,
      upsideValue: 0.035,
      minValue: 0,
      maxValue: 0.04,
      tooltip: "Post-2030 terminal cash flow growth reflecting patent lifecycle.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Pharma patent-cliff moderated terminal growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "customer_retention",
      toKey: "rev_cagr",
      rho: 0.5,
      rationale: "Oncology clinical label expansions directly drive 2030 revenue trajectory."
    },
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "High gross-margin oncology drugs scale EBITDA margin rapidly with volume."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.15,
      rationale: "Higher financing costs weigh on R&D reinvestment capacity."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Review Phase 3 EV-302 Padcev first-line bladder cancer data and FTC divestiture scope",
      initialState: "in_progress",
      impactLevel: "medium",
      isCritical: false
    },
    {
      nodeKey: "wacc",
      summary: "Verify $31B acquisition debt tranche covenant headroom and rating-agency impact",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/presets.ts
var DEFAULT_SIMULATION_TRIALS = 5e3;
var DEFAULT_DEGREES_OF_FREEDOM = 5;
var DEFAULT_SIMULATION_SEED = 20261222;
var PUBLIC_CASE_DISCLAIMER = "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.";
var PUBLIC_FILING_CASES = [
  broadcom_vmware_default,
  pfizer_seagen_default,
  microsoft_activision_default,
  novo_catalent_default
];
function stdDevFromDamodaranOrRange(key, unit, downside, upside, industryName) {
  const damo = buildDamodaranDefaults(industryName);
  if (key === "wacc") return damo.waccStdDev;
  if (key === "ebitda_margin") return damo.ebitdaMarginStdDev;
  if (key === "rev_cagr") return damo.revenueCagrStdDev;
  if (key === "term_growth") return 3e-3;
  if (key === "fx_rate") return Number((Math.abs(upside - downside) / 3.29).toFixed(4));
  const span = Math.abs(upside - downside);
  return Number(Math.max(unit === "percent" ? 0.01 : 0.04, span / 3.29).toFixed(4));
}
function buildDealFromPublicCase(caseDef, projectKey, nowIso, ticketStartIdx) {
  const meta = {
    id: caseDef.id,
    code: caseDef.code,
    title: caseDef.title,
    sector: caseDef.sector,
    dealDescription: caseDef.dealDescription,
    disclaimer: caseDef.disclaimer || PUBLIC_CASE_DISCLAIMER,
    template: "ma_acquirer",
    projectKey,
    icIssueKey: `${projectKey}-${ticketStartIdx}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    thresholds: {
      targetUpsidePct: 0,
      minHurdleProbability: 0.6,
      driftHurdleProbability: 0.75,
      maxCvar5LossPct: 25,
      blockOnCriticalJira: true,
      requirePositiveNpv: true,
      diligenceRules: {
        ...DEFAULT_DILIGENCE_IMPACT_RULES,
        staleWideningEnabled: false
      }
    },
    ...caseDef.code === "AVGO-VMW" ? {
      postCloseMilestones: [
        {
          id: "ms-avgo-y1",
          title: "Year-1 SG&A and go-to-market consolidation",
          category: "cost_synergy",
          promisedAmountM: 1800,
          deliveredAmountM: 1450,
          targetDate: "Year 1",
          status: "on_track",
          notes: "From Broadcom May 26, 2022 announcement ($8.5B pro forma EBITDA target within 3 years).",
          updatedAt: nowIso
        },
        {
          id: "ms-avgo-y2",
          title: "Year-2 VMware Cloud Foundation subscription licensing migration",
          category: "revenue_synergy",
          promisedAmountM: 2600,
          deliveredAmountM: 1200,
          targetDate: "Year 2",
          status: "on_track",
          notes: "Perpetual-to-subscription conversion across enterprise accounts.",
          updatedAt: nowIso
        },
        {
          id: "ms-avgo-y3",
          title: "Year-3 pro forma EBITDA bridge completion ($8.5B run-rate)",
          category: "financial_target",
          promisedAmountM: 4100,
          deliveredAmountM: 0,
          targetDate: "Year 3",
          status: "on_track",
          notes: "Full run-rate EBITDA target within 3 years of close.",
          updatedAt: nowIso
        }
      ]
    } : {}
  };
  let nextTicket = ticketStartIdx + 1;
  const nodes = caseDef.drivers.map((d) => {
    const tasks = caseDef.diligenceTasks.filter((t) => t.nodeKey === d.key);
    return {
      id: `${caseDef.id}-${d.key}`,
      key: d.key,
      label: d.label,
      kind: d.kind,
      unit: d.unit,
      baseValue: d.baseValue,
      downsideValue: d.downsideValue,
      upsideValue: d.upsideValue,
      stdDev: stdDevFromDamodaranOrRange(
        d.key,
        d.unit,
        d.downsideValue,
        d.upsideValue,
        caseDef.model.industryName ?? caseDef.sector
      ),
      minValue: d.minValue,
      maxValue: d.maxValue,
      tooltip: d.tooltip,
      source: d.source,
      lastVerifiedAt: nowIso,
      ttlDays: d.key === "term_growth" ? 90 : 30,
      jiraBindings: tasks.map((t) => ({
        issueKey: `${projectKey}-${nextTicket++}`,
        summary: t.summary,
        statusName: t.initialState === "verified" ? "Done" : t.initialState === "flagged" ? "Flagged" : "In Progress",
        diligenceState: t.initialState,
        impactLevel: t.impactLevel,
        isCritical: t.isCritical,
        varianceMultiplier: t.initialState === "verified" ? 1 : DILIGENCE_MULTIPLIERS[t.initialState],
        updatedAt: nowIso
      }))
    };
  });
  const graph = {
    thesisId: caseDef.id,
    model: { ...caseDef.model },
    nodes,
    correlations: [...caseDef.correlations],
    updatedAt: nowIso
  };
  return { meta, graph };
}
function createDemoThesis(projectKey = "CD", nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
  return buildDealFromPublicCase(broadcom_vmware_default, projectKey, nowIso, 1);
}
function createPortfolioDemoDeals(projectKey = "CD", nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
  let cursor = 1;
  return PUBLIC_FILING_CASES.map((caseDef) => {
    const built = buildDealFromPublicCase(caseDef, projectKey, nowIso, cursor);
    cursor += 1 + caseDef.diligenceTasks.length;
    return built;
  });
}
function createTemplateThesis(template, projectKey = "CD", nowIso = (/* @__PURE__ */ new Date()).toISOString(), idOverride) {
  const id = idOverride || `deal-${template}-${Date.now().toString(36)}`;
  const damo = buildDamodaranDefaults("Software (System & Application)");
  if (template === "ma_acquirer" || template === "dcf_fx") {
    const base = createDemoThesis(projectKey, nowIso);
    return {
      meta: {
        ...base.meta,
        id,
        title: "Enterprise Software Acquisition",
        code: "NEW-ACQ",
        isDemo: false,
        disclaimer: void 0,
        icIssueKey: void 0
      },
      graph: {
        ...base.graph,
        thesisId: id,
        nodes: base.graph.nodes.map((n) => ({
          ...n,
          id: `${id}-${n.key}`,
          jiraBindings: []
        }))
      }
    };
  }
  if (template === "ev_ebitda_fx") {
    const meta2 = {
      id,
      code: "MULT-ACQ",
      title: "EV / EBITDA Acquisition Case",
      sector: damo.industry,
      template: "ev_ebitda_fx",
      projectKey,
      createdAt: nowIso,
      updatedAt: nowIso,
      thresholds: {
        targetUpsidePct: 15,
        minHurdleProbability: 0.6,
        driftHurdleProbability: 0.75,
        maxCvar5LossPct: 22,
        blockOnCriticalJira: true
      }
    };
    const graph2 = {
      thesisId: id,
      updatedAt: nowIso,
      model: {
        type: "ev_ebitda_fx",
        currencySymbol: "$",
        currentPrice: 28,
        sharesOutstandingM: 120,
        netDebtM: 350,
        baseRevenueM: 1200,
        forecastYears: 3,
        baseFxRate: 1,
        currencyPair: "DOMESTIC",
        reportingCurrency: "USD",
        localCurrency: "USD"
      },
      nodes: [
        {
          id: `${id}-rev_cagr`,
          key: "rev_cagr",
          label: "3Y Revenue Growth (CAGR)",
          kind: "operating",
          unit: "percent",
          baseValue: 0.11,
          downsideValue: 0.05,
          upsideValue: 0.17,
          stdDev: damo.revenueCagrStdDev,
          minValue: -0.1,
          maxValue: 0.35,
          tooltip: "3-year revenue CAGR.",
          source: { kind: "analyst", label: "Analyst estimate" },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: []
        },
        {
          id: `${id}-ebitda_margin`,
          key: "ebitda_margin",
          label: "EBITDA Margin",
          kind: "operating",
          unit: "percent",
          baseValue: damo.ebitdaMargin,
          downsideValue: damo.ebitdaMargin - 0.05,
          upsideValue: damo.ebitdaMargin + 0.05,
          stdDev: damo.ebitdaMarginStdDev,
          minValue: 0.08,
          maxValue: 0.6,
          tooltip: "Steady-state EBITDA margin.",
          source: {
            kind: "damodaran",
            label: "Industry data, Damodaran Jan 2026",
            citation: damo.citationMargin
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: []
        },
        {
          id: `${id}-exit_multiple`,
          key: "exit_multiple",
          label: "Exit EV/EBITDA Multiple",
          kind: "valuation",
          unit: "multiple",
          baseValue: 11.5,
          downsideValue: 8.5,
          upsideValue: 14.5,
          stdDev: 1.4,
          minValue: 5,
          maxValue: 22,
          tooltip: "Terminal exit multiple.",
          source: { kind: "assumption", label: "Assumption" },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: []
        },
        {
          id: `${id}-wacc`,
          key: "wacc",
          label: "Discount Rate (WACC)",
          kind: "macro",
          unit: "percent",
          baseValue: damo.wacc,
          downsideValue: damo.wacc + 0.015,
          upsideValue: damo.wacc - 0.01,
          stdDev: damo.waccStdDev,
          minValue: 0.05,
          maxValue: 0.16,
          tooltip: "Cost of capital.",
          source: {
            kind: "damodaran",
            label: "Industry data, Damodaran Jan 2026",
            citation: damo.citationWacc
          },
          lastVerifiedAt: nowIso,
          ttlDays: 30,
          jiraBindings: []
        }
      ],
      correlations: [
        {
          fromKey: "rev_cagr",
          toKey: "exit_multiple",
          rho: 0.45,
          rationale: "Faster growth supports higher exit valuation multiples."
        },
        {
          fromKey: "wacc",
          toKey: "exit_multiple",
          rho: -0.45,
          rationale: "Higher discount rates compress exit multiples."
        }
      ]
    };
    return { meta: meta2, graph: graph2 };
  }
  const meta = {
    id,
    code: "CRED-DEAL",
    title: "Leveraged Financing Coverage Case",
    sector: damo.industry,
    template: "credit_coverage",
    projectKey,
    createdAt: nowIso,
    updatedAt: nowIso,
    thresholds: {
      targetUpsidePct: 10,
      minHurdleProbability: 0.65,
      driftHurdleProbability: 0.8,
      maxCvar5LossPct: 20,
      blockOnCriticalJira: true
    }
  };
  const graph = {
    thesisId: id,
    updatedAt: nowIso,
    model: {
      type: "credit_coverage",
      currencySymbol: "$",
      currentPrice: 3,
      sharesOutstandingM: 1,
      netDebtM: 1200,
      baseRevenueM: 1100,
      forecastYears: 1,
      baseFxRate: 1,
      currencyPair: "DOMESTIC",
      reportingCurrency: "USD",
      localCurrency: "USD"
    },
    nodes: [
      {
        id: `${id}-rev_cagr`,
        key: "rev_cagr",
        label: "1Y Revenue Growth",
        kind: "operating",
        unit: "percent",
        baseValue: 0.07,
        downsideValue: -0.02,
        upsideValue: 0.14,
        stdDev: 0.04,
        minValue: -0.25,
        maxValue: 0.3,
        tooltip: "Next-12-month revenue growth.",
        source: { kind: "analyst", label: "Analyst estimate" },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: []
      },
      {
        id: `${id}-ebitda_margin`,
        key: "ebitda_margin",
        label: "EBITDA Margin",
        kind: "operating",
        unit: "percent",
        baseValue: 0.28,
        downsideValue: 0.21,
        upsideValue: 0.34,
        stdDev: 0.03,
        minValue: 0.08,
        maxValue: 0.55,
        tooltip: "Operating EBITDA margin.",
        source: { kind: "analyst", label: "Analyst estimate" },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: []
      },
      {
        id: `${id}-interest_rate`,
        key: "interest_rate",
        label: "Debt Interest Rate",
        kind: "macro",
        unit: "percent",
        baseValue: damo.costOfDebt,
        downsideValue: damo.costOfDebt + 0.02,
        upsideValue: Math.max(0.03, damo.costOfDebt - 0.01),
        stdDev: 8e-3,
        minValue: 0.025,
        maxValue: 0.14,
        tooltip: "Blended acquisition debt interest rate.",
        source: {
          kind: "damodaran",
          label: "Industry data, Damodaran Jan 2026",
          citation: damo.citationWacc
        },
        lastVerifiedAt: nowIso,
        ttlDays: 30,
        jiraBindings: []
      }
    ],
    correlations: [
      {
        fromKey: "interest_rate",
        toKey: "rev_cagr",
        rho: -0.3,
        rationale: "Tighter credit conditions weigh on demand."
      }
    ]
  };
  return { meta, graph };
}

// src/backend/orchestrator.ts
var AUTO_REVERT_COOLDOWN_MS = 2e4;
function isDoneOrApprovalStatus(statusName, statusCategoryKey) {
  if ((statusCategoryKey ?? "").toLowerCase() === "done") return true;
  const s = (statusName ?? "").trim().toLowerCase();
  if (!s) return false;
  return s === "done" || s.includes("approved") || s.includes("approve") || s === "closed" || s === "completed" || s === "complete" || s === "signed";
}
function gateLabelWords(status) {
  if (status === "CLEARED") return "Clears hurdle";
  if (status === "DRIFT") return "At risk";
  return "Blocked";
}
function shortenDriverForSummary(label) {
  const lower = label.toLowerCase();
  if (lower.includes("revenue cagr") || lower.includes("revenue growth")) return "Revenue growth";
  if (lower.includes("ebitda margin")) return "EBITDA margin";
  if (lower.includes("wacc") || lower.includes("discount rate")) return "Discount rate";
  if (lower.includes("eur/usd")) return "EUR/USD";
  if (lower.includes("usd/eur")) return "USD/EUR";
  if (lower.includes("synergy")) return "Synergy realization";
  if (lower.includes("regulatory")) return "Regulatory remedy";
  if (lower.includes("pipeline")) return "Clinical pipeline";
  if (lower.includes("cash flow") || lower.includes("fcf")) return "Cash flow conversion";
  if (lower.includes("terminal growth")) return "Terminal growth";
  return label;
}
function shortenTicketSummary(summary) {
  const cleaned = summary.replace(/^(Verify|Audit|Confirm|Review|Check)\s+/i, "").replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const words = cleaned.split(/\s+/);
  const short = words.slice(0, 4).join(" ");
  return short.length > 0 ? short : summary;
}
function formatThresholdBrief(value, unit) {
  if (unit === "percent") return `${(value * 100).toFixed(1)}%`;
  if (unit === "fx_rate") return value.toFixed(2);
  if (unit === "multiple" || unit === "ratio") return `${value.toFixed(2)}x`;
  if (unit === "currency") return `$${value.toFixed(2)}`;
  return value.toFixed(2);
}
function extractPrimaryBlocker(meta, graph, result) {
  if (result.gateStatus === "CLEARED") {
    return "";
  }
  if (graph) {
    for (const node of graph.nodes) {
      const flagged = node.jiraBindings.find(
        (b) => b.diligenceState === "flagged" && b.isCritical
      );
      if (flagged) {
        return `${shortenTicketSummary(flagged.summary)} flagged`;
      }
    }
  }
  const jiraFail = result.gateProofs.find(
    (p) => p.id === "rule_critical_jira" && p.status === "fail"
  );
  if (jiraFail?.linkedIssueKeys?.length) {
    return `${jiraFail.linkedIssueKeys[0]} flagged`;
  }
  const probRule = result.gateProofs.find((p) => p.id === "rule_hurdle_prob");
  if (probRule?.status === "fail") {
    const topRecovery = result.breakevens?.find(
      (b) => b.failureMode === "needs_recovery" && b.breakevenValue !== null
    );
    if (topRecovery && topRecovery.breakevenValue !== null) {
      const name = shortenDriverForSummary(topRecovery.label);
      const val = formatThresholdBrief(topRecovery.breakevenValue, topRecovery.unit);
      return topRecovery.direction === "above" ? `${name} below ${val}` : `${name} above ${val}`;
    }
    return `Chance of clearing below ${Math.round(meta.thresholds.minHurdleProbability * 100)}%`;
  }
  const cvarRule = result.gateProofs.find((p) => p.id === "rule_cvar5");
  if (cvarRule?.status === "fail") {
    return `Downside case worse than -${Math.abs(meta.thresholds.maxCvar5LossPct).toFixed(0)}%`;
  }
  if (probRule?.status === "warn") {
    return `Chance of clearing below ${Math.round(meta.thresholds.driftHurdleProbability * 100)}%`;
  }
  if (cvarRule?.status === "warn") {
    return `Downside case near -${Math.abs(meta.thresholds.maxCvar5LossPct).toFixed(0)}% limit`;
  }
  const staleRule = result.gateProofs.find(
    (p) => p.id === "rule_freshness" && p.status !== "pass"
  );
  if (staleRule) {
    return "Assumptions need re-verification";
  }
  return "Review required";
}
var HurdleOrchestrator = class {
  store;
  client;
  nowMs;
  constructor(options = {}) {
    this.store = options.store ?? new HurdleStore();
    this.client = options.client ?? createDefaultProductClient();
    this.nowMs = options.nowMs ?? (() => Date.now());
  }
  async listThesisSummaries() {
    const ids = await this.store.listThesisIds();
    const pairs = await Promise.all(
      ids.map(async (id) => {
        const [meta, graph, latest, trail] = await Promise.all([
          this.store.getMeta(id),
          this.store.getGraph(id),
          this.store.getLatestResult(id),
          this.store.getAuditTrail(id)
        ]);
        return { meta, graph, latest, trail };
      })
    );
    const summaries = [];
    for (const { meta, graph, latest, trail } of pairs) {
      if (!meta || !latest) continue;
      const head = trail[trail.length - 1];
      const hasActiveOverride = Boolean(
        meta.activeOverride && head && meta.activeOverride.snapshotHash === head.hash
      );
      summaries.push({
        id: meta.id,
        code: meta.code,
        title: meta.title,
        sector: meta.sector,
        template: meta.template,
        projectKey: meta.projectKey,
        icIssueKey: meta.icIssueKey,
        confluencePageId: meta.confluencePageId,
        confluenceSpaceKey: meta.confluenceSpaceKey,
        gateStatus: latest.gateStatus,
        verdictSentence: latest.verdictSentence,
        primaryBlocker: extractPrimaryBlocker(meta, graph, latest),
        pHurdleMet: latest.pHurdleMet,
        cvar5UpsidePct: latest.cvar5UpsidePct,
        baseUpsidePct: latest.baseUpsidePct,
        openBlockerCount: latest.openBlockerCount,
        staleNodeCount: latest.staleNodeCount,
        updatedAt: meta.updatedAt,
        isDemo: meta.isDemo,
        autoRevertEnabled: meta.autoRevertEnabled !== false,
        hasActiveOverride
      });
    }
    summaries.sort((a, b) => {
      if (a.code === "AVGO-VMW") return -1;
      if (b.code === "AVGO-VMW") return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
    return summaries;
  }
  async resolveThesisId(context) {
    if (context.thesisId) {
      const exists = await this.store.getMeta(context.thesisId);
      if (exists) return exists.id;
    }
    if (context.issueKey) {
      const mapped = await this.store.findThesisIdByIssue(context.issueKey);
      if (mapped) {
        const exists = await this.store.getMeta(mapped);
        if (exists) return exists.id;
      }
    }
    if (context.contentId) {
      const mapped = await this.store.findThesisIdByPage(context.contentId);
      if (mapped) {
        const exists = await this.store.getMeta(mapped);
        if (exists) return exists.id;
      }
    }
    const ids = await this.store.listThesisIds();
    if (context.projectKey) {
      for (const id of ids) {
        const meta = await this.store.getMeta(id);
        if (meta && meta.projectKey.toUpperCase() === context.projectKey.toUpperCase()) {
          return meta.id;
        }
      }
    }
    return ids[0] ?? null;
  }
  async getThesisBundle(thesisId) {
    return this.store.getBundle(thesisId);
  }
  async verifyAuditTrail(thesisId) {
    const log = await this.store.getAuditLog(thesisId);
    return verifyAuditChain(log.snapshots, log.anchorPrevHash);
  }
  async getChangesSinceLastReview(thesisId) {
    const [graph, trail] = await Promise.all([
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!graph || trail.length === 0) return null;
    const latest = trail[trail.length - 1];
    let anchor = trail[0];
    for (let i = trail.length - 2; i >= 0; i--) {
      if (trail[i].isCommitteeReview) {
        anchor = trail[i];
        break;
      }
    }
    return diffAuditSnapshots(anchor, latest, graph);
  }
  async markCommitteeReview(thesisId, reviewLabel, actor = "committee") {
    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const reviewCount = previousTrail.filter((s) => s.isCommitteeReview).length + 1;
    const label = reviewLabel?.trim() || `Committee Review #${reviewCount}`;
    const snap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: "manual",
      actor,
      summary: `Marked ${label} baseline (${gateLabelWords(latest.gateStatus)}, ${(latest.pHurdleMet * 100).toFixed(0)}% chance of clearing)`,
      timestamp: nowIso,
      isCommitteeReview: true,
      reviewLabel: label
    });
    const nextMeta = {
      ...meta,
      lastReviewSequence: snap.sequence,
      updatedAt: nowIso
    };
    let bundle = await this.store.saveBundle(nextMeta, graph, latest, snap);
    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: `${label} (${gateLabelWords(latest.gateStatus)})`,
      decisionSummary: `Committee recorded review snapshot #${snap.sequence} for ${nextMeta.title} (${nextMeta.code}).`,
      actorLabel: sanitizeActorReference(actor),
      snapshotSequence: snap.sequence,
      auditHash: snap.hash
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const withPage = {
        ...nextMeta,
        decisionRecordPageId: decisionPageId
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }
    return bundle;
  }
  async recordCommitteeOverride(thesisId, reason, actor = "committee") {
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      throw new Error(
        "A written justification (at least 5 characters) is required to record a committee override."
      );
    }
    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const overrideSnap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: "manual",
      actor,
      summary: `Committee override recorded: "${trimmed}"`,
      timestamp: nowIso
    });
    const safeActor = sanitizeActorReference(actor);
    const activeOverride = {
      snapshotSequence: overrideSnap.sequence,
      snapshotHash: overrideSnap.hash,
      reason: trimmed,
      actor: safeActor,
      recordedAt: nowIso
    };
    const nextMeta = {
      ...meta,
      activeOverride,
      updatedAt: nowIso
    };
    let bundle = await this.store.saveBundle(
      nextMeta,
      graph,
      latest,
      overrideSnap
    );
    if (nextMeta.icIssueKey) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result: latest,
        prevGateStatus: latest.gateStatus,
        triggerLabel: "Committee Override Recorded",
        detailLine: `Override valid for snapshot #${overrideSnap.sequence} only: "${trimmed}". Any assumption or Jira change automatically revokes this override.`,
        auditHash: overrideSnap.hash,
        snapshotSequence: overrideSnap.sequence
      });
    }
    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: "Committee Override Recorded",
      decisionSummary: `Committee recorded a written override for ${nextMeta.title} (${nextMeta.code}) on snapshot #${overrideSnap.sequence}.`,
      actorLabel: safeActor,
      snapshotSequence: overrideSnap.sequence,
      auditHash: overrideSnap.hash,
      overrideReason: trimmed
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const withPage = {
        ...nextMeta,
        decisionRecordPageId: decisionPageId
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }
    return bundle;
  }
  async clearCommitteeOverride(thesisId, actor = "committee") {
    const [meta, graph, latest, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const nowIso = new Date(this.nowMs()).toISOString();
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const snap = createAuditSnapshot({
      thesisId,
      result: latest,
      graph,
      previousSnapshot,
      triggerSource: "manual",
      actor,
      summary: "Committee override cleared; standard approval gate re-enforced",
      timestamp: nowIso
    });
    const nextMeta = {
      ...meta,
      activeOverride: void 0,
      updatedAt: nowIso
    };
    let bundle = await this.store.saveBundle(nextMeta, graph, latest, snap);
    const decisionPageId = await this.tryUpsertDecisionRecordPage({
      meta: nextMeta,
      result: latest,
      decisionTitle: `Override Cleared (${gateLabelWords(latest.gateStatus)})`,
      decisionSummary: `Committee cleared its override on ${nextMeta.title} (${nextMeta.code}); standard approval gate re-enforced on snapshot #${snap.sequence}.`,
      actorLabel: sanitizeActorReference(actor),
      snapshotSequence: snap.sequence,
      auditHash: snap.hash
    });
    if (decisionPageId && decisionPageId !== nextMeta.decisionRecordPageId) {
      const withPage = {
        ...nextMeta,
        decisionRecordPageId: decisionPageId
      };
      await this.store.saveMeta(withPage);
      bundle = { ...bundle, meta: withPage };
    }
    return bundle;
  }
  async previewShock(thesisId, shocks, options = {}) {
    const [meta, graph] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId)
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    return runSimulation(
      meta,
      graph,
      {
        trials: options.trials ?? DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: options.degreesOfFreedom ?? DEFAULT_DEGREES_OF_FREEDOM,
        seed: options.seed ?? DEFAULT_SIMULATION_SEED,
        shocks,
        triggerSource: options.triggerSource ?? "shock_lab"
      },
      this.nowMs()
    );
  }
  async commitShock(thesisId, shocks, options = {}) {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const triggerSource = options.triggerSource ?? "shock_lab";
    const actor = options.actor ?? "analyst";
    const result = runSimulation(
      meta,
      graph,
      {
        trials: options.trials ?? DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: options.degreesOfFreedom ?? DEFAULT_DEGREES_OF_FREEDOM,
        seed: options.seed ?? DEFAULT_SIMULATION_SEED,
        shocks,
        triggerSource,
        actor,
        note: options.note
      },
      now
    );
    const updatedMeta = {
      ...meta,
      activeOverride: void 0,
      updatedAt: nowIso
    };
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const shockDesc = shocks.length > 0 ? shocks.map(
      (s) => `${s.nodeKey} ${s.delta >= 0 ? "+" : ""}${s.delta}${s.mode === "relative_pct" ? "%" : ""}`
    ).join(", ") : "baseline reset (no shocks)";
    const summary = options.note ? `${options.note} (${shockDesc})` : `Saved scenario: ${shockDesc}`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph,
      previousSnapshot,
      triggerSource,
      actor,
      summary,
      timestamp: nowIso
    });
    const bundle = await this.store.saveBundle(
      updatedMeta,
      graph,
      result,
      auditSnapshot
    );
    await this.syncJiraEntityProperty(updatedMeta, result);
    const gateChanged = previousSnapshot !== void 0 && previousSnapshot.gateStatus !== result.gateStatus;
    if (updatedMeta.icIssueKey && (options.postJiraComment === true || options.postJiraComment !== false && gateChanged)) {
      await this.tryPostGateComment({
        meta: updatedMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: `Scenario Stress-Test (${triggerSource})`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    if (updatedMeta.confluencePageId && options.postConfluenceComment !== false && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: updatedMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash
      });
    }
    return bundle;
  }
  async updateNodeAssumption(thesisId, input, actor = "analyst") {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Assumption node "${input.nodeKey}" not found in deal "${thesisId}".`
      );
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const target = graph.nodes[nodeIdx];
    const updatedNode = {
      ...target,
      ...input.baseValue !== void 0 && Number.isFinite(input.baseValue) ? { baseValue: input.baseValue } : {},
      ...input.downsideValue !== void 0 && Number.isFinite(input.downsideValue) ? { downsideValue: input.downsideValue } : {},
      ...input.upsideValue !== void 0 && Number.isFinite(input.upsideValue) ? { upsideValue: input.upsideValue } : {},
      ...input.stdDev !== void 0 && Number.isFinite(input.stdDev) && input.stdDev >= 0 ? { stdDev: input.stdDev } : {},
      ...input.ttlDays !== void 0 && Number.isFinite(input.ttlDays) && input.ttlDays > 0 ? { ttlDays: Math.round(input.ttlDays) } : {},
      ...input.markVerified || input.baseValue !== void 0 ? { lastVerifiedAt: nowIso } : {}
    };
    const nextNodes = [...graph.nodes];
    nextNodes[nodeIdx] = updatedNode;
    const nextGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso
    };
    const nextMeta = {
      ...meta,
      activeOverride: void 0,
      updatedAt: nowIso
    };
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: "manual",
        actor
      },
      now
    );
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = input.markVerified ? `Verified and updated "${updatedNode.label}" (${updatedNode.key})` : `Updated "${updatedNode.label}" (${updatedNode.key}) to ${updatedNode.baseValue}`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource: "manual",
      actor,
      summary,
      timestamp: nowIso
    });
    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot
    );
    await this.syncJiraEntityProperty(nextMeta, result);
    const gateChanged = previousSnapshot !== void 0 && previousSnapshot.gateStatus !== result.gateStatus;
    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: "Assumption Updated",
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash
      });
    }
    return bundle;
  }
  async createAndBindDiligenceTask(input, actor = "analyst", triggerSource = "manual") {
    const resolvedId = await this.resolveThesisId({ thesisId: input.thesisId });
    if (!resolvedId) {
      throw new Error("No active deal found. Seed or create a deal first.");
    }
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(resolvedId),
      this.store.getGraph(resolvedId),
      this.store.getAuditTrail(resolvedId)
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${resolvedId}" not found.`);
    }
    const nodeIdx = graph.nodes.findIndex((n) => n.key === input.nodeKey);
    if (nodeIdx === -1) {
      throw new Error(
        `Driver "${input.nodeKey}" not found in deal "${meta.code}".`
      );
    }
    const targetNode = graph.nodes[nodeIdx];
    const isCritical = Boolean(input.isCritical);
    const downsideHaircutPct = input.downsideHaircutPct ?? 0;
    const issueTypeId = await discoverCreateIssueTypeId(
      meta.projectKey,
      this.client
    );
    const created = await createJiraIssue(
      {
        projectKey: meta.projectKey,
        issueTypeId,
        summary: input.summary,
        description: buildDiligenceDescriptionAdf({
          thesisTitle: meta.title,
          thesisCode: meta.code,
          nodeKey: targetNode.key,
          nodeLabel: targetNode.label,
          isCritical,
          downsideHaircutPct
        }),
        labels: [
          "hurdle-diligence",
          `hurdle-${targetNode.key.replace(/_/g, "-")}`,
          ...isCritical ? ["hurdle-critical"] : []
        ]
      },
      this.client
    );
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const newBinding = {
      issueKey: created.key,
      summary: input.summary,
      statusName: "To Do",
      diligenceState: "in_progress",
      isCritical,
      varianceMultiplier: DILIGENCE_MULTIPLIERS.in_progress,
      downsideHaircutPct,
      updatedAt: nowIso
    };
    const nextNodes = [...graph.nodes];
    nextNodes[nodeIdx] = {
      ...targetNode,
      jiraBindings: [...targetNode.jiraBindings, newBinding]
    };
    const nextGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso
    };
    const nextMeta = {
      ...meta,
      activeOverride: void 0,
      updatedAt: nowIso
    };
    const latestPrev = await this.store.getLatestResult(resolvedId);
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev?.appliedShocks ?? [],
        triggerSource,
        actor
      },
      now
    );
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = `Bound new Jira diligence check ${created.key} ("${input.summary}") to ${targetNode.label}`;
    const auditSnapshot = createAuditSnapshot({
      thesisId: resolvedId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource,
      actor,
      summary,
      timestamp: nowIso
    });
    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot
    );
    await this.syncJiraEntityProperty(nextMeta, result);
    if (nextMeta.icIssueKey && previousSnapshot && previousSnapshot.gateStatus !== result.gateStatus) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot.gateStatus,
        triggerLabel: `New Diligence Check (${created.key})`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    return { issueKey: created.key, bundle };
  }
  async refreshJiraBindings(thesisId, actor = "system", forceRecompute = false) {
    const [meta, graph, latestPrev, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latestPrev) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const issueCache = /* @__PURE__ */ new Map();
    const uniqueKeys2 = /* @__PURE__ */ new Set();
    for (const node of graph.nodes) {
      for (const b of node.jiraBindings) {
        uniqueKeys2.add(b.issueKey.toUpperCase());
      }
    }
    await Promise.all(
      Array.from(uniqueKeys2).map(async (key) => {
        try {
          const issue = await getJiraIssue(key, this.client);
          issueCache.set(key, issue);
        } catch {
          issueCache.set(key, null);
        }
      })
    );
    const updatedKeys = [];
    const nextNodes = graph.nodes.map((node) => {
      const nextBindings = node.jiraBindings.map((binding) => {
        const live = issueCache.get(binding.issueKey.toUpperCase());
        if (!live) return binding;
        const classified = classifyJiraIssueState(live, now);
        const merged = mergeClassifiedIntoBinding(binding, classified);
        if (merged.changed) {
          updatedKeys.push(binding.issueKey.toUpperCase());
        }
        return merged.binding;
      });
      return { ...node, jiraBindings: nextBindings };
    });
    if (updatedKeys.length === 0 && !forceRecompute) {
      return {
        changed: false,
        updatedKeys: [],
        bundle: { meta, graph, latest: latestPrev, auditTrail: previousTrail }
      };
    }
    const nextGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso
    };
    const nextMeta = {
      ...meta,
      ...updatedKeys.length > 0 ? { activeOverride: void 0 } : {},
      updatedAt: nowIso
    };
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev.appliedShocks,
        triggerSource: "jira_event",
        actor
      },
      now
    );
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const dedupedKeys = Array.from(new Set(updatedKeys));
    const summary = dedupedKeys.length > 0 ? `Synced live Jira diligence state for ${dedupedKeys.join(", ")}` : "Recomputed deal against live Jira diligence state";
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource: "jira_event",
      actor,
      summary,
      timestamp: nowIso
    });
    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot
    );
    await this.syncJiraEntityProperty(nextMeta, result);
    const gateChanged = previousSnapshot !== void 0 && previousSnapshot.gateStatus !== result.gateStatus;
    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: "Live Jira Diligence Sync",
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash
      });
    }
    return { changed: true, updatedKeys: dedupedKeys, bundle };
  }
  async syncFromConfluenceMemo(thesisId, overridePageId, actor = "analyst") {
    const [meta, graph, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const pageId = overridePageId ?? meta.confluencePageId;
    if (!pageId) {
      throw new Error(
        `Deal "${meta.code}" is not linked to a Confluence memo page yet.`
      );
    }
    const page = await getConfluencePage(pageId, this.client);
    const parsed = parseConfluenceAssumptionTable(page.storageValue);
    if (parsed.rows.length === 0) {
      throw new Error(
        parsed.warnings[0] ?? `No structured assumption table found on Confluence page "${page.title}".`
      );
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const updatedNodeKeys = [];
    const addedNodeKeys = [];
    const linkedIssueKeys = /* @__PURE__ */ new Set();
    const warnings = [...parsed.warnings];
    const nextNodes = graph.nodes.map((n) => ({
      ...n,
      jiraBindings: [...n.jiraBindings]
    }));
    for (const row of parsed.rows) {
      let existingIdx = nextNodes.findIndex((n) => n.key === row.key);
      if (existingIdx === -1) {
        nextNodes.push({
          id: `node-${row.key}`,
          key: row.key,
          label: row.label,
          kind: row.kind,
          unit: row.unit,
          baseValue: row.baseValue,
          downsideValue: row.downsideValue,
          upsideValue: row.upsideValue,
          stdDev: row.stdDev,
          tooltip: `Synced from Confluence memo "${page.title}".`,
          lastVerifiedAt: nowIso,
          ttlDays: row.ttlDays ?? 30,
          jiraBindings: []
        });
        existingIdx = nextNodes.length - 1;
        addedNodeKeys.push(row.key);
      } else {
        const cur = nextNodes[existingIdx];
        nextNodes[existingIdx] = {
          ...cur,
          label: row.label || cur.label,
          baseValue: row.baseValue,
          downsideValue: row.downsideValue,
          upsideValue: row.upsideValue,
          stdDev: row.stdDev > 0 ? row.stdDev : cur.stdDev,
          ttlDays: row.ttlDays ?? cur.ttlDays,
          lastVerifiedAt: nowIso
        };
        updatedNodeKeys.push(row.key);
      }
      const targetNode = nextNodes[existingIdx];
      const existingKeys = new Set(
        targetNode.jiraBindings.map((b) => b.issueKey.toUpperCase())
      );
      for (const issueKey of row.linkedIssueKeys) {
        linkedIssueKeys.add(issueKey);
        if (existingKeys.has(issueKey)) continue;
        try {
          const liveIssue = await getJiraIssue(issueKey, this.client);
          const classified = classifyJiraIssueState(liveIssue, now);
          targetNode.jiraBindings.push({
            issueKey: classified.issueKey,
            summary: classified.summary,
            statusName: classified.statusName,
            diligenceState: classified.diligenceState,
            isCritical: targetNode.kind === "macro" || targetNode.kind === "binary_catalyst",
            varianceMultiplier: classified.varianceMultiplier,
            downsideHaircutPct: 0,
            updatedAt: classified.updatedAt
          });
          existingKeys.add(issueKey);
        } catch {
          warnings.push(
            `Could not read Jira issue ${issueKey} referenced in Confluence table.`
          );
        }
      }
    }
    const nextMeta = {
      ...meta,
      confluencePageId: page.id,
      activeOverride: void 0,
      updatedAt: nowIso
    };
    const nextGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso
    };
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: "confluence_sync",
        actor
      },
      now
    );
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const summary = `Re-read ${updatedNodeKeys.length} driver(s) from Confluence memo "${page.title}"`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource: "confluence_sync",
      actor,
      summary,
      timestamp: nowIso
    });
    const bundle = await this.store.saveBundle(
      nextMeta,
      nextGraph,
      result,
      auditSnapshot
    );
    await this.syncJiraEntityProperty(nextMeta, result);
    const gateChanged = previousSnapshot !== void 0 && previousSnapshot.gateStatus !== result.gateStatus;
    if (nextMeta.icIssueKey && gateChanged) {
      await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        triggerLabel: `Confluence Memo Re-Read ("${page.title}")`,
        detailLine: summary,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    if (nextMeta.confluencePageId && gateChanged) {
      await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus: previousSnapshot?.gateStatus,
        detailLine: summary,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash
      });
    }
    return {
      ok: true,
      pageId: page.id,
      pageTitle: page.title,
      updatedNodeKeys,
      addedNodeKeys,
      linkedIssueKeys: Array.from(linkedIssueKeys),
      bundle,
      warnings
    };
  }
  async createFromTemplate(input, actor = "analyst") {
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    const uniqueId = `deal-${input.template.replace(/_/g, "-")}-${now.toString(36)}`;
    const seed = createTemplateThesis(
      input.template,
      input.projectKey,
      nowIso,
      uniqueId
    );
    const meta = {
      ...seed.meta,
      ...input.title ? { title: input.title } : {},
      ...input.code ? { code: input.code } : {},
      isDemo: false
    };
    const result = runSimulation(
      meta,
      seed.graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: "manual",
        actor
      },
      now
    );
    const genesis = createAuditSnapshot({
      thesisId: meta.id,
      result,
      graph: seed.graph,
      triggerSource: "manual",
      actor,
      summary: `Created ${meta.code} deal from ${meta.template} model`,
      timestamp: nowIso,
      isCommitteeReview: true,
      reviewLabel: "Initial Baseline"
    });
    const metaWithReview = {
      ...meta,
      lastReviewSequence: genesis.sequence
    };
    return this.store.saveBundle(metaWithReview, seed.graph, result, genesis);
  }
  /**
   * Toggles the zero-setup auto-revert guard for one deal or across all deals.
   */
  async setAutoRevertGuard(thesisId, enabled) {
    const ids = thesisId === "all" ? await this.store.listThesisIds() : [thesisId];
    let updatedCount = 0;
    const nowIso = new Date(this.nowMs()).toISOString();
    for (const id of ids) {
      const meta = await this.store.getMeta(id);
      if (!meta) continue;
      await this.store.saveMeta({
        ...meta,
        autoRevertEnabled: enabled,
        updatedAt: nowIso
      });
      updatedCount += 1;
    }
    return { ok: true, updatedCount, autoRevertEnabled: enabled };
  }
  /**
   * Event handler for Forge `avi:jira:updated:issue`.
   * - On deal IC tickets:
   *   1) Zero-setup auto-revert guard: if moved to Done/Approved while BLOCKED without
   *      a valid active override and guard is enabled, moves the ticket back to its
   *      previous status and posts a plain-English explanation comment.
   *   2) If moved into a "Review" status, auto-tags a Committee Review snapshot anchor.
   * - On bound diligence tickets: recomputes 5,000-trial Cholesky simulation + CRN breakevens,
   *   updates Jira entity property for JQL, appends SHA-256 snapshot, posts plain-English
   *   gate note to Jira IC ticket and Confluence footer comment (never rewriting the memo body).
   */
  async handleJiraIssueUpdatedEvent(event) {
    const rawKey = event?.issue?.key;
    if (!rawKey) {
      return { handled: false, changed: false, reason: "missing_issue_key" };
    }
    const issueKey = rawKey.toUpperCase();
    const thesisId = await this.store.findThesisIdByIssue(issueKey);
    if (!thesisId) {
      return {
        handled: false,
        changed: false,
        issueKey,
        reason: "untracked_issue"
      };
    }
    const [meta, graph, latestPrev, previousTrail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latestPrev) {
      return {
        handled: false,
        changed: false,
        thesisId,
        issueKey,
        reason: "thesis_not_found"
      };
    }
    if (meta.icIssueKey && meta.icIssueKey.toUpperCase() === issueKey) {
      const statusChange = event.changelog?.items?.find(
        (item) => (item.field ?? "").toLowerCase() === "status"
      );
      const fromStatus = statusChange?.fromString?.trim() || void 0;
      const toStatus = statusChange?.toString?.trim() || event.issue?.fields?.status?.name?.trim() || void 0;
      const toCatKey = event.issue?.fields?.status?.statusCategory?.key;
      if (statusChange && isDoneOrApprovalStatus(toStatus, toCatKey) && !isDoneOrApprovalStatus(fromStatus, void 0)) {
        if (meta.autoRevertEnabled === false) {
          return {
            handled: true,
            changed: false,
            thesisId,
            issueKey,
            prevGateStatus: latestPrev.gateStatus,
            nextGateStatus: latestPrev.gateStatus,
            autoReverted: false,
            reason: "auto_revert_disabled"
          };
        }
        const head = previousTrail[previousTrail.length - 1];
        const hasValidOverride = Boolean(
          meta.activeOverride && head && meta.activeOverride.snapshotHash === head.hash
        );
        if (latestPrev.gateStatus === "BLOCKED" && !hasValidOverride) {
          const now2 = this.nowMs();
          const lastRevertMs = await this.store.getRevertCooldown(issueKey);
          if (typeof lastRevertMs === "number" && now2 - lastRevertMs < AUTO_REVERT_COOLDOWN_MS) {
            return {
              handled: true,
              changed: false,
              thesisId,
              issueKey,
              prevGateStatus: latestPrev.gateStatus,
              nextGateStatus: latestPrev.gateStatus,
              autoReverted: false,
              reason: "auto_revert_cooldown"
            };
          }
          await this.store.setRevertCooldown(issueKey, now2);
          const revertRes = await transitionJiraIssueToStatus(
            issueKey,
            fromStatus ?? "In Review",
            this.client
          );
          const primaryReason = extractPrimaryBlocker(meta, graph, latestPrev);
          const formattedReason = primaryReason.endsWith(".") ? primaryReason : `${primaryReason}.`;
          let autoRevertCommentPosted = false;
          try {
            const adf = buildAutoRevertAdfComment({
              reverted: revertRes.transitioned,
              targetStatus: revertRes.statusName,
              dealCode: meta.code,
              reason: formattedReason
            });
            autoRevertCommentPosted = await postJiraComment(
              issueKey,
              adf,
              this.client
            );
          } catch {
            autoRevertCommentPosted = false;
          }
          return {
            handled: true,
            changed: revertRes.transitioned,
            thesisId,
            issueKey,
            prevGateStatus: latestPrev.gateStatus,
            nextGateStatus: latestPrev.gateStatus,
            autoReverted: revertRes.transitioned,
            revertedToStatus: revertRes.statusName,
            autoRevertCommentPosted,
            reason: revertRes.transitioned ? "auto_reverted_blocked_deal" : "auto_revert_transition_unavailable"
          };
        }
        return {
          handled: true,
          changed: false,
          thesisId,
          issueKey,
          prevGateStatus: latestPrev.gateStatus,
          nextGateStatus: latestPrev.gateStatus,
          autoReverted: false,
          reason: hasValidOverride ? "approved_with_override" : "deal_not_blocked"
        };
      }
      const newStatus = (statusChange?.toString ?? "").toLowerCase();
      if (newStatus.includes("review") || newStatus.includes("committee") || newStatus.includes("in progress")) {
        const now2 = this.nowMs();
        const lastRevertMs = await this.store.getRevertCooldown(issueKey);
        if (typeof lastRevertMs === "number" && now2 - lastRevertMs < AUTO_REVERT_COOLDOWN_MS) {
          return {
            handled: true,
            changed: false,
            thesisId,
            issueKey,
            reason: "ignored_post_revert_event"
          };
        }
        await this.markCommitteeReview(
          thesisId,
          `Committee Review (${statusChange?.toString ?? "Status update"})`,
          event.atlassianId ?? "jira-trigger"
        );
        return {
          handled: true,
          changed: true,
          thesisId,
          issueKey,
          reviewTagged: true,
          reason: "auto_tagged_committee_review"
        };
      }
      return {
        handled: false,
        changed: false,
        thesisId,
        issueKey,
        reason: "ic_ticket_self_update"
      };
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    let liveIssue;
    try {
      liveIssue = await getJiraIssue(issueKey, this.client);
    } catch {
      liveIssue = event.issue;
    }
    const classified = classifyJiraIssueState(liveIssue, now);
    let anyChanged = false;
    const affectedNodeLabels = [];
    const nextNodes = graph.nodes.map((node) => {
      let nodeTouched = false;
      const nextBindings = node.jiraBindings.map((binding) => {
        if (binding.issueKey.toUpperCase() !== issueKey) {
          return binding;
        }
        const merged = mergeClassifiedIntoBinding(binding, classified);
        if (merged.changed) {
          anyChanged = true;
          nodeTouched = true;
        }
        return merged.binding;
      });
      if (nodeTouched) {
        affectedNodeLabels.push(node.label);
      }
      return { ...node, jiraBindings: nextBindings };
    });
    if (!anyChanged) {
      return {
        handled: true,
        changed: false,
        thesisId,
        issueKey,
        prevGateStatus: latestPrev.gateStatus,
        nextGateStatus: latestPrev.gateStatus,
        reason: "no_diligence_state_change"
      };
    }
    const nextGraph = {
      ...graph,
      nodes: nextNodes,
      updatedAt: nowIso
    };
    const nextMeta = {
      ...meta,
      activeOverride: void 0,
      // Any live diligence shift invalidates a stale committee override
      updatedAt: nowIso
    };
    const result = runSimulation(
      nextMeta,
      nextGraph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: latestPrev.appliedShocks,
        triggerSource: "jira_event",
        actor: event.atlassianId ?? "jira-trigger"
      },
      now
    );
    const previousSnapshot = previousTrail[previousTrail.length - 1];
    const prevGateStatus = previousSnapshot?.gateStatus ?? latestPrev.gateStatus;
    const nodeText = affectedNodeLabels.join(", ") || "linked driver";
    const reasonSuffix = classified.flaggedReason ? ` (${classified.flaggedReason})` : "";
    const detailLine = `${issueKey} moved to "${classified.statusName}" (${classified.varianceMultiplier.toFixed(2)}x uncertainty range on ${nodeText}${reasonSuffix}). Worst-5% average shifted from ${latestPrev.cvar5UpsidePct.toFixed(1)}% to ${result.cvar5UpsidePct.toFixed(1)}%.`;
    const auditSnapshot = createAuditSnapshot({
      thesisId,
      result,
      graph: nextGraph,
      previousSnapshot,
      triggerSource: "jira_event",
      actor: event.atlassianId ?? "jira-trigger",
      summary: detailLine,
      timestamp: nowIso
    });
    await this.store.saveBundle(nextMeta, nextGraph, result, auditSnapshot);
    await this.syncJiraEntityProperty(nextMeta, result);
    const gateChanged = prevGateStatus !== result.gateStatus;
    const shouldComment = Boolean(nextMeta.icIssueKey) && (gateChanged || classified.diligenceState === "flagged" || classified.diligenceState === "verified");
    let commentPosted = false;
    if (shouldComment && nextMeta.icIssueKey) {
      commentPosted = await this.tryPostGateComment({
        meta: nextMeta,
        result,
        prevGateStatus,
        triggerLabel: `Diligence Ticket Updated (${issueKey})`,
        detailLine,
        auditHash: auditSnapshot.hash,
        snapshotSequence: auditSnapshot.sequence
      });
    }
    let confluenceCommentPosted = false;
    if (nextMeta.confluencePageId && gateChanged) {
      confluenceCommentPosted = await this.tryPostConfluenceFooterNote({
        meta: nextMeta,
        result,
        prevGateStatus,
        detailLine,
        snapshotSequence: auditSnapshot.sequence,
        auditHash: auditSnapshot.hash
      });
    }
    return {
      handled: true,
      changed: true,
      thesisId,
      issueKey,
      prevGateStatus,
      nextGateStatus: result.gateStatus,
      commentPosted,
      confluenceCommentPosted
    };
  }
  async syncJiraEntityProperty(meta, result) {
    if (!meta.icIssueKey) return false;
    return setJiraIssueGateProperty(
      meta.icIssueKey,
      {
        gate: gateLabelWords(result.gateStatus),
        rawStatus: result.gateStatus,
        chanceOfClearing: Math.round(result.pHurdleMet * 1e3) / 10,
        cvar5: result.cvar5UpsidePct,
        openBlockers: result.openBlockerCount,
        updatedAt: result.computedAt
      },
      this.client
    );
  }
  async tryPostGateComment(params) {
    if (!params.meta.icIssueKey) return false;
    try {
      const adf = buildGateTransitionAdfComment(params);
      return await postJiraComment(params.meta.icIssueKey, adf, this.client);
    } catch {
      return false;
    }
  }
  /**
   * Records or updates a post-approval synergy / integration milestone ("Promised vs delivered")
   * and optionally creates a linked Jira integration ticket.
   */
  async savePostCloseMilestone(thesisId, input) {
    const [meta, graph, latest, trail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const now = this.nowMs();
    const nowIso = new Date(now).toISOString();
    let jiraIssueKey = input.jiraIssueKey?.trim().toUpperCase() || void 0;
    let jiraStatusName;
    if (input.createJiraTicket && !jiraIssueKey) {
      try {
        const issueTypeId = await discoverCreateIssueTypeId(
          meta.projectKey,
          this.client
        );
        const created = await createJiraIssue(
          {
            projectKey: meta.projectKey,
            issueTypeId,
            summary: `[Post-Close] ${input.title} (${meta.code})`,
            description: buildDiligenceDescriptionAdf({
              thesisTitle: meta.title,
              thesisCode: meta.code,
              nodeKey: "post_close",
              nodeLabel: `Post-close milestone (${input.targetDate})`,
              isCritical: false
            }),
            labels: ["hurdle-post-close", "hurdle-synergy"]
          },
          this.client
        );
        jiraIssueKey = created.key;
        jiraStatusName = "To Do";
      } catch {
      }
    } else if (jiraIssueKey) {
      try {
        const issue = await getJiraIssue(jiraIssueKey, this.client);
        jiraStatusName = issue.fields?.status?.name ?? void 0;
      } catch {
      }
    }
    const existing = meta.postCloseMilestones ?? [];
    const targetId = input.id || `ms-${now.toString(36)}`;
    const nextItem = {
      id: targetId,
      title: input.title.trim(),
      category: input.category,
      promisedAmountM: Number.isFinite(input.promisedAmountM) ? Math.max(0, input.promisedAmountM) : 0,
      deliveredAmountM: Number.isFinite(input.deliveredAmountM) ? Math.max(0, input.deliveredAmountM) : 0,
      targetDate: input.targetDate.trim() || "Year 1",
      jiraIssueKey,
      jiraStatusName,
      status: input.status,
      notes: input.notes?.trim() || void 0,
      updatedAt: nowIso
    };
    const idx = existing.findIndex((m) => m.id === targetId);
    const nextMilestones = idx >= 0 ? existing.map((m, i) => i === idx ? { ...m, ...nextItem } : m) : [...existing, nextItem];
    const nextMeta = {
      ...meta,
      postCloseMilestones: nextMilestones,
      updatedAt: nowIso
    };
    await this.store.saveMeta(nextMeta);
    return { meta: nextMeta, graph, latest, auditTrail: trail };
  }
  /**
   * Syncs live Jira ticket statuses for all post-close integration milestones.
   */
  async syncPostCloseMilestones(thesisId) {
    const [meta, graph, latest, trail] = await Promise.all([
      this.store.getMeta(thesisId),
      this.store.getGraph(thesisId),
      this.store.getLatestResult(thesisId),
      this.store.getAuditTrail(thesisId)
    ]);
    if (!meta || !graph || !latest) {
      throw new Error(`Deal "${thesisId}" not found.`);
    }
    const nowIso = new Date(this.nowMs()).toISOString();
    const milestones = meta.postCloseMilestones ?? [];
    const updated = await Promise.all(
      milestones.map(async (m) => {
        if (!m.jiraIssueKey) return m;
        try {
          const issue = await getJiraIssue(m.jiraIssueKey, this.client);
          const statusName = issue.fields?.status?.name ?? m.jiraStatusName;
          const catKey = (issue.fields?.status?.statusCategory?.key ?? "").toLowerCase();
          const nextStatus = catKey === "done" ? "delivered" : m.status === "delivered" ? "on_track" : m.status;
          return {
            ...m,
            jiraStatusName: statusName,
            status: nextStatus,
            updatedAt: nowIso
          };
        } catch {
          return m;
        }
      })
    );
    const nextMeta = {
      ...meta,
      postCloseMilestones: updated,
      updatedAt: nowIso
    };
    await this.store.saveMeta(nextMeta);
    return { meta: nextMeta, graph, latest, auditTrail: trail };
  }
  /**
   * Writes or updates a clean Confluence Decision Record page on every approval,
   * block, or override when Confluence is available (gracefully skipped on Jira-only sites).
   */
  async tryUpsertDecisionRecordPage(params) {
    try {
      const xhtml = buildDecisionRecordXhtml(params);
      const title = `Decision Record: ${params.meta.title} (${params.meta.code})`;
      if (params.meta.decisionRecordPageId) {
        const existing = await getConfluencePage(
          params.meta.decisionRecordPageId,
          this.client
        );
        const updated = await updateConfluencePage(
          {
            pageId: existing.id,
            title,
            storageValue: xhtml,
            versionMessage: `Hurdle Decision Record (${params.decisionTitle}, Snapshot #${params.snapshotSequence})`
          },
          this.client
        );
        return updated.id;
      }
      const conf = await discoverConfluenceSpaces(this.client);
      if (!conf.available || conf.spaces.length === 0) return void 0;
      const space = (params.meta.confluenceSpaceKey ? conf.spaces.find(
        (s) => s.key.toUpperCase() === params.meta.confluenceSpaceKey?.toUpperCase()
      ) : void 0) ?? conf.spaces.find((s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key)) ?? conf.spaces.find((s) => s.type === "global") ?? conf.spaces[0];
      if (!space) return void 0;
      const created = await createConfluencePage(
        {
          spaceId: space.id,
          title,
          storageValue: xhtml
        },
        this.client
      );
      return created.id;
    } catch {
      return void 0;
    }
  }
  async tryPostConfluenceFooterNote(params) {
    if (!params.meta.confluencePageId) return false;
    const html = buildGateFooterCommentHtml({
      dealTitle: params.meta.title,
      dealCode: params.meta.code,
      gateLabel: gateLabelWords(params.result.gateStatus),
      prevGateLabel: params.prevGateStatus ? gateLabelWords(params.prevGateStatus) : void 0,
      verdictSentence: params.result.verdictSentence ?? `${(params.result.pHurdleMet * 100).toFixed(0)}% chance of clearing hurdle.`,
      detailLine: params.detailLine,
      snapshotSequence: params.snapshotSequence,
      auditHash: params.auditHash
    });
    return postConfluenceFooterComment(
      params.meta.confluencePageId,
      html,
      this.client
    );
  }
};

// src/backend/demoSeed.ts
function gateLabelWords2(status) {
  if (status === "CLEARED") return "Clears hurdle";
  if (status === "DRIFT") return "At risk";
  return "Blocked";
}
async function seedDemoWorkspace(input = {}, actor = "analyst", deps = {}) {
  const store = deps.store ?? new HurdleStore();
  const client = deps.client ?? createDefaultProductClient();
  const now = deps.nowMs ? deps.nowMs() : Date.now();
  const nowIso = new Date(now).toISOString();
  const warnings = [];
  let projectKey = input.projectKey?.trim().toUpperCase();
  if (!projectKey) {
    const projects = await discoverJiraProjects(client);
    if (projects.length === 0) {
      throw new Error(
        "No accessible Jira projects found on this site. Create a Jira project first, then retry Demo Seed."
      );
    }
    projectKey = projects[0].key;
  }
  const existingDemo = await store.getDemoRegistry();
  if (existingDemo) {
    const oldIds = existingDemo.thesisIds ?? [existingDemo.thesisId];
    for (const id of oldIds) {
      await store.deleteThesis(id);
    }
  }
  const issueTypeId = await discoverCreateIssueTypeId(projectKey, client);
  const portfolioSeeds = createPortfolioDemoDeals(projectKey, nowIso);
  const createdIssueKeys = [];
  const allDiligenceKeys = [];
  const seededThesisIds = [];
  let flagshipBundle = null;
  let flagshipIcKey;
  let confluencePageId;
  let confluencePageTitle;
  let confluenceSpaceId;
  let confluenceSpaceKey;
  for (let dealIdx = 0; dealIdx < portfolioSeeds.length; dealIdx++) {
    const seed = portfolioSeeds[dealIdx];
    const isFlagship = dealIdx === 0;
    const icTicket = await createJiraIssue(
      {
        projectKey,
        issueTypeId,
        summary: `[Acquisition Gate] ${seed.meta.title} (${seed.meta.code})`,
        description: buildIcTicketDescriptionAdf(seed.meta),
        labels: ["hurdle-deal-gate", "hurdle-demo"]
      },
      client
    );
    createdIssueKeys.push(icTicket.key);
    if (isFlagship) {
      flagshipIcKey = icTicket.key;
    }
    const updatedNodes = [];
    for (const node of seed.graph.nodes) {
      const updatedBindings = [];
      for (const tpl of node.jiraBindings) {
        const labels = [
          "hurdle-diligence",
          "hurdle-demo",
          `hurdle-${node.key.replace(/_/g, "-")}`,
          ...tpl.isCritical ? ["hurdle-critical"] : [],
          ...tpl.diligenceState === "flagged" ? ["flagged"] : []
        ];
        const created = await createJiraIssue(
          {
            projectKey,
            issueTypeId,
            summary: `[Diligence] ${tpl.summary}`,
            description: buildDiligenceDescriptionAdf({
              thesisTitle: seed.meta.title,
              thesisCode: seed.meta.code,
              nodeKey: node.key,
              nodeLabel: node.label,
              isCritical: tpl.isCritical,
              downsideHaircutPct: tpl.downsideHaircutPct
            }),
            labels
          },
          client
        );
        createdIssueKeys.push(created.key);
        allDiligenceKeys.push(created.key);
        let finalState = tpl.diligenceState;
        let finalStatusName = tpl.statusName;
        if (tpl.diligenceState === "verified") {
          const transition = await transitionJiraIssueToDone(created.key, client);
          if (transition.transitioned) {
            finalState = "verified";
            finalStatusName = transition.statusName;
          } else {
            finalState = "in_progress";
            finalStatusName = transition.statusName;
            warnings.push(
              `Could not auto-transition ${created.key} to Done in ${projectKey}; kept as ${transition.statusName}.`
            );
          }
        } else if (tpl.diligenceState === "flagged") {
          finalState = "flagged";
          finalStatusName = "Flagged";
        } else {
          finalState = "in_progress";
          finalStatusName = "To Do";
        }
        updatedBindings.push({
          ...tpl,
          issueKey: created.key,
          statusName: finalStatusName,
          diligenceState: finalState,
          varianceMultiplier: DILIGENCE_MULTIPLIERS[finalState],
          updatedAt: nowIso
        });
      }
      updatedNodes.push({ ...node, jiraBindings: updatedBindings });
    }
    const meta = {
      ...seed.meta,
      icIssueKey: icTicket.key,
      updatedAt: nowIso
    };
    const graph = {
      ...seed.graph,
      nodes: updatedNodes,
      updatedAt: nowIso
    };
    const baselineResult = runSimulation(
      meta,
      graph,
      {
        trials: DEFAULT_SIMULATION_TRIALS,
        degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
        seed: DEFAULT_SIMULATION_SEED,
        shocks: [],
        triggerSource: "demo_seed",
        actor
      },
      now
    );
    const genesisAudit = createAuditSnapshot({
      thesisId: meta.id,
      result: baselineResult,
      graph,
      triggerSource: "demo_seed",
      actor,
      summary: `Seeded ${meta.code} acquisition baseline (${gateLabelWords2(baselineResult.gateStatus)}, ${(baselineResult.pHurdleMet * 100).toFixed(0)}% chance of clearing)`,
      timestamp: nowIso,
      isCommitteeReview: true,
      reviewLabel: "IC Review #1 (Baseline)"
    });
    await setJiraIssueGateProperty(
      icTicket.key,
      {
        gate: gateLabelWords2(baselineResult.gateStatus),
        rawStatus: baselineResult.gateStatus,
        chanceOfClearing: Math.round(baselineResult.pHurdleMet * 1e3) / 10,
        cvar5: baselineResult.cvar5UpsidePct,
        openBlockers: baselineResult.openBlockerCount,
        updatedAt: baselineResult.computedAt
      },
      client
    );
    let pageMetaPatch = {};
    if (isFlagship && input.includeConfluence !== false) {
      const conf = await discoverConfluenceSpaces(client);
      if (conf.available && conf.spaces.length > 0) {
        const chosenSpace = (input.spaceId ? conf.spaces.find((s) => s.id === input.spaceId) : void 0) ?? (input.spaceKey ? conf.spaces.find(
          (s) => s.key.toUpperCase() === input.spaceKey?.toUpperCase()
        ) : void 0) ?? conf.spaces.find((s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key)) ?? conf.spaces.find((s) => s.type === "global") ?? conf.spaces[0];
        if (chosenSpace) {
          try {
            const provisionalBundle = {
              meta,
              graph,
              latest: baselineResult,
              auditTrail: [genesisAudit]
            };
            const xhtml = buildConfluenceMemoXhtml(
              provisionalBundle,
              genesisAudit.hash
            );
            const uniqueSuffix = nowIso.slice(11, 16).replace(":", "");
            const page = await createConfluencePage(
              {
                spaceId: chosenSpace.id,
                title: `${meta.title} (${meta.code}) - IC Memo [${uniqueSuffix}]`,
                storageValue: xhtml
              },
              client
            );
            confluencePageId = page.id;
            confluencePageTitle = page.title;
            confluenceSpaceId = chosenSpace.id;
            confluenceSpaceKey = chosenSpace.key;
            pageMetaPatch = {
              confluencePageId: page.id,
              confluenceSpaceKey: chosenSpace.key
            };
          } catch (err) {
            warnings.push(
              `Confluence memo creation skipped: ${err instanceof Error ? err.message : "permission denied"}.`
            );
          }
        }
      } else {
        warnings.push(
          "Confluence not detected on this site; running in full Jira-only mode."
        );
      }
    }
    const finalMeta = {
      ...meta,
      ...pageMetaPatch,
      lastReviewSequence: genesisAudit.sequence
    };
    const bundle = await store.saveBundle(
      finalMeta,
      graph,
      baselineResult,
      genesisAudit
    );
    seededThesisIds.push(finalMeta.id);
    if (isFlagship) {
      flagshipBundle = bundle;
    }
  }
  await store.saveDemoRegistry({
    thesisId: seededThesisIds[0],
    thesisIds: seededThesisIds,
    projectKey,
    icIssueKey: flagshipIcKey,
    diligenceIssueKeys: allDiligenceKeys,
    allIssueKeys: createdIssueKeys,
    confluencePageId,
    confluenceSpaceId,
    confluenceSpaceKey,
    seededAt: nowIso
  });
  return {
    ok: true,
    bundle: flagshipBundle,
    createdIssueKeys,
    icIssueKey: flagshipIcKey,
    confluencePageId,
    confluencePageTitle,
    warnings
  };
}

// src/backend/spreadsheetImport.ts
var import_exceljs = __toESM(require("exceljs"));

// src/backend/resolvers.ts
var import_resolver = __toESM(require("@forge/resolver"));

// src/rovo/actions.ts
var NODE_KEY_ALIASES = {
  fx: "fx_rate",
  fxrate: "fx_rate",
  eurusd: "fx_rate",
  usdeur: "fx_rate",
  gbpusd: "fx_rate",
  exchangerate: "fx_rate",
  synergy: "synergy_realization",
  synergies: "synergy_realization",
  synergyrealization: "synergy_realization",
  discountrate: "wacc",
  costofcapital: "wacc",
  revenuecagr: "rev_cagr",
  revenuegrowth: "rev_cagr",
  revcagr: "rev_cagr",
  growth: "rev_cagr",
  margin: "ebitda_margin",
  ebitdamargin: "ebitda_margin",
  fcf: "fcf_conversion",
  fcfconversion: "fcf_conversion",
  terminalgrowth: "term_growth",
  termgrowth: "term_growth",
  retention: "customer_retention",
  customerretention: "customer_retention",
  customers: "customer_retention",
  multiple: "exit_multiple",
  exitmultiple: "exit_multiple",
  evebitda: "exit_multiple",
  interestrate: "interest_rate",
  debtrate: "interest_rate"
};
function round24(n) {
  return Math.round(n * 100) / 100;
}
function roundPctWhole(ratio) {
  return Math.round(ratio * 100);
}
function gateLabelFromStatus(status) {
  if (status === "CLEARED") return "Clears hurdle";
  if (status === "DRIFT") return "At risk";
  return "Blocked";
}
function formatDriverValue(val, unit) {
  if (!Number.isFinite(val)) return "--";
  if (unit === "percent") return `${(val * 100).toFixed(1)}%`;
  if (unit === "bps") return `${Math.round(val * 1e4)} bps`;
  if (unit === "multiple") return `${val.toFixed(2)}x`;
  if (unit === "currency") return `$${val.toFixed(2)}`;
  if (unit === "fx_rate") return val.toFixed(2);
  return `${val.toFixed(2)}x`;
}
function formatThresholdBand(thresholds) {
  const minPct = roundPctWhole(thresholds.minHurdleProbability);
  const targetPct = roundPctWhole(thresholds.driftHurdleProbability);
  const lossLimit = Math.abs(thresholds.maxCvar5LossPct).toFixed(0);
  return `Below ${minPct}% chance of clearing is Blocked; ${minPct}% to ${targetPct}% is At risk; ${targetPct}% or above Clears hurdle (assuming downside case is within -${lossLimit}% and no critical diligence issue is flagged).`;
}
function readString(val) {
  if (typeof val !== "string") return void 0;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : void 0;
}
function readNumber(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const cleaned = val.trim().replace(/,/g, "").replace(/%$/, "");
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return void 0;
}
function readBoolean(val, fallback = false) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "true" || lower === "yes" || lower === "1") return true;
    if (lower === "false" || lower === "no" || lower === "0") return false;
  }
  return fallback;
}
function extractActor(payload, context) {
  const fromContext = readString(context?.accountId);
  if (fromContext) return fromContext;
  const fromPayload = readString(payload.actor);
  if (fromPayload) return fromPayload;
  return "rovo-assistant";
}
function extractContextHints(payload, context) {
  const nestedCtx = payload.context ?? context?.context ?? {};
  const jira = nestedCtx.jira ?? {};
  const confluence = nestedCtx.confluence ?? {};
  return {
    issueKey: readString(payload.issueKey) ?? readString(jira.issueKey),
    projectKey: readString(payload.projectKey) ?? readString(jira.projectKey),
    contentId: readString(payload.contentId) ?? readString(confluence.contentId)
  };
}
async function resolveThesisFlexible(orchestrator, rawThesisRef, payload, context) {
  const ref = readString(rawThesisRef);
  const hints = extractContextHints(payload, context);
  if (ref) {
    const direct = await orchestrator.getThesisBundle(ref);
    if (direct) return direct;
    const summaries = await orchestrator.listThesisSummaries();
    const refLower = ref.toLowerCase();
    const byCode = summaries.find((s) => s.code.toLowerCase() === refLower);
    if (byCode) {
      return await orchestrator.getThesisBundle(byCode.id) ?? null;
    }
    const byTitle = summaries.find(
      (s) => s.title.toLowerCase().includes(refLower)
    );
    if (byTitle) {
      return await orchestrator.getThesisBundle(byTitle.id) ?? null;
    }
  }
  const resolvedId = await orchestrator.resolveThesisId({
    issueKey: hints.issueKey,
    contentId: hints.contentId,
    projectKey: hints.projectKey
  });
  if (!resolvedId) return null;
  return await orchestrator.getThesisBundle(resolvedId) ?? null;
}
function resolveNodeFlexible(graph, rawNodeKey) {
  const raw = readString(rawNodeKey);
  if (!raw) return void 0;
  const lower = raw.toLowerCase();
  const exact = graph.nodes.find((n) => n.key.toLowerCase() === lower);
  if (exact) return exact;
  const snake = lower.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const bySnake = graph.nodes.find((n) => n.key.toLowerCase() === snake);
  if (bySnake) return bySnake;
  const compact = lower.replace(/[^a-z0-9]/g, "");
  const aliasedKey = NODE_KEY_ALIASES[compact];
  if (aliasedKey) {
    const byAlias = graph.nodes.find((n) => n.key === aliasedKey);
    if (byAlias) return byAlias;
  }
  return graph.nodes.find(
    (n) => n.label.toLowerCase().includes(lower) || n.key.toLowerCase().includes(snake)
  );
}
function summarizeResultMetrics(result) {
  return {
    gateStatus: result.gateStatus,
    gateLabel: gateLabelFromStatus(result.gateStatus),
    pHurdleMetPct: roundPctWhole(result.pHurdleMet),
    probabilityEstimate: result.probabilityEstimate ?? null,
    acquirerMetrics: result.acquirerMetrics ?? null,
    uncorrelatedSensitivity: result.uncorrelatedSensitivity ?? null,
    downsideCasePct: round24(result.cvar5UpsidePct),
    cvar5UpsidePct: round24(result.cvar5UpsidePct),
    baseTargetPrice: result.baseTargetPrice,
    baseUpsidePct: result.baseUpsidePct,
    p10Price: result.p10Price,
    p50Price: result.p50Price,
    p90Price: result.p90Price,
    p10UpsidePct: result.p10UpsidePct,
    p50UpsidePct: result.p50UpsidePct,
    p90UpsidePct: result.p90UpsidePct,
    openBlockerCount: result.openBlockerCount,
    staleNodeCount: result.staleNodeCount,
    trials: result.trials,
    degreesOfFreedom: result.degreesOfFreedom,
    seed: result.seed,
    matrixRepaired: result.matrixRepaired,
    durationMs: result.durationMs
  };
}
function noActiveThesisResponse() {
  return {
    ok: false,
    code: "NO_ACTIVE_THESIS",
    message: 'No acquisition deals are stored in Hurdle yet. Open the Hurdle page in Jira and click "Load the demo portfolio" (or create a deal) first.'
  };
}
function createRovoActionHandlers(orchestrator = new HurdleOrchestrator()) {
  return {
    async getThesisState(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const driverByKey = new Map(
        bundle.latest.drivers.map((d) => [d.key, d])
      );
      return {
        ok: true,
        snapshotNumber: head?.sequence ?? auditCheck.checkedCount ?? 1,
        thesis: {
          id: bundle.meta.id,
          code: bundle.meta.code,
          title: bundle.meta.title,
          sector: bundle.meta.sector,
          template: bundle.meta.template,
          projectKey: bundle.meta.projectKey,
          icIssueKey: bundle.meta.icIssueKey ?? null,
          confluencePageId: bundle.meta.confluencePageId ?? null,
          currentPrice: bundle.graph.model.currentPrice,
          currencyPair: bundle.graph.model.currencyPair,
          updatedAt: bundle.meta.updatedAt
        },
        verdict: summarizeResultMetrics(bundle.latest),
        thresholds: bundle.meta.thresholds,
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        assumptions: bundle.graph.nodes.map((node) => {
          const snap = driverByKey.get(node.key);
          return {
            key: node.key,
            label: node.label,
            kind: node.kind,
            unit: node.unit,
            baseValue: node.baseValue,
            baseFormatted: formatDriverValue(node.baseValue, node.unit),
            downsideValue: node.downsideValue,
            upsideValue: node.upsideValue,
            effectiveStdDev: snap?.effectiveStdDev ?? node.stdDev,
            uncertaintyRangeMultiplier: snap?.varianceMultiplier ?? 1,
            varianceMultiplier: snap?.varianceMultiplier ?? 1,
            isStale: snap?.isStale ?? false,
            ttlDays: node.ttlDays,
            jiraBindings: node.jiraBindings.map((b) => ({
              issueKey: b.issueKey,
              summary: b.summary,
              jiraStatus: b.statusName,
              statusName: b.statusName,
              jiraAssignee: b.assigneeName ?? "Unassigned",
              hurdleDiligenceState: b.diligenceState,
              diligenceState: b.diligenceState,
              isCritical: b.isCritical,
              uncertaintyRangeMultiplier: b.varianceMultiplier,
              varianceMultiplier: b.varianceMultiplier
            }))
          };
        }),
        topVarianceDrivers: bundle.latest.tornado.slice(0, 5),
        whatHasToBeTrue: (bundle.latest.breakevens ?? []).map((b) => ({
          driver: b.label,
          key: b.nodeKey,
          today: b.currentValue,
          threshold: b.breakevenValue,
          statement: b.plainSentence
        })),
        correlations: bundle.graph.correlations,
        auditIntegrity: {
          valid: auditCheck.valid,
          snapshotCount: auditCheck.checkedCount,
          headHashPrefix: auditCheck.headHash?.slice(0, 16) ?? null
        },
        availableShockKeys: bundle.graph.nodes.map((n) => n.key),
        humanReviewNote: "Quantitative diagnostics for human reviewers; all capital approval decisions remain with the Investment Committee."
      };
    },
    async listTheses() {
      const summaries = await orchestrator.listThesisSummaries();
      return {
        ok: true,
        count: summaries.length,
        gateThresholdGuide: "Each deal has a gate band: below the minimum chance (typically 60%) is Blocked; between minimum and target (60% to 75%) is At risk; at or above target (75%+) Clears hurdle if downside case is within limit and no critical check is flagged.",
        theses: summaries.map((s) => ({
          id: s.id,
          code: s.code,
          title: s.title,
          sector: s.sector,
          template: s.template,
          projectKey: s.projectKey,
          icIssueKey: s.icIssueKey ?? null,
          confluencePageId: s.confluencePageId ?? null,
          gateStatus: s.gateStatus,
          gateLabel: gateLabelFromStatus(s.gateStatus),
          pHurdleMetPct: roundPctWhole(s.pHurdleMet),
          downsideCasePct: round24(s.cvar5UpsidePct),
          cvar5UpsidePct: round24(s.cvar5UpsidePct),
          baseUpsidePct: s.baseUpsidePct,
          openBlockerCount: s.openBlockerCount,
          staleNodeCount: s.staleNodeCount,
          updatedAt: s.updatedAt
        }))
      };
    },
    async checkIcGate(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const auditCheck = await orchestrator.verifyAuditTrail(bundle.meta.id);
      const failingRules = bundle.latest.gateProofs.filter(
        (p) => p.status === "fail"
      );
      const warningRules = bundle.latest.gateProofs.filter(
        (p) => p.status === "warn"
      );
      return {
        ok: true,
        snapshotNumber: bundle.auditTrail[bundle.auditTrail.length - 1]?.sequence ?? auditCheck.checkedCount ?? 1,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        title: bundle.meta.title,
        icIssueKey: bundle.meta.icIssueKey ?? null,
        gateStatus: bundle.latest.gateStatus,
        gateLabel: gateLabelFromStatus(bundle.latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        summary: bundle.latest.gateStatus === "CLEARED" ? `All ${bundle.latest.gateProofs.length} committee approval checks pass.` : `${gateLabelFromStatus(bundle.latest.gateStatus)}: ${failingRules.length} failing check(s) and ${warningRules.length} warning(s).`,
        metrics: {
          pHurdleMetPct: roundPctWhole(bundle.latest.pHurdleMet),
          downsideCasePct: round24(bundle.latest.cvar5UpsidePct),
          cvar5UpsidePct: round24(bundle.latest.cvar5UpsidePct),
          p50TargetPrice: bundle.latest.p50Price,
          p50UpsidePct: bundle.latest.p50UpsidePct,
          openBlockerCount: bundle.latest.openBlockerCount,
          staleNodeCount: bundle.latest.staleNodeCount
        },
        thresholds: bundle.meta.thresholds,
        proofs: bundle.latest.gateProofs,
        auditIntegrity: {
          valid: auditCheck.valid,
          snapshotCount: auditCheck.checkedCount,
          headHashPrefix: auditCheck.headHash?.slice(0, 16) ?? null,
          ...auditCheck.reason ? { reason: auditCheck.reason } : {}
        },
        humanReviewNote: "Rule checklist provided for human Investment Committee sign-off."
      };
    },
    async runMacroShock(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const targetNode = resolveNodeFlexible(bundle.graph, payload.nodeKey);
      if (!targetNode) {
        return {
          ok: false,
          code: "INVALID_NODE_KEY",
          message: `Assumption key "${String(payload.nodeKey ?? "")}" was not found in ${bundle.meta.code}.`,
          availableShockKeys: bundle.graph.nodes.map((n) => ({
            key: n.key,
            label: n.label,
            unit: n.unit,
            baseValue: n.baseValue
          }))
        };
      }
      const rawDelta = readNumber(payload.delta);
      if (rawDelta === void 0) {
        return {
          ok: false,
          code: "INVALID_DELTA",
          message: 'A finite numeric "delta" is required (for example: 6 with mode="relative_pct", or 0.01 with mode="absolute").'
        };
      }
      const rawMode = (readString(payload.mode) ?? "absolute").toLowerCase();
      let mode = "absolute";
      let delta = rawDelta;
      let normalizedFromPercentagePoints = false;
      if (rawMode === "relative_pct" || rawMode === "relative" || rawMode === "pct" || rawMode === "percent") {
        mode = "relative_pct";
      } else if (rawMode === "bps") {
        mode = "absolute";
        delta = rawDelta / 1e4;
      } else if (rawMode === "percentage_points" || rawMode === "pp" || rawMode === "points") {
        mode = "absolute";
        if (targetNode.unit === "percent" || targetNode.unit === "ratio") {
          delta = rawDelta / 100;
          normalizedFromPercentagePoints = true;
        }
      } else if (mode === "absolute" && targetNode.unit === "percent" && Math.abs(rawDelta) >= 0.5) {
        delta = rawDelta / 100;
        normalizedFromPercentagePoints = true;
      }
      const shock = {
        nodeKey: targetNode.key,
        delta,
        mode
      };
      const persist = readBoolean(payload.persist, false);
      const before = bundle.latest;
      const actor = extractActor(payload, context);
      let after;
      let auditHashPrefix = null;
      if (persist) {
        const committed = await orchestrator.commitShock(
          bundle.meta.id,
          [shock],
          {
            triggerSource: "mcp_tool",
            actor,
            note: `Shock applied via Rovo/MCP: ${targetNode.key} ${delta >= 0 ? "+" : ""}${delta} (${mode})`,
            trials: DEFAULT_SIMULATION_TRIALS,
            degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
            seed: DEFAULT_SIMULATION_SEED
          }
        );
        after = committed.latest;
        auditHashPrefix = committed.auditTrail[committed.auditTrail.length - 1]?.hash.slice(
          0,
          16
        ) ?? null;
      } else {
        after = await orchestrator.previewShock(bundle.meta.id, [shock], {
          trials: DEFAULT_SIMULATION_TRIALS,
          degreesOfFreedom: DEFAULT_DEGREES_OF_FREEDOM,
          seed: DEFAULT_SIMULATION_SEED,
          triggerSource: "rovo_audit"
        });
      }
      const shockedDriver = after.drivers.find(
        (d) => d.key === targetNode.key
      );
      return {
        ok: true,
        snapshotNumber: (persist ? bundle.auditTrail.length + 1 : bundle.auditTrail[bundle.auditTrail.length - 1]?.sequence) ?? 1,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        persisted: persist,
        ...auditHashPrefix ? { auditHashPrefix } : {},
        appliedShock: {
          nodeKey: targetNode.key,
          label: targetNode.label,
          unit: targetNode.unit,
          mode,
          delta,
          baseValue: targetNode.baseValue,
          baseFormatted: formatDriverValue(targetNode.baseValue, targetNode.unit),
          shockedValue: shockedDriver?.shockedValue ?? targetNode.baseValue,
          shockedFormatted: formatDriverValue(
            shockedDriver?.shockedValue ?? targetNode.baseValue,
            targetNode.unit
          ),
          ...normalizedFromPercentagePoints ? {
            inputNote: `Interpreted ${rawDelta} as ${rawDelta} percentage points (${delta >= 0 ? "+" : ""}${(delta * 100).toFixed(1)} pp).`
          } : {}
        },
        before: {
          gateStatus: before.gateStatus,
          gateLabel: gateLabelFromStatus(before.gateStatus),
          pHurdleMetPct: roundPctWhole(before.pHurdleMet),
          downsideCasePct: round24(before.cvar5UpsidePct),
          cvar5UpsidePct: round24(before.cvar5UpsidePct),
          p50Price: before.p50Price,
          p50UpsidePct: before.p50UpsidePct
        },
        after: {
          gateStatus: after.gateStatus,
          gateLabel: gateLabelFromStatus(after.gateStatus),
          pHurdleMetPct: roundPctWhole(after.pHurdleMet),
          downsideCasePct: round24(after.cvar5UpsidePct),
          cvar5UpsidePct: round24(after.cvar5UpsidePct),
          p50Price: after.p50Price,
          p50UpsidePct: after.p50UpsidePct,
          p10Price: after.p10Price,
          p90Price: after.p90Price
        },
        deltaImpact: {
          gateTransition: before.gateStatus === after.gateStatus ? `${gateLabelFromStatus(after.gateStatus)} (unchanged)` : `${gateLabelFromStatus(before.gateStatus)} -> ${gateLabelFromStatus(after.gateStatus)}`,
          pHurdleMetPctChange: roundPctWhole(after.pHurdleMet) - roundPctWhole(before.pHurdleMet),
          cvar5UpsidePctChange: round24(
            after.cvar5UpsidePct - before.cvar5UpsidePct
          ),
          p50PriceChange: round24(after.p50Price - before.p50Price)
        },
        topVarianceDrivers: after.tornado.slice(0, 4),
        gateProofs: after.gateProofs,
        simulationMeta: {
          trials: after.trials,
          degreesOfFreedom: after.degreesOfFreedom,
          seed: after.seed,
          durationMs: after.durationMs
        }
      };
    },
    async createDiligenceTask(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const targetNode = resolveNodeFlexible(bundle.graph, payload.nodeKey);
      if (!targetNode) {
        return {
          ok: false,
          code: "INVALID_NODE_KEY",
          message: `Assumption key "${String(payload.nodeKey ?? "")}" was not found in ${bundle.meta.code}.`,
          availableNodeKeys: bundle.graph.nodes.map((n) => n.key)
        };
      }
      const summary = readString(payload.summary);
      if (!summary) {
        return {
          ok: false,
          code: "MISSING_SUMMARY",
          message: 'A concise Jira diligence task "summary" is required.'
        };
      }
      const isCritical = readBoolean(payload.isCritical, false);
      const prevGateStatus = bundle.latest.gateStatus;
      const prevCvar5 = bundle.latest.cvar5UpsidePct;
      const actor = extractActor(payload, context);
      const created = await orchestrator.createAndBindDiligenceTask(
        {
          thesisId: bundle.meta.id,
          nodeKey: targetNode.key,
          summary,
          isCritical
        },
        actor,
        "rovo_audit"
      );
      const headAudit = created.bundle.auditTrail[created.bundle.auditTrail.length - 1];
      return {
        ok: true,
        snapshotNumber: headAudit?.sequence ?? created.bundle.auditTrail.length ?? 1,
        thesisId: bundle.meta.id,
        code: bundle.meta.code,
        issueKey: created.issueKey,
        summary,
        boundNodeKey: targetNode.key,
        boundNodeLabel: targetNode.label,
        isCritical,
        initialVarianceMultiplier: 1.25,
        gateTransition: prevGateStatus === created.bundle.latest.gateStatus ? `${gateLabelFromStatus(created.bundle.latest.gateStatus)} (unchanged)` : `${gateLabelFromStatus(prevGateStatus)} -> ${gateLabelFromStatus(created.bundle.latest.gateStatus)}`,
        metrics: {
          pHurdleMetPct: roundPctWhole(created.bundle.latest.pHurdleMet),
          downsideCasePct: round24(created.bundle.latest.cvar5UpsidePct),
          cvar5UpsidePct: round24(created.bundle.latest.cvar5UpsidePct),
          cvar5ChangePct: round24(
            created.bundle.latest.cvar5UpsidePct - prevCvar5
          ),
          openBlockerCount: created.bundle.latest.openBlockerCount
        },
        auditHashPrefix: headAudit?.hash.slice(0, 16) ?? null,
        message: `Created Jira diligence task ${created.issueKey} bound to ${targetNode.label} (${targetNode.key}).`
      };
    },
    async pathToClear(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const openBlockers = bundle.graph.nodes.flatMap(
        (n) => n.jiraBindings.filter((b) => b.diligenceState === "flagged" || b.diligenceState === "overdue").map((b) => ({
          issueKey: b.issueKey,
          summary: b.summary,
          nodeLabel: n.label,
          jiraStatus: b.statusName,
          jiraAssignee: b.assigneeName ?? "Unassigned",
          hurdleDiligenceState: b.diligenceState,
          state: b.diligenceState,
          isCritical: b.isCritical,
          uncertaintyRangeMultiplier: b.varianceMultiplier,
          varianceMultiplier: b.varianceMultiplier
        }))
      );
      const breakevens = (latest.breakevens ?? []).map((b) => ({
        driver: b.label,
        key: b.nodeKey,
        today: b.currentValue,
        todayFormatted: formatDriverValue(b.currentValue, b.unit),
        threshold: b.breakevenValue,
        thresholdFormatted: b.breakevenValue !== null ? formatDriverValue(b.breakevenValue, b.unit) : null,
        direction: b.direction,
        headroomPct: b.headroomPct !== null ? Math.round(b.headroomPct) : null,
        varianceSharePct: Math.round(b.varianceSharePct),
        statement: b.plainSentence
      }));
      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        gateLabel: gateLabelFromStatus(latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        verdict: latest.verdictSentence,
        chanceOfClearingPct: roundPctWhole(latest.pHurdleMet),
        requiredChancePct: roundPctWhole(bundle.meta.thresholds.minHurdleProbability),
        targetChancePct: roundPctWhole(bundle.meta.thresholds.driftHurdleProbability),
        downsideCasePct: round24(latest.cvar5UpsidePct),
        worst5PctAverage: round24(latest.cvar5UpsidePct),
        openDiligenceIssues: openBlockers,
        whatHasToBeTrue: breakevens,
        citationNote: `All thresholds computed from saved check #${head?.sequence ?? 1} (Snapshot #${head?.sequence ?? 1}).`
      };
    },
    async biggestRisk(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const topDrivers = (latest.breakevens ?? []).slice(0, 3);
      const fatTailGapPp = latest.naiveNormalCvar5UpsidePct !== void 0 ? round24(latest.naiveNormalCvar5UpsidePct - latest.cvar5UpsidePct) : null;
      const flaggedTickets = bundle.graph.nodes.flatMap(
        (n) => n.jiraBindings.filter((b) => b.diligenceState === "flagged").map((b) => ({
          issueKey: b.issueKey,
          summary: b.summary,
          driver: n.label,
          jiraStatus: b.statusName,
          jiraAssignee: b.assigneeName ?? "Unassigned",
          hurdleDiligenceState: b.diligenceState,
          isCritical: b.isCritical,
          effect: `Widens ${n.label} uncertainty range by ${b.varianceMultiplier}x${b.isCritical ? " and blocks approval" : ""}`
        }))
      );
      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        dealTitle: bundle.meta.title,
        gateStatus: latest.gateStatus,
        gateLabel: gateLabelFromStatus(latest.gateStatus),
        gateThresholdBand: formatThresholdBand(bundle.meta.thresholds),
        verdict: latest.verdictSentence,
        topRiskDrivers: topDrivers.map((d) => ({
          driver: d.label,
          riskSharePct: Math.round(d.varianceSharePct),
          breakevenStatement: d.plainSentence,
          unitSensitivity: d.deltaPerUnitText
        })),
        tailRiskComparison: {
          downsideCasePct: round24(latest.cvar5UpsidePct),
          correlatedStudentTCvar5Pct: round24(latest.cvar5UpsidePct),
          independentNormalDownsidePct: latest.naiveNormalCvar5UpsidePct ?? null,
          naiveIndependentNormalCvar5Pct: latest.naiveNormalCvar5UpsidePct ?? null,
          extraDownsideWhenRisksCombinePp: fatTailGapPp,
          additionalTailDownsidePp: fatTailGapPp,
          explanation: fatTailGapPp !== null ? `Because bad outcomes tend to happen together, the downside case is ${fatTailGapPp.toFixed(1)} percentage points worse than if each driver moved on its own (correlated Student-t vs independent normal model).` : null
        },
        flaggedDiligenceTickets: flaggedTickets,
        citationNote: `Computed from saved check #${head?.sequence ?? 1} (Snapshot #${head?.sequence ?? 1}). Final risk sign-off stays with human reviewers.`
      };
    },
    async draftIcSummary(payload = {}, context) {
      const bundle = await resolveThesisFlexible(
        orchestrator,
        payload.thesisId,
        payload,
        context
      );
      if (!bundle) return noActiveThesisResponse();
      const head = bundle.auditTrail[bundle.auditTrail.length - 1];
      const latest = bundle.latest;
      const diff = await orchestrator.getChangesSinceLastReview(bundle.meta.id);
      const topTruths = (latest.breakevens ?? []).slice(0, 3).map((b) => b.plainSentence);
      const gateWord = latest.gateStatus === "CLEARED" ? "Clears hurdle" : latest.gateStatus === "DRIFT" ? "At risk" : "Blocked";
      const markdownDraft = [
        `## Investment Committee Summary: ${bundle.meta.title} (${bundle.meta.code})`,
        `- **Approval Gate Status:** ${gateWord} (Snapshot #${head?.sequence ?? 1}, verified \`${head?.hash.slice(0, 12) ?? "pending"}\`)`,
        `- **Verdict:** ${latest.verdictSentence}`,
        `- **Valuation Margin (Offer $${bundle.graph.model.currentPrice.toFixed(2)}):** Median $${latest.p50Price.toFixed(2)} (${latest.p50UpsidePct >= 0 ? "+" : ""}${latest.p50UpsidePct.toFixed(1)}%), P10-P90 range $${latest.p10Price.toFixed(2)} to $${latest.p90Price.toFixed(2)}.`,
        `- **Downside case (average of worst 5% of scenarios):** ${latest.cvar5UpsidePct >= 0 ? "+" : ""}${latest.cvar5UpsidePct.toFixed(1)}% (committee limit: -${bundle.meta.thresholds.maxCvar5LossPct.toFixed(0)}%).`,
        `- **What Has to Be True:**`,
        ...topTruths.map((s) => `  - ${s}`),
        ...diff ? [`- **Since Last Committee Review:** ${diff.plainSummary}`] : [],
        `- **Decision Authority:** Draft summary for human Investment Committee sign-off.`
      ].join("\n");
      return {
        ok: true,
        snapshotNumber: head?.sequence ?? 1,
        snapshotHashPrefix: head?.hash.slice(0, 12) ?? null,
        dealCode: bundle.meta.code,
        gateStatus: latest.gateStatus,
        markdownSummary: markdownDraft
      };
    }
  };
}

// qa/t3-audit/scripts/part_a6_mcp_edge.ts
function makeMockClient() {
  let seq = 100;
  return {
    async requestJira(routeObj, init) {
      const path = String(routeObj?.value ?? routeObj);
      const m = (init?.method || "GET").toUpperCase();
      if (path.includes("/createmeta")) {
        return { ok: true, status: 200, json: async () => ({ issueTypes: [{ id: "10001", name: "Task", subtask: false }] }), text: async () => "" };
      }
      if (m === "POST" && path.includes("/issue") && !path.includes("/comment") && !path.includes("/transitions")) {
        seq++;
        return { ok: true, status: 201, json: async () => ({ id: String(seq), key: `CD-${seq}` }), text: async () => "" };
      }
      if (path.includes("/project")) {
        return { ok: true, status: 200, json: async () => ({ values: [{ key: "CD", name: "Corporate Development", style: "classic" }] }), text: async () => "" };
      }
      if (path.includes("/transitions")) {
        return { ok: true, status: 200, json: async () => ({ transitions: [{ id: "11", name: "Done", to: { name: "Done", statusCategory: { key: "done" } } }, { id: "12", name: "Backlog", to: { name: "Backlog", statusCategory: { key: "new" } } }] }), text: async () => "" };
      }
      return { ok: true, status: 200, json: async () => ({}), text: async () => "" };
    },
    async requestConfluence() {
      return { ok: true, status: 200, json: async () => ({ results: [] }), text: async () => "" };
    }
  };
}
async function main() {
  const kvs2 = createMemoryKvs();
  const client = makeMockClient();
  const store = new HurdleStore(kvs2);
  const orch = new HurdleOrchestrator({ store, client });
  await seedDemoWorkspace({ projectKey: "CD", createConfluence: false }, "analyst", { store, client });
  const h = createRovoActionHandlers(orch);
  const cases = [
    // 1. list_theses
    { tool: "list_theses", label: "normal (empty payload)", fn: () => h.listTheses({}) },
    { tool: "list_theses", label: "edge (null/undefined payload)", fn: () => h.listTheses(void 0) },
    // 2. get_thesis_state
    { tool: "get_thesis_state", label: "normal (MSFT-ATVI)", fn: () => h.getThesisState({ thesisId: "MSFT-ATVI" }) },
    { tool: "get_thesis_state", label: 'edge (fuzzy partial name "broadcom")', fn: () => h.getThesisState({ thesisId: "broadcom" }) },
    { tool: "get_thesis_state", label: 'invalid (non-existent deal "Apple / Netflix")', fn: () => h.getThesisState({ thesisId: "Apple / Netflix" }) },
    { tool: "get_thesis_state", label: "invalid (empty string)", fn: () => h.getThesisState({ thesisId: "" }) },
    // 3. check_ic_gate
    { tool: "check_ic_gate", label: "normal (AVGO-VMW)", fn: () => h.checkIcGate({ thesisId: "AVGO-VMW" }) },
    { tool: "check_ic_gate", label: "normal (MSFT-ATVI blocked)", fn: () => h.checkIcGate({ thesisId: "MSFT-ATVI" }) },
    { tool: "check_ic_gate", label: "invalid (unknown deal)", fn: () => h.checkIcGate({ thesisId: "DOES-NOT-EXIST" }) },
    // 4. path_to_clear
    { tool: "path_to_clear", label: "normal (MSFT-ATVI blocked)", fn: () => h.pathToClear({ thesisId: "MSFT-ATVI" }) },
    { tool: "path_to_clear", label: "normal (AVGO-VMW already cleared)", fn: () => h.pathToClear({ thesisId: "AVGO-VMW" }) },
    { tool: "path_to_clear", label: "edge (NOVO-CTLT FX)", fn: () => h.pathToClear({ thesisId: "NOVO-CTLT" }) },
    { tool: "path_to_clear", label: "invalid (unknown deal)", fn: () => h.pathToClear({ thesisId: "FAKE-999" }) },
    // 5. biggest_risk
    { tool: "biggest_risk", label: "normal (PFE-SGEN)", fn: () => h.biggestRisk({ thesisId: "PFE-SGEN" }) },
    { tool: "biggest_risk", label: "edge (omitted thesisId)", fn: () => h.biggestRisk({}) },
    { tool: "biggest_risk", label: "invalid (unknown deal)", fn: () => h.biggestRisk({ thesisId: "NOPE" }) },
    // 6. run_macro_shock
    { tool: "run_macro_shock", label: "normal preview (wacc +150 bps)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "wacc", delta: 150, mode: "bps", persist: false }) },
    { tool: "run_macro_shock", label: "edge (rev_cagr -2 pp)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "rev_cagr", delta: -2, mode: "percentage_points", persist: false }) },
    { tool: "run_macro_shock", label: "invalid (delta = NaN)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "wacc", delta: Number.NaN, mode: "bps", persist: false }) },
    { tool: "run_macro_shock", label: "invalid (delta = Infinity)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "wacc", delta: Number.POSITIVE_INFINITY, mode: "bps", persist: false }) },
    { tool: "run_macro_shock", label: "invalid (unknown nodeKey)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "nonexistent_driver", delta: 100, mode: "bps", persist: false }) },
    { tool: "run_macro_shock", label: "edge (extreme delta +999999 bps)", fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "wacc", delta: 999999, mode: "bps", persist: false }) },
    { tool: "run_macro_shock", label: 'edge (PII actor "John Smith" with persist=true)', fn: () => h.runMacroShock({ thesisId: "AVGO-VMW", nodeKey: "wacc", delta: 50, mode: "bps", persist: true, actor: "John Smith" }) },
    // 7. create_diligence_task
    { tool: "create_diligence_task", label: "normal", fn: () => h.createDiligenceTask({ thesisId: "AVGO-VMW", nodeKey: "wacc", summary: "Verify debt syndicate pricing", isCritical: false }) },
    { tool: "create_diligence_task", label: "invalid (empty summary)", fn: () => h.createDiligenceTask({ thesisId: "AVGO-VMW", nodeKey: "wacc", summary: "   " }) },
    { tool: "create_diligence_task", label: "invalid (unknown nodeKey)", fn: () => h.createDiligenceTask({ thesisId: "AVGO-VMW", nodeKey: "fake_key", summary: "Check something" }) },
    { tool: "create_diligence_task", label: "edge (500-char summary)", fn: () => h.createDiligenceTask({ thesisId: "AVGO-VMW", nodeKey: "wacc", summary: "X".repeat(500) }) },
    // 8. draft_ic_summary
    { tool: "draft_ic_summary", label: "normal (AVGO-VMW)", fn: () => h.draftIcSummary({ thesisId: "AVGO-VMW" }) },
    { tool: "draft_ic_summary", label: "normal (NOVO-CTLT cross-border)", fn: () => h.draftIcSummary({ thesisId: "NOVO-CTLT" }) },
    { tool: "draft_ic_summary", label: "invalid (unknown deal)", fn: () => h.draftIcSummary({ thesisId: "UNKNOWN-1" }) }
  ];
  const results = [];
  for (const c of cases) {
    try {
      const out = await c.fn();
      const str = JSON.stringify(out);
      results.push({ tool: c.tool, label: c.label, ok: !out?.error, preview: str.slice(0, 320), full: out });
      console.log(`[MCP ${c.tool}] ${c.label} -> ${out?.error ? "ERR:" + out.error : "OK"} | ${str.slice(0, 140)}`);
    } catch (e) {
      results.push({ tool: c.tool, label: c.label, ok: false, threw: e?.message || String(e) });
      console.log(`[MCP ${c.tool}] ${c.label} -> THREW: ${e?.message || e}`);
    }
  }
  const avgoBundle = await orch.getThesisBundle("deal-avgo-vmw");
  const actors = avgoBundle?.auditTrail.map((a) => a.actor) ?? [];
  console.log('\nAUDIT ACTORS AFTER persist=true actor="John Smith":', JSON.stringify(actors));
  (0, import_node_fs.writeFileSync)((0, import_node_path.join)(process.cwd(), "qa/t3-audit/part_a6_mcp_edge.json"), JSON.stringify({ results, actors }, null, 2), "utf8");
}
main();

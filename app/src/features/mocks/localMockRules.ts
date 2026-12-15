import { MockRecordType, MockType, RQMockSchema } from "components/features/mocksV2/types";
import { generateLocalMockUrl } from "backend/mocks/localStore/mockUrl";
import clientRuleStorageService from "services/clientStorageService/features/rule";
import { RecordType } from "@requestly/shared/types/entities/rules";

export const MOCK_RULE_ID_PREFIX = "MockRule_";

export const getMockRuleId = (mockId: string) => `${MOCK_RULE_ID_PREFIX}${mockId}`;

export const isMockRule = (rule: any): boolean => Boolean(rule?.meta?.isMockRule);

const buildResponse = (mock: RQMockSchema) => {
  const response = mock.responses?.[0];
  return {
    type: "static",
    value: response?.body ?? "",
    statusCode: String(response?.statusCode ?? 200),
    resourceType: "restApi",
    serveWithoutRequest: true,
  };
};

const buildPairs = (mock: RQMockSchema, url: string) => {
  const filters = mock.method ? [{ requestMethod: [mock.method] }] : [];
  return [
    {
      id: `${getMockRuleId(mock.id)}_exact`,
      source: { key: "Url", operator: "Equals", value: url, filters },
      response: buildResponse(mock),
    },
    {
      id: `${getMockRuleId(mock.id)}_query`,
      source: { key: "Url", operator: "Wildcard_Matches", value: `${url}?*`, filters },
      response: buildResponse(mock),
    },
  ];
};

const isLocalRuleEligible = (mock: RQMockSchema) =>
  Boolean(mock?.id) && mock.recordType !== MockRecordType.COLLECTION && mock.type !== MockType.FILE;

export const upsertMockRule = async (mock: RQMockSchema, collectionPath = ""): Promise<void> => {
  if (!isLocalRuleEligible(mock)) {
    return;
  }

  const ruleId = getMockRuleId(mock.id);
  const existing = await clientRuleStorageService.getRecordById(ruleId);
  const now = Date.now();
  const url = generateLocalMockUrl({ endpoint: mock.endpoint, collectionPath });
  const pairs = buildPairs(mock, url);
  const name = `Mock: ${mock.name || mock.endpoint}`;

  const existingSnapshot = existing ? JSON.stringify({ pairs: existing.pairs, name: existing.name, status: existing.status }) : null;
  const nextSnapshot = JSON.stringify({ pairs, name, status: "Active" });
  if (existingSnapshot === nextSnapshot) {
    return;
  }

  const rule = {
    id: ruleId,
    name,
    description: "Auto-generated rule for local mock",
    groupId: "",
    isSample: false,
    objectType: RecordType.RULE,
    pairs,
    ruleType: "Response",
    status: "Active",
    schemaVersion: "3.0.0",
    creationDate: existing?.creationDate ?? now,
    modificationDate: now,
    meta: { isMockRule: true, mockId: mock.id },
  };

  await clientRuleStorageService.saveRuleOrGroup(rule);
};

export const deleteMockRule = async (mockId: string): Promise<void> => {
  await clientRuleStorageService.deleteRuleOrGroup({ id: getMockRuleId(mockId) });
};

export const reconcileMockRules = async (
  entries: { mock: RQMockSchema; collectionPath?: string }[]
): Promise<void> => {
  const currentRuleIds = new Set<string>();

  for (const { mock, collectionPath } of entries) {
    if (!isLocalRuleEligible(mock)) {
      continue;
    }
    currentRuleIds.add(getMockRuleId(mock.id));
    await upsertMockRule(mock, collectionPath ?? "");
  }

  const rules = ((await clientRuleStorageService.getRecordsByObjectType(RecordType.RULE)) ?? []) as any[];
  const staleRules = rules.filter((rule) => isMockRule(rule) && !currentRuleIds.has(rule.id));
  if (staleRules.length) {
    await clientRuleStorageService.deleteMultipleRulesOrGroups(staleRules.map((rule) => ({ id: rule.id })));
  }
};

/** Lossless wire-only key interning. Quote values, order and multiplicity stay exact. */
export const NBA_PROPS_MARKET_ROW_TABLE = "nba_props_market_row_table_v1" as const;
export const NBA_PROPS_MARKET_ROW_TABLE_THRESHOLD = 100_000;
const MAX_LAYOUTS = 64;
const MAX_COLUMNS = 64;
const MAX_KEY_BYTES = 128;

type Plan = { properties: unknown[][]; layouts: string[][]; rowLayouts: Uint8Array };
const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const omitted = (value: unknown) => value === undefined || typeof value === "function" || typeof value === "symbol";

function keysFor(value: unknown): string[] | null {
  if (!object(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return null;
  const keys = Object.keys(value);
  if (keys.length > MAX_COLUMNS) return null;
  const kept: string[] = [];
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
    if (!("value" in descriptor) || Buffer.byteLength(key) > MAX_KEY_BYTES) return null;
    if (key === "toJSON" && typeof descriptor.value === "function") return null;
    if (!omitted(descriptor.value)) kept.push(key);
  }
  return kept;
}

/** Unsupported object shapes retain the original bounded JSON path. */
export function planNbaPropsMarketRowTable(history: unknown, maxRows: number): Plan | null {
  if (!object(history) || !Array.isArray(history.observations)
    || history.observations.length < NBA_PROPS_MARKET_ROW_TABLE_THRESHOLD
    || history.observations.length > maxRows) return null;
  const rootKeys = keysFor(history);
  if (!rootKeys?.includes("observations")) return null;
  const properties = rootKeys.map(key => key === "observations" ? [key] : [key, history[key]]);
  const layouts: string[][] = [], identities = new Map<string, number>();
  const rowLayouts = new Uint8Array(history.observations.length);
  for (let index = 0; index < history.observations.length; index += 1) {
    const keys = keysFor(history.observations[index]);
    if (!keys) return null;
    const identity = JSON.stringify(keys);
    let layout = identities.get(identity);
    if (layout === undefined) {
      if (layouts.length === MAX_LAYOUTS) return null;
      layout = layouts.length; layouts.push(keys); identities.set(identity, layout);
    }
    rowLayouts[index] = layout;
  }
  return {properties, layouts, rowLayouts};
}

export function* stringifyNbaPropsMarketRowTable(
  history: {observations: readonly unknown[]}, plan: Plan,
): Generator<string> {
  yield `{"format":${JSON.stringify(NBA_PROPS_MARKET_ROW_TABLE)},"properties":`;
  yield JSON.stringify(plan.properties);
  yield ',"layouts":'; yield JSON.stringify(plan.layouts); yield ',"rows":[';
  for (let index = 0; index < history.observations.length; index += 1) {
    if (index) yield ",";
    const layout = plan.rowLayouts[index]!, keys = plan.layouts[layout]!;
    const row = history.observations[index] as Record<string, unknown>;
    const values = JSON.stringify(keys.map(key => row[key]));
    yield keys.length ? `[${layout},${values.slice(1)}` : `[${layout}]`;
  }
  yield "]}";
}

/** Expand in place so tuple arrays are released as original row objects appear. */
export function parseNbaPropsMarketRowTable(value: unknown, maxRows: number): unknown {
  if (!object(value) || value.format !== NBA_PROPS_MARKET_ROW_TABLE
    || Object.keys(value).sort().join(",") !== "format,layouts,properties,rows"
    || !Array.isArray(value.layouts) || !value.layouts.length || value.layouts.length > MAX_LAYOUTS
    || !Array.isArray(value.properties) || value.properties.length > MAX_COLUMNS
    || !Array.isArray(value.rows) || value.rows.length > maxRows) throw new Error("Invalid NBA market row table.");
  const validKeys = (keys: unknown): keys is string[] => Array.isArray(keys) && keys.length <= MAX_COLUMNS
    && keys.every(key => typeof key === "string" && Buffer.byteLength(key) <= MAX_KEY_BYTES)
    && new Set(keys).size === keys.length;
  if (!value.layouts.every(validKeys)) throw new Error("Invalid NBA market row layout.");
  const properties = value.properties as unknown[][], rootKeys: string[] = [];
  let observationSlots = 0;
  for (const property of properties) {
    if (!Array.isArray(property) || ![1, 2].includes(property.length)
      || typeof property[0] !== "string" || Buffer.byteLength(property[0]) > MAX_KEY_BYTES) throw new Error("Invalid NBA market property.");
    rootKeys.push(property[0]);
    if (property[0] === "observations") { if (property.length !== 1) throw new Error("Invalid NBA market observations."); observationSlots++; }
    else if (property.length !== 2) throw new Error("Invalid NBA market property value.");
  }
  if (observationSlots !== 1 || new Set(rootKeys).size !== rootKeys.length) throw new Error("Ambiguous NBA market properties.");
  const layouts = value.layouts as string[][], rows = value.rows;
  for (let index = 0; index < rows.length; index += 1) {
    const tuple: unknown = rows[index];
    if (!Array.isArray(tuple) || !Number.isInteger(tuple[0]) || tuple[0] < 0
      || tuple[0] >= layouts.length || tuple.length !== layouts[tuple[0]]!.length + 1) throw new Error("Invalid NBA market row values.");
    const keys = layouts[tuple[0]]!;
    rows[index] = Object.fromEntries(keys.map((key, column) => [key, tuple[column + 1]]));
  }
  return Object.fromEntries(properties.map(property => property[0] === "observations" ? [property[0], rows] : property));
}


/** R2 interns repeated string VALUES as well as the original key layouts.
 * Only transport changes: original row fields, key order, null/absent values,
 * nested JSON, chronological order and duplicate multiplicity stay exact. */
export const NBA_PROPS_MARKET_VALUE_TABLE = "nba_props_market_value_table_v2" as const;
const VALUE_COLUMNS = new Set([
  "release", "provider", "providerEventId", "canonicalGameId", "canonicalPlayerId",
  "providerPlayerId", "playerName", "playerTeam", "sportsbook", "market", "providerMarket",
  "offerType", "side", "observedAt", "fetchedAt", "homeTeam", "awayTeam", "scheduledStart",
  "receivedAt", "playerIdentityAvailableAt",
]);
const MAX_COLUMN_STRINGS = 4096;
const MAX_TOTAL_STRINGS = 65_536;
const MAX_STRING_BYTES = 4096;
const MAX_DICTIONARY_BYTES = 8_000_000;
type ValuePlan = Plan & { strings: [string, string[]][]; lookups: Map<string, Map<string, number>> };

export function planNbaPropsMarketValueTable(history: unknown, maxRows: number): ValuePlan | null {
  const base = planNbaPropsMarketRowTable(history, maxRows);
  if (!base || !object(history) || !Array.isArray(history.observations)) return null;
  const lookups = new Map<string, Map<string, number>>();
  let entries = 0, bytes = 0;
  for (const layout of base.layouts) for (const key of layout) {
    if (VALUE_COLUMNS.has(key) && !lookups.has(key)) lookups.set(key, new Map());
  }
  for (let index = 0; index < history.observations.length; index++) {
    const row = history.observations[index] as Record<string, unknown>;
    for (const key of base.layouts[base.rowLayouts[index]!]!) {
      const dictionary = lookups.get(key);
      if (!dictionary) continue;
      const value = row[key];
      if (typeof value !== "string" || dictionary.has(value) || dictionary.size >= MAX_COLUMN_STRINGS
        || entries >= MAX_TOTAL_STRINGS) continue;
      const size = Buffer.byteLength(value);
      if (size > MAX_STRING_BYTES || bytes + size > MAX_DICTIONARY_BYTES) continue;
      dictionary.set(value, dictionary.size); entries++; bytes += size;
    }
  }
  return {...base, lookups, strings: [...lookups].map(([key, values]) => [key, [...values.keys()]])};
}

export function* stringifyNbaPropsMarketValueTable(
  history: {observations: readonly unknown[]}, plan: ValuePlan,
): Generator<string> {
  yield `{"format":${JSON.stringify(NBA_PROPS_MARKET_VALUE_TABLE)},"properties":`;
  yield JSON.stringify(plan.properties);
  yield ',"layouts":'; yield JSON.stringify(plan.layouts);
  yield ',"strings":'; yield JSON.stringify(plan.strings); yield ',"rows":[';
  for (let index = 0; index < history.observations.length; index++) {
    if (index) yield ",";
    const layout = plan.rowLayouts[index]!, keys = plan.layouts[layout]!;
    const row = history.observations[index] as Record<string, unknown>;
    const values = keys.map(key => {
      const value = row[key], dictionary = plan.lookups.get(key);
      if (!dictionary) return value;
      const reference = typeof value === "string" ? dictionary.get(value) : undefined;
      if (reference !== undefined) return [reference];
      // Escape every original array in a dictionary column, including [7].
      // Literal JSON objects, numbers, booleans and null stay literal.
      return Array.isArray(value) ? [null, value] : value;
    });
    const encoded = JSON.stringify(values);
    yield keys.length ? `[${layout},${encoded.slice(1)}` : `[${layout}]`;
  }
  yield "]}";
}

export function parseNbaPropsMarketValueTable(value: unknown, maxRows: number): unknown {
  if (!object(value) || value.format !== NBA_PROPS_MARKET_VALUE_TABLE
    || Object.keys(value).sort().join(",") !== "format,layouts,properties,rows,strings"
    || !Array.isArray(value.layouts) || value.layouts.length > MAX_LAYOUTS
    || !Array.isArray(value.rows) || value.rows.length > maxRows
    || !Array.isArray(value.strings) || value.strings.length > VALUE_COLUMNS.size) {
    throw new Error("Invalid NBA market value table.");
  }
  const dictionaries = new Map<string, string[]>();
  let entries = 0, bytes = 0;
  for (const item of value.strings) {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== "string"
      || !VALUE_COLUMNS.has(item[0]) || dictionaries.has(item[0]) || !Array.isArray(item[1])
      || item[1].length > MAX_COLUMN_STRINGS || !item[1].every(x => typeof x === "string")) {
      throw new Error("Invalid NBA market string dictionary.");
    }
    const strings = item[1] as string[];
    if (new Set(strings).size !== strings.length) throw new Error("Ambiguous NBA market string dictionary.");
    for (const text of strings) {
      const size = Buffer.byteLength(text);
      if (size > MAX_STRING_BYTES) throw new Error("NBA market string exceeds bound.");
      bytes += size;
    }
    entries += strings.length;
    if (entries > MAX_TOTAL_STRINGS || bytes > MAX_DICTIONARY_BYTES) throw new Error("NBA market dictionaries exceed bound.");
    dictionaries.set(item[0], strings);
  }
  const expectedColumns = new Set<string>();
  for (const layout of value.layouts) {
    if (!Array.isArray(layout) || layout.length > MAX_COLUMNS || !layout.every(key => typeof key === "string")) {
      throw new Error("Invalid NBA market value layout.");
    }
    for (const key of layout) if (VALUE_COLUMNS.has(key)) expectedColumns.add(key);
  }
  if (expectedColumns.size !== dictionaries.size || [...expectedColumns].some(key => !dictionaries.has(key))) {
    throw new Error("Incomplete NBA market string dictionaries.");
  }
  // The original R1 parser independently validates complete layouts, properties,
  // tuple widths, keys and rows after R2 references are expanded in place.
  for (const tuple of value.rows) {
    if (!Array.isArray(tuple) || !Number.isInteger(tuple[0]) || tuple[0] < 0
      || tuple[0] >= value.layouts.length || !Array.isArray(value.layouts[tuple[0]])) {
      throw new Error("Invalid NBA market value row.");
    }
    const keys = value.layouts[tuple[0]] as unknown[];
    if (keys.length > MAX_COLUMNS || tuple.length !== keys.length + 1) throw new Error("Invalid NBA market value width.");
    for (let column = 0; column < keys.length; column++) {
      const key = keys[column], dictionary = typeof key === "string" ? dictionaries.get(key) : undefined;
      const cell = tuple[column + 1];
      if (!dictionary || !Array.isArray(cell)) continue;
      if (cell.length === 1 && Number.isSafeInteger(cell[0]) && cell[0] >= 0 && cell[0] < dictionary.length) {
        tuple[column + 1] = dictionary[cell[0]];
      } else if (cell.length === 2 && cell[0] === null && Array.isArray(cell[1])) {
        tuple[column + 1] = cell[1];
      } else throw new Error("Invalid NBA market string reference.");
    }
  }
  return parseNbaPropsMarketRowTable({format: NBA_PROPS_MARKET_ROW_TABLE,
    properties: value.properties, layouts: value.layouts, rows: value.rows}, maxRows);
}

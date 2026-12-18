// Minimal JSON Schema checker: only the keywords used in schema/lesson.schema.json.

const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);

export function schemaErrors(schema, value, root = schema, at = '') {
  if (schema.$ref) {
    const target = schema.$ref.replace(/^#\//, '').split('/').reduce((node, key) => node[key], root);
    return schemaErrors(target, value, root, at);
  }
  const where = at || 'lesson';
  if (schema.anyOf) {
    // Questions and figures name their variant, so report only the matching variant's errors.
    const variants = schema.anyOf.map((s) => (s.$ref ? s.$ref.replace(/^#\//, '').split('/').reduce((n, k) => n[k], root) : s));
    const tag = ['type', 'kind'].find((k) => variants.every((v) => v.properties?.[k]?.const !== undefined));
    const match = tag && variants.find((v) => v.properties[tag].const === value?.[tag]);
    if (match) return schemaErrors(match, value, root, at);
    return [`${where}: unknown ${tag ?? 'variant'} "${value?.[tag]}"`];
  }
  if (schema.const !== undefined) return value === schema.const ? [] : [`${where}: must be "${schema.const}"`];
  const actual = typeOf(value);
  if (schema.type && schema.type !== actual && !(schema.type === 'number' && actual === 'integer')) {
    return [`${where}: must be ${schema.type}, found ${actual}`];
  }
  const errors = [];
  const fail = (message) => errors.push(`${where}: ${message}`);
  if (schema.enum && !schema.enum.includes(value)) fail(`"${value}" is not one of ${schema.enum.join(', ')}`);
  if (actual === 'string') {
    if (value.length < (schema.minLength ?? 0)) fail(`shorter than ${schema.minLength} characters`);
    if (value.length > (schema.maxLength ?? Infinity)) fail(`longer than ${schema.maxLength} characters (${value.length})`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail(`"${value}" does not match ${schema.pattern}`);
  }
  if (actual === 'integer' || actual === 'number') {
    if (value < (schema.minimum ?? -Infinity)) fail(`below ${schema.minimum}`);
    if (value > (schema.maximum ?? Infinity)) fail(`above ${schema.maximum}`);
  }
  if (actual === 'array') {
    if (value.length < (schema.minItems ?? 0)) fail(`needs at least ${schema.minItems} items, has ${value.length}`);
    if (value.length > (schema.maxItems ?? Infinity)) fail(`allows at most ${schema.maxItems} items, has ${value.length}`);
    if (schema.items) value.forEach((v, i) => errors.push(...schemaErrors(schema.items, v, root, `${at}[${i + 1}]`)));
  }
  if (actual === 'object') {
    for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) fail(`"${key}" is missing`);
    for (const [key, v] of Object.entries(value)) {
      const child = schema.properties?.[key];
      if (child) errors.push(...schemaErrors(child, v, root, at ? `${at}.${key}` : key));
      else if (schema.additionalProperties === false) fail(`unknown field "${key}"`);
    }
  }
  return errors;
}

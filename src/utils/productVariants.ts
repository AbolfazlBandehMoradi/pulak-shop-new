import type { ProductVariant } from './shopApi';

export type VariantSelection = ReadonlyMap<number, number>;

export function getVariantPicker(variants: ProductVariant[], selection: VariantSelection) {
  const attributes = new Map<number, string>();
  const active = variants.filter((variant) => variant.isActive).map((variant) => {
    const options = new Map<number, { id: number; label: string }>();
    let duplicateAttribute = false;
    const values = Array.isArray(variant.attributeValues) ? variant.attributeValues : [];
    for (const value of values) {
      if (!value) continue;
      const { attributeId, attributeName, attributeCode, optionId, optionLabel, optionValue } = value;
      if (!Number.isInteger(attributeId) || !Number.isInteger(optionId)) continue;
      if (options.has(attributeId)) duplicateAttribute = true;
      if (!attributes.has(attributeId)) attributes.set(attributeId, attributeName || attributeCode);
      options.set(attributeId, { id: optionId, label: optionLabel || optionValue || String(optionId) });
    }
    return { variant, options, duplicateAttribute };
  });

  const complete = active.filter(({ options, duplicateAttribute }) =>
    !duplicateAttribute && options.size === attributes.size);
  let candidates = complete;
  let ready = true;
  const groups = Array.from(attributes, ([id, label]) => {
    const choices = new Map<number, string>();
    for (const { options } of candidates) {
      const option = options.get(id);
      if (option) choices.set(option.id, option.label);
    }
    const selected = selection.get(id);
    const selectedId = ready && selected !== undefined && choices.has(selected) ? selected : null;
    const group = {
      id,
      label,
      selectedId,
      enabled: ready,
      options: Array.from(choices, ([id, label]) => ({ id, label })),
    };
    if (selectedId === null) ready = false;
    else candidates = candidates.filter(({ options }) => options.get(id)?.id === selectedId);
    return group;
  });

  return {
    groups,
    variant: groups.length && ready && candidates.length === 1 ? candidates[0].variant : undefined,
    invalid: !complete.length || !groups.length || (ready && candidates.length !== 1),
  };
}

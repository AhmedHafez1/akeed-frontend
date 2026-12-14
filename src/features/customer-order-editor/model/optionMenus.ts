import type { CustomerEditableOrder } from '../api/customerOrderEditorApi'

type Line = CustomerEditableOrder['lines'][number]
type Attribute = { name: string; value: string }

export interface OptionMenu {
  name: string
  value: string
  values: { value: string; available: boolean }[]
}

/** The current variant is '' in the editor's selection. */
function choices(line: Line) {
  return [
    { id: '', available: true, attributes: line.attributes ?? [] },
    ...line.options.map((option) => ({
      id: option.id,
      available: option.available,
      attributes: option.attributes ?? [],
    })),
  ]
}

const valueOf = (attributes: Attribute[], name: string) =>
  attributes.find((attribute) => attribute.name === name)?.value

/**
 * One menu per size, age or color that varies on the line. Null when the
 * server sent no attributes, so the editor keeps its single variant menu.
 */
export function optionMenus(line: Line, selectedId = ''): OptionMenu[] | null {
  if (!line.attributes?.length) return null
  const all = choices(line)
  const selected = all.find(({ id }) => id === selectedId) ?? all[0]
  return line.attributes
    .filter(({ values }) => values.length > 1)
    .map(({ name, values }) => ({
      name,
      value: valueOf(selected.attributes, name) ?? '',
      values: values.map((value) => ({
        value,
        available: all.some(
          (choice) =>
            choice.available && valueOf(choice.attributes, name) === value
        ),
      })),
    }))
}

/**
 * The variant for a new value in one menu. When the exact combination is not
 * available, the closest available variant with that value is chosen and the
 * other attributes it changes are returned.
 */
export function pickOption(
  line: Line,
  selectedId: string,
  name: string,
  value: string
): { variantId: string; changed: Attribute[] } | null {
  const all = choices(line)
  const selected = all.find(({ id }) => id === selectedId) ?? all[0]
  const matches = all.filter(
    (choice) => choice.available && valueOf(choice.attributes, name) === value
  )
  const shared = (choice: (typeof all)[number]) =>
    selected.attributes.filter(
      (attribute) =>
        attribute.name !== name &&
        valueOf(choice.attributes, attribute.name) === attribute.value
    ).length
  const [best] = matches.sort((left, right) => shared(right) - shared(left))
  if (!best) return null
  return {
    variantId: best.id,
    changed: best.attributes.filter(
      (attribute) =>
        attribute.name !== name &&
        valueOf(selected.attributes, attribute.name) !== attribute.value
    ),
  }
}

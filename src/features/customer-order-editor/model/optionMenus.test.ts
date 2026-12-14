import { describe, expect, it } from 'vitest'
import { optionMenus, pickOption } from './optionMenus'

const attributes = (size: string, color: string) => [
  { name: 'Size', value: size },
  { name: 'Color', value: color },
]
const tee = {
  id: 'tee',
  title: 'Everyday cotton tee',
  variantTitle: 'Medium / Olive',
  quantity: 2,
  attributes: [
    {
      name: 'Size',
      value: 'Medium',
      values: ['Small', 'Medium', 'Large', 'XL'],
    },
    { name: 'Color', value: 'Olive', values: ['Olive', 'Sand'] },
  ],
  options: [
    {
      id: 's-olive',
      title: 'Small / Olive',
      available: true,
      attributes: attributes('Small', 'Olive'),
    },
    {
      id: 'm-sand',
      title: 'Medium / Sand',
      available: true,
      attributes: attributes('Medium', 'Sand'),
    },
    {
      id: 'l-olive',
      title: 'Large / Olive',
      available: false,
      attributes: attributes('Large', 'Olive'),
    },
    {
      id: 'l-sand',
      title: 'Large / Sand',
      available: true,
      attributes: attributes('Large', 'Sand'),
    },
    {
      id: 'xl-sand',
      title: 'XL / Sand',
      available: false,
      attributes: attributes('XL', 'Sand'),
    },
  ],
}

describe('option menus', () => {
  it('shows one menu per varying attribute in store order', () => {
    expect(optionMenus(tee)).toEqual([
      {
        name: 'Size',
        value: 'Medium',
        values: [
          { value: 'Small', available: true },
          { value: 'Medium', available: true },
          { value: 'Large', available: true },
          { value: 'XL', available: false },
        ],
      },
      {
        name: 'Color',
        value: 'Olive',
        values: [
          { value: 'Olive', available: true },
          { value: 'Sand', available: true },
        ],
      },
    ])
    expect(optionMenus(tee, 'l-sand')?.map(({ value }) => value)).toEqual([
      'Large',
      'Sand',
    ])
  })

  it('hides an attribute that does not vary and falls back without attributes', () => {
    const socks = {
      ...tee,
      attributes: [
        { name: 'Age', value: '4-8 Years', values: ['1-3 Years', '4-8 Years'] },
        { name: 'Color', value: 'White', values: ['White'] },
      ],
      options: [
        {
          id: 'small',
          title: '1-3 Years / White',
          available: true,
          attributes: [
            { name: 'Age', value: '1-3 Years' },
            { name: 'Color', value: 'White' },
          ],
        },
      ],
    }
    expect(optionMenus(socks)?.map(({ name }) => name)).toEqual(['Age'])
    expect(optionMenus({ ...tee, attributes: undefined })).toBeNull()
    expect(
      optionMenus({
        ...tee,
        attributes: [{ name: 'Color', value: 'Red', values: ['Red'] }],
        options: [],
      })
    ).toEqual([])
  })

  it('picks the exact combination when it is available', () => {
    expect(pickOption(tee, '', 'Color', 'Sand')).toEqual({
      variantId: 'm-sand',
      changed: [],
    })
    expect(pickOption(tee, 'm-sand', 'Size', 'Medium')).toEqual({
      variantId: 'm-sand',
      changed: [],
    })
    expect(pickOption(tee, 'm-sand', 'Color', 'Olive')).toEqual({
      variantId: '',
      changed: [],
    })
  })

  it('switches the other menu when the combination is not available', () => {
    expect(pickOption(tee, '', 'Size', 'Large')).toEqual({
      variantId: 'l-sand',
      changed: [{ name: 'Color', value: 'Sand' }],
    })
    expect(pickOption(tee, '', 'Size', 'XL')).toBeNull()
  })
})

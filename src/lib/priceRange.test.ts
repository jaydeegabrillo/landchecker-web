import { describe, expect, it } from 'vitest'
import { priceScale, rangeLabel, shortPrice, toPriceFilter } from './priceRange'

const sale = priceScale('sale')
const rent = priceScale('rent')

describe('priceScale', () => {
  it('uses the sale scale for sale and for any listing type', () => {
    expect(priceScale('sale')).toEqual({
      max: 3000000,
      step: 25000,
      suffix: '',
    })
    expect(priceScale()).toEqual(priceScale('sale'))
  })
  it('uses a weekly scale for rent', () => {
    expect(priceScale('rent')).toEqual({ max: 2000, step: 50, suffix: ' /wk' })
  })
})

describe('shortPrice', () => {
  it.each([
    [400000, '$400k'],
    [1500000, '$1.5M'],
    [1250000, '$1.25M'],
    [3000000, '$3M'],
    [800, '$800'],
    [2000, '$2,000'],
    [812345, '$812k'],
    [0, '$0'],
  ])('%d is %s', (amount, text) => {
    expect(shortPrice(amount)).toBe(text)
  })
})

describe('rangeLabel', () => {
  it.each([
    [undefined, undefined, sale, 'Any price'],
    [400000, 1500000, sale, '$400k – $1.5M'],
    [1000000, undefined, sale, '$1M+'],
    [undefined, 800, rent, 'Up to $800 /wk'],
    [400, 800, rent, '$400 – $800 /wk'],
    [500, undefined, rent, '$500+ /wk'],
  ] as const)('%s to %s', (min, max, scale, text) => {
    expect(rangeLabel(min, max, scale)).toBe(text)
  })
})

describe('toPriceFilter', () => {
  it('drops ends that sit at the limits', () => {
    expect(toPriceFilter(0, 3000000, sale)).toEqual({})
    expect(toPriceFilter(25000, 3000000, sale)).toEqual({ min_price: 25000 })
    expect(toPriceFilter(0, 800, rent)).toEqual({ max_price: 800 })
    expect(toPriceFilter(400, 800, rent)).toEqual({
      min_price: 400,
      max_price: 800,
    })
  })
})

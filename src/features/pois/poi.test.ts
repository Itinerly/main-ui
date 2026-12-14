import { describe, expect, test } from 'bun:test'
import { makePoi } from '../../../test/fixtures'
import { byPopularity, findByName, typicalVisit } from './poi'

const stats = (sitelinks: number, views: number) => ({
  wikidata_sitelinks: sitelinks,
  pageviews_en_monthly_median: views,
  pageviews_pl_monthly_median: null,
  retrieved_on: '2026-12-01',
})

describe('byPopularity', () => {
  test('ranks by how many wikis cover a place, then by how often they are read', () => {
    const pois = [
      makePoi('Unknown'),
      makePoi('Read a lot', { statistics: stats(5, 900) }),
      makePoi('Widely covered', { statistics: stats(40, 10) }),
      makePoi('Read a little', { statistics: stats(5, 20) }),
    ]
    expect(byPopularity(pois).map((p) => p.id)).toEqual([
      'Widely covered',
      'Read a lot',
      'Read a little',
      'Unknown',
    ])
  })

  test('places nobody wrote about are listed by name', () => {
    const ids = byPopularity([makePoi('Zoo'), makePoi('Arsenal')]).map((p) => p.id)
    expect(ids).toEqual(['Arsenal', 'Zoo'])
  })
})

describe('findByName', () => {
  const brama = makePoi('gate', { name_en: 'Poznań Gate', name_pl: 'Brama Poznania' })
  const slup = makePoi('column', { name_en: null, name_pl: 'Słup Maryjny' })
  const find = (typed: string) => findByName([brama, slup], typed).map((p) => p.id)

  test('finds a place by its English or Polish name, typed without accents', () => {
    expect(find('poznan gate')).toEqual(['gate'])
    expect(find('brama')).toEqual(['gate'])
    expect(find('SLUP')).toEqual(['column'])
  })

  test('every word has to fit, and nothing typed finds nothing', () => {
    expect(find('brama maryjny')).toEqual([])
    expect(find('  ')).toEqual([])
  })
})

describe('typicalVisit', () => {
  test('is the usual stay in minutes, or nothing when unknown', () => {
    expect(
      typicalVisit(makePoi('a', { visit_duration: { min_m: 30, avg_m: 59.6, max_m: 90 } })),
    ).toBe('60 min')
    expect(typicalVisit(makePoi('a'))).toBeNull()
  })
})

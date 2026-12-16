import { describe, expect, it } from 'vitest'
import { changedTastes } from './profile.utils'

const tastes = { diets: ['halal'], leaveOut: ['pork'], usualSpend: '5k' } as const

describe('changedTastes', () => {
  it('keeps only the fields that changed', () => {
    expect(changedTastes({ ...tastes, diets: [...tastes.diets], leaveOut: [...tastes.leaveOut] }, {
      diets: ['halal'],
      leaveOut: ['pork', 'okra'],
      usualSpend: '5k',
    })).toEqual({ leaveOut: ['pork', 'okra'] })
  })

  it('returns null when nothing changed', () => {
    expect(changedTastes({ diets: ['halal'], leaveOut: ['pork'], usualSpend: '5k' }, {
      diets: ['halal'],
      leaveOut: ['pork'],
      usualSpend: '5k',
    })).toBeNull()
  })

  it('reports an emptied list', () => {
    expect(changedTastes({ diets: ['halal'], leaveOut: [], usualSpend: 'any' }, {
      diets: [],
      leaveOut: [],
      usualSpend: '8k',
    })).toEqual({ diets: [], usualSpend: '8k' })
  })
})

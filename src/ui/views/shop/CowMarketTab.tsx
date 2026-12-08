import React, { useEffect, useState } from 'react'
import { PURCHASEABLE_COW_PENS } from '../../../farmhand/constants.js'
import { genders } from '../../../farmhand/enums.js'
import { COW_COLOR_NAMES } from '../../../farmhand/strings.js'
import { getCowImage } from '../../../farmhand/utils/getCowImage.js'
import { getCowValue } from '../../../farmhand/utils/getCowValue.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { SoundFX } from '../../../systems/audio.js'
import { PixelSprite } from '../../components/PixelSprite.js'

export const CowMarketTab: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [cowImg, setCowImg] = useState<string | null>(null)

  useEffect(() => {
    if (!state?.cowForSale) return
    let active = true
    void getCowImage(state.cowForSale).then(url => {
      if (active) setCowImg(url)
    })
    return () => {
      active = false
    }
  }, [state?.cowForSale])

  if (!state) return null

  const cow = state.cowForSale
  const penCap = PURCHASEABLE_COW_PENS.get(state.purchasedCowPen)?.cows ?? 0
  const price = getCowValue(cow, false)
  const canBuy =
    state.purchasedCowPen > 0 &&
    state.cowInventory.length < penCap &&
    state.money >= price

  return (
    <div className="wood-card" style={{ maxWidth: 420, display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <PixelSprite src={cowImg} size={56} />
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{cow.name}</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
            {COW_COLOR_NAMES[cow.color] ?? cow.color} •{' '}
            {cow.gender === genders.FEMALE ? '♀️ Female (Milk)' : '♂️ Male (Fertilizer)'}
          </div>
          <div style={{ fontWeight: 800, marginTop: 2 }}>{moneyString(price)}</div>
        </div>
      </div>

      {state.purchasedCowPen === 0 ? (
        <div style={{ fontSize: '0.84rem', color: 'var(--danger)' }}>
          Buy a Cow Pen in the Expansions tab before adopting cows!
        </div>
      ) : state.cowInventory.length >= penCap ? (
        <div style={{ fontSize: '0.84rem', color: 'var(--danger)' }}>
          Your Cow Pen is full ({state.cowInventory.length}/{penCap}).
        </div>
      ) : null}

      <button
        type="button"
        className="btn-cozy btn-love"
        disabled={!canBuy}
        onClick={() => {
          SoundFX.moo()
          void dispatch({ type: 'BUY_COW' })
        }}
      >
        🐮 Adopt {cow.name} ({moneyString(price)})
      </button>
    </div>
  )
}

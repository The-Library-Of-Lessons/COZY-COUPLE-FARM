import React, { useState } from 'react'
import { LOAN_INTEREST_RATE } from '../../../farmhand/constants.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { SoundFX } from '../../../systems/audio.js'
import { WoodPanel } from '../../components/WoodPanel.js'

export const LoanPanel: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [amountInput, setAmountInput] = useState('100')
  if (!state) return null

  const amount = Math.max(0, Number(amountInput) || 0)

  const handlePay = (payAmt: number) => {
    if (payAmt <= 0) return
    SoundFX.coin()
    void dispatch({ type: 'ADJUST_LOAN', amount: -payAmt })
  }

  const handleBorrow = (borrowAmt: number) => {
    if (borrowAmt <= 0) return
    SoundFX.coin()
    void dispatch({ type: 'ADJUST_LOAN', amount: borrowAmt })
  }

  return (
    <WoodPanel
      title="🏦 Bank & Loan"
      subtitle={`Daily interest: ${(LOAN_INTEREST_RATE * 100).toFixed(0)}% • 5% of farm sales auto-pay loan`}
    >
      <div style={{ display: 'grid', gap: 10 }}>
        <div className="wood-card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span>
            Current Loan Balance:{' '}
            <strong style={{ color: state.loanBalance > 0 ? 'var(--danger)' : '#2b6e38' }}>
              {moneyString(state.loanBalance)}
            </strong>
          </span>
          <span>
            Total Revenue: <strong>{moneyString(state.revenue)}</strong>
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <input
            type="number"
            min={1}
            step={10}
            className="input-cozy"
            style={{ maxWidth: 140 }}
            value={amountInput}
            onChange={e => setAmountInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-cozy btn-primary"
            disabled={state.loanBalance <= 0 || state.money <= 0 || amount <= 0}
            onClick={() => handlePay(amount)}
          >
            Pay Loan
          </button>
          <button
            type="button"
            className="btn-cozy"
            disabled={state.loanBalance <= 0 || state.money <= 0}
            onClick={() => handlePay(Math.min(state.loanBalance, state.money))}
          >
            Pay Max
          </button>
          <button
            type="button"
            className="btn-cozy btn-warm"
            disabled={amount <= 0}
            onClick={() => handleBorrow(amount)}
          >
            Borrow Loan
          </button>
        </div>
      </div>
    </WoodPanel>
  )
}

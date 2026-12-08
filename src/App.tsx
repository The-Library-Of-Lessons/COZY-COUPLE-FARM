import React from 'react'
import { stageFocusType } from './farmhand/enums.js'
import { FarmProvider, useFarm } from './state/FarmProvider.js'
import { EntryGate } from './ui/entry/EntryGate.js'
import { AppShell } from './ui/layout/AppShell.js'
import { AchievementsView } from './ui/views/AchievementsView.js'
import { CellarView } from './ui/views/CellarView.js'
import { CowPenView } from './ui/views/CowPenView.js'
import { FieldView } from './ui/views/FieldView.js'
import { ForestView } from './ui/views/ForestView.js'
import { HomeView } from './ui/views/home/HomeView.js'
import { InventoryView } from './ui/views/InventoryView.js'
import { ShopView } from './ui/views/shop/ShopView.js'
import { ShuffleView } from './ui/views/shuffle/ShuffleView.js'
import { WorkshopView } from './ui/views/WorkshopView.js'

const StageRouter: React.FC = () => {
  const { stage } = useFarm()
  switch (stage) {
    case stageFocusType.HOME:
      return <HomeView />
    case stageFocusType.FIELD:
      return <FieldView />
    case stageFocusType.FOREST:
      return <ForestView />
    case stageFocusType.COW_PEN:
      return <CowPenView />
    case stageFocusType.SHOP:
      return <ShopView />
    case stageFocusType.INVENTORY:
      return <InventoryView />
    case stageFocusType.WORKSHOP:
      return <WorkshopView />
    case stageFocusType.CELLAR:
      return <CellarView />
    case stageFocusType.FARMHAND_SHUFFLE:
      return <ShuffleView />
    case stageFocusType.NONE:
    default:
      return <AchievementsView />
  }
}

const MainGate: React.FC = () => {
  const { session, state } = useFarm()
  if (!session.connected || !state) {
    return <EntryGate />
  }
  return (
    <AppShell>
      <StageRouter />
    </AppShell>
  )
}

export const App: React.FC = () => (
  <FarmProvider>
    <MainGate />
  </FarmProvider>
)

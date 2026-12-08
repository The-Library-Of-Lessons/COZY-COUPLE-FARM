import { AppState } from '../core/store.js';
import * as firebaseAdapter from './firebaseAdapter.js';
import * as localAdapter from './localAdapter.js';

function activeAdapter() {
  return AppState.mode === 'online' ? firebaseAdapter : localAdapter;
}

export function subscribeOpenRooms(callback) {
  return firebaseAdapter.subscribeOpenRooms(callback);
}

export async function connectFarm(mode, farmCode, playerId, options = {}) {
  await disconnectFarm();
  AppState.mode = mode === 'online' ? 'online' : 'offline';
  return activeAdapter().connect(farmCode, playerId, options);
}

export async function disconnectFarm() {
  await firebaseAdapter.disconnect();
  await localAdapter.disconnect();
}

export function getServerNow() {
  return activeAdapter().getServerNow();
}

export function updatePresence(force = false) {
  activeAdapter().updatePresence(force);
}

export function setPlot(plotId, plotData) {
  return activeAdapter().setPlot(plotId, plotData);
}

export function setPlotsBatch(plotMap) {
  return activeAdapter().setPlotsBatch(plotMap);
}

export function setTree(treeId, treeData) {
  return activeAdapter().setTree(treeId, treeData);
}

export function setAnimal(animalId, animalData) {
  return activeAdapter().setAnimal(animalId, animalData);
}

export function setPet(petData) {
  return activeAdapter().setPet(petData);
}

export function unlockMilestone(milestoneId, unlockedAt) {
  return activeAdapter().unlockMilestone(milestoneId, unlockedAt);
}

export function transactMeta(mutator) {
  return activeAdapter().transactMeta(mutator);
}

export function transactSeeds(cropId, delta) {
  return activeAdapter().transactSeeds(cropId, delta);
}

export function transactBarn(mutator) {
  return activeAdapter().transactBarn(mutator);
}

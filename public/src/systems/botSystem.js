import { AppState } from '../core/store.js';
import { ensureRemoteAvatar, showAvatarBubble } from '../world/avatarRenderer.js';

export function spawnDemoBot() {
  AppState.botEnabled = true;
  AppState.botState = {
    x: -2.2,
    z: 3.4,
    targetX: -2.2,
    targetZ: 1.5,
    waitUntil: 0,
    emoteAt: 0
  };
  AppState.remotePlayers.bot_partner = {
    name: AppState.profile.name.toLowerCase() === 'jenniva' ? 'Adrian' : 'Jenniva',
    color: '#f43f5e',
    hat: 'bow',
    x: -2.2,
    z: 3.4,
    targetX: -2.2,
    targetZ: 1.5,
    rotY: 0,
    targetRotY: 0,
    anim: 'walk',
    lastSeen: Date.now()
  };
  ensureRemoteAvatar('bot_partner', AppState.remotePlayers.bot_partner);
}

export function updateDemoBot(dt, now) {
  if (!AppState.botEnabled || !AppState.remotePlayers.bot_partner) return;
  if (AppState.localPlayer.holdingWith === 'bot_partner') return;
  const bot = AppState.remotePlayers.bot_partner;
  const st = AppState.botState;
  const dx = st.targetX - bot.x;
  const dz = st.targetZ - bot.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.25) {
    const spd = 2.6 * dt;
    bot.targetX = bot.x + (dx / dist) * Math.min(spd, dist);
    bot.targetZ = bot.z + (dz / dist) * Math.min(spd, dist);
    bot.targetRotY = Math.atan2(dx, dz);
    bot.anim = 'walk';
  } else {
    bot.anim = 'idle';
    if (now > st.waitUntil) {
      st.targetX = -4.2 + Math.random() * 8.2;
      st.targetZ = -2.0 + Math.random() * 6.5;
      st.waitUntil = now + 2200 + Math.random() * 2500;
      if (now - st.emoteAt > 9000) {
        st.emoteAt = now;
        const msgs = ['❤️', "Let's farm!", '👋', 'So cozy ✨'];
        showAvatarBubble('bot_partner', msgs[Math.floor(Math.random() * msgs.length)]);
      }
    }
  }
}

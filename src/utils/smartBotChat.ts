/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameWorld, MembershipTier } from '../types/game';

interface BotProfile {
  name: string;
  tier: MembershipTier;
  personality: 'supreme_elite' | 'premium_pro' | 'standard_gamer';
}

const SERVER_BOTS: BotProfile[] = [
  { name: '✦ [Supreme] GoldenValkyrie', tier: 'supreme', personality: 'supreme_elite' },
  { name: '✦ [Supreme] Emperor_Nova', tier: 'supreme', personality: 'supreme_elite' },
  { name: '★ [Premium] Cyber_Nova99', tier: 'premium', personality: 'premium_pro' },
  { name: '★ [Premium] Valkyrie_Runner', tier: 'premium', personality: 'premium_pro' },
  { name: 'xX_SpeedRunner_Xx', tier: 'standard', personality: 'standard_gamer' },
];

/**
 * Generates an intelligent, 100x smarter response from in-game bots reflecting their exact assigned rank.
 * Supreme & Premium bots are more helpful, engaging, and provide tactical pro advice!
 */
export function getSmartBotReply(message: string, world: GameWorld, preferredTier?: MembershipTier): { sender: string; text: string } {
  const lower = message.toLowerCase().trim();
  
  // Choose bot matching server tier if specified
  const filteredBots = preferredTier 
    ? SERVER_BOTS.filter(b => b.tier === preferredTier) 
    : SERVER_BOTS;
  const bot = filteredBots[Math.floor(Math.random() * filteredBots.length)] || SERVER_BOTS[0];
  const sender = bot.name;
  const isSupreme = bot.tier === 'supreme';
  const isPremium = bot.tier === 'premium';

  // 1. Stock market / BloxStock
  if (lower.includes('stock') || lower.includes('invest') || lower.includes('bloxstock') || lower.includes('market')) {
    if (isSupreme) {
      return {
        sender,
        text: `✦ [Supreme Market Insight]: I invested 2,000 B$ into $${world.category.toUpperCase()}! As Supreme, our boosted analytics forecast a huge bullish dividend pump! Check BloxStock in the top bar! 📈`,
      };
    }
    return {
      sender,
      text: "You can invest in games on the BloxStock market! Click the BloxStock icon in the top header to trade shares using your B$!",
    };
  }

  // 2. Try on / Avatar free trial
  if (lower.includes('try on') || lower.includes('trial') || lower.includes('preview') || lower.includes('avatar shop')) {
    if (isSupreme || isPremium) {
      return {
        sender,
        text: "The new 'Try On' button in the Avatar Shop is amazing! You can free trial any unowned hat, wings, aura, or face on your 3D turntable before buying! 👔✨",
      };
    }
    return {
      sender,
      text: "Just head to the Avatar Shop and click 'Try On' on any item to preview how it looks on you without spending a single B$!",
    };
  }

  // 3. YouTubers / NovaTube
  if (lower.includes('youtube') || lower.includes('utuber') || lower.includes('stream') || lower.includes('video') || lower.includes('watch')) {
    return {
      sender,
      text: "Premium and Supreme VIPs have an exclusive NovaTube tab in the header where you can watch top NovaBlox UTubers speedrun worlds and show hidden glitch spots! 🎬",
    };
  }

  // 4. Friend requests
  if (lower.includes('friend') || lower.includes('add me') || lower.includes('be friend')) {
    if (isSupreme) {
      return {
        sender,
        text: "I would be honored to add you to my VIP squad! Sent you a friend request — check your Friends modal in the top menu! 🤝",
      };
    }
    return {
      sender,
      text: "I just sent you a friend request! Check your Friends list in the top menu! 🤝",
    };
  }

  // 5. Jumping & Parkour help
  if (lower.includes('jump') || lower.includes('how to jump') || lower.includes('coyote') || lower.includes('parkour') || lower.includes('hard') || lower.includes('stuck')) {
    if (isSupreme) {
      return {
        sender,
        text: "Pro tip from a Supreme runner: Activate Shift-Lock, aim straight down the centerline, and jump at the very last pixel of the platform. The coyote jump buffer gives you extra reach! 🚀",
      };
    }
    if (isPremium) {
      return {
        sender,
        text: "Press [Space] right before you touch the edge! Shift-Lock makes corner jumps 10x easier so your camera stays locked.",
      };
    }
    return {
      sender,
      text: "Press [Space] to jump! Hold [Shift] to sprint. Shift-Lock makes jumps way easier!",
    };
  }

  // 6. Shift-Lock
  if (lower.includes('shift') || lower.includes('lock') || lower.includes('camera') || lower.includes('crosshair')) {
    if (isSupreme) {
      return {
        sender,
        text: "Click Shift-Lock on your HUD right now! It gives you esports-grade camera tracking so your avatar instantly aligns with your crosshair.",
      };
    }
    return {
      sender,
      text: "Click the 'Shift-Lock' button on your HUD! It locks the crosshair so your avatar turns with your mouse.",
    };
  }

  // 7. BloxCoins (B$) & Currency
  if (lower.includes('coin') || lower.includes('bloxcoin') || lower.includes('money') || lower.includes('cash') || lower.includes('b$') || lower.includes('donate') || lower.includes('quest')) {
    if (world.category === 'Tycoon') {
      return {
        sender,
        text: "The Crystal Reactor boosts your PTS Score for your High Score Champion Daily Quest! Claim the 6 Daily Quests (10–150 B$) and Daily Login Bonus for B$!",
      };
    }
    if (isSupreme) {
      return {
        sender,
        text: "Check the Daily Quests button in the top bar! There are 6 Daily Quests worth 10–150 B$ each, plus Daily Login Rewards (500 B$/day for Supreme VIPs)!",
      };
    }
    return {
      sender,
      text: "Earn B$ from your Daily Login Bonus and by finishing the 6 Daily Quests (10–150 B$ each)! Collecting Orbs, beating checkpoints, and getting KOs in-game progresses your quests!",
    };
  }

  // 8. Shooting & Weapons
  if (lower.includes('shoot') || lower.includes('gun') || lower.includes('laser') || lower.includes('weapon') || lower.includes('attack')) {
    return {
      sender,
      text: "Press [2] to equip your Laser Blaster, then left-click to fire high-energy plasma shots at targets!",
    };
  }

  // 9. Checkpoints & Stage help
  if (lower.includes('checkpoint') || lower.includes('flag') || lower.includes('stage') || lower.includes('save')) {
    return {
      sender,
      text: "Walk through the glowing green beacon flags to save your checkpoint! If you ever fall, you respawn right there.",
    };
  }

  // 10. Disappearing blocks / Lava
  if (lower.includes('lava') || lower.includes('pink') || lower.includes('disappear') || lower.includes('fall')) {
    return {
      sender,
      text: "Heads up! Red neon is instant-kill lava, and pink disappearing pads vanish 1.2s after you touch them. Keep sprinting without stopping!",
    };
  }

  // 11. Building & World Studio
  if (lower.includes('build') || lower.includes('studio') || lower.includes('create') || lower.includes('place block')) {
    return {
      sender,
      text: "You can build live in Sandbox worlds or custom maps you created! Click Studio in the navbar to design your own obbies and arenas with zero code.",
    };
  }

  // 12. Premium & Supreme
  if (lower.includes('premium') || lower.includes('supreme') || lower.includes('vip') || lower.includes('rank')) {
    if (isSupreme) {
      return {
        sender,
        text: "Supreme VIP is the highest tier: you get all music tracks free forever, exclusive royal themes, 3500 B$ hourly renewals, Supreme servers, and dragon wings! ✦",
      };
    }
    return {
      sender,
      text: "Premium grants Silver Valkyrie wings, +500 B$/hr, and Premium servers. Supreme grants the Golden Dominus, dragon wings, and full music access!",
    };
  }

  // 13. Greetings
  if (lower.startsWith('hi') || lower.startsWith('hello') || lower.startsWith('hey') || lower.startsWith('yo') || lower === 'sup') {
    if (isSupreme) {
      return {
        sender,
        text: `✦ Greetings! Welcome to ${world.title}! Let me know if you want any tips on beating this world!`,
      };
    }
    return {
      sender,
      text: `Hey! Welcome to ${world.title}! Glad to have you in the server!`,
    };
  }

  // 14. Emote dance command
  if (lower.includes('/e dance') || lower.includes('dance') || lower.includes('floss') || lower.includes('cheer')) {
    return {
      sender,
      text: "*busts out synchronized dance moves* Awesome! Use /e floss, /e cheer, /e wave, or /e flip in chat anytime!",
    };
  }

  // 15. Default Fallback
  if (isSupreme) {
    return {
      sender,
      text: `✦ [Supreme VIP]: You've got this! Focus on the rhythm of your jumps and stay on the center of the path!`,
    };
  }

  return {
    sender,
    text: `Nice one! Keep having fun in ${world.title}! Ask me anything if you need tips!`,
  };
}

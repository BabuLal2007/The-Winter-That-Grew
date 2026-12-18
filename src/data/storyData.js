window.WTG = window.WTG || {};

window.WTG.buildStoryData = function buildStoryData(M) {
  const SEEDS_META = [
    {
      id: "seed_of_life",
      name: "Seed of Life",
      chapter: "Prologue / Ch 1",
      icon: M.ui.icons_and_states[0],
      art: M.seeds.showcase[0],
      desc: "Awakens dormant flora and melts deep frost around living roots."
    },
    {
      id: "seed_of_flow",
      name: "Seed of Flow",
      chapter: "Chapter 2",
      icon: M.ui.icons_and_states[1],
      art: M.seeds.showcase[1],
      desc: "Restores frozen rivers, waterfalls, and ancient water channels."
    },
    {
      id: "seed_of_memory",
      name: "Seed of Memory",
      chapter: "Chapter 3",
      icon: M.ui.icons_and_states[2],
      art: M.seeds.showcase[2],
      desc: "Preserves the forgotten echoes and songs of Elaria's guardians."
    },
    {
      id: "seed_of_roots",
      name: "Seed of Roots",
      chapter: "Chapter 4",
      icon: M.ui.icons_and_states[3],
      art: M.seeds.showcase[3],
      desc: "Binds the deep earth together and resists The Hollow's corruption."
    },
    {
      id: "seed_of_renewal",
      name: "Seed of Renewal",
      chapter: "Chapter 5",
      icon: M.ui.icons_and_states[4],
      art: M.seeds.showcase[4],
      desc: "The final blossom that unites all five seeds to awaken the Heartwood."
    }
  ];

  const ARTIFACTS_META = [
    {
      id: "mira_map",
      name: "Mira's Ancient Map",
      icon: M.ui.icons_and_states[9],
      art: M.props.story_artifacts[8],
      desc: "A weathered parchment charting the five sanctuaries of Elaria."
    },
    {
      id: "wooden_pendant",
      name: "Carved Wooden Pendant",
      icon: M.ui.icons_and_states[10],
      art: M.props.story_artifacts[4],
      desc: "Mira's heirloom. Glows warmly near ancient seeds and memory altars."
    },
    {
      id: "pip_core",
      name: "Pip's Memory Core",
      icon: M.ui.icons_and_states[11],
      art: M.props.story_artifacts[12],
      desc: "The emerald-cyan clockwork heart that powers Pip and reveals hidden runes."
    },
    {
      id: "ancient_key",
      name: "Frosthaven Gate Key",
      icon: M.ui.icons_and_states[13],
      art: M.props.story_artifacts[13],
      desc: "An antique brass and root-forged key used on sealed sanctuary locks."
    }
  ];

  const PORTRAITS = {
    auren_neutral: M.portraits.auren[0],
    auren_happy: M.portraits.auren[2],
    auren_worried: M.portraits.auren[4],
    auren_determined: M.portraits.auren[11],
    auren_surprised: M.portraits.auren[6],
    mira: M.portraits.npcs[3],
    mira_warm: M.portraits.npcs[3],
    mira_echo: M.portraits.braided_woman[7],
    kaelen: M.portraits.npcs[1],
    maeve: M.portraits.npcs[2],
    bran: M.portraits.npcs[0],
    soren: M.portraits.crystal_guardian[0],
    soren_glow: M.portraits.crystal_guardian[7],
    spirit: M.portraits.forest_spirit[0],
    spirit_happy: M.portraits.forest_spirit[2],
    hollow: M.portraits.npcs[4],
    pip: M.ui.icons_and_states[8]
  };

  const CHAPTERS = [
    {
      id: "prologue",
      order: 0,
      tag: "PROLOGUE",
      title: "The Last Green Light",
      cardImage: M.chapter_cards.prologue,
      summary: "Mira entrusts Auren with her map and pendant as a single green light lingers in the snow.",
      backdropType: "parallax",
      backdropKey: "frosthaven_a",
      terrainTileKey: "snow",
      restoredTileKey: "frost_grass",
      pathTileKey: "stone_path",
      worldWidth: 2200,
      spawn: { x: 240, y: 555 },
      isUnderground: false,
      objective: "Speak with Mira, repair Pip at the Workshop [E], and awaken the Seed of Life [1] or [E].",
      openingDialogue: [
        { speaker: "Mira", voiceId: "v_pro_open_01", portrait: PORTRAITS.mira, text: "The frost reached our doorstep overnight, Auren. Take my pendant — Pip's core lies frozen on the workbench." }
      ],
      colliders: [
        { x: 320, y: 500, hw: 105, hh: 22 },
        { x: 960, y: 500, hw: 105, hh: 22 }
      ],
      platforms: [
        { x: 1320, y: 545, w: 120, zTop: 65, image: M.props.structural[4] }
      ],
      npcs: [
        {
          id: "mira_prologue",
          name: "Mira",
          x: 470, y: 545, targetHeight: 185,
          anim: "mira_idle_steady",
          portrait: PORTRAITS.mira,
          dialogue: [
            { speaker: "Mira", voiceId: "v_pro_mira_01", portrait: PORTRAITS.mira, text: "The frost is deepening, Auren. Even the workshop clockwork has seized in the cold." },
            { speaker: "Auren", voiceId: "v_pro_mira_02", portrait: PORTRAITS.auren_worried, text: "The village is silent, Mira... and Pip's emerald core won't wake." },
            { speaker: "Mira", voiceId: "v_pro_mira_03", portrait: PORTRAITS.mira, text: "Bring my pendant to the tinker's bench ahead. Once Pip flies again, follow the green spark to the east." }
          ]
        }
      ],
      creatures: [
        { id: "pro_rabbit", anim: "creature_white_rabbit_idle", x: 1520, y: 585, targetHeight: 56 }
      ],
      props: [
        { id: "pro_cottage", kind: "decor", image: M.props.buildings[0], x: 320, y: 505, scale: 0.44 },
        { id: "pro_workshop", kind: "decor", image: M.props.buildings[1], x: 960, y: 505, scale: 0.44 },
        { id: "pro_fence_1", kind: "decor", image: M.props.village[0], x: 610, y: 515, scale: 0.36 },
        { id: "pro_lantern_1", kind: "decor", image: M.props.village[3], x: 760, y: 515, scale: 0.36 },
        { id: "pro_tree1", kind: "restoration_flora", image: M.nature.flora_3state[0], thawingImage: M.nature.flora_3state[1], restoredImage: M.nature.flora_3state[2], x: 685, y: 505, scale: 0.56 },
        { id: "pro_bush1", kind: "restoration_flora", image: M.nature.flora_3state[3], thawingImage: M.nature.flora_3state[4], restoredImage: M.nature.flora_3state[5], x: 1180, y: 565, scale: 0.38 },
        { id: "pro_flower1", kind: "restoration_flora", image: M.nature.flora_3state[9], thawingImage: M.nature.flora_3state[11], restoredImage: M.nature.flora_3state[14], x: 1640, y: 575, scale: 0.35 },
        { id: "pro_tree2", kind: "decor", image: M.nature.trees[1], x: 1940, y: 505, scale: 0.55 },
        {
          id: "pro_pip_bench",
          kind: "puzzle_pip_repair",
          label: "Repair Pip at Workshop [E]",
          x: 960, y: 550, scale: 0.34,
          image: M.props.puzzle_states[5],
          restoredImage: M.props.puzzle_states[9],
          requiredAbility: "interact",
          blocksEastUntilSolved: true,
          blockedToast: "Repair Pip at the workshop bench first!",
          solved: false,
          onSolveCinematic: {
            image: M.cinematics.prologue_repair_pip,
            tag: "COMPANION AWAKENED",
            voiceId: "v_cin_pip_awake",
            caption: "With a gentle click of antique brass gears, Pip's cyan eyes flickered open and his emerald core hummed to life."
          },
          dialogueAfter: [
            { speaker: "Pip", voiceId: "v_pro_pip_01", portrait: PORTRAITS.pip, text: "*Chirp-whirr!* Core stabilized! Sensors detect a living emerald signature to the east!" },
            { speaker: "Auren", voiceId: "v_pro_pip_02", portrait: PORTRAITS.auren_happy, text: "Welcome back, Pip! Let's find that green light together." }
          ]
        },
        { id: "pro_crystal_1", kind: "crystal", x: 1320, y: 545, z: 72, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        {
          id: "pro_seed_life",
          kind: "seed_pickup",
          seedId: "seed_of_life",
          label: "Awaken Seed of Life (Bloom Pulse [1] or [E])",
          x: 1750, y: 555, scale: 0.24,
          anim: "seed_of_life_anim",
          requiresProp: "pro_pip_bench",
          collected: false,
          onCollectCinematic: {
            image: M.cinematics.ch1_bloom,
            tag: "THE SEED OF LIFE",
            voiceId: "v_cin_seed_life",
            caption: "Auren pressed Bloom Pulse into the frost. Green leaves unfurled — the Seed of Life had chosen its bearer."
          }
        }
      ],
      exitX: 2050,
      journalOnComplete: {
        id: "j_prologue",
        title: "Pip & The Seed of Life",
        body: "Pip is flying again, and we recovered the Seed of Life. Frosthaven's frozen water mill awaits."
      }
    },

    {
      id: "ch1",
      order: 1,
      tag: "CHAPTER 1",
      title: "The Silent Village — Frosthaven",
      cardImage: M.chapter_cards.ch1,
      summary: "Repair Frosthaven's frozen water mill and awaken the village shrine pedestal.",
      backdropType: "parallax",
      backdropKey: "frosthaven_b",
      terrainTileKey: "snow",
      restoredTileKey: "spring_grass",
      pathTileKey: "stone_path",
      worldWidth: 2800,
      spawn: { x: 220, y: 555 },
      isUnderground: false,
      objective: "Thaw the Water Mill Lever [1] or [E], then awaken the Frosthaven Shrine Pedestal.",
      colliders: [
        { x: 420, y: 500, hw: 100, hh: 22 },
        { x: 1360, y: 500, hw: 110, hh: 22 },
        { x: 2210, y: 495, hw: 100, hh: 22 }
      ],
      platforms: [
        { x: 1030, y: 545, w: 120, zTop: 65, image: M.props.structural[4] }
      ],
      npcs: [
        {
          id: "kaelen_ch1",
          name: "Elder Kaelen",
          x: 560, y: 550, targetHeight: 185,
          anim: "elder_kaelen_idle",
          portrait: PORTRAITS.kaelen,
          dialogue: [
            { speaker: "Elder Kaelen", voiceId: "v_ch1_kaelen_01", portrait: PORTRAITS.kaelen, text: "Ah, Auren — and little Pip! Ice grips every wheel in Frosthaven." },
            { speaker: "Elder Kaelen", voiceId: "v_ch1_kaelen_02", portrait: PORTRAITS.kaelen, text: "Speak with Maeve near the Water Mill ahead, thaw the sluice lever, and awaken our Shrine Pedestal." }
          ]
        },
        {
          id: "maeve_ch1",
          name: "Maeve",
          x: 1180, y: 545, targetHeight: 182,
          anim: "maeve_fullbody",
          portrait: PORTRAITS.maeve,
          dialogue: [
            { speaker: "Maeve", voiceId: "v_ch1_maeve_01", portrait: PORTRAITS.maeve, text: "I've braced the mill timbers, Auren, but the river switch is frozen solid!" },
            { speaker: "Auren", voiceId: "v_ch1_maeve_02", portrait: PORTRAITS.auren_determined, text: "Stand back, Maeve. My Bloom Pulse [1] can thaw the frost around that lever!" }
          ]
        },
        {
          id: "bran_ch1",
          name: "Bran",
          x: 2040, y: 550, targetHeight: 185,
          anim: "bran_fullbody",
          portrait: PORTRAITS.bran,
          dialogue: [
            { speaker: "Bran", voiceId: "v_ch1_bran_01", portrait: PORTRAITS.bran, text: "Every winter herb in my basket froze stiff... unless that green seed-light touches the shrine!" },
            { speaker: "Pip", voiceId: "v_ch1_bran_02", portrait: PORTRAITS.pip, text: "*Chirp!* Activate the Ancient Pedestal ahead using Bloom Pulse [1] or [E]!" }
          ]
        }
      ],
      creatures: [
        { id: "ch1_fox", anim: "creature_snow_fox_idle", x: 860, y: 590, targetHeight: 68 },
        { id: "ch1_rabbit", anim: "creature_white_rabbit_idle", x: 1620, y: 590, targetHeight: 56 }
      ],
      props: [
        { id: "ch1_house", kind: "decor", image: M.props.buildings[2], x: 420, y: 505, scale: 0.43 },
        { id: "ch1_mill", kind: "decor", image: M.props.buildings[3], x: 1360, y: 502, scale: 0.48 },
        { id: "ch1_shrine", kind: "decor", image: M.props.buildings[4], x: 2210, y: 500, scale: 0.44 },
        { id: "ch1_tree_l", kind: "restoration_flora", image: M.nature.flora_3state[0], thawingImage: M.nature.flora_3state[1], restoredImage: M.nature.flora_3state[2], x: 760, y: 505, scale: 0.56 },
        { id: "ch1_bush_1", kind: "restoration_flora", image: M.nature.flora_3state[3], thawingImage: M.nature.flora_3state[4], restoredImage: M.nature.flora_3state[5], x: 1680, y: 555, scale: 0.38 },
        { id: "ch1_flower_1", kind: "restoration_flora", image: M.nature.flora_3state[10], thawingImage: M.nature.flora_3state[13], restoredImage: M.nature.flora_3state[15], x: 2180, y: 575, scale: 0.38 },
        { id: "ch1_bench", kind: "decor", image: M.props.village[7], x: 650, y: 530, scale: 0.38 },
        { id: "ch1_chest", kind: "chest", x: 840, y: 545, scale: 0.34, image: M.props.chests_doors[2], restoredImage: M.props.chests_doors[5], opened: false, crystalBonus: 2, artifactBonus: "ancient_key" },
        {
          id: "ch1_mill_lever",
          kind: "puzzle_switch",
          label: "Thaw & Pull Water Mill Lever (Bloom [1] or [E])",
          x: 1370, y: 560, scale: 0.38,
          image: M.props.puzzle_states[5],
          restoredImage: M.props.puzzle_states[9],
          requiredAbility: "bloom",
          blocksEastUntilSolved: true,
          blockedToast: "Thaw the Water Mill lever first!",
          solved: false,
          toast: "Water Mill mechanism thawed and turning!"
        },
        { id: "ch1_crystal_1", kind: "crystal", x: 1030, y: 545, z: 72, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        { id: "ch1_crystal_2", kind: "crystal", x: 1760, y: 565, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        {
          id: "ch1_pedestal",
          kind: "puzzle_pedestal",
          label: "Awaken Frosthaven Shrine Pedestal [1] or [E]",
          x: 2340, y: 560, scale: 0.42,
          image: M.props.puzzle_states[15],
          restoredImage: M.props.puzzle_states[19],
          requiresProp: "ch1_mill_lever",
          requiredAbility: "bloom",
          blocksEastUntilSolved: true,
          blockedToast: "Awaken the Shrine Pedestal before leaving Frosthaven!",
          solved: false,
          onSolveCinematic: {
            image: M.cinematics.ch1_bloom,
            tag: "FROSTHAVEN AWAKENS",
            voiceId: "v_cin_frosthaven",
            caption: "A wave of emerald spring swept over Frosthaven's rooftops, melting the silence from the village stream."
          }
        }
      ],
      exitX: 2650,
      journalOnComplete: {
        id: "j_ch1",
        title: "Frosthaven Restored",
        body: "Maeve's water mill turns once more and the first shrine pedestal glows. Next lies Silverstream Valley."
      }
    },

    {
      id: "ch2",
      order: 2,
      tag: "CHAPTER 2",
      title: "The Frozen River — Silverstream Valley",
      cardImage: M.chapter_cards.ch2,
      summary: "Thaw the river sluice switch, open the Water Channel Gate, and claim the Seed of Flow.",
      backdropType: "single",
      backdropKey: "silverstream_backdrop",
      terrainTileKey: "frozen_mud",
      restoredTileKey: "frost_grass",
      pathTileKey: "stone_path",
      waterGap: { x0: 1480, x1: 1740 },
      worldWidth: 2700,
      spawn: { x: 220, y: 555 },
      isUnderground: false,
      objective: "Thaw the Frozen River Switch [1], open the Water Channel Gate [E], and claim the Seed of Flow.",
      platforms: [
        { x: 1240, y: 545, w: 120, zTop: 65, image: M.props.structural[5] }
      ],
      openingDialogue: [
        { speaker: "Pip", voiceId: "v_ch2_open_01", portrait: PORTRAITS.pip, text: "*Scan active!* Two ice-locked mechanisms block the river crossing: the Frozen Switch and Channel Gate." },
        { speaker: "Auren", voiceId: "v_ch2_open_02", portrait: PORTRAITS.auren_determined, text: "Let's thaw the Frozen Switch with Bloom Pulse [1], open the Channel Gate [E], and cross the bridge!" }
      ],
      npcs: [],
      creatures: [
        { id: "ch2_owl", anim: "creature_frost_owl_idle", x: 690, y: 525, targetHeight: 74 },
        { id: "ch2_butterfly", anim: "creature_frozen_butterfly_idle", x: 1960, y: 525, targetHeight: 46 }
      ],
      props: [
        { id: "ch2_tree_ice", kind: "restoration_flora", image: M.nature.trees[11], thawingImage: M.nature.trees[12], restoredImage: M.nature.trees[8], x: 560, y: 505, scale: 0.55 },
        { id: "ch2_bridge", kind: "restoration_flora", image: M.props.structural[1], thawingImage: M.props.structural[1], restoredImage: M.props.village[8], restoredWhenPropSolved: "ch2_water_gate", x: 1615, y: 555, scale: 0.68 },
        { id: "ch2_pillar", kind: "restoration_flora", image: M.props.village[9], thawingImage: M.props.village[9], restoredImage: M.props.village[10], x: 2040, y: 520, scale: 0.45 },
        { id: "ch2_bush", kind: "restoration_flora", image: M.nature.flora_3state[3], thawingImage: M.nature.flora_3state[4], restoredImage: M.nature.flora_3state[5], x: 780, y: 575, scale: 0.36 },
        {
          id: "ch2_river_switch",
          kind: "puzzle_switch",
          label: "Thaw Frozen River Switch (Bloom [1] or [E])",
          x: 920, y: 560, scale: 0.38,
          image: M.props.puzzle_states[6],
          restoredImage: M.props.puzzle_states[9],
          requiredAbility: "bloom",
          solved: false,
          toast: "Ice cracked around the river lever!"
        },
        {
          id: "ch2_water_gate",
          kind: "puzzle_gate",
          label: "Open Water Channel Gate [E]",
          x: 1420, y: 555, scale: 0.44,
          image: M.props.puzzle_states[10],
          restoredImage: M.props.puzzle_states[14],
          requiresProp: "ch2_river_switch",
          requiredAbility: "interact",
          blocksEastUntilSolved: true,
          blockedToast: "Thaw the River Switch & open the Water Channel Gate to cross!",
          solved: false,
          toast: "Silverstream's waters surge forward!"
        },
        { id: "ch2_crystal_1", kind: "crystal", x: 1240, y: 545, z: 72, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        { id: "ch2_crystal_2", kind: "crystal", x: 1920, y: 565, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        {
          id: "ch2_seed_flow",
          kind: "seed_pickup",
          seedId: "seed_of_flow",
          label: "Claim the Seed of Flow [E]",
          x: 2280, y: 545, scale: 0.25,
          image: M.seeds.showcase[1],
          requiresProp: "ch2_water_gate",
          collected: false
        }
      ],
      exitX: 2540,
      journalOnComplete: {
        id: "j_ch2",
        title: "Silverstream Unbound",
        body: "The frozen sluice gates opened and the Seed of Flow is ours. Ahead lie the Whispering Woods."
      }
    },

    {
      id: "ch3",
      order: 3,
      tag: "CHAPTER 3",
      title: "The Forest That Forgot — Whispering Woods",
      cardImage: M.chapter_cards.ch3,
      summary: "Use Memory Echo and Root Connection with Soren & Mira's projection to recover the Seed of Memory.",
      backdropType: "single",
      backdropKey: "whispering_backdrop",
      terrainTileKey: "earth",
      restoredTileKey: "spring_grass",
      pathTileKey: "moss_stone",
      worldWidth: 2800,
      spawn: { x: 220, y: 555 },
      isUnderground: false,
      objective: "Speak with Soren, cast Memory Echo [2] on the Ring, link Roots [3], and claim Seed of Memory.",
      platforms: [
        { x: 850, y: 545, w: 120, zTop: 65, image: M.props.structural[10] }
      ],
      npcs: [
        {
          id: "soren_ch3",
          name: "Soren",
          x: 620, y: 515, targetHeight: 210,
          anim: "soren_float",
          portrait: PORTRAITS.soren,
          dialogue: [
            { speaker: "Soren", voiceId: "v_ch3_soren_01", portrait: PORTRAITS.soren, text: "Traveler... the woods remember neither spring nor song." },
            { speaker: "Soren", voiceId: "v_ch3_soren_02", portrait: PORTRAITS.soren_glow, text: "Resonate the Memory Disc with Memory Echo [2], then weave the Root Conduit with Root Connection [3]." }
          ]
        },
        {
          id: "mira_echo_ch3",
          name: "Mira (Memory Projection)",
          x: 1320, y: 545, targetHeight: 188,
          anim: "mira_memory_projection",
          visibleWhenPropSolved: "ch3_memory_disc",
          portrait: PORTRAITS.mira_echo,
          dialogue: [
            { speaker: "Mira (Echo)", voiceId: "v_ch3_mira_01", portrait: PORTRAITS.mira_echo, text: "Do not fear the winter, Auren. Every root remembers the warmth of the sun beneath the snow." },
            { speaker: "Auren", voiceId: "v_ch3_mira_02", portrait: PORTRAITS.auren_worried, text: "Mira! Your echo shines through the woods — I will awaken the Heartwood and bring spring back." }
          ]
        }
      ],
      creatures: [
        { id: "ch3_spirit", anim: "creature_tree_spirit_idle", x: 960, y: 575, targetHeight: 92 },
        { id: "ch3_sprite", anim: "creature_forest_sprite_idle", x: 1750, y: 510, targetHeight: 68 },
        { id: "ch3_deer", anim: "creature_forest_deer_idle", x: 2450, y: 565, targetHeight: 128 }
      ],
      props: [
        { id: "ch3_tree_spirit", kind: "decor", image: M.nature.trees[9], x: 520, y: 505, scale: 0.56 },
        { id: "ch3_flora_1", kind: "restoration_flora", image: M.nature.flora_3state[3], thawingImage: M.nature.flora_3state[4], restoredImage: M.nature.flora_3state[5], x: 960, y: 565, scale: 0.36 },
        { id: "ch3_flora_2", kind: "restoration_flora", image: M.nature.flora_3state[10], thawingImage: M.nature.flora_3state[13], restoredImage: M.nature.flora_3state[15], x: 1980, y: 575, scale: 0.38 },
        { id: "ch3_tree_gold", kind: "decor", image: M.nature.trees[13], x: 2220, y: 505, scale: 0.56 },
        {
          id: "ch3_memory_disc",
          kind: "puzzle_memory_disc",
          label: "Resonate Ancient Memory Ring (Memory Echo [2] or [E])",
          x: 1120, y: 560, scale: 0.42,
          image: M.props.puzzle_states[0],
          restoredImage: M.props.puzzle_states[4],
          requiredAbility: "echo",
          solved: false,
          toast: "Golden memory rings awaken Mira's projection!"
        },
        {
          id: "ch3_root_node",
          kind: "puzzle_root_node",
          label: "Connect Ancient Roots (Root Connection [3] or [E])",
          x: 1780, y: 560, scale: 0.42,
          image: M.props.puzzle_states[15],
          restoredImage: M.props.puzzle_states[19],
          requiresProp: "ch3_memory_disc",
          requiredAbility: "roots",
          blocksEastUntilSolved: true,
          blockedToast: "Link the Ancient Root Conduit first!",
          solved: false,
          toast: "Luminous roots surge through the forest floor!"
        },
        { id: "ch3_crystal_1", kind: "crystal", x: 850, y: 545, z: 72, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        { id: "ch3_crystal_2", kind: "crystal", x: 1520, y: 565, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        {
          id: "ch3_seed_memory",
          kind: "seed_pickup",
          seedId: "seed_of_memory",
          label: "Claim the Seed of Memory [E]",
          x: 2260, y: 545, scale: 0.25,
          anim: "seed_of_memory_anim",
          requiresProp: "ch3_root_node",
          collected: false
        }
      ],
      exitX: 2620,
      journalOnComplete: {
        id: "j_ch3",
        title: "Echoes of Whispering Woods",
        body: "Soren and Mira's memory echo guided us to the Seed of Memory. Beneath the woods waits The Hollow Below."
      }
    },

    {
      id: "ch4",
      order: 4,
      tag: "CHAPTER 4",
      title: "Beneath the White Silence — The Hollow Below",
      cardImage: M.chapter_cards.ch4,
      summary: "Jump over The Hollow's corruption waves, purify the root conduits, and unseal the Sanctuary Gate.",
      backdropType: "single",
      backdropKey: "hollow_backdrop",
      terrainTileKey: "frozen_mud",
      restoredTileKey: "moss_stone",
      pathTileKey: "roots_ground",
      worldWidth: 2800,
      spawn: { x: 220, y: 555 },
      isUnderground: true,
      objective: "Purify both Corrupted Nodes ([1] or [3]), unseal the Ancient Gate [E], and claim Seed of Roots.",
      platforms: [
        { x: 1150, y: 545, w: 120, zTop: 65, image: M.props.structural[5] }
      ],
      npcs: [
        {
          id: "hollow_ch4",
          name: "The Hollow",
          x: 1560, y: 555, targetHeight: 235,
          anim: "hollow_manifest",
          portrait: PORTRAITS.hollow,
          isHostileAura: true,
          dialogue: [
            { speaker: "The Hollow", voiceId: "v_ch4_hollow_01", portrait: PORTRAITS.hollow, text: "Why wake what winter buried, little lantern-bearer? Silence hurts no one." },
            { speaker: "Auren", voiceId: "v_ch4_hollow_02", portrait: PORTRAITS.auren_determined, text: "Elaria isn't dead — it's waiting! Leap over those corruption waves [Space] and purify the roots!" }
          ]
        }
      ],
      creatures: [
        { id: "ch4_sprout_1", anim: "creature_corrupted_sprout_idle", x: 760, y: 575, targetHeight: 72 },
        { id: "ch4_sprout_2", anim: "creature_corrupted_sprout_idle", x: 1960, y: 575, targetHeight: 72 }
      ],
      props: [
        { id: "ch4_corr_tree", kind: "restoration_flora", image: M.vfx.corruption_elems[7], thawingImage: M.nature.flora_3state[1], restoredImage: M.nature.flora_3state[2], x: 540, y: 510, scale: 0.55 },
        { id: "ch4_corr_bush", kind: "restoration_flora", image: M.vfx.corruption_elems[6], thawingImage: M.nature.flora_3state[4], restoredImage: M.nature.flora_3state[5], x: 1200, y: 565, scale: 0.42 },
        {
          id: "ch4_corr_node_1",
          kind: "puzzle_corruption_node",
          label: "Purify West Corruption Node (Bloom [1] or Roots [3])",
          x: 880, y: 560, scale: 0.42,
          image: M.vfx.corruption_elems[0],
          restoredImage: M.vfx.root_elems[3],
          requiredAbility: "bloom",
          solved: false,
          toast: "West root conduit purified!"
        },
        {
          id: "ch4_corr_node_2",
          kind: "puzzle_corruption_node",
          label: "Purify East Corruption Node (Roots [3] or Bloom [1])",
          x: 1420, y: 560, scale: 0.42,
          image: M.vfx.corruption_elems[6],
          restoredImage: M.vfx.root_elems[3],
          requiredAbility: "roots",
          solved: false,
          toast: "East root conduit purified!"
        },
        {
          id: "ch4_sealed_gate",
          kind: "puzzle_gate",
          label: "Unseal Ancient Sanctuary Gate [E]",
          x: 2040, y: 525, scale: 0.52,
          image: M.props.chests_doors[14],
          restoredImage: M.props.chests_doors[13],
          requiresProps: ["ch4_corr_node_1", "ch4_corr_node_2"],
          requiredAbility: "interact",
          blocksEastUntilSolved: true,
          blockedToast: "Purify both Corruption Nodes to unseal the Sanctuary Gate!",
          solved: false,
          toast: "The Ancient Sanctuary Gate unseals!"
        },
        { id: "ch4_crystal_1", kind: "crystal", x: 1150, y: 545, z: 72, scale: 0.14, anim: "crystal_memory_anim", collected: false },
        {
          id: "ch4_seed_roots",
          kind: "seed_pickup",
          seedId: "seed_of_roots",
          label: "Claim the Seed of Roots [E]",
          x: 2360, y: 545, scale: 0.25,
          anim: "seed_of_roots_anim",
          requiresProp: "ch4_sealed_gate",
          collected: false
        }
      ],
      exitX: 2620,
      journalOnComplete: {
        id: "j_ch4",
        title: "Out of the White Silence",
        body: "We purified the underground conduits and recovered the Seed of Roots. Only Heartwood Sanctuary remains."
      }
    },

    {
      id: "ch5",
      order: 5,
      tag: "CHAPTER 5",
      title: "The Heartwood — Heartwood Sanctuary",
      cardImage: M.chapter_cards.ch5,
      summary: "Socket all collected seeds into the Heartwood Ring and purify The Hollow with the Seed of Renewal.",
      backdropType: "single",
      backdropKey: "heartwood_backdrop",
      terrainTileKey: "moss_stone",
      restoredTileKey: "spring_grass",
      pathTileKey: "roots_ground",
      worldWidth: 2600,
      spawn: { x: 240, y: 555 },
      isUnderground: false,
      objective: "Place Seeds into the Five-Seed Ring [E], purify The Hollow [1], and awaken Seed of Renewal.",
      npcs: [
        {
          id: "hollow_boss_ch5",
          name: "The Hollow",
          x: 1580, y: 555, targetHeight: 245,
          anim: "hollow_attack",
          altAnim: "hollow_purify",
          portrait: PORTRAITS.hollow,
          isBoss: true,
          purified: false,
          dialogue: [
            { speaker: "The Hollow", voiceId: "v_ch5_hollow_01", portrait: PORTRAITS.hollow, text: "All five seeds... even here? Then let the frost swallow the Heartwood forever!" },
            { speaker: "Pip", voiceId: "v_ch5_hollow_02", portrait: PORTRAITS.pip, text: "*Alert!* Activate the Five-Seed Ring first, then unleash Bloom Pulse [1] on The Hollow!" }
          ]
        }
      ],
      creatures: [
        { id: "ch5_spirit_1", anim: "creature_tree_spirit_idle", x: 560, y: 575, targetHeight: 92 },
        { id: "ch5_sprite_1", anim: "creature_forest_sprite_idle", x: 860, y: 510, targetHeight: 68 }
      ],
      props: [
        { id: "ch5_tree_left", kind: "restoration_flora", image: M.nature.flora_3state[0], thawingImage: M.nature.flora_3state[1], restoredImage: M.nature.trees[9], x: 460, y: 505, scale: 0.54 },
        { id: "ch5_tree_right", kind: "restoration_flora", image: M.vfx.corruption_elems[7], thawingImage: M.nature.flora_3state[1], restoredImage: M.nature.trees[13], x: 2040, y: 505, scale: 0.56 },
        {
          id: "ch5_seed_ring",
          kind: "puzzle_five_seed_ring",
          label: "Place Ancient Seeds into Heartwood Altar [E]",
          x: 1120, y: 560, scale: 0.44,
          image: M.props.puzzle_states[16],
          restoredImage: M.props.puzzle_states[18],
          requiredAbility: "interact",
          solved: false,
          toast: "The Five-Seed Activation Ring blazes with emerald light!"
        },
        {
          id: "ch5_purify_altar",
          kind: "puzzle_purify_hollow",
          label: "Channel Final Purification at The Hollow (Bloom [1] / Echo [2] / Roots [3])",
          x: 1580, y: 565, scale: 0.46,
          image: M.props.puzzle_states[16],
          restoredImage: M.props.puzzle_states[19],
          requiresProp: "ch5_seed_ring",
          requiredAbility: "bloom",
          blocksEastUntilSolved: true,
          blockedToast: "Purify The Hollow at the altar before claiming the Seed of Renewal!",
          solved: false,
          onSolveCinematic: {
            image: M.cinematics.ch5_heartwood,
            tag: "THE HEARTWOOD RESTORED",
            voiceId: "v_cin_heartwood",
            caption: "Golden roots surged upward. The Hollow's dark thorns shattered into spring blossoms, revealing the guardian within."
          }
        },
        {
          id: "ch5_seed_renewal",
          kind: "seed_pickup",
          seedId: "seed_of_renewal",
          label: "Awaken the Seed of Renewal [E]",
          x: 2060, y: 545, scale: 0.26,
          anim: "seed_of_renewal_anim",
          requiresProp: "ch5_purify_altar",
          collected: false
        }
      ],
      exitX: 2420,
      journalOnComplete: {
        id: "j_ch5",
        title: "The Heartwood Awakened",
        body: "All five Ancient Seeds united, The Hollow was purified, and the Seed of Renewal bloomed across Elaria."
      }
    },

    {
      id: "ending",
      order: 6,
      tag: "ENDING",
      title: "New Spring",
      cardImage: M.chapter_cards.ending,
      summary: "Walk through restored Elaria, celebrate with Mira and the villagers, and witness New Spring.",
      backdropType: "single",
      backdropKey: "new_spring_backdrop",
      terrainTileKey: "spring_grass",
      restoredTileKey: "spring_grass",
      pathTileKey: "stone_path",
      worldWidth: 2400,
      spawn: { x: 240, y: 555 },
      isUnderground: false,
      isEnding: true,
      objective: "Speak with Mira and your friends, then reach the Sanctuary Overlook [E] to complete the journey.",
      npcs: [
        {
          id: "mira_ending",
          name: "Mira",
          x: 760, y: 550, targetHeight: 185,
          anim: "mira_ending_calm",
          portrait: PORTRAITS.mira_warm,
          dialogue: [
            { speaker: "Mira", voiceId: "v_end_mira_01", portrait: PORTRAITS.mira_warm, text: "Look at the valley, Auren! Even the oldest stones are woven with wildflowers again." },
            { speaker: "Auren", voiceId: "v_end_mira_02", portrait: PORTRAITS.auren_happy, text: "We did it, Mira — together with Pip, Soren, and everyone in Frosthaven." }
          ]
        },
        {
          id: "kaelen_ending",
          name: "Elder Kaelen",
          x: 1280, y: 550, targetHeight: 185,
          anim: "elder_kaelen_idle",
          portrait: PORTRAITS.kaelen,
          dialogue: [
            { speaker: "Elder Kaelen", voiceId: "v_end_kaelen_01", portrait: PORTRAITS.kaelen, text: "Generations will sing of the winter that grew! Elaria owes its spring to you, young scout." }
          ]
        },
        {
          id: "maeve_ending",
          name: "Maeve",
          x: 1520, y: 545, targetHeight: 182,
          anim: "maeve_fullbody",
          portrait: PORTRAITS.maeve,
          dialogue: [
            { speaker: "Maeve", voiceId: "v_end_maeve_01", portrait: PORTRAITS.maeve, text: "The mill wheel hasn't stopped singing all morning! Thank you, Auren." }
          ]
        }
      ],
      creatures: [
        { id: "end_rabbit", anim: "creature_white_rabbit_hop", x: 1020, y: 585, targetHeight: 56 },
        { id: "end_fox", anim: "creature_snow_fox_trot", x: 1680, y: 585, targetHeight: 68 },
        { id: "end_deer", anim: "creature_forest_deer_idle", x: 1880, y: 565, targetHeight: 128 }
      ],
      props: [
        { id: "end_tree_1", kind: "decor", image: M.nature.trees[13], x: 540, y: 505, scale: 0.55 },
        { id: "end_dome_1", kind: "decor", image: M.vfx.bloom_elems[5], x: 960, y: 560, scale: 0.45 },
        { id: "end_tree_2", kind: "decor", image: M.nature.trees[8], x: 1720, y: 505, scale: 0.55 },
        {
          id: "end_overlook",
          kind: "ending_finish",
          label: "View the Dawn of New Spring [E]",
          x: 2080, y: 555, scale: 0.44,
          image: M.props.puzzle_states[19],
          solved: false,
          onSolveCinematic: {
            image: M.cinematics.ending_hillside,
            tag: "THE WINTER THAT GREW — COMPLETE",
            voiceId: "v_cin_ending",
            caption: "Thank you for playing The Winter That Grew. Spring has returned to the World of Elaria."
          }
        }
      ],
      exitX: 2320,
      journalOnComplete: {
        id: "j_ending",
        title: "A New Spring in Elaria",
        body: "The Endless Winter has ended. Frosthaven, Silverstream, Whispering Woods, and the Heartwood thrive once more."
      }
    }
  ];

  return { SEEDS_META, ARTIFACTS_META, PORTRAITS, CHAPTERS };
};

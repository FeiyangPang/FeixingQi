"use strict";

/* ==========================================================================
 *  LA PLUME D'OR · GRAND SALON — 9-Game Curated Catalogue & Vector Artworks
 *  window.LAPLUME_GAMES & window.renderLaPlumeGameArt(game, scope)
 * ========================================================================== */

(function () {
  const RAW_GAMES = [
    {
      slug: "feixingqi",
      roman: "I",
      title: "《金羽飞行棋 · 多维秘境》",
      shortTitle: "金羽飞行棋 · 多维秘境",
      enTitle: "LA PLUME LUDO · MULTI-TIER LABYRINTH",
      path: "games/feixingqi/index.html",
      tags: ["经典旗舰", "双人同屏", "步步递进"],
      categories: ["熟人博弈", "贪心踩坑"],
      duration: "20–45 分钟",
      players: "双人同屏 · 执骰环行",
      intensity: "层层递进 · 3~7 层可调",
      accent: "#e2be78",
      accentRgb: "226, 190, 120",
      jewel: "#2ea87e",
      jewelRgb: "46, 168, 126",
      summary: "3~7层丝绒环形棋桌，集合32种戏精挑战、15种互动博弈、赌徒翻倍、塔罗密卡与契约词条。",
      intro: {
        gameplay: "自由定制 3～7 层多维丝绒环形棋桌，由受试者执骰顺时针环行。每次落格触发「姿势 × 部位 × 器具 × 时长」四座轮盘同屏联动裁决，内置人体工学三元防冲突引擎，自动屏蔽物理不可触及或动作冲突的组合。",
        thrill: "集结 32 种戏精失控挑战、15 种双人微博弈与 24 条羞耻拷问；更有「赌徒格」掷骰赌命翻倍、「塔罗密卡」三选一盲翻、「情侣契约」三回合禁语/喵语词条，以及高层稀有「反杀格」与末层终点「精准踩点」绝杀！",
        audienceAndReward: "镇馆长线旗舰，适合想要沉浸式体验完整起承转合的伴侣；精准踏入中心皇冠终点即可加冕通关，兑现自定义心愿犒赏（中途认输则当场揭晓保密终极密令）。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-feixingqi-gold" x1="40" y1="15" x2="200" y2="135" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff6dc"/>
            <stop offset="48%" stop-color="#e4be74"/>
            <stop offset="100%" stop-color="#8d6624"/>
          </linearGradient>
          <radialGradient id="art-feixingqi-glow" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stop-color="#2ea87e" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="#d4af6a" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#09070d" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="120" cy="75" r="68" fill="url(#art-feixingqi-glow)"/>
        <g class="art-spin-slow" style="transform-origin:120px 75px">
          <circle cx="120" cy="75" r="60" stroke="url(#art-feixingqi-gold)" stroke-width="1" stroke-opacity="0.45" stroke-dasharray="4 5"/>
          <polygon points="120,11 123,18 117,18" fill="#edd49b" fill-opacity="0.75"/>
          <polygon points="120,139 123,132 117,132" fill="#edd49b" fill-opacity="0.75"/>
          <polygon points="56,75 63,72 63,78" fill="#edd49b" fill-opacity="0.75"/>
          <polygon points="184,75 177,72 177,78" fill="#edd49b" fill-opacity="0.75"/>
          <circle cx="162" cy="33" r="4.2" fill="#14101c" stroke="#f5e0a8" stroke-width="1.3"/>
          <circle cx="162" cy="33" r="1.8" fill="#2ea87e"/>
        </g>
        <circle cx="120" cy="75" r="48" stroke="url(#art-feixingqi-gold)" stroke-width="1.3" stroke-opacity="0.72" fill="rgba(18,14,26,0.45)"/>
        <circle cx="120" cy="75" r="35" stroke="#2ea87e" stroke-width="1.1" stroke-opacity="0.55" stroke-dasharray="2.5 3.5"/>
        <circle cx="120" cy="75" r="24" stroke="url(#art-feixingqi-gold)" stroke-width="1.2" fill="rgba(22,16,30,0.82)"/>
        <g stroke="url(#art-feixingqi-gold)" stroke-opacity="0.35" stroke-width="0.9">
          <line x1="120" y1="21" x2="120" y2="39"/>
          <line x1="120" y1="111" x2="120" y2="129"/>
          <line x1="66" y1="75" x2="84" y2="75"/>
          <line x1="156" y1="75" x2="174" y2="75"/>
        </g>
        <g fill="#edd49b">
          <rect x="117.5" y="24.5" width="5" height="5" transform="rotate(45 120 27)"/>
          <rect x="117.5" y="120.5" width="5" height="5" transform="rotate(45 120 123)"/>
          <rect x="69.5" y="72.5" width="5" height="5" transform="rotate(45 72 75)"/>
          <rect x="165.5" y="72.5" width="5" height="5" transform="rotate(45 168 75)"/>
        </g>
        <path d="M107 83L110 69L116 75L120 65L124 75L130 69L133 83Z" fill="rgba(212,175,106,0.22)" stroke="url(#art-feixingqi-gold)" stroke-width="1.4" stroke-linejoin="round"/>
        <line x1="108" y1="86" x2="132" y2="86" stroke="#f5e0a8" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="120" cy="64" r="1.8" fill="#5ee3a8"/>
        <g class="art-float">
          <path d="M148 34C135 36 125 45 120 57L115 69L117.2 70L121.8 61C126 61.5 131 60.4 134.8 57.2C132 56.5 130.2 54.6 130.2 54.6C130.2 54.6 136 53.6 139.5 49.8C137 49 135.8 47.8 135.8 47.8C135.8 47.8 143.5 43.2 148 34Z" fill="url(#art-feixingqi-gold)" opacity="0.95"/>
        </g>
        <g transform="translate(174 96) rotate(14)">
          <rect x="0" y="0" width="22" height="22" rx="4.5" fill="#171220" stroke="url(#art-feixingqi-gold)" stroke-width="1.3"/>
          <circle cx="6.5" cy="6.5" r="1.5" fill="#f7e3ae"/>
          <circle cx="11" cy="11" r="1.6" fill="#ef5979"/>
          <circle cx="15.5" cy="15.5" r="1.5" fill="#f7e3ae"/>
        </g>
      </svg>`
    },
    {
      slug: "minesweeper",
      roman: "II",
      title: "《秘境扫雷 · 步步惊心》",
      shortTitle: "秘境扫雷 · 步步惊心",
      enTitle: "VELVET MINESWEEPER · TACTICAL ORDEAL",
      path: "games/minesweeper/index.html",
      tags: ["必玩旗舰", "贪心踩坑", "策略排雷"],
      categories: ["贪心踩坑", "黑科技"],
      duration: "10–25 分钟",
      players: "双人实景 · 扛雷推进",
      intensity: "步步惊心 · 六大特种雷",
      accent: "#ef5979",
      accentRgb: "239, 89, 121",
      jewel: "#d4af6a",
      jewelRgb: "212, 175, 106",
      summary: "踩雷不重开而是真人肉身扛雷销雷！六大特种地雷（含常开按摩仪找电源格、连锁殉爆、紫金反杀雷）+ 声呐雷达与献祭探路，排空赢请客大餐。",
      intro: {
        gameplay: "将经典数字排雷重塑为「不死不休」的真人处刑棋盘！翻开安全格获取周围雷数线索，插旗锁定雷区；一旦踩雷绝不重开失败，而是由受试者肉身领罚「扛雷销雷」，随后继续排雷直至清空全场。",
        thrill: "暗藏六大特种地雷——踩中「常开按摩仪雷」须一边忍受持续震动一边继续推理，直到翻出隐藏「电源开关格」方可断电！更有十字连锁殉爆雷、重刑双倍雷与稀有「紫金反杀雷」，配合声呐雷达透视与主动献祭探路，刺激度拉满。",
        audienceAndReward: "必玩策略踩坑旗舰，适合喜欢逻辑博弈与心跳赌局的搭档；成功排空全部安全格即可加冕凯旋，默认赢取「对方请客大餐一顿」！"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-minesweeper-gold" x1="36" y1="20" x2="204" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff4d6"/>
            <stop offset="50%" stop-color="#d8b26a"/>
            <stop offset="100%" stop-color="#876020"/>
          </linearGradient>
          <linearGradient id="art-minesweeper-radar" x1="120" y1="75" x2="178" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ef5979" stop-opacity="0.02"/>
            <stop offset="100%" stop-color="#ef5979" stop-opacity="0.42"/>
          </linearGradient>
          <radialGradient id="art-minesweeper-ruby" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ff9bb0"/>
            <stop offset="45%" stop-color="#e03e62"/>
            <stop offset="100%" stop-color="#5e1023"/>
          </radialGradient>
        </defs>
        <rect x="46" y="21" width="148" height="108" rx="12" fill="rgba(16,12,24,0.84)" stroke="url(#art-minesweeper-gold)" stroke-width="1.3"/>
        <g stroke="rgba(212,175,106,0.22)" stroke-width="1">
          <line x1="83" y1="21" x2="83" y2="129"/>
          <line x1="120" y1="21" x2="120" y2="129"/>
          <line x1="157" y1="21" x2="157" y2="129"/>
          <line x1="46" y1="57" x2="194" y2="57"/>
          <line x1="46" y1="93" x2="194" y2="93"/>
        </g>
        <rect x="49" y="24" width="31" height="30" rx="5" fill="rgba(212,175,106,0.08)"/>
        <rect x="160" y="24" width="31" height="30" rx="5" fill="rgba(212,175,106,0.1)"/>
        <rect x="49" y="96" width="31" height="30" rx="5" fill="rgba(46,168,126,0.12)" stroke="rgba(94,227,168,0.35)" stroke-width="0.9"/>
        <text x="64.5" y="44" text-anchor="middle" fill="#edd49b" font-family="Cormorant Garamond, serif" font-size="16" font-weight="700">1</text>
        <text x="101.5" y="80" text-anchor="middle" fill="#5ee3a8" font-family="Cormorant Garamond, serif" font-size="16" font-weight="700">2</text>
        <text x="138.5" y="116" text-anchor="middle" fill="#ef5979" font-family="Cormorant Garamond, serif" font-size="16" font-weight="700">3</text>
        <path d="M61 118V103L71 107L61 111" stroke="#5ee3a8" stroke-width="1.4" fill="rgba(94,227,168,0.32)" stroke-linejoin="round"/>
        <path d="M175 31L171 40H176L173 48L181 38H176L179 31Z" fill="#f7df9c"/>
        <circle cx="138.5" cy="75" r="38" stroke="rgba(239,89,121,0.32)" stroke-width="1" stroke-dasharray="3 3"/>
        <g class="art-radar-sweep" style="transform-origin:138.5px 75px">
          <path d="M138.5 75L138.5 35A40 40 0 0 1 174 56Z" fill="url(#art-minesweeper-radar)"/>
          <line x1="138.5" y1="75" x2="138.5" y2="35" stroke="#ff7a95" stroke-width="1.3"/>
        </g>
        <g class="art-pulse-glow">
          <g stroke="url(#art-minesweeper-gold)" stroke-width="1.8" stroke-linecap="round">
            <line x1="138.5" y1="56" x2="138.5" y2="94"/>
            <line x1="119.5" y1="75" x2="157.5" y2="75"/>
            <line x1="125" y1="61.5" x2="152" y2="88.5"/>
            <line x1="152" y1="61.5" x2="125" y2="88.5"/>
          </g>
          <circle cx="138.5" cy="75" r="12.5" fill="url(#art-minesweeper-ruby)" stroke="#ffd6df" stroke-width="1.2"/>
          <circle cx="134.5" cy="71" r="3" fill="#fff2f5" fill-opacity="0.75"/>
        </g>
      </svg>`
    },
    {
      slug: "scratch-card",
      roman: "III",
      title: "《鎏金刮刮乐 · 秘境盲盒卡》",
      shortTitle: "鎏金刮刮乐 · 秘境盲盒卡",
      enTitle: "GILDED FOIL · BLIND-BOX VOUCHER",
      path: "games/scratch-card/index.html",
      tags: ["3分钟爽游", "初见/熟人", "贪心踩坑"],
      categories: ["初见破冰", "贪心踩坑", "熟人博弈"],
      duration: "3–8 分钟 / 张",
      players: "初见破冰 · 熟人连刮",
      intensity: "搓牌眯角 · 见好就收",
      accent: "#f2cf83",
      accentRgb: "242, 207, 131",
      jewel: "#e2a447",
      jewelRgb: "226, 164, 71",
      summary: "指尖真实擦除拉丝香槟金箔，“搓牌眯角”偷瞄皇冠或连爆红羽；贪心多刮随时触发连环处刑与手抖诅咒格！",
      intro: {
        gameplay: "3 分钟即开即爽的奢华盲盒券！用指尖或鼠标在卡面上真实擦除拉丝香槟金箔涂层，支持「搓牌眯角」只刮开边角一线的微光猜底牌——刮出皇冠累计免罚与大奖，刮出红羽则领受惩罚。",
        thrill: "考验人性贪婪的终极时刻：已经刮出两枚皇冠时，你敢不敢继续刮下一格？多刮一格可能集齐皇冠逆天改命，也可能瞬间连爆「红羽连环处刑」或揭开「手抖诅咒格」（在受挠干扰下完成刮卡）！",
        audienceAndReward: "零规则门槛，初见暖场与熟人加赛皆宜；集齐皇冠图腾即可当场兑现免罚金牌或专属通关犒赏。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-scratch-card-foil" x1="55" y1="25" x2="195" y2="125" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff7df"/>
            <stop offset="32%" stop-color="#e5c075"/>
            <stop offset="62%" stop-color="#fff0c4"/>
            <stop offset="100%" stop-color="#9e742b"/>
          </linearGradient>
          <linearGradient id="art-scratch-card-curl" x1="110" y1="32" x2="165" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#7a571c"/>
            <stop offset="48%" stop-color="#fcedc2"/>
            <stop offset="100%" stop-color="#b5893d"/>
          </linearGradient>
        </defs>
        <rect x="38" y="24" width="164" height="102" rx="14" fill="#140f1d" stroke="url(#art-scratch-card-foil)" stroke-width="1.5"/>
        <rect x="45" y="31" width="150" height="88" rx="9" stroke="rgba(237,212,155,0.28)" stroke-width="1" stroke-dasharray="3 3"/>
        <g transform="translate(62 47)">
          <path d="M2 20L5 8L12 14L17 4L22 14L29 8L32 20Z" fill="rgba(242,207,131,0.28)" stroke="#f6dfa4" stroke-width="1.4" stroke-linejoin="round"/>
          <circle cx="17" cy="3.5" r="1.8" fill="#fff6dc"/>
        </g>
        <g transform="translate(66 82)">
          <path d="M24 3C16 4.5 9.5 10.5 7 18.5L4 26L6 26.8L9 21C12.5 21.4 16.5 20.4 19.5 17.8C17.5 17.2 16.2 15.8 16.2 15.8C16.2 15.8 20.5 15 23 12.2C24 8.5 24 3 24 3Z" fill="#ef5979"/>
        </g>
        <g transform="translate(104 49)">
          <path d="M2 18L4.5 7L10.5 12.5L15 3.5L19.5 12.5L25.5 7L28 18Z" fill="rgba(242,207,131,0.22)" stroke="#f6dfa4" stroke-width="1.3" stroke-linejoin="round"/>
        </g>
        <path d="M138 31H186C191 31 195 35 195 40V110C195 115 191 119 186 119H88L138 31Z" fill="url(#art-scratch-card-foil)"/>
        <g stroke="rgba(120,86,28,0.28)" stroke-width="0.9">
          <line x1="132" y1="48" x2="190" y2="48"/>
          <line x1="120" y1="68" x2="190" y2="68"/>
          <line x1="108" y1="88" x2="190" y2="88"/>
          <line x1="96" y1="108" x2="188" y2="108"/>
        </g>
        <path class="art-shimmer" d="M138 31C144 48 136 67 121 86C108 103 95 112 88 119C101 116 119 107 134 89C149 71 153 49 138 31Z" fill="url(#art-scratch-card-curl)" stroke="#fff7df" stroke-width="0.9"/>
        <g class="art-float" fill="#fff3cc">
          <polygon points="116,38 118,43 123,45 118,47 116,52 114,47 109,45 114,43"/>
          <circle cx="158" cy="56" r="1.8" fill="#1a1206" fill-opacity="0.35"/>
          <circle cx="96" cy="74" r="1.6"/>
          <circle cx="128" cy="105" r="1.4"/>
        </g>
      </svg>`
    },
    {
      slug: "boundary-scroll",
      roman: "IV",
      title: "《红黄绿绘卷 · 边界盲盒契约》",
      shortTitle: "红黄绿绘卷 · 边界盲盒契约",
      enTitle: "TRI-GEM SCROLL · CONSENT ALCHEMY",
      path: "games/boundary-scroll/index.html",
      tags: ["初见破冰", "边界对齐", "零尴尬"],
      categories: ["初见破冰"],
      duration: "5–10 分钟",
      players: "背屏涂抹 · 双卷叠合",
      intensity: "温柔试水 · 全馆禁区同步",
      accent: "#45c496",
      accentRgb: "69, 196, 150",
      jewel: "#e2a447",
      jewelRgb: "226, 164, 71",
      summary: "背屏涂抹人体九大分区红/黄/绿宝石漆，叠合揭晓神秘琥珀试水印记，5秒轻羽试水自然破冰，禁区自动同步全馆！",
      intro: {
        gameplay: "将羞于开口的边界沟通化作优雅的炼金仪式！两人依次背屏在人体九大分区绘卷上点涂绿（畅行）、黄（好奇试水）、红（绝对禁区）三色宝石漆，随后双卷叠合生成专属契约图谱。",
        thrill: "凡命中琥珀色的「神秘试水印记」，现场开启 5 秒轻羽微触试水，由受试者即时拍板去留；而所有涂红的禁区部位将**一键写入沙龙全局名帖**，在全馆全部 9 款游戏的轮盘中永久自动物理屏蔽！",
        audienceAndReward: "初见破冰第一站首选！零尴尬对齐彼此舒适区与敏感带，缔结双人火漆边界契约后即可无缝转场任意博弈馆藏。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-boundary-scroll-gold" x1="48" y1="18" x2="192" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff5d8"/>
            <stop offset="52%" stop-color="#d8b26a"/>
            <stop offset="100%" stop-color="#876121"/>
          </linearGradient>
        </defs>
        <rect x="54" y="22" width="132" height="8" rx="4" fill="url(#art-boundary-scroll-gold)"/>
        <rect x="54" y="120" width="132" height="8" rx="4" fill="url(#art-boundary-scroll-gold)"/>
        <rect x="62" y="30" width="116" height="90" fill="rgba(17,14,25,0.86)" stroke="rgba(212,175,106,0.38)" stroke-width="1.2"/>
        <g stroke="rgba(212,175,106,0.32)" stroke-width="1">
          <line x1="120" y1="42" x2="120" y2="108"/>
          <line x1="98" y1="56" x2="142" y2="56"/>
          <line x1="102" y1="76" x2="138" y2="76"/>
          <line x1="120" y1="86" x2="104" y2="108"/>
          <line x1="120" y1="86" x2="136" y2="108"/>
        </g>
        <circle cx="120" cy="42" r="4.2" fill="#171321" stroke="#5ee3a8" stroke-width="1.5"/>
        <circle cx="98" cy="56" r="4.2" fill="#171321" stroke="#5ee3a8" stroke-width="1.5"/>
        <circle cx="142" cy="56" r="4.2" fill="#171321" stroke="#eab154" stroke-width="1.5"/>
        <circle cx="120" cy="66" r="4.6" fill="#eab154" fill-opacity="0.35" stroke="#ffd98e" stroke-width="1.5"/>
        <circle cx="102" cy="76" r="4" fill="#171321" stroke="#5ee3a8" stroke-width="1.4"/>
        <circle cx="138" cy="76" r="4" fill="#171321" stroke="#ef5979" stroke-width="1.4"/>
        <circle cx="120" cy="86" r="4" fill="#171321" stroke="#eab154" stroke-width="1.4"/>
        <circle cx="104" cy="108" r="4.4" fill="#5ee3a8" fill-opacity="0.3" stroke="#5ee3a8" stroke-width="1.5"/>
        <circle cx="136" cy="108" r="4.4" fill="#ef5979" fill-opacity="0.3" stroke="#ef5979" stroke-width="1.5"/>
        <g class="art-float">
          <polygon points="40,63 48,75 40,87 32,75" fill="rgba(46,168,126,0.32)" stroke="#5ee3a8" stroke-width="1.5"/>
          <polygon class="art-pulse-glow" points="120,8 127,17 120,26 113,17" fill="rgba(226,164,71,0.45)" stroke="#ffe09c" stroke-width="1.4"/>
          <polygon points="200,63 208,75 200,87 192,75" fill="rgba(239,89,121,0.32)" stroke="#ef5979" stroke-width="1.5"/>
        </g>
      </svg>`
    },
    {
      slug: "brass-scale",
      roman: "V",
      title: "《礼尚往来 · 双生黄铜天平》",
      shortTitle: "礼尚往来 · 双生黄铜天平",
      enTitle: "TWIN BRASS SCALE · DIVIDE & CHOOSE",
      path: "games/brass-scale/index.html",
      tags: ["初见破冰", "互攻互受", "人性博弈"],
      categories: ["初见破冰", "熟人博弈"],
      duration: "10–20 分钟",
      players: "互攻互受 · 轮流摆盘",
      intensity: "博弈拉满 · 自食其果",
      accent: "#e2b568",
      accentRgb: "226, 181, 104",
      jewel: "#9e76eb",
      jewelRgb: "158, 118, 235",
      summary: "“我摆筹码、你先挑盘”物理黄铜天平！想独吞胜利皇冠就得往盘里塞狠活吓退对方，可万一对方硬接，剩下的暗牌你得自己吃！",
      intro: {
        gameplay: "源自经典博弈论「我切蛋糕、你先挑」的双生黄铜天平！每回合由摆盘者将「胜利皇冠积分」与多枚「明牌/暗牌惩罚砝码」自由摆进左右两座托盘，再由挑盘者优先选走一盘，摆盘者必须亲自吞下剩下那一盘。",
        thrill: "想把高额皇冠留给自己？你就得往同侧托盘里塞进足够狠的惩罚吓退对方；可万一你塞得太狠对方偏要硬接抢走皇冠，或者另一盘暗牌翻出暴击，立刻搬起石头砸自己的脚！攻守绝对公平，谁也别想白嫖。",
        audienceAndReward: "初见破冰与熟人互坑皆封神的心理博弈代表作；率先攒满目标皇冠数者加冕获胜，尽享通关大奖。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-brass-scale-gold" x1="50" y1="18" x2="190" y2="136" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff6dd"/>
            <stop offset="48%" stop-color="#dfb86c"/>
            <stop offset="100%" stop-color="#845d1e"/>
          </linearGradient>
        </defs>
        <path d="M92 132H148L140 123H100L92 132Z" fill="url(#art-brass-scale-gold)"/>
        <line x1="120" y1="30" x2="120" y2="123" stroke="url(#art-brass-scale-gold)" stroke-width="3"/>
        <polygon points="120,20 126,30 120,38 114,30" fill="#9e76eb" stroke="#f6e2ad" stroke-width="1.3"/>
        <g class="art-pendulum" style="transform-origin:120px 42px">
          <path d="M54 46C76 39 102 42 120 42C138 42 164 39 186 46" stroke="url(#art-brass-scale-gold)" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="54" cy="46" r="3" fill="#fff4d4"/>
          <circle cx="186" cy="46" r="3" fill="#fff4d4"/>
          <g stroke="rgba(237,212,155,0.62)" stroke-width="1.1">
            <line x1="54" y1="46" x2="36" y2="92"/>
            <line x1="54" y1="46" x2="54" y2="92"/>
            <line x1="54" y1="46" x2="72" y2="92"/>
            <line x1="186" y1="46" x2="168" y2="86"/>
            <line x1="186" y1="46" x2="186" y2="86"/>
            <line x1="186" y1="46" x2="204" y2="86"/>
          </g>
          <path d="M31 92H77C74 102 65 107 54 107C43 107 34 102 31 92Z" fill="rgba(212,175,106,0.28)" stroke="url(#art-brass-scale-gold)" stroke-width="1.5"/>
          <path d="M41 91L43.5 81L49 86L54 78L59 86L64.5 81L67 91Z" fill="#f7df9e" stroke="#fff7df" stroke-width="0.9"/>
          <rect x="57" y="83" width="11" height="8" rx="2" fill="#ef5979" stroke="#ffd2dc" stroke-width="0.8"/>
          <path d="M163 86H209C206 96 197 101 186 101C175 101 166 96 163 86Z" fill="rgba(158,118,235,0.22)" stroke="url(#art-brass-scale-gold)" stroke-width="1.5"/>
          <rect x="174" y="71" width="11" height="14" rx="2" transform="rotate(-8 174 71)" fill="#241938" stroke="#c4a7ff" stroke-width="1.1"/>
          <rect x="186" y="70" width="11" height="15" rx="2" transform="rotate(7 186 70)" fill="#241938" stroke="#f5dfa2" stroke-width="1.1"/>
        </g>
      </svg>`
    },
    {
      slug: "bomb-defusal",
      roman: "VI",
      title: "《红蓝生死线 · 秘境拆弹箱》",
      shortTitle: "红蓝生死线 · 秘境拆弹箱",
      enTitle: "NIXIE CIPHER CASE · WIRE DEFUSAL",
      path: "games/bomb-defusal/index.html",
      tags: ["贪心踩坑", "悬念解谜", "心跳压迫"],
      categories: ["贪心踩坑", "黑科技"],
      duration: "5–15 分钟",
      players: "限时抗扰 · 听诊拆线",
      intensity: "读秒压迫 · 剪错殉爆",
      accent: "#ff9d47",
      accentRgb: "255, 157, 71",
      jewel: "#5290e5",
      jewelRgb: "82, 144, 229",
      summary: "辉光管倒数黄铜密码箱，一手转电流听诊旋钮、一手拖紫外紫光灯照隐形荧光暗记，剪错彩线当场火花殉爆行刑！",
      intro: {
        gameplay: "复古辉光管倒计时黄铜密码箱上锁！受试者须在读秒归零前，一手旋转黄铜电流听诊旋钮捕捉谐振蜂鸣峰值，一手拖动紫外紫光灯探照箱体隐形荧光暗记，交叉破译唯一安全的剪线顺序。",
        thrill: "司刑者可在拆弹途中施加规定轻扰考验定力！指尖一旦手抖剪错红蓝生死彩线，密码箱当场电火花殉爆并触发重度加码处刑；敢不敢为了额外奖励冒险剪下高危副线，全看心脏够不够大！",
        audienceAndReward: "悬念解谜与感官抗干扰完美融合的黑科技力作；在倒计时归零前成功剪断主引信即可绝地反杀赢取大奖。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-bomb-defusal-brass" x1="36" y1="22" x2="204" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff1cf"/>
            <stop offset="50%" stop-color="#d5ad63"/>
            <stop offset="100%" stop-color="#7c561a"/>
          </linearGradient>
          <linearGradient id="art-bomb-defusal-uv" x1="185" y1="24" x2="132" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#a87bff" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#a87bff" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect x="38" y="24" width="164" height="102" rx="13" fill="#120e1a" stroke="url(#art-bomb-defusal-brass)" stroke-width="1.6"/>
        <rect x="52" y="36" width="66" height="30" rx="6" fill="#09070e" stroke="rgba(255,157,71,0.5)" stroke-width="1.1"/>
        <text x="85" y="57" text-anchor="middle" fill="#ff9d47" font-family="Cormorant Garamond, monospace" font-size="21" font-weight="700" letter-spacing="2">02:45</text>
        <polygon points="186,28 196,34 150,96 122,82" fill="url(#art-bomb-defusal-uv)"/>
        <circle cx="72" cy="96" r="16" fill="#1a1424" stroke="url(#art-bomb-defusal-brass)" stroke-width="1.4"/>
        <circle cx="72" cy="96" r="10" stroke="rgba(237,212,155,0.4)" stroke-width="1" stroke-dasharray="2 2"/>
        <line x1="72" y1="96" x2="80" y2="88" stroke="#ffe4a4" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M110 78C132 72 156 88 186 76" stroke="#ef5979" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M110 90C136 98 158 82 186 92" stroke="#5290e5" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M110 102C134 108 162 96 186 105" stroke="#eab154" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M110 113C138 119 164 111 186 116" stroke="#2ea87e" stroke-width="2" stroke-linecap="round"/>
        <g class="art-spark" transform="translate(150 79)">
          <polygon points="0,-9 2.2,-2.2 9,0 2.2,2.2 0,9 -2.2,2.2 -9,0 -2.2,-2.2" fill="#fff4c8"/>
          <circle cx="0" cy="0" r="4" fill="#ff9d47" fill-opacity="0.6"/>
        </g>
      </svg>`
    },
    {
      slug: "treasure-hunt",
      roman: "VII",
      title: "《暗棋寻宝 · 双人秘境布阵》",
      shortTitle: "暗棋寻宝 · 双人秘境布阵",
      enTitle: "VELVET COFFER · HIDDEN KEY DUEL",
      path: "games/treasure-hunt/index.html",
      tags: ["熟人博弈", "互埋阴招", "双人对抗"],
      categories: ["熟人博弈"],
      duration: "12–22 分钟",
      players: "双人背屏布阵 · 轮流掘宝",
      intensity: "冷暖罗盘 · 坏心眼试探",
      accent: "#6aa4f5",
      accentRgb: "106, 164, 245",
      jewel: "#e7c888",
      jewelRgb: "231, 200, 136",
      summary: "在5×5丝绒暗匣里亲手为对方埋下金钥匙与挑衅纸条陷阱，靠冷暖色温微光罗盘步步试探枕边人的坏心眼。",
      intro: {
        gameplay: "最懂枕边人坏心眼的双人暗匣博弈！开局双方各自在 5×5 丝绒暗匣中背屏藏好「金钥匙」并亲手埋下多张定制「挑衅纸条陷阱」，随后轮流点选对方暗匣翻格寻宝。",
        thrill: "每次翻格都会触发冷暖色温微光罗盘（冰蓝代表尚远、琥珀绯红代表宝藏近在咫尺）；可当你顺着暖光扑过去时，翻开的往往是伴侣专门预判你路径埋下的挑衅纸条与专属处刑！",
        audienceAndReward: "熟人情侣互撩互坑必玩佳作；率先从对方暗匣里挖出全部金钥匙的一方夺冠，败者老实履行胜者心愿赌约。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-treasure-hunt-gold" x1="52" y1="18" x2="188" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff6dc"/>
            <stop offset="52%" stop-color="#ddb76c"/>
            <stop offset="100%" stop-color="#876020"/>
          </linearGradient>
          <radialGradient id="art-treasure-hunt-temp" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#e2a447" stop-opacity="0.32"/>
            <stop offset="55%" stop-color="#5290e5" stop-opacity="0.2"/>
            <stop offset="100%" stop-color="#0a0812" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="120" cy="75" r="66" fill="url(#art-treasure-hunt-temp)"/>
        <rect x="65" y="20" width="110" height="110" rx="12" fill="rgba(14,12,23,0.86)" stroke="url(#art-treasure-hunt-gold)" stroke-width="1.4"/>
        <g stroke="rgba(212,175,106,0.18)" stroke-width="0.9">
          <line x1="87" y1="20" x2="87" y2="130"/>
          <line x1="109" y1="20" x2="109" y2="130"/>
          <line x1="131" y1="20" x2="131" y2="130"/>
          <line x1="153" y1="20" x2="153" y2="130"/>
          <line x1="65" y1="42" x2="175" y2="42"/>
          <line x1="65" y1="64" x2="175" y2="64"/>
          <line x1="65" y1="86" x2="175" y2="86"/>
          <line x1="65" y1="108" x2="175" y2="108"/>
        </g>
        <rect x="66" y="43" width="20" height="20" fill="rgba(82,144,229,0.22)"/>
        <rect x="132" y="87" width="20" height="20" fill="rgba(239,89,121,0.24)"/>
        <g class="art-float">
          <circle cx="110" cy="67" r="11" fill="rgba(212,175,106,0.16)" stroke="url(#art-treasure-hunt-gold)" stroke-width="2"/>
          <circle cx="110" cy="67" r="4.5" stroke="#fff3cf" stroke-width="1.2"/>
          <path d="M118 75L142 99M136 93L141 88M140 97L146 91" stroke="url(#art-treasure-hunt-gold)" stroke-width="2.3" stroke-linecap="round"/>
        </g>
        <g transform="translate(178 36)">
          <circle cx="16" cy="16" r="15" fill="#141122" stroke="url(#art-treasure-hunt-gold)" stroke-width="1.3"/>
          <g class="art-compass-needle" style="transform-origin:16px 16px">
            <polygon points="16,4 20,16 16,14 12,16" fill="#ef5979"/>
            <polygon points="16,28 20,16 16,18 12,16" fill="#6aa4f5"/>
          </g>
        </g>
        <g transform="translate(32 86) rotate(-10)">
          <rect x="0" y="0" width="26" height="19" rx="3" fill="#23192e" stroke="url(#art-treasure-hunt-gold)" stroke-width="1.1"/>
          <circle cx="13" cy="10" r="3.4" fill="#c43656"/>
        </g>
      </svg>`
    },
    {
      slug: "laugh-meter",
      roman: "VIII",
      title: "《寂静审判 · 憋笑声控处刑室》",
      shortTitle: "寂静审判 · 憋笑声控处刑室",
      enTitle: "SILENT TRIBUNAL · ACOUSTIC SEISMOGRAPH",
      path: "games/laugh-meter/index.html",
      tags: ["黑科技", "熟人博弈", "万能计时器"],
      categories: ["黑科技", "熟人博弈"],
      duration: "3–15 分钟",
      players: "实时声控 · 攻守反噬",
      intensity: "漏笑加时 · 25秒无能反噬",
      accent: "#3cc6c0",
      accentRgb: "60, 198, 192",
      jewel: "#f0c478",
      jewelRgb: "240, 196, 120",
      summary: "实时声波频谱地震仪！漏出一声闷笑沙漏当场倒退加时，但施刑者若连续25秒挠不响对方，立刻触发无能反噬攻守互换！",
      intro: {
        gameplay: "搭载 Web Audio 实时声波频谱地震仪（亦支持免麦克风手动模式），既可独立开局审判，又能充当全馆任意惩罚的万能黑科技计时器！受试者须在连续攻势下死守分贝警戒线。",
        thrill: "只要漏出一声闷笑或求饶冲破红线，地震仪瞬间爆红报警、沙漏倒退自动罚加时！但施刑者同样如履薄冰——若连续 25 秒都没能把对方挠出破防声响，系统当场宣判**「施刑无能反噬」**，两人立刻攻守互换！",
        audienceAndReward: "极具综艺爆笑张力的黑科技处刑室；成功守住寂静撑完沙漏，或逼出对方无能反噬即可大获全胜。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-laugh-meter-gold" x1="48" y1="20" x2="192" y2="130" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff6dc"/>
            <stop offset="50%" stop-color="#ddb76e"/>
            <stop offset="100%" stop-color="#876122"/>
          </linearGradient>
          <linearGradient id="art-laugh-meter-bar" x1="120" y1="44" x2="120" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ef5979"/>
            <stop offset="45%" stop-color="#f2cf83"/>
            <stop offset="100%" stop-color="#3cc6c0"/>
          </linearGradient>
        </defs>
        <path d="M68 46A56 56 0 0 1 172 46" stroke="rgba(212,175,106,0.28)" stroke-width="2" stroke-linecap="round"/>
        <path d="M148 30A56 56 0 0 1 172 46" stroke="#ef5979" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="44" y1="58" x2="196" y2="58" stroke="rgba(239,89,121,0.42)" stroke-width="1" stroke-dasharray="3 3"/>
        <g fill="url(#art-laugh-meter-bar)">
          <rect class="art-wave-1" x="48" y="70" width="5" height="28" rx="2.5"/>
          <rect class="art-wave-2" x="60" y="58" width="5" height="52" rx="2.5"/>
          <rect class="art-wave-3" x="72" y="64" width="5" height="40" rx="2.5"/>
          <rect class="art-wave-4" x="84" y="50" width="5" height="68" rx="2.5"/>
          <rect class="art-wave-2" x="96" y="62" width="5" height="44" rx="2.5"/>
          <rect class="art-wave-2" x="139" y="62" width="5" height="44" rx="2.5"/>
          <rect class="art-wave-4" x="151" y="50" width="5" height="68" rx="2.5"/>
          <rect class="art-wave-3" x="163" y="64" width="5" height="40" rx="2.5"/>
          <rect class="art-wave-2" x="175" y="58" width="5" height="52" rx="2.5"/>
          <rect class="art-wave-1" x="187" y="70" width="5" height="28" rx="2.5"/>
        </g>
        <rect x="109" y="42" width="22" height="40" rx="11" fill="#171424" stroke="url(#art-laugh-meter-gold)" stroke-width="1.6"/>
        <line x1="113" y1="54" x2="127" y2="54" stroke="rgba(242,207,131,0.5)" stroke-width="1.1"/>
        <line x1="113" y1="62" x2="127" y2="62" stroke="rgba(242,207,131,0.5)" stroke-width="1.1"/>
        <line x1="113" y1="70" x2="127" y2="70" stroke="rgba(242,207,131,0.5)" stroke-width="1.1"/>
        <path d="M103 68V73C103 82.4 110.6 90 120 90C129.4 90 137 82.4 137 73V68" stroke="url(#art-laugh-meter-gold)" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="120" y1="90" x2="120" y2="122" stroke="url(#art-laugh-meter-gold)" stroke-width="2.2"/>
        <path d="M102 122H138" stroke="url(#art-laugh-meter-gold)" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`
    },
    {
      slug: "devil-auction",
      roman: "IX",
      title: "《恶魔契约 · 请君入瓮》",
      shortTitle: "恶魔契约 · 请君入瓮",
      enTitle: "DEVIL'S RATCHET · WAX-SEALED GAMBIT",
      path: "games/devil-auction/index.html",
      tags: ["熟人博弈", "吹牛反杀", "火漆禁语"],
      categories: ["熟人博弈"],
      duration: "10–20 分钟",
      players: "棘轮叫板 · 一锤反杀",
      intensity: "只进不退 · 禁语暴击",
      accent: "#d94b6a",
      accentRgb: "217, 75, 106",
      jewel: "#e6c178",
      jewelRgb: "230, 193, 120",
      summary: "6阶机械黄铜棘轮加码叫板 + 时间戳火漆禁语密函！你敢往上推杆吹牛，对方就敢一锤拍下让你躺上去亲自兑现！",
      intro: {
        gameplay: "嘴硬王者与心理大师的终极修罗场！开局双方各自封存一封带精确时间戳的「火漆禁语/破防预判密函」，随后面对 6 阶只进不退的机械黄铜棘轮轮流推杆加码惩罚强度。",
        thrill: "你往上推一格是在威慑对手认怂，但只要你吹牛推过了头，对方随时可以放弃加码、直接落锤拍下**「请君入瓮」**——让你亲自躺上去承受刚才自己亲手推上去的地狱档位！行刑中一旦脱口说出火漆密函预判的禁语，当场翻倍处决！",
        audienceAndReward: "熟人高手过招的压轴王牌博弈；逼退对手弃权或完美扛过请君入瓮即可赢取恶魔契约最高犒赏。"
      },
      artworkSvg: `<svg viewBox="0 0 240 150" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="art-devil-auction-gold" x1="42" y1="20" x2="198" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff4d6"/>
            <stop offset="48%" stop-color="#deb76c"/>
            <stop offset="100%" stop-color="#835c1d"/>
          </linearGradient>
          <radialGradient id="art-devil-auction-wax" cx="38%" cy="35%" r="65%">
            <stop offset="0%" stop-color="#ff7e9a"/>
            <stop offset="48%" stop-color="#c43656"/>
            <stop offset="100%" stop-color="#561021"/>
          </radialGradient>
        </defs>
        <g class="art-gear-tick" style="transform-origin:88px 78px">
          <circle cx="88" cy="78" r="34" fill="#161120" stroke="url(#art-devil-auction-gold)" stroke-width="2"/>
          <circle cx="88" cy="78" r="24" stroke="rgba(237,212,155,0.45)" stroke-width="1.2" stroke-dasharray="6 4"/>
          <circle cx="88" cy="78" r="9" fill="url(#art-devil-auction-gold)"/>
          <g stroke="url(#art-devil-auction-gold)" stroke-width="4" stroke-linecap="round">
            <line x1="88" y1="38" x2="88" y2="43"/>
            <line x1="88" y1="113" x2="88" y2="118"/>
            <line x1="48" y1="78" x2="53" y2="78"/>
            <line x1="123" y1="78" x2="128" y2="78"/>
            <line x1="60" y1="50" x2="64" y2="54"/>
            <line x1="112" y1="102" x2="116" y2="106"/>
            <line x1="116" y1="50" x2="112" y2="54"/>
            <line x1="64" y1="102" x2="60" y2="106"/>
          </g>
        </g>
        <line x1="88" y1="78" x2="114" y2="28" stroke="url(#art-devil-auction-gold)" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="114" cy="28" r="5.5" fill="#ef5979" stroke="#fff4d6" stroke-width="1.4"/>
        <rect x="130" y="34" width="66" height="82" rx="8" fill="#181322" stroke="url(#art-devil-auction-gold)" stroke-width="1.4"/>
        <line x1="143" y1="50" x2="183" y2="50" stroke="rgba(237,212,155,0.42)" stroke-width="1.3" stroke-linecap="round"/>
        <line x1="143" y1="61" x2="176" y2="61" stroke="rgba(237,212,155,0.3)" stroke-width="1.3" stroke-linecap="round"/>
        <g class="art-pulse-glow">
          <circle cx="163" cy="89" r="16" fill="url(#art-devil-auction-wax)" stroke="#f6d899" stroke-width="1.2"/>
          <path d="M156 88C158 83 163 81 163 86C163 81 168 83 170 88C168 93 163 96 163 96C163 96 158 93 156 88Z" fill="#fff0d2" fill-opacity="0.88"/>
        </g>
      </svg>`
    }
  ];

  function scopeArtworkSvg(svg, slug, scope) {
    if (!svg || !scope || scope === "card") return svg;
    const prefix = "art-" + slug + "-";
    const nextPrefix = scope + "-" + slug + "-";
    return svg.split(prefix).join(nextPrefix);
  }

  window.LAPLUME_GAMES = RAW_GAMES;
  window.renderLaPlumeGameArt = function (gameOrSlug, scope) {
    const game = typeof gameOrSlug === "string"
      ? RAW_GAMES.find(function (g) { return g.slug === gameOrSlug; })
      : gameOrSlug;
    if (!game) return "";
    return scopeArtworkSvg(game.artworkSvg, game.slug, scope || "card");
  };
})();

"use strict";
/* TK v2 — the five games shown in the Risograph Game Folio lobby. */
(function () {
  var GAMES = [
    {
      slug: "feixingqi",
      n: "01",
      title: "飞行棋",
      shortSub: "掷骰子走格子，停在哪格就照做",
      path: "games/feixingqi/index.html",
      line: "被挠方掷骰子走格子，停在哪格就照做。走到顶层终点就赢。",
      meta: "两人 · 约 20 分钟",
      plate: "assets/plates/featured-board-plate.png",
      accent: "#f24c3d",
      tabTL: "#193cd6",
      tabBR: "#f24c3d",
      rules: [
        "被挠方掷骰子往前走，停在哪格就照做：挨挠、挑战、真心话，或者和挠方比一局小游戏。",
        "踩到惩罚格就转轮盘，抽出姿势、部位、工具和时长，挠方照着挠，时间到就停。",
        "走到顶层终点就赢，兑现奖励；中途受不了随时点「暂停」，不罚。"
      ]
    },
    {
      slug: "minesweeper",
      n: "02",
      title: "扫雷",
      shortSub: "排雷对决 · 步步为营",
      path: "games/minesweeper/index.html",
      line: "和普通扫雷一样，只是踩到雷要挨一轮挠。全部翻开就赢。",
      meta: "一人扫 · 也能轮流",
      plate: "assets/plates/plate-minesweeper.png",
      accent: "#193cd6",
      tabTL: "#c8e832",
      tabBR: "#f24c3d",
      rules: [
        "和普通扫雷一样：点开格子，数字是它周围的雷数，手机长按、电脑右键可以插旗。",
        "踩到雷不会输，转一次轮盘挨一轮挠，挠完接着扫；踩到按摩仪雷，要开着按摩仪再翻开 6 个格子才能关。",
        "把所有没雷的格子都翻开就赢，赢的人兑现奖励。"
      ]
    },
    {
      slug: "scratch-card",
      n: "03",
      title: "刮刮乐",
      shortSub: "惊喜揭晓 · 运气大考验",
      path: "games/scratch-card/index.html",
      line: "两人轮流刮一格，刮到「挨挠」就被挠一会儿。先刮出 3 个皇冠的人赢。",
      meta: "两人轮流 · 约 10 分钟",
      plate: "assets/plates/plate-scratch.png",
      accent: "#f24c3d",
      tabTL: "#193cd6",
      tabBR: "#c8e832",
      rules: [
        "两人轮流刮一格，先刮出 3 个皇冠的人赢。",
        "刮到「挨挠」就被对方挠一会儿；刮到「真心话」就老实回答，不想答就改成挨挠。",
        "刮到「免罚卡」先留着，下次倒霉时可以抵掉一次。"
      ]
    },
    {
      slug: "treasure-hunt",
      n: "04",
      title: "暗棋寻宝",
      shortSub: "翻牌博弈 · 寻宝争锋",
      path: "games/treasure-hunt/index.html",
      line: "一人藏宝藏和陷阱，另一人凭「烫 / 热 / 凉 / 冰」去找。踩到陷阱就挨挠。",
      meta: "两人 · 轮流藏",
      plate: "assets/plates/plate-treasure.png",
      accent: "#f24c3d",
      tabTL: "#f24c3d",
      tabBR: "#193cd6",
      rules: [
        "一人偷偷藏 1 个宝藏和几个陷阱，另一人来翻格子，翻开的空格会告诉你离宝藏「烫 / 热 / 凉 / 冰」。",
        "踩到陷阱，就按藏宝人留的纸条挨挠或回答真心话。",
        "找到宝藏就换人藏，两轮下来用的步数少的人赢。"
      ]
    },
    {
      slug: "laugh-meter",
      n: "05",
      title: "憋笑挑战",
      shortSub: "忍俊不禁 · 谁先笑谁输",
      path: "games/laugh-meter/index.html",
      line: "被挠方撑过 60 秒，不许笑出声。每笑一次加 10 秒，笑得少的人赢。",
      meta: "两人轮流 · 每轮约 1 分钟",
      plate: "assets/plates/plate-laugh.png",
      accent: "#193cd6",
      tabTL: "#c8e832",
      tabBR: "#f24c3d",
      rules: [
        "被挠方要撑过 60 秒，被挠的时候不许笑出声。",
        "每笑一次加 10 秒，每 30 秒自动换一个部位和工具。",
        "两人轮流各来一轮，笑得少的人赢。"
      ]
    }
  ];

  window.LAPLUME_GAMES = GAMES;
  window.renderLaPlumeGameArt = function (game) {
    var g = typeof game === "string" ? GAMES.filter(function (x) { return x.slug === game; })[0] : game;
    if (!g) return "";
    return '<img class="intro-plate-img" src="' + g.plate + '" alt="' + g.title + '">';
  };
})();

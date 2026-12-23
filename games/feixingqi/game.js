"use strict";

/* ==========================================================
 *  金羽秘境 · 挠痒痒惩罚飞行棋 (La Plume d'Or Edition · Rev 6 Salon Suite)
 *  双端同步沙龙总厅 ProfileStore · 每轮智能防冲突定姿 · 赌徒/密卡/契约格
 * ========================================================== */

const $ = (sel) => document.querySelector(sel);

const AudioFX = window.LaPlume.AudioFX;
const ProfileStore = window.LaPlume.ProfileStore;
const Biomech = window.LaPlume.Biomech;

const {
  SVG_ICONS,
  BODY_PARTS,
  CRUELTY_NAME,
  DEFAULT_TOOLS,
  DEFAULT_POSTURES,
  DEFAULT_INTERROGATIONS,
  DEFAULT_ULTIMATE,
  MASSAGER_TOOL,
  SPANK_TOOL,
  SPANK_HITS_PER_MIN,
  SPANK_FAIL_ADD_HITS,
  esc,
  fmtMin,
  shuffle,
  pick,
  rand,
  sleep,
  weightedPick,
  renderEmblem,
  initAmbientCanvas,
  getPostureProfile,
  getToolAllowedParts,
  cardHTML,
  showModal,
  showAutoModal,
  closeModal,
  spinWheelsMulti,
  runTimer,
  runCounter,
  showVictory,
  showSurrender,
} = Biomech;

const TOKEN_SVG = `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="tkGold" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#fff9e6"/>
      <stop offset="48%" stop-color="#e4be73"/>
      <stop offset="100%" stop-color="#876121"/>
    </radialGradient>
    <radialGradient id="tkCore" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#3a192a"/>
      <stop offset="100%" stop-color="#140911"/>
    </radialGradient>
  </defs>
  <circle cx="24" cy="24" r="20" fill="url(#tkGold)" stroke="#fff4d2" stroke-width="1.6"/>
  <circle cx="24" cy="24" r="15.5" fill="url(#tkCore)" stroke="#f2d593" stroke-width="1" stroke-opacity=".75"/>
  <path d="M31.5 14.2C26.5 15 21.8 19.6 20 25.5L17.4 33.2L18.8 33.8L21.4 28.4C23.7 28.8 26.2 28.1 28.1 26.3C26.6 25.9 25.6 24.9 25.6 24.9C25.6 24.9 28.6 24.3 30.4 22.1C29.1 21.7 28.3 21.1 28.3 21.1C28.3 21.1 31.2 18.8 31.5 14.2Z" fill="url(#tkGold)"/>
</svg>`;

/* ==========================================================
 *  游戏内容数据与词库
 * ========================================================== */
const LS_KEY = "tickle_ludo_settings_v2";
const LS_KEY_V1 = "tickle_ludo_settings_v1";
const SETTINGS_REV = 6;
const DEFAULT_WIN_REWARD = "对方请客大餐一顿";

const NAME_BIAS = { "手指": 1.65, "羽毛": 0.6 };
const TIER_NAMES = ["温柔层", "残忍层", "地狱层"];
const TIER_ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

const TOOL_WEIGHTS = [
  { 1: 5, 2: 2, 3: 1 },
  { 1: 3, 2: 3, 3: 2 },
  { 1: 1, 2: 3, 3: 5 },
];

const DURATION_WHEELS = [
  [ { v: 1, w: 3 }, { v: 2, w: 3 }, { v: 3, w: 2 }, { v: 4, w: 1 }, { v: 5, w: 1 } ],
  [ { v: 3, w: 3 }, { v: 5, w: 3 }, { v: 8, w: 2 }, { v: 10, w: 2 }, { v: 12, w: 1 } ],
  [ { v: 5, w: 2 }, { v: 8, w: 3 }, { v: 10, w: 3 }, { v: 15, w: 2 }, { v: 20, w: 2 }, { v: 25, w: 1 }, { v: 30, w: 1 } ],
];

const DEFAULT_CHALLENGES = [
  { name: "忍笑挑战",
    desc: "被{tool}挠{part}{dur}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！",
    spankDesc: "被{spank}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！",
    massagerDesc: "{massager}，全程不许笑出声。可以憋、可以扭，但笑出声即失败！" },
  { name: "木头人",
    desc: "保持姿势一动不动，被{tool}挠{part}{dur}。明显移动或躲闪即失败！",
    spankDesc: "保持姿势一动不动，被{spank}。明显移动或躲闪即失败！",
    massagerDesc: "保持姿势一动不动，{massager}。明显移动或躲闪即失败！" },
  { name: "静音模式",
    desc: "被{tool}挠{part}{dur}，不许发出任何声音（笑声、叫声、求饶通通算失败）！",
    spankDesc: "被{spank}，不许发出任何声音（惨叫、求饶通通算失败）！",
    massagerDesc: "{massager}，不许发出任何声音（笑声、叫声、求饶通通算失败）！" },
  { name: "高举双手", requireHandsFree: true,
    desc: "双臂高高举起{dur}不许放下，期间{part}随时会被{tool}偷袭。手放下来即失败！",
    spankDesc: "双臂高高举起不许放下，全程被{spank}。手放下来即失败！",
    massagerDesc: "双臂高高举起不许放下，同时{massager}。手放下来即失败！" },
  { name: "脚趾倔强", requireFeet: true, fixedPart: "脚心",
    desc: "被{tool}挠脚心{dur}，脚趾全程不许蜷缩。蜷了即失败！",
    spankDesc: "被{spank}，脚趾全程不许蜷缩。蜷了即失败！",
    massagerDesc: "{massager}，脚趾全程不许蜷缩。蜷了即失败！" },
  { name: "脚趾夹夹乐", requireFeet: true, fixedPart: "脚心",
    desc: "脚趾夹住一支笔（或小物件），被{tool}挠脚心{dur}。物件掉落即失败！",
    spankDesc: "脚趾夹住一支笔（或小物件），被{spank}。物件掉落即失败！",
    massagerDesc: "脚趾夹住一支笔（或小物件），同时{massager}。物件掉落即失败！" },
  { name: "挠痒背诗",
    desc: "在被{tool}挠{part}的同时完整背出一首古诗。背错或卡壳超过5秒即失败（限时{dur}）！",
    spankDesc: "在被{spank}的过程中完整背出一首古诗。背错或卡壳超过5秒即失败！",
    massagerDesc: "在{massager}的同时完整背出一首古诗。背错或卡壳超过5秒即失败！" },
  { name: "口算大师", requireEarsFree: true,
    desc: "被{tool}挠{part}的同时连续答对5道两位数加减法（对方出题）。答错2次即失败（限时{dur}）！",
    spankDesc: "在被{spank}的过程中连续答对5道两位数加减法（对方出题）。答错2次即失败！",
    massagerDesc: "在{massager}的同时连续答对5道两位数加减法（对方出题）。答错2次即失败！" },
  { name: "闻袜子挑战", requireFaceUp: true,
    desc: "鼻子前放上刚脱下来的袜子，同时被{tool}挠{part}{dur}。必须乖乖闻着保持呼吸，憋气或扭头躲开即失败！",
    spankDesc: "鼻子前放上刚脱下来的袜子，同时被{spank}。必须乖乖闻着保持呼吸，憋气或扭头躲开即失败！",
    massagerDesc: "鼻子前放上刚脱下来的袜子，同时{massager}。憋气或扭头躲开即失败！" },
  { name: "憋气大师",
    desc: "深吸一口气憋住，然后被{tool}狂挠{part}。每轮憋气15秒、共3轮，中途笑场漏气即失败（限时{dur}内完成）！",
    spankDesc: "深吸一口气憋住，然后被{spank}。每轮憋气15秒、共3轮，中途笑场漏气即失败！",
    massagerDesc: "深吸一口气憋住并{massager}。每轮憋气15秒、共3轮，中途笑场漏气即失败！" },
  { name: "撒娇模式",
    desc: "被{tool}挠{part}{dur}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！",
    spankDesc: "被{spank}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！",
    massagerDesc: "{massager}，全程必须用最嗲的撒娇语气说话，语气不够嗲即失败（对方裁定）！" },
  { name: "花式求饶",
    desc: "被{tool}挠{part}{dur}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！",
    spankDesc: "被{spank}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！",
    massagerDesc: "{massager}，必须不重样地花式求饶不许停嘴，但绝对不许说「停」字，说了即失败！" },
  { name: "新闻联播", requireEyesFree: true, requireFaceUp: true,
    desc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时被{tool}挠{part}{dur}。破音、笑场或停顿超3秒即失败！",
    spankDesc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时被{spank}。破音、笑场或停顿超3秒即失败！",
    massagerDesc: "用极其严肃的播音腔朗读一段手机新闻或歌词，同时{massager}。破音、笑场或停顿超3秒即失败！" },
  { name: "霸总宣言",
    desc: "保持高冷霸总人设，被{tool}挠{part}{dur}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！",
    spankDesc: "保持高冷霸总人设，被{spank}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！",
    massagerDesc: "保持高冷霸总人设，{massager}期间必须一脸不屑地念「就这？」「你在玩火」，破功笑场即失败！" },
  { name: "深情对视", requireEyesFree: true, requireFaceUp: true,
    desc: "全程直视对方眼睛不许移开或紧闭双眼，同时被{tool}挠{part}{dur}。躲避视线超2秒即失败！",
    spankDesc: "全程直视对方眼睛不许移开或紧闭双眼，同时被{spank}。躲避视线超2秒即失败！",
    massagerDesc: "全程直视对方眼睛不许移开或紧闭双眼，同时{massager}。躲避视线超2秒即失败！" },
  { name: "反话大师",
    desc: "被{tool}挠{part}{dur}，全程只能说反话（「好舒服」「再用力点」「千万别停」），漏出「停/痒/不要/求你」任意一字即失败！",
    spankDesc: "被{spank}，全程只能说反话（「好舒服」「再来几下」），漏出「停/痛/不要/求你」任意一字即失败！",
    massagerDesc: "{massager}，全程只能说反话（「好舒服」「开最大档」），漏出「停/痒/不要/求你」任意一字即失败！" },
  { name: "机器人语音", requireEarsFree: true,
    desc: "被{tool}挠{part}{dur}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！",
    spankDesc: "被{spank}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！",
    massagerDesc: "{massager}，全程必须用毫无感情的机械电子音回答对方问的5个问题，带出笑声或颤音即失败！" },
  { name: "外语方言锁",
    desc: "被{tool}挠{part}{dur}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！",
    spankDesc: "被{spank}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！",
    massagerDesc: "{massager}，全程只能用英语或方言说话求饶，蹦出一个普通话字即失败！" },
  { name: "动物代笑",
    desc: "被{tool}挠{part}{dur}，每次忍不住想笑时只能用「喵~」或小狗叫代替，发出正常笑声即失败！",
    spankDesc: "被{spank}，每次忍不住想叫或笑时只能用「喵~」或小狗叫代替，发出正常声音即失败！",
    massagerDesc: "{massager}，每次忍不住想笑时只能用「喵~」或小狗叫代替，发出正常笑声即失败！" },
  { name: "手机打字员", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在手机聊天框完整打出对方指定的一句话（禁语音），期间被{tool}挠{part}{dur}。超时或错字超2个即失败！",
    spankDesc: "在手机聊天框完整打出对方指定的一句话（禁语音），期间被{spank}。未完成或错字超2个即失败！",
    massagerDesc: "在手机聊天框完整打出对方指定的一句话（禁语音），同时{massager}。超时或错字超2个即失败！" },
  { name: "灵魂画手", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在纸上或手机备忘录画出对方的肖像（或一只猫），期间被{tool}挠{part}{dur}。画得完全认不出（对方裁定）即失败！",
    spankDesc: "在纸上或手机备忘录画出对方的肖像（或一只猫），期间被{spank}。画得完全认不出即失败！",
    massagerDesc: "在纸上或手机备忘录画出对方的肖像（或一只猫），同时{massager}。画得完全认不出即失败！" },
  { name: "端水大师", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "双手平端一杯半满的水（或手背平放手机）坚持{dur}，期间被{tool}挠{part}。洒水或掉落即失败！",
    spankDesc: "双手平端一杯半满的水（或手背平放手机），期间被{spank}。洒水或掉落即失败！",
    massagerDesc: "双手平端一杯半满的水（或手背平放手机），同时{massager}。洒水或掉落即失败！" },
  { name: "一笔画直线", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在纸上或手机画板上连续画5条尽量笔直的线，期间被{tool}挠{part}{dur}。画成心电图即失败！",
    spankDesc: "在纸上或手机画板上连续画5条尽量笔直的线，期间被{spank}。画成心电图即失败！",
    massagerDesc: "在纸上或手机画板上连续画5条尽量笔直的线，同时{massager}。画成心电图即失败！" },
  { name: "叠硬币危机", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "单手把5枚硬币（或小物件）叠成一座高塔，期间被{tool}挠{part}{dur}。塔倒即失败！",
    spankDesc: "单手把5枚硬币（或小物件）叠成一座高塔，期间被{spank}。塔倒即失败！",
    massagerDesc: "单手把5枚硬币（或小物件）叠成一座高塔，同时{massager}。塔倒即失败！" },
  { name: "蝴蝶结考验", requireUpright: true, requireHandsFree: true, requireEyesFree: true,
    desc: "在{dur}内把一根丝带或耳机线系成标准蝴蝶结，期间被{tool}挠{part}。未完成即失败！",
    spankDesc: "把一根丝带或耳机线系成标准蝴蝶结，期间被{spank}。未完成即失败！",
    massagerDesc: "在{massager}期间把一根丝带或耳机线系成标准蝴蝶结。未完成即失败！" },
  { name: "绕口令地狱",
    desc: "在被{tool}挠{part}的同时流利念完一段经典绕口令（如八百标兵奔北坡），嘴瓢超2次即失败（限时{dur}）！",
    spankDesc: "在被{spank}的同时流利念完一段经典绕口令，嘴瓢超2次即失败！",
    massagerDesc: "在{massager}的同时流利念完一段经典绕口令，嘴瓢超2次即失败！" },
  { name: "K歌不破音",
    desc: "清唱一首情歌副歌，同时被{tool}挠{part}{dur}。笑断气或跑调成鬼畜（对方裁定）即失败！",
    spankDesc: "清唱一首情歌副歌，同时被{spank}。笑断气或跑调成鬼畜即失败！",
    massagerDesc: "清唱一首情歌副歌，同时{massager}。笑断气或跑调成鬼畜即失败！" },
  { name: "彩虹屁永动机",
    desc: "被{tool}挠{part}{dur}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！",
    spankDesc: "被{spank}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！",
    massagerDesc: "{massager}，全程不间断夸奖对方优点，内容不许重复、冷场超3秒即失败！" },
  { name: "100减7倒数",
    desc: "被{tool}挠{part}的同时从100每次减7倒数（100、93、86…），连续答对8个才过关，算错或卡壳5秒即失败（限时{dur}）！",
    spankDesc: "被{spank}的同时从100每次减7倒数，连续答对8个才过关，算错或卡壳5秒即失败！",
    massagerDesc: "{massager}的同时从100每次减7倒数，连续答对8个才过关，算错或卡壳5秒即失败！" },
  { name: "慢动作折磨", noElectric: true,
    desc: "被{tool}以极慢、极轻的羽毛级节奏折磨{part}{dur}（比快挠更致命），全程不许扭腰躲闪！",
    spankDesc: "被{spank}（每次落下前慢速停顿制造悬念），全程不许提前缩脚躲闪！",
    massagerDesc: "将按摩仪调至轻柔低频挡，{massager}（越轻越痒），全程不许扭腰躲闪！" },
  { name: "未知心理战",
    desc: "闭眼保持{dur}，对方用{tool}在{part}附近时停时挠打心理战，提前缩身体或惊叫超2次即失败！",
    spankDesc: "闭眼接受{spank}，对方每次落手前故意虚晃停顿，提前缩脚或惊叫超2次即失败！",
    massagerDesc: "闭眼接受{massager}，对方中途随时开关切换挡位，惊叫或乱动超2次即失败！" },
  { name: "脚尖芭蕾", requireFeet: true, fixedPart: "脚心",
    desc: "双脚脚尖绷直像跳芭蕾一样坚持{dur}，同时被{tool}挠脚心。脚尖松懈回勾即失败！",
    spankDesc: "双脚脚尖绷直像跳芭蕾一样坚持，同时被{spank}。脚尖松懈回勾即失败！",
    massagerDesc: "双脚脚尖绷直像跳芭蕾一样坚持，同时{massager}。脚尖松懈回勾即失败！" },
];

const DEFAULT_MINIGAMES = [
  { name: "猜数字", requireEarsFree: true, desc: "{master}心里想一个 1~100 的数字，{victim}最多猜 7 次，每次提示「大了/小了」。7 次内猜中即获胜！" },
  { name: "24点", requireEarsFree: true, desc: "{master}随机报出 4 个 1~10 的数字，{victim}在 60 秒内用加减乘除算出 24 即获胜（可心算或口述过程）！" },
  { name: "脚心写字猜字", requireFeet: true, noSpecialFootTool: true, desc: "{master}用手指在{victim}的一只脚心上一笔一画写一个字，同时用轮盘器具干扰另一只脚心或目标部位，{victim}最多猜 3 次，猜中即获胜！" },
  { name: "成语接龙", requireEarsFree: true, desc: "{master}起头说一个四字成语，两人轮流接龙（可谐音），{victim}在干扰下坚持完成 6 轮不卡壳（每轮限时 8 秒）即获胜！" },
  { name: "逛三园·限词轰炸", requireEarsFree: true, desc: "{master}指定主题（如水果/城市/动漫角色/奶茶品牌），{victim}顶着干扰在 45 秒内说出 10 个不重复答案即获胜！" },
  { name: "五秒快问快答", requireEarsFree: true, desc: "{master}连抛 5 道快问（脑筋急转弯或两人回忆），每题 5 秒内作答，{victim}答对 4 题即获胜！" },
  { name: "听前奏猜歌", requireEarsFree: true, desc: "{master}哼唱或播放 5 秒前奏（共 3 首），{victim}在干扰下猜中 2 首即获胜！" },
  { name: "数字倒背大师", requireEarsFree: true, desc: "{master}口头念出一串 7 位随机数字，经 10 秒干扰后，{victim}完整倒背出来即获胜！" },
  { name: "反义词闪电战", requireEarsFree: true, desc: "{master}连续报出 8 个词（高、冷、甜、快…），{victim}顶着干扰每词 2 秒内说出反义词，错不超过 1 个即胜！" },
  { name: "脚心画图形", requireFeet: true, noSpecialFootTool: true, desc: "{master}用手指在{victim}的一只脚心画简单图案（五角星/爱心/猫/房子/太阳），同时用轮盘器具干扰另一只脚心或目标部位，{victim}最多猜 3 次猜中即获胜！" },
  { name: "精准盲估15秒", desc: "{victim}闭眼默数 15 秒并喊「停」（全程受干扰），实际时间误差在 ±2 秒以内即获胜！" },
  { name: "黑白配·反向扭头", requireEyesFree: true, requireFaceUp: true, desc: "{master}指向前后左右四个方向，{victim}的头必须往反方向扭，连续 5 次没被带偏即获胜！" },
  { name: "禁语陷阱聊天", requireEarsFree: true, desc: "{master}暗定一个高频字（如「我」「你」「不」），两人聊天 60 秒，{victim}边受干扰边应答，全程没说出禁字即获胜！" },
  { name: "歌词接龙", requireEarsFree: true, desc: "{master}念或唱一句流行歌前句，{victim}顶着干扰接出下一句，3 题对 2 题即获胜！" },
  { name: "情侣默契二选一", requireEarsFree: true, desc: "{master}出 5 道关于自己的二选一（如「我更爱喝奶茶还是咖啡」），{victim}顶着干扰答对 4 道即获胜！" },
];

const SOCK_EVENTS = [
  "脱掉一只袜子！脚心防御力 -50%…",
  "脱掉两只袜子！从此光脚上阵，自求多福。",
  "幸运！允许穿回一只袜子（如果已经光脚的话）。",
  "由对方亲自帮你脱袜子——动作会很慢，极具仪式感…",
];

const REROLL_REWARD = {
  icon: "🎲",
  text: "获得重抽卡！在任何惩罚/挑战的判决出来后，可以用它把姿势、部位、器具、时长整套重抽一次。",
  reroll: true,
};

const DUEL_REWARD = {
  icon: "🤝",
  text: "甜蜜共生对决！双方互挠 30 秒看谁先笑出声，赢的一方免费获得一张重抽卡（或休息 3 分钟）。",
  reroll: true,
};

const DEFAULT_REWARDS = [
  { icon: "🛋️", text: "休息5分钟！对方还要给你捏捏肩放松一下。" },
  { icon: "🧃", text: "喝饮料时间！对方去给你倒一杯你喜欢的饮料。" },
  { icon: "🦶", text: "顺风顺水！直接前进2格！", move: 2 },
  { icon: "🛡️", text: "获得免罚护体卡！下一个惩罚格自动失效。", shield: true },
  { ...REROLL_REWARD },
  { ...DUEL_REWARD },
];

const COUPLE_PACTS = [
  { id: "taboo",  name: "禁语契约", desc: "接下来 3 回合内禁止说出「痒 / 停 / 不要」，漏说一次由对方免费试挠 15 秒！" },
  { id: "pet",    name: "爱称契约", desc: "接下来 3 回合每次开口说话前必须先叫对方专属称呼，漏叫一次免费加挠 15 秒！" },
  { id: "meow",   name: "喵语契约", desc: "接下来 3 回合每句话结尾都要加上「喵~」，忘说一次免费加挠 15 秒！" },
  { id: "slow",   name: "极慢变奏", desc: "触感变奏！接下来 3 回合遭遇惩罚时，改用极慢、极轻的羽毛级节奏折磨！" },
  { id: "cool",   name: "清凉变奏", desc: "触感变奏！接下来 3 回合遭遇惩罚时，先用冰凉湿巾或护手霜轻抹目标部位再上器具！" },
  { id: "half",   name: "命运减负", desc: "幸运契约！接下来 3 回合遭遇惩罚时，时长轮盘自动减半（最低 30 秒）！", durMult: 0.5 },
];

/* ---------------- 设置加载与沙龙 ProfileStore 双向同步 ---------------- */
const MIN_LAYERS = 3;
const MAX_LAYERS = 7;

function defaultSettings() {
  return {
    victim: "宝贝",
    master: "主人",
    tools: DEFAULT_TOOLS.map((t) => ({ ...t })),
    postures: DEFAULT_POSTURES.slice(),
    massager: true,
    spank: false,
    rev: SETTINGS_REV,
    layers: 3,
    ultimate: DEFAULT_ULTIMATE,
    chalReward: "",
    chalFail: "",
    winReward: DEFAULT_WIN_REWARD,
    challenges: DEFAULT_CHALLENGES.map((c) => ({ ...c })),
    minigames: DEFAULT_MINIGAMES.map((g) => ({ ...g })),
    interrogations: DEFAULT_INTERROGATIONS.slice(),
    rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
  };
}

let settings = defaultSettings();

function loadSettings() {
  settings = defaultSettings();
  let savedRev = SETTINGS_REV;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === "object") {
        savedRev = Number(s.rev) || 0;
        Object.assign(settings, s);
      }
    } else {
      const rawV1 = localStorage.getItem(LS_KEY_V1);
      if (rawV1) {
        savedRev = 0;
        const s1 = JSON.parse(rawV1);
        if (s1 && typeof s1 === "object") {
          if (s1.victim) settings.victim = s1.victim;
          if (s1.master) settings.master = s1.master;
          if (s1.ultimate) settings.ultimate = s1.ultimate;
          if (Array.isArray(s1.tools) && s1.tools.length) settings.tools = s1.tools;
        }
      }
    }
  } catch (e) {}

  if (!Array.isArray(settings.tools) || !settings.tools.length) settings.tools = DEFAULT_TOOLS.map((t) => ({ ...t }));
  if (!Array.isArray(settings.postures) || !settings.postures.length) settings.postures = DEFAULT_POSTURES.slice();
  if (!Array.isArray(settings.challenges)) settings.challenges = DEFAULT_CHALLENGES.map((c) => ({ ...c }));
  if (!Array.isArray(settings.minigames)) settings.minigames = DEFAULT_MINIGAMES.map((g) => ({ ...g }));
  if (!Array.isArray(settings.interrogations)) settings.interrogations = DEFAULT_INTERROGATIONS.slice();
  if (!Array.isArray(settings.rewards)) settings.rewards = DEFAULT_REWARDS.map((r) => ({ ...r }));
  if (typeof settings.winReward !== "string") settings.winReward = DEFAULT_WIN_REWARD;
  if (typeof settings.massager !== "boolean") settings.massager = true;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(settings.layers) || MIN_LAYERS));

  if (savedRev < 3) {
    settings.rewards = settings.rewards.filter((r) => !/投喂|零食|吃点/.test(r.text || ""));
    if (!settings.rewards.some((r) => r.reroll)) settings.rewards.push({ ...REROLL_REWARD });
  }
  if (savedRev < SETTINGS_REV) {
    DEFAULT_POSTURES.forEach((p) => {
      if (!settings.postures.includes(p)) settings.postures.push(p);
    });
    settings.challenges = settings.challenges.map((c) => {
      const def = DEFAULT_CHALLENGES.find((d) => d.name === c.name);
      return def ? { ...c, ...def } : c;
    });
    DEFAULT_CHALLENGES.forEach((def) => {
      if (!settings.challenges.some((c) => c.name === def.name)) settings.challenges.push({ ...def });
    });
    settings.minigames = settings.minigames.map((g) => {
      const def = DEFAULT_MINIGAMES.find((d) => d.name === g.name);
      return def ? { ...g, ...def } : g;
    });
    DEFAULT_MINIGAMES.forEach((def) => {
      if (!settings.minigames.some((g) => g.name === def.name)) settings.minigames.push({ ...def });
    });
    DEFAULT_INTERROGATIONS.forEach((txt) => {
      if (!settings.interrogations.includes(txt)) settings.interrogations.push(txt);
    });
    if (!settings.rewards.some((r) => /甜蜜共生/.test(r.text || ""))) {
      settings.rewards.push({ ...DUEL_REWARD });
    }
    settings.rev = SETTINGS_REV;
  }

  // 与沙龙全局名帖 ProfileStore 同步覆盖共享字段
  const shared = ProfileStore.loadShared();
  settings.victim = shared.victim || settings.victim || "宝贝";
  settings.master = shared.master || settings.master || "主人";
  if (Array.isArray(shared.tools) && shared.tools.length) {
    settings.tools = shared.tools.map((t) => ({ ...t }));
  }
  if (Array.isArray(shared.postures) && shared.postures.length) {
    settings.postures = shared.postures.slice();
  }
  if (Array.isArray(shared.interrogations) && shared.interrogations.length) {
    settings.interrogations = shared.interrogations.slice();
  }
  if (typeof shared.massager === "boolean") settings.massager = shared.massager;
  if (typeof shared.spank === "boolean") settings.spank = shared.spank;
  if (shared.ultimate) settings.ultimate = shared.ultimate;

  const gameCfg = ProfileStore.loadGame("feixingqi", {});
  if (gameCfg.layers) {
    settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(gameCfg.layers) || settings.layers));
  }
  if (typeof gameCfg.chalReward === "string") settings.chalReward = gameCfg.chalReward;
  if (typeof gameCfg.chalFail === "string") settings.chalFail = gameCfg.chalFail;
  if (typeof gameCfg.winReward === "string") settings.winReward = gameCfg.winReward;
}

function saveSettings() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(settings));
  } catch (e) {}
  ProfileStore.saveShared({
    victim: settings.victim,
    master: settings.master,
    tools: settings.tools,
    postures: settings.postures,
    interrogations: settings.interrogations,
    massager: settings.massager,
    spank: settings.spank,
    ultimate: settings.ultimate,
  });
  ProfileStore.saveGame("feixingqi", {
    layers: settings.layers,
    chalReward: settings.chalReward,
    chalFail: settings.chalFail,
    winReward: settings.winReward,
  });
}

function filterCompatiblePostures(reqs = {}) {
  return Biomech.filterCompatiblePostures({ ...reqs, postures: settings.postures });
}

/* ---------------- 层数与设置厅实时概览 ---------------- */
function renderLayersPreview(layers) {
  const wrap = $("#layers-preview");
  if (!wrap) return;
  wrap.style.gridTemplateColumns = `repeat(${layers}, minmax(0, 1fr))`;
  wrap.innerHTML = "";
  for (let i = 0; i < layers; i++) {
    const t = Math.min(2, Math.floor((i * 3) / layers));
    const el = document.createElement("div");
    el.className = `tier-pill t${t}`;
    el.textContent = `${i + 1}F ${TIER_NAMES[t].slice(0, 2)}`;
    wrap.appendChild(el);
  }
}

function updateSetupSummary() {
  const v = ($("#input-victim")?.value || "").trim() || "宝贝";
  const m = ($("#input-master")?.value || "").trim() || "主人";
  const sv = $("#sum-victim"), sm = $("#sum-master");
  if (sv) sv.textContent = v;
  if (sm) sm.textContent = m;

  const sl = $("#sum-layers");
  if (sl) sl.textContent = `${settings.layers} 层 · ${settings.layers * LAYER_SIZE} 格`;

  const massagerOn = $("#input-massager")?.checked;
  const spankOn = $("#input-spank")?.checked;
  const toolCount = settings.tools.length + (massagerOn ? 1 : 0) + (spankOn ? 1 : 0);
  const st = $("#sum-tools");
  if (st) st.textContent = `${toolCount} 件`;
  const tBadge = $("#tool-count-badge");
  if (tBadge) tBadge.textContent = `${settings.tools.length} 件基础器具`;

  const sp = $("#sum-postures");
  if (sp) sp.textContent = `${settings.postures.length} 种 · 每轮智能适配`;
  const pBadge = $("#posture-count-badge");
  if (pBadge) pBadge.textContent = `${settings.postures.length} 种`;

  const mod = [];
  if (massagerOn) mod.push("脚心按摩仪");
  if (spankOn) mod.push("打脚心");
  const smod = $("#sum-modules");
  if (smod) smod.textContent = mod.length ? mod.join(" / ") : "基础器具模式";
}

function refreshLimits() {
  const slider = $("#input-layers");
  slider.max = MAX_LAYERS;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number(slider.value) || MIN_LAYERS));
  slider.value = settings.layers;
  $("#layers-value").textContent = `${settings.layers} 层`;
  renderLayersPreview(settings.layers);

  const layersNote = $("#layers-note");
  layersNote.textContent = `自由选择 ${MIN_LAYERS} ~ ${MAX_LAYERS} 层；层数越多难度爬坡越舒缓，总格数 ${settings.layers * LAYER_SIZE} 格。`;
  layersNote.className = "field-note";

  const shared = ProfileStore.loadShared();
  const blockedNote = shared.blockedParts.length ? `（已启用全局禁区保护：${shared.blockedParts.join("、")}）` : "";
  const postureNote = $("#posture-note");
  postureNote.textContent = `当前收录 ${settings.postures.length} 种姿势（至少保留 1 种）；每轮事件独立抽取并自动规避不可触及部位与动作冲突。${blockedNote}`;
  postureNote.className = "field-note";
  updateSetupSummary();
}

function renderToolList() {
  const wrap = $("#tool-list");
  wrap.innerHTML = "";
  settings.tools.forEach((t, i) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.innerHTML =
      `<span class="cruelty-gem lvl-${t.cruelty}" title="${CRUELTY_NAME[t.cruelty]}"></span>` +
      `<span>${esc(t.name)}</span>` +
      `<span class="cruelty-tag">${CRUELTY_NAME[t.cruelty]}</span>`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "✕";
    del.title = "删除";
    del.onclick = () => {
      settings.tools.splice(i, 1);
      saveSettings();
      renderToolList();
      updateSetupSummary();
      AudioFX.tick();
    };
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

function renderPostureList() {
  const wrap = $("#posture-list");
  wrap.innerHTML = "";
  settings.postures.forEach((p, i) => {
    const chip = document.createElement("span");
    chip.className = "tool-chip";
    chip.innerHTML = `<span class="posture-dot"></span><span>${esc(p)}</span>`;
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "✕";
    del.title = "删除";
    del.onclick = async () => {
      if (settings.postures.length <= 1) {
        AudioFX.fail();
        await showModal(
          cardHTML({ icon: "warn", title: "不可继续删减", desc: "姿态典库至少须保留 1 种姿势。" }),
          [{ text: "知道了", value: 1 }]
        );
        return;
      }
      settings.postures.splice(i, 1);
      saveSettings();
      renderPostureList();
      refreshLimits();
      AudioFX.tick();
    };
    chip.appendChild(del);
    wrap.appendChild(chip);
  });
}

/* ---------------- 棋盘生成 ---------------- */
const LAYER_SIZE = 18;
let TOTAL = 54;
let GOAL = 53;

const CELL_META = {
  start:       { icon: "start",       label: "起点", swatch: "#8996ab", brief: "本层出发点，安全休整无事件" },
  punish:      { icon: "punish",      label: "惩罚", swatch: "#d9456b", brief: "姿势、部位、器具、时长四连抽裁决" },
  challenge:   { icon: "challenge",   label: "挑战", swatch: "#4f8de3", brief: "智能匹配姿势与干扰，成则过关、败则加倍" },
  interrogate: { icon: "interrogate", label: "拷问", swatch: "#e0a548", brief: "如实照做即过关，硬挺则上刑拷问" },
  minigame:    { icon: "minigame",    label: "游戏", swatch: "#e57a44", brief: "15种互动博弈，顶着干扰迎战，胜过关、败受罚" },
  sock:        { icon: "sock",        label: "袜子", swatch: "#9e76eb", brief: "穿脱袜子事件，改变足底防线" },
  gamble:      { icon: "gamble",      label: "赌徒", swatch: "#f0c05a", brief: "保守小罚或掷骰赌命：4~6赢重抽卡，1~3加倍惩罚" },
  mystery:     { icon: "mystery",     label: "密卡", swatch: "#b88cff", brief: "3张鎏金密卡现场翻牌，惊喜或加码未知揭晓" },
  curse:       { icon: "curse",       label: "契约", swatch: "#42c7c2", brief: "签订持续3回合的情侣趣味契约或触感变奏" },
  reward:      { icon: "reward",      label: "奖励", swatch: "#35b889", brief: "休息、前进、护体卡、重抽卡或甜蜜共生对决" },
  reverse:     { icon: "reverse",     label: "反杀", swatch: "#f5d073", brief: "极稀有！反客为主，掷骰反击协助者" },
  portal:      { icon: "portal",      label: "传送", swatch: "#7782ff", brief: "末层陷阱，坠回上一层同位" },
  stairs:      { icon: "stairs",      label: "入口", swatch: "#e7c888", brief: "中心圣门，触达自动登上下一层" },
  goal:        { icon: "goal",        label: "终点", swatch: "#fae29f", brief: "最终王冠，须恰好踩中方算通关" },
};

let board = [];

const layerOf = (pos) => Math.floor(pos / LAYER_SIZE);
const tierOf = (layer) => Math.min(2, Math.floor((layer * 3) / state.layers));
const layerName = (layer) => `${layer + 1}F ${TIER_NAMES[tierOf(layer)]}`;

function buildBoard() {
  TOTAL = state.layers * LAYER_SIZE;
  GOAL = TOTAL - 1;
  board = new Array(TOTAL);
  for (let i = 0; i < state.layers; i++) {
    const base = i * LAYER_SIZE;
    board[base] = { type: "start", label: i === 0 ? "起点" : `${i + 1}层` };
    board[base + 17] = i === state.layers - 1 ? { type: "goal" } : { type: "stairs" };
  }
  buildLayerContent(0);
}

function buildLayerContent(layer) {
  const tier = tierOf(layer);
  const isFinal = layer === state.layers - 1;

  const counts = {
    punish: isFinal ? 3 : 4,
    challenge: 3,
    interrogate: isFinal ? 1 : 2,
    minigame: 1,
    sock: 1,
    reward: tier === 0 ? 2 : 1,
    gamble: 1,
    mystery: 1,
    curse: 1,
  };
  if (layer >= 1) counts.reverse = 1;
  if (isFinal) counts.portal = 2;

  if (!settings.challenges.length) delete counts.challenge;
  if (!settings.minigames.length) delete counts.minigame;
  if (!settings.interrogations.length) delete counts.interrogate;
  if (!settings.rewards.length) delete counts.reward;

  let total = Object.values(counts).reduce((s, n) => s + n, 0);
  const fillPool = ["punish"];
  if (counts.challenge) fillPool.push("challenge");
  if (counts.minigame) fillPool.push("minigame");
  while (total < 16) { counts[pick(fillPool)]++; total++; }
  while (total > 16) {
    if (counts.punish > 2) counts.punish--;
    else if (counts.challenge > 2) counts.challenge--;
    else if (counts.interrogate > 1) counts.interrogate--;
    else if (counts.reward > 1) counts.reward--;
    else break;
    total--;
  }
  if (counts.challenge && Math.random() < 0.45 && counts.punish > 2) {
    counts.punish--; counts.challenge++;
  }

  const types = [];
  for (const [type, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) types.push(type);
  }
  const mixed = shuffle(types);

  const base = layer * LAYER_SIZE;
  for (let local = 1; local <= 16; local++) {
    const type = mixed[local - 1];
    const cell = { type };
    if (type === "challenge") cell.tpl = pick(settings.challenges);
    if (type === "interrogate") cell.tpl = pick(settings.interrogations);
    if (type === "sock") cell.tpl = pick(SOCK_EVENTS);
    if (type === "reward") cell.tpl = pick(settings.rewards);
    if (type === "minigame") cell.tpl = pick(settings.minigames);
    board[base + local] = cell;
  }
}

/* ---------------- 游戏状态 ---------------- */
const state = {
  pos: 0,
  busy: false,
  over: false,
  shield: false,
  rerollCards: 0,
  shownLayer: 0,
  layers: 3,
  posture: "",
  lastPosture: "",
  visitedLayers: [0],
  pact: null,
  dexTab: "all",
  unreadLogs: false,
};

/* ---------------- HUD 统一同步 ---------------- */
function buildRelicsHtml() {
  const pills = [];
  if (state.shield) pills.push(`<span class="relic-pill shield">护体免罚</span>`);
  if (state.rerollCards > 0) pills.push(`<span class="relic-pill reroll">重抽卡 ×${state.rerollCards}</span>`);
  if (state.pact) pills.push(`<span class="relic-pill pact" title="${esc(state.pact.desc)}">${esc(state.pact.name)} · ${state.pact.turnsLeft}回合</span>`);
  return pills.join("");
}

function syncHUD() {
  const postureText = state.posture || "每轮随机";
  const pb = $("#posture-badge");
  if (pb) pb.textContent = state.posture ? `上轮 · ${state.posture}` : "姿态 · 每轮随机";
  const sp = $("#side-posture");
  if (sp) sp.textContent = postureText;
  const mp = $("#mobile-posture-val");
  if (mp) mp.textContent = postureText;

  const hp = $("#header-players");
  if (hp) hp.textContent = `${settings.victim} · ${settings.master}`;

  const relicsHtml = buildRelicsHtml();
  const hr = $("#header-relics");
  if (hr) hr.innerHTML = relicsHtml;
  const sr = $("#side-relics");
  if (sr) sr.innerHTML = relicsHtml;
  const mr = $("#mobile-relics");
  if (mr) mr.innerHTML = relicsHtml;

  const pct = GOAL > 0 ? Math.min(100, Math.round((state.pos / GOAL) * 100)) : 0;
  const pt = $("#side-progress-text");
  if (pt) pt.textContent = `${state.pos} / ${GOAL}`;
  const bar = $("#side-progress-bar");
  if (bar) bar.style.width = `${pct}%`;

  updateRollHint();
}

function updateRollHint() {
  const el = $("#roll-hint");
  if (!el) return;
  const left = GOAL - state.pos;
  if (left <= 0) { el.textContent = "已抵终点圣殿"; return; }
  const extras = [];
  if (state.shield) extras.push("护体中");
  if (state.rerollCards > 0) extras.push(`重抽卡×${state.rerollCards}`);
  if (state.pact) extras.push(`${state.pact.name}(${state.pact.turnsLeft})`);
  el.textContent = `距终点还剩 ${left} 格` + (extras.length ? ` · ${extras.join(" · ")}` : "");
}

/* ---------------- 棋盘渲染 ---------------- */
let tokenEl = null;

const RING_COORDS = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [4, 4], [3, 4], [2, 4], [1, 4], [0, 4],
  [0, 3], [0, 2],
];
const CELL_W = 13.8, CELL_H = 16.8, PAD_X = 2.4, PAD_Y = 2.8;
const STEP_X = (100 - PAD_X * 2 - CELL_W) / 5;
const STEP_Y = (100 - PAD_Y * 2 - CELL_H) / 4;

function cellCenterPct(local) {
  if (local === 17) return [50, 50];
  const [c, r] = RING_COORDS[local];
  return [PAD_X + c * STEP_X + CELL_W / 2, PAD_Y + r * STEP_Y + CELL_H / 2];
}

function buildTrackSvg() {
  const pts = [];
  for (let i = 0; i < 17; i++) pts.push(cellCenterPct(i));
  const [x16, y16] = pts[16];
  const [xc, yc] = cellCenterPct(17);
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  d += ` Q ${(x16 + 14).toFixed(2)} ${y16.toFixed(2)} ${xc.toFixed(2)} ${yc.toFixed(2)}`;
  return (
    `<svg class="board-track-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">` +
    `<path class="track-base" d="${d}"/>` +
    `<path class="track-shimmer" d="${d}"/>` +
    `</svg>`
  );
}

function renderTabs() {
  const tabs = $("#layer-tabs");
  tabs.innerHTML = "";
  for (let i = 0; i < state.layers; i++) {
    const tab = document.createElement("div");
    tab.className = "layer-tab";
    tab.dataset.layer = i;
    tab.innerHTML = `<span class="tab-dot"></span><span>${i + 1}F ${TIER_NAMES[tierOf(i)].slice(0, 2)}</span>`;
    tabs.appendChild(tab);
  }
}

function renderLegend(layer) {
  const wrap = $("#board-legend");
  if (!wrap) return;
  const present = new Set();
  for (let local = 0; local < LAYER_SIZE; local++) {
    const cell = board[layer * LAYER_SIZE + local];
    if (cell) present.add(cell.type);
  }
  const order = ["punish", "challenge", "interrogate", "minigame", "gamble", "mystery", "curse", "sock", "reward", "reverse", "portal", "stairs", "goal"];
  wrap.innerHTML = "";
  order.filter((t) => present.has(t)).forEach((type) => {
    const meta = CELL_META[type];
    const item = document.createElement("button");
    item.type = "button";
    item.className = "legend-item";
    item.dataset.type = type;
    item.innerHTML = `<span class="legend-swatch" style="background:${meta.swatch}"></span><span>${meta.label}</span>`;
    item.addEventListener("mouseenter", () => highlightBoardType(type));
    item.addEventListener("mouseleave", () => highlightBoardType(null));
    item.addEventListener("click", () => {
      const active = item.classList.contains("active");
      wrap.querySelectorAll(".legend-item").forEach((b) => b.classList.remove("active"));
      if (active) {
        highlightBoardType(null);
      } else {
        item.classList.add("active");
        highlightBoardType(type);
        setInspector(`${meta.label}格 · ${meta.brief}`);
      }
    });
    wrap.appendChild(item);
  });
}

function highlightBoardType(type) {
  const boardEl = $("#board");
  if (!boardEl) return;
  boardEl.classList.toggle("filter-active", !!type);
  boardEl.querySelectorAll(".cell").forEach((el) => {
    el.classList.toggle("legend-match", !!type && el.classList.contains(`type-${type}`));
  });
}

function setInspector(text) {
  const el = $("#tile-inspector-text");
  if (el) el.textContent = text;
}

function renderBoard(layer) {
  state.shownLayer = layer;
  const tier = tierOf(layer);
  document.body.className = `tier-ambient-${tier}`;

  const boardEl = $("#board");
  boardEl.innerHTML = buildTrackSvg();
  boardEl.className = "board theme-" + tier;

  const deco = document.createElement("div");
  deco.className = "center-deco";
  deco.innerHTML =
    `<span class="deco-chapter">CHAPITRE ${TIER_ROMAN[layer] || layer + 1}</span>` +
    `<span class="deco-name">${layerName(layer)}</span>`;
  boardEl.appendChild(deco);

  for (let local = 0; local < LAYER_SIZE; local++) {
    const pos = layer * LAYER_SIZE + local;
    const cell = board[pos];
    const meta = CELL_META[cell.type];
    const el = document.createElement("div");
    el.className = `cell type-${cell.type}`;
    el.dataset.pos = pos;
    el.innerHTML =
      (local === 17 ? "" : `<span class="cell-num">${String(local + 1).padStart(2, "0")}</span>`) +
      `<span class="cell-icon">${SVG_ICONS[meta.icon] || ""}</span>` +
      `<span class="cell-label">${cell.label || meta.label}</span>`;

    if (local === 17) {
      el.classList.add("center-cell");
      el.style.left = "40%";
      el.style.top = "37.5%";
      el.style.width = "20%";
      el.style.height = "25%";
    } else {
      const [c, r] = RING_COORDS[local];
      el.style.left = PAD_X + c * STEP_X + "%";
      el.style.top = PAD_Y + r * STEP_Y + "%";
      el.style.width = CELL_W + "%";
      el.style.height = CELL_H + "%";
    }

    const inspectText = `${local === 17 ? "中心" : "#" + String(local + 1).padStart(2, "0")} ${cell.label || meta.label}格 · ${meta.brief}`;
    el.addEventListener("mouseenter", () => setInspector(inspectText));
    el.addEventListener("click", () => {
      setInspector(inspectText);
      AudioFX.tick();
    });
    boardEl.appendChild(el);
  }

  tokenEl = document.createElement("div");
  tokenEl.className = "token";
  tokenEl.innerHTML = `<span class="token-aura"></span><span class="token-body">${TOKEN_SVG}</span>`;
  boardEl.appendChild(tokenEl);

  document.querySelectorAll(".layer-tab").forEach((tab) => {
    const idx = Number(tab.dataset.layer);
    tab.classList.toggle("active", idx === layer);
    tab.classList.toggle("visited", idx < layer || state.visitedLayers.includes(idx));
  });
  $("#layer-badge").textContent = layerName(layer);
  renderLegend(layer);

  positionToken(false);
  syncHUD();
}

function positionToken(hop = true) {
  const cellEl = document.querySelector(`.cell[data-pos="${state.pos}"]`);
  document.querySelectorAll(".cell.current").forEach((c) => c.classList.remove("current"));
  if (!cellEl || !tokenEl) { if (tokenEl) tokenEl.style.display = "none"; return; }
  tokenEl.style.display = "";
  cellEl.classList.add("current");
  const local = state.pos % LAYER_SIZE;
  const [cx, cy] = cellCenterPct(local);
  tokenEl.style.left = cx + "%";
  tokenEl.style.top = cy + "%";
  if (hop) {
    tokenEl.classList.remove("hop");
    void tokenEl.offsetWidth;
    tokenEl.classList.add("hop");
  }
}

/* ---------------- 日志 & 移动端抽屉 ---------------- */
function addLog(text, important = false) {
  const log = $("#log");
  const div = document.createElement("div");
  div.className = "log-entry" + (important ? " important" : "");
  div.textContent = text;
  log.prepend(div);
  while (log.children.length > 60) log.lastChild.remove();

  const ticker = $("#ticker-text");
  if (ticker) ticker.textContent = text;

  const panel = $("#log-panel");
  if (panel && !panel.classList.contains("drawer-open")) {
    state.unreadLogs = true;
    const dot = $("#log-dot");
    if (dot) dot.hidden = false;
  }
}

function setLogDrawer(open) {
  const panel = $("#log-panel");
  const backdrop = $("#log-backdrop");
  if (!panel || !backdrop) return;
  panel.classList.toggle("drawer-open", open);
  backdrop.classList.toggle("open", open);
  if (open) {
    state.unreadLogs = false;
    const dot = $("#log-dot");
    if (dot) dot.hidden = true;
  }
}

/* ---------------- 三元联合防冲突抽签引擎（含契约与全局禁区联动） ---------------- */
const overlay = $("#modal-overlay");
const modalEl = $("#modal");

function toolItems(tier, minCruelty = 1, prof = { parts: BODY_PARTS, feet: true }, { fixedPart = "", noSpecialFootTool = false, noElectric = false } = {}) {
  const all = settings.tools.slice();
  if (settings.massager && prof.feet && !noSpecialFootTool) all.push({ ...MASSAGER_TOOL });
  if (settings.spank && prof.feet && !noSpecialFootTool) all.push({ ...SPANK_TOOL });

  const candidateParts = fixedPart ? [fixedPart] : prof.parts;

  let compatible = all.filter((t) => {
    if ((t.spank || t.massager) && !prof.feet) return false;
    if (noElectric && /电动|震动/.test(t.name)) return false;
    const allowed = getToolAllowedParts(t);
    return candidateParts.some((p) => allowed.includes(p));
  });
  if (!compatible.length) compatible = all.slice();

  let pool = compatible.filter((t) => t.cruelty >= minCruelty);
  if (!pool.length) pool = compatible;

  return pool.map((t) => ({
    label: t.name,
    value: t,
    weight: (TOOL_WEIGHTS[tier][t.cruelty] || 1) * (NAME_BIAS[t.name] || 1),
  }));
}

function scaleMinutes(v, mult) {
  const raw = Math.min(30, v * mult);
  if (raw >= 3) return Math.round(raw);
  return Math.max(0.5, Math.round(raw * 2) / 2);
}

function durationItems(tier, mult = 1) {
  const merged = new Map();
  DURATION_WHEELS[tier].forEach((d) => {
    const v = scaleMinutes(d.v, mult);
    merged.set(v, (merged.get(v) || 0) + d.w);
  });
  return [...merged.keys()]
    .sort((a, b) => a - b)
    .map((v) => ({ label: fmtMin(v), value: v, weight: merged.get(v) }));
}

async function spinSmartCombo(tier, { minCruelty = 1, durMult = 1, withPosture = true, reqs = {}, fixedPart = "" } = {}) {
  const effectiveMult = state.pact?.durMult ? durMult * state.pact.durMult : durMult;
  const shared = ProfileStore.loadShared();
  const blocked = Array.isArray(shared.blockedParts) ? shared.blockedParts : [];
  const weak = Array.isArray(shared.weakParts) ? shared.weakParts : [];

  if (fixedPart && blocked.includes(fixedPart)) {
    fixedPart = "";
  }

  let chosenPosture = "";
  let postureDefs = null;
  let profile = { parts: BODY_PARTS.filter((p) => !blocked.includes(p)), feet: true, footFocus: false };
  if (!profile.parts.length) profile.parts = BODY_PARTS.slice();
  profile.feet = profile.parts.includes("脚心") || profile.parts.includes("脚趾缝");

  const adaptHints = [];

  if (withPosture && settings.postures.length) {
    const eligible = filterCompatiblePostures({ ...reqs, fixedPart });
    const nonRepeat = eligible.length > 1 ? eligible.filter((p) => p !== state.lastPosture) : eligible;
    chosenPosture = pick(nonRepeat);
    profile = getPostureProfile(chosenPosture);

    const postureItems = eligible.map((p) => ({ label: p, value: p, weight: 1 }));
    postureDefs = {
      name: "姿势",
      items: postureItems,
      preChosenIndex: eligible.indexOf(chosenPosture),
    };
  }

  const tools = toolItems(tier, minCruelty, profile, {
    fixedPart,
    noSpecialFootTool: !!reqs.noSpecialFootTool,
    noElectric: !!reqs.noElectric,
  });
  const chosenToolIdx = weightedPick(tools, (it) => it.weight || 1);
  const chosenTool = tools[chosenToolIdx].value;

  const toolAllowed = getToolAllowedParts(chosenTool);
  const validPartsForTool = profile.parts.filter((p) => toolAllowed.includes(p));

  let finalPart = "";
  if (fixedPart) {
    finalPart = fixedPart;
  } else if (chosenTool.spank || chosenTool.massager) {
    finalPart = "脚心";
  } else {
    const partPool = validPartsForTool.length ? validPartsForTool : profile.parts;
    const pIdx = weightedPick(partPool, (p) => (weak.includes(p) ? 1.55 : 1));
    finalPart = partPool[pIdx] || partPool[0];
  }

  if (blocked.length) adaptHints.push(`已避开禁区 ${blocked.length} 处`);
  if (chosenPosture) {
    if (profile.footFocus) adaptHints.push(`${chosenPosture}专攻足部`);
    else if (!profile.feet) adaptHints.push("已屏蔽足部及足部器具");
  }
  if (!fixedPart && !chosenTool.spank && !chosenTool.massager && toolAllowed.length < BODY_PARTS.length) {
    adaptHints.push(`${chosenTool.name}仅匹配有效敏感区（${finalPart}）`);
  }

  const durs = durationItems(tier, effectiveMult);
  const defs = [];
  let idxPosture = -1, idxTool = -1, idxDur = -1;

  if (postureDefs) { idxPosture = defs.length; defs.push(postureDefs); }
  if (!fixedPart) {
    const displayParts = profile.parts.includes(finalPart) ? profile.parts : [finalPart, ...profile.parts];
    const partItemsList = displayParts.map((p) => ({ label: p, value: p, weight: 1 }));
    defs.push({
      name: "部位",
      items: partItemsList,
      preChosenIndex: displayParts.indexOf(finalPart),
    });
  }
  idxTool = defs.length;
  defs.push({ name: "器具", items: tools, preChosenIndex: chosenToolIdx });
  idxDur = defs.length;
  defs.push({ name: "时长", items: durs });

  const adaptText = adaptHints.length ? `智能防冲突：${adaptHints.join(" · ")}` : "";

  const res = await spinWheelsMulti(
    defs.length === 4 ? "命运四连抽" : "命运三连抽",
    defs,
    adaptText
  );

  const posture = idxPosture >= 0 ? res[idxPosture].value : "";
  const tool = res[idxTool].value;
  const minutes = res[idxDur].value;
  const spank = !!tool.spank;
  const massager = !!tool.massager;
  const part = (spank || massager) ? "脚心" : finalPart;

  if (posture) {
    state.posture = posture;
    state.lastPosture = posture;
    syncHUD();
  }

  return {
    posture,
    tool,
    part,
    minutes,
    spank,
    massager,
    hits: Math.max(2, Math.round(minutes * SPANK_HITS_PER_MIN)),
  };
}

function drawSummary(draw) {
  return Biomech.drawSummary(draw);
}

function verdictText(draw) {
  return Biomech.verdictText(draw);
}

function fillChallengeDesc(tpl, draw) {
  const desc = typeof tpl === "string" ? tpl : tpl.desc;
  const spankDesc = typeof tpl === "string" ? "" : tpl.spankDesc;
  const massagerDesc = typeof tpl === "string" ? "" : tpl.massagerDesc;
  const spankPhrase = `<b>打脚心 ${draw.hits} 下</b>`;
  const massagerPhrase = `<b>脚心固定开启按摩仪 ${fmtMin(draw.minutes)}</b>`;

  if (draw.spank) {
    if (spankDesc) {
      return spankDesc
        .replaceAll("{spank}", spankPhrase)
        .replaceAll("{hits}", `<b>${draw.hits}</b>`)
        .replaceAll("{dur}", `<b>${draw.hits} 下</b>`);
    }
    return desc
      .replace(/\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)/g, "<b>打脚心</b>")
      .replaceAll("{spank}", spankPhrase)
      .replaceAll("{tool}", "<b>巴掌</b>")
      .replaceAll("{part}", "<b>脚心</b>")
      .replaceAll("{hits}", `<b>${draw.hits}</b>`)
      .replaceAll("{dur}", `<b>${draw.hits} 下</b>`);
  }
  if (draw.massager) {
    if (massagerDesc) {
      return massagerDesc
        .replaceAll("{massager}", massagerPhrase)
        .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`);
    }
    return desc
      .replace(/被\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)\{dur\}/g, massagerPhrase)
      .replace(/\{tool\}(狂?挠)(\{part\}|脚心|腋窝|肚子)/g, "<b>脚心固定按摩仪震动</b>")
      .replaceAll("{tool}", "<b>脚心按摩仪</b>")
      .replaceAll("{part}", "<b>脚心</b>")
      .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`);
  }
  return desc
    .replaceAll("{tool}", `<b>${esc(draw.tool.name)}</b>`)
    .replaceAll("{part}", `<b>${esc(draw.part)}</b>`)
    .replaceAll("{dur}", `<b>${fmtMin(draw.minutes)}</b>`)
    .replaceAll("{spank}", `<b>${esc(draw.tool.name)}</b> 挠 <b>${esc(draw.part)}</b> ${fmtMin(draw.minutes)}`)
    .replaceAll("{massager}", massagerPhrase)
    .replaceAll("{hits}", `<b>${fmtMin(draw.minutes)}</b>`);
}

function pactVerdictNote() {
  if (!state.pact) return "";
  return `<br>⏳ 契约生效中【${esc(state.pact.name)}】：${esc(state.pact.desc)}`;
}

async function offerReroll(verdictHtml, goText) {
  const buttons = [];
  if (state.rerollCards > 0) {
    buttons.push({
      text: `使用重抽卡（剩 ${state.rerollCards} 张）`,
      cls: "btn-warn", value: "reroll",
    });
  }
  buttons.push({ text: goText, cls: "btn-danger", value: "go" });
  return showModal(verdictHtml, buttons);
}

function runPunishment(draw, { title, canEarlyFinish = false }) {
  const posTag = draw.posture ? `【${esc(draw.posture)}】 · ` : "";
  if (draw.spank) {
    return runCounter({
      title,
      desc: `${posTag}打脚心 × <b>${draw.hits}</b> 下`,
      count: draw.hits,
    });
  }
  if (draw.massager) {
    return runTimer({
      icon: "massager",
      title,
      desc: `${posTag}<b>脚心固定按摩仪</b>持续震动`,
      minutes: draw.minutes,
      failAddsMinutes: canEarlyFinish ? 0 : 3,
      canEarlyFinish,
    });
  }
  return runTimer({
    icon: "chrono",
    title,
    desc: `${posTag}<b>${esc(draw.tool.name)}</b> × <b>${esc(draw.part)}</b>`,
    minutes: draw.minutes,
    failAddsMinutes: canEarlyFinish ? 0 : 3,
    canEarlyFinish,
  });
}

/* ---------------- 各类格子事件流 ---------------- */
const TAGS = {
  punish: ["惩罚格", "tag-punish"],
  challenge: ["挑战格", "tag-challenge"],
  interrogate: ["拷问格", "tag-interrogate"],
  reward: ["奖励格", "tag-reward"],
  reverse: ["反杀格", "tag-reverse"],
  minigame: ["游戏格", "tag-challenge"],
  gamble: ["赌徒格", "tag-gamble"],
  mystery: ["密卡格", "tag-mystery"],
  curse: ["契约格", "tag-curse"],
};

async function punishFlow({ tier, minCruelty = 1, durMult = 1, prefix = "", victim, master, withPosture = true }) {
  victim = victim || settings.victim;
  master = master || settings.master;

  await showAutoModal(
    cardHTML({
      icon: "punish", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: prefix || "惩罚降临",
      desc: withPosture
        ? `${esc(victim)}：姿势、部位、器具、时长四连抽即将启幕…`
        : `${esc(victim)}：部位、器具、时长三连抽即将启幕…`,
      sub: withPosture ? "系统将按抽中姿势自动屏蔽物理不可触及部位与全局禁区。" : "",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { minCruelty, durMult, withPosture });

  while (true) {
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "punish",
      tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: "最终裁决",
      desc: (draw.posture ? `${esc(victim)} 采用【<b>${esc(draw.posture)}</b>】姿态，<br>` : `${esc(victim)} `) +
        `由 ${esc(master)} 执刑：` + verdictText(draw),
      sub: (draw.spank
        ? `中途躲脚可加罚 ${SPANK_FAIL_ADD_HITS} 下。`
        : "中途撑不住可喊停休整，但须加时 3 分钟后继续。") + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, draw.spank ? "开始计数行刑" : "开始倒计时行刑");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${victim} 消耗一张重抽卡，重新裁决！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { minCruelty, durMult, withPosture });
  }

  const { result, failCount } = await runPunishment(draw, { title: "行刑进行中" });
  if (result === "surrender") { await doSurrender(); return "surrender"; }

  const extraNote = draw.spank
    ? `（累计加罚 ${failCount * SPANK_FAIL_ADD_HITS} 下）`
    : `（累计加时 ${failCount * 3} 分钟）`;
  await showModal(
    cardHTML({
      icon: "trophy", title: "刑满释怀",
      desc: failCount > 0
        ? `虽中途暂歇了 ${failCount} 次${extraNote}，但 ${esc(victim)} 终究坚持了下来。`
        : `${esc(victim)} 全程未曾喊停，意志惊人！`,
    }),
    [{ text: "继续征途", value: 1 }]
  );
  addLog(
    `${victim} 完成惩罚：${drawSummary(draw)}` +
    (failCount ? `（${draw.spank ? "加罚" : "喊停"}${failCount}次）` : "")
  );
  return "done";
}

async function handlePunish(cell, tier) {
  if (state.shield) {
    state.shield = false;
    syncHUD();
    AudioFX.magic();
    await showModal(
      cardHTML({
        icon: "shield", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: "免罚护体生效",
        desc: "本次惩罚已被护体卡完美化解，安然通行。",
      }),
      [{ text: "从容前行", value: 1 }]
    );
    addLog("免罚护体卡抵消了一次惩罚！", true);
    return;
  }
  AudioFX.danger();
  document.body.classList.add("shake");
  setTimeout(() => document.body.classList.remove("shake"), 480);
  await punishFlow({ tier });
}

async function handleChallenge(cell, tier) {
  const tpl = cell.tpl;
  const reqs = {
    requireFeet: !!tpl.requireFeet,
    requireUpright: !!tpl.requireUpright,
    requireHandsFree: !!tpl.requireHandsFree,
    requireEyesFree: !!tpl.requireEyesFree,
    requireEarsFree: !!tpl.requireEarsFree,
    requireFaceUp: !!tpl.requireFaceUp,
    noElectric: !!tpl.noElectric,
    fixedPart: tpl.fixedPart || "",
  };

  await showAutoModal(
    cardHTML({
      icon: "challenge", tag: TAGS.challenge[0], tagCls: TAGS.challenge[1],
      title: tpl.name,
      desc: "即将随机匹配兼容姿态、部位、器具与时长…",
      sub: "挑战成功安全通行；失败将触发升级惩罚。",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs, fixedPart: reqs.fixedPart });

  while (true) {
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "challenge",
      tag: TAGS.challenge[0], tagCls: TAGS.challenge[1],
      title: tpl.name,
      desc: (draw.posture ? `姿态要求：【<b>${esc(draw.posture)}</b>】<br>` : "") + fillChallengeDesc(tpl, draw),
      sub: "结束后由双方共同裁定挑战是否成功。" + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, "开始挑战");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${settings.victim} 消耗一张重抽卡，重抽挑战组合！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs, fixedPart: reqs.fixedPart });
  }

  const { result } = await runPunishment(draw, {
    title: `挑战中：${esc(tpl.name)}`,
    canEarlyFinish: true,
  });
  if (result === "surrender") { await doSurrender(); return; }

  const success = await showModal(
    cardHTML({
      icon: "scale", title: "裁决时刻",
      desc: `请 ${esc(settings.master)} 裁定：${esc(settings.victim)} 是否完成了「${esc(tpl.name)}」？`,
    }),
    [
      { text: "挑战成功", cls: "btn-success", value: true },
      { text: "挑战失败", cls: "btn-danger", value: false },
    ]
  );

  if (success) {
    AudioFX.success();
    addLog(`${settings.victim} 在【${draw.posture || "自由"}】下挑战「${tpl.name}」成功！`, true);
    await showModal(
      cardHTML({
        icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: "挑战告捷",
        desc: settings.chalReward ? esc(settings.chalReward) : "定力过人，安全通过本格。",
      }),
      [{ text: "继续前行", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`${settings.victim} 挑战「${tpl.name}」落败！`, true);
    if (settings.chalFail) {
      await showModal(
        cardHTML({
          icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
          title: "挑战落败",
          desc: esc(settings.chalFail),
          sub: "执行完毕后继续征途。",
        }),
        [{ text: "领受惩罚", cls: "btn-danger", value: 1 }]
      );
    } else {
      await showModal(
        cardHTML({
          icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
          title: "挑战落败",
          desc: "失利的代价：即刻触发<b>升级惩罚</b>（器具至少「残忍」级，时长 × 1.5）！",
        }),
        [{ text: "接受升级惩罚", cls: "btn-danger", value: 1 }]
      );
      await punishFlow({ tier, minCruelty: 2, durMult: 1.5, prefix: "挑战失败 · 加倍惩罚" });
    }
  }
}

async function handleInterrogate(cell, tier) {
  const resist = await showModal(
    cardHTML({
      icon: "interrogate", tag: TAGS.interrogate[0], tagCls: TAGS.interrogate[1],
      title: "密室拷问",
      desc: esc(cell.tpl),
      sub: "如实照做即可安然过关；若选择硬挺到底，将接受四连抽上刑拷问，扛过全程同样算赢。",
    }),
    [
      { text: "如实照做（过关）", cls: "btn-success", value: false },
      { text: "硬挺到底（受刑）", cls: "btn-danger", value: true },
    ]
  );

  if (!resist) {
    addLog(`${settings.victim} 在拷问面前选择了如实照做。`);
    await showModal(
      cardHTML({ icon: "interrogate", title: "如实招来", desc: "甚是坦诚，照做完毕即可安全通行。" }),
      [{ text: "继续前行", value: 1 }]
    );
    return;
  }

  addLog(`${settings.victim} 选择硬挺到底，接受上刑拷问！`, true);
  await showModal(
    cardHTML({
      icon: "punish", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
      title: "硬骨头考验",
      desc: "那就用器具撬开你的防线。扛过整段刑罚即算过关，中途亦可招供休战。",
    }),
    [{ text: "上刑开始", cls: "btn-danger", value: 1 }]
  );
  const r = await punishFlow({ tier, prefix: "拷问上刑" });
  if (r !== "surrender") {
    await showModal(
      cardHTML({ icon: "trophy", title: "守口如瓶", desc: "居然硬生生扛过了整段拷问，令人钦佩。" }),
      [{ text: "继续前行", value: 1 }]
    );
  }
}

async function handleMinigame(cell, tier) {
  const tpl = cell.tpl;
  const desc = tpl.desc
    .replaceAll("{master}", `<b>${esc(settings.master)}</b>`)
    .replaceAll("{victim}", `<b>${esc(settings.victim)}</b>`);
  const reqs = {
    requireFeet: !!tpl.requireFeet,
    requireEyesFree: !!tpl.requireEyesFree,
    requireEarsFree: !!tpl.requireEarsFree,
    requireFaceUp: !!tpl.requireFaceUp,
    noSpecialFootTool: !!tpl.noSpecialFootTool,
  };

  await showAutoModal(
    cardHTML({
      icon: "minigame", tag: TAGS.minigame[0], tagCls: TAGS.minigame[1],
      title: tpl.name,
      desc: "即将智能匹配兼容姿态与全程「干扰」组合…",
      sub: "边承干扰边作答，胜则过关！",
    }),
    1700
  );

  let draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs });

  while (true) {
    const interference = draw.spank
      ? `全程干扰：<b>打脚心 ${draw.hits} 下</b>，边受罚边作答！`
      : draw.massager
        ? `全程干扰：<b>脚心固定开启按摩仪 ${fmtMin(draw.minutes)}</b>，边震动边博弈！`
        : `全程干扰：以 <b>${esc(draw.tool.name)}</b> 挠 <b>${esc(draw.part)}</b>（共 <b>${fmtMin(draw.minutes)}</b>），边被挠边博弈！`;
    const verdict = cardHTML({
      icon: draw.spank ? "spank" : draw.massager ? "massager" : "minigame",
      tag: TAGS.minigame[0], tagCls: TAGS.minigame[1],
      title: tpl.name,
      desc: `${desc}<br><br>` + (draw.posture ? `姿态：【<b>${esc(draw.posture)}</b>】<br>` : "") + interference,
      sub: "获胜即安全通过；落败则须接受一次完整的四连抽惩罚。" + pactVerdictNote(),
    });
    const choice = await offerReroll(verdict, "开始博弈");
    if (choice !== "reroll") break;
    state.rerollCards--;
    syncHUD();
    addLog(`${settings.victim} 消耗一张重抽卡，重抽游戏干扰！`, true);
    AudioFX.magic();
    draw = await spinSmartCombo(tier, { durMult: 0.6, withPosture: true, reqs });
  }

  const { result } = await runPunishment(draw, {
    title: `博弈中：${esc(tpl.name)}`,
    canEarlyFinish: true,
  });
  if (result === "surrender") { await doSurrender(); return; }

  const win = await showModal(
    cardHTML({
      icon: "scale", title: "胜负裁定",
      desc: `请 ${esc(settings.master)} 裁定：${esc(settings.victim)} 在「${esc(tpl.name)}」中是否获胜？`,
    }),
    [
      { text: "获胜过关", cls: "btn-success", value: true },
      { text: "遗憾落败", cls: "btn-danger", value: false },
    ]
  );

  if (win) {
    AudioFX.success();
    addLog(`${settings.victim} 顶着「${drawSummary(draw)}」干扰赢下了「${tpl.name}」！`, true);
    await showModal(
      cardHTML({ icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1], title: "旗开得胜", desc: "博弈获胜，从容通过本格。" }),
      [{ text: "继续前行", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`${settings.victim} 在「${tpl.name}」中落败，触发惩罚！`, true);
    await punishFlow({ tier, prefix: "博弈落败惩罚" });
  }
}

async function handleGamble(tier) {
  const gamble = await showModal(
    cardHTML({
      icon: "gamble", tag: TAGS.gamble[0], tagCls: TAGS.gamble[1],
      title: "赌徒博弈 · 敢不敢赌？",
      desc: `你有两种选择：<br><b>稳妥派</b>：直接接受一次轻量温和惩罚（时长 × 0.6）。<br><b>豪赌派</b>：掷一枚幸运骰——<b>4~6 点</b>直接免罚并白嫖一张<b>重抽卡</b>；<b>1~3 点</b>触发残忍加倍惩罚（时长 × 1.5）！`,
    }),
    [
      { text: "掷骰豪赌一把", cls: "btn-gold", value: true },
      { text: "稳妥接受小罚", cls: "btn-outline", value: false },
    ]
  );

  if (!gamble) {
    addLog(`${settings.victim} 在赌徒格选择了稳妥小罚。`);
    await punishFlow({ tier, durMult: 0.6, prefix: "赌徒格 · 稳妥轻刑" });
    return;
  }

  AudioFX.diceRattle();
  await sleep(550);
  const roll = 1 + rand(6);
  AudioFX.diceLand();

  if (roll >= 4) {
    state.rerollCards++;
    syncHUD();
    AudioFX.success();
    addLog(`豪赌大胜！掷出 ${roll} 点，免罚并赢得 1 张重抽卡！`, true);
    await showModal(
      cardHTML({
        icon: "trophy", tag: TAGS.reward[0], tagCls: TAGS.reward[1],
        title: `掷出 ${roll} 点 · 豪赌大胜！`,
        desc: `运势如虹！不仅免受任何惩罚，还额外收获 <b>重抽卡 ×1</b>！`,
      }),
      [{ text: "收下筹码", cls: "btn-success", value: 1 }]
    );
  } else {
    AudioFX.fail();
    addLog(`豪赌失手！仅掷出 ${roll} 点，触发加倍惩罚！`, true);
    await showModal(
      cardHTML({
        icon: "warn", tag: TAGS.punish[0], tagCls: TAGS.punish[1],
        title: `掷出 ${roll} 点 · 愿赌服输`,
        desc: "运气差了一点点… 即刻触发<b>加倍升级惩罚</b>（残忍器具起、时长 × 1.5）！",
      }),
      [{ text: "愿赌服输", cls: "btn-danger", value: 1 }]
    );
    await punishFlow({ tier, minCruelty: 2, durMult: 1.5, prefix: "豪赌落败 · 加倍惩罚" });
  }
}

async function handleMystery(tier) {
  const outcomes = shuffle([
    { kind: "move",   good: true,  ico: "stairs", title: "顺风跃进", sub: "直接前进 3 格" },
    { kind: "shield", good: true,  ico: "shield", title: "免罚金盾", sub: "获得护体卡 ×1" },
    { kind: "reroll", good: true,  ico: "dice",   title: "重抽密令", sub: "获得重抽卡 ×1" },
    { kind: "light",  good: false, ico: "punish", title: "轻羽微刑", sub: "轻量惩罚 (×0.5)" },
    { kind: "heavy",  good: false, ico: "warn",   title: "加码裁决", sub: "残忍惩罚 (×1.25)" },
    { kind: "pact",   good: true,  ico: "curse",  title: "秘境契约", sub: "签订随机3回合契约" },
  ]).slice(0, 3);

  const chosenOutcome = await new Promise((resolve) => {
    modalEl.classList.remove("wide", "dex-modal");
    const romans = ["I", "II", "III"];
    modalEl.innerHTML =
      renderEmblem("mystery") +
      `<span class="modal-tag ${TAGS.mystery[1]}">${TAGS.mystery[0]}</span>` +
      `<h2>命运三选一</h2>` +
      `<p class="modal-sub">轻触任意一张鎏金密卡，揭晓本轮未知命运…</p>` +
      `<div class="tarot-grid">` +
      outcomes.map((o, idx) =>
        `<button type="button" class="tarot-card" data-card="${idx}">` +
        `<div class="tarot-inner">` +
        `<div class="tarot-face tarot-back"><span class="tarot-roman">${romans[idx]}</span><span class="tarot-hint">轻触启封</span></div>` +
        `<div class="tarot-face tarot-front ${o.good ? "good" : "bad"}">` +
        `<span class="tarot-front-ico">${SVG_ICONS[o.ico] || ""}</span>` +
        `<span class="tarot-front-title">${o.title}</span>` +
        `<span class="tarot-front-sub">${o.sub}</span>` +
        `</div></div></button>`
      ).join("") +
      `</div>`;
    overlay.classList.add("active");

    let picked = false;
    const cards = modalEl.querySelectorAll(".tarot-card");
    cards.forEach((btn, idx) => {
      btn.onclick = () => {
        if (picked) return;
        picked = true;
        AudioFX.magic();
        btn.classList.add("flipped");
        cards.forEach((c, j) => {
          c.disabled = true;
          if (j !== idx) c.classList.add("dimmed");
        });
        setTimeout(() => {
          cards.forEach((c, j) => { if (j !== idx) c.classList.add("flipped"); });
        }, 550);
        setTimeout(() => {
          closeModal();
          resolve(outcomes[idx]);
        }, 1650);
      };
    });
  });

  if (chosenOutcome.kind === "shield") {
    state.shield = true;
    syncHUD();
    addLog("密卡翻出「免罚金盾」，获得护体卡！", true);
  } else if (chosenOutcome.kind === "reroll") {
    state.rerollCards++;
    syncHUD();
    addLog("密卡翻出「重抽密令」，获得重抽卡 ×1！", true);
  } else if (chosenOutcome.kind === "move") {
    addLog("密卡翻出「顺风跃进」，前进 3 格！", true);
    if (layerOf(state.pos) === state.layers - 1 && state.pos + 3 > GOAL) {
      addLog("额外前进会越过终点，原地不动。");
    } else {
      const entered = await moveSteps(3);
      if (!entered) await dispatchCell();
    }
  } else if (chosenOutcome.kind === "pact") {
    await handleCurse();
  } else if (chosenOutcome.kind === "light") {
    addLog("密卡翻出「轻羽微刑」，触发轻量惩罚！", true);
    await punishFlow({ tier, durMult: 0.5, prefix: "密卡 · 轻羽微刑" });
  } else if (chosenOutcome.kind === "heavy") {
    addLog("密卡翻出「加码裁决」，触发残忍惩罚！", true);
    await punishFlow({ tier, minCruelty: 2, durMult: 1.25, prefix: "密卡 · 加码裁决" });
  }
}

async function handleCurse() {
  const pool = state.pact ? COUPLE_PACTS.filter((p) => p.id !== state.pact.id) : COUPLE_PACTS;
  const pact = { ...pick(pool), turnsLeft: 3 };
  state.pact = pact;
  syncHUD();
  AudioFX.magic();
  await showModal(
    cardHTML({
      icon: "curse", tag: TAGS.curse[0], tagCls: TAGS.curse[1],
      title: `契约成立 · ${pact.name}`,
      desc: esc(pact.desc),
      sub: "本契约将持续生效 3 个回合，右上状态栏可随时查看剩余回合。",
    }),
    [{ text: "签下契约", cls: "btn-gold", value: 1 }]
  );
  addLog(`签订 3 回合契约【${pact.name}】：${pact.desc}`, true);
}

async function handleSock(cell) {
  await showModal(
    cardHTML({ icon: "sock", title: "足底事件", desc: esc(cell.tpl) }),
    [{ text: "照做继续", value: 1 }]
  );
  addLog(`袜子事件：${cell.tpl.replace(/^🧦\s*/, "")}`);
}

async function handleReward(cell) {
  AudioFX.magic();
  await showModal(
    cardHTML({
      icon: cell.tpl.shield ? "shield" : cell.tpl.reroll ? "dice" : "reward",
      tag: TAGS.reward[0], tagCls: TAGS.reward[1],
      title: "秘境馈赠",
      desc: esc(cell.tpl.text),
    }),
    [{ text: "欣然收下", cls: "btn-success", value: 1 }]
  );
  addLog(`秘境馈赠：${cell.tpl.text}`, true);
  if (cell.tpl.shield) state.shield = true;
  if (cell.tpl.reroll) state.rerollCards++;
  syncHUD();
  if (cell.tpl.move) {
    if (layerOf(state.pos) === state.layers - 1 && state.pos + cell.tpl.move > GOAL) {
      addLog("额外前进会越过终点，原地不动。");
    } else {
      const entered = await moveSteps(cell.tpl.move);
      if (!entered) await dispatchCell();
    }
  }
}

async function handleReverse(cell, tier) {
  AudioFX.fanfare();
  await showModal(
    cardHTML({
      icon: "reverse", tag: TAGS.reverse[0], tagCls: TAGS.reverse[1],
      title: "攻守逆转",
      desc: `极为罕见的反杀格！<b>${esc(settings.victim)}</b> 反客为主，<br>现在轮到 <b>${esc(settings.master)}</b> 接受制裁。`,
      sub: "先掷骰决定反杀轮次…",
    }),
    [{ text: "掷骰定次", value: 1 }]
  );

  const roll = 1 + rand(6);
  const times = roll <= 2 ? 1 : roll <= 4 ? 2 : 3;
  AudioFX.diceLand();
  await showModal(
    cardHTML({
      icon: "dice", tag: TAGS.reverse[0], tagCls: TAGS.reverse[1],
      title: `掷出 ${roll} 点`,
      desc: `反杀 <b>${times}</b> 轮！${esc(settings.master)}，请就位受刑。`,
    }),
    [{ text: "开始反杀", cls: "btn-danger", value: 1 }]
  );
  addLog(`反杀发动！${settings.master} 将接受 ${times} 轮制裁！`, true);

  for (let i = 0; i < times; i++) {
    const r = await punishFlow({
      tier,
      prefix: `反杀 · 第 ${i + 1}/${times} 轮`,
      victim: settings.master,
      master: settings.victim,
      withPosture: true,
    });
    if (r === "surrender") return;
  }
  await showModal(
    cardHTML({ icon: "trophy", title: "大仇得报", desc: "反杀回合圆满落幕，继续接下来的征途。" }),
    [{ text: "继续", value: 1 }]
  );
}

async function handlePortal() {
  AudioFX.danger();
  document.body.classList.add("shake");
  setTimeout(() => document.body.classList.remove("shake"), 480);
  await showModal(
    cardHTML({
      icon: "portal", tag: "传送门", tagCls: "tag-danger",
      title: "星盘坠落",
      desc: "脚下石砖骤然坍陷，你坠回了<b>上一层</b>的同一坐标…",
      sub: "重新整装再攀巅峰吧！",
    }),
    [{ text: "重新攀登", cls: "btn-danger", value: 1 }]
  );
  state.pos -= LAYER_SIZE;
  const backLayer = layerOf(state.pos);
  addLog(`踩中传送门，坠回第 ${backLayer + 1} 层`, true);
  renderBoard(backLayer);
  await sleep(300);
}

async function doSurrender() {
  state.over = true;
  await showSurrender({
    victim: settings.victim,
    ultimate: settings.ultimate,
    replayText: "开启新的一局",
    lobbyHref: "../../index.html",
  });
}

async function doWin() {
  state.over = true;
  const rewardText = (settings.winReward || "").trim() || DEFAULT_WIN_REWARD;
  await showVictory({
    title: "登顶秘境之巅",
    desc: `<b>${esc(settings.victim)}</b> 穿越全部 ${state.layers} 重秘境，精准落临终点王冠！`,
    winReward: rewardText,
    replayText: "再赴一局",
    lobbyHref: "../../index.html",
  });
}

/* ---------------- 典藏图鉴（分类筛选 + 实时增删） ---------------- */
const DEX_CELLS = [
  ["start", "起点 / 层起点", "每层的出发格，安全无事件。"],
  ["punish", "惩罚格", "姿势、部位、器具、时长四座轮盘同步裁决，系统自动过滤姿势下不可触及的部位与足部器具。中途喊停 = 加时 3 分钟。"],
  ["challenge", "挑战格", "32 种趣味挑战，自动筛选动作兼容的姿势与干扰。成则安全通过；败则默认触发升级惩罚（器具至少残忍级、时长 × 1.5）。"],
  ["interrogate", "拷问格", "24 条甜虐拷问。如实照做即可过关；硬挺到底则接受四连抽上刑拷问，扛过全程算赢。"],
  ["minigame", "游戏格", "15 种双人互动博弈，智能适配兼容姿态后在干扰下迎战。胜则过关，败则接受完整四连抽惩罚。"],
  ["gamble", "赌徒格", "可稳妥接受轻量小罚，或掷骰赌命：掷出 4~6 免罚并赢取 1 张重抽卡；掷出 1~3 触发加倍升级惩罚。"],
  ["mystery", "密卡格", "三张鎏金盲盒密卡现场 3 选 1 翻牌，藏有前进 3 格、免罚金盾、重抽卡、轻刑、加码裁决或契约。"],
  ["curse", "契约格", "签订持续 3 回合的情侣趣味契约（禁语 / 爱称 / 喵语 / 极慢变奏 / 清凉变奏 / 命运减负）。"],
  ["sock", "袜子格", "穿脱袜子小事件，左右接下来足底的防御力。"],
  ["reward", "奖励格", "休息、饮品、前进 2 格、免罚护体卡、重抽卡与甜蜜共生对决。"],
  ["reverse", "反杀格", "自第二层起现身！被惩罚者反客为主，掷骰决定 1~3 轮反击协助者。"],
  ["portal", "传送门", "仅末层出现。踩中坠回上一层同位。"],
  ["stairs", "层间入口", "位于棋盘中心圣殿。触达即自动登上下一层（不会走过头）。"],
  ["goal", "终点", "仅末层出现，必须恰好踩中；走过头原地不动。"],
];

function dexReplace(s) {
  return esc(s)
    .replaceAll("{tool}", "〔轮盘器具〕")
    .replaceAll("{part}", "〔轮盘部位〕")
    .replaceAll("{dur}", "〔轮盘时长〕")
    .replaceAll("{master}", "协助者")
    .replaceAll("{victim}", "被惩罚者");
}

function dexEditableItem(kind, i, innerHtml) {
  return (
    `<div class="dex-item editable">` +
    `<span class="dex-body">${innerHtml}</span>` +
    `<button type="button" class="dex-del" data-del="${kind}" data-i="${i}" title="删除">✕</button>` +
    `</div>`
  );
}

function buildDexHtml() {
  const cur = state.dexTab || "all";
  const show = (sec) => cur === "all" || cur === sec;

  const tabDefs = [
    ["all", "全部"],
    ["cells", "棋格与姿态"],
    ["challenges", `挑战库 (${settings.challenges.length})`],
    ["minigames", `游戏格 (${settings.minigames.length})`],
    ["interrogations", `拷问库 (${settings.interrogations.length})`],
    ["rewards", `奖励库 (${settings.rewards.length})`],
    ["rules", "防冲突与机制"],
  ];

  const tabsHtml =
    `<div class="dex-tabs">` +
    tabDefs.map(([k, label]) =>
      `<button type="button" class="dex-tab${cur === k ? " active" : ""}" data-dex-tab="${k}">${label}</button>`
    ).join("") +
    `</div>`;

  const cellRows = DEX_CELLS.map(([type, name, desc]) =>
    `<div class="dex-item dex-cell"><span class="dex-ico">${SVG_ICONS[CELL_META[type].icon] || ""}</span><span><b>${name}</b>：${desc}</span></div>`
  ).join("");

  const postureRows = `<div class="dex-item">${settings.postures.map(esc).join(" ｜ ") || "（空）"}</div>`;
  const partRows = `<div class="dex-item">${BODY_PARTS.map(esc).join(" ｜ ")}</div>`;
  const pactRows = COUPLE_PACTS.map((p) => `<div class="dex-item"><b>${esc(p.name)}</b>：${esc(p.desc)}</div>`).join("");

  const chalRows = settings.challenges.length
    ? settings.challenges.map((c, i) => dexEditableItem("challenges", i, `<b>${esc(c.name)}</b>：${dexReplace(c.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现挑战格）</div>`;

  const gameRows = settings.minigames.length
    ? settings.minigames.map((g, i) => dexEditableItem("minigames", i, `<b>${esc(g.name)}</b>：${dexReplace(g.desc)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现游戏格）</div>`;

  const interRows = settings.interrogations.length
    ? settings.interrogations.map((t, i) => dexEditableItem("interrogations", i, esc(t))).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现拷问格）</div>`;

  const rewardRows = settings.rewards.length
    ? settings.rewards.map((r, i) => dexEditableItem("rewards", i, `${r.icon || "🎁"} ${esc(r.text)}`)).join("")
    : `<div class="dex-item">（已清空，棋盘上不会再出现奖励格）</div>`;

  const sockRows = SOCK_EVENTS.map((t) => `<div class="dex-item">${esc(t)}</div>`).join("");

  return (
    renderEmblem("dex") +
    `<h2>典藏图鉴</h2>` +
    `<p class="modal-sub">带 ✕ 的条目可即时删除，也可在对应分类底部新增专属玩法，所有修改自动保存并同步全局名帖。</p>` +
    tabsHtml +
    `<div class="dex">` +

    `<div class="dex-section"${show("cells") ? "" : " hidden"}>` +
    `<h3>棋格总览</h3>${cellRows}` +
    `<h3>姿态典库 <span class="dex-hint">共 ${settings.postures.length} 种，每轮随机抽取并自动防冲突</span></h3>${postureRows}` +
    `<h3>部位典库 <span class="dex-hint">按当前姿势与全局禁区自动筛选可达部位</span></h3>${partRows}` +
    `<h3>契约词条库 <span class="dex-hint">踩中契约格抽取，持续 3 回合</span></h3>${pactRows}` +
    `<h3>袜子事件</h3>${sockRows}` +
    `</div>` +

    `<div class="dex-section"${show("challenges") ? "" : " hidden"}>` +
    `<h3>挑战库 <span class="dex-hint">支持 {tool} {part} {dur}，抽中打脚心/按摩仪自动改写</span></h3>` +
    `${chalRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-chal-name" placeholder="挑战名称" maxlength="16">` +
    `<input id="dex-chal-desc" placeholder="规则说明，例：被{tool}挠{part}{dur}不许笑" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="challenges">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("minigames") ? "" : " hidden"}>` +
    `<h3>游戏格玩法 <span class="dex-hint">支持 {master} {victim}，全程附带干扰</span></h3>` +
    `${gameRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-game-name" placeholder="游戏名称" maxlength="16">` +
    `<input id="dex-game-desc" placeholder="玩法说明，赢过关、输受罚" maxlength="120">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="minigames">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("interrogations") ? "" : " hidden"}>` +
    `<h3>拷问库</h3>` +
    `${interRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-inter-text" placeholder="新的拷问内容" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="interrogations">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("rewards") ? "" : " hidden"}>` +
    `<h3>奖励库</h3>` +
    `${rewardRows}` +
    `<div class="dex-add-row">` +
    `<input id="dex-reward-text" placeholder="新的奖励内容" maxlength="80">` +
    `<button type="button" class="btn btn-outline btn-small" data-add="rewards">添加</button>` +
    `</div></div>` +

    `<div class="dex-section"${show("rules") ? "" : " hidden"}>` +
    `<h3>三元防冲突与难度规则</h3>` +
    `<div class="dex-item"><b>姿势专攻与盲区过滤</b>：足枷 / 丝带并踝 / 翘腿搭脚专攻脚心与脚趾缝；俯卧跷脚 / 仰卧倒挂专攻足部与膝盖窝；贴墙举手 / 靠墙半蹲 / 站立双手吊起 / 盘腿合十 / 反坐椅背 / 背手端坐绝不抽足部与足部器具；趴卧绝不抽肚子；平躺/贴墙/跪坐/反坐绝不抽膝盖窝。</div>` +
    `<div class="dex-item"><b>器具 × 部位体感适配</b>：气垫梳、撸猫手套、脚心按摩仪、打脚心仅在露脚姿势下出现并精准锁定「脚心」；电动牙刷自动避开易缠发不适的「脖子和耳后」及「全身游走」；手指、羽毛、毛刷全部位通用。</div>` +
    `<div class="dex-item"><b>动作姿态联动</b>：端水大师、叠硬币、手机打字、灵魂画手、一笔画直线、蝴蝶结等精细操作自动匹配直立且双手自由的姿势；蒙眼屏蔽读屏与对视；戴耳机屏蔽听题问答。</div>` +
    `<div class="dex-item"><b>脚心按摩仪 / 打脚心</b>：抽中「脚心按摩仪」固定在脚心持续震动轮盘时长；抽中「打脚心」改为计数行刑（下数 = 分钟 × 2，躲脚加罚 ${SPANK_FAIL_ADD_HITS} 下）。</div>` +
    `<div class="dex-item"><b>难度梯度</b>：3~7 层自由可选，分温柔（1~5分）、残忍（3~12分）、地狱（5~30分）三档递进。</div>` +
    `</div></div>`
  );
}

function bindDexEditors() {
  modalEl.querySelectorAll("[data-dex-tab]").forEach((btn) => {
    btn.onclick = () => {
      state.dexTab = btn.dataset.dexTab;
      AudioFX.tick();
      fillDex();
    };
  });
  modalEl.querySelectorAll("[data-del]").forEach((btn) => {
    btn.onclick = () => {
      const kind = btn.dataset.del;
      const i = Number(btn.dataset.i);
      if (!Array.isArray(settings[kind])) return;
      settings[kind].splice(i, 1);
      saveSettings();
      AudioFX.tick();
      fillDex();
    };
  });
  modalEl.querySelectorAll("[data-add]").forEach((btn) => {
    btn.onclick = () => {
      const kind = btn.dataset.add;
      if (kind === "challenges") {
        const name = ($("#dex-chal-name")?.value || "").trim();
        const desc = ($("#dex-chal-desc")?.value || "").trim();
        if (!name || !desc) return;
        settings.challenges.push({ name, desc });
      } else if (kind === "minigames") {
        const name = ($("#dex-game-name")?.value || "").trim();
        const desc = ($("#dex-game-desc")?.value || "").trim();
        if (!name || !desc) return;
        settings.minigames.push({ name, desc });
      } else if (kind === "interrogations") {
        const text = ($("#dex-inter-text")?.value || "").trim();
        if (!text) return;
        settings.interrogations.push(text);
      } else if (kind === "rewards") {
        const text = ($("#dex-reward-text")?.value || "").trim();
        if (!text) return;
        settings.rewards.push({ icon: "🎁", text });
      } else return;
      saveSettings();
      AudioFX.ding();
      fillDex();
    };
  });
  modalEl.querySelectorAll(".dex-add-row input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") inp.parentElement.querySelector("[data-add]")?.click();
    });
  });
}

function fillDex() {
  modalEl.innerHTML = buildDexHtml() +
    `<div class="modal-buttons"><button type="button" class="btn btn-gold" id="btn-dex-close">收起图鉴</button></div>`;
  bindDexEditors();
  $("#btn-dex-close").onclick = () => { AudioFX.tick(); closeModal(); };
}

function showDex() {
  modalEl.classList.remove("wide");
  modalEl.classList.add("dex-modal");
  overlay.classList.add("active");
  fillDex();
}

/* ---------------- 3D 象牙骰子 & 步进动画 ---------------- */
let diceSpinCount = 0;

function setDiceFace(n, instant = false) {
  const rotations = {
    1: [0, 0], 2: [90, 0], 3: [0, -90],
    4: [0, 90], 5: [-90, 0], 6: [0, 180],
  };
  const [x, y] = rotations[n];
  const dice = $("#dice");
  const tiltX = x - 14;
  const tiltY = y + 18;
  if (instant) {
    dice.style.transition = "none";
    dice.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    void dice.offsetWidth;
    dice.style.transition = "";
  } else {
    diceSpinCount++;
    const mult = 720 * diceSpinCount;
    dice.style.transform = `rotateX(${tiltX + mult}deg) rotateY(${tiltY + mult}deg)`;
  }
}

async function rollDice() {
  const dice = $("#dice");
  const shadow = $("#dice-shadow");
  dice.classList.add("shaking");
  if (shadow) shadow.classList.add("airborne");
  AudioFX.diceRattle();
  await sleep(760);
  dice.classList.remove("shaking");
  const n = 1 + rand(6);
  setDiceFace(n, false);
  await sleep(1220);
  if (shadow) shadow.classList.remove("airborne");
  AudioFX.diceLand();
  return n;
}

async function moveSteps(steps) {
  for (let i = 0; i < steps; i++) {
    state.pos++;
    AudioFX.step();
    positionToken(true);
    syncHUD();
    await sleep(320);

    if (state.pos % LAYER_SIZE === 17 && state.pos !== GOAL) {
      await enterNextLayer();
      return true;
    }
  }
  const cellEl = document.querySelector(`.cell[data-pos="${state.pos}"]`);
  if (cellEl) {
    cellEl.classList.add("land-flash");
    setTimeout(() => cellEl.classList.remove("land-flash"), 700);
  }
  await sleep(320);
  return false;
}

async function enterNextLayer() {
  const nextLayer = layerOf(state.pos) + 1;
  AudioFX.magic();
  await sleep(420);
  await showAutoModal(
    cardHTML({
      icon: "stairs", tag: `第 ${nextLayer + 1} 层`, tagCls: "tag-reverse",
      title: `步入 ${layerName(nextLayer)}`,
      desc: "穿越中心圣门，自动登临下一层秘境。<br>馈赠：原地休整 2 分钟后再继续征途。",
      sub: tierOf(nextLayer) === 2
        ? "已踏入地狱档：器具更严苛、时长更漫长，请做好觉悟…"
        : "接下来的考验将层层递进。",
    }),
    2400
  );
  if (!state.visitedLayers.includes(nextLayer)) state.visitedLayers.push(nextLayer);
  buildLayerContent(nextLayer);
  state.pos++;
  addLog(`穿过中心入口，步入 ${layerName(nextLayer)}！`, true);
  renderBoard(nextLayer);
  AudioFX.ding();
  await sleep(300);
}

async function dispatchCell() {
  const cell = board[state.pos];
  const tier = tierOf(layerOf(state.pos));

  if (cell.type === "goal") await doWin();
  else if (cell.type === "punish") await handlePunish(cell, tier);
  else if (cell.type === "challenge") await handleChallenge(cell, tier);
  else if (cell.type === "interrogate") await handleInterrogate(cell, tier);
  else if (cell.type === "minigame") await handleMinigame(cell, tier);
  else if (cell.type === "gamble") await handleGamble(tier);
  else if (cell.type === "mystery") await handleMystery(tier);
  else if (cell.type === "curse") await handleCurse();
  else if (cell.type === "sock") await handleSock(cell);
  else if (cell.type === "reward") await handleReward(cell);
  else if (cell.type === "reverse") await handleReverse(cell, tier);
  else if (cell.type === "portal") await handlePortal();
}

function tickPactAfterTurn(pactBefore) {
  if (!pactBefore || state.pact !== pactBefore) return;
  state.pact.turnsLeft--;
  if (state.pact.turnsLeft <= 0) {
    addLog(`契约【${state.pact.name}】已期满解除。`);
    state.pact = null;
  }
}

async function onRoll() {
  if (state.busy || state.over || overlay.classList.contains("active")) return;
  state.busy = true;
  const rollBtn = $("#btn-roll");
  rollBtn.disabled = true;
  $("#roll-hint").textContent = "象牙骰翻滚中…";

  const pactBefore = state.pact;
  const n = await rollDice();
  addLog(`掷出了 ${n} 点`);

  const remaining = GOAL - state.pos;
  if (layerOf(state.pos) === state.layers - 1 && n > remaining) {
    AudioFX.fail();
    $("#roll-hint").textContent = `走过头了！距终点仅剩 ${remaining} 格，原地不动`;
    addLog(`掷出 ${n} 点但仅差 ${remaining} 格，未能恰好落终！`, true);
    document.body.classList.add("shake");
    setTimeout(() => document.body.classList.remove("shake"), 480);
    await sleep(900);
  } else {
    const entered = await moveSteps(n);
    if (!entered) await dispatchCell();
  }

  if (!state.over) {
    tickPactAfterTurn(pactBefore);
    syncHUD();
  }
  state.busy = false;
  rollBtn.disabled = state.over;
}

/* ---------------- 开局启动 & 事件初始化 ---------------- */
function pullFormIntoSettings() {
  const victim = $("#input-victim").value.trim();
  const master = $("#input-master").value.trim();
  settings.victim = victim || "宝贝";
  settings.master = master || "主人";

  const ultimate = $("#input-ultimate").value.trim();
  settings.ultimate = ultimate || DEFAULT_ULTIMATE;
  settings.layers = Math.min(MAX_LAYERS, Math.max(MIN_LAYERS, Number($("#input-layers").value) || MIN_LAYERS));
  settings.massager = $("#input-massager").checked;
  settings.spank = $("#input-spank").checked;
  settings.chalReward = $("#input-chal-reward").value.trim();
  settings.chalFail = $("#input-chal-fail").value.trim();
  settings.winReward = $("#input-win-reward").value.trim() || DEFAULT_WIN_REWARD;
}

async function startGame() {
  pullFormIntoSettings();

  if (!settings.tools.length) {
    settings.tools = DEFAULT_TOOLS.map((t) => ({ ...t }));
    renderToolList();
  }
  if (!settings.postures.length) {
    settings.postures = DEFAULT_POSTURES.slice();
    renderPostureList();
  }
  saveSettings();
  ProfileStore.markPlayed("feixingqi");

  state.layers = settings.layers;
  state.pos = 0;
  state.busy = false;
  state.over = false;
  state.shield = false;
  state.rerollCards = 0;
  state.posture = "";
  state.lastPosture = "";
  state.visitedLayers = [0];
  state.pact = null;

  buildBoard();
  renderTabs();

  $("#screen-setup").classList.remove("active");
  $("#screen-game").classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });

  renderBoard(0);
  setDiceFace(1, true);
  $("#btn-roll").disabled = false;
  addLog(`棋局启幕！${settings.victim} 踏入 ${state.layers} 重金羽秘境，每轮智能随机定姿，祝好运。`, true);
  syncHUD();

  AudioFX.ensure();
  AudioFX.magic();
}

function init() {
  loadSettings();
  initAmbientCanvas();

  $("#input-victim").value = settings.victim === "宝贝" ? "" : settings.victim;
  $("#input-master").value = settings.master === "主人" ? "" : settings.master;
  $("#input-ultimate").value = settings.ultimate;
  $("#input-layers").value = settings.layers;
  $("#layers-value").textContent = `${settings.layers} 层`;
  $("#input-massager").checked = settings.massager;
  $("#input-spank").checked = !!settings.spank;
  $("#input-chal-reward").value = settings.chalReward || "";
  $("#input-chal-fail").value = settings.chalFail || "";
  $("#input-win-reward").value = settings.winReward || DEFAULT_WIN_REWARD;
  $("#btn-sound").dataset.sound = AudioFX.enabled ? "on" : "off";

  renderToolList();
  renderPostureList();
  refreshLimits();

  ["#input-victim", "#input-master"].forEach((sel) => {
    $(sel).addEventListener("input", () => {
      updateSetupSummary();
      pullFormIntoSettings();
      saveSettings();
    });
  });

  ["#input-chal-reward", "#input-chal-fail", "#input-win-reward", "#input-ultimate"].forEach((sel) => {
    $(sel).addEventListener("change", () => {
      pullFormIntoSettings();
      saveSettings();
    });
  });

  ["#input-massager", "#input-spank"].forEach((sel) => {
    $(sel).addEventListener("change", () => {
      settings.massager = $("#input-massager").checked;
      settings.spank = $("#input-spank").checked;
      saveSettings();
      updateSetupSummary();
      AudioFX.tick();
    });
  });

  $("#btn-toggle-secret").onclick = () => {
    const ta = $("#input-ultimate");
    const btn = $("#btn-toggle-secret");
    const masked = ta.classList.toggle("secret-masked");
    btn.setAttribute("aria-pressed", String(masked));
    btn.textContent = masked ? "取消遮蔽" : "遮蔽防偷看";
    AudioFX.tick();
  };

  $("#input-layers").addEventListener("input", () => {
    settings.layers = Number($("#input-layers").value) || MIN_LAYERS;
    $("#layers-value").textContent = `${settings.layers} 层`;
    refreshLimits();
    saveSettings();
    AudioFX.tick();
  });

  $("#btn-add-tool").onclick = () => {
    const name = $("#input-tool-name").value.trim();
    const cruelty = Number($("#input-tool-cruelty").value);
    if (!name) return;
    if (settings.tools.some((t) => t.name === name)) return;
    settings.tools.push({ name, cruelty });
    $("#input-tool-name").value = "";
    saveSettings();
    renderToolList();
    updateSetupSummary();
    AudioFX.tick();
  };
  $("#input-tool-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("#btn-add-tool").click();
  });

  $("#btn-add-posture").onclick = () => {
    const name = $("#input-posture-name").value.trim();
    if (!name) return;
    if (settings.postures.includes(name)) return;
    settings.postures.push(name);
    $("#input-posture-name").value = "";
    renderPostureList();
    refreshLimits();
    saveSettings();
    AudioFX.tick();
  };
  $("#input-posture-name").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("#btn-add-posture").click();
  });

  $("#btn-dex").onclick = () => { AudioFX.tick(); showDex(); };
  $("#btn-dex-game").onclick = () => {
    if (state.busy || overlay.classList.contains("active")) return;
    AudioFX.tick();
    showDex();
  };

  $("#btn-start").onclick = startGame;
  $("#btn-roll").onclick = onRoll;

  $("#btn-sound").onclick = () => {
    AudioFX.toggle();
  };

  $("#btn-log-drawer").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#mobile-log-ticker").onclick = () => { AudioFX.tick(); setLogDrawer(true); };
  $("#btn-close-log").onclick = () => { AudioFX.tick(); setLogDrawer(false); };
  $("#log-backdrop").onclick = () => setLogDrawer(false);

  $("#btn-surrender").onclick = async () => {
    if (state.over || overlay.classList.contains("active")) return;
    const sure = await showModal(
      cardHTML({
        icon: "warn", title: "确定认输？",
        desc: "认输将直接触发保密的终极惩罚，没有回头路。",
        sub: "终极惩罚内容严格保密，确认认输后方可揭晓…",
      }),
      [
        { text: "再坚持一下", cls: "btn-success", value: false },
        { text: "我选择认输", cls: "btn-danger", value: true },
      ]
    );
    if (sure) await doSurrender();
  };

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space" && $("#screen-game").classList.contains("active")) {
      if (!overlay.classList.contains("active") && !$("#log-panel").classList.contains("drawer-open")) {
        e.preventDefault();
        onRoll();
      }
    } else if (e.key === "Escape") {
      if ($("#log-panel").classList.contains("drawer-open")) {
        setLogDrawer(false);
      } else if (overlay.classList.contains("active") && modalEl.classList.contains("dex-modal")) {
        AudioFX.tick();
        closeModal();
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", init);

// Game content: boards, their items and the 12-stage difficulty ladder.
// Adding an item to a board's `items` list makes it appear in every stage automatically.

export const FRUIT_ART = {
  apple: '<svg viewBox="0 0 64 64"><path d="M32 18c-6-5-20-4-20 12 0 14 9 26 15 26 3 0 3-1.5 5-1.5s2 1.5 5 1.5c6 0 15-12 15-26 0-16-14-17-20-12z" fill="#ef4b4b"/><path d="M32 18c0-5 1-9 4-12" stroke="#6b3b1e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 14c4-6 12-6 14-4-3 5-9 6-14 4z" fill="#4caf50"/><ellipse cx="22" cy="28" rx="4" ry="7" fill="#fff" opacity=".3"/></svg>',
  banana: '<svg viewBox="0 0 64 64"><path d="M10 18c2 22 22 36 44 30 3-1 3-4 0-5-18 3-32-8-36-27-1-4-8-4-8 2z" fill="#ffd23a"/><path d="M14 22c4 16 18 25 34 24" stroke="#e0a800" stroke-width="2.5" fill="none" opacity=".6"/><path d="M10 18l-2-6 6 1" fill="#6b4a1e"/></svg>',
  pear: '<svg viewBox="0 0 64 64"><path d="M32 12c-6 0-8 8-9 14-1 5-9 9-9 18 0 9 8 14 18 14s18-5 18-14c0-9-8-13-9-18-1-6-3-14-9-14z" fill="#a6cf4a"/><path d="M32 12c0-4 1-6 3-8" stroke="#6b3b1e" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="40" rx="4" ry="8" fill="#fff" opacity=".3"/></svg>',
  straw: '<svg viewBox="0 0 64 64"><path d="M12 22c0-4 8-6 20-6s20 2 20 6c0 14-12 34-20 34S12 36 12 22z" fill="#ef3e52"/><path d="M18 16l6 6 8-8 8 8 6-6-4 10H22z" fill="#3fa34d"/><g fill="#ffe58a"><circle cx="22" cy="30" r="1.6"/><circle cx="32" cy="28" r="1.6"/><circle cx="42" cy="30" r="1.6"/><circle cx="27" cy="38" r="1.6"/><circle cx="37" cy="38" r="1.6"/><circle cx="32" cy="47" r="1.6"/></g></svg>',
  orange: '<svg viewBox="0 0 64 64"><circle cx="32" cy="36" r="22" fill="#ff9a2e"/><path d="M32 14c2-5 8-7 12-6-2 5-7 7-12 6z" fill="#4caf50"/><circle cx="32" cy="15" r="2.5" fill="#6b3b1e"/><ellipse cx="23" cy="28" rx="4" ry="6" fill="#fff" opacity=".3"/></svg>',
  grapes: '<svg viewBox="0 0 64 64"><path d="M32 6v8" stroke="#6b3b1e" stroke-width="3" stroke-linecap="round"/><path d="M34 10c5-4 11-3 13 0-4 3-9 3-13 0z" fill="#4caf50"/><g fill="#8e5bd6"><circle cx="22" cy="22" r="7"/><circle cx="32" cy="20" r="7"/><circle cx="42" cy="22" r="7"/><circle cx="27" cy="32" r="7"/><circle cx="37" cy="32" r="7"/><circle cx="32" cy="43" r="7"/><circle cx="22" cy="40" r="6"/><circle cx="42" cy="40" r="6"/><circle cx="32" cy="54" r="6"/></g><g fill="#fff" opacity=".3"><circle cx="20" cy="19" r="2"/><circle cx="30" cy="17" r="2"/><circle cx="25" cy="29" r="2"/></g></svg>',
};

// Rotation ladder: r = angle range in degrees, m = mirrored, s = how alike the choices are (0 far apart, 1 any, 2 look-alikes)
export const ROT = [
  { r: [0, 0], s: 0 }, { r: [0, 0], s: 1 }, { r: [10, 18], s: 1 }, { r: [25, 35], s: 1 },
  { r: [40, 55], s: 1 }, { r: [85, 95], s: 1 }, { r: [120, 150], s: 1 }, { r: [180, 180], s: 1 },
  { r: [0, 0], m: 1, s: 1 }, { r: [20, 40], m: 1, s: 1 }, { r: [0, 8], s: 2 }, { r: [45, 135], s: 2 },
];
const NAMES_F = ['ישרה', 'ישרה', 'קצת נטויה', 'נטויה', 'נטויה מאוד', 'שוכבת', 'כמעט הפוכה', 'הפוכה', 'במראה', 'במראה ונטויה', 'אותיות דומות', 'דומות ומסתובבות'];
const NAMES_M = ['ישר', 'ישר', 'קצת נטוי', 'נטוי', 'נטוי מאוד', 'שוכב', 'כמעט הפוך', 'הפוך', 'במראה', 'במראה ונטוי', 'דומים', 'דומים ומסתובבים'];

export const SUM = [3, 4, 5, 5, 6, 6, 7, 8, 8, 9, 10, 10];            // math: largest sum per stage
export const MATCH = [5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 26, 26];   // match: how many letters A.. per stage
export const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const NUM_SAY = 'אֶפֶס אַחַת שְׁתַּיִם שָׁלוֹשׁ אַרְבַּע חָמֵשׁ שֵׁשׁ שֶׁבַע שְׁמוֹנֶה תֵּשַׁע עֶשֶׂר'.split(' ');

export const BOARDS = [
  { k: 'he', n: 'עברית', ic: 'אב', col: '#ff8fb8', type: 'rot', names: NAMES_F, ask: 'איזו אות מסתתרת כאן?',
    items: 'אבגדהוזחטיכלמנסעפצקרשת'.split(''),
    say: 'אָלֶף בֵּית גִּימֶל דָּלֶת הֵא וָו זַיִן חֵית טֵית יוֹד כַּף לָמֶד מֵם נוּן סָמֶךְ עַיִן פֵּא צָדִי קוֹף רֵישׁ שִׁין תָּו'.split(' '),
    twins: [['ב', 'כ', 'פ'], ['ד', 'ר', 'ך'], ['ו', 'ז', 'ן'], ['ה', 'ח', 'ת'], ['ג', 'נ'], ['ס', 'ם'], ['ע', 'צ'], ['מ', 'ט'], ['י', 'ו']],
    traps: [['ו', 'ן']] },
  { k: 'ABC', n: 'ABC גדולות', ic: 'AB', ltr: 1, col: '#ffc56b', type: 'rot', names: NAMES_F, ask: 'איזו אות באנגלית מסתתרת כאן?', lang: 'en-US',
    items: UP,
    twins: [['E', 'F'], ['O', 'Q', 'C', 'G'], ['P', 'R', 'B'], ['M', 'W', 'N'], ['I', 'L', 'T'], ['U', 'V'], ['K', 'X']],
    traps: [['M', 'W'], ['N', 'Z']] },
  { k: 'abc', n: 'abc קטנות', ic: 'ab', ltr: 1, col: '#6fdcb2', type: 'rot', names: NAMES_F, ask: 'איזו אות קטנה מסתתרת כאן?', lang: 'en-US',
    items: 'abcdefghijklmnopqrstuvwxyz'.split(''),
    twins: [['b', 'd', 'p', 'q'], ['n', 'u', 'h'], ['m', 'w'], ['i', 'j', 'l'], ['a', 'o', 'e'], ['f', 't'], ['v', 'y']],
    traps: [['b', 'd', 'p', 'q'], ['n', 'u'], ['m', 'w']] },
  { k: 'num', n: 'מספרים', ic: '123', ltr: 1, col: '#8fb4ff', type: 'rot', names: NAMES_M, ask: 'איזה מספר מסתתר כאן?',
    items: '0123456789'.split(''), say: NUM_SAY.slice(0, 10),
    twins: [['6', '9', '8'], ['1', '7', '4'], ['3', '8', '5'], ['2', '5', '7']],
    traps: [['6', '9'], ['2', '5']] },
  // fruit names are spoken in English
  { k: 'fruit', n: 'פירות', ic: 'apple', svg: 1, col: '#ff9f8f', type: 'rot', names: NAMES_M, ask: 'איזה פרי מסתתר כאן?', sayLang: 'en-US',
    items: ['apple', 'banana', 'pear', 'straw', 'orange', 'grapes'],
    say: ['apple', 'banana', 'pear', 'strawberry', 'orange', 'grapes'],
    twins: [['apple', 'orange', 'pear'], ['banana', 'pear'], ['grapes', 'straw']], traps: [] },
  { k: 'math', n: 'חשבון', ic: '2+3', ltr: 1, col: '#b9a2ff', type: 'math', ask: 'כמה זה?', names: SUM.map(m => `חיבור עד ${m}`) },
  { k: 'match', n: 'גדולה וקטנה', ic: 'Aa', ltr: 1, col: '#ffe27a', type: 'match', adv: 1, ask: 'מצאו את האות הקטנה', lang: 'en-US',
    names: MATCH.map((m, i) => (i > 9 ? 'אותיות דומות' : `A עד ${UP[m - 1]}`)) },
];

export const PER = 6;       // questions per stage (one per pyramid cube)
export const NEED = 5;      // first-try answers needed to open the next stage
export const LAST = 11;     // index of the last stage
export const ANSWER_COLORS = ['#9b8cff', '#ffc56b', '#ff8fb8'];
export const QUESTION_COLOR = '#f1eefc';   // neutral until answered, then takes the chosen answer's colour
export const PRAISE = ['כל הכבוד!', 'מעולה!', 'מצוין!'];

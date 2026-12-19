const rules = (table: readonly (readonly [string, string])[], query: string) =>
  table.find(([, words]) => words.split('|').some((word) => query.includes(` ${word} `)))?.[0];

const occasions = [
  ['mothers-day', 'mother s day|mothers day|день матери|днем матери'], ['fathers-day', 'father s day|fathers day|день отца|днем отца'],
  ['lunar-new-year', 'lunar new year|chinese new year'], ['new-year', 'new year|новым годом|новый год|новогодняя|новогоднее|новогодний|новогодние|новогодних|новогоднюю|новогоднего|новогодней'],
  ['birthday', 'birthday|др|день рождения|днем рождения'], ['wedding', 'wedding|свадьба|свадьбой'],
  ['anniversary', 'anniversary|годовщина|годовщиной'], ['thank-you', 'thank you|thanks|спасибо|благодарность'],
  ['new-baby', 'new baby|newborn|рождением ребенка'], ['get-well', 'get well|recover|выздоравливай|выздоровления'],
  ['sympathy', 'sympathy|condolences|соболезнования'], ['graduation', 'graduation|graduated|выпускной'],
  ['christmas', 'christmas|рождество|рождеством'], ['valentines-day', 'valentine|valentines|день влюбленных'],
  ['diwali', 'diwali|дивали'], ['eid-al-fitr', 'eid al fitr|eid mubarak|ураза байрам'],
  ['congratulations', 'congratulations|congrats|поздравление']
] as const;

export const MATCH_RECIPIENTS = [
  ['mom', 'Mom', 'mom|mum|mother|мама|маме|маму|мамы'], ['dad', 'Dad', 'dad|father|папа|папе|папу'],
  ['wife', 'Wife', 'wife|жена|жене'], ['husband', 'Husband', 'husband|муж|мужу'],
  ['girlfriend', 'Girlfriend', 'girlfriend|девушке'], ['boyfriend', 'Boyfriend', 'boyfriend|парню'],
  ['best-friend', 'Best friend', 'best friend|лучший друг|лучшей подруге|лучшему другу'],
  ['friend', 'Friend', 'friend|друг|подруга|другу|подруге'], ['sister', 'Sister', 'sister|сестре|сестру'],
  ['brother', 'Brother', 'brother|брату|брата'], ['grandma', 'Grandma', 'grandma|grandmother|бабушка|бабушке|бабушки|бабушку'],
  ['grandpa', 'Grandpa', 'grandpa|grandfather|дедушке'], ['daughter', 'Daughter', 'daughter|дочери|дочке'],
  ['son', 'Son', 'son|сыну|сына'], ['kid', 'Child', 'kid|child|ребенку'],
  ['coworker', 'Coworker', 'coworker|colleague|коллеге'], ['boss', 'Boss', 'boss|начальнику'],
  ['team', 'Team', 'team|команде'], ['teacher', 'Teacher', 'teacher|учителю'],
] as const;

const styles = [
  ['premium', 'premium|премиум'], ['photo', 'photo|polaroid|фото'], ['3d', '3d|3д'],
  ['night', 'dark|night|темный|ночной'], ['editorial', 'minimalist|minimal|elegant|stationery|минимализм'],
  ['playful', 'funny|playful|cute|смешная|веселая'],
] as const;

export function matchHomeBrief(text: string) {
  const query = ` ${text.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `.replace(/ новым [0-9]{4} годом /gu, ' новым годом ');
  return {
    occasion: rules(occasions, query),
    recipient: MATCH_RECIPIENTS.find(([, , words]) => words.split('|').some((word) => query.includes(` ${word} `)))?.[0],
    style: rules(styles, query)
  };
}

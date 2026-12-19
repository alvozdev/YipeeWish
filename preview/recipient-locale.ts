export type RecipientLocale = 'en' | 'ru';
export const RECIPIENT_LOCALE_KEY = 'yw-recipient-locale-v1';

export function resolveRecipientLocale(saved: unknown, preferred: readonly string[]): RecipientLocale {
  if (saved === 'en' || saved === 'ru') return saved;
  for (const language of preferred) {
    const base = language.toLowerCase().split('-')[0];
    if (base === 'en' || base === 'ru') return base;
  }
  return 'en';
}

export function recipientDate(date: Date, locale: RecipientLocale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

const ru: Record<string, string> = {
  "A card for you": 'Открытка для вас',
  "You've got a card": 'Вам открытка',
  'Card not found': 'Открытка не найдена',
  'Check the link and try again.': 'Проверьте ссылку и попробуйте снова.',
  'Invalid management link': 'Неверная ссылка управления',
  'Check that you copied the whole link.': 'Проверьте, что скопировали ссылку целиком.',
  'Manage your card': 'Управление открыткой',
  'Disabling this link also stops its QR code from opening the card.': 'Если отключить ссылку, открытка перестанет открываться и по QR-коду.',
  'Opening your card…': 'Загружаем открытку…',
  'One moment.': 'Одну минуту.',
  'This card is no longer available': 'Открытка больше недоступна',
  'The sender may have disabled it, or the link may have expired.': 'Возможно, отправитель отключил ссылку или срок её действия истёк.',
  'You have a card waiting': 'Вас ждёт открытка',
  'You can open it on:': 'Её можно будет открыть:',
  'Could not open this card': 'Не удалось открыть открытку',
  'Check your connection and try again.': 'Проверьте подключение к интернету и попробуйте снова.',
  'Disable this link and its QR code permanently?': 'Навсегда отключить эту ссылку и QR-код?',
  'Could not disable this card': 'Не удалось отключить открытку',
  'This link is unavailable or the management link is invalid.': 'Открытка недоступна или ссылка управления неверна.',
  'Link disabled': 'Ссылка отключена',
  'The card and its QR code can no longer be opened.': 'Открытка больше не открывается по ссылке или QR-коду.',
  'Try again': 'Попробовать снова',
  'Disable this link': 'Отключить ссылку',
  'Make a free card': 'Создать бесплатную открытку',
  'Make your own free card': 'Создать свою открытку',
  'Open card': 'Открыть открытку',
  'Open without gesture': 'Просто открыть',
  'Open your card': 'Открыть открытку',
  'Your card is open.': 'Открытка открыта.',
  'Your card': 'Ваша открытка',
  'Sound from this card': 'Звук этой открытки',
  'Cancel sound loading': 'Отменить загрузку звука',
  'Cancel loading sound': 'Отменить загрузку звука',
  'Stop card sound': 'Выключить звук открытки',
  'Mute card sound': 'Выключить звук открытки',
  'Play card sound': 'Включить звук открытки',
  'Stop sound': 'Выключить звук',
  'Play sound': 'Включить звук',
  'Messages from the group': 'Пожелания от группы',
  'Signed with love': 'От всей души',
  'Wishes for you': 'Пожелания для вас',
  'Open it again': 'Открыть ещё раз',
  'Download card': 'Скачать открытку',
  'Share': 'Поделиться',
  'Say thank you': 'Поблагодарить',
  'Report this card': 'Пожаловаться на открытку',
  'Free cards by YippeeWish, no signup.': 'Бесплатные открытки YippeeWish, без регистрации.',
  'Link copied.': 'Ссылка скопирована.',
  'Copy the card link from your address bar.': 'Скопируйте ссылку на открытку из адресной строки.',
  'Close': 'Закрыть',
  'Pick a note or write your own, then send it in the app you use. We don\'t see or keep it.': 'Выберите готовую фразу или напишите свою и отправьте в удобном приложении. Мы не видим и не храним текст.',
  'Your thank-you note': 'Текст благодарности',
  'Send': 'Отправить',
  'Copy': 'Скопировать',
  'Copied': 'Скопировано',
  'Select the text to copy it.': 'Выделите текст, чтобы скопировать его.',
  'Reason': 'Причина',
  'Spam or scam': 'Спам или мошенничество',
  'Harassment or hate': 'Травля или ненависть',
  'Sexual content': 'Деликатный контент',
  'Violence or harm': 'Насилие или вред',
  'Copyright': 'Нарушение авторских прав',
  'Something else': 'Другая причина',
  'Templates': 'Шаблоны',
  'Message ideas': 'Идеи пожеланий',
  'Studio': 'Студия',
  'Recipient view': 'Вид получателя',
  'Main': 'Главная навигация',
  'YippeeWish home': 'Главная YippeeWish',
  'Send report': 'Отправить жалобу',
  'Report sent. Thank you.': 'Жалоба отправлена. Спасибо.',
  'Report not sent. Please try again.': 'Не удалось отправить жалобу. Попробуйте ещё раз.',
};
export const recipientText = (locale: RecipientLocale, en: string) => locale === 'ru' ? ru[en] ?? en : en;

const openings: Record<string, readonly [string, string]> = {
  'envelope': ['Конверт', 'Коснитесь круглой наклейки на конверте, чтобы открыть его.'],
  'giftbox': ['Подарочная коробка', 'Потяните крышку коробки вверх, затем отпустите.'],
  'curtain': ['Бархатный занавес', 'Проведите по занавесу влево, затем отпустите.'],
  'polaroid': ['Моментальный снимок', 'Нажмите на снимок, задержите палец и отпустите, чтобы проявить фото.'],
  'scratch': ['Стираемый слой', 'Проведите по покрытию несколько раз, чтобы стереть его и увидеть открытку.'],
  'ribbon-pull': ['Подарочная лента', 'Потяните ленту вверх, затем отпустите.'],
  'wax-seal': ['Конверт с сургучом', 'Коснитесь круглой печати на конверте, чтобы открыть его.'],
  'sliding-drawer': ['Выдвижной ящик', 'Потяните латунную ручку вверх, затем отпустите.'],
  'paper-fold': ['Сложенная бумага', 'Потяните за сложенный угол вверх, затем отпустите.'],
  'cinema-iris': ['Диафрагма', 'Поверните диафрагму по часовой стрелке, затем отпустите.'],
  'sun-dial': ['Солнечный циферблат', 'Поверните солнце по часовой стрелке, затем отпустите.'],
  'vinyl-sleeve': ['Виниловая пластинка', 'Вытяните пластинку вверх, затем отпустите.'],
  'viewfinder': ['Фотоаппарат', 'Нажмите на кнопку спуска затвора.'],
  'glass-portal': ['Стеклянный портал', 'Нажмите на стекло и удерживайте, пока портал не засветится, затем отпустите.'],
  'book-cover': ['Книга', 'Коснитесь обложки, чтобы открыть книгу.'],
  'lantern': ['Фонарь', 'Нажмите на фонарь, задержите палец, затем отпустите.'],
  'paper-tear': ['Письмо с отрывной полоской', 'Проведите по полоске влево, затем отпустите.'],
  'matchbox': ['Спичечный коробок', 'Сдвиньте обёртку влево, затем отпустите.'],
  'silk-wrap': ['Шёлковая обёртка', 'Потяните шёлковый узел вверх, затем отпустите.'],
  'star-map': ['Звёздная карта', 'Поверните созвездие по часовой стрелке, затем отпустите.'],
  'music-box': ['Музыкальная шкатулка', 'Нажмите на латунную защёлку, чтобы открыть шкатулку.'],
  'window-shutters': ['Ставни', 'Проведите по ставням влево, затем отпустите.'],
  'ticket-stub': ['Билет', 'Проведите по корешку билета влево, затем отпустите.'],
  'kaleidoscope': ['Калейдоскоп', 'Поверните призму по часовой стрелке, затем отпустите.'],
  'lift-elevator': ['Лифт в стиле ар-деко', 'Потяните решётку лифта вверх, затем отпустите.'],
};
export function recipientOpening(locale: RecipientLocale, style: { id: string; label: string; hint: string; gesture: string }) {
  const translated = locale === 'ru' ? openings[style.id] : undefined;
  if (translated) return { label: translated[0], hint: translated[1] };
  const hint = style.hint.replace(/[.!]$/, '');
  return { label: style.label, hint: style.gesture === 'hold' && style.id !== 'polaroid' ? hint + ', then release' : hint };
}

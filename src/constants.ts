export const STATUSES = [
  'Запланирован',
  'Запрошена аккредитация',
  'Согласована аккредитация',
  'Выполнено',
  'Не выполнено',
] as const

export const COLORS: Record<string, string> = {
  'Запланирован': '#8C95A6',
  'Запрошена аккредитация': '#E0A02E',
  'Согласована аккредитация': '#35B88A',
  'Выполнено': '#5C9DF2',
  'Не выполнено': '#D6567A',
}

export const REASONS = [
  'Отказ организаторов',
  'Нет ответа от организаторов',
  'Лимит аккредитаций исчерпан',
  'Концерт отменён или перенесён',
  'Конфликт по расписанию',
  'Условия съёмки не подошли',
  'Другое',
]

export type Concert = {
  id: number
  artist: string
  shoot_date: string
  venue: string | null
  contacts: string | null
  comment: string | null
  status: string
  reject_reason: string | null
}

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayIso = () => new Date().toLocaleDateString('sv')

export const fmtDate = (iso: string) => {
  const d = parse(iso)
  return `${d.toLocaleDateString('ru-RU')}, ${WEEKDAYS[d.getDay()]}`
}

export const daysPhrase = (iso: string) => {
  const days = Math.round((parse(iso).getTime() - parse(todayIso()).getTime()) / 86400000)
  if (days === 0) return 'сегодня'
  if (days === 1) return 'завтра'
  return `через ${days} дн.`
}

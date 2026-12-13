const weekdayNames = {
  it: ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
Object.assign(weekdayNames, {
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
});
const closed = { it: 'Chiuso', en: 'Closed', de: 'Geschlossen', fr: 'Fermé', es: 'Cerrado' };
function localParts(date, timezone) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  );
  const day = new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`);
  return {
    key: `${p.year}-${p.month}-${p.day}`,
    day,
    weekday: day.getUTCDay(),
    minute: Number(p.hour) * 60 + Number(p.minute),
  };
}
function shifted(parts, offset) {
  const d = new Date(parts.day);
  d.setUTCDate(d.getUTCDate() + offset);
  return { key: d.toISOString().slice(0, 10), weekday: d.getUTCDay() };
}
function periods(config, parts) {
  return Object.hasOwn(config.exceptions || {}, parts.key)
    ? config.exceptions[parts.key]
    : config.hours[String(parts.weekday)] || [];
}
export function weeklyRows(config, date = new Date(), lang = 'it') {
  const now = localParts(date, config.timezone);
  return [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const offset = (day - now.weekday + 7) % 7;
    const intervals = periods(config, shifted(now, offset));
    return {
      day: weekdayNames[lang][day].slice(0,3).toLocaleUpperCase(lang),
      open: intervals.length > 0,
      today: day === now.weekday,
      hours: intervals.length
        ? intervals.map(([a, b]) => `${a} - ${b}`).join(' / ')
        : closed[lang] || closed.en,
    };
  });
}

/** 63.25 → «1:03.25». Con horas solo si hacen falta. */
export function formatTime(seconds: number, digits = 2): string {
  const unit = 10 ** digits;
  const total = Math.round(Math.max(0, seconds) * unit);
  const whole = Math.floor(total / unit);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  const head = hours ? `${hours}:${pad(minutes)}` : String(minutes);
  const tail = digits ? `.${String(total % unit).padStart(digits, '0')}` : '';
  return `${head}:${pad(whole % 60)}${tail}`;
}

/** Lee «75», «1:15», «1:15,5» o «1:02:03». Si no es un tiempo, null. */
export function parseTime(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^(\d+:){0,2}\d+(\.\d*)?$/.test(clean)) return null;
  return clean
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);
}

const QTY =
  /(\d[\d,]*)\s*(?:lm|lux|lx|流明|瓦|W|只|盏)/gi;

export function lightingQuantities(text: string): number[] {
  const found: number[] = [];
  for (const match of text.matchAll(QTY)) {
    const n = Number(String(match[1]).replace(/,/g, ""));
    if (Number.isFinite(n)) found.push(n);
  }
  return found;
}

export function asksForRoomQuantities(text: string): boolean {
  return /要多少|需要多少|一共要|总共要|要多亮|几只|几盏|怎么布点|开几(只|盏)|算一下|算一算/.test(text);
}

export function quantitiesCovered(text: string, toolPayloads: string[], extra: string[] = []): boolean {
  const nums = lightingQuantities(text);
  if (!nums.length) return true;
  const blob = [...toolPayloads, ...extra].join(" ");
  return nums.every((n) => blob.includes(String(n)) || blob.includes(n.toLocaleString("zh-CN")));
}

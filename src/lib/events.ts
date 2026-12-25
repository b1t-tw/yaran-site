import { getCollection, type CollectionEntry } from "astro:content";

export type EventEntry = CollectionEntry<"events">;

const TZ = "Asia/Taipei";

export const signupDeadline = (event: EventEntry) => event.data.signupDeadline ?? event.data.startAt;

/** build 當下仍未結束的排前面（由近到遠），已結束的歸到過往（由新到舊） */
export async function getEvents() {
  const now = Date.now();
  const all = await getCollection("events");
  const upcoming = all
    .filter((e) => e.data.endAt.getTime() > now)
    .sort((a, b) => a.data.startAt.getTime() - b.data.startAt.getTime());
  const past = all
    .filter((e) => e.data.endAt.getTime() <= now)
    .sort((a, b) => b.data.startAt.getTime() - a.data.startAt.getTime());
  return { upcoming, past };
}

/** 摘要：沒填 summary 就取內文第一個一般段落（跳過標題、條列、引言），去掉 Markdown 記號 */
export function summaryOf(event: EventEntry) {
  if (event.data.summary) return event.data.summary;
  const para = (event.body ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !/^([#>|<-]|\*\s|\d+\.\s)/.test(p));
  if (!para) return event.data.title;
  const text = para
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s*\n\s*/g, "");
  return text.length > 120 ? text.slice(0, 120) + "…" : text;
}

/** 活動資料夾的路徑（/src/content/events/<slug>），給 PhotoGallery 找活動照片用 */
export const eventDir = (event: EventEntry) =>
  "/" + event.filePath!.replace(/^\.\//, "").replace(/\/index\.md$/, "");

// build 機器跑 UTC，格式化一律指定台北時區
const dateFmt = new Intl.DateTimeFormat("zh-TW", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
});
const timeFmt = new Intl.DateTimeFormat("zh-TW", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const formatDate = (d: Date) => dateFmt.format(d);
export const formatDateTime = (d: Date) => `${dateFmt.format(d)} ${timeFmt.format(d)}`;

/** 同一天：2027/01/16 週六 13:00 – 17:00；跨日則兩端都寫日期 */
export function formatRange(start: Date, end: Date) {
  const sameDay = dateFmt.format(start) === dateFmt.format(end);
  return sameDay
    ? `${formatDateTime(start)} – ${timeFmt.format(end)}`
    : `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

/** 列表與單篇頁顯示的活動時間；只填日期的活動只列日期 */
export function formatEventTime(data: EventEntry["data"]) {
  if (data.timeText) return data.timeText;
  if (!data.timeTbd) return formatRange(data.startAt, data.endAt);
  const start = formatDate(data.startAt);
  const end = formatDate(data.endAt);
  return start === end ? start : `${start} – ${end}`;
}

/** schema.org 用的 ISO 時間，固定帶 +08:00；dateOnly 時只輸出日期 */
export function toTaipeiISO(d: Date, dateOnly = false) {
  const iso = new Date(d.getTime() + 8 * 3600_000).toISOString();
  return dateOnly ? iso.slice(0, 10) : iso.slice(0, 19) + "+08:00";
}

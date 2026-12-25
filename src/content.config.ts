import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const HOUR = 3600_000;

// YAML 會把只寫日期的值（2027-01-17）解析成 UTC 午夜；有寫時間的一律帶 +08:00，
// 除非剛好是台北 08:00 整，否則不會落在 UTC 午夜，所以用它來判斷「時間待確認」。
const isDateOnly = (d: Date) => d.getTime() % (24 * HOUR) === 0;

// 活動：一場一個資料夾 src/content/events/<slug>/index.md，cover.jpg 與其他活動照片放同一個資料夾。
// 時間寫 2027-01-16T13:00:00+08:00；還沒確定時間可以只寫日期，頁面只顯示日期。
const events = defineCollection({
  loader: glob({ pattern: "*/index.md", base: "./src/content/events" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        /** 一兩句話的摘要；不填就取內文第一段 */
        summary: z.string().optional(),
        startAt: z.date(),
        endAt: z.date(),
        /** 多日期活動用：直接取代頁面顯示的時間，startAt／endAt 仍用於排序與報名狀態 */
        timeText: z.string().optional(),
        /** 報名截止；不填就以活動開始時間為準 */
        signupDeadline: z.date().optional(),
        /** 外連報名表單；不填或留空字串就不顯示報名按鈕 */
        signupUrl: z
          .union([z.url(), z.literal("")])
          .optional()
          .transform((v) => v || undefined),
        location: z.string().default("YARAN 野蘭攝影棚"),
        address: z.string().default("臺北市南港區忠孝東路六段81巷4號2樓"),
        /** 主視覺；任何比例都會完整顯示，不裁切 */
        cover: image(),
      })
      .transform((d) => {
        const timeTbd = isDateOnly(d.startAt);
        return {
          ...d,
          timeTbd,
          // 只有日期：開始算當天台北 00:00，結束算當天台北 23:59:59
          startAt: timeTbd ? new Date(d.startAt.getTime() - 8 * HOUR) : d.startAt,
          endAt: isDateOnly(d.endAt) ? new Date(d.endAt.getTime() + 16 * HOUR - 1000) : d.endAt,
        };
      })
      .refine((d) => d.endAt >= d.startAt, { message: "endAt 不能早於 startAt", path: ["endAt"] })
      .refine((d) => !d.signupDeadline || d.signupDeadline <= d.endAt, {
        message: "signupDeadline 不能晚於 endAt",
        path: ["signupDeadline"],
      }),
});

export const collections = { events };

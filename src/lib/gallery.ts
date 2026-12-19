import { getImage } from "astro:assets";

// glob 的 pattern 必須是字串字面值，所以掃整個 images 後再依 dir 過濾。
// 用 lazy glob（不加 eager），只 await 需要的子集，避免每個 instance 都載入全部圖片 metadata。
const allImages = import.meta.glob<{ default: ImageMetadata }>([
  "/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}",
  // 活動照片與 index.md 放同一個資料夾；cover 是主視覺，不進照片集
  "/src/content/events/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}",
  "!/src/content/events/*/cover.*",
]);

/** 取得指定資料夾（相對於 src/assets/images，或以 /src/ 開頭的絕對路徑）內排序後的原始圖片 metadata */
export async function loadImages(dir: string): Promise<ImageMetadata[]> {
  const root = dir.startsWith("/src/") ? dir : `/src/assets/images/${dir}`;
  const prefix = `${root.replace(/\/$/, "")}/`;
  const mods = await Promise.all(
    Object.entries(allImages)
      .filter(([path]) => path.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .map(([, load]) => load()),
  );
  return mods.map((m) => m.default);
}

/** 縮圖 + 燈箱大圖（webp）的資料，供 gallery / swiper 共用 */
export async function loadGalleryItems(dir: string) {
  const images = await loadImages(dir);
  return Promise.all(
    images.map(async (thumb) => ({
      thumb,
      full: await getImage({ src: thumb, format: "webp", quality: 82, width: 1600 }),
    })),
  );
}

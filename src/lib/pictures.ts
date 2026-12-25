// Reminder pictures for divider pages: shrunk on the device before saving, so
// they fit in the browser's storage and travel quickly to student screens.

import { COMPONENT_LABEL } from './lesson';
import type { ScheduleItem } from './screens';
import type { AppData, Lesson, LessonPart, Picture } from './types';

export const MAX_SIDE = 480;
/** A picture that can't be shrunk (no canvas) must already be this small. */
export const MAX_UNSHRUNK = 300_000;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('That picture could not be read.'));
    r.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file is not a picture this browser can open.'));
    img.src = src;
  });
}

/** Read a picture file and shrink it to at most 480 px on its longer side. */
export async function shrinkPicture(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not a picture.');
  const original = await readAsDataUrl(file);
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!canvas || !ctx) {
    if (original.length > MAX_UNSHRUNK) throw new Error('That picture is too big. Try a smaller one.');
    return original;
  }
  const img = await loadImage(original);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
  // White behind see-through pictures, so they read on any screen.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/** Only real picture data addresses are shown. */
export function isPictureUrl(s: string): boolean {
  return /^data:image\/(jpeg|png|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
}

/** The picture for a part's divider: picked in the lesson, else the part's default, else the default for all. */
export function dividerPicture(data: AppData, part: LessonPart): Picture | null {
  const id =
    part.pictureId !== undefined
      ? part.pictureId
      : (data.prefs.dividerPictureByPart?.[part.component] ?? data.prefs.dividerPicture ?? '');
  return data.pictures.find((p) => p.id === id) ?? null;
}

export function partStep(lesson: Lesson, index: number): string {
  return `Part ${index + 1} of ${lesson.parts.length}`;
}

/** The lesson's parts for the visual schedule: done, now and next. Skipped parts are left out. */
export function lessonSchedule(lesson: Lesson, index: number): ScheduleItem[] {
  return lesson.parts
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => !p.skipped || i === index)
    .map(({ p, i }) => ({
      title: COMPONENT_LABEL[p.component],
      state: i === index ? 'now' : p.done ? 'done' : 'next',
    }));
}

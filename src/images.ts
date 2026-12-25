import chair from '../assets/chair.webp';
import julia from '../assets/julia.webp';

export const IMAGES: Record<string, string> = { chair, julia };
/** Height of a photo in the history, the width is always 300. */
export const HEIGHTS: Record<string, number> = { chair: 200 };

export function avatar(id: string, size: number) {
  const node = document.createElement('div');
  node.className = 'avatar';
  node.style.cssText = `width:${size}px;height:${size}px;background-image:url(${IMAGES[id]})`;
  return node;
}

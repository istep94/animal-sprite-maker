// Color as the eye sees it: conversion there and back, and the distance between two colors. Pure math.
const lin = (c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), srgb = (c) => (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055);
/** A color space where equal steps look equal: in others shadows turn muddy, and close colors are hard to tell apart. */
export function toLab(r, g, b) {
  [r, g, b] = [r, g, b].map((c) => lin(c / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
export function toRgb([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((c) => Math.round(255 * Math.min(1, Math.max(0, srgb(Math.min(1, Math.max(0, c)))))));
}
/** hue - how many times more hue matters than usual. */
export const far = (p, q, hue = 1) => 1.4 * (p[0] - q[0]) ** 2 + hue * ((p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);

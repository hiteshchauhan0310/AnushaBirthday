/** Pure layout numbers for the cake. Kept three.js-free so the main bundle stays light. */
export const STAND_H = 0.58
/** Top of the cake in the cake group's local space. */
export const CAKE_TOP = 2.06
export const CANDLE_RING = 0.34
export const CANDLE_HEIGHTS = [0.4, 0.46, 0.38, 0.44, 0.41]

/** Local to the cake group (which sits on the stand). */
export function candlePosition(i: number, n = 5): [number, number, number] {
  const a = (i / n) * Math.PI * 2 + 0.4
  return [Math.cos(a) * CANDLE_RING, CAKE_TOP, Math.sin(a) * CANDLE_RING]
}
/** World space, for smoke, embers and lights. */
export function candleWorld(i: number, n = 5): [number, number, number] {
  const [x, y, z] = candlePosition(i, n)
  return [x, y + STAND_H, z]
}

import { createRng, rangeInt, type Rng } from './rng.ts'

export const TILE = {
  WALL: 0,
  FLOOR: 1,
  PLAYER: 2,
} as const
export type Tile = (typeof TILE)[keyof typeof TILE]

export interface Room { x: number; y: number; w: number; h: number }

export interface MapData {
  width: number
  height: number
  tiles: Uint8Array
  rooms: Room[]
  player: { x: number; y: number }
}

export interface MapOptions {
  width?: number
  height?: number
  roomCount?: number
}

function carveRoom(map: Uint8Array, width: number, room: Room) {
  for (let y = room.y; y < room.y + room.h; y++) {
    for (let x = room.x; x < room.x + room.w; x++) {
      map[y * width + x] = TILE.FLOOR
    }
  }
}

function roomOverlap(a: Room, b: Room, pad: number) {
  return !(a.x + a.w + pad < b.x || b.x + b.w + pad < a.x || a.y + a.h + pad < b.y || b.y + b.h + pad < a.y)
}

function carveCorridor(map: Uint8Array, width: number, x0: number, y0: number, x1: number, y1: number) {
  let x = x0, y = y0
  while (x !== x1) {
    if (map[y * width + x] === TILE.WALL) map[y * width + x] = TILE.FLOOR
    x += Math.sign(x1 - x)
  }
  while (y !== y1) {
    if (map[y * width + x] === TILE.WALL) map[y * width + x] = TILE.FLOOR
    y += Math.sign(y1 - y)
  }
  map[y * width + x] = TILE.FLOOR
}

export function generateMap(seed: string | number, opts: MapOptions = {}): MapData {
  const width = opts.width ?? 48
  const height = opts.height ?? 32
  const roomCount = opts.roomCount ?? 8
  const rng: Rng = createRng(seed)
  const tiles = new Uint8Array(width * height) // all WALL
  const rooms: Room[] = []

  let attempts = 0
  while (rooms.length < roomCount && attempts < 200) {
    attempts++
    const w = rangeInt(rng, 4, 10)
    const h = rangeInt(rng, 3, 7)
    const x = rangeInt(rng, 1, width - w - 2)
    const y = rangeInt(rng, 1, height - h - 2)
    const room = { x, y, w, h }
    if (rooms.some(r => roomOverlap(r, room, 1))) continue
    rooms.push(room)
    carveRoom(tiles, width, room)
  }

  const centers = rooms.map(r => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) }))
  for (let i = 1; i < centers.length; i++) {
    carveCorridor(tiles, width, centers[i - 1].x, centers[i - 1].y, centers[i].x, centers[i].y)
  }

  const start = centers[0] ?? { x: 1, y: 1 }
  tiles[start.y * width + start.x] = TILE.PLAYER

  return { width, height, tiles, rooms, player: { ...start } }
}

export function tileAt(map: MapData, x: number, y: number): Tile {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return TILE.WALL
  return map.tiles[y * map.width + x] as Tile
}

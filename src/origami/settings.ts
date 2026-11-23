export type Rgb = readonly [number, number, number]

export type PaperSettings = {
  colour: Rgb
  lightAngle: number
  lightElevation: number
  depth: number
  spread: number
  sharp: number
  line: number
  contrast: number
  warp: number
  grain: number
  fibre: number
  stray: boolean
  seed: number
  strength: number
  debug: boolean
}

export type IntroSettings = {
  boatSize: number
  yaw: number
  cameraHeight: number
  cameraTurn: number
  keyLight: number
  fillLight: number
  bounce: number
  shadow: number
  sailTime: number
  unfoldTime: number
  landTime: number
  drift: number
  waves: number
  float: number
}

export const PAPER_TONES = {
  White: [1, 1, 1],
  'Warm white': [0.972, 0.965, 0.948],
  'Cool white': [0.962, 0.964, 0.962],
  Cream: [0.966, 0.949, 0.912],
} as const satisfies Record<string, Rgb>

export type PaperTone = keyof typeof PAPER_TONES

export const DEFAULT_PAPER: PaperSettings = {
  colour: PAPER_TONES.White,
  lightAngle: 179,
  lightElevation: 71,
  depth: 0.43,
  spread: 0.055,
  sharp: 0.0026,
  line: 0.085,
  contrast: 0.1,
  warp: 0.65,
  grain: 0.06,
  fibre: 0.04,
  stray: true,
  seed: 24,
  strength: 0.4,
  debug: false,
}

export const DEFAULT_INTRO: IntroSettings = {
  boatSize: 0.65,
  yaw: 3,
  cameraHeight: 12,
  cameraTurn: 24,
  keyLight: 3.2,
  fillLight: 1.35,
  bounce: 1.2,
  shadow: 0.12,
  sailTime: 1.6,
  unfoldTime: 2.6,
  landTime: 1.1,
  drift: 0.35,
  waves: 1,
  float: 0.12,
}

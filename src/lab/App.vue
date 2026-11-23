<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import GUI, { type Controller } from 'lil-gui'
import {
  DEFAULT_BOAT_SHAPE,
  DEFAULT_INTRO,
  DEFAULT_PAPER,
  OrigamiIntroScene,
  PAPER_TONES,
  PaperRenderer,
  type PaperTone,
} from '../origami'

type Preview = 'desktop' | 'mobile'

const frame = ref<HTMLDivElement | null>(null)
const paperCanvas = ref<HTMLCanvasElement | null>(null)
const introCanvas = ref<HTMLCanvasElement | null>(null)
const preview = ref<Preview>('desktop')

let paper: PaperRenderer | null = null
let intro: OrigamiIntroScene | null = null
let gui: GUI | null = null
let ro: ResizeObserver | null = null

function toneOf(colour: readonly number[]): PaperTone {
  const match = Object.entries(PAPER_TONES).find(([, rgb]) => rgb.every((v, i) => v === colour[i]))
  return (match?.[0] as PaperTone | undefined) ?? 'White'
}

function download(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}

onMounted(() => {
  if (!frame.value || !paperCanvas.value || !introCanvas.value) return
  const paperRenderer = new PaperRenderer(paperCanvas.value)
  const introScene = new OrigamiIntroScene(introCanvas.value, {
    onCreases: (amount) => paperRenderer.setCreases(amount),
  })
  paper = paperRenderer
  intro = introScene
  ;(window as unknown as { lab: { paper: PaperRenderer; intro: OrigamiIntroScene } }).lab = {
    paper: paperRenderer,
    intro: introScene,
  }

  const resize = () => {
    paperRenderer.resize()
    introScene.resize()
  }
  ro = new ResizeObserver(resize)
  ro.observe(frame.value)

  const paperValues = { ...DEFAULT_PAPER, tone: toneOf(DEFAULT_PAPER.colour) }
  const introValues = { ...DEFAULT_INTRO }
  const shapeValues = { ...DEFAULT_BOAT_SHAPE }
  const timeline = { time: 0 }
  let timeCtrl: Controller | null = null

  const paperSettings = () => {
    const { tone, ...rest } = paperValues
    return { ...rest, colour: PAPER_TONES[tone] }
  }
  const syncTimeline = () => {
    if (!timeCtrl) return
    timeCtrl.max(introScene.duration)
    timeline.time = introScene.time
    timeCtrl.updateDisplay()
  }
  const updatePaper = () => {
    const settings = paperSettings()
    paperRenderer.apply(settings)
    introScene.apply({ colour: settings.colour })
  }
  const updateIntro = () => {
    introScene.apply({ intro: introValues })
    syncTimeline()
  }
  const updateShape = () => introScene.apply({ shape: shapeValues })

  gui = new GUI({ title: 'Origami lab' })

  const play = gui.addFolder('Intro')
  play
    .add(
      {
        play: () =>
          introScene.play({
            onFrame: (t) => {
              timeline.time = t
              timeCtrl?.updateDisplay()
            },
          }),
      },
      'play',
    )
    .name('▶ play the whole intro')
  timeCtrl = play
    .add(timeline, 'time', 0, introScene.duration, 0.01)
    .name('timeline (s)')
    .onChange((t: number) => {
      introScene.stop()
      introScene.setTime(t)
    })
  play
    .add(
      {
        skip: () => {
          introScene.skip()
          syncTimeline()
        },
      },
      'skip',
    )
    .name('skip to the page')
  play
    .add(
      {
        restart: () => {
          introScene.stop()
          introScene.setTime(0)
          syncTimeline()
        },
      },
      'restart',
    )
    .name('back to the start')
  play.add(introValues, 'sailTime', 0, 4, 0.1).name('sailing (s)').onChange(updateIntro)
  play.add(introValues, 'unfoldTime', 1, 6, 0.1).name('unfold (s)').onChange(updateIntro)
  play.add(introValues, 'landTime', 0.3, 3, 0.1).name('landing (s)').onChange(updateIntro)

  const sea = gui.addFolder('Sailing')
  sea.add(introValues, 'waves', 0, 3, 0.05).name('waves').onChange(updateIntro)
  sea.add(introValues, 'float', 0, 0.4, 0.01).name('float height').onChange(updateIntro)
  sea.add(introValues, 'drift', 0, 1, 0.01).name('sails in from').onChange(updateIntro)
  sea.add(introValues, 'yaw', -40, 40, 1).name('boat turn').onChange(updateIntro)
  sea.close()

  const cam = gui.addFolder('Camera')
  cam.add(introValues, 'boatSize', 0.2, 1.2, 0.01).name('boat size').onChange(updateIntro)
  cam.add(introValues, 'cameraTurn', -60, 60, 1).name('start angle').onChange(updateIntro)
  cam.add(introValues, 'cameraHeight', 0, 60, 1).name('start height').onChange(updateIntro)
  cam.close()

  const light = gui.addFolder('Light')
  light.add(introValues, 'keyLight', 0, 6, 0.05).name('main light').onChange(updateIntro)
  light.add(introValues, 'fillLight', 0, 3, 0.05).name('soft light').onChange(updateIntro)
  light.add(introValues, 'bounce', 0, 3, 0.05).name('bounce light').onChange(updateIntro)
  light.add(introValues, 'shadow', 0, 0.6, 0.01).onChange(updateIntro)
  light.close()

  const form = gui.addFolder('Boat shape')
  form.add(shapeValues, 'tipReach', 0.4, 0.9, 0.01).name('tip reach').onChange(updateShape)
  form.add(shapeValues, 'tipLift', 0, 0.3, 0.005).name('tip lift').onChange(updateShape)
  form.add(shapeValues, 'keel', 0.2, 0.5, 0.01).name('bottom length').onChange(updateShape)
  form.add(shapeValues, 'flare', 0.02, 0.45, 0.01).name('hull width').onChange(updateShape)
  form.add(shapeValues, 'sailSize', 0.2, 0.42, 0.005).name('sail size').onChange(updateShape)
  form.add(shapeValues, 'hullDepth', 1, 2.5, 0.05).name('hull depth').onChange(updateShape)
  form.close()

  const view = gui.addFolder('View')
  view
    .add(preview, 'value', ['desktop', 'mobile'])
    .name('preview')
    .onChange(async () => {
      await nextTick()
      resize()
    })
  view.add(paperValues, 'debug').name('show crease map').onChange(updatePaper)
  view.close()

  const sheet = gui.addFolder('Paper')
  sheet.add(paperValues, 'tone', Object.keys(PAPER_TONES)).onChange(updatePaper)
  sheet.add(paperValues, 'strength', 0, 1, 0.01).name('texture strength').onChange(updatePaper)
  sheet.add(paperValues, 'grain', 0, 0.12, 0.005).onChange(updatePaper)
  sheet.add(paperValues, 'fibre', 0, 0.2, 0.005).onChange(updatePaper)
  sheet.add(paperValues, 'warp', 0, 1.5, 0.05).name('not flat').onChange(updatePaper)
  sheet.add(paperValues, 'stray').name('handling creases').onChange(updatePaper)
  sheet.add(paperValues, 'seed', 0, 50, 1).onChange(updatePaper)
  sheet.add(paperValues, 'depth', 0, 1.5, 0.01).name('crease bend').onChange(updatePaper)
  sheet.add(paperValues, 'spread', 0.02, 0.3, 0.005).name('crease reach').onChange(updatePaper)
  sheet.add(paperValues, 'sharp', 0.0005, 0.006, 0.0001).name('crease width').onChange(updatePaper)
  sheet.add(paperValues, 'line', 0, 0.25, 0.005).name('crease line').onChange(updatePaper)
  sheet.add(paperValues, 'lightAngle', 0, 360, 1).name('light direction').onChange(updatePaper)
  sheet.add(paperValues, 'lightElevation', 5, 85, 1).name('light height').onChange(updatePaper)
  sheet.add(paperValues, 'contrast', 0, 3, 0.05).name('light contrast').onChange(updatePaper)
  sheet.close()

  const actions = {
    copySettings: () => {
      const { debug: _debug, ...paperOut } = paperSettings()
      const settings = { paper: paperOut, intro: introValues, shape: shapeValues }
      navigator.clipboard.writeText(JSON.stringify(settings, null, 2))
    },
    reset: () => {
      Object.assign(paperValues, DEFAULT_PAPER, { tone: toneOf(DEFAULT_PAPER.colour) })
      Object.assign(introValues, DEFAULT_INTRO)
      Object.assign(shapeValues, DEFAULT_BOAT_SHAPE)
      gui?.controllersRecursive().forEach((c) => c.updateDisplay())
      updatePaper()
      updateShape()
      updateIntro()
    },
    exportDesktop: () => download(paperRenderer.exportPng(2560, 1440), 'paper-2560x1440.png'),
    exportMobile: () => download(paperRenderer.exportPng(1170, 2532), 'paper-1170x2532.png'),
  }
  gui.add(actions, 'copySettings').name('copy settings')
  gui.add(actions, 'reset')
  gui.add(actions, 'exportDesktop').name('export paper PNG (desktop)')
  gui.add(actions, 'exportMobile').name('export paper PNG (mobile)')
})

onBeforeUnmount(() => {
  ro?.disconnect()
  gui?.destroy()
  intro?.dispose()
  paper?.dispose()
})
</script>

<template>
  <div
    :style="{
      height: '100%',
      display: 'grid',
      placeItems: 'center',
      background: preview === 'mobile' ? 'rgb(40 40 40)' : 'transparent',
    }"
  >
    <div
      ref="frame"
      :style="
        preview === 'mobile'
          ? { position: 'relative', width: '390px', height: '844px', borderRadius: '24px', overflow: 'hidden' }
          : { position: 'relative', width: '100%', height: '100%' }
      "
    >
      <canvas ref="paperCanvas" class="layer" />
      <canvas ref="introCanvas" class="layer" />
    </div>
  </div>
</template>

<style scoped>
.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
</style>

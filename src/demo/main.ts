import { PaperRenderer } from '../origami/PaperRenderer'
import type { OrigamiIntroScene } from '../origami/OrigamiIntroScene'

const HIDE_CLASS = 'origami-intro'
const PHONE_MAX_WIDTH = 768

const paperCanvas = document.querySelector<HTMLCanvasElement>('#paper')!
const introCanvas = document.querySelector<HTMLCanvasElement>('#intro')!
const content = document.querySelector<HTMLElement>('#content')!
const skipButton = document.querySelector<HTMLButtonElement>('#skip')!
const replayButton = document.querySelector<HTMLButtonElement>('#replay')!

const paper = new PaperRenderer(paperCanvas)
paper.resize()
new ResizeObserver(() => paper.resize()).observe(paperCanvas)

function revealContent() {
  document.documentElement.classList.remove(HIDE_CLASS)
  content.inert = false
}

async function playIntro() {
  let scene: OrigamiIntroScene | null = null
  let finished = false

  const resizeScene = () => scene?.resize()
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') finish()
  }

  function finish() {
    if (finished) return
    finished = true
    revealContent()
    paper.setCreases(1)
    skipButton.hidden = true
    introCanvas.hidden = true
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', resizeScene)
    scene?.dispose()
    scene = null
  }

  document.documentElement.classList.add(HIDE_CLASS)
  content.inert = true
  paper.setCreases(0)
  introCanvas.hidden = false
  skipButton.hidden = false
  skipButton.onclick = finish
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', resizeScene)

  try {
    const { OrigamiIntroScene } = await import('../origami/OrigamiIntroScene')
    if (finished) return
    scene = new OrigamiIntroScene(introCanvas, {
      light: window.innerWidth < PHONE_MAX_WIDTH,
      onCreases: (amount) => {
        paper.setCreases(amount)
        if (amount > 0) revealContent()
      },
    })
    scene.play({ onDone: finish })
  } catch {
    finish()
  }
}

replayButton.addEventListener('click', playIntro)

if (document.documentElement.classList.contains(HIDE_CLASS)) {
  playIntro()
} else {
  introCanvas.hidden = true
}

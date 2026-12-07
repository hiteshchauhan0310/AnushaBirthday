import { EffectComposer, Bloom, Vignette, Noise, DepthOfField } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import type { Quality } from '../../utils/env'

interface Props {
  quality: Quality
  bloom?: number
  focus?: number
  dof?: boolean
  vignette?: number
  grain?: number
}

export function PostFX({ quality, bloom = 0.9, focus = 5, dof = true, vignette = 0.62, grain = 0.07 }: Props) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom intensity={bloom} luminanceThreshold={0.62} luminanceSmoothing={0.35} mipmapBlur radius={0.78} />
      {quality.dof && dof ? <DepthOfField worldFocusDistance={focus} worldFocusRange={2.4} bokehScale={1.6} height={480} /> : <></>}
      <Vignette eskil={false} offset={0.2} darkness={vignette} />
      <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={grain} premultiply />
    </EffectComposer>
  )
}

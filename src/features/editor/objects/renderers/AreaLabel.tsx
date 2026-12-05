import { Text } from 'react-konva'
import { useEditorStore } from '../../state/useEditorStore'

/** Tamanho do rótulo na tela, em px, qualquer que seja o zoom. */
const SCREEN_PX = 12

/** Nome de uma área no centro do retângulo. Mantém tamanho constante na tela (12 px), corta com
 * reticências numa linha só e some quando nem três letras cabem — nunca aparece picotado. */
export function AreaLabel({ text, widthPx, lengthPx, color }: { text: string; widthPx: number; lengthPx: number; color: string }) {
  const zoom = useEditorStore((s) => s.camera.zoom) || 1
  const fs = SCREEN_PX / zoom
  const pad = 4 / zoom
  if (widthPx - pad * 2 < fs * 2.2 || lengthPx < fs * 1.3) return null
  return (
    <Text
      text={text}
      x={pad}
      width={widthPx - pad * 2}
      height={lengthPx}
      align="center"
      verticalAlign="middle"
      wrap="none"
      ellipsis
      fill={color}
      fontStyle="600"
      fontSize={fs}
      listening={false}
    />
  )
}

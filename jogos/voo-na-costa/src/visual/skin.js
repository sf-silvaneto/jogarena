import * as T from 'three'

// Scenery and effects use display-space values. Surface lighting from Three
// is linear. Apply the same conversion for the canvas and the impact buffer.
export function displayMetal(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <colorspace_fragment>',
    'gl_FragColor=sRGBTransferOETF(gl_FragColor);',
  )
}

/** As cores vem gravadas em cada ponto do modelo (ver coatings.js). */
export function skin() {
  const variants = new Map()
  function apply(node) {
    const source = node.material
    const packed = !!node.geometry.attributes.swatch
    if (!source.isMeshStandardMaterial) return
    if (!packed || ['Canopy', 'Burner'].includes(source.name)) {
      source.onBeforeCompile = displayMetal
      return
    }
    if (!variants.has(source.uuid)) {
      const mat = source.clone()
      mat.onBeforeCompile = (shader) => {
        displayMetal(shader)
        shader.vertexShader =
          'attribute vec4 swatch; attribute vec2 finish; varying vec4 vSwatch; varying vec2 vFinish;\n' +
          shader.vertexShader.replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>\n vSwatch=swatch; vFinish=finish;\n',
          )
        shader.fragmentShader =
          'varying vec4 vSwatch; varying vec2 vFinish;\n' +
          shader.fragmentShader
            .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=vSwatch.rgb+diffuse*vSwatch.a;')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;')
      }
      mat.customProgramCacheKey = () => 'voo-pele-1'
      variants.set(source.uuid, mat)
    }
    node.material = variants.get(source.uuid)
  }
  return { apply }
}

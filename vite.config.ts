import { defineConfig } from 'vitest/config'

// Phaser 3.90 supplies a core entry and compile-time renderer switches.
// Keep its Canvas factories and add the one missing factory used by the board.
export default defineConfig({
  base:'./',
  test:{include:['tests/**/*.test.ts']},
  plugins:[{
    name:'phaser-canvas-core',apply:'build',enforce:'pre',
    config(){return {resolve:{alias:[{find:/^phaser$/,replacement:'phaser/src/phaser-core.js'}]}}},
    transform(code,id){
      if(!id.includes('/phaser/src/')||!id.endsWith('.js'))return
      if(id.endsWith('/phaser-core.js'))code=code.replace('global.Phaser = Phaser;', "require('./gameobjects/container/ContainerFactory');")
      return code.replace(/typeof CANVAS_RENDERER\b/g,'true')
        .replace(/typeof (WEBGL_RENDERER|FEATURE_SOUND|PLUGIN_CAMERA3D|PLUGIN_FBINSTANT)\b/g,'false')
    }
  }]
})

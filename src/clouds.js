import * as T from 'three'
import { randomize } from './surfaces.js'

// Smooth lattice values and cellular distances share one periodic 3D field.
// Only needed for the initial integration, never sampled in the main scene.
function weatherField() {
  const rng = randomize(9231),
    centres = Float32Array.from({ length: 8 * 8 * 8 * 3 }, () => rng() * 0.86 + 0.07)
  const data = new Uint8Array(64 ** 3 * 2)
  let offset = 0
  for (let z = 0; z < 64; z++)
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        let r = 1
        for (let k = (z >> 3) - 1; k <= (z >> 3) + 1; k++) {
          for (let j = (y >> 3) - 1; j <= (y >> 3) + 1; j++) {
            for (let i = (x >> 3) - 1; i <= (x >> 3) + 1; i++) {
              const a = ((i & 7) + 8 * (j & 7) + 64 * (k & 7)) * 3
              const dx = x / 8 - i - centres[a],
                dy = y / 8 - j - centres[a + 1],
                dz = z / 8 - k - centres[a + 2]
              r = Math.min(r, dx * dx + dy * dy + dz * dz)
            }
          }
        }
        data[offset++] = rng() * 256
        data[offset++] = 255 * (1 - Math.sqrt(r))
      }
  const volume = new T.Data3DTexture(data, 64, 64, 64)
  volume.format = T.RGFormat
  volume.wrapR = volume.wrapS = volume.wrapT = T.RepeatWrapping
  volume.minFilter = volume.magFilter = T.LinearFilter
  volume.needsUpdate = true
  return volume
}

// Bake the cloud cover and the two sides' light transmission into a skydome
// once. A separate layer of ice clouds can drift at its own altitude and speed.
export function makeClouds(renderer, lite) {
  const width = Math.min(renderer.capabilities.maxTextureSize, lite ? 2048 : 4096)
  const target = new T.WebGLRenderTarget(width, width / 4, {
    depthBuffer: false,
    wrapS: T.RepeatWrapping,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
  })
  const field = weatherField()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { field: { value: field } },
      defines: { STEPS: lite ? 38 : 72 },
      vertexShader: `varying vec2 tc;
    void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    uniform highp sampler3D field;
    varying vec2 tc;
    float n(vec3 p){
      vec3 f=fract(p);
      return textureLod(field,(floor(p)+f*f*(3.-2.*f)+.5)/64.,0.).r;
    }
    float billow(vec3 p){return textureLod(field,p*.125,0.).g;}
    float body(vec3 p){
      float height=p.y-1.;
      float base=n(p*vec3(.78,.29,.78)+4.9);
      float hill=n(p*vec3(1.96,2.2,1.96)+11.3);
      float clumps=billow(p*vec3(3.1,4.2,3.1));
      return .59*base+.41*hill+.34*(clumps-.48)
         -.566-.51*height-.41*(1.-smoothstep(-.03,.115,height));
    }
    float cirrus(vec3 d){
      vec3 p=d.xzy/max(.12,d.y*.8+.2)*vec3(2.,7.,1.)+3.1;
      p.y+=.8*n(p*.82)+.3*n(p*1.68);
      float cloud=.52*n(p)+.25*n(2.31*p)+.14*n(p*4.81)+.09*n(p*10.1);
      return smoothstep(.48,.86,cloud)*smoothstep(.026,.26,d.y);
    }
    void main(){
      float a=(tc.x-.5)*6.2831853,alt=tc.y*1.5707963;
      vec3 dir=vec3(sin(a)*cos(alt),sin(alt),-cos(a)*cos(alt));
      vec3 side=vec3(cos(a),0.,sin(a));
      vec3 accum=vec3(0.);
      float stepSize=1./float(STEPS);
      float offset=.5;
      if(dir.y>.026){
        for(int i=0;i<STEPS;i++){
          float t=(float(i)+offset)*stepSize;
          float h=1.+t*(.35+.55*t);
          float ds=(.35+1.10*t)*stepSize;
          vec3 p=dir*(h/dir.y);
          float cloud=body(p);
          if(cloud<-.12)continue;
          float edge=.106*(billow(p*7.9)-.48)+.062*(billow(p*16.8)-.48)
                      +.041*(billow(p*35.1)-.48)+.026*(n(p*86.)-.5);
          float density=cloud+edge;
          if(density<.0)continue;
          float absorb=1.-exp(-density*ds*163./pow(dir.y,.44));
          float weight=(1.-accum.r)*absorb;
          vec3 top=p-dir*.019+vec3(0.,.105,0.);
          float v=body(p+vec3(0.,.224,0.));
          float soft=.37*max(0.,v)+.39*max(0.,cloud)-edge*.67+.041*max(0.,1.-(h-1.)*3.4);
          float left=max(0.,body(top-side*.096))*.64+soft;
          float right=max(0.,body(top+side*.096))*.64+soft;
          accum+=weight*vec3(1.,exp(-12.*max(vec2(0.),vec2(left,right))));
          if(accum.r>.995)break;
        }
      }
      gl_FragColor=vec4(accum*smoothstep(.035,.153,dir.y),cirrus(dir));
    }`,
    }),
  )
  const prev = renderer.getRenderTarget()
  try {
    renderer.setRenderTarget(target)
    renderer.render(quad, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1))
  } finally {
    renderer.setRenderTarget(prev)
    quad.material.dispose()
    quad.geometry.dispose()
    field.dispose()
  }
  return target.texture
}

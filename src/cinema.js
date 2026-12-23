import * as T from 'three'

// Separate optical diffusion from surface lighting. The four scales pick up
// sunlit cloud rims, spark trails and lanterns without blurring the actual scene.
export function makeCinema(renderer, lite, front) {
  // On a close portrait, resolve distant scenery into a subtle disk of
  // confusion. Read the live head transforms after animation and LOD updates.
  const portraits = [],
    loc = new T.Vector3(),
    proj = new T.Vector3()
  front.traverse((o) => {
    if (o.isInstancedMesh && o.material.map?.userData.faces) portraits.push(o)
  })
  function focalDistance(camera) {
    if (lite || camera.fov > 48) return 0
    let weight = 0,
      focus = 0
    for (const m of portraits) {
      if (!m.visible || !m.parent.visible) continue
      for (let i = 0; i < m.count; i++) {
        loc
          .fromArray(m.instanceMatrix.array, i * 16 + 12)
          .applyMatrix4(m.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse)
        if (loc.z > -0.41 || loc.z < -3.6) continue
        proj.copy(loc).applyMatrix4(camera.projectionMatrix)
        const score =
          (1 - T.MathUtils.smoothstep(Math.hypot(proj.x, proj.y * 0.75), 0.42, 0.86)) *
          (1 - T.MathUtils.smoothstep(-loc.z, 1.64, 3.6))
        if (score > weight) {
          focus = -loc.z
          weight = score
        }
      }
    }
    return focus
  }
  const target = (samples = 0, depthBuffer = false) =>
    new T.WebGLRenderTarget(1, 1, {
      colorSpace: T.SRGBColorSpace,
      samples,
      depthBuffer,
      generateMipmaps: false,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    })
  const source = target(lite ? 0 : 4, true),
    pyramid = Array.from({ length: 4 }, () => target())
  if (!lite) source.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    plane = new T.PlaneGeometry(2, 2)
  const pass = (uniforms, fragmentShader) => {
    const quad = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        uniforms,
        vertexShader: 'varying vec2 tc; void main(){tc=uv; gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'varying vec2 tc;\n' + fragmentShader,
        depthTest: false,
        depthWrite: false,
      }),
    )
    quad.frustumCulled = false
    return quad
  }
  const diffuse = pass(
    { tex: { value: null }, delta: { value: new T.Vector2() }, first: { value: 0 }, interior: { value: 0 } },
    `
   uniform sampler2D tex;
   uniform vec2 delta;
   uniform float first,interior;
   vec3 sampleGlow(vec2 uv){
     vec3 c=texture2D(tex,uv).rgb;
     if(first<.5)return c;
     float peak=max(c.g,max(c.r,c.b));
     return c*smoothstep(mix(.47,.87,interior),.999,peak)*(.3+.7*max(c.g,.6*c.r));
   }
   void main(){
     vec2 u=vec2(delta.x,0.),v=vec2(0.,delta.y);
     vec3 c=sampleGlow(tc)*4.;
     c+=sampleGlow(tc+u+v)+sampleGlow(tc+u-v)+sampleGlow(tc-u+v)+sampleGlow(tc-u-v);
     c+=(sampleGlow(tc+u)+sampleGlow(tc-u)+sampleGlow(tc+v)+sampleGlow(tc-v))*2.;
     gl_FragColor=vec4(c*.0625,1.);
   }`,
  )
  const grade = pass(
    {
      clipZ: { value: source.depthTexture },
      lens: { value: new T.Vector3() },
      base: { value: source.texture },
      fine: { value: pyramid[0].texture },
      soft: { value: pyramid[1].texture },
      air: { value: pyramid[2].texture },
      halo: { value: pyramid[3].texture },
      night: { value: 0 },
      dusk: { value: 0 },
      interior: { value: 0 },
      dx: { value: new T.Vector2() },
    },
    `
   uniform sampler2D base,fine,soft,air,halo,clipZ;
   uniform vec3 lens;
   float circleOfConfusion(vec2 uv){
     float z=texture2D(clipZ,uv).r;
     float invDist=mix(lens.y,lens.z,z);
     return smoothstep(.11,.98,1.-lens.x*invDist);
   }
   uniform float night,dusk,interior;
   uniform vec2 dx;
   void main(){
    vec3 c=texture2D(base,tc).rgb;
    if(lens.x>.0){
      float blur=circleOfConfusion(tc)*(1.-smoothstep(1.68,3.6,lens.x));
      if(blur>.006){
        vec3 gathered=c;
        float count=1.;
        vec2 disk=vec2(.292,.0);
        for(int i=0;i<16;i++){
          vec2 sampleUV=tc+disk*sqrt(float(i)+.55)*dx*blur*.53;
          float weight=smoothstep(.04,.62,circleOfConfusion(sampleUV));
          gathered+=texture2D(base,sampleUV).rgb*weight;
          count+=weight;
          disk=mat2(-.7374,.6755,-.6755,-.7374)*disk;
        }
        c=gathered/count;
      }
    }
    vec3 bloom=texture2D(fine,tc).rgb*.30+texture2D(soft,tc).rgb*.30+texture2D(air,tc).rgb*.29+texture2D(halo,tc).rgb*.32;
    vec2 axis=vec2(dx.x*1.65,0.);
    vec3 rays=texture2D(soft,tc+axis).rgb+texture2D(soft,tc-axis).rgb;
    bloom+=rays*.060;
    float y=dot(c,vec3(.243,.681,.076));
    vec3 inside=mix(vec3(y),c,.978);
    inside=inside*(1.035-.165*smoothstep(.28,1.,y)) + vec3(.005,.006,.009);
    inside+=bloom*.042;
    float shadows=1.-smoothstep(.018,.39,y);
    vec3 ink=mix(vec3(.004,.009,.031),vec3(.0045,.0085,.027),night);
    c*=mix(vec3(.83,.988,1.115),vec3(1.,.97,1.06),night)*shadows+(1.-shadows)*vec3(1.031,1.022,1.018);
    c=mix(vec3(y),c,1.135+.034*dusk);
    c=max(c,vec3(0.))+ink*shadows*(.3+.7*smoothstep(.0001,.02,y));
    c+=bloom*(.15+.61*night+.165*dusk)*(1.-min(c*.67,vec3(.88)));
    vec3 daylight=vec3(1.025,1.022,1.01);
    c*=mix(daylight,vec3(1.09,1.085,1.136),night);
    c+=vec3(.052,.011,.021)*dusk*smoothstep(.08,.6,y);
    c=mix(c,inside,interior);
    vec2 p=tc-.5;
    c*=1.017-.225*pow(dot(p,p)*1.52,1.5);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
  )
  const dims = new T.Vector2()
  function render(scene, camera, state) {
    renderer.getDrawingBufferSize(dims)
    source.setSize(dims.x, dims.y)
    renderer.setRenderTarget(source)
    renderer.render(scene, camera)
    const stats = renderer.info.render,
      draws = stats.calls,
      tris = stats.triangles
    let prev = source
    for (let i = 0; i < pyramid.length; i++) {
      const dest = pyramid[i],
        d = diffuse.material.uniforms
      dest.setSize(Math.max(1, Math.floor(prev.width / 2)), Math.max(1, Math.floor(prev.height / 2)))
      d.tex.value = prev.texture
      d.delta.value.set(1.37 / prev.width, 1.37 / prev.height)
      d.first.value = i === 0 ? 1 : 0
      d.interior.value = state.interior || 0
      renderer.setRenderTarget(dest)
      renderer.render(diffuse, ortho)
      prev = dest
    }
    const m = grade.material.uniforms
    m.interior.value = state.interior || 0
    m.lens.value.set(
      camera.userData.seascape || state.interior > 0.4 ? 0 : focalDistance(camera),
      1 / camera.near,
      1 / camera.far,
    )
    m.dx.value.set(7 / dims.x, 7 / dims.y)
    m.night.value = state.night
    m.dusk.value = state.dusk
    renderer.setRenderTarget(null)
    renderer.render(grade, ortho)
    stats.calls += draws + 4
    stats.triangles += tris + 8
  }
  return { render }
}

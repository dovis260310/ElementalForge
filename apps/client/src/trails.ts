import * as T from "three";

// A fixed pool of world-space strips. Build the path once per spell and move
// the light along it in the shader. No per-frame mesh or texture allocations.
const segments = 40;
function strip() {
  const geometry = new T.PlaneGeometry(1, 1, segments, 1);
  const points = geometry.getAttribute("position") as T.BufferAttribute;
  const tangent = new T.BufferAttribute(new Float32Array(points.count * 3), 3);
  geometry.setAttribute("tangentDir", tangent);
  points.setUsage(T.DynamicDrawUsage);
  tangent.setUsage(T.DynamicDrawUsage);
  const uniforms = {
    tint: { value: new T.Color() },
    phase: { value: 0 },
    lightning: { value: 0 },
    thickness: { value: 1 },
  };
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      attribute vec3 tangentDir;
      uniform float thickness;
      varying vec2 coord;
      void main() {
        coord=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 side=cross(p.xyz,mat3(modelViewMatrix)*tangentDir);
        float radius=clamp(-p.z*.032,.033,.15)*thickness;
        p.xyz+=side/max(.0001,length(side))*(uv.y*2.-1.)*radius;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      uniform float phase,lightning;
      uniform vec3 tint;
      varying vec2 coord;
      void main() {
        float t=coord.x;
        float behind=phase-t;
        float tail=smoothstep(-.06,.03,behind)*(1.-smoothstep(.02,.86,behind));
        float flash=(1.-smoothstep(.33,1.,phase))*(.78+.22*sin(37.*phase+11.*t));
        float power=mix(tail,flash,lightning);
        float flicker=sin(t*48.-phase*22.)*.10+sin(t*105.+phase*13.)*.06;
        float x=abs(coord.y*2.-1.+flicker*(1.-lightning));
        float core=1.-smoothstep(.02,.16,x);
        float glow=exp(-x*4.5)*(1.-smoothstep(.7,1.,x));
        vec3 light=tint*(glow*1.38+core*.43)+vec3(.68)*core;
        gl_FragColor=vec4(light,power);
      }`,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh, points, tangent, uniforms, start: 0, duration: 0 };
}

export function trails(scene: T.Scene) {
  const pool: ReturnType<typeof strip>[] = [];
  const delta = new T.Vector3();
  function emit(
    curve: (t: number) => T.Vector3,
    color: number,
    now: number,
    travel: number,
    lightning: boolean,
    scale: number,
  ) {
    let track = pool.find((s) => !s.mesh.visible);
    if (!track) {
      if (pool.length >= 24) return;
      track = strip();
      scene.add(track.mesh);
      pool.push(track);
    }
    const { mesh, points, tangent, uniforms } = track;
    track.start = now;
    track.duration = lightning ? 240 : travel;
    mesh.visible = true;
    uniforms.tint.value.setHex(color).convertLinearToSRGB();
    uniforms.lightning.value = Number(lightning);
    uniforms.thickness.value = scale;
    for (let i = 0; i <= segments; i++) {
      const p = curve(i / segments);
      if (lightning && i && i < segments) {
        const r = 0.075 * scale;
        p.x += (Math.random() - 0.5) * r;
        p.y += (Math.random() - 0.5) * r;
        p.z += (Math.random() - 0.5) * r;
      }
      points.setXYZ(i, p.x, p.y, p.z);
      points.setXYZ(i + segments + 1, p.x, p.y, p.z);
    }
    for (let i = 0; i <= segments; i++) {
      const a = Math.max(0, i - 1),
        b = Math.min(i + 1, segments);
      delta
        .set(
          points.getX(b) - points.getX(a),
          points.getY(b) - points.getY(a),
          points.getZ(b) - points.getZ(a),
        )
        .normalize();
      tangent.setXYZ(i, delta.x, delta.y, delta.z);
      tangent.setXYZ(i + segments + 1, delta.x, delta.y, delta.z);
    }
    points.needsUpdate = tangent.needsUpdate = true;
  }
  function update(now: number, active: boolean) {
    for (const s of pool) {
      if (!s.mesh.visible) continue;
      const phase = (now - s.start) / s.duration;
      s.uniforms.phase.value = phase;
      s.mesh.visible =
        active && phase < (s.uniforms.lightning.value ? 1 : 1.86);
    }
  }
  return { emit, update };
}

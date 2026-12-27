import * as T from "three";
import { BOSS_RADIUS, BOSS_WINDUP, type World } from "@elemental-forge/shared";

// One boss can target one spot at a time. The outer rim always marks the
// authoritative damage radius. The inner pulse reaches it on impact.
export function dangerZone(scene: T.Scene) {
  const progress = { value: 0 };
  const circle = new T.Mesh(
    new T.PlaneGeometry(BOSS_RADIUS * 2.2, BOSS_RADIUS * 2.2),
    new T.ShaderMaterial({
      uniforms: { progress },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 coord;
        void main(){
          coord=(uv-.5)*2.2;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec2 coord;
        uniform float progress;
        void main(){
          float d=length(coord);
          float aa=max(.004,fwidth(d));
          float line=1.-smoothstep(.005,.01+aa,abs(d-1.));
          float wave=1.-smoothstep(.006,.016+aa,abs(d-progress));
          float halo=exp(-abs(d-1.)*24.);
          float inside=1.-smoothstep(1.-aa,1.+aa,d);
          float pulse=.5+.5*cos(progress*18.85);
          vec3 rgb=mix(vec3(.94,.08,.015),vec3(1.,.66,.22),line+.36*wave);
          float alpha=inside*(.08+.12*progress+.075*pulse)+halo*.66+line+.44*wave;
          gl_FragColor=vec4(rgb,min(alpha,1.));
        }`,
    }),
  );
  circle.rotation.x = -Math.PI / 2;
  circle.visible = false;
  scene.add(circle);
  return (world?: World) => {
    const boss = world?.enemies.find((e) => e.kind === 3 && e.warning > 0);
    circle.visible = !!boss && world?.phase === "hunt";
    if (!boss) return;
    circle.position.set(boss.aim.x, 0.055, boss.aim.z);
    progress.value = 1 - boss.warning / BOSS_WINDUP;
  };
}

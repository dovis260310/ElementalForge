import * as T from "three";
import { palms } from "@elemental-forge/shared";
import valley from "./art/valley.webp";
import ridge from "./art/ridge.webp";
import gate from "./art/gate.webp";
import trail from "./art/trail.webp";
import grass from "./art/grass.webp";
import palm from "./art/palm.webp";
import { shadow } from "./models";

// Shader textures below contain display-referred WebP colours. Keep them in
// that space from sampling to output, including the late-wave colour grade.
export function forest(scene: T.Scene) {
  const loader = new T.TextureLoader();
  const time = { value: 0 },
    dusk = { value: 0 };
  const sky = new T.Mesh(
    new T.SphereGeometry(95, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        front: { value: loader.load(valley) },
        back: { value: loader.load(gate) },
        sideMap: { value: loader.load(ridge) },
        time,
        dusk,
      },
      vertexShader: `varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `uniform sampler2D front,back,sideMap;
      uniform float time,dusk;
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec2 flatDir=d.xz/max(length(d.xz),.001);
        float x=flatDir.x*(1.+.21*pow(abs(flatDir.x),6.));
        float v=.422+.91*asin(d.y);
        vec2 uv=vec2(.5+.499*x,v);
        float falls=smoothstep(.79,.88,uv.x)*(1.-smoothstep(.915,.96,uv.x))
          *smoothstep(.37,.42,v)*(1.-smoothstep(.66,.76,v));
        uv.y+=falls*.003*sin(uv.y*97.+time*9.+uv.x*163.);
        vec3 a=texture2D(front,uv).rgb;
        vec3 b=texture2D(back,vec2(1.-uv.x,v+.01)).rgb;
        vec3 col=mix(a,b,step(0.,d.z));
        vec3 ridge=texture2D(sideMap,vec2(.5+flatDir.y*.78*sign(d.x),v)).rgb;
        col=mix(col,ridge,1.-smoothstep(.46,.62,abs(flatDir.y)));
        col=mix(col,vec3(.24,.47,.72),smoothstep(.90,1.19,v));
        col*=mix(vec3(1.),vec3(.52,.63,.83),dusk);
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  );
  sky.renderOrder = 9;
  scene.add(sky);
  const earth = loader.load(trail);
  earth.wrapS = earth.wrapT = T.RepeatWrapping;
  earth.anisotropy = 2;
  const ground = new T.Mesh(
    new T.CircleGeometry(38, 64),
    new T.ShaderMaterial({
      uniforms: { earth: { value: earth }, dusk },
      vertexShader: `varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `uniform sampler2D earth;
      uniform float dusk;
      varying vec3 p;
      void main(){
        vec2 q=p.xz;
        vec3 fine=texture2D(earth,q*.24).rgb;
        vec3 coarse=texture2D(earth,mat2(.07,.06,-.06,.07)*q).rgb;
        float edge=abs(q.x-1.05*sin(q.y*.42))+.18*sin(4.*q.y)+coarse.g-.5;
        float meadow=smoothstep(1.05,2.25,edge);
        float light=.87+.1*sin(q.x+.6*q.y)+.12*sin(q.y*1.6-.52*q.x);
        vec3 col=mix(fine,coarse,.24)*light*mix(vec3(1.06,.96,.84),vec3(.79,.78,.38),meadow);
        col=mix(col,vec3(.78,.59,.29),smoothstep(13.,31.,length(q)));
        col*=mix(vec3(1.),vec3(.46,.57,.74),dusk);
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  let seed = 184;
  function random() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647;
  }
  // One instanced mesh. A stable, interleaved order keeps the whole perimeter
  // covered when the adaptive renderer reduces the number of tufts.
  const tufts: number[] = [];
  for (let i = 0; i < 3200; i++) {
    const angle = random() * Math.PI * 2,
      r = 23 * Math.sqrt(random());
    const x = r * Math.sin(angle),
      z = r * Math.cos(angle);
    const edge =
      Math.abs(x - 1.05 * Math.sin(z * 0.42)) + 0.16 * Math.sin(4 * z);
    if (edge < 1.25 && r < 14) continue;
    const size =
      (0.33 + random() * 0.62) *
      (r > 14 ? 1.65 : Math.min(1, (edge - 1.05) * 0.83));
    tufts.push(x, z, size, random());
  }
  const foliage = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  foliage.index = quad.index;
  foliage.setAttribute("position", quad.getAttribute("position"));
  foliage.setAttribute("uv", quad.getAttribute("uv"));
  foliage.setAttribute(
    "tuft",
    new T.InstancedBufferAttribute(new Float32Array(tufts), 4),
  );
  const field = new T.Mesh(
    foliage,
    new T.ShaderMaterial({
      uniforms: { plants: { value: loader.load(grass) }, time, dusk },
      vertexShader: `attribute vec4 tuft;
      varying vec2 coord;
      varying float light;
      uniform float time;
      void main(){
        vec3 p=vec3(tuft.x,-.045,tuft.y);
        vec3 right=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
        float breeze=sin(time*1.52+p.x+p.z*.8);
        p+=right*tuft.z*(position.x*1.08+.09*breeze*uv.y);
        p.y+=uv.y*tuft.z*.81;
        coord=vec2((tuft.w>.78?.505:.005)+.49*(fract(tuft.w*15.)>.67?1.-uv.x:uv.x),.02+.97*uv.y);
        light=.76+.26*tuft.w+.08*breeze;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `uniform sampler2D plants;
      varying vec2 coord;
      varying float light;
      uniform float dusk;
      void main(){
        vec4 c=texture2D(plants,coord);
        if(c.a<.41)discard;
        gl_FragColor=vec4(c.rgb*light*(.58+.42*c.a)*mix(vec3(1.),vec3(.43,.54,.74),dusk),1.);
      }`,
    }),
  );
  field.frustumCulled = false;
  scene.add(field);
  const treeMap = loader.load(palm);
  treeMap.colorSpace = T.SRGBColorSpace;
  const leaves = new T.MeshBasicMaterial({ map: treeMap, alphaTest: 0.36 });
  const trees = palms.map(([x, z, h]) => {
    const m = new T.Mesh(quad, leaves);
    m.scale.set(h * 0.66, h, 1);
    m.position.set(x, h * 0.49, z);
    const shade = shadow(1.8, 3.2);
    shade.position.set(x - 0.6, 0.015, z + 0.32);
    scene.add(m, shade);
    return m;
  });
  scene.add(new T.HemisphereLight(0xffebcd, 0x8499ba, 1.7));
  return {
    density(k: number) {
      foliage.instanceCount = Math.floor((tufts.length / 4) * k);
    },
    update(t: number, camera: T.Camera, wave: number) {
      time.value = t * 0.001;
      dusk.value = wave === 5 ? 1 : Math.max(0, wave - 1) * 0.065;
      sky.position.copy(camera.position);
      leaves.color.setRGB(
        1 - dusk.value * 0.72,
        1 - dusk.value * 0.62,
        1 - dusk.value * 0.49,
      );
      for (const m of trees)
        m.rotation.y = Math.atan2(
          camera.position.x - m.position.x,
          camera.position.z - m.position.z,
        );
    },
  };
}

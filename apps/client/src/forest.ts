import * as T from "three";
import { floorHeight, pines } from "@elemental-forge/shared";
import { cube, rock, gem, cone, disc, part, ring } from "./shapes";

// All solid scenery is fixed, so the depth map only needs one update.
export function forest(scene: T.Scene, renderer: T.WebGLRenderer) {
  let seed = 184;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (colors: number[]) =>
    colors[Math.floor(rand() * colors.length)]!;
  const sky = new T.Mesh(
    new T.SphereGeometry(100, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;void main(){
 vec3 d=normalize(dir);
 float height=smoothstep(-.025,.58,d.y);
 vec3 col=mix(vec3(.76,1.,.95),vec3(.035,.64,.83),height);
 float light=max(dot(d,normalize(vec3(-.55,.58,-.8))),0.);
 gl_FragColor=vec4(col+vec3(.9,.68,.32)*pow(light,13.)*.55+vec3(1.)*smoothstep(.994,.995,light),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  scene.fog = new T.FogExp2(0xc5f5ee, 0.025);
  scene.add(new T.HemisphereLight(0xfffcf4, 0xbac8ee, 1.6));
  const sun = new T.DirectionalLight(0xfff1cc, 2.61);
  sun.position.set(-19, 27, 4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    bottom: -23,
    top: 23,
    near: 1,
    far: 75,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.028;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  scene.add(sun);
  const matte = new T.MeshLambertMaterial({ flatShading: true });
  const batches = new Map<T.BufferGeometry, { mat: T.Matrix4; c: number }[]>();
  const place = (
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
  ) => {
    if (!batches.has(g)) batches.set(g, []);
    batches
      .get(g)!
      .push({
        c,
        mat: new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz)),
          new T.Vector3(w, h, d),
        ),
      });
  };
  const grass = [0xa5db41, 0x92d441, 0x9edb4c, 0x9ed845, 0x94d749, 0x8ac942];
  const stone = [0xe78b79, 0xe0756c, 0xfb9a7e, 0xcd776b];
  const heights = new Map<number, number>();
  const key = (x: number, z: number) => x * 100 + z;
  const shore = (x: number, z: number) =>
    heights.get(key(Math.round(x), Math.round(z))) ?? 0;
  const water = new T.Mesh(
    new T.PlaneGeometry(45, 45),
    new T.MeshBasicMaterial({ color: 0x42dbf7 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.345;
  scene.add(water);
  const sparkles = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({ color: 0xc0ffff }),
    180,
  );
  const foam: T.Vector3[] = [];
  for (let z = -22; z <= 22; z++)
    for (let x = -22; x <= 22; x++) {
      const d = Math.hypot(x, z);
      const wet = floorHeight(x, z) < 0;
      const y = wet
        ? -0.35
        : d < 13.55
          ? Math.floor(rand() * 3) * 0.019
          : Math.min(3, Math.floor((d - 13.35) * 0.67 + rand() * 0.65) * 0.48);
      heights.set(key(x, z), y);
      if (wet) {
        for (
          let i = 0;
          i < 2 && foam.length < sparkles.instanceMatrix.count;
          i++
        )
          foam.push(
            new T.Vector3(
              x + rand() * 0.78 - 0.39,
              -0.331,
              z + rand() * 0.76 - 0.38,
            ),
          );
        continue;
      }
      place(cube, pick(grass), x, y - 0.13, z, 1.002, 0.26, 1.002);
      if (d > 12 || Math.abs(x - 2) < 6)
        place(cube, 0x64858c, x, (y - 1.42) / 2, z, 0.996, y + 0.9, 0.996);
      if (d > 18) continue;
      if (rand() < 0.39) {
        const xx = x + rand() - 0.5,
          zz = z + rand() - 0.5;
        for (let i = -1; i <= 1; i++)
          place(
            cone,
            pick([0x569e2a, 0x79c331, 0xc3e743]),
            xx + i * 0.055,
            y + 0.085,
            zz,
            0.047,
            0.12 + rand() * 0.23,
            0.052,
            -i * 0.49,
          );
        if (rand() < 0.22) {
          const color = pick([0xffed94, 0xfffbde, 0xff88a0, 0xffcd53]);
          for (let i = 0; i < 3; i++)
            place(
              rock,
              color,
              xx + rand() * 0.31 - 0.12,
              y + 0.21 + rand() * 0.11,
              zz + rand() * 0.17,
              0.069,
              0.05,
              0.064,
            );
        }
      }
      if (rand() < 0.135) {
        const size = d > 12 ? 0.38 + rand() * 0.4 : 0.08 + rand() * 0.17;
        for (let k = 0; k < 3; k++) {
          const r = size * (1 - k * 0.32);
          place(
            rock,
            pick(stone),
            x + k * size * 0.81,
            y + r * 0.29,
            z + k * 0.08,
            r * 1.09,
            r * 0.85,
            r,
            0.21,
            rand() * 6,
          );
        }
      }
      if (rand() < 0.36)
        place(
          cube,
          pick(grass),
          x + rand() * 0.4,
          y + 0.02,
          z,
          0.14 + rand() * 0.37,
          0.045,
          0.18 + rand() * 0.24,
          0,
          rand() * 0.35,
        );
    }
  sparkles.count = foam.length;
  sparkles.frustumCulled = false;
  scene.add(sparkles);
  // Stepped pine boughs and asymmetric leaf tips.
  const crown = new T.CylinderGeometry(0.09, 1, 1, 9);
  function pine(x: number, z: number, h: number, detail: boolean) {
    const base = shore(x, z);
    const t = rand() * 6;
    place(
      disc,
      0x664436,
      x,
      base + h * 0.235 - 0.14,
      z,
      h * 0.046,
      h * 0.58,
      h * 0.046,
    );
    const leaf =
      rand() > 0.46
        ? [0x368739, 0x4a9d33, 0x69bd36]
        : [0x1f7741, 0x2e8c3c, 0x4da637];
    for (let i = 0; i < 3; i++) {
      const inner = Math.hypot(x, z) < 13;
      const lift = inner ? 2.04 : 0;
      const foliage = inner ? h * 0.73 : h;
      const r = h * (0.225 - i * 0.039),
        y = base + lift + foliage * ((inner ? 0.183 : 0.366) + i * 0.226);
      place(crown, leaf[i]!, x, y, z, r, 0.365 * foliage, r, 0, t + i * 0.2);
      if (detail)
        for (let j = 0; j < 9; j++) {
          const a = t + (Math.PI * 2 * j) / 9;
          place(
            cone,
            leaf[i]!,
            x + Math.sin(a) * r * 0.76,
            y - foliage * (0.119 + rand() * 0.027),
            z + Math.cos(a) * r * 0.76,
            r * 0.28,
            foliage * 0.16,
            r * 0.28,
            0,
            a,
          );
        }
    }
  }
  const trees: T.Vector2[] = [];
  for (let j = 0; j < 105; j++) {
    const a = 2.4 * j,
      r = 14.7 + rand() * 8.5,
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    if (
      shore(x, z) < 0 ||
      trees.some((p) => p.distanceTo(new T.Vector2(x, z)) < 2.28)
    )
      continue;
    trees.push(new T.Vector2(x, z));
    pine(x, z, 2.8 + rand() * 4.6, r < 19);
  }
  for (const [x, z, h] of pines) pine(x, z, h, true);
  for (let i = 0; i < 88; i++) {
    const a = i * 2.4,
      r = 24 + rand() * 13,
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    place(rock, 0x6db951, x, -1, z, 7, 3 + rand() * 6, 7);
    pine(x, z, 5 + rand() * 6, false);
  }
  const cloud = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      r = 23 + rand() * 11;
    const y = 7 + rand() * 6;
    for (let j = -2; j <= 2; j++)
      place(
        cloud,
        0xfffef4,
        r * Math.sin(a) + j * 1.21,
        y + rand() * 0.5,
        r * Math.cos(a) + rand(),
        2.2,
        2.15 - Math.abs(j) * 0.62,
        1.85,
      );
  }
  for (const [shape, items] of batches) {
    const inst = new T.InstancedMesh(
      shape,
      shape === cloud
        ? new T.MeshLambertMaterial({ emissive: 0x838686 })
        : matte,
      items.length,
    );
    items.forEach(({ mat, c }, i) => {
      inst.setMatrixAt(i, mat);
      inst.setColorAt(i, new T.Color(c));
    });
    inst.receiveShadow = true;
    inst.castShadow = shape !== cloud;
    scene.add(inst);
  }
  // The gate marks the south end. Low boundary stones leave the vista open.
  for (const side of [-1, 1]) {
    part(scene, cube, 0x4a6d76, side * 2.5, 1.8, 14, 0.84, 4.8, 1);
    part(scene, cube, 0xe9ad58, side * 2.5, 4.14, 14, 1.08, 0.24, 1.16);
    part(scene, gem, -0x8ffffa, side * 2.5, 5, 14, 0.34, 0.74, 0.34);
  }
  part(scene, ring, 0xffc661, 0, 2.2, 14, 2.6);
  part(scene, ring, -0x84fff7, 0, 2.2, 14, 2.39, 2.39, 0.32);
  const border = part(scene, ring, -0xffed9e, 0, 0.07, 0, 13, 13, 0.4);
  border.rotation.x = -Math.PI / 2;
  // Thin out the ring cross-section at arena scale.
  border.geometry = new T.TorusGeometry(13, 0.023, 4, 96);
  border.scale.setScalar(1);
  const dummy = new T.Object3D();
  return (time: number, camera: T.Camera) => {
    sky.position.copy(camera.position);
    foam.forEach((p, i) => {
      dummy.position.copy(p);
      dummy.position.z += Math.sin(time * 0.001 + i) * 0.1;
      dummy.scale.set(
        0.155 + 0.133 * Math.sin(time * 0.002 + i * 17),
        0.008,
        0.038,
      );
      dummy.updateMatrix();
      sparkles.setMatrixAt(i, dummy.matrix);
    });
    sparkles.instanceMatrix.needsUpdate = true;
  };
}

import * as T from "three";
import { palms } from "@elemental-forge/shared";
import { cube, gem, disc, part, ring } from "./shapes";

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
 float height=smoothstep(-.03,.42,d.y);
 vec3 col=mix(vec3(1.,.75,.58),vec3(.001,.46,.62),height);
 float light=max(dot(d,normalize(vec3(-.55,.58,-.8))),0.);
 gl_FragColor=vec4(col+vec3(.9,.68,.32)*pow(light,13.)*.55+vec3(1.)*smoothstep(.994,.995,light),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  scene.fog = new T.FogExp2(0xffdbca, 0.0195);
  scene.add(new T.HemisphereLight(0xfff6f9, 0xdeb7e7, 1.68));
  const sun = new T.DirectionalLight(0xffdfaf, 2.84);
  sun.position.set(19, 21, -6);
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
  const pi = Math.PI,
    tau = 2 * pi;
  const round = new T.SphereGeometry(1, 12, 8),
    hill = new T.SphereGeometry(1, 20, 14);
  const rock = new T.IcosahedronGeometry(1, 1);
  const roof = new T.ConeGeometry(1, 1, 24),
    wall = new T.CylinderGeometry(0.91, 1, 1, 24);
  const cloud = new T.SphereGeometry(1, 14, 10);
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: T.Color }[]
  >();
  const put = (
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rz = 0,
    ry = 0,
    rx = 0,
  ) => {
    if (!batches.has(g)) batches.set(g, []);
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
      new T.Vector3(w, h, d),
    );
    batches.get(g)!.push({ matrix: m, color: new T.Color(c) });
  };
  // Smooth pink karst peaks in several layers, with sunlit clouds behind.
  for (let i = 0; i < 43; i++) {
    const a = i * 2.4,
      r = 32 + rand() * 21;
    const h = 8 + rand() * 12;
    put(
      hill,
      pick([0xf39195, 0xe28b86, 0xf3a198, 0xba8198]),
      Math.sin(a) * r,
      -3,
      Math.cos(a) * r,
      4 + rand() * 5,
      h,
      6,
      rand() * 0.26 - 0.13,
    );
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      r = 40 + rand() * 14,
      y = 9 + rand() * 13;
    for (let j = -3; j <= 3; j++)
      put(
        cloud,
        0xfff2e4,
        r * Math.sin(a) + j * 2.4,
        y + rand(),
        r * Math.cos(a) + j * 0.8,
        4,
        2 + rand() * 2 + 4 * (1 - Math.abs(j) / 3),
        3.4,
      );
  }
  // Stone towers with a projecting cornice, arched windows and gold finials.
  const arch = new T.TorusGeometry(1, 0.15, 6, 16, pi);
  function tower(x: number, z: number, s: number, b = 0) {
    function add(
      g: T.BufferGeometry,
      c: number,
      y: number,
      w: number,
      h: number,
      d = w,
    ) {
      put(g, c, x, b + s * y, z, s * w, s * h, s * d);
    }
    add(wall, 0xfe946d, 4, 1.61, 8.7);
    for (const y of [1.6, 5.4, 7.94, 8.25])
      add(disc, 0xbc5452, y, y < 6 ? 1.59 : 1.74, 0.14);
    add(disc, 0xffad65, 8.15, 1.72, 0.15);
    add(roof, 0xffbb18, 9.82, 1.98, 3.2);
    add(roof, 0xffaf16, 11.56, 0.16, 0.94);
    add(round, 0xffdf52, 11.38, 0.19, 0.18);
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9;
      const window = (
        g: T.BufferGeometry,
        c: number,
        r: number,
        y: number,
        w: number,
        h: number,
        d: number,
        u = 0,
      ) => {
        put(
          g,
          c,
          x + s * (Math.sin(a) * r + u * Math.cos(a)),
          b + s * y,
          z + s * (Math.cos(a) * r - u * Math.sin(a)),
          s * w,
          s * h,
          s * d,
          0,
          a,
        );
      };
      for (const y of [4.22, 7.23]) {
        const r = y > 5 ? 1.49 : 1.55;
        window(cube, 0x673c54, r, y - 0.31, 0.55, 0.7, 0.066);
        window(round, 0x673c54, r, y, 0.281, 0.32, 0.05);
        window(arch, 0xffba76, r + 0.065, y, 0.32, 0.37, 0.39);
        window(cube, 0xffae6d, r + 0.065, y - 0.69, 0.76, 0.095, 0.145);
        for (const dir of [-1, 1])
          window(
            cube,
            0xffb578,
            r + 0.035,
            y - 0.31,
            0.063,
            0.7,
            0.095,
            0.3 * dir,
          );
        window(cube, 0xe69466, r + 0.068, y - 0.18, 0.03, 0.91, 0.034);
        window(cube, 0xe69466, r + 0.068, y - 0.2, 0.58, 0.034, 0.034);
      }
    }
  }
  put(hill, 0xfb9586, 3, -4, -34, 4.65, 17, 6, 0.03);
  put(hill, 0xfa9c8b, -1.3, -5, -31, 4.6, 13, 6, -0.16);
  tower(-10.6, -19, 0.969);
  tower(-8.3, -16.5, 0.59);
  tower(-4.8, -26, 0.71);
  tower(16, 13, 1.15);
  tower(-18, 5, 0.84);
  tower(5, 24, 0.83);
  const aqua = new T.TorusGeometry(1, 0.16, 8, 18, pi);
  for (const z of [-21, 21])
    for (let i = 0; i < 6; i++) {
      const x = (z < 0 ? -19 : 3) + i * 2.68;
      put(cube, 0xf38a63, x, 1, z, 0.42, 4.6, 1.02);
      put(aqua, 0xe87962, x + 1.34, 2.87, z, 1.32, 1.3, 3.12);
      put(cube, 0xf18962, x + 1.34, 4.32, z, 2.75, 0.51, 1.05);
      put(cube, 0xffad62, x + 1.34, 4.65, z, 2.76, 0.16, 1.18);
    }
  // The sun-facing edges are ochre. The shaded rock is blue-violet.
  const stones = [0x686285, 0x4b5c7b, 0x655972, 0x886982, 0x786690];
  for (let i = 0; i < 57; i++) {
    const a = i * 2.4,
      r = 17 + rand() * 6,
      x = r * Math.sin(a),
      z = r * Math.cos(a);
    const h = z < 0 && Math.abs(x) < 12 ? 1 + rand() * 1.1 : 1 + rand() * 4;
    put(round, pick(stones), x, -0.6, z, 3, h, 3);
    put(round, 0xe8a125, x, h * 0.84 - 0.54, z, 2.15, h * 0.22, 2.16);
  }
  const ridge = new T.CylinderGeometry(0.83, 1, 1, 10);
  for (const [i, h] of [3.4, 4.7, 5.6, 5.55, 6.3, 5.7, 4.2].entries()) {
    const x = 4.55 + i * 1.85,
      z = -16.4 + Math.sin(i) * 0.52;
    put(ridge, pick(stones), x, h * 0.5 - 1, z, 1.75, h + 2, 1.91);
    put(round, pick(stones), x, h - 0.16, z, 1.48, 0.58, 1.64);
    put(round, 0xf6b334, x, h + 0.22, z, 1.35, 0.37, 1.34);
  }
  const fallX = 7.17;
  for (let i = -4; i <= 4; i++)
    put(
      disc,
      pick([0x36cadd, 0x70efeb, 0x2bd1e9]),
      fallX + i * 0.15,
      2.94,
      -14.18,
      0.135,
      5.95,
      0.13,
      0,
      0,
      0.09,
    );
  put(round, 0x34cbdc, fallX, 0.005, -13.25, 3.25, 0.036, 2.26);
  for (let i = 0; i < 28; i++)
    put(
      round,
      0xc3fffa,
      fallX + rand() * 1.9 - 0.95,
      0.14 + rand() * 0.25,
      -13.82 + rand() * 0.51,
      0.24 + rand() * 0.25,
      0.28,
      0.5,
    );
  const wheel = new T.Group();
  wheel.position.set(fallX, 5.79, -16.9);
  scene.add(wheel);
  for (const z of [-0.35, 0.35]) part(wheel, ring, 0xbc673b, 0, 0, z, 1.49);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    part(
      wheel,
      cube,
      0xdd8241,
      1.47 * Math.cos(a),
      1.47 * Math.sin(a),
      0,
      0.23,
      0.11,
      0.84,
    ).rotation.z = a;
    if (i % 2 === 0)
      part(
        wheel,
        cube,
        0x995031,
        0.72 * Math.cos(a),
        0.72 * Math.sin(a),
        0,
        1.51,
        0.075,
        0.13,
      ).rotation.z = a;
  }
  const cascade = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({ color: 0xc5ffff }),
    24,
  );
  cascade.frustumCulled = false;
  scene.add(cascade);
  // Fronds have a bent central spine with individually cut tips.
  const frond = new T.BufferGeometry(),
    leaf: number[] = [];
  function blade(u: number, v: number) {
    return [u, Math.sin(u * pi) * 0.27 - u * 0.15 - Math.abs(v) * 0.67, v];
  }
  for (let i = 0; i < 14; i++) {
    const a = i / 14,
      b = (i + 1) / 14;
    for (const s of [-1, 1]) {
      const w = s * 0.168 * Math.sin((a + 0.04) * pi) ** 0.65;
      leaf.push(
        ...blade(a, 0),
        ...blade(b, 0),
        ...blade(a + 0.128, w),
        ...blade(a, 0),
        ...blade(a + 0.128, w),
        ...blade(a + 0.053, w * 0.86),
      );
    }
  }
  frond.setAttribute("position", new T.Float32BufferAttribute(leaf, 3));
  frond.computeVertexNormals();
  function palm(x: number, z: number, h: number, y = 0) {
    const tilt = (rand() - 0.5) * 0.18;
    put(wall, 0xa96641, x, y + h * 0.5, z, h * 0.041, h, h * 0.041, tilt);
    const tx = x - h * 0.47 * tilt;
    for (let j = 0; j < 12; j++) {
      const l = h * (0.36 + rand() * 0.19);
      put(
        frond,
        pick([0x699d2b, 0x8fbe24, 0x248350, 0x49a337]),
        tx,
        y + h,
        z,
        l,
        l,
        l,
        j % 2 ? 0.3 : -0.12,
        j * 2.4,
      );
    }
    for (let j = -1; j < 2; j++)
      put(
        round,
        0x92452e,
        tx + j * 0.14,
        y + h - 0.16,
        z + 0.15,
        0.14,
        0.2,
        0.14,
      );
  }
  for (const [x, z, h] of palms) palm(x, z, h);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      x = Math.sin(a) * 15.7,
      z = Math.cos(a) * 15.7;
    if (z < 0 && Math.abs(x) < 11) continue;
    palm(x, z, 3.8 + rand() * 3);
  }
  palm(-11.85, -13.1, 4.8);
  palm(-4.42, -15.6, 2.77);
  palm(13.05, -16, 3.7, 6.4);
  palm(6.2, -16, 2.6, 3.62);
  // Painted footpath with feathered edges, yellow clumps and scattered wildflowers.
  const path = (x: number, z: number) =>
    Math.abs(x - Math.sin(z * 0.57) * 1.08);
  const turf = new T.PlaneGeometry(58, 58, 130, 130),
    attr = turf.attributes.position!,
    tints = [];
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = -attr.getY(i),
      u = path(x, z) + rand() * 0.55;
    const color = new T.Color(0xc77e5d).lerp(
      new T.Color(0xedab2a),
      T.MathUtils.smoothstep(u, 0.88, 1.95),
    );
    color.multiplyScalar(0.89 + rand() * 0.19);
    tints.push(color.r, color.g, color.b);
  }
  turf.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const lawn = new T.Mesh(
    turf,
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  lawn.receiveShadow = true;
  lawn.rotation.x = -pi / 2;
  scene.add(lawn);
  const bunch = new T.BufferGeometry(),
    pts: number[] = [],
    shades: number[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9,
      x = Math.cos(a),
      z = Math.sin(a),
      r = 0.43 * rand(),
      h = 0.49 + rand() * 0.55;
    pts.push(
      x * r - z * 0.11,
      0,
      z * r + x * 0.11,
      x * r + z * 0.11,
      0,
      z * r - x * 0.11,
      x * (r + 0.45),
      h,
      z * (r + 0.45),
    );
    shades.push(0.57, 0.34, 0.24, 0.74, 0.51, 0.3, 1.5, 1.4, 1.2);
  }
  bunch.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  bunch.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  bunch.computeVertexNormals();
  for (let i = 0; i < 9700; i++) {
    const x = rand() * 32 - 16,
      z = rand() * 32 - 16,
      d = Math.hypot(x, z),
      u = path(x, z);
    if (d > 16) continue;
    if (u < 0.74 + rand() * 0.58) {
      if (rand() < 0.16)
        put(
          rock,
          pick([0xe39a68, 0xf4b980, 0xa56353]),
          x,
          0.012,
          z,
          0.045 + rand() * 0.2,
          0.025,
          0.043 + rand() * 0.128,
          0,
          rand() * pi,
        );
      continue;
    }
    const h =
      Math.min(0.44, Math.max(0.09, (u - 0.88) * 0.42)) *
      (0.48 + rand() * 0.81);
    put(
      bunch,
      pick([0xffbf27, 0xf6a31e, 0xffcf32, 0xffd837]),
      x,
      -0.002,
      z,
      0.29,
      h,
      0.29,
      0,
      rand() * pi,
    );
    if (rand() < 0.033) {
      put(
        rock,
        pick([0xffedef, 0xfd5564, 0xfffeaf]),
        x,
        h,
        z,
        0.065,
        0.061,
        0.073,
      );
    }
    if (rand() < 0.016) {
      const r = d > 12 ? 0.6 + rand() * 0.72 : rand() * 0.34 + 0.08;
      put(
        rock,
        pick(stones),
        x,
        0,
        z,
        r * 1.24,
        r * 0.83,
        r,
        0.17,
        rand() * tau,
      );
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      x = 15.4 * Math.sin(a),
      z = 15.4 * Math.cos(a);
    if (z < 0 && Math.abs(x) < 11) continue;
    for (let j = 0; j < 6; j++)
      put(
        round,
        pick([0x25957a, 0x71b533, 0x68a93d, 0x367e5b]),
        x + rand() * 1.8 - 1,
        0.38 + rand() * 0.68,
        z + rand(),
        0.85,
        0.8,
        0.79,
      );
  }
  for (const [g, items] of batches) {
    const mat = new T.MeshLambertMaterial({
      side: g === bunch || g === frond ? T.DoubleSide : T.FrontSide,
      vertexColors: g === bunch,
      emissive: g === cloud ? 0xffc7a3 : g === bunch ? 0x482100 : 0x090314,
      emissiveIntensity: g === cloud ? 0.42 : 0.56,
    });
    const inst = new T.InstancedMesh(g, mat, items.length);
    items.forEach(({ matrix, color }, i) => {
      inst.setMatrixAt(i, matrix);
      inst.setColorAt(i, color);
    });
    inst.receiveShadow = g !== hill && g !== cloud;
    inst.castShadow = inst.receiveShadow && g !== bunch;
    scene.add(inst);
  }
  const gate = part(scene, ring, 0xf7bf67, 0, 2.38, 14, 2.54);
  part(gate, ring, -0x96fcff, 0, 0, 0, 0.932, 0.932, 0.39);
  const border = part(
    scene,
    new T.TorusGeometry(13, 0.029, 5, 128),
    -0xfff0a3,
    0,
    0.12,
    0,
    1,
  );
  border.rotation.x = -pi / 2;
  const dummy = new T.Object3D();
  return (time: number, camera: T.Camera) => {
    sky.position.copy(camera.position);
    wheel.rotation.z = -time * 0.00042;
    for (let i = 0; i < cascade.count; i++) {
      const y = 5.9 - ((time * 0.006 + i * 1.7) % 5.7);
      dummy.position.set(
        fallX + 0.59 * Math.sin(i * 2.4),
        y,
        -13.96 + (y - 3) * 0.09,
      );
      dummy.scale.set(0.027, 0.22 + 0.17 * Math.cos(i), 0.043);
      dummy.rotation.x = 0.09;
      dummy.updateMatrix();
      cascade.setMatrixAt(i, dummy.matrix);
    }
    cascade.instanceMatrix.needsUpdate = true;
  };
}

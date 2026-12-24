import * as THREE from "three";
import { ensureDefaultFonts } from "../../lib/theme";
import { type Flare, type Shot, BEATS, CONSTELLATION, CUE, FPS, H, STAMPS, STRIP, W, canyonZ, direct, mix, out, ramp, stripX } from "./choreo";
import {
  CLOUD_FRAG, CLOUD_VERT, MAX_STARS, POST_FRAG, POST_VERT, SLAB_FRAG, SLAB_VERT,
} from "./glsl";
import { type Lockup, drawOver, measureLockup, zeroFlares } from "./over";
import platesUrl from "./plates.jpg";
import proof from "./proof.json";
import { codeSheet, passSheet, renderSheet, streamSheet } from "./sheets";
import { GAP_X, Z, buildPuffs } from "./world";

const PLATE_COLS = 5;
const PLATE_ROWS = 3;
const ZIP_ROWS = 7;

const loadImage = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

const canvasTexture = (canvas: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
};

const vec4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());

/**
 * Two passes: real 3D geometry lit by one point light into a G-buffer, then a print pass that
 * quantises it. `render(frame)` is a pure function of `frame`.
 */
export class Engine {
  private readonly gl: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(45, W / H, 1, 400);
  private readonly gbuf = new THREE.WebGLRenderTarget(W, H, {
    count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  });
  private readonly postScene = new THREE.Scene();
  private readonly over: CanvasRenderingContext2D;
  private readonly overTex: THREE.CanvasTexture;
  private readonly lockup: Lockup;
  private readonly light = {
    uStar: { value: new THREE.Vector3() },
    uRange: { value: 1 },
    uPower: { value: 1 },
    uDay: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uHole: { value: new THREE.Vector3() },
  };
  private readonly cloud = {
    ...this.light,
    uSplit: { value: 0 },
    uSqueeze: { value: new THREE.Vector4(1, Z.vista, 0, 0) },
    uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() },
    uBack: { value: new THREE.Vector3() },
    uViewProj: { value: new THREE.Matrix4() },
    uFar: { value: 110 },
  };
  private readonly post: Record<string, THREE.IUniform>;
  private readonly fins: THREE.InstancedMesh;
  private readonly code: Array<{ mesh: THREE.Mesh; rip: { value: number }; side: number }>;
  private readonly zip: Array<{ mesh: THREE.Mesh; side: number; y: number }>;
  /** Render 1, render 2, then the merged sheet after 0..4 stamps. */
  private readonly pair: THREE.Mesh[];
  private readonly strip: THREE.InstancedMesh;
  private readonly pass: THREE.Mesh;
  private page: HTMLCanvasElement | null = null;
  private readonly wall: THREE.Mesh[];

  static async create(canvas: HTMLCanvasElement): Promise<Engine> {
    const [plates] = await Promise.all([loadImage(platesUrl), ensureDefaultFonts()]);
    return new Engine(canvas, plates);
  }

  private constructor(canvas: HTMLCanvasElement, plates: HTMLImageElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    this.gl.setPixelRatio(1);
    this.gl.setSize(W, H, false);
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.gl.setClearColor(0x000000, 0);

    const overCanvas = document.createElement("canvas");
    overCanvas.width = W;
    overCanvas.height = H;
    const ctx = overCanvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    this.over = ctx;
    this.lockup = measureLockup(ctx);
    this.overTex = canvasTexture(overCanvas);
    this.overTex.generateMipmaps = false;
    this.overTex.minFilter = THREE.LinearFilter;
    this.overTex.premultiplyAlpha = true;

    this.scene.add(this.buildClouds());
    this.fins = this.buildFins();
    this.scene.add(this.fins);

    const atlas = new THREE.Texture(plates);
    atlas.colorSpace = THREE.NoColorSpace;
    atlas.anisotropy = 8;
    atlas.needsUpdate = true;
    const plateRect = (i: number) =>
      new THREE.Vector4(
        (i % PLATE_COLS) / PLATE_COLS, 1 - (Math.floor(i / PLATE_COLS) + 1) / PLATE_ROWS, 1 / PLATE_COLS, 1 / PLATE_ROWS,
      );

    const sheet = canvasTexture(codeSheet());
    this.code = [-1, 1].map((side) => {
      const rip = { value: 0 };
      const mesh = this.slab(sheet, 29, 16.3, new THREE.Vector4(0, 0, 1, 1), rip);
      return { mesh, rip, side };
    });
    this.zip = Array.from({ length: ZIP_ROWS * 2 }, (_, i) => ({
      mesh: this.slab(atlas, 9.6, 5.4, plateRect(i % 12), undefined, "PLATE"),
      side: i % 2 ? 1 : -1,
      y: (Math.floor(i / 2) - (ZIP_ROWS - 1) / 2) * 5 + (i % 2 ? 1.25 : -1.25),
    }));
    this.pair = [
      renderSheet(plates, "Render 1", 0),
      renderSheet(plates, "Render 2", 0),
      ...[0, ...STAMPS].map((_, i) => renderSheet(plates, "Render 1 = Render 2", i * 4)),
    ].map((sheet) => this.slab(canvasTexture(sheet), 15.8, 18.5));
    this.strip = this.buildStrip();
    this.scene.add(this.strip);
    this.pass = this.slab(canvasTexture(passSheet(plates)), 1, 1);
    this.wall = Array.from({ length: 30 }, (_, i) => this.slab(atlas, 11.2, 6.3, plateRect((i * 5) % 12), undefined, "PLATE"));

    this.post = {
      uSurf: { value: this.gbuf.textures[0] },
      uInk: { value: this.gbuf.textures[1] },
      uOver: { value: this.overTex },
      uCode: { value: canvasTexture(streamSheet()) },
      uWorld: { value: 1 },
      uDay: { value: 0 },
      uCell: { value: 3 },
      uBoil: { value: 0 },
      uStars: { value: vec4s(MAX_STARS) },
      uStarB: { value: vec4s(MAX_STARS) },
      uStarCount: { value: 0 },
      uCut: { value: new THREE.Vector4() },
      uCutOn: { value: 0 },
      uBand: { value: new THREE.Vector4() },
      uBurst: { value: new THREE.Vector4() },
      uBeam: { value: new THREE.Vector4() },
      uBeamOn: { value: 0 },
      uPrint: { value: 0 },
      uGlyph: { value: new THREE.Vector4() },
    };
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: POST_VERT, fragmentShader: POST_FRAG,
        uniforms: this.post, depthTest: false, depthWrite: false,
      }),
    );
    quad.frustumCulled = false;
    this.postScene.add(quad);
  }

  private buildClouds(): THREE.Mesh {
    const { count, puff, cloud } = buildPuffs();
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute("iPuff", new THREE.InstancedBufferAttribute(puff, 4));
    geo.setAttribute("iCloud", new THREE.InstancedBufferAttribute(cloud, 4));
    geo.instanceCount = count;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, uniforms: this.cloud,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  }

  private slabMaterial(map: THREE.Texture | null, rect: THREE.Vector4, rip = { value: 0 }, kind?: "FINS" | "PLATE") {
    return new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: SLAB_VERT, fragmentShader: SLAB_FRAG,
      defines: kind ? { [kind]: 1 } : {},
      uniforms: { ...this.light, uMap: { value: map }, uRect: { value: rect }, uRip: rip },
    });
  }

  private slab(map: THREE.Texture, w: number, h: number, rect = new THREE.Vector4(0, 0, 1, 1), rip?: { value: number }, kind?: "PLATE") {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.slabMaterial(map, rect, rip, kind));
    mesh.scale.set(w, h, 0.7);
    this.scene.add(mesh);
    return mesh;
  }

  /** The track itself as a canyon: fin height is RMS energy at the frame the star passes it. */
  private buildFins(): THREE.InstancedMesh {
    const STEP = 1;
    const from = 351;
    const n = 160;
    const beatFrames = BEATS.beats.map((b) => b * FPS);
    const accent = new Float32Array(n * 2);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geo, this.slabMaterial(null, new THREE.Vector4(), undefined, "FINS"), n * 2);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const f = from + i * STEP;
      const isBeat = beatFrames.some((b) => b >= f - STEP / 2 && b < f + STEP / 2);
      const h = 5 + 34 * proof.energy[f] ** 1.3 + (isBeat ? 3 : 0);
      for (const side of [0, 1]) {
        m.makeScale(isBeat ? 3.4 : 2.2, h, STEP * 1.4 * (isBeat ? 0.9 : 0.5));
        m.setPosition((side ? 1 : -1) * (isBeat ? 8.4 : 9), -13 + h / 2, canyonZ(f));
        mesh.setMatrixAt(i * 2 + side, m);
        accent[i * 2 + side] = isBeat ? 1 : 0;
      }
    }
    geo.setAttribute("iAccent", new THREE.InstancedBufferAttribute(accent, 1));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Pass 1 as 1,050 fins, as tall as each frame has contrast. Blank frames have none, so nothing stands there. */
  private buildStrip(): THREE.InstancedMesh {
    const n = proof.strip.length;
    const accent = new Float32Array(n + 4);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geo, this.slabMaterial(null, new THREE.Vector4(), undefined, "FINS"), n + 4);
    const m = new THREE.Matrix4();
    const put = (i: number, w: number, h: number, d: number, x: number, y: number, z: number) =>
      mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z));
    proof.strip.forEach((v, i) => {
      const h = i >= STRIP.blankFrom ? 0 : 0.6 + 7.4 * v;
      put(i, STRIP.pitch * 0.62, h, 0.8, stripX(i), 0, Z.strip);
    });
    // The marker the searchlight finds: a frame around the frames that are missing.
    const l = stripX(STRIP.blankFrom - 0.5);
    const r = stripX(n - 0.5);
    const T = 0.16;
    put(n, T, 8.4, 0.9, l, 0, Z.strip);
    put(n + 1, T, 8.4, 0.9, r, 0, Z.strip);
    put(n + 2, r - l + T, T, 0.9, (l + r) / 2, 4.2, Z.strip);
    put(n + 3, r - l + T, T, 0.9, (l + r) / 2, -4.2, Z.strip);
    accent.fill(1, n);
    geo.setAttribute("iAccent", new THREE.InstancedBufferAttribute(accent, 1));
    mesh.frustumCulled = false;
    return mesh;
  }

  private pose(f: number, s: Shot) {
    for (const { mesh, rip, side } of this.code) {
      mesh.visible = f >= CUE.launch && f < 374;
      rip.value = s.rip > 0 ? side : 0;
      if (s.rip === 0 && side > 0) mesh.visible = false;
      mesh.position.set(side * s.rip * 24, side * s.rip * -3, Z.code + s.rip * 6);
      mesh.rotation.set(0, -0.06 - side * s.rip * 0.9, side * s.rip * -0.35);
    }
    this.fins.visible = f >= 340 && f < 466;
    for (const { mesh, side, y } of this.zip) {
      mesh.visible = f >= CUE.unzip && f < 520;
      const open = Math.min(1, Math.max(0, (s.star[1] - y + 1.5) / 8)) * (f >= 463 ? 1 : 0);
      const o = f >= 497 ? 1 : 1 - (1 - open) ** 3;
      mesh.position.set(side * (3.9 + o * 5.8), y, Z.zip + o * 2.4);
      mesh.rotation.set(0, side * -0.72 * o, side * o * -0.09);
    }
    // Two renders slam into one sheet on the snare; the hash they share is stamped into it.
    const shut = ramp(f, CUE.lock - 4, CUE.snare) ** 2;
    const stamped = STAMPS.filter((at) => f >= at).length;
    const hit = f - (stamped ? STAMPS[stamped - 1] : CUE.snare);
    const jolt = 1 - ramp(f, f - hit, f - hit + 8, out);
    this.pair.forEach((mesh, i) => {
      const merged = i > 1;
      const side = i === 0 ? -1 : 1;
      mesh.visible = merged ? f >= CUE.snare && f < 576 && i - 2 === stamped : f >= CUE.lock - 4 && f < CUE.snare;
      mesh.position.set(merged ? 0 : side * (1 - shut) * 34, 0, Z.pair + (merged ? jolt * 1.5 : side * 0.4));
      mesh.rotation.set(0, merged ? 0.07 : side * (1 - shut) * -0.9, merged ? jolt * (stamped % 2 ? 0.035 : -0.035) : 0);
    });
    this.strip.visible = f >= CUE.call - 3 && f < CUE.code;
    const fill = ramp(f, 619, 631, out);
    this.pass.visible = f >= 619 && f < CUE.code;
    this.pass.position.set(GAP_X, 0, Z.strip + 0.7);
    this.pass.scale.set(1.04 + fill * 18.9, 8.2 + fill * 3, 0.4);
    const scroll = Math.min(1, Math.max(0, (f - 744) / 41));
    const eased = scroll * scroll * (3 - 2 * scroll);
    this.wall.forEach((mesh, i) => {
      mesh.visible = f >= 744 && f < CUE.pause;
      const col = i % 3;
      const row = Math.floor(i / 3);
      mesh.position.set(s.look[0] + (col - 1) * 12.4, s.look[1] - 20 - row * 7.4 + eased * 100 + (col === 1 ? 2.2 : 0), Z.surf + 9);
    });
  }

  render(frame: number) {
    const f = Math.min(frame, CUE.hold);
    if (f >= CUE.crack && f < CUE.crack + 24 && !this.page) {
      this.paint(CUE.crack - 1, false);
      const page = document.createElement("canvas");
      page.width = W;
      page.height = H;
      page.getContext("2d")?.drawImage(this.gl.domElement, 0, 0);
      this.page = page;
    }
    this.paint(f, true);
  }

  private paint(f: number, withOver: boolean) {
    const s = direct(f);
    const { camera, light, cloud, post } = this;

    camera.position.set(...s.cam);
    camera.up.set(0, 1, 0);
    camera.lookAt(...s.look);
    camera.updateMatrixWorld();
    light.uStar.value.set(...s.star);
    light.uRange.value = s.range;
    light.uPower.value = s.power;
    light.uDay.value = s.day;
    light.uEye.value.copy(camera.position);
    // The tear opens where the star is seen against the sheet, not where it floats in front of it.
    const sheetZ = f < CUE.find ? Z.pair + 0.35 : Z.strip + 0.9;
    const reach = (sheetZ - s.cam[2]) / (s.star[2] - s.cam[2]);
    light.uHole.value.set(mix(s.cam[0], s.star[0], reach), mix(s.cam[1], s.star[1], reach), s.hole);
    camera.matrixWorld.extractBasis(cloud.uRight.value, cloud.uUp.value, cloud.uBack.value);
    cloud.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    cloud.uSplit.value = s.split;
    cloud.uSqueeze.value.x = s.squeeze;

    if (s.world > 0) {
      this.pose(f, s);
      this.gl.setRenderTarget(this.gbuf);
      this.gl.clear();
      this.gl.render(this.scene, camera);
      this.gl.setRenderTarget(null);
    }

    const flares: Flare[] = [...s.flares];
    if (s.hero) {
      const p = light.uStar.value.clone().project(camera);
      const px: [number, number] = [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H];
      const { at, follow = at ? 0 : 1, ...rest } = s.hero;
      const x = at ? at[0] + (px[0] - at[0]) * follow : px[0];
      const y = at ? at[1] + (px[1] - at[1]) * follow : px[1];
      flares.push({ x, y, ...rest });
      const foot = new THREE.Vector3(s.star[0], 0, Z.strip).project(camera);
      const angle = Math.atan2((0.5 - foot.y * 0.5) * H - y, (foot.x * 0.5 + 0.5) * W - x);
      post.uBeam.value.set(x, y, angle, s.beam[0]);
    }
    flares.push(...zeroFlares(f, this.lockup));
    if (flares.length > MAX_STARS) throw new Error(`${flares.length} flares at frame ${f}`);
    flares.forEach((q, i) => {
      post.uStars.value[i].set(q.x, q.y, q.size, q.power);
      post.uStarB.value[i].set(q.rot ?? 0, q.half ?? 0, q.body ?? 0, q.red ? 1 : q.far ? -1 : 0);
    });
    post.uStarCount.value = flares.length;
    post.uWorld.value = s.world;
    post.uDay.value = s.day;
    post.uCell.value = s.cell;
    post.uBoil.value = f >= CUE.crack ? 0 : Math.floor(f / 5);
    post.uCutOn.value = s.cut ? 1 : 0;
    if (s.cut) post.uCut.value.set(...s.cut);
    post.uBand.value.set(s.band?.[0] ?? 0, s.band?.[1] ?? 0, s.band?.[2] ?? 0, s.band ? 1 : 0);
    post.uBurst.value.set(...s.burst);
    post.uBeamOn.value = s.beam[1];
    post.uPrint.value = s.print ? 1 : 0;
    post.uGlyph.value.set(...s.glyph);

    this.over.clearRect(0, 0, W, H);
    if (withOver) drawOver(this.over, f, this.lockup, CONSTELLATION, this.page);
    this.overTex.needsUpdate = true;
    this.gl.render(this.postScene, camera);
  }

  dispose() {
    this.gbuf.dispose();
    this.gl.dispose();
  }
}

import * as THREE from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {getSkinById} from '../../data/zooSkins';

interface AnimalGLBSpec {
  /** Direct CORS-enabled GLB URL (CC0 1.0 Public Domain from mintdotgg/free-3d-models). */
  url: string;
  /** Target real-world visual height in scene meters. */
  targetHeight: number;
  offsetY?: number;
  clipHint?: string;
  rotYOffset?: number;
  isRigged?: boolean;
}

/**
 * Complete 28/28 species realistic PBR GLB catalog (~18k-20k triangles each, full textures).
 * Source: mintdotgg/free-3d-models (CC0 1.0 Universal Public Domain) served via CORS-enabled cdn.mint.gg.
 */
const ANIMAL_GLB_MAP: Record<string, AnimalGLBSpec> = {
  // Big Cats (5)
  bengal_tiger: {
    url: 'https://cdn.mint.gg/owned-artifacts/cd7954f50db13dd25d6dc021d023fbe6e090e0731891b4c1434f1ca4a9d85eca',
    targetHeight: 1.45,
  },
  white_tiger: {
    url: 'https://cdn.mint.gg/owned-artifacts/dd1b743b6dea0cbe3a15bfca59d196c17d67ec603ec23a41dab27aa9d0682e8a',
    targetHeight: 1.45,
  },
  lion: {
    url: 'https://cdn.mint.gg/owned-artifacts/6c6b6d257c7c412f798ee597fbb0dbaad56c1051d07454ef26dbd6666ee14a9f',
    targetHeight: 1.55,
  },
  leopard: {
    url: 'https://cdn.mint.gg/owned-artifacts/90631b8428f5e4b6646737286b827723203fb95eeb33a8d75d9a4731c5131b17',
    targetHeight: 1.25,
  },
  black_panther: {
    url: 'https://cdn.mint.gg/owned-artifacts/76dab9765e37aca821ee3c3da7227043a86e1f3a5718d76ef00c7ece14af459b',
    targetHeight: 1.25,
  },

  // Herbivores & Giants (5)
  elephant: {
    url: 'https://cdn.mint.gg/owned-artifacts/7facdba500d93c529836d7d8174abdef8790973f7080a7bd62f1b4af6ecc9441',
    targetHeight: 3.4,
  },
  giraffe: {
    url: 'https://cdn.mint.gg/owned-artifacts/7b25f727debbfdfc04e67bed18aab5a729476b9e3d2e49dc36debeea2b425937',
    targetHeight: 5.2,
  },
  hippo: {
    url: 'https://cdn.mint.gg/owned-artifacts/8e69cc21ba3968fbd2cc7d5c74557def3f01bce06ca975ca9818d3e4bea102a0',
    targetHeight: 1.75,
  },
  spotted_deer: {
    url: 'https://cdn.mint.gg/owned-artifacts/b1246ecf2e8865a6b5c2f965d2a02202a8db7d0c9248587e8aa660d847444d32',
    targetHeight: 1.65,
  },
  sambar_deer: {
    url: 'https://cdn.mint.gg/owned-artifacts/50115e8ef6f43567c365f639c793163d2d8db146d3cbaebfc5aa4739ce88f387',
    targetHeight: 2.05,
  },

  // Primates (3)
  macaque: {
    url: 'https://cdn.mint.gg/owned-artifacts/33eef60c73ba54acff3108c2394831e23f4450a83599c976baa38e0c0afb9fd0',
    targetHeight: 1.05,
  },
  gibbon: {
    url: 'https://cdn.mint.gg/owned-artifacts/6d51f9f7ca39ca49588611ca3968baec3004e2ba32ff1f6de1619c7ffd890d7e',
    targetHeight: 1.15,
  },
  orangutan: {
    url: 'https://cdn.mint.gg/owned-artifacts/5bebcff53ce81d237906475003631ee649b3d14a2b280c96e6e715689f25be47',
    targetHeight: 1.55,
  },

  // Reptiles & Wetland Birds (6)
  croc: {
    url: 'https://cdn.mint.gg/owned-artifacts/09ec3547e0b7238b99c9486689551d9f2c659ce1a61560dee8b9777161824635',
    targetHeight: 0.85,
  },
  tortoise: {
    url: 'https://cdn.mint.gg/owned-artifacts/ac13780881be0af199b7b7ab72ce167cf775ec341b0a6b30f6ab70a831539302',
    targetHeight: 0.7,
  },
  flamingo: {
    url: 'https://cdn.mint.gg/owned-artifacts/9feec925ceee9fe5d60e863b138b13ce99ae531ea2b4887ea3d0c67522518bf2',
    targetHeight: 1.55,
    offsetY: 0,
  },
  pelican: {
    url: 'https://cdn.mint.gg/owned-artifacts/62d9d14f2749ea645e11d0442919ad9adf9ef0a017f00f8a7177c8dbd43225c3',
    targetHeight: 1.1,
    offsetY: 0,
  },
  painted_stork: {
    url: 'https://cdn.mint.gg/owned-artifacts/867a4e0e018569fca2120704e168258946929ad3feb1da9bdf59201fc24e02c7',
    targetHeight: 1.5,
    offsetY: 0,
  },
  python: {
    url: 'https://cdn.mint.gg/owned-artifacts/c7b9ebfcc1b4b8ed8547cb0236653bf6b2388a5c757be711216f9a0069590d20',
    targetHeight: 0.65,
  },

  // Botanical Flora (4)
  oil_tree: {
    url: 'https://cdn.mint.gg/owned-artifacts/d55f008ccc4aa3a54ff4fe1c19276854b0e44c9d0d7812e0a505668eb8a1888f',
    targetHeight: 10.5,
  },
  orchid: {
    url: 'https://cdn.mint.gg/owned-artifacts/b919e7f0861ffe2fac34906539e489b4fc69fab4c4a127ae86e176787af95a83',
    targetHeight: 1.3,
  },
  cactus: {
    url: 'https://cdn.mint.gg/owned-artifacts/9897506c0e7047107f8884f97c63d37d1c5b833c7461eeaa8cf7a92103e34a41',
    targetHeight: 2.8,
  },
  lotus: {
    url: 'https://cdn.mint.gg/owned-artifacts/e17eb404f2850db8b03a1763665f0c2de73752de90afa16d63b312872f6b3511',
    targetHeight: 0.65,
  },

  // Kids Petting Zoo (5)
  capybara: {
    url: 'https://cdn.mint.gg/owned-artifacts/aa789199239d1b14b86ce73e1fb30849acc3302bbbe8bd377f3051268fe55208',
    targetHeight: 0.9,
  },
  kids_deer: {
    url: 'https://cdn.mint.gg/owned-artifacts/b1246ecf2e8865a6b5c2f965d2a02202a8db7d0c9248587e8aa660d847444d32',
    targetHeight: 1.25,
  },
  bunny: {
    url: 'https://cdn.mint.gg/owned-artifacts/bdc5e306cfba96a92514388f91b006407b9df8f484f34579a137e7a94c54142c',
    targetHeight: 0.55,
  },
  sheep: {
    url: 'https://cdn.mint.gg/owned-artifacts/2f5f158e92fd94b36d9d1197d6dd72eafb7d7c9637c8025b1beae9eae65f1c42',
    targetHeight: 1.15,
  },
  pony: {
    url: 'https://cdn.mint.gg/owned-artifacts/d5123194b88b7c8964da0d72cc4671170edbb94b52da101e60f3cc9037e012fd',
    targetHeight: 1.65,
  },
};

/**
 * Complete World Environment, Characters, Poles, Flora, Water & Enclosure CC0 1.0 PBR GLB Catalog.
 * Source: mintdotgg/free-3d-models (CC0 1.0 Universal Public Domain) served via cdn.mint.gg.
 */
export const WORLD_GLB_URLS = {
  // Player & NPCs
  playerHiker: 'https://cdn.mint.gg/owned-artifacts/f824ca61118fefab8498c39e6122bb1d8bfb8996988d8db64045a63a60049ffe',
  npcGuard: 'https://cdn.mint.gg/owned-artifacts/10730bb717d995d0bd083470745f954527fa23192d38e2669adb6c7629dd7b9e',
  npcGuide: 'https://cdn.mint.gg/owned-artifacts/ee24c2d074fb27861bd30f31d0ec072d7092728c26610d103c30469a889be2fe',
  npcPhotographer: 'https://cdn.mint.gg/owned-artifacts/990aa8a927122be57077d68fde935b3a57b2595bc8440794d1e0e5f2a9a38832',
  npcVendorCart: 'https://cdn.mint.gg/owned-artifacts/17be316f52123ed701b35bbe0ba5046a36655740a50f30444d1ef32d63a5a6e0',
  npcSchoolboy: 'https://cdn.mint.gg/owned-artifacts/16fa54b042e5440bdbf80b8916271d3dd47236fc74d6b3c85694ea718668a202',
  npcSchoolgirl: 'https://cdn.mint.gg/owned-artifacts/2f2311a48b874352bdc36039b3977db275ad808f6952cd46198d20a64375c47e',
  npcStudentBag: 'https://cdn.mint.gg/owned-artifacts/66c8d99b839af75cddbef76475e0fe83a797180613dc67521c7e11ba5d9ef58a',

  // Street Lamps, Lanterns & Park Furniture (cột điện / đèn đường / ghế / bảng chỉ dẫn)
  doubleArmLamp: 'https://cdn.mint.gg/owned-artifacts/b6020ec5bb6423fbd2a24bb745bedcfca675434206800f81020baad36ed54184',
  victorianLamp: 'https://cdn.mint.gg/owned-artifacts/1d7c0de872b9b69e52234a75eec61be2d5886f5cef280c3f2dc44b922e470b21',
  stoneLantern: 'https://cdn.mint.gg/owned-artifacts/df6038231225f4a569d74556c4d618e7721cd70e88ce7c8cc75aae5e90963e92',
  parkBench: 'https://cdn.mint.gg/owned-artifacts/66e577eec77b4728d9ff2c4541b14851ace4871dcd577c421290a394c1372821',
  stoneBench: 'https://cdn.mint.gg/owned-artifacts/b4a9f4e87b2843e14d05270d6d935cf7a5981d439c0ce5ba5be194ca27b7b872',
  trashCan: 'https://cdn.mint.gg/owned-artifacts/d3f4024acd23ef9538e500780459cd20e433b172299193696ea3c24177520726',
  signpost: 'https://cdn.mint.gg/owned-artifacts/8b0be081a4afe65682c91d60177922354aa9fefcd142630b395d0fe7d17a5739',

  // Trees & Bamboo (cây cối)
  banyanTree: 'https://cdn.mint.gg/owned-artifacts/85cd2956507be2e63412a7e22eee3f082cabe1e3debe6d283a94998f8edb24f6',
  arecaPalm: 'https://cdn.mint.gg/owned-artifacts/46b9d0b232f5e3ffcca7efa22f1dc6e5b95d205e4d0fbffbaa6eedb5cc2b7290',
  bottlePalm: 'https://cdn.mint.gg/owned-artifacts/8158a6236cdc5d9184341d67b22e37826fc60fc18ffa59f69de4a199463125db',
  bamboo: 'https://cdn.mint.gg/owned-artifacts/8aeea49c4789c3325166d5f4d303c99895db809c3181271e78d472b11730481f',

  // Grass, Ferns, Shrubs & Flowers (cỏ, dương xỉ, bụi hoa)
  grassClump: 'https://cdn.mint.gg/owned-artifacts/077be4bf3bd1b3c936def37ec4a62ba76c17f3af2a357c3fef8102ff7fa8a75f',
  tallGrass: 'https://cdn.mint.gg/owned-artifacts/d31afba6c5d0ccaf65791e218de1337da6d1ab5812b594e26d4c5e6793adf04b',
  fern: 'https://cdn.mint.gg/owned-artifacts/893cf5117b8ea18f59b5e2c70495f3d4471eafc6caaa0bd0a1cc40d577c94052',
  greenBush: 'https://cdn.mint.gg/owned-artifacts/7f24d750e6eec3422bff592423e9a18f5cb90dbd678d99b40e7deed604fd55e2',
  hydrangea: 'https://cdn.mint.gg/owned-artifacts/95080a2aaa8047e9a22f169a11ab4eba80d29fab8d727f3a2b616428904bc0f5',
  bougainvillea: 'https://cdn.mint.gg/owned-artifacts/d58ca11e91526095b5950b85b2e0953cea233be7507aae2bbdef47df67b0eece',

  // Water, Fountain, Waterfall & Aquatic Wildlife (nước, hồ, đài phun, thác, cá koi, vịt, thiên nga)
  fountain: 'https://cdn.mint.gg/owned-artifacts/27f47c5ad78a138bd48c16f0c6d3c4dab7b22b1e46e916f840cc876d43daf695',
  waterfall: 'https://cdn.mint.gg/owned-artifacts/a4a3067a30ab4406d46f6b9fd6287d9ee8cd2df438a44a11c2745f5c8237a8ee',
  koiFish: 'https://cdn.mint.gg/owned-artifacts/f6bd878c01f6bab0409ed1e839d77287ed1e6f27381259eb8f7b6be2c2584e9e',
  mallardDuck: 'https://cdn.mint.gg/owned-artifacts/6daa67ae2daaee499aa7382aa07ba885f2675a23a7c57d7ba099cbff20492f19',
  whiteSwan: 'https://cdn.mint.gg/owned-artifacts/6d0384ae7cf89f01b184964132d3f1c89f86545b1a51cfa57aca1b387c6a7e68',

  // Enclosures, Boulders, Fences, Shelters, Feed & Kiosk (chuồng thú, chòi gỗ, đá rêu, cỏ khô, hàng rào, quầy)
  mossyBoulder: 'https://cdn.mint.gg/owned-artifacts/f47883dcc9fa02edf1f09decf5de3aa76de17174dd4a2946852038b08f636769',
  limestoneBoulder: 'https://cdn.mint.gg/owned-artifacts/676a0241df5f6226abb32e8eb53682e6c5a960fd851c208535b413e5bd953241',
  gazebo: 'https://cdn.mint.gg/owned-artifacts/cd412ec633778c84953089488424e2fd12087cb00a6c90a6132b2565b52d6971',
  woodenFence: 'https://cdn.mint.gg/owned-artifacts/5cab563ac4c5a76251e7b6613addf7e84f083480d8256cb59433b621112db09a',
  bambooFence: 'https://cdn.mint.gg/owned-artifacts/1bd041051cfd4babd8dea7d3ddd1f05920d11e1884f03c6e91b636eaa36d6d29',
  hayBale: 'https://cdn.mint.gg/owned-artifacts/83e5b5f25c5bba35f628f26ac33a1743f9e85aaf7b8fa60bfabbd3d04f3d0a1f',
  kiosk: 'https://cdn.mint.gg/owned-artifacts/8feb146ce71f240ed78e40e955f34efd4588ef67b0590e3e942bc2c181f8d794',
} as const;

const SIGNPOST_URL = WORLD_GLB_URLS.signpost;

export interface FlyingBirdActor {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

export interface SwimmingActor {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radius: number;
  y: number;
  speed: number;
  phase: number;
  bobAmp: number;
}

const loader = new GLTFLoader();
loader.setCrossOrigin('anonymous');

const gltfCache = new Map<string, Promise<GLTF>>();

// Concurrency-limited download queue so streaming high-detail GLBs never stalls the main render thread
const MAX_CONCURRENT = 2;
let activeLoads = 0;
const loadQueue: Array<() => void> = [];

function runQueuedLoad<T>(task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      activeLoads++;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeLoads--;
          const next = loadQueue.shift();
          if (next) next();
        });
    };
    if (activeLoads < MAX_CONCURRENT) {
      start();
    } else {
      loadQueue.push(start);
    }
  });
}

function loadCachedGLTFUrl(url: string): Promise<GLTF> {
  const existing = gltfCache.get(url);
  if (existing) return existing;
  const promise = runQueuedLoad(
    () =>
      new Promise<GLTF>((resolve, reject) => {
        loader.load(url, resolve, undefined, reject);
      }),
  );
  gltfCache.set(url, promise);
  return promise;
}

function loadCachedLocalGLTF(fileName: string): Promise<GLTF> {
  return loadCachedGLTFUrl(`/assets/zoo/models/${fileName}`);
}

export function hasLocalAnimalGLB(speciesId: string): boolean {
  return Boolean(ANIMAL_GLB_MAP[speciesId]);
}

function normalizeAndMount(
  gltfScene: THREE.Object3D,
  targetHeight: number,
  offsetY = 0,
  rotYOffset = 0,
  castShadow = true,
): THREE.Group {
  const holder = new THREE.Group();
  gltfScene.rotation.y = rotYOffset;
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  gltfScene.scale.setScalar(scale);
  gltfScene.position.set(-center.x * scale, -box.min.y * scale + offsetY, -center.z * scale);

  gltfScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
    }
  });
  holder.add(gltfScene);
  return holder;
}

/** Freeze matrix recalculations on static props/scenery for huge per-frame CPU savings. */
export function freezeStaticObject(root: THREE.Object3D): void {
  root.traverse((obj) => {
    obj.updateMatrix();
    obj.matrixAutoUpdate = false;
  });
}

interface GLBInstanceTransform {
  x: number;
  y?: number;
  z: number;
  height: number;
  rotY: number;
  scaleMul?: number;
}

/**
 * Collapse N repeated copies of a static GLB template into GPU InstancedMesh batches
 * (1 draw call per unique sub-mesh instead of N separate scene-graph objects).
 */
function addStaticGLBInstances(
  scene: THREE.Scene,
  gltfScene: THREE.Object3D,
  transforms: GLBInstanceTransform[],
  castShadow: boolean,
  receiveShadow = true,
): void {
  if (transforms.length === 0) return;

  // Normalize once on a detached wrapper
  const template = gltfScene.clone(true);
  template.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(template);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const unitScale = size.y > 0.001 ? 1 / size.y : 1;
  const normHolder = new THREE.Group();
  template.scale.setScalar(unitScale);
  template.position.set(-center.x * unitScale, -box.min.y * unitScale, -center.z * unitScale);
  normHolder.add(template);
  normHolder.updateMatrixWorld(true);

  const parts: Array<{geom: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; localMat: THREE.Matrix4}> = [];
  normHolder.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry) {
      const localMat = obj.matrixWorld.clone();
      parts.push({
        geom: obj.geometry,
        mat: obj.material,
        localMat,
      });
    }
  });
  if (parts.length === 0) return;

  const parentMat = new THREE.Matrix4();
  const finalMat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);

  for (const part of parts) {
    const inst = new THREE.InstancedMesh(part.geom, part.mat, transforms.length);
    for (let i = 0; i < transforms.length; i++) {
      const tr = transforms[i];
      const s = tr.height * (tr.scaleMul ?? 1);
      pos.set(tr.x, tr.y ?? 0, tr.z);
      quat.setFromAxisAngle(yAxis, tr.rotY);
      scl.set(s, s, s);
      parentMat.compose(pos, quat, scl);
      finalMat.multiplyMatrices(parentMat, part.localMat);
      inst.setMatrixAt(i, finalMat);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    inst.matrixAutoUpdate = false;
    inst.updateMatrix();
    scene.add(inst);
  }
}

function playPreferredClip(
  gltf: GLTF,
  root: THREE.Object3D,
  mixers: THREE.AnimationMixer[],
  clipHint?: string,
): boolean {
  if (!gltf.animations || gltf.animations.length === 0) return false;
  const mixer = new THREE.AnimationMixer(root);
  const hintLower = clipHint?.toLowerCase() ?? '';
  const clip =
    (hintLower
      ? gltf.animations.find((c) => c.name.toLowerCase().includes(hintLower))
      : undefined) ?? gltf.animations[0];
  const action = mixer.clipAction(clip);
  action.play();
  mixer.update(Math.random() * 2.5);
  mixers.push(mixer);
  return true;
}

function replaceChildren(container: THREE.Group, replacement: THREE.Object3D): void {
  while (container.children.length > 0) {
    container.remove(container.children[0]);
  }
  container.add(replacement);
}

/**
 * Swap a species container's children with its verified CC0 realistic PBR GLB model once streamed.
 */
export function upgradeAnimalWithGLB(
  container: THREE.Group,
  speciesId: string,
  mixers: THREE.AnimationMixer[],
  isDisposed: () => boolean,
  castShadow = true,
): void {
  const spec = ANIMAL_GLB_MAP[speciesId];
  if (!spec) return;

  void loadCachedGLTFUrl(spec.url)
    .then((gltf) => {
      if (isDisposed()) return;
      const hasEmbeddedAnim = gltf.animations && gltf.animations.length > 0;
      const cloned =
        spec.isRigged || hasEmbeddedAnim
          ? SkeletonUtils.clone(gltf.scene)
          : gltf.scene.clone(true);
      const mounted = normalizeAndMount(
        cloned,
        spec.targetHeight,
        spec.offsetY ?? 0,
        spec.rotYOffset ?? 0,
        castShadow,
      );
      const spTag = container.userData.animalSpeciesId as string | undefined;
      if (spTag) {
        mounted.traverse((obj) => {
          obj.userData.animalSpeciesId = spTag;
        });
      }
      replaceChildren(container, mounted);
      container.userData.isGLB = true;
      container.userData.hasGLBAnim = playPreferredClip(gltf, cloned, mixers, spec.clipHint);
    })
    .catch(() => {});
}

/**
 * Upgrade the Player Explorer Avatar (and remote teammates) to ANY chosen CC0 3D Skin from ZOO_SKIN_LIBRARY,
 * preserving right-hand held-item anchoring via userData.handAnchor and floating nameplate!
 */
export function upgradePlayerAvatarWithGLB(
  avatar: THREE.Group,
  isDisposed: () => boolean,
  castShadow = true,
  skinId?: string,
): void {
  const skin = getSkinById(skinId);
  if (avatar.userData.loadedSkinId === skin.id || avatar.userData.pendingSkinId === skin.id) return;
  const reqToken = ((avatar.userData.skinReqToken as number | undefined) ?? 0) + 1;
  avatar.userData.skinReqToken = reqToken;
  avatar.userData.pendingSkinId = skin.id;

  void loadCachedGLTFUrl(skin.glbUrl)
    .then((gltf) => {
      if (isDisposed() || avatar.userData.skinReqToken !== reqToken) return;
      const cloned = gltf.scene.clone(true);
      const mounted = normalizeAndMount(cloned, skin.height, 0, 0, castShadow);
      mounted.userData.isSkinBody = true;

      // Remove previous body/limbs while preserving nameplate sprite
      for (let i = avatar.children.length - 1; i >= 0; i--) {
        if (!avatar.children[i].userData.isNameplate) {
          avatar.remove(avatar.children[i]);
        }
      }
      avatar.add(mounted);

      const handAnchor = new THREE.Group();
      handAnchor.position.set(0.36, skin.height * 0.54, 0.26);
      avatar.add(handAnchor);

      avatar.userData.isGLB = true;
      avatar.userData.loadedSkinId = skin.id;
      avatar.userData.pendingSkinId = undefined;
      avatar.userData.skinHeight = skin.height;
      avatar.userData.limbs = undefined;
      avatar.userData.handAnchor = handAnchor;
      avatar.userData.heldItemId = null;
      avatar.userData.heldMesh = undefined;
      avatar.userData.heldMeshParent = undefined;

      const np = avatar.userData.nameplate as THREE.Sprite | undefined;
      if (np) np.position.y = skin.height + 0.52;
    })
    .catch(() => {
      if (avatar.userData.skinReqToken === reqToken) {
        avatar.userData.pendingSkinId = undefined;
      }
    });
}

/** Draw or update a crisp floating 3D nameplate sprite above any player avatar. */
export function updateAvatarNameplate(avatar: THREE.Group, displayName: string, accentColor = '#10B981'): void {
  const key = `${displayName}|${accentColor}`;
  if (avatar.userData.nameplateKey === key) return;
  avatar.userData.nameplateKey = key;

  const prev = avatar.userData.nameplate as THREE.Sprite | undefined;
  if (prev) {
    avatar.remove(prev);
    const mat = prev.material as THREE.SpriteMaterial;
    mat.map?.dispose();
    mat.dispose();
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const label = displayName.trim().slice(0, 24) || 'Du khách';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  const tw = Math.min(440, ctx.measureText(label).width);
  const bw = tw + 68;
  const bx = (canvas.width - bw) / 2;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(bx, 18, bw, 76, 38);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(bx + 32, 56, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, bx + 54, 58, 390);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false});
  const sprite = new THREE.Sprite(mat);
  sprite.userData.isNameplate = true;
  const h = (avatar.userData.skinHeight as number | undefined) ?? 1.88;
  sprite.position.set(0, h + 0.52, 0);
  sprite.scale.set(2.35, 0.52, 1);
  sprite.renderOrder = 20;
  avatar.add(sprite);
  avatar.userData.nameplate = sprite;
}

/** Upgrade a stone bench container to a real carved granite garden bench GLB. */
export function upgradeStoneBenchWithGLB(
  benchContainer: THREE.Group,
  isDisposed: () => boolean,
  castShadow = true,
): void {
  void loadCachedGLTFUrl(WORLD_GLB_URLS.stoneBench)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), 0.94, 0, 0, castShadow);
      mounted.traverse((obj) => {
        if (benchContainer.userData.stoneBenchId !== undefined) {
          obj.userData.stoneBenchId = benchContainer.userData.stoneBenchId;
        }
      });
      replaceChildren(benchContainer, mounted);
    })
    .catch(() => {});
}

/**
 * Upgrade every human NPC in Saigon Zoo to real CC0 1.0 PBR character GLBs.
 */
export function upgradeNPCWithGLB(
  container: THREE.Group,
  role: string,
  mixers: THREE.AnimationMixer[],
  isDisposed: () => boolean,
  castShadow = true,
): void {
  if (role === 'monkey-raider') {
    upgradeAnimalWithGLB(container, 'macaque', mixers, isDisposed, castShadow);
    return;
  }

  if (role === 'students') {
    void Promise.all([
      loadCachedGLTFUrl(WORLD_GLB_URLS.npcSchoolboy),
      loadCachedGLTFUrl(WORLD_GLB_URLS.npcSchoolgirl),
      loadCachedGLTFUrl(WORLD_GLB_URLS.npcStudentBag),
    ])
      .then(([gBoy, gGirl, gBag]) => {
        if (isDisposed()) return;
        const group = new THREE.Group();
        const boy = normalizeAndMount(gBoy.scene.clone(true), 1.48, 0, 0.15, castShadow);
        boy.position.set(-0.78, 0, 0.12);
        const girl = normalizeAndMount(gGirl.scene.clone(true), 1.44, 0, -0.1, castShadow);
        girl.position.set(0.0, 0, 0);
        const bag = normalizeAndMount(gBag.scene.clone(true), 1.56, 0, -0.22, castShadow);
        bag.position.set(0.76, 0, 0.18);
        group.add(boy, girl, bag);
        replaceChildren(container, group);
        container.userData.isGLB = true;
        container.userData.head = undefined;
        container.userData.limbs = undefined;
      })
      .catch(() => {});
    return;
  }

  const map: Record<string, {url: string; height: number}> = {
    guard: {url: WORLD_GLB_URLS.npcGuard, height: 1.9},
    guide: {url: WORLD_GLB_URLS.npcGuide, height: 1.82},
    photographer: {url: WORLD_GLB_URLS.npcPhotographer, height: 1.86},
    vendor: {url: WORLD_GLB_URLS.npcVendorCart, height: 2.08},
  };
  const spec = map[role];
  if (!spec) return;

  void loadCachedGLTFUrl(spec.url)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), spec.height, 0, 0, castShadow);
      replaceChildren(container, mounted);
      container.userData.isGLB = true;
      container.userData.head = undefined;
      container.userData.limbs = undefined;
    })
    .catch(() => {});
}

/**
 * Upgrade a boulevard streetlamp pole container to a real double-arm or Victorian iron lamp GLB.
 */
export function upgradeLampPostWithGLB(
  lampContainer: THREE.Group,
  variant: 'double' | 'victorian' | 'pagoda',
  isDisposed: () => boolean,
  castShadow = true,
): void {
  const url =
    variant === 'double'
      ? WORLD_GLB_URLS.doubleArmLamp
      : variant === 'victorian'
        ? WORLD_GLB_URLS.victorianLamp
        : WORLD_GLB_URLS.stoneLantern;
  const h = variant === 'double' ? 5.2 : variant === 'victorian' ? 4.4 : 1.75;

  void loadCachedGLTFUrl(url)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), h, 0, 0, castShadow);
      replaceChildren(lampContainer, mounted);
    })
    .catch(() => {});
}

/**
 * Upgrade a park bench container to a real wooden slatted park bench GLB.
 */
export function upgradeBenchWithGLB(
  benchContainer: THREE.Group,
  isDisposed: () => boolean,
  castShadow = true,
): void {
  void loadCachedGLTFUrl(WORLD_GLB_URLS.parkBench)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), 0.92, 0, Math.PI / 2, castShadow);
      replaceChildren(benchContainer, mounted);
    })
    .catch(() => {});
}

/**
 * Upgrade a food/sugarcane kiosk station to a real street-food kiosk GLB while preserving click hitboxes.
 */
export function upgradeKioskWithGLB(
  kioskContainer: THREE.Group,
  isDisposed: () => boolean,
  castShadow = true,
): void {
  void loadCachedGLTFUrl(WORLD_GLB_URLS.kiosk)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), 3.6, 0, 0, castShadow);
      mounted.traverse((obj) => {
        obj.userData.stationKind = 'kiosk';
      });
      replaceChildren(kioskContainer, mounted);
    })
    .catch(() => {});
}

/**
 * Upgrade a rain shelter utility prop to a real wooden garden gazebo GLB.
 */
export function upgradeShelterWithGLB(
  shelterContainer: THREE.Group,
  isDisposed: () => boolean,
  castShadow = true,
): void {
  void loadCachedGLTFUrl(WORLD_GLB_URLS.gazebo)
    .then((gltf) => {
      if (isDisposed()) return;
      const mounted = normalizeAndMount(gltf.scene.clone(true), 4.8, 0, 0, castShadow);
      replaceChildren(shelterContainer, mounted);
    })
    .catch(() => {});
}

export interface EnclosurePropTarget {
  x: number;
  z: number;
  radius: number;
  biome: 'savanna' | 'meadow' | 'wetland' | 'petting';
  fenceStyle: 'iron' | 'wood' | 'picket';
}

/**
 * Populate the ENTIRE Saigon Zoo world with verified CC0 GLB models:
 * - Local Quaternius CC0 Palms, Shade Trees, Flowers, Lilypads & Animated Three.js Parrots
 * - Realistic Banyan Trees, Areca Palms, Bottle Palms & Bamboo Groves
 * - Grass Clumps, Tall Wild Grass, Ferns, Green Bushes, Hydrangeas & Bougainvillea
 * - Park Trash Cans, Arrow Signposts & Pagoda Stone Lanterns
 * - Water Features: Stone Garden Fountain, Rocky Waterfall, Mossy Boulders, Koi Fish, Mallard Ducks & White Swans
 * - Enclosure Habitats: Mossy/Limestone Boulders, Hay Bales, Wooden/Bamboo Fence Accents & Tall Grass
 */
export function populateReputableNatureGLBs(
  scene: THREE.Scene,
  mixers: THREE.AnimationMixer[],
  flyingBirds: FlyingBirdActor[],
  swimmingActors: SwimmingActor[],
  enclosures: EnclosurePropTarget[],
  glasshousePos: {x: number; z: number; radius: number},
  isDisposed: () => boolean,
  castShadow: boolean,
  lowPerf = false,
): void {
  // === A. LOCAL CC0 QUATERNIUS & THREE.JS MIT ASSETS (INSTANCED) ===
  void loadCachedLocalGLTF('PalmTree_1.glb')
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -14, z: 128, height: 7.6, rotY: 0.4},
        {x: 14, z: 128, height: 8.2, rotY: 1.9},
        {x: -15, z: 96, height: 7.2, rotY: 2.7},
        {x: 15, z: 96, height: 7.5, rotY: 0.9},
        {x: -32, z: 92, height: 8.4, rotY: 1.2},
        {x: -74, z: 88, height: 7.8, rotY: 2.3},
        {x: -28, z: 12, height: 8.5, rotY: 0.6},
        {x: 28, z: 12, height: 8.1, rotY: 2.9},
        {x: 12, z: -16, height: 7.9, rotY: 1.5},
        {x: -14, z: -18, height: 7.4, rotY: 0.2},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedLocalGLTF('CommonTree_1.glb')
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -38, z: 62, height: 10.5, rotY: 0.7},
        {x: 38, z: 62, height: 9.8, rotY: 2.2},
        {x: -38, z: -42, height: 10.8, rotY: 1.4},
        {x: 38, z: -42, height: 9.6, rotY: 0.3},
        {x: -76, z: 18, height: 10.2, rotY: 2.8},
        {x: 76, z: 56, height: 9.4, rotY: 1.1},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedLocalGLTF('Flowers.glb')
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        spots.push({
          x: glasshousePos.x + Math.cos(a) * (glasshousePos.radius + 2.5),
          z: glasshousePos.z + Math.sin(a) * (glasshousePos.radius + 2.5),
          height: 0.72,
          rotY: a,
        });
      }
      for (let z = -80; z <= 96; z += 18) {
        if (Math.abs(z - 12) < 12) continue;
        for (const sx of [-7.5, 7.5]) {
          spots.push({x: sx, z, height: 0.65, rotY: z * 0.3 + sx});
        }
      }
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedLocalGLTF('Lilypad.glb')
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.25;
        const r = 8 + (i % 4) * 5.2;
        spots.push({
          x: Math.cos(a) * r,
          y: 0.29,
          z: 12 + Math.sin(a) * r,
          height: 0.14,
          rotY: a,
          scaleMul: 1.35 + (i % 3) * 0.35,
        });
      }
      addStaticGLBInstances(scene, gltf.scene, spots, false, false);
    })
    .catch(() => {});

  void loadCachedLocalGLTF('Parrot.glb')
    .then((gltf) => {
      if (isDisposed()) return;
      const configs = [
        {cx: 0, cz: 12, r: 22, h: 11.5, speed: 0.42, phase: 0},
        {cx: 0, cz: 12, r: 26, h: 13.5, speed: 0.34, phase: 2.1},
        {cx: glasshousePos.x, cz: glasshousePos.z, r: 21, h: 12.2, speed: 0.46, phase: 1.0},
        {cx: 108, cz: -68, r: 24, h: 13.0, speed: 0.38, phase: 3.4},
      ];
      configs.forEach((cfg) => {
        const bird = gltf.scene.clone(true);
        const mounted = normalizeAndMount(bird, 1.35, 0, 0, false);
        scene.add(mounted);
        playPreferredClip(gltf, bird, mixers);
        flyingBirds.push({
          group: mounted,
          centerX: cfg.cx,
          centerZ: cfg.cz,
          radius: cfg.r,
          height: cfg.h,
          speed: cfg.speed,
          phase: cfg.phase,
        });
      });
    })
    .catch(() => {});

  // === B. REALISTIC CC0 TREES & BAMBOO (INSTANCED) ===
  void loadCachedGLTFUrl(WORLD_GLB_URLS.banyanTree)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -28, z: 72, height: 12.5, rotY: 0.3},
        {x: 28, z: 72, height: 12.0, rotY: 2.1},
        {x: -30, z: -28, height: 13.2, rotY: 1.4},
        {x: 30, z: -28, height: 12.8, rotY: 4.2},
        {x: -92, z: 42, height: 13.5, rotY: 0.9},
        {x: 92, z: 32, height: 12.4, rotY: 3.3},
        {x: -42, z: -118, height: 12.0, rotY: 2.6},
        {x: 42, z: -118, height: 11.8, rotY: 5.1},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.arecaPalm)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -11, z: 118, height: 5.6, rotY: 0.5},
        {x: 11, z: 118, height: 5.9, rotY: 2.2},
        {x: -11, z: 86, height: 5.4, rotY: 1.1},
        {x: 11, z: 86, height: 5.7, rotY: 3.4},
        {x: -11, z: 46, height: 5.5, rotY: 0.8},
        {x: 11, z: 46, height: 5.8, rotY: 2.9},
        {x: -36, z: 114, height: 5.8, rotY: 1.7},
        {x: -72, z: 114, height: 5.6, rotY: 4.1},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.bottlePalm)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -22, z: 102, height: 5.8, rotY: 0.6},
        {x: 22, z: 102, height: 6.1, rotY: 2.4},
        {x: -26, z: -8, height: 6.2, rotY: 1.5},
        {x: 26, z: -8, height: 5.9, rotY: 3.8},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.bamboo)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -84, z: 70, height: 5.8, rotY: 0.4},
        {x: -88, z: 62, height: 6.2, rotY: 2.1},
        {x: -106, z: 62, height: 5.9, rotY: 1.2},
        {x: 78, z: -26, height: 6.0, rotY: 3.0},
        {x: 80, z: -10, height: 5.6, rotY: 0.9},
        {x: -22, z: -62, height: 5.7, rotY: 2.4},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  // === C. REALISTIC GRASS CLUMPS, FERNS, SHRUBS & FLOWERS (Skipped in Low-Perf to maximize FPS) ===
  if (!lowPerf) {
  void loadCachedGLTFUrl(WORLD_GLB_URLS.grassClump)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let z = -96; z <= 116; z += 14) {
        if (Math.abs(z - 12) < 12) continue;
        for (const sx of [-8.6, 8.6]) {
          spots.push({x: sx + Math.sin(z) * 1.1, z, height: 0.72, rotY: z * 0.7 + sx});
        }
      }
      for (let x = -88; x <= 88; x += 18) {
        if (Math.abs(x) < 18) continue;
        for (const sz of [5.4, 18.6]) {
          spots.push({x, z: sz, height: 0.75, rotY: x * 0.5 + sz});
        }
      }
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.tallGrass)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      enclosures.forEach((enc) => {
        const count = enc.biome === 'savanna' ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + enc.x * 0.05;
          const r = enc.radius * (0.62 + (i % 2) * 0.2);
          spots.push({
            x: enc.x + Math.cos(a) * r,
            y: 0.12,
            z: enc.z + Math.sin(a) * r,
            height: 1.15,
            rotY: a,
          });
        }
      });
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.fern)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = glasshousePos.radius + 1.4;
        spots.push({
          x: glasshousePos.x + Math.cos(a) * r,
          z: glasshousePos.z + Math.sin(a) * r,
          height: 1.05,
          rotY: a,
        });
      }
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.greenBush)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let z = -88; z <= 104; z += 26) {
        if (Math.abs(z - 12) < 15) continue;
        for (const sx of [-9.8, 9.8]) {
          spots.push({x: sx, z, height: 1.35, rotY: z * 0.4 + sx});
        }
      }
      addStaticGLBInstances(scene, gltf.scene, spots, false);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.hydrangea)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -10, z: 124, height: 1.15, rotY: 0.2},
        {x: 10, z: 124, height: 1.15, rotY: 1.4},
        {x: -38, z: 106, height: 1.15, rotY: 2.3},
        {x: -68, z: 106, height: 1.15, rotY: 0.8},
        {x: -12, z: 34, height: 1.15, rotY: 3.1},
        {x: 12, z: 34, height: 1.15, rotY: 4.4},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.bougainvillea)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -12, z: 134, height: 1.85, rotY: 0.5},
        {x: 12, z: 134, height: 1.85, rotY: 2.1},
        {x: -36, z: 86, height: 1.85, rotY: 1.4},
        {x: 18, z: 106, height: 1.85, rotY: 3.5},
        {x: 22, z: 22, height: 1.85, rotY: 0.8},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, false);
    })
    .catch(() => {});
  }

  // === D. WATER FEATURES: FOUNTAIN, WATERFALL, KOI, DUCKS, SWANS & BOULDERS ===
  void loadCachedGLTFUrl(WORLD_GLB_URLS.fountain)
    .then((gltf) => {
      if (isDisposed()) return;
      const pondF = normalizeAndMount(gltf.scene.clone(true), 3.9, 0.15, 0, castShadow);
      pondF.position.set(0, 0, 12);
      freezeStaticObject(pondF);
      scene.add(pondF);

      const plazaF = normalizeAndMount(gltf.scene.clone(true), 2.8, 0, 0.8, castShadow);
      plazaF.position.set(-16, 0, 114);
      freezeStaticObject(plazaF);
      scene.add(plazaF);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.waterfall)
    .then((gltf) => {
      if (isDisposed()) return;
      const wf = normalizeAndMount(gltf.scene.clone(true), 4.2, 0, -Math.PI * 0.35, castShadow);
      wf.position.set(-18, 0, 2);
      freezeStaticObject(wf);
      scene.add(wf);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.whiteSwan)
    .then((gltf) => {
      if (isDisposed()) return;
      [
        {r: 10.5, speed: 0.22, phase: 0.2},
        {r: 13.8, speed: -0.18, phase: 2.7},
      ].forEach((cfg) => {
        const s = normalizeAndMount(gltf.scene.clone(true), 0.92, 0, Math.PI / 2, false);
        scene.add(s);
        swimmingActors.push({
          group: s,
          centerX: 0,
          centerZ: 12,
          radius: cfg.r,
          y: 0.26,
          speed: cfg.speed,
          phase: cfg.phase,
          bobAmp: 0.035,
        });
      });
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.mallardDuck)
    .then((gltf) => {
      if (isDisposed()) return;
      [
        {r: 7.5, speed: 0.34, phase: 1.1},
        {r: 15.2, speed: 0.28, phase: 4.0},
        {r: 11.4, speed: -0.31, phase: 5.2},
      ].forEach((cfg) => {
        const d = normalizeAndMount(gltf.scene.clone(true), 0.56, 0, Math.PI / 2, false);
        scene.add(d);
        swimmingActors.push({
          group: d,
          centerX: 0,
          centerZ: 12,
          radius: cfg.r,
          y: 0.27,
          speed: cfg.speed,
          phase: cfg.phase,
          bobAmp: 0.03,
        });
      });
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.koiFish)
    .then((gltf) => {
      if (isDisposed()) return;
      for (let i = 0; i < 6; i++) {
        const k = normalizeAndMount(gltf.scene.clone(true), 0.42, 0, Math.PI / 2, false);
        scene.add(k);
        swimmingActors.push({
          group: k,
          centerX: 0,
          centerZ: 12,
          radius: 5.5 + (i % 3) * 3.1,
          y: 0.14,
          speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.12),
          phase: (i / 6) * Math.PI * 2,
          bobAmp: 0.02,
        });
      }
    })
    .catch(() => {});

  // === E. PARK PROPS: TRASH CANS, SIGNPOSTS, STONE LANTERNS & VICTORIAN LAMPS (INSTANCED) ===
  void loadCachedGLTFUrl(WORLD_GLB_URLS.trashCan)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: 7.2, z: 60, height: 1.05, rotY: 0},
        {x: 7.2, z: 4, height: 1.05, rotY: 0},
        {x: 7.2, z: -52, height: 1.05, rotY: 0},
        {x: 17.5, z: 108, height: 1.05, rotY: 0},
        {x: 21.5, z: 24, height: 1.05, rotY: 0},
        {x: -32, z: 102, height: 1.05, rotY: 0},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(SIGNPOST_URL)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: 6.8, z: 22, height: 2.5, rotY: 0.3},
        {x: -6.8, z: 98, height: 2.5, rotY: -0.4},
        {x: -32, z: 82, height: 2.5, rotY: 0.9},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.stoneLantern)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -89, z: 80, height: 1.75, rotY: 0},
        {x: -103, z: 80, height: 1.75, rotY: 0},
        {x: -22, z: 12, height: 1.75, rotY: 0},
        {x: 22, z: 12, height: 1.75, rotY: 0},
        {x: 0, z: -10, height: 1.75, rotY: 0},
        {x: 0, z: 34, height: 1.75, rotY: 0},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.victorianLamp)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [
        {x: -34, z: 96, height: 4.4, rotY: 0},
        {x: -74, z: 96, height: 4.4, rotY: 0},
        {x: 18, z: 114, height: 4.4, rotY: 0},
        {x: -18, z: 124, height: 4.4, rotY: 0},
        {x: -48, z: -2, height: 4.4, rotY: 0},
        {x: 48, z: -4, height: 4.4, rotY: 0},
      ];
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  // === F. ENCLOSURE HABITAT PROPS: BOULDERS, HAY BALES & FENCE ACCENTS (INSTANCED) ===
  void loadCachedGLTFUrl(WORLD_GLB_URLS.mossyBoulder)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        spots.push({
          x: Math.cos(a) * 20.5,
          z: 12 + Math.sin(a) * 20.5,
          height: 1.3 + (i % 3) * 0.45,
          rotY: a,
        });
      }
      enclosures.forEach((enc) => {
        for (let i = 0; i < 2; i++) {
          const a = i * Math.PI * 0.8 + enc.z * 0.04;
          const r = enc.radius * 0.45;
          spots.push({
            x: enc.x + Math.cos(a) * r,
            y: 0.12,
            z: enc.z + Math.sin(a) * r,
            height: 1.35 + i * 0.35,
            rotY: a,
          });
        }
      });
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.limestoneBoulder)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots = enclosures
        .filter((e) => e.biome === 'savanna' || e.biome === 'wetland')
        .map((enc) => ({
          x: enc.x - enc.radius * 0.38,
          y: 0.12,
          z: enc.z - enc.radius * 0.35,
          height: 1.85,
          rotY: enc.x * 0.1,
        }));
      addStaticGLBInstances(scene, gltf.scene, spots, castShadow);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.hayBale)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots = enclosures
        .filter((e) => e.biome === 'meadow' || e.biome === 'petting' || e.biome === 'savanna')
        .map((enc) => ({
          x: enc.x - enc.radius * 0.32,
          y: 0.14,
          z: enc.z + enc.radius * 0.2,
          height: 0.95,
          rotY: 0.4,
        }));
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.bambooFence)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      enclosures
        .filter((e) => e.fenceStyle === 'wood')
        .forEach((enc) => {
          for (const side of [-1, 1]) {
            spots.push({
              x: enc.x + side * 4.5,
              y: 0.08,
              z: enc.z + enc.radius + 0.6,
              height: 1.65,
              rotY: side * 0.4,
            });
          }
        });
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});

  void loadCachedGLTFUrl(WORLD_GLB_URLS.woodenFence)
    .then((gltf) => {
      if (isDisposed()) return;
      const spots: GLBInstanceTransform[] = [];
      enclosures
        .filter((e) => e.fenceStyle === 'picket')
        .forEach((enc) => {
          for (const side of [-1, 1]) {
            spots.push({
              x: enc.x + side * 4.2,
              y: 0.06,
              z: enc.z + enc.radius + 0.5,
              height: 1.35,
              rotY: side * 0.25,
            });
          }
        });
      addStaticGLBInstances(scene, gltf.scene, spots, false, true);
    })
    .catch(() => {});
}

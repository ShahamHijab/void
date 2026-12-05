import * as THREE from "three";
import type { OutfitId } from "@/lib/presets";

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();

/** Load (and share) a tiling fabric texture. One Texture per url+repeat so each uploads on its own. */
function tex(url: string, rx = 1, ry = 1): THREE.Texture {
  const key = `${url}|${rx}|${ry}`;
  let t = cache.get(key);
  if (!t) {
    t = loader.load(url);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
}

function cloth(color: string, map?: THREE.Texture, rough = 0.62, sheen = 0.55): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: map ? "#ffffff" : color,
    map: map ?? null,
    roughness: rough,
    metalness: 0,
    sheen,
    sheenColor: new THREE.Color("#fff3df"),
    sheenRoughness: 0.5,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide,
  });
}

export type FabricSet = Record<string, THREE.MeshPhysicalMaterial>;

export function createFabrics(outfit: OutfitId): FabricSet {
  switch (outfit) {
    case "abaya":
      return {
        hijab: cloth("#e6d9bd", undefined, 0.5, 0.9),
        yoke: cloth("#fff", tex("/textures/print-block.png", 1, 1), 0.55),
        skirt: cloth("#fff", tex("/textures/abaya-skirt.png", 1, 1), 0.5, 0.7),
        sleeve: cloth("#fff", tex("/textures/print-block.png", 1, 0.6), 0.55),
        inner: cloth("#efe6d0", undefined, 0.6),
        innerLegs: cloth("#efe6d0", undefined, 0.6),
        shoe: cloth("#e9e1cf", undefined, 0.4),
      };
    case "patchwork":
      return {
        hijab: cloth("#d3b48c", undefined, 0.5, 0.8),
        blouse: cloth("#fff", tex("/textures/blouse-panels.png"), 0.45, 0.8),
        collar: cloth("#e7d4aa", undefined, 0.45),
        sleeve: cloth("#e7d4aa", undefined, 0.42, 0.9),
        skirt: cloth("#fff", tex("/textures/skirt-patch.png"), 0.38, 0.6),
        shoe: cloth("#4b3329", undefined, 0.4),
      };
    case "tunic":
      return {
        hijab: cloth("#cfc6b6", undefined, 0.5, 0.8),
        tunic: cloth("#fff", tex("/textures/tunic-map.png"), 0.45, 0.8),
        yoke: cloth("#fff", tex("/textures/print-lattice-dark.png", 3, 1.2), 0.55),
        puff: cloth("#fff", tex("/textures/print-lattice-dark.png", 2, 1.4), 0.55),
        sleeve: cloth("#ece8c6", undefined, 0.42, 0.9),
        bell: cloth("#ece8c6", undefined, 0.42, 0.9),
        pantsTop: cloth("#fff", tex("/textures/pants-hip.png"), 0.6),
        pantsA: cloth("#fff", tex("/textures/pants-map.png"), 0.6),
        pantsB: cloth("#fff", tex("/textures/pants-map-b.png"), 0.6),
        shoe: cloth("#17110f", undefined, 0.35),
      };
    default:
      return {};
  }
}

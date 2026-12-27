"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { createClothMaps, fabricFinish, paintGarmentCanvas, paintPrintCanvas } from "@/lib/studio-textures";
import { isSideActive, type StudioDesign } from "@/lib/studio";

export type StudioBackdrop = "sky" | "ocean" | "deep";
export type StudioAngle = "front" | "back" | "left" | "right";

export type Studio3DHandle = {
  snapshot: () => string | null;
  setAngle: (angle: StudioAngle) => void;
};

type Props = {
  design: StudioDesign;
  spinning: boolean;
  spinSpeed: number;
  backdrop: StudioBackdrop;
  apiRef: MutableRefObject<Studio3DHandle | null>;
};

const ANGLES: Record<StudioAngle, number> = {
  front: 0,
  right: Math.PI / 2,
  back: Math.PI,
  left: -Math.PI / 2,
};

function skyColour(backdrop: StudioBackdrop) {
  if (backdrop === "ocean") return 0x9fd4ea;
  if (backdrop === "deep") return 0x062033;
  return 0x7ec8f5;
}

function garmentMetrics(garment: StudioDesign["garment"]) {
  if (garment === "hoodie") {
    return { torsoW: 1.72, torsoH: 1.78, torsoD: 0.46, sleeveLen: 0.92, sleeveR: 0.28, drop: 0.18, hood: true };
  }
  if (garment === "jersey") {
    return { torsoW: 1.58, torsoH: 1.7, torsoD: 0.38, sleeveLen: 0.7, sleeveR: 0.24, drop: 0.12, hood: false };
  }
  if (garment === "cap") {
    return { torsoW: 1.2, torsoH: 0.55, torsoD: 1.1, sleeveLen: 0, sleeveR: 0, drop: 0, hood: false };
  }
  if (garment === "tote") {
    return { torsoW: 1.35, torsoH: 1.55, torsoD: 0.28, sleeveLen: 0, sleeveR: 0, drop: 0, hood: false };
  }
  return { torsoW: 1.78, torsoH: 1.72, torsoD: 0.42, sleeveLen: 0.78, sleeveR: 0.3, drop: 0.22, hood: false };
}

function shirtShape(garment: StudioDesign["garment"]) {
  const jersey = garment === "jersey";
  const hoodie = garment === "hoodie";
  const body = jersey ? 0.7 : 0.84;
  const sleeve = jersey ? 1.18 : 1.38;
  const hem = hoodie ? -1.08 : -0.98;
  const shoulder = 0.86;
  const cuff = jersey ? 0.28 : 0.18;
  const shape = new THREE.Shape();
  shape.moveTo(-0.28, 0.98);
  shape.quadraticCurveTo(0, 0.78, 0.28, 0.98);
  shape.lineTo(body, shoulder);
  shape.lineTo(sleeve, 0.58);
  shape.lineTo(sleeve - 0.08, cuff);
  shape.lineTo(body - 0.04, 0.34);
  shape.lineTo(body - 0.02, hem);
  shape.lineTo(-(body - 0.02), hem);
  shape.lineTo(-(body - 0.04), 0.34);
  shape.lineTo(-(sleeve - 0.08), cuff);
  shape.lineTo(-sleeve, 0.58);
  shape.lineTo(-body, shoulder);
  shape.closePath();
  return shape;
}

function createShirtGeometry(garment: StudioDesign["garment"]) {
  const geometry = new THREE.ExtrudeGeometry(shirtShape(garment), {
    depth: garment === "hoodie" ? 0.38 : 0.3,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

function makeCloud() {
  const group = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
  });
  const blobs = [
    [0, 0, 0, 0.55],
    [0.42, 0.08, 0.05, 0.4],
    [-0.4, 0.04, -0.04, 0.38],
    [0.12, 0.22, 0, 0.32],
  ] as const;
  for (const [x, y, z, radius] of blobs) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  return group;
}

export function Studio3DCanvas({ design, spinning, spinSpeed, backdrop, apiRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    garment: THREE.Group;
    clouds: THREE.Group[];
    textures: THREE.Texture[];
    materials: THREE.MeshStandardMaterial[];
    frame: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
    pinch: number;
    targetY: number;
    targetX: number;
    zoom: number;
  } | null>(null);
  const propsRef = useRef({ design, spinning, spinSpeed, backdrop });
  useEffect(() => {
    propsRef.current = { design, spinning, spinSpeed, backdrop };
  }, [design, spinning, spinSpeed, backdrop]);

  useEffect(() => {
    apiRef.current = {
      snapshot: () => stateRef.current?.renderer.domElement.toDataURL("image/png") ?? null,
      setAngle: (angle) => {
        const state = stateRef.current;
        if (!state) return;
        state.targetY = ANGLES[angle];
        state.garment.rotation.y = ANGLES[angle];
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(skyColour(propsRef.current.backdrop));
    scene.fog = new THREE.Fog(skyColour(propsRef.current.backdrop), 8, 18);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.08, 6.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fb8d4, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(2.4, 3.2, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd7f1ff, 0.55);
    fill.position.set(-3, 1.2, 2);
    scene.add(fill);

    const garment = new THREE.Group();
    scene.add(garment);

    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 7; i += 1) {
      const cloud = makeCloud();
      cloud.position.set(-6 + i * 2.1, 1.4 - (i % 3) * 0.7, -3.4 - (i % 2));
      cloud.scale.setScalar(0.9 + (i % 3) * 0.25);
      scene.add(cloud);
      clouds.push(cloud);
    }

    const state = {
      renderer,
      scene,
      camera,
      garment,
      clouds,
      textures: [] as THREE.Texture[],
      materials: [] as THREE.MeshStandardMaterial[],
      frame: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      pinch: 0,
      targetY: 0,
      targetX: 0.04,
      zoom: 6.1,
    };
    stateRef.current = state;

    const resize = () => {
      const width = host.clientWidth || 480;
      const height = host.clientHeight || 560;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const onPointerDown = (event: PointerEvent) => {
      state.dragging = true;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      const dx = event.clientX - state.lastX;
      const dy = event.clientY - state.lastY;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.targetY += dx * 0.01;
      state.targetX = Math.max(-0.45, Math.min(0.45, state.targetX + dy * 0.006));
    };
    const onPointerUp = () => {
      state.dragging = false;
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      state.zoom = Math.max(3.4, Math.min(8.2, state.zoom + event.deltaY * 0.004));
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      const dist = Math.hypot(
        event.touches[0].clientX - event.touches[1].clientX,
        event.touches[0].clientY - event.touches[1].clientY
      );
      if (state.pinch) {
        state.zoom = Math.max(3.4, Math.min(8.2, state.zoom - (dist - state.pinch) * 0.01));
      }
      state.pinch = dist;
    };
    const onTouchEnd = () => {
      state.pinch = 0;
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: true });
    renderer.domElement.addEventListener("touchend", onTouchEnd);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = propsRef.current;
      const colour = skyColour(current.backdrop);
      scene.background = new THREE.Color(colour);
      scene.fog = new THREE.Fog(colour, 8, 18);
      clouds.forEach((cloud, index) => {
        cloud.visible = current.backdrop === "sky";
        cloud.position.x += dt * (0.18 + index * 0.02);
        if (cloud.position.x > 7) cloud.position.x = -7;
      });
      if (current.spinning && !state.dragging) {
        state.targetY += dt * current.spinSpeed;
      }
      garment.rotation.y += (state.targetY - garment.rotation.y) * 0.12;
      garment.rotation.x += (state.targetX - garment.rotation.x) * 0.12;
      garment.position.y = Math.sin(now / 900) * 0.05;
      camera.position.z += (state.zoom - camera.position.z) * 0.12;
      renderer.render(scene, camera);
      state.frame = requestAnimationFrame(tick);
    };
    state.frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(state.frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", onTouchEnd);
      state.textures.forEach((texture) => texture.dispose());
      state.materials.forEach((material) => material.dispose());
      renderer.dispose();
      host.removeChild(renderer.domElement);
      stateRef.current = null;
    };
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    let cancelled = false;

    async function rebuild() {
      const current = stateRef.current;
      if (!current) return;
      const maps = createClothMaps();
      const [front, back, frontPrint, backPrint, leftPrint, rightPrint] = await Promise.all([
        paintGarmentCanvas(design, "front"),
        paintGarmentCanvas(design, "back"),
        paintPrintCanvas(design, "front"),
        paintPrintCanvas(design, "back"),
        paintPrintCanvas(design, "left-sleeve"),
        paintPrintCanvas(design, "right-sleeve"),
      ]);
      if (cancelled || !stateRef.current) return;

      current.textures.forEach((texture) => texture.dispose());
      current.materials.forEach((material) => material.dispose());
      current.textures = [];
      current.materials = [];
      while (current.garment.children.length) {
        const child = current.garment.children[0];
        current.garment.remove(child);
        child.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.geometry.dispose();
          }
        });
      }

      const toTexture = (canvas: HTMLCanvasElement, srgb = true) => {
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        current.textures.push(texture);
        return texture;
      };

      const normalMap = toTexture(maps.normal, false);
      const roughnessMap = toTexture(maps.roughness, false);
      const finish = fabricFinish(design.fabric);
      const material = (canvas: HTMLCanvasElement) => {
        const next = new THREE.MeshStandardMaterial({
          map: toTexture(canvas),
          normalMap,
          roughnessMap,
          roughness: finish.roughness,
          metalness: finish.sheen,
          normalScale: new THREE.Vector2(0.55, 0.55),
        });
        current.materials.push(next);
        return next;
      };
      const solid = (colour: string) => {
        const next = new THREE.MeshStandardMaterial({
          color: colour,
          normalMap,
          roughnessMap,
          roughness: finish.roughness,
          metalness: finish.sheen,
        });
        current.materials.push(next);
        return next;
      };
      const printMaterial = (canvas: HTMLCanvasElement) => {
        const next = new THREE.MeshStandardMaterial({
          map: toTexture(canvas),
          transparent: true,
          depthWrite: false,
          roughness: 0.7,
          metalness: 0.02,
        });
        current.materials.push(next);
        return next;
      };

      const metrics = garmentMetrics(design.garment);
      const cloth = solid(design.garmentColour);

      if (design.garment === "cap") {
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 20, 0, Math.PI * 2, 0, Math.PI / 1.7), material(front));
        crown.position.y = 0.1;
        current.garment.add(crown);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 32), cloth);
        brim.position.set(0, -0.18, 0.28);
        brim.rotation.x = 0.18;
        current.garment.add(brim);
        return;
      }

      if (design.garment === "tote") {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(metrics.torsoW, metrics.torsoH, metrics.torsoD, 8, 10, 2), [
          cloth, cloth, cloth, cloth, material(front), material(back),
        ]);
        current.garment.add(bag);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 10, 24, Math.PI), cloth);
        handle.position.y = metrics.torsoH / 2;
        current.garment.add(handle);
        return;
      }

      const shirt = new THREE.Mesh(createShirtGeometry(design.garment), cloth);
      shirt.scale.setScalar(0.86);
      current.garment.add(shirt);

      shirt.geometry.computeBoundingBox();
      const bounds = shirt.geometry.boundingBox;
      const top = (bounds?.max.y ?? 1) * 0.86;
      const depth = ((bounds?.max.z ?? 0.2) - (bounds?.min.z ?? -0.2)) * 0.86;

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.034, 12, 32),
        solid(design.garmentColour)
      );
      collar.rotation.x = Math.PI / 2.05;
      collar.position.set(0, top - 0.16, 0.01);
      current.garment.add(collar);

      if (isSideActive(design.sides.Front) || isSideActive(design.sides["Left Chest"])) {
        const frontDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.02), printMaterial(frontPrint));
        frontDecal.position.set(0, -0.06, depth / 2 + 0.01);
        current.garment.add(frontDecal);
      }
      if (isSideActive(design.sides.Back)) {
        const backDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.02), printMaterial(backPrint));
        backDecal.position.set(0, -0.06, -(depth / 2 + 0.01));
        backDecal.rotation.y = Math.PI;
        current.garment.add(backDecal);
      }
      if (isSideActive(design.sides["Left Sleeve"])) {
        const leftDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), printMaterial(leftPrint));
        leftDecal.position.set(-0.98, 0.26, depth / 2 + 0.01);
        current.garment.add(leftDecal);
      }
      if (isSideActive(design.sides["Right Sleeve"])) {
        const rightDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), printMaterial(rightPrint));
        rightDecal.position.set(0.98, 0.26, depth / 2 + 0.01);
        current.garment.add(rightDecal);
      }

      const hem = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, depth + 0.015), cloth);
      hem.position.y = (bounds?.min.y ?? -1) * 0.86 + 0.03;
      current.garment.add(hem);

      if (metrics.hood) {
        const hood = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 1.55),
          cloth
        );
        hood.position.set(0, top + 0.08, -0.16);
        hood.rotation.x = 0.55;
        current.garment.add(hood);
      }
    }

    void rebuild();
    return () => {
      cancelled = true;
    };
  }, [design]);

  return <div ref={hostRef} className="h-full w-full" />;
}

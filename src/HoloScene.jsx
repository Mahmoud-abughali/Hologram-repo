import { useEffect, useRef } from "react";
import * as THREE from "three";
import { holoMaterial, time } from "./hologram.js";
import { makeTexture } from "./textures.js";

function makeBook(book) {
  const group = new THREE.Group();
  const plane = new THREE.PlaneGeometry(2, 3);
  const line = new THREE.LineBasicMaterial({ color: book.color });

  const page = new THREE.Mesh(plane, holoMaterial(makeTexture(book, "page"), book.color));
  page.position.z = 0.14;
  page.visible = false;

  const box = new THREE.BoxGeometry(2, 3, 0.3);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), line);
  box.dispose();

  // الغلاف يدور حول الكعب (يمين، كالكتاب العربي)
  const hinge = new THREE.Group();
  hinge.position.set(1, 0, 0.17);
  const cover = new THREE.Mesh(plane, holoMaterial(makeTexture(book, "cover"), book.color));
  cover.position.x = -1;
  hinge.add(cover);

  group.add(page, edges, hinge);
  group.userData = { id: book.id, hinge, page };
  return group;
}

function disposeAll(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    o.material?.uniforms?.map.value.dispose();
    o.material?.dispose();
  });
}

export default function HoloScene({ books, selectedId, onSelect }) {
  const mount = useRef(null);
  const shelf = useRef(null);
  const state = useRef({ selectedId, onSelect });
  state.current = { selectedId, onSelect };

  useEffect(() => {
    const el = mount.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    const books3d = new THREE.Group();
    shelf.current = books3d;
    scene.add(books3d);

    // منصة الإسقاط
    const base = new THREE.PolarGridHelper(5, 16, 6, 64, 0x3df2ff, 0x1b6d99);
    base.position.y = -2.2;
    base.material.transparent = true;
    base.material.opacity = 0.45;
    scene.add(base);

    const dots = new THREE.BufferGeometry();
    dots.setAttribute("position", new THREE.BufferAttribute(
      Float32Array.from({ length: 900 }, (_, i) => (Math.random() - 0.5) * (i % 3 === 1 ? 6 : 11)), 3));
    const particles = new THREE.Points(dots, new THREE.PointsMaterial({ color: 0x3df2ff, size: 0.025, transparent: true, opacity: 0.7 }));
    scene.add(particles);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let angle = 0, drag = null;
    const ray = new THREE.Raycaster();
    const down = (e) => { drag = { x: e.clientX, start: e.clientX }; el.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (!drag || state.current.selectedId) return;
      angle += (e.clientX - drag.x) * 0.008;
      drag.x = e.clientX;
    };
    const up = (e) => {
      const click = drag && Math.abs(e.clientX - drag.start) < 6;
      drag = null;
      if (!click) return;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      let o = ray.intersectObjects(books3d.children.filter((b) => b.visible), true)[0]?.object;
      while (o && !o.userData.id) o = o.parent;
      if (o) state.current.onSelect(o.userData.id);
    };
    const cancel = () => (drag = null);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = new THREE.Vector3();
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const k = 1 - Math.exp(-6 * dt);
      const sel = state.current.selectedId;
      if (!calm) { time.value = t; particles.rotation.y = t * 0.03; }
      if (!sel && !drag && !calm) angle += dt * 0.15;

      const n = books3d.children.length;
      const radius = Math.max(3, n * 0.42);
      books3d.children.forEach((b, i) => {
        const a = angle + (i / n) * Math.PI * 2;
        const open = b.userData.id === sel;
        b.visible = !sel || open;
        b.userData.page.visible = open;
        if (open) target.set(camera.aspect < 1 ? -0.9 : -1, 0, 1);
        else target.set(Math.sin(a) * radius, calm ? 0 : Math.sin(t + i) * 0.12, Math.cos(a) * radius - radius);
        b.position.lerp(target, k);
        const turn = open ? 0 : Math.atan2(Math.sin(a), Math.cos(a));
        b.rotation.y += (turn - b.rotation.y) * k;
        b.userData.hinge.rotation.y += ((open ? Math.PI * 0.9 : 0) - b.userData.hinge.rotation.y) * k;
      });

      // أبعد الكاميرا على الشاشات الضيقة
      const dist = (sel ? 6.5 : 8) / Math.min(1, camera.aspect * (sel ? 1.2 : 1.4));
      camera.position.z += (dist - camera.position.z) * k;
      camera.position.y = 0.8;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      disposeAll(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const group = shelf.current;
    group.add(...books.map(makeBook));
    return () => { disposeAll(group); group.clear(); };
  }, [books]);

  return <div ref={mount} className="canvas" role="img" aria-label="عرض ثلاثي الأبعاد للكتب" />;
}

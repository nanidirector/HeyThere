import { useEffect, useRef } from "react";
import * as T from "three";

export default function BubbleHero({ paused }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
    });

    if (!gl) return;

    let renderer;

    try {
      renderer = new T.WebGLRenderer({
        canvas,
        context: gl,
        alpha: true,
      });
    } catch {
      return;
    }

    // Create the 3D scene

    const scene = new T.Scene();

    // Create the camera

    const camera = new T.OrthographicCamera(
      -3,
      3,
      3,
      -3,
      0.1,
      30
    );

    camera.position.z = 10;

    // Lighting

    const light = new T.DirectionalLight(
      0xffffff,
      2.5
    );

    light.position.set(-4, 6, 5);

    scene.add(
      light,
      new T.HemisphereLight(
        0xffffff,
        0x809de5,
        2.1
      )
    );

    // Materials

    const blue = new T.MeshStandardMaterial({
      color: 0x1953dc,
      roughness: 0.32,
    });

    const white = new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
    });

    // Draw the message bubble shape

    const shape = new T.Shape();

    shape.moveTo(-1.05, 1);

    shape.lineTo(1.05, 1);

    shape.quadraticCurveTo(
      1.8,
      1,
      1.8,
      0.25
    );

    shape.lineTo(1.8, -0.25);

    shape.quadraticCurveTo(
      1.8,
      -1,
      1.05,
      -1
    );

    shape.lineTo(-0.52, -1);

    shape.lineTo(-1.23, -1.46);

    shape.lineTo(-1.13, -1);

    shape.quadraticCurveTo(
      -1.8,
      -1,
      -1.8,
      -0.25
    );

    shape.lineTo(-1.8, 0.25);

    shape.quadraticCurveTo(
      -1.8,
      1,
      -1.05,
      1
    );

    // Convert a flat shape into a 3D object

    function solid(path, material, bevel) {
      const geometry = new T.ExtrudeGeometry(
        path,
        {
          depth: 0.24,
          bevelSize: bevel,
          bevelThickness: bevel,
          bevelSegments: 8,
        }
      );

      return new T.Mesh(geometry, material);
    }

    // Main blue bubble

    const back = solid(shape, blue, 0.14);

    // Smaller white bubble

    const front = solid(shape, white, 0.14);

    back.position.set(-0.62, 0.68, 0);

    front.position.set(1.1, -0.89, 1.45);

    front.scale.set(
      -0.68,
      0.68,
      0.68
    );

    scene.add(back, front);

    // Animated typing dots

    const dots = [-0.72, 0, 0.72].map((x) => {
      const dot = new T.Mesh(
        new T.SphereGeometry(
          0.21,
          32,
          20
        ),
        white
      );

      dot.position.set(x, 0, 0.4);

      back.add(dot);

      return dot;
    });

    // Heart shape

    const heart = new T.Shape();

    heart.moveTo(0, -0.58);

    heart.bezierCurveTo(
      -1.35,
      0.3,
      -0.49,
      1,
      0,
      0.41
    );

    heart.bezierCurveTo(
      0.49,
      1,
      1.35,
      0.3,
      0,
      -0.58
    );

    const like = solid(
      heart,
      blue,
      0.055
    );

    like.position.z = 0.39;

    front.add(like);

    // Animation state

    const area = canvas.closest(".ht-hero");

    let x = 0;
    let y = 0;
    let scroll = 0;
    let time = 0;
    let previous = 0;

    let visible = false;
    let frame = 0;

    // Main animation loop

    function draw(now) {
      if (paused) {
        time = 0;
      } else {
        time += Math.min(
          (now - previous) / 1000,
          0.05
        );
      }

      previous = now;

      // Mouse and scroll rotation

      back.rotation.set(
        -0.16 + y,
        0.32 + x,
        0.15 - scroll * 0.32
      );

      front.rotation.set(
        0.13 + y,
        -0.35 + x,
        -0.1 + scroll * 0.42
      );

      // Floating motion

      back.position.y =
        0.68 + Math.sin(time * 1.4) * 0.1;

      front.position.y =
        -0.89 - Math.sin(time * 1.6) * 0.1;

      // Typing animation

      dots.forEach((dot, i) => {
        dot.position.y = paused
          ? 0
          : Math.max(
              0,
              Math.sin(time * 4 - i)
            ) * 0.19;
      });

      // Heartbeat animation

      like.scale.setScalar(
        1 + 0.06 * Math.sin(time * 3)
      );

      renderer.render(scene, camera);

      if (!canvas.dataset.ready) {
        canvas.dataset.ready = "true";
      }

      frame =
        visible && !paused
          ? requestAnimationFrame(draw)
          : 0;
    }

    // Responsive canvas

    function resize() {
      const size = Math.min(
        1200,
        Math.max(
          1,
          canvas.clientWidth * devicePixelRatio
        )
      );

      renderer.setSize(size, size, false);

      if (!frame) {
        draw(performance.now());
      }
    }

    // Mouse interaction

    function move(event) {
      if (paused) return;

      const box = area.getBoundingClientRect();

      x =
        ((event.clientX - box.left) /
          box.width -
          0.5) *
        0.56;

      y =
        ((event.clientY - box.top) /
          box.height -
          0.5) *
        0.32;
    }

    function leave() {
      x = 0;
      y = 0;
    }

    // Scroll interaction

    function track() {
      scroll = paused
        ? 0
        : Math.min(
            1,
            window.scrollY / area.offsetHeight
          );
    }

    // Observe changes in canvas size

    const sizes = new ResizeObserver(resize);

    // Stop rendering when outside the viewport

    const view = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;

        if (visible && !frame) {
          draw(performance.now());
        }
      }
    );

    sizes.observe(canvas);

    view.observe(canvas);

    area.addEventListener(
      "pointermove",
      move
    );

    area.addEventListener(
      "pointerleave",
      leave
    );

    window.addEventListener(
      "scroll",
      track,
      { passive: true }
    );

    track();

    // Cleanup when the component unmounts

    return () => {
      cancelAnimationFrame(frame);

      sizes.disconnect();

      view.disconnect();

      area.removeEventListener(
        "pointermove",
        move
      );

      area.removeEventListener(
        "pointerleave",
        leave
      );

      window.removeEventListener(
        "scroll",
        track
      );

      scene.traverse((object) => {
        object.geometry?.dispose();
      });

      blue.dispose();

      white.dispose();

      renderer.dispose();

      delete canvas.dataset.ready;
    };
  }, [paused]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
    />
  );
}
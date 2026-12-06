// Animaciones de ataque con sprite sheets (tiras horizontales). Cada tira se anima con CSS steps().
// Si el usuario pide menos movimiento, devuelve null y combate usa los efectos CSS de siempre.
import { h } from "./dom.js";
import { moveFxFor } from "./moveFxData.js";

const basePath = "../assets/fx/";
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function spriteElement(info, { loop = false, duration = 480, className = "" } = {}) {
  const frameWidth = info.size;
  const frameHeight = Math.round(info.size * info.h / info.w);
  return h("i", {
    class: `fxSprite ${className}`,
    style: `width:${frameWidth}px;height:${frameHeight}px;margin:${-frameHeight / 2}px 0 0 ${-frameWidth / 2}px;` +
      `background-image:url(${basePath}${info.sheet}.png);background-size:${frameWidth * info.frames}px ${frameHeight}px;` +
      `--n:${info.frames};--fw:${frameWidth}px;--dur:${duration}ms;--loop:${loop ? "infinite" : "1"}`,
    "aria-hidden": "true"
  });
}

// Devuelve { shotElement, playHit(field, x, y) } o null si hay que usar el efecto CSS clásico.
export function moveSprites(type, power) {
  if (reducedMotion()) return null;
  const plan = moveFxFor(type, power);
  if (!plan.hit) return null;
  return {
    shotElement: plan.shot ? spriteElement(plan.shot, { loop: true, duration: 360, className: "fxShotSprite" }) : null,
    playHit(field, x, y) {
      for (const info of [plan.hitExtra, plan.hit]) {
        if (!info) continue;
        const sprite = spriteElement(info, { className: "fxHitSprite" });
        sprite.style.left = `${x}px`;
        sprite.style.top = `${y}px`;
        field.append(sprite);
        setTimeout(() => sprite.remove(), 560);
      }
    }
  };
}

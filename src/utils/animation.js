export class AnimationEngine {
  constructor(element) {
    this.element = element;
    this.styleElement = document.createElement("style");
    this.styleElement.id = "acode-animation-generated-styles";

    document.head.appendChild(this.styleElement);

    this.animationName = null;
    this.settings = null;
    this.keyframes = "";
  }

  validate(keyframes, settings) {
    if (!keyframes.trim()) {
      throw new Error("Enter some keyframes first.");
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(settings.name)) {
      throw new Error("Animation name is invalid.");
    }

    const blocks = keyframes.match(
      /(?:from|to|\d+(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d+(?:\.\d+)?%))*\s*\{/gi,
    );

    if (!blocks || !keyframes.includes("}")) {
      throw new Error("No valid keyframe blocks were found.");
    }

    let depth = 0;

    for (const character of keyframes) {
      if (character === "{") depth++;
      if (character === "}") depth--;

      if (depth < 0) {
        throw new Error("Keyframe braces are incorrectly arranged.");
      }
    }

    if (depth !== 0) {
      throw new Error("A keyframe block is missing a closing brace.");
    }

    if (/@(?:import|namespace|font-face|media|keyframes)/i.test(keyframes)) {
      throw new Error("Only keyframe declarations are allowed here.");
    }

    const validTime = /^-?(\d*\.?\d+)(ms|s)$/i;

    if (!validTime.test(settings.duration)) {
      throw new Error("Duration must look like 500ms or 2s.");
    }

    const durationValue = parseFloat(settings.duration);

    if (durationValue <= 0) {
      throw new Error("Duration must be greater than zero.");
    }

    if (!validTime.test(settings.delay)) {
      throw new Error("Delay must look like 500ms, -200ms or 2s.");
    }

    if (
      settings.iteration !== "infinite" &&
      (!Number.isFinite(Number(settings.iteration)) ||
        Number(settings.iteration) <= 0)
    ) {
      throw new Error("Iteration must be a positive number or infinite.");
    }

    const directions = ["normal", "reverse", "alternate", "alternate-reverse"];

    if (!directions.includes(settings.direction)) {
      throw new Error("Invalid animation direction.");
    }

    const fillModes = ["none", "forwards", "backwards", "both"];

    if (!fillModes.includes(settings.fillMode)) {
      throw new Error("Invalid animation fill mode.");
    }

    if (!CSS.supports("animation-timing-function", settings.timing)) {
      throw new Error("Invalid animation timing function.");
    }
  }

  play(keyframes, settings) {
    this.validate(keyframes, settings);

    this.animationName = settings.name;
    this.settings = { ...settings };
    this.keyframes = keyframes;

    const rule = `@keyframes ${settings.name} {
${keyframes}
}`;

    // Reuse one stylesheet instead of accumulating style elements.
    this.styleElement.textContent = rule;

    this.element.style.animation = "none";
    void this.element.offsetWidth;

    this.element.style.animationName = settings.name;
    this.element.style.animationDuration = settings.duration;
    this.element.style.animationDelay = settings.delay;
    this.element.style.animationIterationCount = settings.iteration;
    this.element.style.animationDirection = settings.direction;
    this.element.style.animationFillMode = settings.fillMode;
    this.element.style.animationTimingFunction = settings.timing;
    this.element.style.animationPlayState = "running";
  }

  pause() {
    if (!this.animationName) return;
    this.element.style.animationPlayState = "paused";
  }

  resume() {
    if (!this.animationName) return;
    this.element.style.animationPlayState = "running";
  }

  restart() {
    if (!this.animationName || !this.settings) return;

    this.play(this.keyframes, this.settings);
  }

  reset() {
    this.element.style.removeProperty("animation");
    this.element.style.removeProperty("animation-name");
    this.element.style.removeProperty("animation-duration");
    this.element.style.removeProperty("animation-delay");
    this.element.style.removeProperty("animation-iteration-count");
    this.element.style.removeProperty("animation-direction");
    this.element.style.removeProperty("animation-fill-mode");
    this.element.style.removeProperty("animation-timing-function");
    this.element.style.removeProperty("animation-play-state");

    this.animationName = null;
    this.settings = null;
    this.keyframes = "";
    this.styleElement.textContent = "";
  }

  destroy() {
    this.reset();
    this.styleElement.remove();
  }
}

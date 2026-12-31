import plugin from "../plugin.json";
import "./style.css";
import { createElement, createButton, createField } from "./utils/dom";
import { AnimationEngine } from "./utils/animation";

const DEFAULT_KEYFRAMES = `0% {
  transform: translateY(0);
}

50% {
  transform: translateY(100px);
}

100% {
  transform: translateY(0);
}`;

const DEFAULT_STYLES = {
  color: "#8b7cf6",
  width: "64",
  height: "64",
  radius: "18",
  shadow: "0 8px 24px #8b7cf633",
};

const PRESETS = {
  bounce: {
    label: "Bounce",
    keyframes: `0%, 100% { transform: translateY(0); }
50% { transform: translateY(-70px); }`,
    duration: "800ms",
    timing: "ease-in-out",
  },
  fade: {
    label: "Fade",
    keyframes: `0%, 100% { opacity: 0; }
50% { opacity: 1; }`,
    duration: "1.5s",
    timing: "ease-in-out",
  },
  slideUp: {
    label: "Slide up",
    keyframes: `0% { transform: translateY(80px); opacity: 0; }
100% { transform: translateY(0); opacity: 1; }`,
    duration: "700ms",
    timing: "ease-out",
  },
  slideLeft: {
    label: "Slide left",
    keyframes: `0% { transform: translateX(100px); opacity: 0; }
100% { transform: translateX(0); opacity: 1; }`,
    duration: "700ms",
    timing: "ease-out",
  },
  rotate: {
    label: "Rotate",
    keyframes: `from { transform: rotate(0deg); }
to { transform: rotate(360deg); }`,
    duration: "2s",
    timing: "linear",
  },
  pulse: {
    label: "Pulse",
    keyframes: `0%, 100% { transform: scale(1); }
50% { transform: scale(1.2); }`,
    duration: "900ms",
    timing: "ease-in-out",
  },
  shake: {
    label: "Shake",
    keyframes: `0%, 100% { transform: translateX(0); }
20%, 60% { transform: translateX(-12px); }
40%, 80% { transform: translateX(12px); }`,
    duration: "600ms",
    timing: "ease-in-out",
  },
  flip: {
    label: "Flip",
    keyframes: `0% { transform: perspective(400px) rotateY(0); }
50% { transform: perspective(400px) rotateY(180deg); }
100% { transform: perspective(400px) rotateY(360deg); }`,
    duration: "1.2s",
    timing: "ease-in-out",
  },
  swing: {
    label: "Swing",
    keyframes: `20% { transform: rotate(15deg); }
40% { transform: rotate(-10deg); }
60% { transform: rotate(5deg); }
80% { transform: rotate(-5deg); }
100% { transform: rotate(0); }`,
    duration: "1s",
    timing: "ease-in-out",
  },
  zoomIn: {
    label: "Zoom in",
    keyframes: `0% { transform: scale(.3); opacity: 0; }
100% { transform: scale(1); opacity: 1; }`,
    duration: "700ms",
    timing: "ease-out",
  },
  rubberBand: {
    label: "Rubber band",
    keyframes: `0% { transform: scale3d(1, 1, 1); }
30% { transform: scale3d(1.25, .75, 1); }
40% { transform: scale3d(.75, 1.25, 1); }
50% { transform: scale3d(1.15, .85, 1); }
65% { transform: scale3d(.95, 1.05, 1); }
75% { transform: scale3d(1.05, .95, 1); }
100% { transform: scale3d(1, 1, 1); }`,
    duration: "1s",
    timing: "ease-in-out",
  },
  wobble: {
    label: "Wobble",
    keyframes: `0% { transform: translateX(0); }
15% { transform: translateX(-20px) rotate(-5deg); }
30% { transform: translateX(15px) rotate(3deg); }
45% { transform: translateX(-10px) rotate(-3deg); }
60% { transform: translateX(7px) rotate(2deg); }
75% { transform: translateX(-4px) rotate(-1deg); }
100% { transform: translateX(0); }`,
    duration: "1s",
    timing: "ease-in-out",
  },
};

const STORAGE_KEY = "acode-animation-runner-presets";
const WORKSPACE_ID = "acode.animation.runner.workspace";
const COMMAND_ID = "acode.animation.runner.open";

class AnimationPlugin {
  constructor() {
    this.engine = null;
    this.container = null;
    this.workspace = null;
    this.commands = null;
    this.toast = () => {};
    this.previewObject = null;
    this.customPresets = {};
  }

  notify(message, duration = 2500) {
    this.toast(message, duration);
  }

  loadCustomPresets() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : {};

      this.customPresets =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? parsed
          : {};
    } catch (error) {
      this.customPresets = {};
    }
  }

  saveCustomPresets() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.customPresets));

      return true;
    } catch (error) {
      this.notify("Unable to save presets on this device.");
      return false;
    }
  }

  getAllPresets() {
    return {
      ...PRESETS,
      ...this.customPresets,
    };
  }

  getSettings() {
    return {
      name: this.nameInput.value.trim() || "myAnimation",
      duration: this.durationInput.value.trim(),
      delay: this.delayInput.value.trim(),
      iteration: this.iterationInput.value.trim(),
      direction: this.directionInput.value,
      fillMode: this.fillInput.value,
      timing: this.timingInput.value.trim(),
    };
  }

  createSelect(options, value) {
    const select = createElement("select", {
      className: "animation-input",
    });

    options.forEach((option) => {
      const item = createElement("option", {
        text: option.label,
      });

      item.value = option.value;
      select.appendChild(item);
    });

    select.value = value;

    return select;
  }

  refreshPresetSelect(selected = "") {
    const presets = this.getAllPresets();

    this.presetInput.replaceChildren();

    Object.entries(presets).forEach(([key, preset]) => {
      const option = createElement("option", {
        text: this.customPresets[key]
          ? `${preset.label} · Saved`
          : preset.label,
      });

      option.value = key;
      this.presetInput.appendChild(option);
    });

    if (selected && presets[selected]) {
      this.presetInput.value = selected;
    }
  }

  getGeneratedCode() {
    const settings = this.getSettings();

    const keyframesCode = `@keyframes ${settings.name} {
${this.keyframesInput.value}
}`;

    const animationCode = `animation: ${settings.name} ${settings.duration} ${settings.timing} ${settings.delay} ${settings.iteration} ${settings.direction} ${settings.fillMode};`;

    const completeCode = `${keyframesCode}

.animated-element {
  ${animationCode}
}`;

    return {
      keyframesCode,
      animationCode,
      completeCode,
    };
  }

  createSectionHeading(title) {
    const heading = createElement("div", {
      className: "section-heading",
    });

    heading.appendChild(
      createElement("h3", {
        text: title,
      }),
    );

    return heading;
  }

  createPanel(title, content, open = false) {
    const panel = createElement("details", {
      className: "animation-panel",
    });

    panel.open = open;

    const summary = createElement("summary", {
      className: "animation-panel-summary",
      text: title,
    });

    panel.append(summary, content);

    return panel;
  }

  createInterface() {
    const container = createElement("main", {
      className: "animation-app",
    });

    // Preview

    const previewSection = createElement("section", {
      className: "animation-section preview-section",
    });

    const previewStage = createElement("div", {
      className: "animation-preview",
    });

    this.previewObject = createElement("div", {
      className: "preview-object",
    });

    previewStage.appendChild(this.previewObject);
    previewSection.appendChild(previewStage);

    this.engine = new AnimationEngine(this.previewObject);

    // Playback controls

    const playback = createElement("div", {
      className: "animation-playback",
    });

    this.startButton = createButton(
      "▶  Start",
      "playback-button playback-start",
      () => this.play(),
    );

    this.pauseButton = createButton("Ⅱ  Pause", "playback-button", () => {
      this.engine.pause();
      this.setPlaybackState("paused");
    });

    this.resumeButton = createButton("▶  Resume", "playback-button", () =>
      this.resume(),
    );

    playback.append(this.startButton, this.pauseButton, this.resumeButton);

    // Presets

    const presetSection = createElement("section", {
      className: "animation-section preset-section",
    });

    const presetHeading = this.createSectionHeading("Presets");

    this.presetInput = this.createSelect([], "bounce");
    this.refreshPresetSelect("bounce");

    const applyPresetButton = createButton(
      "Use preset",
      "animation-button preset-use",
      () => this.applyPreset(),
    );

    const savePresetButton = createButton(
      "Save preset",
      "animation-button preset-save",
      () => this.saveCurrentPreset(),
    );

    const presetControls = createElement("div", {
      className: "preset-controls",
    });

    presetControls.append(
      createField("Choose animation", this.presetInput),
      applyPresetButton,
    );

    const presetActions = createElement("div", {
      className: "preset-actions",
    });

    presetActions.appendChild(savePresetButton);

    this.deletePresetButton = createButton(
      "Delete saved preset",
      "animation-button preset-delete",
      () => this.deleteCurrentPreset(),
    );

    presetActions.appendChild(this.deletePresetButton);

    presetSection.append(presetHeading, presetControls, presetActions);

    this.updateDeletePresetButton();

    this.presetInput.addEventListener("change", () => {
      this.updateDeletePresetButton();
    });

    // Keyframes editor

    this.keyframesInput = createElement("textarea", {
      className: "animation-input animation-code-input",
      value: DEFAULT_KEYFRAMES,
      placeholder: "0% { transform: translateX(0); }",
    });

    this.keyframesInput.spellcheck = false;
    this.keyframesInput.setAttribute("aria-label", "CSS keyframes editor");

    const editorContent = createElement("div", {
      className: "panel-content",
    });

    editorContent.appendChild(this.keyframesInput);

    const editorPanel = this.createPanel(
      "Keyframes editor",
      editorContent,
      true,
    );

    // Animation settings

    this.nameInput = createElement("input", {
      className: "animation-input",
      value: "myAnimation",
      placeholder: "myAnimation",
    });

    this.durationInput = createElement("input", {
      className: "animation-input",
      value: "2s",
      placeholder: "2s",
    });

    this.delayInput = createElement("input", {
      className: "animation-input",
      value: "0s",
      placeholder: "0s",
    });

    this.iterationInput = createElement("input", {
      className: "animation-input",
      value: "infinite",
      placeholder: "infinite",
    });

    this.directionInput = this.createSelect(
      [
        { label: "Normal", value: "normal" },
        { label: "Reverse", value: "reverse" },
        { label: "Alternate", value: "alternate" },
        {
          label: "Alternate reverse",
          value: "alternate-reverse",
        },
      ],
      "normal",
    );

    this.fillInput = this.createSelect(
      [
        { label: "None", value: "none" },
        { label: "Forwards", value: "forwards" },
        { label: "Backwards", value: "backwards" },
        { label: "Both", value: "both" },
      ],
      "none",
    );

    this.timingInput = createElement("input", {
      className: "animation-input",
      value: "ease",
      placeholder: "ease or cubic-bezier(...)",
    });

    const settingsGrid = createElement("div", {
      className: "animation-settings-grid",
    });

    settingsGrid.append(
      createField("Animation name", this.nameInput),
      createField("Duration", this.durationInput),
      createField("Delay", this.delayInput),
      createField("Iterations", this.iterationInput),
      createField("Direction", this.directionInput),
      createField("Fill mode", this.fillInput),
      createField("Timing function", this.timingInput),
    );

    const settingsPanel = this.createPanel("Animation settings", settingsGrid);

    // Object appearance

    this.colorInput = createElement("input", {
      className: "animation-input animation-color-input",
      type: "color",
      value: DEFAULT_STYLES.color,
    });

    this.widthInput = createElement("input", {
      className: "animation-input",
      type: "number",
      value: DEFAULT_STYLES.width,
    });

    this.heightInput = createElement("input", {
      className: "animation-input",
      type: "number",
      value: DEFAULT_STYLES.height,
    });

    this.radiusInput = createElement("input", {
      className: "animation-input",
      type: "number",
      value: DEFAULT_STYLES.radius,
    });

    this.shadowInput = createElement("input", {
      className: "animation-input",
      value: DEFAULT_STYLES.shadow,
    });

    const appearanceGrid = createElement("div", {
      className: "animation-settings-grid",
    });

    appearanceGrid.append(
      createField("Color", this.colorInput),
      createField("Width (px)", this.widthInput),
      createField("Height (px)", this.heightInput),
      createField("Corner radius (px)", this.radiusInput),
      createField("Box shadow", this.shadowInput),
    );

    const appearancePanel = this.createPanel(
      "Object appearance",
      appearanceGrid,
    );

    // Generated CSS

    this.keyframesOutput = createElement("pre", {
      className: "generated-code-block",
    });

    this.animationOutput = createElement("pre", {
      className: "generated-code-block",
    });

    this.completeOutput = createElement("pre", {
      className: "generated-code-block",
    });

    const codeContent = createElement("div", {
      className: "generated-code",
    });

    const createCodeGroup = (title, output, copyValue) => {
      const group = createElement("div", {
        className: "generated-code-group",
      });

      group.append(
        createElement("div", {
          className: "code-group-heading",
          text: title,
        }),
        output,
        createButton("Copy", "animation-button code-copy", () =>
          this.copy(copyValue()),
        ),
      );

      return group;
    };

    codeContent.append(
      createCodeGroup(
        "Keyframes",
        this.keyframesOutput,
        () => this.getGeneratedCode().keyframesCode,
      ),
      createCodeGroup(
        "Animation properties",
        this.animationOutput,
        () => this.getGeneratedCode().animationCode,
      ),
      createCodeGroup(
        "Complete CSS",
        this.completeOutput,
        () => this.getGeneratedCode().completeCode,
      ),
    );

    const codePanel = this.createPanel("Generated CSS", codeContent);

    // Promotional links
    const promoItems = [
      {
        label: "CodeBoard ↗",
        url: "https://github.com/abrarishere/codeboard",
      },

      // Add more projects here:
      // {
      //   label: "Another Project ↗",
      //   url: "https://github.com/username/project",
      // },
    ];

    const promoDismissedUntilKey = "acode-motion-studio-promo-dismissed-until";

    const ONE_DAY = 24 * 60 * 60 * 1000;

    let promoDismissed = false;

    try {
      const dismissedUntil = Number(
        localStorage.getItem(promoDismissedUntilKey) || 0,
      );

      promoDismissed = dismissedUntil > Date.now();
    } catch (error) {
      // Ignore unavailable storage.
    }

    if (!promoDismissed && promoItems.length > 0) {
      const promo = createElement("div", {
        className: "codeboard-promo",
      });

      const promoText = createElement("span", {
        className: "codeboard-promo-text",
        text: "Also made:",
      });

      promo.appendChild(promoText);

      promoItems.forEach((item, index) => {
        if (index > 0) {
          promo.appendChild(
            createElement("span", {
              className: "codeboard-promo-separator",
              text: "·",
            }),
          );
        }

        const link = createElement("a", {
          className: "codeboard-promo-link",
          text: item.label,
          attributes: {
            href: item.url,
            target: "_blank",
            rel: "noopener noreferrer",
          },
        });

        promo.appendChild(link);
      });

      const promoClose = createButton("×", "codeboard-promo-close", () => {
        promo.remove();

        try {
          localStorage.setItem(
            promoDismissedUntilKey,
            String(Date.now() + ONE_DAY),
          );
        } catch (error) {
          // Dismiss for this session if storage is unavailable.
        }
      });

      promoClose.setAttribute(
        "aria-label",
        "Dismiss promotional links for one day",
      );

      promo.appendChild(promoClose);
      container.appendChild(promo);
    }

    // Assemble interface

    container.append(
      previewSection,
      playback,
      presetSection,
      editorPanel,
      settingsPanel,
      appearancePanel,
      codePanel,
    );

    this.container = container;

    // Live updates

    const liveControls = [
      this.keyframesInput,
      this.nameInput,
      this.durationInput,
      this.delayInput,
      this.iterationInput,
      this.directionInput,
      this.fillInput,
      this.timingInput,
    ];

    liveControls.forEach((control) => {
      control.addEventListener("input", () => this.updateCode());
      control.addEventListener("change", () => this.updateCode());
    });

    [
      this.colorInput,
      this.widthInput,
      this.heightInput,
      this.radiusInput,
      this.shadowInput,
    ].forEach((control) => {
      control.addEventListener("input", () => {
        this.applyAppearance(true);
      });

      control.addEventListener("change", () => {
        this.applyAppearance(true);
      });
    });

    this.applyAppearance(true);
    this.updateCode();

    return container;
  }

  createWorkspace() {
    const createPage = acode.require("page");

    this.workspace = createPage("Motion Studio");

    this.workspace.appendBody(this.createInterface());

    if (this.workspace.body) {
      this.workspace.body.classList.add("animation-workspace-body");
    }

    this.workspace.show = () => {
      const actionStack = acode.require("actionStack");

      actionStack.remove(WORKSPACE_ID);

      actionStack.push({
        id: WORKSPACE_ID,
        action: () => this.hideWorkspace(),
      });

      const appRoot = window.app || document.body;

      if (!this.workspace.isConnected) {
        appRoot.append(this.workspace);
      }
    };
  }

  showWorkspace() {
    if (!this.workspace) {
      this.createWorkspace();
    }

    this.workspace.show();
  }

  hideWorkspace() {
    if (!this.workspace) {
      return;
    }

    const actionStack = acode.require("actionStack");

    actionStack.remove(WORKSPACE_ID);
    this.workspace.hide();
  }

  setPlaybackState(state) {
    this.startButton?.classList.toggle("is-active", state === "playing");

    this.pauseButton?.classList.toggle("is-active", state === "paused");

    this.resumeButton?.classList.toggle("is-active", state === "resumed");
  }

  play() {
    try {
      this.engine.play(this.keyframesInput.value, this.getSettings());

      this.updateCode();
      this.setPlaybackState("playing");
    } catch (error) {
      this.notify(error.message, 4000);
    }
  }

  resume() {
    this.engine.resume();
    this.setPlaybackState("resumed");
  }

  applyPreset() {
    const preset = this.getAllPresets()[this.presetInput.value];

    if (!preset) {
      return;
    }

    this.keyframesInput.value = preset.keyframes;
    this.durationInput.value = preset.duration;
    this.timingInput.value = preset.timing;
    this.nameInput.value = this.presetInput.value;

    if (preset.delay !== undefined) {
      this.delayInput.value = preset.delay;
    }

    if (preset.iteration !== undefined) {
      this.iterationInput.value = preset.iteration;
    }

    if (preset.direction) {
      this.directionInput.value = preset.direction;
    }

    if (preset.fillMode) {
      this.fillInput.value = preset.fillMode;
    }

    this.updateCode();
    this.play();
  }

  saveCurrentPreset() {
    const name = prompt("Name your preset:");

    if (name === null) {
      return;
    }

    const label = name.trim();

    if (!label) {
      this.notify("Please enter a preset name.");
      return;
    }

    if (label.length > 32) {
      this.notify("Preset names must be 32 characters or less.");
      return;
    }

    const key = `custom_${Date.now()}`;

    this.customPresets[key] = {
      label,
      keyframes: this.keyframesInput.value,
      duration: this.durationInput.value.trim(),
      timing: this.timingInput.value.trim(),
      delay: this.delayInput.value.trim(),
      iteration: this.iterationInput.value.trim(),
      direction: this.directionInput.value,
      fillMode: this.fillInput.value,
    };

    if (!this.saveCustomPresets()) {
      delete this.customPresets[key];
      return;
    }

    this.refreshPresetSelect(key);
    this.updateDeletePresetButton();

    this.notify(`"${label}" saved to your presets.`);
  }

  deleteCurrentPreset() {
    const key = this.presetInput.value;

    if (!this.customPresets[key]) {
      this.notify("Built-in presets cannot be deleted.");
      return;
    }

    const label = this.customPresets[key].label;

    if (!confirm(`Delete "${label}"?`)) {
      return;
    }

    delete this.customPresets[key];

    if (!this.saveCustomPresets()) {
      return;
    }

    this.refreshPresetSelect("bounce");
    this.updateDeletePresetButton();

    this.notify("Preset deleted.");
  }

  updateDeletePresetButton() {
    if (!this.deletePresetButton) {
      return;
    }

    const isCustom = Boolean(this.customPresets[this.presetInput.value]);

    this.deletePresetButton.hidden = !isCustom;
  }

  applyAppearance(silent = false) {
    if (!this.previewObject) {
      return;
    }

    const width = Math.max(
      1,
      Math.min(500, Number(this.widthInput.value) || 64),
    );

    const height = Math.max(
      1,
      Math.min(500, Number(this.heightInput.value) || 64),
    );

    const radius = Math.max(
      0,
      Math.min(250, Number(this.radiusInput.value) || 0),
    );

    const shadow = this.shadowInput.value.trim();

    if (shadow && !CSS.supports("box-shadow", shadow)) {
      if (!silent) {
        this.notify("Invalid box shadow value.");
      }

      return;
    }

    this.previewObject.style.background = this.colorInput.value;
    this.previewObject.style.width = `${width}px`;
    this.previewObject.style.height = `${height}px`;
    this.previewObject.style.borderRadius = `${radius}px`;
    this.previewObject.style.boxShadow = shadow || "none";
  }

  updateCode() {
    if (!this.keyframesOutput) {
      return;
    }

    const code = this.getGeneratedCode();

    this.keyframesOutput.textContent = code.keyframesCode;
    this.animationOutput.textContent = code.animationCode;
    this.completeOutput.textContent = code.completeCode;
  }

  async copy(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const temporary = createElement("textarea", {
          value,
        });

        temporary.style.position = "fixed";
        temporary.style.opacity = "0";

        document.body.appendChild(temporary);

        temporary.select();

        const copied = document.execCommand("copy");

        temporary.remove();

        if (!copied) {
          throw new Error("Copy failed");
        }
      }

      this.notify("Copied to clipboard.");
    } catch (error) {
      this.notify("Unable to copy. Please copy manually.");
    }
  }

  registerCommand() {
    this.commands = acode.require("commands");

    this.commands.addCommand({
      name: COMMAND_ID,
      description: "Animation Preview: Open",
      bindKey: {
        win: "Ctrl-Alt-A",
        linux: "Ctrl-Alt-A",
        mac: "Command-Alt-A",
      },
      exec: () => {
        this.showWorkspace();
        return true;
      },
    });
  }

  async init() {
    this.toast = acode.require("toast");

    this.loadCustomPresets();
    this.registerCommand();
  }

  async destroy() {
    if (this.commands) {
      this.commands.removeCommand(COMMAND_ID);
      this.commands = null;
    }

    if (this.workspace) {
      this.hideWorkspace();
      this.workspace.remove?.();
      this.workspace = null;
    }

    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }

    this.container = null;
    this.previewObject = null;
  }
}

if (window.acode) {
  const animationPlugin = new AnimationPlugin();

  acode.setPluginInit(plugin.id, async () => {
    await animationPlugin.init();
  });

  acode.setPluginUnmount(plugin.id, async () => {
    await animationPlugin.destroy();
  });
}

export function createElement(tagName, options = {}) {
  const element = document.createElement(tagName);

  if (options.className) {
    element.className = options.className;
  }

  if (options.text !== undefined) {
    element.textContent = options.text;
  }

  if (options.placeholder !== undefined) {
    element.placeholder = options.placeholder;
  }

  if (options.value !== undefined) {
    element.value = options.value;
  }

  if (options.type) {
    element.type = options.type;
  }

  if (options.attributes) {
    Object.entries(options.attributes).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        element.setAttribute(key, String(value));
      }
    });
  }

  if (options.properties) {
    Object.entries(options.properties).forEach(([key, value]) => {
      if (key in element) {
        element[key] = value;
      }
    });
  }

  return element;
}

export function createButton(text, className, onClick) {
  const button = createElement("button", {
    text,
    className,
    type: "button",
    attributes: {
      "aria-label": text,
    },
  });

  button.addEventListener("click", onClick);

  return button;
}

export function createField(labelText, input, className = "") {
  const wrapper = createElement("label", {
    className: `animation-field ${className}`.trim(),
  });

  const label = createElement("span", {
    text: labelText,
    className: "animation-field-label",
  });

  wrapper.append(label, input);

  return wrapper;
}

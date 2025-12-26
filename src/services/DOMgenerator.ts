import { el, text, mount, unmount } from "redom";

export class DOMGenerator {
  static createElement(
    tag: string,
    className?: string,
    textContent?: string,
    attributes?: Record<string, string>
  ): HTMLElement {
    const children: (HTMLElement | Text)[] = [];
    
    if (textContent) {
      children.push(text(textContent));
    }
    
    const element = el(tag, ...children) as HTMLElement;
    
    if (className) {
      element.className = className;
    }
    
    if (attributes) {
      Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
    }
    
    return element;
  }

  static createButton(
    buttonText: string,
    className?: string,
    onClick?: () => void
  ): HTMLButtonElement {
    const button = el("button", text(buttonText)) as HTMLButtonElement;
    
    if (className) {
      button.className = className;
    }
    
    if (onClick) {
      button.addEventListener("click", onClick);
    }
    
    return button;
  }

  static createInput(
    inputType: string,
    placeholder?: string,
    className?: string,
    inputValue?: string
  ): HTMLInputElement {
    const input = el("input") as HTMLInputElement;
    input.type = inputType;
    
    if (className) {
      input.className = className;
    }
    
    if (placeholder) {
      input.placeholder = placeholder;
    }
    
    if (inputValue) {
      input.value = inputValue;
    }
    
    return input;
  }

  static createContainer(className?: string): HTMLDivElement {
    const container = el("div") as HTMLDivElement;
    
    if (className) {
      container.className = className;
    }
    
    return container;
  }

  static mount(parent: HTMLElement, child: HTMLElement): void {
    mount(parent, child);
  }

  static unmount(parent: HTMLElement, child: HTMLElement): void {
    unmount(parent, child);
  }
}









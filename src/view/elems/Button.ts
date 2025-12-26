import { DOMGenerator } from "../../services/DOMgenerator";

export class Button {
  private element: HTMLButtonElement;

  constructor(
    text: string,
    className?: string,
    onClick?: () => void
  ) {
    this.element = DOMGenerator.createButton(text, className, onClick);
  }

  getElement(): HTMLButtonElement {
    return this.element;
  }

  setOnClick(handler: () => void): void {
    this.element.onclick = handler;
  }

  setDisabled(disabled: boolean): void {
    this.element.disabled = disabled;
  }

  setText(text: string): void {
    this.element.textContent = text;
  }
}









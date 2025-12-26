import { DOMGenerator } from "../../services/DOMgenerator";

export class Input {
  private element: HTMLInputElement;

  constructor(
    type: string,
    placeholder?: string,
    className?: string
  ) {
    this.element = DOMGenerator.createInput(type, placeholder, className);
  }

  getElement(): HTMLInputElement {
    return this.element;
  }

  getValue(): string {
    return this.element.value;
  }

  setValue(value: string): void {
    this.element.value = value;
  }

  setPlaceholder(placeholder: string): void {
    this.element.placeholder = placeholder;
  }

  setOnChange(handler: (value: string) => void): void {
    this.element.addEventListener("input", () => {
      handler(this.element.value);
    });
  }
}









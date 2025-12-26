import { DOMGenerator } from "../../services/DOMgenerator";
import { Button } from "../elems/Button";
import { Input } from "../elems/Input";

export class AuthPage {
  private container: HTMLDivElement;
  private onLogin?: (username: string, password: string) => void;
  private onRegister?: (username: string, password: string) => void;
  private isLoginMode: boolean = true;

  constructor() {
    this.container = DOMGenerator.createContainer("auth-page");
    this.render();
  }

  setOnLogin(handler: (username: string, password: string) => void): void {
    this.onLogin = handler;
  }

  setOnRegister(handler: (username: string, password: string) => void): void {
    this.onRegister = handler;
  }

  private render(): void {
    this.container.innerHTML = "";

    const form = DOMGenerator.createContainer("auth-form");
    
    const title = DOMGenerator.createElement(
      "h1",
      "auth-title",
      this.isLoginMode ? "Вход" : "Регистрация"
    );

    const usernameInput = new Input("text", "Имя пользователя", "auth-input");
    const passwordInput = new Input("password", "Пароль", "auth-input");

    const submitButton = new Button(
      this.isLoginMode ? "Войти" : "Зарегистрироваться",
      "auth-button",
      () => {
        const username = usernameInput.getValue();
        const password = passwordInput.getValue();

        if (!username || !password) {
          alert("Заполните все поля");
          return;
        }

        if (this.isLoginMode && this.onLogin) {
          this.onLogin(username, password);
        } else if (!this.isLoginMode && this.onRegister) {
          this.onRegister(username, password);
        }
      }
    );

    const toggleButton = new Button(
      this.isLoginMode ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти",
      "auth-toggle-button",
      () => {
        this.isLoginMode = !this.isLoginMode;
        this.render();
      }
    );

    form.appendChild(title);
    form.appendChild(usernameInput.getElement());
    form.appendChild(passwordInput.getElement());
    form.appendChild(submitButton.getElement());
    form.appendChild(toggleButton.getElement());

    this.container.appendChild(form);
  }

  getElement(): HTMLDivElement {
    return this.container;
  }

  showError(message: string): void {
    const errorDiv = DOMGenerator.createElement("div", "auth-error", message);
    const form = this.container.querySelector(".auth-form");
    if (form) {
      const existingError = form.querySelector(".auth-error");
      if (existingError) {
        existingError.remove();
      }
      form.appendChild(errorDiv);
    }
  }
}



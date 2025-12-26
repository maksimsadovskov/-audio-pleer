export enum Route {
  AUTH = "/auth",
  MAIN = "/",
  FAVORITES = "/favorites",
}

export class Routes {
  private currentRoute: Route = Route.AUTH;

  getCurrentRoute(): Route {
    return this.currentRoute;
  }

  navigate(route: Route): void {
    this.currentRoute = route;
    window.history.pushState({}, "", route);
    this.onRouteChange?.(route);
  }

  private onRouteChange?: (route: Route) => void;

  setOnRouteChange(handler: (route: Route) => void): void {
    this.onRouteChange = handler;
  }

  init(): void {
    window.addEventListener("popstate", () => {
      const path = window.location.pathname;
      if (path === Route.AUTH) {
        this.currentRoute = Route.AUTH;
      } else if (path === Route.FAVORITES) {
        this.currentRoute = Route.FAVORITES;
      } else {
        this.currentRoute = Route.MAIN;
      }
      this.onRouteChange?.(this.currentRoute);
    });
  }
}









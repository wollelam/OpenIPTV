import { onAndroid } from "./android";

const operation = "http://tizen.org/appcontrol/operation/view";
const launcherId = "5mzc7dQsH1.GuestHome";

interface GuestApplication {
  getRequestedAppControl(): {
    callerAppId: string;
    appControl: { operation: string; data: { key: string; value: string[] }[] };
  } | null;
}

interface GuestApplicationScope {
  tizen?: {
    application?: {
      getCurrentApplication(): GuestApplication;
      launchAppControl(control: unknown, id: string, success: () => void, failure: () => void): void;
    };
    ApplicationControl: new (operation: string, uri: null, mime: null, category: null,
      data: unknown[]) => unknown;
    ApplicationControlData: new (key: string, value: string[]) => unknown;
  };
}

export function returnToGuestHouse(success: () => void, failure: () => void): void {
  if (onAndroid()) {
    success();
    return;
  }
  const { tizen } = window as Window & GuestApplicationScope;
  try {
    if (!tizen?.application) {
      failure();
      return;
    }
    const data = new tizen.ApplicationControlData("guest-return", ["overview"]);
    const control = new tizen.ApplicationControl(operation, null, null, null, [data]);
    tizen.application.launchAppControl(control, launcherId, success, failure);
  } catch {
    failure();
  }
}

export function requestedGuestStream(): string | null {
  if (onAndroid()) {
    const id = new URLSearchParams(window.location.search).get("guestStream");
    return id && /^[1-9][0-9]{0,14}$/.test(id) ? id : null;
  }
  const scope = window as Window & GuestApplicationScope;
  try {
    const request = scope.tizen?.application?.getCurrentApplication().getRequestedAppControl();
    if (request?.callerAppId !== launcherId || request.appControl.operation !== operation) return null;
    const id = request.appControl.data.find(({ key }) => key === "guest-stream-id")?.value[0];
    return id && /^[1-9][0-9]{0,14}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

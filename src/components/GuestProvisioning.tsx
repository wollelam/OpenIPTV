import { exitApp } from "./ExitDialog";

/** A guest TV never falls back to an editable first-run form. */
export function GuestProvisioning() {
  return (
    <div className="onboard">
      <div className="onboard-box onboard-box-single">
        <header className="onboard-head">
          <h1 lang="en">
            <img className="onboard-brand-icon" src="./icon.svg" alt="" />
            <span>OpenIPTV Guest</span>
          </h1>
        </header>
        <section className="onboard-manual">
          <p>TV service is not provisioned yet. Please ask the owner.</p>
          <button type="button" className="btn tonal" onClick={exitApp}>
            Close
          </button>
        </section>
      </div>
    </div>
  );
}

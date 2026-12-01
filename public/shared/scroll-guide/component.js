(() => {
  const designUrl = new URL("./design.html", document.currentScript.src);

  class ScrollGuide extends HTMLElement {
    get guideState() {
      if (window.journalGuideStore) return window.journalGuideStore.read();
      try { return JSON.parse(localStorage.getItem(this.storageKey)); } catch { return null; }
    }

    get storageKey() { return "scroll-guide:" + location.pathname; }

    saveGuide(state) {
      if (!window.journalAuth.valid()) return;
      if (window.journalGuideStore) window.journalGuideStore.write(structuredClone(state));
      else localStorage.setItem(this.storageKey, JSON.stringify(state));
    }

    refreshGuide() {
      const flow = this.shadowRoot.querySelector("iframe").contentDocument?.getElementById("scrollFlow");
      if (!flow) return;
      const state = this.guideState;
      if (JSON.stringify(state) === JSON.stringify({data: flow.data, selectedBranch: flow._selectedBranch})) return;
      flow._lastDeleted = null;
      flow._selectedBranch = structuredClone(state?.selectedBranch || {});
      flow.data = state?.data || {title: "", steps: []};
    }

    constructor() {
      super();
      const root = this.attachShadow({ mode: "open" });
      const mapStyle = document.createElement("link");
      mapStyle.rel = "stylesheet";
      mapStyle.href = new URL("../map/amap-dialog.css", designUrl).href;
      const style = document.createElement("style");
      style.textContent = `
        :host { position: fixed; right: max(16px, env(safe-area-inset-right)); bottom: max(18px, env(safe-area-inset-bottom)); z-index: 100; }
        button { font: inherit; cursor: pointer; }
        .launcher { display: grid; place-items: center; width: 48px; height: 48px; border: 0; border-radius: 50%; background: rgb(255 255 255 / 68%); color: #35443f; backdrop-filter: blur(12px); box-shadow: 0 4px 16px #39201940; }
        .amap-dialog:not(.has-map) { background: rgb(255 255 255 / 68%); }
        .amap-dialog[open] { display: flex; flex-direction: column; }
        .guide-actions { display: flex; justify-content: flex-end; padding: 2px 8px; }
        .guide-actions button { min-height: 44px; padding: 0 12px; border: 0; background: transparent; color: #662d25; }
        .amap-dialog iframe { position: static; flex: 1; min-height: 0; height: auto; border-radius: 0; background: transparent; }
      `;
      const frame = document.createElement("iframe");
      frame.title = "行程攻略";
      const launcher = document.createElement("button");
      launcher.type = "button";
      launcher.className = "launcher";
      launcher.title = "打开行程攻略";
      launcher.setAttribute("aria-label", launcher.title);
      launcher.innerHTML = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/></svg>';
      launcher.setAttribute("aria-haspopup", "dialog");
      const dialog = document.createElement("dialog");
      dialog.className = "amap-dialog";
      dialog.setAttribute("aria-label", frame.title);
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "关闭";
      const actions = document.createElement("div");
      actions.className = "guide-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "编辑";
      edit.disabled = true;
      let flow;
      function setEditing(enabled) {
        if (flow && flow.editMode !== enabled) flow.editMode = enabled;
        edit.textContent = enabled ? "完成编辑" : "编辑";
      }
      frame.addEventListener("load", () => {
        flow = frame.contentDocument?.getElementById("scrollFlow");
        this.refreshGuide();
        edit.disabled = !flow;
        setEditing(false);
      });
      edit.addEventListener("click", async () => {
        if (flow.editMode) setEditing(false);
        else if (await window.journalAuth.require()) setEditing(true);
      });
      actions.append(edit, close);
      async function dismiss() {
        if (dialog.classList.contains("is-closing")) return;
        dialog.classList.add("is-closing");
        await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
        dialog.close();
        dialog.classList.remove("is-closing");
      }
      close.addEventListener("click", dismiss);
      dialog.addEventListener("cancel", event => {
        event.preventDefault();
        dismiss();
      });
      launcher.addEventListener("click", () => {
        setEditing(false);
        if (!frame.hasAttribute("src")) frame.src = designUrl.href;
        dialog.showModal();
      });
      dialog.append(actions, frame);
      root.append(mapStyle, style, launcher, dialog);
    }
  }

  customElements.define("scroll-guide", ScrollGuide);
})();

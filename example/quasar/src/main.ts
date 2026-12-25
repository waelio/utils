import { WaelioUtilsPlugin } from "@waelio/utils/adapters";
import "@quasar/extras/material-icons/material-icons.css";
import { Dialog, Loading, LoadingBar, Notify, Quasar } from "quasar";
import "quasar/dist/quasar.css";
import { createApp } from "vue";
import App from "./App.vue";

const app = createApp(App);

app.use(Quasar, {
  plugins: {
    Notify,
    Dialog,
    Loading,
    LoadingBar,
  },
});

// Zero-config: auto-detects Quasar and auto-bridges $q.notify / $q.dialog / $q.loading
app.use(WaelioUtilsPlugin, {
  namespace: "quasarExample",
  config: {
    "example:title": "Quasar + TypeScript + Vite example",
  },
});

app.mount("#app");

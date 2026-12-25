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

// Zero-config: auto-detects framework and auto-bridges Quasar's $q
app.use(WaelioUtilsPlugin, {
  namespace: "vueExample",
  config: {
    "example:title": "Vue 3 + TypeScript + Vite example",
  },
});

app.mount("#app");

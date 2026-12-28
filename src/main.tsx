import { createRoot } from "react-dom/client";
import "@fontsource/fredoka/latin-600.css";
import "./index.css";
import App from "./App";
import { registerPwa } from "./pwa";
import { track } from "./analytics";
track("page_view");
registerPwa();
const root = createRoot(document.getElementById("root")!);
if (import.meta.env.DEV && location.search === "?editor")
  void import("./Editor").then(({ default: Editor }) =>
    root.render(<Editor />),
  );
else root.render(<App />);

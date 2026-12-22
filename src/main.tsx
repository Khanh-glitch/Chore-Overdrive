import { createRoot } from "react-dom/client";
import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource/dela-gothic-one/vietnamese-400.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/vietnamese-600.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/vietnamese-800.css";
import "./index.css";
import App from "./App";

// No StrictMode: the game owns a WebGL context, which must be created exactly once.
createRoot(document.getElementById("root")!).render(<App />);

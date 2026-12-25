import { render } from "@solidjs/web";
import App from "./App";
import { createRuntimeAppProps } from "./appRuntime";
import "./index.css";

const rootElement = document.getElementById("root");

if (rootElement === null) {
  throw new Error("Root element not found.");
}

render(() => <App {...createRuntimeAppProps()} />, rootElement);

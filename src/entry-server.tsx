import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App";

export { pages, site } from "./data/seo";

export const render = (path: string) =>
  renderToString(
    <StrictMode>
      <App path={path} />
    </StrictMode>,
  );

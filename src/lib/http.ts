import axios from "axios";
import { basePath } from "./base-path";

/**
 * Root-relative requests such as axios.get("/api/posts") must reach the app
 * under its base path. Imported once by the root client provider, so every
 * axios call in the browser resolves against it.
 */
if (basePath) {
  axios.defaults.baseURL = basePath;
}

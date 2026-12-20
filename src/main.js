import catalog from "../data/e87-n46b20b.json";
import { startApplication } from "./ui/application.js";

// WCO-409: el arranque solo carga catálogo + UI (catálogo, OBD, build, ITV).
// Three.js, el visor (src/ui/viewer.js) y el GLB se importan de forma
// diferida desde application.js al acercarse a la sección 05 o al pulsar
// «Activar visor 3D»; sin llegar al visor no se descarga ninguno de los tres.
startApplication(catalog);

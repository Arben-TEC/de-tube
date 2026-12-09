#!/usr/bin/env node
/*
 * De-Tube · prepara el proyecto Android generado por Tauri.
 *
 * `src-tauri/gen/` está ignorado por git, así que se regenera con
 * `npm run tauri android init`. Este script vuelve a aplicar los ajustes
 * propios (pantalla completa nativa, insets de borde a borde y firma del APK) sobre lo
 * generado, de forma idempotente.
 *
 * Uso:
 *   npm run tauri android init   # solo la primera vez o tras borrar gen/
 *   npm run android:setup
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const androidRoot = join(root, "src-tauri", "gen", "android");
const pkg = "com/debloat/detube";
const overridesDir = join(root, "src-tauri", "android-overrides", "java", ...pkg.split("/"));
const targetDir = join(androidRoot, "app", "src", "main", "java", ...pkg.split("/"));
const gradleFile = join(androidRoot, "app", "build.gradle.kts");
const iconsSrc = join(root, "src-tauri", "icons", "android");
const iconsDst = join(androidRoot, "app", "src", "main", "res");

function fail(message) {
  console.error(`\n[android:setup] ${message}\n`);
  process.exit(1);
}

if (!existsSync(androidRoot)) {
  fail(
    "No existe src-tauri/gen/android. Ejecuta antes:\n" +
      "  npm run tauri android init",
  );
}
if (!existsSync(overridesDir)) {
  fail(`No se encontró la carpeta de overrides: ${overridesDir}`);
}
if (!existsSync(gradleFile)) {
  fail(`No se encontró ${gradleFile}`);
}

/* 1. Copiar las clases Kotlin propias. */
const copied = [];
for (const name of readdirSync(overridesDir)) {
  if (!name.endsWith(".kt")) continue;
  copyFileSync(join(overridesDir, name), join(targetDir, name));
  copied.push(name);
}
console.log(`[android:setup] Kotlin copiado (${copied.join(", ")}).`);

/* 1b. Copiar el icono de launcher de De-Tube (el mismo que usa el .exe). */
if (existsSync(iconsSrc)) {
  let iconCount = 0;
  for (const entry of readdirSync(iconsSrc, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const srcDir = join(iconsSrc, entry.name);
    const dstDir = join(iconsDst, entry.name);
    mkdirSync(dstDir, { recursive: true });
    for (const file of readdirSync(srcDir)) {
      if (!file.endsWith(".png") && !file.endsWith(".xml")) continue;
      copyFileSync(join(srcDir, file), join(dstDir, file));
      iconCount++;
    }
  }
  console.log(`[android:setup] Iconos de launcher copiados (${iconCount} archivos).`);
}

/* 2. Parchear app/build.gradle.kts de forma idempotente. */
let gradle = readFileSync(gradleFile, "utf8");
const before = gradle;
const changes = [];

if (!gradle.includes("import org.jetbrains.kotlin.gradle.tasks.KotlinCompile")) {
  gradle = gradle.replace(
    /import org\.jetbrains\.kotlin\.gradle\.dsl\.JvmTarget\r?\n/,
    (match) => `${match}import org.jetbrains.kotlin.gradle.tasks.KotlinCompile\n`,
  );
  changes.push("import KotlinCompile");
}

// Firma del APK de release con la clave de depuración (sideload, no Play Store).
if (!gradle.includes('signingConfig = signingConfigs.getByName("debug")')) {
  gradle = gradle.replace(
    /(getByName\("release"\)\s*\{)/,
    `$1\n            // Firma de desarrollo para instalar el APK fuera de Play Store.\n            // Antes de publicar, sustituir por un keystore propio.\n            signingConfig = signingConfigs.getByName("debug")`,
  );
  changes.push("firma de release");
}

// Excluir el RustWebChromeClient generado para usar nuestra versión.
if (!gradle.includes('exclude("**/com/debloat/detube/generated/RustWebChromeClient.kt")')) {
  const anchor = /(rust\s*\{\s*rootDirRel\s*=\s*"[^"]*"\s*\})\r?\n/;
  if (anchor.test(gradle)) {
    gradle = gradle.replace(
      anchor,
      (match, block) =>
        `${block}\n\n// Wry regenera generated/RustWebChromeClient.kt en cada build. Se excluye\n// para que compile nuestra versión local con pantalla completa nativa.\ntasks.withType<KotlinCompile>().configureEach {\n    exclude("**/com/debloat/detube/generated/RustWebChromeClient.kt")\n}\n`,
    );
    changes.push("exclusión del chrome client generado");
  } else {
    console.warn(
      "[android:setup] Aviso: no se encontró el bloque `rust { rootDirRel }`; " +
        "añade manualmente la exclusión de RustWebChromeClient.kt.",
    );
  }
}

if (gradle !== before) {
  writeFileSync(gradleFile, gradle, "utf8");
  console.log(`[android:setup] build.gradle.kts actualizado (${changes.join(", ")}).`);
} else {
  console.log("[android:setup] build.gradle.kts ya estaba al día.");
}

console.log("[android:setup] Listo. Ya puedes compilar el APK.");

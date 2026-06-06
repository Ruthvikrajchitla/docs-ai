import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const isWindows = process.platform === "win32";
const sourceDir = path.resolve("extension/dist");
const destZip = path.resolve("website/public/ace-extension.zip");

// Ensure destination directory exists
const destDir = path.dirname(destZip);
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

if (fs.existsSync(destZip)) {
  fs.unlinkSync(destZip);
}

console.log("Packaging extension/dist to website/public/ace-extension.zip...");
try {
  if (isWindows) {
    // We use -Path 'extension/dist/*' to zip all files inside dist, without the outer dist folder
    execSync(`powershell -Command "Compress-Archive -Path '${sourceDir}\\*' -DestinationPath '${destZip}' -Force"`);
  } else {
    execSync(`zip -r '${destZip}' .`, { cwd: sourceDir });
  }
  console.log("Zip package created successfully!");
} catch (error) {
  console.error("Failed to create zip package:", error instanceof Error ? error.message : error);
  process.exit(1);
}

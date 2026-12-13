#!/usr/bin/env node
/**
 * Build the Android debug APK.
 *
 * The Gradle wrapper downloads its distribution on first use, which fails on
 * networks that cannot reach services.gradle.org. This script therefore:
 *
 *  1. picks a usable JDK 17 (Gradle 8.2 does not run on Java 21+),
 *  2. uses a local Gradle install when one is available, otherwise falls back
 *     to the committed wrapper,
 *  3. prints the APK path so it can be installed straight away.
 *
 * Overrides: GRADLE_BIN, JAVA_HOME, ANDROID_HOME.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const android = join(root, 'android');
const isWindows = process.platform === 'win32';

function javaMajor(javaExe) {
  const result = spawnSync(javaExe, ['-version'], { encoding: 'utf8' });
  if (result.status !== 0) return null;
  const text = `${result.stderr}${result.stdout}`;
  const match = text.match(/version "(\d+)/);
  return match ? Number(match[1]) : null;
}

function pickJavaHome() {
  const candidates = [];
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME);
  const jdkRoots = [
    join(process.env.LOCALAPPDATA ?? '', 'OpenCodeToolchains', 'jdk17'),
    'C:\\Program Files\\Java',
    'C:\\Program Files\\Eclipse Adoptium',
    'C:\\Program Files\\Microsoft',
  ];
  for (const base of jdkRoots) {
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base)) {
      const home = base.endsWith('jdk17') ? join(base, entry) : join(base, entry);
      if (/jdk-?17|jdk17/i.test(entry)) candidates.push(home);
    }
  }
  for (const home of candidates) {
    const exe = join(home, 'bin', isWindows ? 'java.exe' : 'java');
    if (existsSync(exe) && javaMajor(exe) === 17) return home;
  }
  return process.env.JAVA_HOME ?? null;
}

function pickGradle() {
  if (process.env.GRADLE_BIN && existsSync(process.env.GRADLE_BIN)) return process.env.GRADLE_BIN;
  const known = [
    join(process.env.LOCALAPPDATA ?? '', 'OpenCodeToolchains', 'gradle-8.2.1', 'bin', isWindows ? 'gradle.bat' : 'gradle'),
    join(process.env.USERPROFILE ?? '', '.gradle', 'bin', isWindows ? 'gradle.bat' : 'gradle'),
  ];
  for (const candidate of known) {
    if (existsSync(candidate)) return candidate;
  }
  const wrapper = join(android, isWindows ? 'gradlew.bat' : 'gradlew');
  return existsSync(wrapper) ? wrapper : 'gradle';
}

const javaHome = pickJavaHome();
if (!javaHome) {
  console.error('No JDK 17 found. Install one or set JAVA_HOME to a JDK 17 directory.');
  process.exit(1);
}

const gradle = pickGradle();
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');
if (!existsSync(sdk)) {
  console.error(`Android SDK not found at ${sdk}. Set ANDROID_HOME to your SDK location.`);
  process.exit(1);
}

const env = { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk };

console.log(`JDK:    ${javaHome}`);
console.log(`Gradle: ${gradle}`);
console.log(`SDK:    ${sdk}\n`);

const gradleArgs = ['assembleDebug', '--console=plain'];
if (isWindows && /\.(bat|cmd)$/i.test(gradle)) {
  // Node cannot spawn a .bat file directly on current Windows versions.
  const result = spawnSync('cmd.exe', ['/c', gradle, ...gradleArgs], { cwd: android, env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
} else {
  execFileSync(gradle, gradleArgs, { cwd: android, env, stdio: 'inherit' });
}

const apk = join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!existsSync(apk)) {
  console.error('Build finished but the APK is missing.');
  process.exit(1);
}
const mb = (statSync(apk).size / 1024 / 1024).toFixed(1);
console.log(`\nAPK ready (${mb} MB): ${apk}`);
console.log(`Install with: adb install -r "${apk}"`);

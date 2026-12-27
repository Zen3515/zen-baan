import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

export function launch(disableGL = false) {
  return chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined),
    args: disableGL
      ? ['--disable-webgl']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
}

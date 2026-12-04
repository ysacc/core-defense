import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'./e2e',
  fullyParallel:true,
  workers:3,
  timeout:25000,
  use:{
    baseURL:process.env.NEXUS_TEST_URL || 'http://127.0.0.1:3175',
    launchOptions:{executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox','--disable-webgl']},
  },
  webServer:process.env.NEXUS_TEST_URL ? undefined : {
    command:'python3 -m http.server 3175 --bind 127.0.0.1 --directory ../public',
    url:'http://127.0.0.1:3175',reuseExistingServer:false,
  },
});

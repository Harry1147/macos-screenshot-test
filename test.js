#!/usr/bin/env node

/**
 * macOS Screenshot Method Tester
 * Tests different screenshot approaches to find one without overlay
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, readFile, rm, mkdir } from 'fs/promises';
import { join } from 'path';

const execAsync = promisify(exec);
const TEST_DIR = './screenshots';
const DELAY_BETWEEN_TESTS = 2000; // 2 seconds between tests

// Test methods
const METHODS = [
  {
    name: '📸 imagesnap (full screen)',
    command: (path) => `imagesnap "${path}"`,
    description: 'Full screen capture with imagesnap'
  },
  {
    name: '📸 imagesnap (window by name)',
    command: (path) => `imagesnap -w "Slack" -o "${path}"`,
    description: 'Capture specific window by name',
    requires: 'Slack app running'
  },
  {
    name: '🖼️  screencapture (region)',
    command: (path) => `screencapture -x -T 0 -R 0,0,800,600 "${path}"`,
    description: 'Capture screen region (800x600 at 0,0)'
  },
  {
    name: '🖼️  screencapture (window by ID)',
    command: async (path) => {
      // Get Slack window ID
      try {
        const { stdout } = await execAsync(`
          osascript -e 'tell application "System Events"
            set slackProcess to process "Slack"
            set windowList to every window of slackProcess
            if (count of windowList) > 0 then
              return id of item 1 of windowList
            else
              return "0"
            end if
          end tell'
        `);
        const wid = stdout.trim() || '0';
        return `screencapture -x -l${wid} "${path}"`;
      } catch (e) {
        return `screencapture -x "${path}"`;
      }
    },
    description: 'Capture specific window by ID'
  },
  {
    name: '🎯 Playwright (browser screenshot)',
    command: async (path) => {
      // Create a test HTML file and capture with Playwright
      const html = `
        <html>
          <body style="margin:0;padding:20px;background:#f0f0f0;">
            <h1>Test Page</h1>
            <p>This is a test screenshot at ${new Date().toLocaleTimeString()}</p>
          </body>
        </html>
      `;
      const htmlPath = join(TEST_DIR, 'test.html');
      await writeFile(htmlPath, html);
      
      return `node -e "
        const { chromium } = require('playwright');
        (async () => {
          const browser = await chromium.launch({ headless: true });
          const page = await browser.newPage();
          await page.goto('file://${htmlPath}');
          await page.screenshot({ path: '${path}', fullPage: true });
          await browser.close();
        })()
      "`;
    },
    description: 'Capture browser page with Playwright (no overlay)'
  }
];

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testMethod(method, index) {
  const outputPath = join(TEST_DIR, `test_${index}_${Date.now()}.png`);
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`TEST ${index + 1}/${METHODS.length}: ${method.name}`);
  console.log(`${'='.repeat(60)}`);
  console.log(`📝 ${method.description}`);
  if (method.requires) {
    console.log(`⚠️  Requires: ${method.requires}`);
  }
  console.log(`⏳ Starting in 3 seconds...`);
  
  // Countdown
  for (let i = 3; i > 0; i--) {
    console.log(`   ${i}...`);
    await sleep(1000);
  }
  
  try {
    // Get command (may be async for some methods)
    let cmd = typeof method.command === 'function' 
      ? await method.command(outputPath)
      : method.command(outputPath);
    
    console.log(`\n🔧 Command: ${cmd.substring(0, 100)}${cmd.length > 100 ? '...' : ''}`);
    console.log(`📸 Capturing...`);
    
    // Execute
    const startTime = Date.now();
    await execAsync(cmd);
    const duration = Date.now() - startTime;
    
    // Verify file was created
    const stats = await readFile(outputPath);
    
    console.log(`✅ SUCCESS!`);
    console.log(`   📁 File: ${outputPath}`);
    console.log(`   📊 Size: ${(stats.length / 1024).toFixed(2)} KB`);
    console.log(`   ⏱️  Duration: ${duration}ms`);
    console.log(`   👁️  Did you see an overlay? (Y/N)`);
    
    return {
      success: true,
      method: method.name,
      file: outputPath,
      size: stats.length,
      duration,
      overlay: null // Will be filled by user input
    };
    
  } catch (error) {
    console.log(`❌ FAILED!`);
    console.log(`   Error: ${error.message}`);
    
    return {
      success: false,
      method: method.name,
      error: error.message
    };
  }
}

async function getUserFeedback(results) {
  console.log(`\n\n${'='.repeat(60)}`);
  console.log('📋 FEEDBACK TIME!');
  console.log(`${'='.repeat(60)}`);
  console.log('\nFor each successful test, did you see a screenshot overlay/flash?');
  console.log('(Check the screenshots folder to verify)\n');
  
  const feedback = [];
  for (const result of results) {
    if (result.success) {
      console.log(`📸 ${result.method}`);
      console.log(`   File: ${result.file}`);
      console.log(`   Size: ${(result.size / 1024).toFixed(2)} KB`);
      console.log(`   → Did you see an overlay? (y/n): `);
      
      // For now, just collect the info - user will report manually
      feedback.push({
        method: result.method,
        file: result.file,
        needsFeedback: true
      });
    }
  }
  
  return feedback;
}

async function main() {
  console.log('🖥️  macOS Screenshot Method Tester');
  console.log('='.repeat(60));
  console.log('\nThis will test different screenshot methods.');
  console.log('Watch for overlay/flash during each test.\n');
  console.log(`📁 Screenshots will be saved to: ${TEST_DIR}/`);
  console.log(`⏱️  ${DELAY_BETWEEN_TESTS/1000}s pause between tests\n`);
  
  // Create test directory
  await mkdir(TEST_DIR, { recursive: true });
  
  console.log('Press Enter to start...');
  await new Promise(resolve => {
    process.stdin.once('data', resolve);
  });
  
  // Run tests
  const results = [];
  for (let i = 0; i < METHODS.length; i++) {
    const result = await testMethod(METHODS[i], i);
    results.push(result);
    
    if (i < METHODS.length - 1) {
      console.log(`\n⏳ Waiting ${DELAY_BETWEEN_TESTS/1000}s before next test...`);
      await sleep(DELAY_BETWEEN_TESTS);
    }
  }
  
  // Summary
  const feedback = await getUserFeedback(results);
  
  console.log(`\n\n${'='.repeat(60)}`);
  console.log('📊 SUMMARY');
  console.log(`${'='.repeat(60)}`);
  
  const successCount = results.filter(r => r.success).length;
  console.log(`\n✅ Successful: ${successCount}/${METHODS.length}`);
  console.log(`❌ Failed: ${METHODS.length - successCount}/${METHODS.length}`);
  
  console.log('\n📁 All screenshots saved to:', TEST_DIR);
  console.log('\n💡 Next steps:');
  console.log('   1. Review the screenshots in that folder');
  console.log('   2. Note which methods showed NO overlay');
  console.log('   3. Report back which method(s) worked best');
  console.log('   4. We\\ll use that method for the Truth Social scraper!\n');
  
  // Save results to file
  const reportPath = join(TEST_DIR, 'test-results.json');
  await writeFile(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    results,
    feedback
  }, null, 2));
  
  console.log(`📄 Test report saved to: ${reportPath}\n`);
}

main().catch(console.error);

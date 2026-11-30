import fs from 'fs';
import path from 'path';

const appPath = path.join(process.cwd(), 'src', 'App.tsx');
try {
  let content = fs.readFileSync(appPath, 'utf8');

  // Preferred: major.revision like 1.0101
  const shortRegex = /const BUILD_NUMBER = '(\d+)\.(\d+)';/;
  // Legacy: major.minor.build like 1.0.0001
  const tripleRegex = /const BUILD_NUMBER = '(\d+)\.(\d+)\.(\d+)';/;
  // Older date-style: 2026.07.27.01
  const legacyRegex = /const BUILD_NUMBER = '(\d+)\.(\d+)\.(\d+)\.(\d+)';/;

  const shortMatch = content.match(shortRegex);
  const tripleMatch = content.match(tripleRegex);

  if (shortMatch && !tripleMatch) {
    const major = parseInt(shortMatch[1], 10);
    const revision = parseInt(shortMatch[2], 10) + 1;
    const padded = String(revision).padStart(4, '0');
    const newVersion = `${major}.${padded}`;

    content = content.replace(shortRegex, `const BUILD_NUMBER = '${newVersion}';`);
    content = content.replace(
      /const VERSION_NUMBER = 'v?[^']+';/,
      `const VERSION_NUMBER = 'v${newVersion}';`
    );
    fs.writeFileSync(appPath, content, 'utf8');
    console.log(`[BUILD SYSTEM] Automated version and build increment executed. New build context: ${newVersion}`);
  } else if (tripleMatch) {
    const major = parseInt(tripleMatch[1], 10);
    const minor = parseInt(tripleMatch[2], 10);
    const buildNum = parseInt(tripleMatch[3], 10) + 1;
    const paddedBuild = String(buildNum).padStart(4, '0');
    const newVersion = `${major}.${minor}.${paddedBuild}`;

    content = content.replace(tripleRegex, `const BUILD_NUMBER = '${newVersion}';`);
    fs.writeFileSync(appPath, content, 'utf8');
    console.log(`[BUILD SYSTEM] Automated version and build increment executed. New build context: ${newVersion}`);
  } else if (content.match(legacyRegex)) {
    content = content.replace(legacyRegex, `const BUILD_NUMBER = '1.0101';`);
    content = content.replace(
      /const VERSION_NUMBER = 'v?[^']+';/,
      `const VERSION_NUMBER = 'v1.0101';`
    );
    fs.writeFileSync(appPath, content, 'utf8');
    console.log(`[BUILD SYSTEM] Initialized App version context to 1.0101`);
  } else {
    console.warn('[BUILD SYSTEM] const BUILD_NUMBER pattern not matched in src/App.tsx');
  }
} catch (err) {
  console.error('[BUILD SYSTEM] Failed to read or write src/App.tsx for build increment:', err);
}

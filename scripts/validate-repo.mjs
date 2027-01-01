import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const errors = [];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

const allFiles = walk(root);

// 1. Validate all JSON and .asmdef files parse cleanly.
for (const file of allFiles) {
  if (file.endsWith('.json') || file.endsWith('.asmdef')) {
    try {
      JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      errors.push(`Invalid JSON in ${path.relative(root, file)}: ${err.message}`);
    }
  }
}

// 2. Enforce hexagonal architecture rules on .asmdef boundaries.
const coreAsmdefPath = path.join(
  root,
  'apps/game-unity/Assets/_Project/Core/AntiGraAR.Core.asmdef'
);
if (!fs.existsSync(coreAsmdefPath)) {
  errors.push('Missing AntiGraAR.Core.asmdef');
} else {
  const coreAsmdef = JSON.parse(fs.readFileSync(coreAsmdefPath, 'utf8'));
  if ((coreAsmdef.references ?? []).length !== 0) {
    errors.push('AntiGraAR.Core must have zero assembly references.');
  }
}

// 3. Enforce no AR SDK imports or platform directives inside Core/.
const coreDir = path.join(root, 'apps/game-unity/Assets/_Project/Core');
if (fs.existsSync(coreDir)) {
  for (const file of walk(coreDir).filter((f) => f.endsWith('.cs'))) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(root, file);
    if (/UnityEngine\.XR\.AR/.test(content)) {
      errors.push(`Forbidden AR SDK reference in Core: ${rel}`);
    }
    if (/System\.Linq/.test(content)) {
      errors.push(`Forbidden System.Linq import in Core (zero-alloc rule): ${rel}`);
    }
    if (/#if\s+UNITY_(IOS|ANDROID|WEBGL)/.test(content)) {
      errors.push(`Forbidden platform directive in Core: ${rel}`);
    }
  }
}

// 4. Verify no accidental relative markdown link breaks.
const mdLinkRegex = /\]\((?!https?:\/\/|#)([^)]+)\)/g;
for (const file of allFiles.filter((f) => f.endsWith('.md'))) {
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = mdLinkRegex.exec(content)) !== null) {
    const target = match[1].split('#')[0];
    if (!target) continue;
    const resolved = path.resolve(path.dirname(file), target);
    if (!fs.existsSync(resolved)) {
      errors.push(`Broken link in ${path.relative(root, file)} -> ${match[1]}`);
    }
  }
}

// 5. Verify no unwanted CI/CD workflow directory exists.
if (fs.existsSync(path.join(root, '.github/workflows'))) {
  errors.push('Unexpected .github/workflows directory (manual builds only).');
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Repo validation passed (${allFiles.length} files checked).`);

/**
 * 检查项目中的内联样式使用情况
 * 运行: bun run scripts/check-inline-styles.ts
 */

import { readdir, readFile } from 'fs/promises';
import { join, extname } from 'path';

interface InlineStyleReport {
  file: string;
  line: number;
  content: string;
  type: 'style-prop' | 'style-attr';
}

const IGNORE_PATTERNS = [
  /node_modules/,
  /\.next/,
  /out/,
  /build/,
  /\.git/,
];

async function findFiles(dir: string, extensions: string[]): Promise<string[]> {
  const files: string[] = [];
  
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      
      // 跳过忽略的目录
      if (IGNORE_PATTERNS.some(pattern => pattern.test(fullPath))) {
        continue;
      }
      
      if (entry.isDirectory()) {
        const subFiles = await findFiles(fullPath, extensions);
        files.push(...subFiles);
      } else if (entry.isFile()) {
        const ext = extname(entry.name);
        if (extensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error);
  }
  
  return files;
}

async function checkFile(filePath: string): Promise<InlineStyleReport[]> {
  const reports: InlineStyleReport[] = [];
  
  try {
    const content = await readFile(filePath, 'utf-8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // 检查 style={...} 模式
      if (/style\s*=\s*\{/.test(line)) {
        // 跳过 prop 传递（如 style={style} 其中 style 是变量名，不是内联样式对象）
        // 检查是否是 prop 传递：style={variableName} 且 variableName 不是对象字面量
        const isPropPassing = /style\s*=\s*\{[a-zA-Z_$][a-zA-Z0-9_$]*\}/.test(line);
        
        if (isPropPassing) {
          // 这是 prop 传递，不是内联样式，跳过
          return;
        }
        
        // 检查是否是动态 CSS 变量（允许的情况）
        const isDynamicCSSVar = /--[\w-]+/.test(line);
        
        // 检查是否是必要的内联样式（如 transform, position, filter, width 等）
        const isNecessary = /(transform|position|backfaceVisibility|WebkitBackfaceVisibility|inset|filter|boxShadow|width|height|animationDelay|--[\w-]+)/.test(line);
        
        // 检查是否是简单的静态样式（可以移到 CSS）
        const isSimpleStatic = /(position:\s*['"]relative['"]|position:\s*['"]absolute['"])/.test(line) && 
                               !isDynamicCSSVar && 
                               line.split(',').length <= 2;
        
        if (!isNecessary || isSimpleStatic) {
          reports.push({
            file: filePath,
            line: index + 1,
            content: line.trim(),
            type: 'style-prop',
          });
        }
      }
      
      // 检查 style="..." 模式（应该完全禁止）
      if (/style\s*=\s*"/.test(line)) {
        reports.push({
          file: filePath,
          line: index + 1,
          content: line.trim(),
          type: 'style-attr',
        });
      }
    });
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
  }
  
  return reports;
}

async function main() {
  console.log('🔍 检查内联样式使用情况...\n');
  
  const appDir = join(process.cwd(), 'app');
  const files = await findFiles(appDir, ['.tsx', '.ts', '.jsx', '.js']);
  
  console.log(`找到 ${files.length} 个文件需要检查\n`);
  
  const allReports: InlineStyleReport[] = [];
  
  for (const file of files) {
    const reports = await checkFile(file);
    allReports.push(...reports);
  }
  
  // 按文件分组
  const reportsByFile = new Map<string, InlineStyleReport[]>();
  allReports.forEach(report => {
    const relativePath = report.file.replace(process.cwd() + '\\', '').replace(process.cwd() + '/', '');
    if (!reportsByFile.has(relativePath)) {
      reportsByFile.set(relativePath, []);
    }
    reportsByFile.get(relativePath)!.push(report);
  });
  
  if (reportsByFile.size === 0) {
    console.log('✅ 未发现内联样式问题！\n');
    return;
  }
  
  console.log(`⚠️  发现 ${allReports.length} 处内联样式使用：\n`);
  
  // 输出报告
  reportsByFile.forEach((reports, file) => {
    console.log(`📄 ${file}`);
    reports.forEach(report => {
      const icon = report.type === 'style-attr' ? '❌' : '⚠️';
      console.log(`  ${icon} 第 ${report.line} 行: ${report.content.substring(0, 80)}${report.content.length > 80 ? '...' : ''}`);
    });
    console.log('');
  });
  
  // 统计
  const stylePropCount = allReports.filter(r => r.type === 'style-prop').length;
  const styleAttrCount = allReports.filter(r => r.type === 'style-attr').length;
  
  console.log('\n📊 统计：');
  console.log(`  - style={...} 使用: ${stylePropCount} 处`);
  console.log(`  - style="..." 使用: ${styleAttrCount} 处（应完全移除）`);
  console.log(`  - 总计: ${allReports.length} 处\n`);
  
  console.log('💡 建议：');
  console.log('  1. 将静态样式移到 CSS 文件或 Tailwind 类名');
  console.log('  2. 动态样式（如 CSS 变量）可以保留，但应尽量使用 CSS 类');
  console.log('  3. 完全禁止使用 style="..." 字符串形式的内联样式\n');
  
  // 退出码
  process.exit(styleAttrCount > 0 ? 1 : 0);
}

main().catch(console.error);


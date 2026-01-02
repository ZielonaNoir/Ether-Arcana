/**
 * 批量下载塔罗牌图片到本地
 * 使用方法: bun run scripts/download-cards.ts
 */

import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

// 图片源地址
const PROXY_BASE = "https://wsrv.nl/?url=steve-p.org/cards/small/";
const OUTPUT_DIR = join(process.cwd(), 'public', 'images', 'cards');

// 生成图片URL
const getCardUrl = (suitCode: string, rankCode: string): string => {
  return `${PROXY_BASE}sm_RWSa-${suitCode}-${rankCode}.webp`;
};

// 生成本地文件名
const getLocalFileName = (suitCode: string, rankCode: string): string => {
  return `sm_RWSa-${suitCode}-${rankCode}.webp`;
};

// 获取rankCode（与constants.ts中的逻辑一致）
const getRankCode = (index: number): string => {
  if (index === 0) return '0A'; // Ace
  if (index >= 1 && index <= 8) return `0${index + 1}`; // 2-9
  if (index === 9) return '10'; // 10
  if (index === 10) return 'J1'; // Page
  if (index === 11) return 'J2'; // Knight
  if (index === 12) return 'QU'; // Queen
  if (index === 13) return 'KI'; // King
  return '00';
};

// 下载单张图片
async function downloadImage(url: string, filePath: string): Promise<boolean> {
  try {
    console.log(`正在下载: ${url}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`❌ 下载失败: ${url} (${response.status})`);
      return false;
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    await writeFile(filePath, buffer);
    console.log(`✅ 已保存: ${filePath}`);
    return true;
  } catch (error) {
    console.error(`❌ 下载错误: ${url}`, error);
    return false;
  }
}

// 主函数
async function main() {
  console.log('🚀 开始批量下载塔罗牌图片...\n');
  
  // 创建输出目录
  if (!existsSync(OUTPUT_DIR)) {
    await mkdir(OUTPUT_DIR, { recursive: true });
    console.log(`📁 已创建目录: ${OUTPUT_DIR}\n`);
  }
  
  const images: Array<{ url: string; filePath: string; name: string }> = [];
  
  // 1. 大阿卡纳 (Major Arcana) - 22张
  // T-00 到 T-21
  for (let i = 0; i <= 21; i++) {
    const rankCode = i.toString().padStart(2, '0');
    const url = getCardUrl('T', rankCode);
    const fileName = getLocalFileName('T', rankCode);
    const filePath = join(OUTPUT_DIR, fileName);
    images.push({ url, filePath, name: `Major Arcana ${i}` });
  }
  
  // 2. 小阿卡纳 (Minor Arcana) - 56张
  const suits = [
    { code: 'W', name: 'Wands' },
    { code: 'C', name: 'Cups' },
    { code: 'S', name: 'Swords' },
    { code: 'P', name: 'Pentacles' },
  ];
  
  for (const suit of suits) {
    for (let i = 0; i < 14; i++) {
      const rankCode = getRankCode(i);
      const url = getCardUrl(suit.code, rankCode);
      const fileName = getLocalFileName(suit.code, rankCode);
      const filePath = join(OUTPUT_DIR, fileName);
      images.push({ url, filePath, name: `${suit.name} ${i + 1}` });
    }
  }
  
  console.log(`📊 总共需要下载 ${images.length} 张图片\n`);
  
  // 批量下载（带并发控制）
  const CONCURRENT = 5; // 同时下载5张
  let successCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < images.length; i += CONCURRENT) {
    const batch = images.slice(i, i + CONCURRENT);
    const results = await Promise.all(
      batch.map(({ url, filePath }) => downloadImage(url, filePath))
    );
    
    results.forEach(success => {
      if (success) successCount++;
      else failCount++;
    });
    
    // 显示进度
    const progress = ((i + batch.length) / images.length * 100).toFixed(1);
    console.log(`📈 进度: ${progress}% (${i + batch.length}/${images.length})\n`);
    
    // 避免请求过快，稍微延迟
    if (i + CONCURRENT < images.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  
  console.log('\n✨ 下载完成！');
  console.log(`✅ 成功: ${successCount} 张`);
  console.log(`❌ 失败: ${failCount} 张`);
  
  if (failCount > 0) {
    console.log('\n⚠️  部分图片下载失败，请检查网络连接或图片源是否可用。');
  }
}

// 运行
main().catch(console.error);


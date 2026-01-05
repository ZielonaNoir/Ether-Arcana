# 快速部署

## 本地构建

```bash
bun run build
```

## 需要复制的文件

```bash
# 必需文件
.next/              # 构建输出
public/             # 静态资源
package.json        # 依赖信息
next.config.ts      # Next.js 配置

# 可选但推荐
ecosystem.config.js # PM2 配置
bun.lockb           # 锁定文件（或 package-lock.json）
```

## 复制命令

### 使用 rsync（推荐，自动排除缓存）

```bash
rsync -avz \
  --exclude='.next/cache' \
  --exclude='.next/dev' \
  --exclude='.next/turbopack' \
  --exclude='.next/trace*' \
  --exclude='.next/diagnostics' \
  .next/ \
  public/ \
  package.json \
  next.config.ts \
  ecosystem.config.js \
  TencentCloudYaRuAdmin:/data/CygneNoir/
```

### 使用 scp（会复制所有文件，包括缓存）

```bash
# 注意：这会复制缓存文件，传输较慢
scp -r .next public package.json next.config.ts ecosystem.config.js \
  TencentCloudYaRuAdmin:/data/CygneNoir/
```

## 服务器上执行

```bash
ssh TencentCloudYaRuAdmin
cd /data/CygneNoir
bun install --production
pm2 restart ether-arcana
```

## 注意

- ❌ 不要复制 `node_modules`（服务器上重新安装）
- ❌ 不要复制 `.env.local`（服务器上手动配置）
- ✅ 确保服务器上已有 `.env.local` 文件


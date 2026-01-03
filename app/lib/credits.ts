/**
 * @deprecated 此文件已废弃，请使用 credits-supabase.ts
 * 
 * 此文件保留仅用于向后兼容，新代码请使用：
 * - app/lib/credits-supabase.ts
 * 
 * 迁移说明：
 * - 所有积分相关功能已迁移到 Supabase
 * - 未登录用户仍可使用 localStorage 作为后备方案
 * - formatCredits 函数已迁移到 credits-supabase.ts
 */

// 重新导出 formatCredits 以保持向后兼容
export { formatCredits } from './credits-supabase';

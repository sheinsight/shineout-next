/**
 * 微前端（sodoc）下 URL 规范化。
 *
 * 文档使用 hash 路由，标准地址形如 https://sodoc.sheincorp.cn/shineout#/cn/component/shineout/Input。
 * 但用户经常访问带有多余 path 的地址，例如：
 *   /shineout/cn/doc/shineout/changelog#/cn/component/shineout/Input  -> /shineout#/cn/component/shineout/Input
 *   /shineout/cn/doc/shineout/changelog                               -> /shineout#/cn/doc/shineout/changelog
 *
 * 必须在 store 等模块读取 location.hash 之前执行，所以在入口文件最先 import。
 * 使用 history.replaceState，不刷新页面，也不增加历史记录。
 */

// 匹配 /shineout/xxx，前缀后必须有额外路径（/shineout 或 /shineout/ 本身是标准地址，不处理）
const EXTRA_PATH_REG = /^(\/shineout)(\/.+)$/;
// 宿主可能把无 hash 的地址重定向到首页，这种 hash 不代表用户真实意图
const DEFAULT_HASH_REG = /^#\/(cn|en)\/home\/?$/;

export const normalizeUrl = (loc: Location = window.location, history: History = window.history) => {
  const matched = loc.pathname.match(EXTRA_PATH_REG);
  if (!matched) return;

  const [, base, extraPath] = matched;
  const { hash, search } = loc;

  const hashIsRoute = hash.startsWith('#/') && !DEFAULT_HASH_REG.test(hash);
  // 有明确的 hash 路由就以 hash 为准，否则把多余的 path 搬到 hash 里
  const nextHash = hashIsRoute ? hash : `#${extraPath.replace(/\/+$/, '')}`;

  history.replaceState(history.state, '', `${base}${search}${nextHash}`);
};

normalizeUrl();

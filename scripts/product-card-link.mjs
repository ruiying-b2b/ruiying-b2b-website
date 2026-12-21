// 让 SPA 里的「产品卡片」点图片或标题就进详情页。
//
// 背景
// ----
// 17 个产品详情页 /products/<slug>/ 是 build.mjs 生成的真静态页（无 React 路由）。
// 首页与 /products 列表在浏览器里由 React 的 product-card 组件渲染，原来只有底部
// 一个 text-link（build.mjs 已把它改成 `to:e.url`，文案 "View specs"）能进详情页，
// 图片和标题都不是链接 —— 用户点卡片本体没有反应。
//
// 这里做什么
// ----------
// 在 build 之后对 dist 里的前端 bundle 做定点替换（build.mjs 已把 content/products.json
// 注入成前端数组，每条都带 url 字段，所以这里直接用 e.url，不再自己算 slug）：
//   1) 主图外面套一层 <a href="e.url">；
//   2) 标题文字套一层 <a href="e.url">；
//   3) 在 css 里补上让链接继承配色、不显示下划线的规则。
// 注意用普通 <a>（不是 Router Link）：详情页是静态页、SPA 路由里没有这条路径，
// 走客户端跳转会掉进 path:"*" 的兜底页，必须是真实整页跳转。
//
// 每处替换都断言命中次数，命中数不对就让构建失败；最后再校验 bundle 里 17 条
// 产品的 url 与 dist/products/ 下真实生成的目录一一对应，防止数据漂移。

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ASSETS = 'dist/assets';
const PRODUCT_ROOT = 'dist/products';

const bundles = readdirSync(ASSETS).filter((f) => /^index-.*\.js$/.test(f));
if (bundles.length !== 1) {
  console.error(`✗ 期望 dist/assets 下正好 1 个 index-*.js，实际 ${bundles.length} 个`);
  process.exit(1);
}
const jsPath = join(ASSETS, bundles[0]);
let src = readFileSync(jsPath, 'utf8');

const MARK = 'className:"product-link"';

if (src.includes(MARK)) {
  console.log('· bundle 已包含产品卡片链接补丁，跳过替换');
} else {
  // 主图节点的 alt 文案在 build.mjs 里会被改写成英文，所以用正则匹配节点本身。
  const imgNode = /s\.jsx\("img",\{src:n,alt:`[^`]*`,loading:"eager",decoding:"async"\}\)/g;
  const hits1 = (src.match(imgNode) || []).length;
  console.log(`${hits1 === 1 ? '✓' : '✗'} 卡片主图套链接: ${hits1} 处（预期 1）`);
  if (hits1 !== 1) {
    console.error('✗ 产品卡片主图结构已变，脚本中止（请重新确认 bundle 里的组件写法）');
    process.exit(1);
  }
  src = src.replace(
    imgNode,
    (m) =>
      `s.jsx("a",{href:e.url||"/products/","aria-label":"View "+e.name+" details",className:"product-image-link",children:${m}})`
  );

  const find2 = 's.jsx("h3",{children:e.name})';
  const hits2 = src.split(find2).length - 1;
  console.log(`${hits2 === 1 ? '✓' : '✗'} 卡片标题套链接: ${hits2} 处（预期 1）`);
  if (hits2 !== 1) {
    console.error('✗ 产品卡片标题结构已变，脚本中止');
    process.exit(1);
  }
  src = src
    .split(find2)
    .join(
      's.jsx("h3",{children:s.jsx("a",{href:e.url||"/products/",className:"product-link",children:e.name})})'
    );

  writeFileSync(jsPath, src);
  console.log('✓ 已写入图片链接 / 标题链接');
}

// ---- 校验：bundle 里的 url 必须对得上真实生成的详情页目录 ----
const dirs = new Set(
  readdirSync(PRODUCT_ROOT).filter((d) => statSync(join(PRODUCT_ROOT, d)).isDirectory())
);
const urls = [...src.matchAll(/"url":"(\/products\/[^"]*)"/g)].map((m) => m[1]);
const bad = urls.filter((u) => !dirs.has(u.replace(/^\/products\//, '').replace(/\/$/, '')));
const covered = new Set(urls.map((u) => u.replace(/^\/products\//, '').replace(/\/$/, '')));
const extra = [...dirs].filter((d) => !covered.has(d));

console.log(`· bundle 产品 url ${urls.length} 条，详情页目录 ${dirs.size} 个`);
if (bad.length) {
  console.error('✗ 以下卡片链接指向不存在的详情页：\n' + bad.join('\n'));
  process.exit(1);
}
if (urls.length < 17) {
  console.error(`✗ bundle 里只找到 ${urls.length} 条产品 url，少于 17 条，链接可能不完整`);
  process.exit(1);
}
if (extra.length) {
  console.warn(`· 以下详情页没有对应卡片（可能是新增产品尚未进 bundle）：${extra.join(', ')}`);
}

// ---- 样式：链接继承卡片配色、去掉下划线 ----
const css = readdirSync(ASSETS).filter((f) => /^index-.*\.css$/.test(f));
if (css.length !== 1) {
  console.error(`✗ 期望 dist/assets 下正好 1 个 index-*.css，实际 ${css.length} 个`);
  process.exit(1);
}
const cssPath = join(ASSETS, css[0]);
const cssSrc = readFileSync(cssPath, 'utf8');
if (!cssSrc.includes('.product-link{')) {
  writeFileSync(
    cssPath,
    `${cssSrc}\n.product-image-link{display:block}\n.product-image-link img{cursor:pointer}\n.product-link{color:inherit;text-decoration:none}\n.product-link:hover{text-decoration:underline}\n`
  );
  console.log('✓ 已补充卡片链接样式');
}

console.log('✓ 产品卡片链接完成（点图片或标题进入详情页）');

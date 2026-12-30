// helloproxy 持久化扩展：按延迟选最快（长周期 + 大容差）+ 故障转移备份 + 分类策略组
// 每次订阅更新后自动重跑，无设备专属节点名，可安全同步到其他设备
const main = (config) => {
  if (!config || typeof config !== 'object') return config;
  const proxies = config.proxies || [];
  const all = [];
  for (let i = 0; i < proxies.length; i++) {
    const p = proxies[i];
    const n = p && p.name;
    if (typeof n === 'string' && n !== 'DIRECT' && n !== 'REJECT') all.push(n);
  }
  if (all.length === 0) return config;

  config['proxy-groups'] = config['proxy-groups'] || [];
  const owned = [
    '自动选择', '故障转移', '🤖 AI 服务', '📺 流媒体', '📲 Telegram',
    '📱 社交媒体', '🌐 Google 服务', '🎮 游戏平台', '🍎 Apple 服务',
    '🪟 Microsoft 服务', '🛑 广告拦截',
  ];
  const groups = [];
  for (let i = 0; i < config['proxy-groups'].length; i++) {
    const g = config['proxy-groups'][i];
    if (g && owned.indexOf(g.name) === -1) groups.push(g);
  }

  // 自动选择：按延迟挑最快；用 Cloudflare 轻量端点探测，确保挑中的节点也能连 Cloudflare
  // 3600s 才重测一次、容差 500ms（延迟差不足 500ms 不换），探测失败自动排除
  groups.unshift({
    name: '自动选择',
    type: 'url-test',
    url: 'https://www.cloudflare.com/cdn-cgi/trace',
    interval: 3600,
    tolerance: 500,
    lazy: false,
    proxies: all,
  });

  // 故障转移：按列表顺序不通才换，作为手动备份组保留
  groups.unshift({
    name: '故障转移',
    type: 'fallback',
    url: 'https://www.cloudflare.com/cdn-cgi/trace',
    interval: 600,
    lazy: false,
    proxies: all,
  });

  // 复刻宝可梦 9 个分类选择组，默认项对齐宝可梦订阅
  const categories = [
    ['🤖 AI 服务', ['自动选择', '故障转移']],
    ['📺 流媒体', ['自动选择', 'DIRECT', '故障转移']],
    ['📲 Telegram', ['自动选择', '故障转移']],
    ['📱 社交媒体', ['自动选择', 'DIRECT', '故障转移']],
    ['🌐 Google 服务', ['自动选择', '故障转移']],
    ['🎮 游戏平台', ['自动选择', 'DIRECT', '故障转移']],
    ['🍎 Apple 服务', ['自动选择', 'DIRECT', '故障转移']],
    ['🪟 Microsoft 服务', ['自动选择', 'DIRECT', '故障转移']],
    ['🛑 广告拦截', ['REJECT', 'DIRECT', '自动选择', '故障转移']],
  ];
  for (let i = 0; i < categories.length; i++) {
    const name = categories[i][0];
    const head = categories[i][1];
    const rest = [];
    for (let j = 0; j < all.length; j++) {
      if (head.indexOf(all[j]) === -1) rest.push(all[j]);
    }
    groups.push({ name: name, type: 'select', proxies: head.concat(rest) });
  }
  config['proxy-groups'] = groups;

  // 主组默认走「自动选择」（最快可用）
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (g && g.type === 'select' && (g.name === 'helloProxy' || g.name === '选择出口' || g.name === '宝可梦')) {
      const heads = ['自动选择', '故障转移'];
      const rest = [];
      const cur = g.proxies || [];
      for (let j = 0; j < cur.length; j++) {
        if (heads.indexOf(cur[j]) === -1) rest.push(cur[j]);
      }
      g.proxies = heads.concat(rest);
    }
  }
  return config;
};

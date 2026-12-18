import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ERA_OUT_DIR = path.resolve('public/players/era');
const ERA_TS_OUT = path.resolve('src/data/playerEraPhotos.ts');

fs.mkdirSync(ERA_OUT_DIR, { recursive: true });

const LP_HEADERS = {
  'User-Agent': 'ValorantChampionsMayhem/1.0 (https://vct-mayhem.vercel.app)',
  'Accept-Encoding': 'gzip',
  Accept: 'application/json',
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

function norm(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toSlug(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Canonical team key + all aliases/tags/prefixes used in Liquipedia Commons filenames & FileInfo
const TEAM_DEFINITIONS = [
  ['100 thieves', ['100 thieves', '100t']],
  ['bilibili gaming', ['bilibili gaming', 'bilibili', 'blg']],
  ['boom esports', ['boom esports', 'boom', 'bme']],
  ['drx', ['drx', 'vision strikers', 'vs']],
  ['edward gaming', ['edward gaming', 'edg']],
  ['evil geniuses', ['evil geniuses', 'eg']],
  ['fnatic', ['fnatic', 'fnc']],
  ['funplus phoenix', ['funplus phoenix', 'fpx']],
  ['furia', ['furia', 'fur', 'furia esports']],
  ['fut esports', ['fut esports', 'fut', 'futbolist']],
  ['g2 esports', ['g2 esports', 'g2']],
  ['gen.g', ['gen.g', 'gen.g esports', 'geng', 'gen g']],
  ['giants', ['giants', 'giants gaming', 'giantx', 'gia', 'gx']],
  ['global esports', ['global esports', 'ge']],
  ['jd gaming', ['jd gaming', 'jdg']],
  ['karmine corp', ['karmine corp', 'kc']],
  ['kru esports', ['kru esports', 'kru', 'krü', 'krü esports']],
  ['leviatan', ['leviatan', 'leviatán', 'lev', 'leviatan esports']],
  ['loud', ['loud', 'lll']],
  ['mibr', ['mibr']],
  ['natus vincere', ['natus vincere', 'navi', 'na vi']],
  ['nongshim redforce', ['nongshim redforce', 'nongshim', 'ns redforce', 'sin prisa']],
  ['nrg', ['nrg', 'nrg esports']],
  ['optic gaming', ['optic gaming', 'optic', 'opt']],
  ['paper rex', ['paper rex', 'prx']],
  ['sentinels', ['sentinels', 'sen']],
  ['t1', ['t1']],
  ['talon esports', ['talon esports', 'talon', 'tln']],
  ['team heretics', ['team heretics', 'heretics', 'th']],
  ['team liquid', ['team liquid', 'liquid', 'tl']],
  ['team vitality', ['team vitality', 'vitality', 'vit']],
  ['trace esports', ['trace esports', 'trace', 'te']],
  ['tyloo', ['tyloo', 'tyl']],
  ['xerxia', ['xerxia', 'xerxia esports', 'xia']],
  ['xi lai gaming', ['xi lai gaming', 'xlg', 'xlg esports']],
  ['xset', ['xset']],
  ['zeta division', ['zeta division', 'zeta']],
  // Additional VCT orgs (for accurate detection so other-team photos are never misassigned)
  ['cloud9', ['cloud9', 'c9']],
  ['bleed', ['bleed', 'bleed esports', 'bld']],
  ['envy', ['envy', 'team envy', 'nv']],
  ['gambit', ['gambit', 'gambit esports', 'm3 champions', 'm3c']],
  ['acend', ['acend', 'ace']],
  ['guild', ['guild', 'guild esports']],
  ['koi', ['koi', 'movistar koi']],
  ['gentle mates', ['gentle mates', 'm8']],
  ['apeks', ['apeks']],
  ['bbl esports', ['bbl esports', 'bbl']],
  ['rex regum qeon', ['rex regum qeon', 'rrq']],
  ['team secret', ['team secret', 'secret', 'ts']],
  ['detonation focusme', ['detonation focusme', 'dfm']],
  ['dragon ranger gaming', ['dragon ranger gaming', 'drg']],
  ['all gamers', ['all gamers', 'ag']],
  ['wolves esports', ['wolves esports', 'wolves', 'wol']],
  ['nova esports', ['nova esports', 'nova']],
  ['titan esports club', ['titan esports club', 'tec']],
  ['northeption', ['northeption', 'nth']],
  ['crazy raccoon', ['crazy raccoon', 'cr']],
];

function canonicalTeam(teamName) {
  const n = norm(teamName);
  for (const [canon, aliases] of TEAM_DEFINITIONS) {
    for (const a of aliases) {
      if (norm(a) === n) return canon;
    }
  }
  return n;
}

function detectTeamsInText(text) {
  const found = new Set();
  const padded = ` ${norm(text)} `;
  if (!padded.trim()) return found;

  for (const [canon, aliases] of TEAM_DEFINITIONS) {
    for (const a of aliases) {
      const na = norm(a);
      if (!na) continue;
      // Short 2-letter tags like 'te', 'ge', 'ag', 'cr', 'ts', 'vs' only match when uppercase in original text or exact featured2
      if (na.length <= 2 && !['t1', 'g2', 'c9', 'eg', 'tl', 'th', 'kc'].includes(na)) {
        const upperRe = new RegExp(`(?:^|[^A-Za-z0-9])${a.toUpperCase()}(?:$|[^A-Za-z0-9])`);
        if (upperRe.test(text || '')) found.add(canon);
      } else if (padded.includes(` ${na} `)) {
        found.add(canon);
      }
    }
  }
  return found;
}

const IGN_ALIASES = {
  nzr: ['nozwerr', 'nzr'],
  nozwerr: ['nozwerr', 'nzr'],
  lewn: ['lewn'],
  zmjjkk: ['zmjjkk', 'kangkang'],
  t3xture: ['t3xture', 'texture'],
  victor: ['victor', 'food'],
  sayaplayer: ['sayaplayer', 'spyder'],
  dimasick: ['dimasick', 'dimaoneshot'],
  tzh: ['tzh', 'nizhaotzh'],
  mazin: ['mazin', 'mzn'],
  heib: ['heib', 'heybay'],
  heybay: ['heib', 'heybay'],
};

function getPlayerAliases(ign) {
  const base = norm(ign);
  const compact = base.replace(/\s+/g, '');
  const set = new Set([base, compact]);
  for (const [k, arr] of Object.entries(IGN_ALIASES)) {
    if (k === compact || arr.includes(compact)) {
      set.add(k);
      for (const a of arr) set.add(norm(a));
    }
  }
  return set;
}

function loadAllCards() {
  const cards = [];
  for (const yr of [2022, 2023, 2024, 2025, 2026]) {
    const txt = fs.readFileSync(path.resolve(`src/data/teams${yr}.ts`), 'utf8');
    const blocks = txt.split(/\{\s*id:/g).slice(1);
    for (const b of blocks) {
      const idM = b.match(/^\s*['"]([^'"]+)['"]/);
      const ignM = b.match(/ign:\s*['"]([^'"]+)['"]/);
      const nameM = b.match(/name:\s*['"]([^'"]+)['"]/);
      const teamM = b.match(/team:\s*['"]([^'"]+)['"]/);
      if (ignM && teamM) {
        cards.push({
          id: idM ? idM[1] : '',
          ign: ignM[1].trim(),
          name: nameM ? nameM[1].trim() : '',
          team: teamM[1].trim(),
          teamCanon: canonicalTeam(teamM[1].trim()),
          year: yr,
        });
      }
    }
  }
  return cards;
}

async function fetchCommonsJson(params) {
  const url = `https://liquipedia.net/commons/api.php?${new URLSearchParams(params).toString()}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: LP_HEADERS });
      if (res.status === 429) {
        await sleep(3500 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await sleep(1500 * (attempt + 1));
    }
  }
}

function parseFileInfo(page, playerAliases, playerRealName) {
  const title = page.title || '';
  const cleanTitle = title.replace(/^File:/i, '');
  if (/\.(svg|gif|webm|mp4)$/i.test(cleanTitle)) return null;

  const info = page.imageinfo?.[0];
  if (!info || !info.width || !info.height) return null;
  if (info.width < 180 || info.height < 180) return null;

  const rawTxt = page.revisions?.[0]?.slots?.main?.['*'] || page.revisions?.[0]?.['*'] || '';
  const txt = rawTxt.replace(/<!--[\s\S]*?-->/g, '');

  // Must be VALORANT
  const gameMatch = txt.match(/\|game\s*=\s*([^\n|}]+)/i);
  const gameVal = gameMatch ? norm(gameMatch[1]) : '';
  const hasValKeyword = /valorant|\bvct\b/i.test(cleanTitle) || /valorant|\bvct\b/i.test(txt);
  if (gameVal && !gameVal.includes('valorant')) return null;
  if (!gameVal && !hasValKeyword) return null;

  // Reject obvious group / non-portrait photos
  if (
    /\b(roster|rosters|team photo|group photo|squad|logo|icon|wordmark|trophy|banner|bracket|infographic|press conference|crowd|arena)\b/i.test(
      cleanTitle
    ) ||
    /features\.jpe?g$/i.test(cleanTitle)
  ) {
    return null;
  }

  const descMatch = txt.match(/\|description\s*=\s*([^\n|}]+)/i);
  const desc = descMatch ? descMatch[1].trim() : '';
  if (/\b(roster|team photo|group photo|lifting the trophy|press conference)\b/i.test(desc)) {
    return null;
  }

  // Extract featured..featured11
  const featuredList = [];
  const featRegex = /\|featured(\d*)\s*=\s*([^\n|}]+)/gi;
  let fm;
  while ((fm = featRegex.exec(txt)) !== null) {
    const val = fm[2].trim();
    if (val) featuredList.push(val);
  }

  const realNorm = norm(playerRealName);

  function matchesThisPlayer(val) {
    const cleanVal = norm(val.replace(/\([^)]*\)/g, ''));
    const compactVal = cleanVal.replace(/\s+/g, '');
    if (playerAliases.has(cleanVal) || playerAliases.has(compactVal)) return true;
    if (realNorm && realNorm.length >= 5 && cleanVal === realNorm) return true;
    return false;
  }

  function isKnownTeamValue(val) {
    const n = norm(val);
    for (const [, aliases] of TEAM_DEFINITIONS) {
      if (aliases.some(a => norm(a) === n)) return true;
    }
    return detectTeamsInText(val).size > 0;
  }

  if (featuredList.length > 0) {
    let matchedSelf = false;
    for (const f of featuredList) {
      if (matchesThisPlayer(f)) {
        matchedSelf = true;
      } else if (!isKnownTeamValue(f)) {
        // Another person is featured -> duo/team photo or wrong player!
        return null;
      }
    }
    if (!matchedSelf) return null;
  } else {
    // Fallback if FileInfo has empty featured: filename must contain player's IGN as distinct token
    const titleNorm = ` ${norm(cleanTitle.replace(/\.[a-z0-9]+$/i, ''))} `;
    const hasIgnInTitle = [...playerAliases].some(a => a.length >= 3 && titleNorm.includes(` ${a} `));
    if (!hasIgnInTitle) return null;
  }

  // Reject filenames like "PlayerA and PlayerB at ..."
  const beforeAt = cleanTitle.split(/\bat\b/i)[0];
  if (/\band\b|&/i.test(beforeAt)) return null;

  // Determine Year
  let photoYear = null;
  const dateMatch = txt.match(/\|date\s*=\s*(202[0-6])/);
  const eventMatch = txt.match(/\|event\s*=\s*([^\n|}]+)/i);
  const eventStr = eventMatch ? eventMatch[1].trim() : '';

  if (dateMatch) {
    photoYear = Number(dateMatch[1]);
  } else {
    const evYr = eventStr.match(/\b(202[1-6])\b/);
    if (evYr) {
      photoYear = Number(evYr[1]);
    } else {
      const titleYr = cleanTitle.match(/\b(202[1-6])\b/) || cleanTitle.match(/\bVCT(2[1-6])\b/i);
      if (titleYr) {
        photoYear = titleYr[1].length === 2 ? 2000 + Number(titleYr[1]) : Number(titleYr[1]);
      } else if (/Masters Tokyo|Champions Los Angeles|LOCK\s*[-/]*\s*IN/i.test(`${cleanTitle} ${eventStr}`)) {
        photoYear = 2023;
      } else if (/Masters Madrid|Masters Shanghai|Champions Seoul/i.test(`${cleanTitle} ${eventStr}`)) {
        photoYear = 2024;
      } else if (/Masters Bangkok|Masters Toronto|Champions Paris/i.test(`${cleanTitle} ${eventStr}`)) {
        photoYear = 2025;
      } else if (/Masters Copenhagen|Champions Istanbul/i.test(`${cleanTitle} ${eventStr}`)) {
        photoYear = 2022;
      } else if (info.timestamp) {
        const tsYr = Number(info.timestamp.slice(0, 4));
        if (tsYr >= 2021 && tsYr <= 2026) photoYear = tsYr;
      }
    }
  }

  // Determine Team(s)
  const detectedTeams = new Set();
  for (const f of featuredList) {
    if (!matchesThisPlayer(f)) {
      const c = canonicalTeam(f);
      if (TEAM_DEFINITIONS.some(([k]) => k === c)) detectedTeams.add(c);
    }
  }
  for (const t of detectTeamsInText(beforeAt)) detectedTeams.add(t);
  if (detectedTeams.size === 0) {
    for (const t of detectTeamsInText(desc)) detectedTeams.add(t);
  }

  const isChampions = /champions/i.test(`${cleanTitle} ${eventStr}`) && !/champions tour/i.test(cleanTitle);
  const isPngCutout = /\.png$/i.test(cleanTitle);

  return {
    fileTitle: title,
    cleanTitle,
    thumbUrl: info.thumburl || info.url,
    width: info.width,
    height: info.height,
    photoYear,
    detectedTeams: [...detectedTeams],
    isChampions,
    isPngCutout,
  };
}

async function cropAndSavePortrait(imgUrl, outPath, isPngCutout) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(imgUrl, {
      headers: { 'User-Agent': 'ValorantChampionsMayhem/1.0 (https://vct-mayhem.vercel.app)' },
    });
    if (res.status === 429) {
      await sleep(2500 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 2500) throw new Error('Image too small');

    let pipeline = sharp(buffer);
    const meta = await pipeline.metadata();

    if (isPngCutout && meta.hasAlpha && meta.width && meta.height) {
      // Trim transparent top space and focus on upper bust/head
      const { data, info } = await sharp(buffer)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let minY = info.height,
        maxY = -1,
        minX = info.width,
        maxX = -1;
      for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
          if (data[(y * info.width + x) * 4 + 3] > 20) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
      if (maxX > minX && maxY > minY) {
        const contentW = maxX - minX + 1;
        const contentH = maxY - minY + 1;
        const size = Math.min(
          info.width,
          info.height,
          Math.max(contentW, Math.round(contentH * 0.72), 180)
        );
        const cx = Math.round((minX + maxX) / 2);
        const left = Math.max(0, Math.min(info.width - size, cx - Math.floor(size / 2)));
        const top = Math.max(0, Math.min(info.height - size, Math.max(0, minY - 6)));
        pipeline = sharp(buffer).extract({ left, top, width: size, height: size });
      }
      await pipeline
        .resize(256, 256, { fit: 'cover', position: 'top' })
        .webp({ quality: 88, alphaQuality: 95 })
        .toFile(outPath);
      return;
    }

    await sharp(buffer)
      .resize(256, 256, { fit: 'cover', position: sharp.strategy.attention })
      .webp({ quality: 86 })
      .toFile(outPath);
    return;
  }
  throw new Error('Download failed');
}

async function main() {
  const allCards = loadAllCards();
  const byIgn = new Map();
  for (const c of allCards) {
    const k = c.ign.toLowerCase();
    if (!byIgn.has(k)) byIgn.set(k, []);
    byIgn.get(k).push(c);
  }

  console.log(`Total cartas: ${allCards.length} | Jogadores únicos: ${byIgn.size}`);

  // 1. Search Liquipedia Commons for all unique players
  const playerFileTitles = new Map(); // ignLower -> Set<fileTitle>
  const allDiscoveredFiles = new Set();

  let idx = 0;
  for (const [ignKey, cards] of byIgn.entries()) {
    idx++;
    const sample = cards[0];
    const aliases = [...getPlayerAliases(sample.ign)].filter(a => a.length >= 2);
    const primaryQuery =
      aliases.length > 1
        ? `("${sample.ign}" OR "${aliases[1]}") insource:"game=valorant"`
        : `"${sample.ign}" insource:"game=valorant"`;

    try {
      const data = await fetchCommonsJson({
        action: 'query',
        list: 'search',
        srnamespace: '6',
        srsearch: primaryQuery,
        srlimit: '30',
        format: 'json',
      });
      const hits = (data.query?.search || []).map(h => h.title);
      playerFileTitles.set(ignKey, new Set(hits));
      for (const h of hits) allDiscoveredFiles.add(h);
    } catch (e) {
      console.warn(`\nFalha busca ${sample.ign}: ${e.message}`);
      playerFileTitles.set(ignKey, new Set());
    }

    if (idx % 25 === 0) {
      console.log(`Buscados ${idx}/${byIgn.size} jogadores (${allDiscoveredFiles.size} arquivos candidatos)...`);
    }
    await sleep(160);
  }

  // 2. Batch fetch revisions + imageinfo (iiurlwidth=600) for all discovered files
  const fileList = [...allDiscoveredFiles];
  console.log(`\nConsultando metadados FileInfo de ${fileList.length} imagens em lotes...`);
  const rawPagesByTitle = new Map();
  const CHUNK = 35;

  for (let i = 0; i < fileList.length; i += CHUNK) {
    const batch = fileList.slice(i, i + CHUNK);
    const data = await fetchCommonsJson({
      action: 'query',
      titles: batch.join('|'),
      prop: 'revisions|imageinfo',
      rvprop: 'content',
      rvslots: 'main',
      iiprop: 'url|size|timestamp',
      iiurlwidth: '600',
      format: 'json',
    });

    for (const p of Object.values(data.query?.pages || {})) {
      if (p && p.title) rawPagesByTitle.set(p.title, p);
    }
    await sleep(350);
  }

  // 3. Score candidates for each card (ign, year, team)
  const eraPhotoMap = {}; // "ignLower|year|teamCanon" -> "/players/era/..."
  const teamPhotoMap = {}; // "ignLower|teamCanon" -> "/players/era/..."
  const downloadedByFileTitle = new Map(); // Commons FileTitle -> webPath

  let exactTeamYearCount = 0;
  let sameTeamFallbackCount = 0;
  let yearOnlyMatchCount = 0;

  for (const [ignKey, cards] of byIgn.entries()) {
    const fileTitles = playerFileTitles.get(ignKey) || new Set();
    if (fileTitles.size === 0) continue;

    const aliases = getPlayerAliases(cards[0].ign);
    const candidates = [];
    for (const ft of fileTitles) {
      const page = rawPagesByTitle.get(ft);
      if (!page) continue;
      const parsed = parseFileInfo(page, aliases, cards[0].name);
      if (parsed) candidates.push(parsed);
    }
    if (candidates.length === 0) continue;

    for (const card of cards) {
      let best = null;
      let bestScore = -1;
      let bestTier = '';

      for (const cand of candidates) {
        const hasTeams = cand.detectedTeams.length > 0;
        const matchesCardTeam = cand.detectedTeams.includes(card.teamCanon);

        // STRICT RULE: Never assign a photo explicitly tagged with ANOTHER team!
        if (hasTeams && !matchesCardTeam) continue;

        let score = -1;
        let tier = '';

        if (matchesCardTeam && cand.photoYear === card.year) {
          score = 1000 + (cand.isChampions ? 60 : 0) + (cand.isPngCutout ? 15 : 0);
          tier = 'exact';
        } else if (matchesCardTeam) {
          const dist = cand.photoYear ? Math.abs(cand.photoYear - card.year) : 2;
          score = 700 - dist * 40 + (cand.isChampions ? 30 : 0);
          tier = 'team';
        } else if (!hasTeams && cand.photoYear === card.year) {
          // Only safe if this player didn't play for two different Champions teams in the same year (impossible in Champions!)
          // Extra confidence if Champions is in event/title or player only had 1 team in adjacent years
          score = 520 + (cand.isChampions ? 80 : 0);
          tier = 'year';
        }

        if (score > bestScore) {
          bestScore = score;
          best = cand;
          bestTier = tier;
        }
      }

      if (!best) continue;

      let webPath = downloadedByFileTitle.get(best.fileTitle);
      if (!webPath) {
        const fileYear = best.photoYear || card.year;
        const fileTeam = best.detectedTeams[0] || card.teamCanon;
        const slugName = `${toSlug(card.ign)}-${fileYear}-${toSlug(fileTeam)}.webp`;
        const diskPath = path.join(ERA_OUT_DIR, slugName);
        webPath = `/players/era/${slugName}`;

        try {
          if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size < 1500) {
            await cropAndSavePortrait(best.thumbUrl, diskPath, best.isPngCutout);
            await sleep(120);
          }
          downloadedByFileTitle.set(best.fileTitle, webPath);
          process.stdout.write('+');
        } catch (e) {
          process.stdout.write('x');
          continue;
        }
      }

      eraPhotoMap[`${ignKey}|${card.year}|${card.teamCanon}`] = webPath;
      if (!teamPhotoMap[`${ignKey}|${card.teamCanon}`] || bestTier === 'exact') {
        teamPhotoMap[`${ignKey}|${card.teamCanon}`] = webPath;
      }

      if (bestTier === 'exact') exactTeamYearCount++;
      else if (bestTier === 'team') sameTeamFallbackCount++;
      else yearOnlyMatchCount++;
    }
  }

  console.log(`\n\nResumo do mapeamento por época:`);
  console.log(`- Imagens únicas por época salvas em public/players/era/: ${downloadedByFileTitle.size}`);
  console.log(`- Cartas com foto exata (Time + Ano): ${exactTeamYearCount}`);
  console.log(`- Cartas com foto do mesmo Time (ano próximo): ${sameTeamFallbackCount}`);
  console.log(`- Cartas com foto exata do Ano (torneio VCT do ano): ${yearOnlyMatchCount}`);
  console.log(`- Total cartas cobertas com foto histórica dedicada: ${Object.keys(eraPhotoMap).length}/${allCards.length}`);

  const sortedEra = Object.entries(eraPhotoMap).sort((a, b) => a[0].localeCompare(b[0]));
  const sortedTeam = Object.entries(teamPhotoMap).sort((a, b) => a[0].localeCompare(b[0]));

  const outLines = [
    '// Gerado automaticamente por scripts/baixar-fotos-epocas.mjs — fotos históricas por ano e time',
    'export const PLAYER_ERA_PHOTOS: Record<string, string> = {',
    ...sortedEra.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`),
    '};',
    '',
    'export const PLAYER_TEAM_PHOTOS: Record<string, string> = {',
    ...sortedTeam.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`),
    '};',
    '',
  ];

  fs.writeFileSync(ERA_TS_OUT, outLines.join('\n'), 'utf8');
  console.log(`Arquivo gerado: src/data/playerEraPhotos.ts`);
}

main();

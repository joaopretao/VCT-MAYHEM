import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ERA_OUT_DIR = path.resolve('public/players/era');
const ERA_TS_OUT = path.resolve('src/data/playerEraPhotos.ts');
const DEFAULT_DIR = path.resolve('public/players');
const CACHE_PATH = process.env.PHOTO_CACHE_PATH || '';
const RAW_IMG_CACHE_DIR = process.env.RAW_IMG_CACHE_DIR || '';
const BACKUP_ERA_DIR = process.env.BACKUP_ERA_DIR || '';
const YUNET_DIR = process.env.YUNET_DIR || '';

fs.mkdirSync(ERA_OUT_DIR, { recursive: true });
if (RAW_IMG_CACHE_DIR) fs.mkdirSync(RAW_IMG_CACHE_DIR, { recursive: true });
if (BACKUP_ERA_DIR) fs.mkdirSync(BACKUP_ERA_DIR, { recursive: true });

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function norm(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\bx\s*spotlight(\s*series)?\b/g, '')
    .replace(/\bspotlight(\s*series)?\b/g, '')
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

// Os 5 elencos campeões mundiais do VALORANT Champions no ano em que conquistaram o título
const CHAMPIONS_WINNING_ROSTERS = new Set([
  '2022|loud',
  '2023|evil geniuses',
  '2024|edward gaming',
  '2025|nrg',
  '2026|loud',
]);

const TEAM_ALIASES = {
  'krü esports': 'kru esports',
  kru: 'kru esports',
  'leviatán': 'leviatan',
  lev: 'leviatan',
  'nrg esports': 'nrg',
  'gen g': 'gen.g',
  'gen g esports': 'gen.g',
  geng: 'gen.g',
  'the guard': 'g2 esports',
  futbolist: 'fut esports',
  'vision strikers': 'drx',
  'furia esports': 'furia',
  'nongshim': 'nongshim redforce',
  'sin prisa': 'nongshim redforce',
  'sin prisa gaming': 'nongshim redforce',
};

function canonicalTeam(teamName) {
  if ((teamName || '').toLowerCase().includes('gen.g')) return 'gen.g';
  const n = norm(teamName);
  return TEAM_ALIASES[n] || n;
}

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function parseDateLineToYm(dl) {
  if (!dl) return null;
  const s = dl.toLowerCase();
  const joined = s.match(/joined in ([a-z]+)\s+(202[0-6])/);
  if (joined && MONTHS[joined[1]]) {
    return { startYm: Number(joined[2]) * 12 + MONTHS[joined[1]], endYm: 2026 * 12 + 12 };
  }
  const left = s.match(/left in ([a-z]+)\s+(202[0-6])/);
  if (left && MONTHS[left[1]]) {
    const ym = Number(left[2]) * 12 + MONTHS[left[1]];
    return { startYm: ym - 12, endYm: ym };
  }
  const range = s.match(/([a-z]+)\s+(202[0-6])\s*[–-]\s*(?:([a-z]+)\s+(202[0-6])|(present))/);
  if (range && MONTHS[range[1]]) {
    const startYm = Number(range[2]) * 12 + MONTHS[range[1]];
    const endYm = range[5]
      ? 2026 * 12 + 12
      : MONTHS[range[3]]
        ? Number(range[4]) * 12 + MONTHS[range[3]]
        : Number(range[4]) * 12 + 12;
    return { startYm, endYm };
  }
  return null;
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
          ignKey: ignM[1].trim().toLowerCase(),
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

// ============================================================================
// YuNet ONNX Face Detector
// ============================================================================
let yunetDetectFn = null;

async function initFaceDetector() {
  if (!YUNET_DIR) return;
  const helperUrl = pathToFileURL(path.join(YUNET_DIR, 'test-yunet.mjs')).href;
  const mod = await import(helperUrl);
  if (typeof mod.detectFaces === 'function') {
    yunetDetectFn = mod.detectFaces;
    console.log('✓ Detector facial YuNet ONNX ativo!');
  }
}

async function analyzeBuffer(buffer, preferLeftmostFace = false) {
  const meta = await sharp(buffer).metadata();
  const origW = meta.width || 256;
  const origH = meta.height || 256;

  // Detecta se tem canal alfa realmente transparente (>10% dos pixels amostrados)
  let hasTrueAlpha = false;
  if (meta.hasAlpha) {
    const { data } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let trans = 0;
    for (let i = 3; i < data.length; i += 32) {
      if (data[i] < 30) trans++;
    }
    hasTrueAlpha = trans > (data.length / 32) * 0.10;
  }

  if (!yunetDetectFn) {
    return { buffer, meta, hasTrueAlpha, mainFace: null, faces: [], quality: 0 };
  }

  const faces = await yunetDetectFn(buffer);
  if (!faces || faces.length === 0) {
    return { buffer, meta, hasTrueAlpha, mainFace: null, faces: [], quality: -9999 };
  }

  const valid = faces.filter(f => f.score >= 0.58 && f.h >= 24);
  if (valid.length === 0) {
    return { buffer, meta, hasTrueAlpha, mainFace: null, faces, quality: -9999 };
  }

  if (preferLeftmostFace && valid.length >= 2) {
    valid.sort((a, b) => a.cx - b.cx);
  } else {
    valid.sort((a, b) => {
      const ca = 1.15 - Math.abs(a.cx / origW - 0.5) * 0.65;
      const cb = 1.15 - Math.abs(b.cx / origW - 0.5) * 0.65;
      return b.w * b.h * Math.pow(b.score, 1.5) * cb - a.w * a.h * Math.pow(a.score, 1.5) * ca;
    });
  }

  const mf = valid[0];
  let quality = 100;

  // Penaliza rosto cortado na borda
  if (mf.x <= 3 || mf.x + mf.w >= origW - 3 || mf.y <= 1) {
    quality -= 550;
  }
  if (mf.w < 24 || mf.h < 32) {
    quality -= 500;
  }
  const hRatio = mf.h / origH;
  if (hRatio > 0.62) quality -= 280; // Macro extremo sem camisa

  // Penaliza photobomb (2º rosto grande próximo)
  if (!preferLeftmostFace && valid.length >= 2) {
    const second = valid[1];
    if (second.score >= 0.68 && second.w * second.h >= mf.w * mf.h * 0.55) {
      quality -= 320;
    }
  }

  return { buffer, meta, hasTrueAlpha, mainFace: mf, faces: valid, quality };
}

async function createArenaBackdropBuffer(size = 256) {
  const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="g" cx="50%" cy="36%" r="72%">
        <stop offset="0%" stop-color="#252c3f"/>
        <stop offset="55%" stop-color="#141824"/>
        <stop offset="100%" stop-color="#0a0c12"/>
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" fill="url(#g)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function renderStandardizedPortrait(analyzed, outPath, targetFormat, options = {}) {
  const { buffer, meta, hasTrueAlpha, mainFace: mf } = analyzed;
  const origW = meta.width || 256;
  const origH = meta.height || 256;
  const { preserveFullFrame = false, tightCropMult = null } = options;

  // 1. Modelo STUDIO_PNG (5/5 colegas com recorte transparente oficial de apresentação)
  if (targetFormat === 'png') {
    let pipeline = sharp(buffer);
    if (hasTrueAlpha) {
      const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let minY = info.height, maxY = -1, minX = info.width, maxX = -1;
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
        if (mf && mf.h / origH < 0.25) {
          // Recorte cintura-pra-cima -> aproxima para busto/rosto padrão VCT!
          const size = clamp(Math.round(mf.h * 3.15), 150, Math.min(origW, origH));
          const left = clamp(Math.round(mf.cx - size * 0.5), 0, origW - size);
          const top = clamp(Math.max(0, minY - 6), 0, origH - size);
          pipeline = sharp(buffer).extract({ left, top, width: size, height: size });
        } else if (minY > 18 || info.height > info.width * 1.15) {
          const contentW = maxX - minX + 1;
          const contentH = maxY - minY + 1;
          const size = Math.min(info.width, info.height, Math.max(contentW, Math.round(contentH * 0.72), 150));
          const cx = mf ? Math.round(mf.cx) : Math.round((minX + maxX) / 2);
          const left = clamp(cx - Math.floor(size / 2), 0, info.width - size);
          const top = clamp(Math.max(0, minY - 6), 0, info.height - size);
          pipeline = sharp(buffer).extract({ left, top, width: size, height: size });
        }
      }
    }
    await pipeline
      .resize(256, 256, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toFile(outPath);
    return;
  }

  // 2. Modelo STAGE_WEBP: se a imagem de entrada for um PNG transparente (fallback único num time de palco),
  // aplica fundo escuro VCT Arena para que os 5 jogadores do time fiquem 100% no mesmo modelo visual!
  if (hasTrueAlpha) {
    let fgPipe = sharp(buffer);
    if (mf && mf.h / origH < 0.25) {
      const size = clamp(Math.round(mf.h * 3.1), 150, Math.min(origW, origH));
      const left = clamp(Math.round(mf.cx - size * 0.5), 0, origW - size);
      const top = clamp(Math.round(mf.y - size * 0.16), 0, origH - size);
      fgPipe = sharp(buffer).extract({ left, top, width: size, height: size });
    }
    const fgBuf = await fgPipe
      .resize(256, 256, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    const bgBuf = await createArenaBackdropBuffer(256);
    await sharp(bgBuf)
      .composite([{ input: fgBuf, top: 0, left: 0 }])
      .webp({ quality: 90 })
      .toFile(outPath);
    return;
  }

  // Se for foto de campeão com troféu já quadrada (256x256), preserva quadro completo para não cortar a taça!
  if (preserveFullFrame && origW === 256 && origH === 256) {
    await sharp(buffer).webp({ quality: 90 }).toFile(outPath);
    return;
  }

  if (mf) {
    const minSide = Math.min(origW, origH);
    if (origW !== origH) {
      // Foto retangular original (ex: 300x200 de public/players/*.jpg): extrai quadrado centralizado no rosto!
      const mult = preserveFullFrame ? 4.4 : (tightCropMult || 2.95);
      const desired = Math.round(Math.max(mf.h * mult, mf.w * 2.5));
      const size = clamp(desired, Math.min(145, minSide), minSide);
      // Para foto com troféu (preserveFullFrame em 300x200, ex: erde.jpg), desloca levemente p/ incluir a taça ao lado!
      const targetCx = preserveFullFrame ? mf.cx - mf.w * 0.45 : mf.cx;
      const left = clamp(Math.round(targetCx - size * 0.5), 0, origW - size);
      const top = clamp(Math.round(mf.y - size * 0.19), 0, origH - size);
      await sharp(buffer)
        .extract({ left, top, width: size, height: size })
        .resize(256, 256, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
        .webp({ quality: 90 })
        .toFile(outPath);
      return;
    }

    // Foto já quadrada (256x256 do acervo era/): verifica se está bem centralizada ou precisa de re-enquadramento facial!
    const offCenter = mf.cx < 80 || mf.cx > 176 || mf.cy < 52 || mf.cy > 170 || tightCropMult !== null;
    if (offCenter && !preserveFullFrame) {
      const mult = tightCropMult || 2.85;
      const desired = clamp(Math.round(mf.h * mult), 156, 224);
      const left = clamp(Math.round(mf.cx - desired * 0.5), 0, origW - desired);
      const top = clamp(Math.round(mf.y - desired * 0.21), 0, origH - desired);
      await sharp(buffer)
        .extract({ left, top, width: desired, height: desired })
        .resize(256, 256, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
        .webp({ quality: 90 })
        .toFile(outPath);
      return;
    }
  }

  await sharp(buffer).resize(256, 256, { fit: 'cover' }).webp({ quality: 90 }).toFile(outPath);
}

async function fetchVlrBuffer(url) {
  const hash = crypto.createHash('sha1').update(url).digest('hex');
  const cacheFile = RAW_IMG_CACHE_DIR ? path.join(RAW_IMG_CACHE_DIR, `vlr_${hash}.png`) : '';
  if (cacheFile && fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 1500) {
    return fs.readFileSync(cacheFile);
  }
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`VLR img HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (cacheFile) fs.writeFileSync(cacheFile, buf);
  return buf;
}

// Retratos locais 300x200 / 256x256 verificados visualmente com camisa e época exatas
const CURATED_LOCAL_ORIGINALS = {
  // Campeões Mundiais com a Taça do Champions!
  'erde|2026|loud': { file: 'erde.jpg', isTrophy: true },
  'brawk|2025|nrg': { file: 'brawk.jpg', isTrophy: true },
  // Correções cirúrgicas de fotos que estavam cortadas/decapitadas no recorte automático anterior
  'crashies|2025|fnatic': { file: 'crashies.jpg', isTrophy: false },
  'leo|2023|fnatic': { file: 'leo.jpg', isTrophy: false },
  'nats|2023|team liquid': { file: 'nats.jpg', isTrophy: false },
  'nats|2025|team liquid': { file: 'nats.jpg', isTrophy: false },
  'nats|2026|team liquid': { file: 'nats.jpg', isTrophy: false },
  'cender|2024|team vitality': { file: 'cender.jpg', isTrophy: false },
  'rin|2023|bilibili gaming': { file: 'rin.jpg', isTrophy: false },
  'sugarz3ro|2022|zeta division': { file: 'sugarz3ro.jpg', isTrophy: false },
  'sugarz3ro|2023|zeta division': { file: 'sugarz3ro.jpg', isTrophy: false },
  'erv|2026|tyloo': { file: 'erv.jpg', isTrophy: false },
  'buzz|2023|drx': { file: 'buzz.jpg', isTrophy: false },
  'buzz|2024|drx': { file: 'buzz.jpg', isTrophy: false },
  'buzz|2025|drx': { file: 'buzz.jpg', isTrophy: false },
  'boo|2024|team heretics': { file: 'boo.jpg', isTrophy: false },
  'johnqt|2024|sentinels': { file: 'johnqt.jpg', isTrophy: false, preferLeftFace: true, tightMult: 2.55 },
  'johnqt|2025|sentinels': { file: 'johnqt.jpg', isTrophy: false, preferLeftFace: true, tightMult: 2.55 },
  'skuba|2025|nrg': { file: 'skuba.png', isTrophy: false },
  'skuba|2026|nrg': { file: 'skuba.png', isTrophy: false },
  'd4v41|2022|paper rex': { file: 'd4v41.jpg', isTrophy: false },
  'd4v41|2024|paper rex': { file: 'd4v41.jpg', isTrophy: false },
  'f0rsaken|2025|paper rex': { file: 'f0rsaken.jpg', isTrophy: false },
  'something|2025|paper rex': { file: 'something.jpg', isTrophy: false },
  's0m|2023|nrg': { file: 's0m.jpg', isTrophy: false },
};

// Retratos que já contêm a Taça do Champions na imagem em public/players/era/ e devem preservar quadro completo
const EXISTING_TROPHY_ERA_FILES = new Set([
  'zmjjkk-2024-edward-gaming.webp',
  'chichoo-2024-edward-gaming.webp',
  'nobody-2024-edward-gaming.webp',
  'smoggy-2024-edward-gaming.webp',
  's1mon-2024-edward-gaming.webp',
  'ethan-2025-nrg.webp',
  'boostio-2023-evil-geniuses.webp',
]);

async function main() {
  await initFaceDetector();

  const cache = CACHE_PATH && fs.existsSync(CACHE_PATH)
    ? JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'))
    : { vlrPlayers: {} };

  // 1. Faz backup de todos os arquivos atuais de public/players/era/ + mapeamento anterior antes de recriar
  const prevEraTs = fs.readFileSync(ERA_TS_OUT, 'utf8');
  const prevEraMap = eval('(' + prevEraTs.match(/PLAYER_ERA_PHOTOS[^=]*=\s*(\{[\s\S]*?\});/)[1] + ')');
  const prevTeamMap = eval('(' + prevEraTs.match(/PLAYER_TEAM_PHOTOS[^=]*=\s*(\{[\s\S]*?\});/)[1] + ')');

  const existingBackupFiles = fs.existsSync(BACKUP_ERA_DIR) ? fs.readdirSync(BACKUP_ERA_DIR) : [];
  if (BACKUP_ERA_DIR && existingBackupFiles.length < 250) {
    for (const f of fs.readdirSync(ERA_OUT_DIR)) {
      fs.copyFileSync(path.join(ERA_OUT_DIR, f), path.join(BACKUP_ERA_DIR, f));
    }
    fs.writeFileSync(path.join(BACKUP_ERA_DIR, '_prev_maps.json'), JSON.stringify({ prevEraMap, prevTeamMap }), 'utf8');
    console.log(`✓ Backup de ${fs.readdirSync(BACKUP_ERA_DIR).length} arquivos salvo em scratch.`);
  }

  const savedMapsPath = BACKUP_ERA_DIR ? path.join(BACKUP_ERA_DIR, '_prev_maps.json') : '';
  const origMaps = savedMapsPath && fs.existsSync(savedMapsPath)
    ? JSON.parse(fs.readFileSync(savedMapsPath, 'utf8'))
    : { prevEraMap, prevTeamMap };

  const defaultPhotosTs = fs.readFileSync(path.resolve('src/data/playerPhotos.ts'), 'utf8');
  const defaultMap = eval('(' + defaultPhotosTs.match(/PLAYER_PHOTOS[^=]*=\s*(\{[\s\S]*?\});/)[1] + ')');

  const allCards = loadAllCards();
  const rostersByTeamYear = new Map();
  for (const c of allCards) {
    const rk = `${c.year}|${c.teamCanon}`;
    if (!rostersByTeamYear.has(rk)) rostersByTeamYear.set(rk, []);
    rostersByTeamYear.get(rk).push(c);
  }

  // Helper: verifica se o recorte oficial do VLR.gg pertence exatamente a card.teamCanon com precisão de MÊS
  function getVerifiedVlrStudioInfo(card) {
    const v = cache.vlrPlayers[card.ignKey];
    if (!v || !v.avatarUrl || !v.avatarTimestamp) return null;
    const d = new Date(v.avatarTimestamp * 1000);
    const avYear = d.getUTCFullYear();
    const avYm = avYear * 12 + (d.getUTCMonth() + 1);

    const hits = [];
    for (const t of v.tenures || []) {
      const r = parseDateLineToYm(t.dateLine);
      if (r && avYm >= r.startYm - 1 && avYm <= r.endYm + 1) {
        hits.push(canonicalTeam(t.teamName));
      }
    }
    const matched = hits.includes(card.teamCanon);
    if (!matched) return null;
    return { url: v.avatarUrl, year: avYear };
  }

  // Limpa public/players/era/ para gerar o conjunto 100% padronizado e limpo
  for (const f of fs.readdirSync(ERA_OUT_DIR)) {
    fs.unlinkSync(path.join(ERA_OUT_DIR, f));
  }

  const newEraMap = {};
  const newTeamMap = {};

  let studioPngTeamsCount = 0;
  let stageWebpTeamsCount = 0;
  let champTeamsCount = 0;

  for (const [rosterKey, rosterCards] of rostersByTeamYear.entries()) {
    const isChampWinner = CHAMPIONS_WINNING_ROSTERS.has(rosterKey);

    // Verifica se TODOS os 5 integrantes do elenco possuem recorte oficial transparente (PNG) DO MESMO TIME E ÉPOCA!
    // Regra: Para equipes que continuaram juntas por vários anos (ex: Paper Rex 2022–2026),
    // só ativa o modelo 5/5 STUDIO_PNG no ano correspondente aos recortes (distância média <= 1 ano),
    // preservando as fotos históricas de palco nos demais anos!
    const studioSources = new Map(); // card.id -> { analyzed, year }
    for (const card of rosterCards) {
      let candBuf = null;
      let candYr = card.year;

      const vlrSt = getVerifiedVlrStudioInfo(card);
      if (vlrSt && Math.abs(vlrSt.year - card.year) <= 1) {
        try {
          candBuf = await fetchVlrBuffer(vlrSt.url);
          candYr = vlrSt.year;
        } catch {
          candBuf = null;
        }
      }

      if (!candBuf) {
        const prevUrl = origMaps.prevEraMap[`${card.ignKey}|${card.year}|${card.teamCanon}`];
        if (prevUrl && prevUrl.endsWith('.png')) {
          const bp = path.join(BACKUP_ERA_DIR, path.basename(prevUrl));
          if (fs.existsSync(bp)) candBuf = fs.readFileSync(bp);
        }
      }

      if (!candBuf) {
        const defUrl = defaultMap[card.ignKey];
        const v = cache.vlrPlayers[card.ignKey];
        const latestVlrTeam = v?.tenures?.[0] ? canonicalTeam(v.tenures[0].teamName) : '';
        if (defUrl && defUrl.endsWith('.png') && (latestVlrTeam === card.teamCanon || `${card.ignKey}|${card.year}` === 'udotan|2026')) {
          const dp = path.resolve('public', defUrl.replace(/^\//, ''));
          if (fs.existsSync(dp)) candBuf = fs.readFileSync(dp);
        }
      }

      if (candBuf) {
        const analyzed = await analyzeBuffer(candBuf);
        // Rejeita silhuetas cinzas sem rosto real (ex: placeholder do VLR)
        if (analyzed.mainFace && analyzed.hasTrueAlpha) {
          studioSources.set(card.id, { analyzed, year: candYr });
        }
      }
    }

    const useUniformStudioPng = !isChampWinner && studioSources.size === rosterCards.length;

    if (useUniformStudioPng) {
      studioPngTeamsCount++;
      for (const card of rosterCards) {
        const src = studioSources.get(card.id);
        const outName = `${toSlug(card.ign)}-${card.year}-${toSlug(card.teamCanon)}.png`;
        const outDisk = path.join(ERA_OUT_DIR, outName);
        await renderStandardizedPortrait(src.analyzed, outDisk, 'png');
        const webPath = `/players/era/${outName}`;
        newEraMap[`${card.ignKey}|${card.year}|${card.teamCanon}`] = webPath;
        newTeamMap[`${card.ignKey}|${card.teamCanon}`] = webPath;
        process.stdout.write('P');
      }
      continue;
    }

    // Caso contrário: Modelo UNIFORME STAGE_WEBP para TODOS os 5 integrantes do elenco (zero mistura PNG/WEBP!)
    if (isChampWinner) champTeamsCount++;
    stageWebpTeamsCount++;

    for (const card of rosterCards) {
      const cardKey = `${card.ignKey}|${card.year}|${card.teamCanon}`;
      const curated = CURATED_LOCAL_ORIGINALS[cardKey];

      let chosenAnalyzed = null;
      let renderOpts = {};

      // Prioridade 1: Original local 300x200 curado (taça do Champions ou correção cirúrgica de foto cortada)
      if (curated) {
        const p = path.join(DEFAULT_DIR, curated.file);
        if (fs.existsSync(p)) {
          chosenAnalyzed = await analyzeBuffer(fs.readFileSync(p), Boolean(curated.preferLeftFace));
          renderOpts = {
            preserveFullFrame: curated.isTrophy,
            tightCropMult: curated.tightMult || null,
          };
        }
      }

      // Override específico para Trent na G2 (usa a foto sorrindo centralizada trent-2026-g2-esports.webp em vez da foto cortada no monitor)
      if (!chosenAnalyzed && card.ignKey === 'trent' && card.teamCanon === 'g2 esports') {
        const bpTrent = path.join(BACKUP_ERA_DIR, 'trent-2026-g2-esports.webp');
        if (fs.existsSync(bpTrent)) {
          chosenAnalyzed = await analyzeBuffer(fs.readFileSync(bpTrent));
          renderOpts = { tightCropMult: 2.55 };
        }
      }

      // Prioridade 2: Foto histórica de época já baixada do Commons (validada e re-centralizada pelo YuNet!)
      if (!chosenAnalyzed) {
        const prevUrl =
          origMaps.prevEraMap[cardKey] ||
          origMaps.prevTeamMap[`${card.ignKey}|${card.teamCanon}`] ||
          null;

        if (prevUrl) {
          const baseName = path.basename(prevUrl);
          const bp = path.join(BACKUP_ERA_DIR, baseName);
          if (fs.existsSync(bp)) {
            // Caso especial aspas-2022-loud.webp: pega o rosto da esquerda (Aspas) e corta fora o photobomb do Sacy na direita!
            const isAspas2022 = baseName === 'aspas-2022-loud.webp';
            const analyzed = await analyzeBuffer(fs.readFileSync(bp), isAspas2022);
            const isKnownTrophy = EXISTING_TROPHY_ERA_FILES.has(baseName);

            // Se não for um caso decapitado/inválido (quality > -350) ou for foto de taça/dgzin LED
            const isFalseAlarmLed = baseName === 'dgzin-2022-furia.webp';
            if (isKnownTrophy || isFalseAlarmLed || isAspas2022 || analyzed.quality > -350) {
              chosenAnalyzed = analyzed;
              renderOpts = {
                preserveFullFrame: isKnownTrophy || isFalseAlarmLed,
                tightCropMult: isAspas2022 ? 2.45 : null,
              };
            }
          }
        }
      }

      // Prioridade 3: Se a foto anterior estava severamente cortada ou faltando, tenta recorte VLR confirmado DO MESMO TIME
      // (convertido automaticamente com fundo escuro VCT Arena para manter 100% modelo WEBP uniforme com os outros 4 colegas!)
      if (!chosenAnalyzed) {
        const vlrSt = getVerifiedVlrStudioInfo(card);
        if (vlrSt) {
          const buf = await fetchVlrBuffer(vlrSt.url);
          const candAn = await analyzeBuffer(buf);
          if (candAn.mainFace) {
            chosenAnalyzed = candAn;
          }
        }
      }

      // Prioridade 4: Fallback para retrato de outro ano DO MESMO TIME que esteja limpo, ou retrato padrão public/players/
      // (convertendo qualquer .png para .webp com fundo VCT Arena para nunca misturar modelos no mesmo elenco!)
      if (!chosenAnalyzed) {
        const prevUrl = origMaps.prevEraMap[cardKey] || origMaps.prevTeamMap[`${card.ignKey}|${card.teamCanon}`];
        if (prevUrl) {
          const bp = path.join(BACKUP_ERA_DIR, path.basename(prevUrl));
          if (fs.existsSync(bp)) {
            chosenAnalyzed = await analyzeBuffer(fs.readFileSync(bp));
          }
        }
      }

      if (!chosenAnalyzed) {
        const defUrl = defaultMap[card.ignKey];
        if (defUrl) {
          const dp = path.resolve('public', defUrl.replace(/^\//, ''));
          if (fs.existsSync(dp)) {
            chosenAnalyzed = await analyzeBuffer(fs.readFileSync(dp));
          }
        }
      }

      if (!chosenAnalyzed) continue;

      const outName = `${toSlug(card.ign)}-${card.year}-${toSlug(card.teamCanon)}.webp`;
      const outDisk = path.join(ERA_OUT_DIR, outName);
      await renderStandardizedPortrait(chosenAnalyzed, outDisk, 'webp', renderOpts);
      const webPath = `/players/era/${outName}`;
      newEraMap[cardKey] = webPath;
      if (!newTeamMap[`${card.ignKey}|${card.teamCanon}`]) {
        newTeamMap[`${card.ignKey}|${card.teamCanon}`] = webPath;
      }
      process.stdout.write(isChampWinner ? '★' : '+');
    }
  }

  console.log(`\n\nResumo da padronização por elenco e rosto (YuNet):`);
  console.log(`- Elencos Campeões Mundiais priorizados (★): ${champTeamsCount}/5`);
  console.log(`- Elencos 100% modelo Apresentação Oficial (5/5 PNG): ${studioPngTeamsCount}`);
  console.log(`- Elencos 100% modelo Palco/Torneio VCT (5/5 WEBP): ${stageWebpTeamsCount}`);
  console.log(`- Total de cartas padronizadas em PLAYER_ERA_PHOTOS: ${Object.keys(newEraMap).length}/${allCards.length}`);

  const sortedEra = Object.entries(newEraMap).sort((a, b) => a[0].localeCompare(b[0]));
  const sortedTeam = Object.entries(newTeamMap).sort((a, b) => a[0].localeCompare(b[0]));

  const outLines = [
    '// Gerado automaticamente por scripts/baixar-fotos-epocas.mjs — retratos padronizados por elenco, campeões e detecção facial',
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
  console.log('✓ src/data/playerEraPhotos.ts atualizado com sucesso!');
}

main();

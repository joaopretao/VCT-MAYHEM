import React, { useId } from 'react';
import { PlayerTrait } from '../types';

export type TraitMotifType =
  | 'crown_rays'
  | 'frost_facets'
  | 'crosshair_slash'
  | 'hex_mesh'
  | 'clutch_beam'
  | 'hazard_stripe';

export interface TraitVisualTheme {
  accent: string;
  accentSoft: string;
  border: string;
  borderHover: string;
  badgeBg: string;
  badgeBorder: string;
  cardBg: string;
  photoRadial: string;
  slotBg: string;
  innerGlow: string;
  watermark: string;
  shortTag: string;
  rarityLabelPt: string;
  motif: TraitMotifType;
  isLegendary: boolean;
  isNegative: boolean;
}

const STRIP_LEADING_EMOJI = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;

export function getCleanTraitLabel(trait: PlayerTrait): string {
  const cleaned = trait.badgeLabel.replace(STRIP_LEADING_EMOJI, '').trim();
  return cleaned || trait.name.toUpperCase();
}

export function getTraitVisualTheme(trait: PlayerTrait): TraitVisualTheme {
  switch (trait.id) {
    case 'final_boss':
      return {
        accent: '#fbbf24',
        accentSoft: '#fef08a',
        border: 'rgba(251, 191, 36, 0.78)',
        borderHover: '#fde047',
        badgeBg: 'rgba(34, 23, 5, 0.92)',
        badgeBorder: 'rgba(251, 191, 36, 0.78)',
        cardBg:
          'linear-gradient(110deg, rgba(48, 33, 6, 0.92) 0%, rgba(22, 16, 7, 0.90) 48%, rgba(251, 191, 36, 0.24) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.50) 0%, #140e04 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(52, 36, 7, 0.90) 0%, rgba(16, 12, 6, 0.92) 55%, rgba(251, 191, 36, 0.22) 100%)',
        innerGlow:
          'inset 0 0 22px rgba(251, 191, 36, 0.26), inset 0 0 0 1px rgba(254, 240, 138, 0.20)',
        watermark: 'FINAL BOSS',
        shortTag: 'FINAL BOSS',
        rarityLabelPt: 'Lendária',
        motif: 'crown_rays',
        isLegendary: true,
        isNegative: false,
      };

    case 'ice_in_the_veins':
      return {
        accent: '#38bdf8',
        accentSoft: '#e0f2fe',
        border: 'rgba(125, 211, 252, 0.72)',
        borderHover: '#7dd3fc',
        badgeBg: 'rgba(6, 26, 42, 0.92)',
        badgeBorder: 'rgba(125, 211, 252, 0.72)',
        cardBg:
          'linear-gradient(115deg, rgba(8, 35, 56, 0.92) 0%, rgba(7, 22, 36, 0.90) 46%, rgba(125, 211, 252, 0.24) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 22%, rgba(125, 211, 252, 0.48) 0%, #061726 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(10, 42, 66, 0.90) 0%, rgba(7, 20, 34, 0.92) 56%, rgba(125, 211, 252, 0.22) 100%)',
        innerGlow:
          'inset 0 0 24px rgba(125, 211, 252, 0.30), inset 0 0 0 1px rgba(224, 242, 254, 0.25)',
        watermark: 'GELADO',
        shortTag: 'GELADO',
        rarityLabelPt: 'Rara',
        motif: 'frost_facets',
        isLegendary: false,
        isNegative: false,
      };

    case 'first_blood_king':
      return {
        accent: '#ff4655',
        accentSoft: '#fecdd3',
        border: 'rgba(255, 70, 85, 0.68)',
        borderHover: '#ff4655',
        badgeBg: 'rgba(40, 8, 15, 0.92)',
        badgeBorder: 'rgba(255, 70, 85, 0.72)',
        cardBg:
          'linear-gradient(110deg, rgba(46, 10, 18, 0.92) 0%, rgba(19, 9, 15, 0.90) 48%, rgba(255, 70, 85, 0.22) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(255, 70, 85, 0.45) 0%, #16070c 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(48, 10, 18, 0.90) 0%, rgba(14, 8, 14, 0.92) 56%, rgba(255, 70, 85, 0.20) 100%)',
        innerGlow:
          'inset 0 0 20px rgba(255, 70, 85, 0.24), inset 0 0 0 1px rgba(255, 130, 140, 0.16)',
        watermark: 'FIRST BLOOD',
        shortTag: '1ST BLOOD',
        rarityLabelPt: 'Rara',
        motif: 'crosshair_slash',
        isLegendary: false,
        isNegative: false,
      };

    case 'natural_synergy':
      return {
        accent: '#10b981',
        accentSoft: '#a7f3d0',
        border: 'rgba(16, 185, 129, 0.64)',
        borderHover: '#34d399',
        badgeBg: 'rgba(5, 30, 22, 0.92)',
        badgeBorder: 'rgba(16, 185, 129, 0.68)',
        cardBg:
          'linear-gradient(110deg, rgba(6, 36, 26, 0.92) 0%, rgba(7, 19, 18, 0.90) 48%, rgba(16, 185, 129, 0.21) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(16, 185, 129, 0.42) 0%, #051812 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(6, 39, 28, 0.90) 0%, rgba(7, 17, 17, 0.92) 56%, rgba(16, 185, 129, 0.19) 100%)',
        innerGlow:
          'inset 0 0 20px rgba(16, 185, 129, 0.22), inset 0 0 0 1px rgba(110, 231, 183, 0.16)',
        watermark: 'SINERGIA',
        shortTag: 'SINERGIA',
        rarityLabelPt: 'Rara',
        motif: 'hex_mesh',
        isLegendary: false,
        isNegative: false,
      };

    case 'clutch_master':
      return {
        accent: '#a855f7',
        accentSoft: '#e9d5ff',
        border: 'rgba(192, 132, 252, 0.68)',
        borderHover: '#c084fc',
        badgeBg: 'rgba(29, 10, 46, 0.92)',
        badgeBorder: 'rgba(168, 85, 247, 0.72)',
        cardBg:
          'linear-gradient(110deg, rgba(35, 12, 54, 0.92) 0%, rgba(16, 9, 28, 0.90) 48%, rgba(192, 132, 252, 0.24) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(168, 85, 247, 0.46) 0%, #12071e 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(40, 14, 60, 0.90) 0%, rgba(13, 9, 24, 0.92) 56%, rgba(168, 85, 247, 0.22) 100%)',
        innerGlow:
          'inset 0 0 22px rgba(168, 85, 247, 0.28), inset 0 0 0 1px rgba(216, 180, 254, 0.18)',
        watermark: 'CLUTCH',
        shortTag: 'CLUTCH',
        rarityLabelPt: 'Rara',
        motif: 'clutch_beam',
        isLegendary: false,
        isNegative: false,
      };

    case 'choke_artist':
      return {
        accent: '#f59e0b',
        accentSoft: '#fde68a',
        border: 'rgba(245, 158, 11, 0.58)',
        borderHover: '#fbbf24',
        badgeBg: 'rgba(33, 20, 5, 0.94)',
        badgeBorder: 'rgba(245, 158, 11, 0.62)',
        cardBg:
          'linear-gradient(110deg, rgba(34, 20, 6, 0.92) 0%, rgba(14, 11, 12, 0.92) 52%, rgba(245, 158, 11, 0.16) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(245, 158, 11, 0.34) 0%, #110b05 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(36, 22, 6, 0.90) 0%, rgba(12, 10, 12, 0.94) 58%, rgba(245, 158, 11, 0.14) 100%)',
        innerGlow:
          'inset 0 0 18px rgba(245, 158, 11, 0.20), inset 0 0 0 1px rgba(251, 191, 36, 0.14)',
        watermark: 'PRESSÃO',
        shortTag: 'AMARELÃO',
        rarityLabelPt: 'Risco',
        motif: 'hazard_stripe',
        isLegendary: false,
        isNegative: true,
      };

    case 'tilted':
      return {
        accent: '#fb923c',
        accentSoft: '#fed7aa',
        border: 'rgba(251, 146, 60, 0.62)',
        borderHover: '#fb923c',
        badgeBg: 'rgba(38, 15, 7, 0.94)',
        badgeBorder: 'rgba(251, 146, 60, 0.66)',
        cardBg:
          'linear-gradient(110deg, rgba(38, 15, 8, 0.92) 0%, rgba(15, 10, 14, 0.92) 52%, rgba(251, 146, 60, 0.18) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(251, 146, 60, 0.36) 0%, #140806 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(40, 16, 8, 0.90) 0%, rgba(12, 9, 13, 0.94) 58%, rgba(251, 146, 60, 0.16) 100%)',
        innerGlow:
          'inset 0 0 18px rgba(251, 146, 60, 0.22), inset 0 0 0 1px rgba(255, 70, 85, 0.15)',
        watermark: 'TILTADO',
        shortTag: 'TILTADO',
        rarityLabelPt: 'Risco',
        motif: 'hazard_stripe',
        isLegendary: false,
        isNegative: true,
      };

    case 'inconsistent':
      return {
        accent: '#94a3b8',
        accentSoft: '#e2e8f0',
        border: 'rgba(148, 163, 184, 0.56)',
        borderHover: '#cbd5e1',
        badgeBg: 'rgba(18, 24, 34, 0.94)',
        badgeBorder: 'rgba(148, 163, 184, 0.60)',
        cardBg:
          'linear-gradient(110deg, rgba(24, 30, 42, 0.92) 0%, rgba(12, 14, 20, 0.92) 52%, rgba(148, 163, 184, 0.16) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(148, 163, 184, 0.34) 0%, #0b0e15 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(26, 33, 46, 0.90) 0%, rgba(10, 12, 18, 0.94) 58%, rgba(148, 163, 184, 0.15) 100%)',
        innerGlow:
          'inset 0 0 18px rgba(148, 163, 184, 0.20), inset 0 0 0 1px rgba(56, 189, 248, 0.14)',
        watermark: 'OSCILA',
        shortTag: 'OSCILA',
        rarityLabelPt: 'Risco',
        motif: 'hazard_stripe',
        isLegendary: false,
        isNegative: true,
      };

    default: {
      const accent = trait.color || '#fbbf24';
      const isNeg = trait.type === 'negative' || trait.rarity === 'negative';
      return {
        accent,
        accentSoft: accent,
        border: trait.badgeBorder || `${accent}88`,
        borderHover: accent,
        badgeBg: 'rgba(10, 13, 20, 0.92)',
        badgeBorder: trait.badgeBorder || `${accent}88`,
        cardBg: `linear-gradient(110deg, rgba(10, 13, 20, 0.92) 0%, ${accent}26 100%)`,
        photoRadial: `radial-gradient(circle at 50% 24%, ${accent}45 0%, #070b12 86%)`,
        slotBg: `linear-gradient(180deg, ${accent}28 0%, #070b12 65%, ${accent}18 100%)`,
        innerGlow: `inset 0 0 18px ${accent}33`,
        watermark: getCleanTraitLabel(trait),
        shortTag: getCleanTraitLabel(trait),
        rarityLabelPt: trait.rarity === 'legendary' ? 'Lendária' : isNeg ? 'Risco' : 'Rara',
        motif: isNeg ? 'hazard_stripe' : 'crown_rays',
        isLegendary: trait.rarity === 'legendary',
        isNegative: isNeg,
      };
    }
  }
}

/**
 * 8 bespoke geometric VCT-styled SVG emblems (one distinct silhouette per trait)
 */
export const TraitGlyph: React.FC<{ traitId: string; className?: string; color?: string }> = ({
  traitId,
  className = 'w-3.5 h-3.5',
  color = 'currentColor',
}) => {
  switch (traitId) {
    case 'final_boss':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 17.5L5.2 8.2L9.4 12L12 5.5L14.6 12L18.8 8.2L21 17.5H3Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.9"
            strokeLinejoin="miter"
          />
          <path d="M4.5 20.5H19.5" stroke={color} strokeWidth="2" strokeLinecap="square" />
          <path d="M12 12.2L13.4 14.3L12 16.2L10.6 14.3L12 12.2Z" fill={color} />
        </svg>
      );

    case 'ice_in_the_veins':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 2.5L14.8 7.5L20.2 7.2L17.3 12L20.2 16.8L14.8 16.5L12 21.5L9.2 16.5L3.8 16.8L6.7 12L3.8 7.2L9.2 7.5L12 2.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.7"
            strokeLinejoin="miter"
          />
          <path d="M12 8.5L14.8 12L12 15.5L9.2 12L12 8.5Z" fill={color} />
        </svg>
      );

    case 'first_blood_king':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3V7M12 17V21M3 12H7M17 12H21"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="square"
          />
          <path
            d="M12 6.5L17.5 12L12 17.5L6.5 12L12 6.5Z"
            fill={color}
            fillOpacity="0.18"
            stroke={color}
            strokeWidth="1.7"
          />
          <rect x="10.6" y="10.6" width="2.8" height="2.8" fill={color} />
        </svg>
      );

    case 'natural_synergy':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M8.5 5L13 7.6V12.8L8.5 15.4L4 12.8V7.6L8.5 5Z"
            fill={color}
            fillOpacity="0.18"
            stroke={color}
            strokeWidth="1.7"
          />
          <path
            d="M15.5 8.6L20 11.2V16.4L15.5 19L11 16.4V11.2L15.5 8.6Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.7"
          />
        </svg>
      );

    case 'clutch_master':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12.5 2.5C14.8 6.4 18.5 8.5 18.5 13.5C18.5 17.4 15.6 20.5 12 20.5C8.4 20.5 5.5 17.4 5.5 13.5C5.5 10.6 7.1 8.4 8.7 6.8C8.9 8.7 9.9 9.7 10.8 10.2C10.5 7.4 11.1 4.7 12.5 2.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="miter"
          />
          <path d="M12 11.5L14.2 15.2L12 17.5L9.8 15.2L12 11.5Z" fill={color} />
        </svg>
      );

    case 'choke_artist':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3.2L21 19.2H3L12 3.2Z"
            fill={color}
            fillOpacity="0.16"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="miter"
          />
          <path d="M12 9L10.7 13L13 13.8L11.6 16.8" stroke={color} strokeWidth="1.8" strokeLinecap="square" />
        </svg>
      );

    case 'tilted':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M13.5 2.5L5.5 13H11.5L10.5 21.5L18.5 11H12.5L13.5 2.5Z"
            fill={color}
            fillOpacity="0.20"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="miter"
          />
          <path d="M4 5L8 8.5M16 15.5L20 19" stroke={color} strokeWidth="1.6" strokeLinecap="square" />
        </svg>
      );

    case 'inconsistent':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3 14.5L7.5 7.5L12.5 16.5L16.8 9.5L21 13"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path d="M18 7.5H21V10.5" stroke={color} strokeWidth="1.8" strokeLinecap="square" />
          <path d="M3 18.5H21" stroke={color} strokeOpacity="0.4" strokeWidth="1.3" strokeDasharray="2 3" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L14.7 9.3L21 12L14.7 14.7L12 21L9.3 14.7L3 12L9.3 9.3L12 3Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="1.8"
          />
        </svg>
      );
  }
};

interface TraitCardBackdropProps {
  trait: PlayerTrait;
  variant?: 'banner' | 'slot' | 'compact' | 'modal';
}

/**
 * Full-card VALORANT Agent-Mastery backdrop (covers 100% of the card surface):
 * 1) Full-span trait atmospheric gradient
 * 2) Distinct full-card trait personality layer (frost crystals, royal gold rays, targeting scanline,
 *    full hex lattice, rising clutch embers, or CRT glitch telemetry for negative traits)
 * 3) Full-width vertical scrolling Mastery typography behind the character/portrait
 */
export const TraitCardBackdrop: React.FC<TraitCardBackdropProps> = ({
  trait,
  variant = 'banner',
}) => {
  const uid = useId().replace(/:/g, '');
  const theme = getTraitVisualTheme(trait);

  const isSlot = variant === 'slot';
  const isCompact = variant === 'compact';
  const isModal = variant === 'modal';

  const watermarkLines = isSlot ? [0, 1, 2, 3] : [0, 1, 2];
  const repeatedRowText = isSlot
    ? theme.watermark
    : `${theme.watermark}   ${theme.watermark}   ${theme.watermark}`;

  return (
    <div className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
      {/* 1. Full-card atmospheric color gradient */}
      <div
        className="absolute inset-0"
        style={{ background: isSlot ? theme.slotBg : theme.cardBg }}
      />

      {/* 2. Distinct Full-Card Personality Layer */}
      {theme.motif === 'crown_rays' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% -10%, rgba(251, 191, 36, 0.28) 0%, rgba(251, 191, 36, 0.06) 52%, transparent 80%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.18]"
            preserveAspectRatio="none"
            viewBox="0 0 360 120"
            fill="none"
          >
            <path
              d="M180 -10L30 120M180 -10L110 120M180 -10L250 120M180 -10L330 120"
              stroke="#fde68a"
              strokeWidth="1.2"
            />
            <path d="M0 10H360M0 110H360" stroke="#fbbf24" strokeOpacity="0.45" strokeWidth="0.9" />
          </svg>
          <div
            className="absolute inset-y-0 left-0 w-1/2 vct-trait-gold-sweep"
            style={{
              background:
                'linear-gradient(112deg, transparent 15%, rgba(254, 240, 138, 0.22) 48%, rgba(251, 191, 36, 0.28) 54%, transparent 82%)',
            }}
          />
        </>
      )}

      {theme.motif === 'frost_facets' && (
        <>
          {/* Full-width frozen crystalline frost surface */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 12% 14%, rgba(224, 242, 254, 0.26) 0%, transparent 40%), radial-gradient(circle at 90% 86%, rgba(125, 211, 252, 0.28) 0%, transparent 45%), radial-gradient(circle at 86% 12%, rgba(224, 242, 254, 0.20) 0%, transparent 36%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.26]"
            preserveAspectRatio="none"
            viewBox="0 0 360 120"
            fill="none"
          >
            {/* Shattered icy crystal facets spanning left, center and right */}
            <polygon points="0,0 74,0 44,44 0,32" fill="#e0f2fe" fillOpacity="0.16" />
            <polygon points="360,0 282,0 318,48 360,36" fill="#bae6fd" fillOpacity="0.18" />
            <polygon points="360,120 272,120 308,74 360,86" fill="#7dd3fc" fillOpacity="0.18" />
            <polygon points="0,120 68,120 40,80 0,92" fill="#bae6fd" fillOpacity="0.14" />
            <path
              d="M0 24L52 0M18 120L88 42M112 0L168 120M204 120L272 0M286 0L360 58M298 120L360 68"
              stroke="#e0f2fe"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
            <path
              d="M150 26L158 34L150 42L142 34Z M254 74L261 81L254 88L247 81Z M86 78L91 83L86 88L81 83Z"
              fill="#e0f2fe"
              fillOpacity="0.55"
            />
          </svg>
          <div
            className="absolute inset-y-0 left-0 w-2/5 vct-trait-ice-shimmer"
            style={{
              background:
                'linear-gradient(115deg, transparent 10%, rgba(224, 242, 254, 0.26) 46%, rgba(125, 211, 252, 0.20) 56%, transparent 86%)',
            }}
          />
        </>
      )}

      {theme.motif === 'crosshair_slash' && (
        <>
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.20]"
            preserveAspectRatio="none"
            viewBox="0 0 360 120"
            fill="none"
          >
            <path
              d="M54 0L14 120M70 0L30 120M268 0L228 120M286 0L246 120"
              stroke="#ff4655"
              strokeWidth="1.6"
            />
            <path
              d="M0 60H360"
              stroke="#ff4655"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
          </svg>
          {/* Sweeping tactical targeting laser */}
          <div
            className="absolute inset-y-0 left-0 w-[26px] vct-trait-scanline"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255, 70, 85, 0.32) 50%, transparent 100%)',
            }}
          />
        </>
      )}

      {theme.motif === 'hex_mesh' && (
        <svg
          className="absolute inset-0 w-full h-full vct-trait-hex-pulse"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={`hex-${uid}`}
              width="34"
              height="30"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M17 1L32 9.5V21.5L17 30L2 21.5V9.5L17 1Z"
                fill="none"
                stroke="#34d399"
                strokeWidth="0.9"
              />
              <circle cx="17" cy="1" r="1.4" fill="#6ee7b7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#hex-${uid})`} />
        </svg>
      )}

      {theme.motif === 'clutch_beam' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(124deg, rgba(168,85,247,0.14) 0%, transparent 32%, rgba(217,70,239,0.20) 56%, transparent 78%, rgba(168,85,247,0.16) 100%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full vct-trait-ember-rise"
            preserveAspectRatio="none"
            viewBox="0 0 360 120"
            fill="none"
          >
            <path
              d="M42 96L47 86L52 96L47 104Z M126 78L130 70L134 78L130 85Z M214 92L220 80L226 92L220 102Z M294 68L299 58L304 68L299 76Z M332 98L336 90L340 98L336 104Z"
              fill="#e879f9"
              fillOpacity="0.65"
            />
            <path
              d="M84 44L88 36L92 44L88 50Z M178 36L182 28L186 36L182 43Z M264 30L269 22L274 30L269 38Z"
              fill="#c084fc"
              fillOpacity="0.55"
            />
          </svg>
        </>
      )}

      {theme.motif === 'hazard_stripe' && (
        <>
          {/* CRT horizontal scanlines + subtle hazard hatch across the entire card */}
          <div
            className="absolute inset-0 opacity-85"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.28) 0px, rgba(0, 0, 0, 0.28) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(-45deg, transparent 0px, transparent 14px, ${theme.accent}12 14px, ${theme.accent}12 18px)`,
            }}
          />
          {/* Subtle RGB glitch ghost offset stripes */}
          <div
            className="absolute inset-x-0 top-0 h-[3px] vct-trait-glitch-slice"
            style={{
              background: `linear-gradient(90deg, transparent 5%, rgba(56,189,248,0.65) 26%, ${theme.accent} 52%, rgba(255,70,85,0.65) 78%, transparent 95%)`,
            }}
          />
        </>
      )}

      {/* 3. Full-Card Animated Vertical Mastery Typography */}
      <div
        className={`absolute inset-0 overflow-hidden flex flex-col items-center justify-start ${
          isSlot
            ? 'opacity-[0.20]'
            : isModal
            ? 'opacity-[0.16]'
            : isCompact
            ? 'opacity-[0.14]'
            : 'opacity-[0.19]'
        }`}
      >
        <div
          className={`w-full flex flex-col items-center ${
            isSlot ? 'vct-trait-marquee-y-slow' : 'vct-trait-marquee-y'
          }`}
        >
          {[0, 1].map(copy => (
            <div
              key={copy}
              className={`w-full flex flex-col items-center shrink-0 ${
                theme.isNegative ? 'vct-trait-glitch-text' : ''
              }`}
            >
              {watermarkLines.map(idx => {
                const outlined = idx % 2 === 1;
                const strokeColor =
                  theme.motif === 'frost_facets' ? '#e0f2fe' : theme.accent;
                return (
                  <span
                    key={`${copy}-${idx}`}
                    className={`font-display font-bold uppercase whitespace-nowrap tracking-[0.08em] text-center ${
                      isSlot
                        ? 'text-[22px] md:text-[34px] leading-[0.84]'
                        : isModal
                        ? 'text-[34px] leading-[0.84]'
                        : isCompact
                        ? 'text-[21px] leading-[0.86]'
                        : 'text-[27px] sm:text-[31px] leading-[0.82]'
                    }`}
                    style={
                      outlined
                        ? {
                            color: 'transparent',
                            WebkitTextStroke: `1px ${strokeColor}`,
                            textShadow: theme.isNegative
                              ? '-2px 0 rgba(56,189,248,0.55), 2px 0 rgba(255,70,85,0.55)'
                              : undefined,
                          }
                        : {
                            color:
                              theme.motif === 'frost_facets' ? '#bae6fd' : theme.accent,
                            textShadow: theme.isNegative
                              ? '-2px 0 rgba(56,189,248,0.6), 2px 0 rgba(255,70,85,0.6)'
                              : undefined,
                          }
                    }
                  >
                    {repeatedRowText}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface TraitCardOverlayProps {
  trait: PlayerTrait;
  variant?: 'banner' | 'slot' | 'compact' | 'modal';
}

/**
 * Foreground full-card edge personality overlay (sits over card perimeter & photo edges, pointer-events-none):
 * - Frost rime & icy corner crystals around ALL 4 corners for "Gelo nas Veias"
 * - Championship gold 4-corner brackets for "Final Boss"
 * - Tactical targeting ticks for "First Blood"
 * - Emerald linked corner dots for "Química Natural"
 * - Arcane corner flare for "Mestre do Clutch"
 * - Chromatic glitch tear slice + interference rim for negative traits
 */
export const TraitCardOverlay: React.FC<TraitCardOverlayProps> = ({
  trait,
  variant = 'banner',
}) => {
  const theme = getTraitVisualTheme(trait);
  const isCompact = variant === 'compact';

  return (
    <div
      className="pointer-events-none select-none absolute inset-0 overflow-hidden rounded-[inherit] z-20"
      style={{ boxShadow: theme.innerGlow }}
      aria-hidden="true"
    >
      {/* FROSTED CORNERS & ICY GLASS RIME (Gelo nas Veias) */}
      {theme.motif === 'frost_facets' && (
        <>
          {/* Top-left frost crystal cluster (wraps right onto the player portrait corner) */}
          <svg className="absolute top-0 left-0 w-10 h-10 opacity-75" viewBox="0 0 40 40" fill="none">
            <path d="M0 0H28L16 10L8 20L0 28V0Z" fill="#e0f2fe" fillOpacity="0.24" />
            <path d="M0 14L14 0M0 24L24 0M6 12L14 14M12 6L14 14" stroke="#e0f2fe" strokeWidth="1.1" />
          </svg>
          {/* Top-right frost shard */}
          <svg className="absolute top-0 right-0 w-10 h-10 opacity-75" viewBox="0 0 40 40" fill="none">
            <path d="M40 0H12L24 10L32 20L40 28V0Z" fill="#bae6fd" fillOpacity="0.22" />
            <path d="M40 14L26 0M40 24L16 0M34 12L26 14" stroke="#e0f2fe" strokeWidth="1.1" />
          </svg>
          {/* Bottom-right frost shard */}
          <svg className="absolute bottom-0 right-0 w-9 h-9 opacity-65" viewBox="0 0 36 36" fill="none">
            <path d="M36 36H12L24 24L36 14V36Z" fill="#7dd3fc" fillOpacity="0.20" />
            <path d="M36 22L22 36M36 14L14 36" stroke="#e0f2fe" strokeWidth="1" />
          </svg>
          {/* Bottom-left frost rim */}
          <svg className="absolute bottom-0 left-0 w-8 h-8 opacity-60" viewBox="0 0 32 32" fill="none">
            <path d="M0 32H20L10 22L0 14V32Z" fill="#bae6fd" fillOpacity="0.18" />
            <path d="M0 20L12 32" stroke="#e0f2fe" strokeWidth="1" />
          </svg>
        </>
      )}

      {/* GOLD CHAMPIONSHIP CORNERS (Final Boss) */}
      {theme.motif === 'crown_rays' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background:
                'linear-gradient(90deg, #fbbf24 0%, #fef08a 45%, rgba(251,191,36,0.35) 100%)',
            }}
          />
          <svg className="absolute top-1 left-1 w-3.5 h-3.5 opacity-90" viewBox="0 0 14 14" fill="none">
            <path d="M1 10V1H10" stroke="#fef08a" strokeWidth="1.6" />
          </svg>
          <svg className="absolute top-1 right-1 w-3.5 h-3.5 opacity-90" viewBox="0 0 14 14" fill="none">
            <path d="M4 1H13V10" stroke="#fef08a" strokeWidth="1.6" />
          </svg>
          <svg className="absolute bottom-1 left-1 w-3.5 h-3.5 opacity-75" viewBox="0 0 14 14" fill="none">
            <path d="M1 4V13H10" stroke="#fbbf24" strokeWidth="1.5" />
          </svg>
          <svg className="absolute bottom-1 right-1 w-3.5 h-3.5 opacity-75" viewBox="0 0 14 14" fill="none">
            <path d="M4 13H13V4" stroke="#fbbf24" strokeWidth="1.5" />
          </svg>
        </>
      )}

      {/* TACTICAL TARGETING CORNERS (First Blood King) */}
      {theme.motif === 'crosshair_slash' && (
        <>
          <svg className="absolute top-1 right-1 w-4 h-4 opacity-80" viewBox="0 0 16 16" fill="none">
            <path d="M6 1H15V10" stroke="#ff4655" strokeWidth="1.6" />
          </svg>
          <svg className="absolute bottom-1 right-1 w-4 h-4 opacity-70" viewBox="0 0 16 16" fill="none">
            <path d="M6 15H15V6" stroke="#ff4655" strokeWidth="1.6" />
          </svg>
          {!isCompact && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-[#ff4655]/80" />
          )}
        </>
      )}

      {/* EMERALD SYNERGY CORNERS (Química Natural) */}
      {theme.motif === 'hex_mesh' && (
        <>
          <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rotate-45 bg-emerald-300/80" />
          <div className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rotate-45 bg-emerald-400/70" />
          <div
            className="absolute inset-x-0 bottom-0 h-[1px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,185,129,0.75) 0%, rgba(16,185,129,0.2) 60%, rgba(16,185,129,0.65) 100%)',
            }}
          />
        </>
      )}

      {/* ARCANE PURPLE CORNERS (Mestre do Clutch) */}
      {theme.motif === 'clutch_beam' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[1px]"
            style={{
              background:
                'linear-gradient(90deg, rgba(168,85,247,0.85) 0%, rgba(232,121,249,0.45) 55%, transparent 100%)',
            }}
          />
          <svg className="absolute bottom-1 right-1 w-4 h-4 opacity-80" viewBox="0 0 16 16" fill="none">
            <path d="M15 5V15H5" stroke="#e879f9" strokeWidth="1.5" />
          </svg>
        </>
      )}

      {/* GLITCH INTERFERENCE OVERLAY (Negative Traits: Amarelão / Tiltado / Inconsistente) */}
      {theme.motif === 'hazard_stripe' && (
        <>
          {/* Chromatic top & bottom glitch edge split */}
          <div
            className="absolute inset-x-0 top-0 h-[1.5px] opacity-75"
            style={{
              background: `linear-gradient(90deg, rgba(56,189,248,0.75) 0%, ${theme.accent} 45%, rgba(255,70,85,0.75) 100%)`,
            }}
          />
          {/* Animated horizontal glitch tear flashing across the full card */}
          <div
            className="absolute inset-x-0 top-0 h-[2px] vct-trait-glitch-slice"
            style={{
              background: `linear-gradient(90deg, rgba(56,189,248,0.85) 0%, rgba(255,255,255,0.7) 25%, transparent 48%, ${theme.accent} 70%, rgba(255,70,85,0.85) 100%)`,
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[1.5px] opacity-65"
            style={{
              background: `linear-gradient(90deg, rgba(255,70,85,0.65) 0%, transparent 40%, ${theme.accent} 78%, rgba(56,189,248,0.7) 100%)`,
            }}
          />
        </>
      )}
    </div>
  );
};

interface TraitBadgeProps {
  trait?: PlayerTrait;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
  compact?: boolean;
  showDescription?: boolean;
  showShortEffect?: boolean;
}

export const TraitBadge: React.FC<TraitBadgeProps> = ({
  trait,
  size = 'sm',
  iconOnly = false,
  compact = false,
  showDescription = false,
  showShortEffect = false,
}) => {
  if (!trait) return null;

  const theme = getTraitVisualTheme(trait);
  const cleanLabel = getCleanTraitLabel(trait);
  const fullTooltip = `${trait.name} (${theme.rarityLabelPt}) · ${trait.shortEffect} — ${trait.description}`;

  // Compact icon-only emblem (used on mobile slots / dense scoreboard rows)
  if (iconOnly) {
    const iconSizes = {
      xs: 'w-3 h-3',
      sm: 'w-3.5 h-3.5',
      md: 'w-4 h-4',
      lg: 'w-5 h-5',
    }[size];

    const containerSizes = {
      xs: 'w-5 h-5 p-0.5',
      sm: 'w-6 h-6 p-1',
      md: 'w-7 h-7 p-1.5',
      lg: 'w-8 h-8 p-1.5',
    }[size];

    return (
      <span
        className={`inline-flex items-center justify-center rounded-[2px] border shrink-0 cursor-help shadow-sm ${containerSizes}`}
        style={{
          color: theme.accentSoft,
          backgroundColor: theme.badgeBg,
          borderColor: theme.badgeBorder,
        }}
        title={fullTooltip}
      >
        <TraitGlyph traitId={trait.id} className={iconSizes} color={theme.accent} />
      </span>
    );
  }

  // Unified rich perk showcase card for PlayerModal
  if (showDescription) {
    return (
      <div
        className="relative w-full overflow-hidden rounded-[4px] border p-3.5 pl-4"
        style={{ borderColor: theme.border }}
      >
        <TraitCardBackdrop trait={trait} variant="modal" />
        <TraitCardOverlay trait={trait} variant="modal" />
        <div
          className="absolute inset-y-0 left-0 w-[3px] z-20"
          style={{ backgroundColor: theme.accent }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(6,10,17,0.88) 0%, rgba(6,10,17,0.70) 58%, rgba(6,10,17,0.38) 100%)',
          }}
          aria-hidden
        />

        <div className="relative z-10 flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-[3px] border shrink-0 flex items-center justify-center shadow-md"
            style={{
              backgroundColor: theme.badgeBg,
              borderColor: theme.badgeBorder,
            }}
          >
            <TraitGlyph traitId={trait.id} className="w-6 h-6" color={theme.accent} />
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-2xl leading-none uppercase tracking-wide text-white">
                  {trait.name}
                </span>
                <span
                  className="text-[10px] font-mono-vct font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border"
                  style={{
                    color: theme.accentSoft,
                    backgroundColor: theme.badgeBg,
                    borderColor: theme.badgeBorder,
                  }}
                >
                  {theme.rarityLabelPt}
                </span>
              </div>

              {trait.shortEffect && (
                <span
                  className="text-[11px] font-mono-vct font-bold px-2 py-0.5 rounded-[2px] border"
                  style={{
                    color: theme.accentSoft,
                    backgroundColor: theme.badgeBg,
                    borderColor: theme.badgeBorder,
                  }}
                >
                  {trait.shortEffect}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-snug">
              {trait.description}
            </p>
            <p className="text-[11px] text-slate-400 italic pt-1 border-t border-white/[0.08]">
              "{trait.flavorText}"
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Sleek compact tactical pill (ideal for Draft banners, Shop swaps & Lineup)
  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-[2px] rounded-[2px] border font-mono-vct text-[10px] font-bold uppercase tracking-wider leading-none shrink-0 cursor-help shadow-sm ${
          theme.isNegative ? 'vct-trait-glitch-text' : ''
        }`}
        style={{
          color: theme.accentSoft,
          backgroundColor: theme.badgeBg,
          borderColor: theme.badgeBorder,
        }}
        title={fullTooltip}
      >
        <TraitGlyph traitId={trait.id} className="w-3 h-3 shrink-0" color={theme.accent} />
        <span className="truncate max-w-[92px]">{theme.shortTag}</span>
      </span>
    );
  }

  const sizeClasses = {
    xs: 'text-[10px] px-1.5 py-0.5 gap-1 font-bold',
    sm: 'text-[11px] px-2 py-0.5 gap-1.5 font-bold',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-bold',
    lg: 'text-sm px-3 py-1.5 gap-2 font-extrabold',
  }[size];

  const iconSizeClass = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-4 h-4',
  }[size];

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center rounded-[2px] font-mono-vct tracking-wider uppercase border cursor-help ${sizeClasses}`}
        style={{
          color: theme.accentSoft,
          backgroundColor: theme.badgeBg,
          borderColor: theme.badgeBorder,
        }}
        title={fullTooltip}
      >
        <TraitGlyph traitId={trait.id} className={iconSizeClass} color={theme.accent} />
        <span>{cleanLabel}</span>
      </span>

      {showShortEffect && trait.shortEffect && (
        <span
          className="text-xs font-mono-vct font-semibold px-1.5 py-0.5 rounded-[2px] border bg-[#0d1118]"
          style={{ color: theme.accentSoft, borderColor: theme.badgeBorder }}
        >
          {trait.shortEffect}
        </span>
      )}
    </div>
  );
};

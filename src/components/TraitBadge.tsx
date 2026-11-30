import React from 'react';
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
        accentSoft: '#fde68a',
        border: 'rgba(251, 191, 36, 0.70)',
        borderHover: '#fbbf24',
        badgeBg: 'rgba(30, 21, 5, 0.90)',
        badgeBorder: 'rgba(251, 191, 36, 0.72)',
        cardBg:
          'linear-gradient(105deg, rgba(28, 20, 6, 0.92) 0%, rgba(16, 13, 8, 0.90) 54%, rgba(251, 191, 36, 0.16) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.42) 0%, #090b10 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(36, 25, 7, 0.88) 0%, rgba(12, 11, 10, 0.92) 55%, rgba(251, 191, 36, 0.14) 100%)',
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
        accentSoft: '#bae6fd',
        border: 'rgba(56, 189, 248, 0.56)',
        borderHover: '#38bdf8',
        badgeBg: 'rgba(7, 22, 34, 0.90)',
        badgeBorder: 'rgba(56, 189, 248, 0.62)',
        cardBg:
          'linear-gradient(105deg, rgba(7, 20, 32, 0.92) 0%, rgba(8, 13, 21, 0.90) 54%, rgba(56, 189, 248, 0.15) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(56, 189, 248, 0.36) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(8, 25, 40, 0.88) 0%, rgba(7, 11, 18, 0.92) 58%, rgba(56, 189, 248, 0.13) 100%)',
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
        accentSoft: '#fda4af',
        border: 'rgba(255, 70, 85, 0.58)',
        borderHover: '#ff4655',
        badgeBg: 'rgba(34, 9, 14, 0.90)',
        badgeBorder: 'rgba(255, 70, 85, 0.65)',
        cardBg:
          'linear-gradient(105deg, rgba(32, 9, 15, 0.92) 0%, rgba(13, 10, 16, 0.90) 54%, rgba(255, 70, 85, 0.16) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(255, 70, 85, 0.38) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(38, 10, 16, 0.88) 0%, rgba(10, 10, 16, 0.92) 58%, rgba(255, 70, 85, 0.14) 100%)',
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
        accentSoft: '#6ee7b7',
        border: 'rgba(16, 185, 129, 0.55)',
        borderHover: '#10b981',
        badgeBg: 'rgba(6, 26, 20, 0.90)',
        badgeBorder: 'rgba(16, 185, 129, 0.62)',
        cardBg:
          'linear-gradient(105deg, rgba(6, 24, 19, 0.92) 0%, rgba(8, 13, 18, 0.90) 54%, rgba(16, 185, 129, 0.14) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(16, 185, 129, 0.35) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(6, 29, 22, 0.88) 0%, rgba(7, 12, 17, 0.92) 58%, rgba(16, 185, 129, 0.12) 100%)',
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
        accentSoft: '#d8b4fe',
        border: 'rgba(168, 85, 247, 0.58)',
        borderHover: '#a855f7',
        badgeBg: 'rgba(24, 11, 38, 0.90)',
        badgeBorder: 'rgba(168, 85, 247, 0.64)',
        cardBg:
          'linear-gradient(105deg, rgba(24, 11, 36, 0.92) 0%, rgba(11, 10, 20, 0.90) 54%, rgba(168, 85, 247, 0.16) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(168, 85, 247, 0.38) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(29, 13, 44, 0.88) 0%, rgba(9, 10, 18, 0.92) 58%, rgba(168, 85, 247, 0.14) 100%)',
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
        accentSoft: '#fcd34d',
        border: 'rgba(245, 158, 11, 0.48)',
        borderHover: '#f59e0b',
        badgeBg: 'rgba(30, 20, 6, 0.92)',
        badgeBorder: 'rgba(245, 158, 11, 0.55)',
        cardBg:
          'linear-gradient(105deg, rgba(26, 17, 7, 0.92) 0%, rgba(12, 11, 14, 0.92) 56%, rgba(245, 158, 11, 0.10) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(245, 158, 11, 0.28) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(28, 19, 8, 0.88) 0%, rgba(9, 10, 14, 0.94) 60%, rgba(245, 158, 11, 0.09) 100%)',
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
        accentSoft: '#fdba74',
        border: 'rgba(251, 146, 60, 0.50)',
        borderHover: '#fb923c',
        badgeBg: 'rgba(32, 15, 7, 0.92)',
        badgeBorder: 'rgba(251, 146, 60, 0.58)',
        cardBg:
          'linear-gradient(105deg, rgba(28, 14, 8, 0.92) 0%, rgba(12, 11, 14, 0.92) 56%, rgba(251, 146, 60, 0.11) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(251, 146, 60, 0.28) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(31, 15, 9, 0.88) 0%, rgba(9, 10, 14, 0.94) 60%, rgba(251, 146, 60, 0.09) 100%)',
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
        accentSoft: '#cbd5e1',
        border: 'rgba(148, 163, 184, 0.45)',
        borderHover: '#94a3b8',
        badgeBg: 'rgba(17, 22, 31, 0.92)',
        badgeBorder: 'rgba(148, 163, 184, 0.52)',
        cardBg:
          'linear-gradient(105deg, rgba(18, 22, 30, 0.92) 0%, rgba(10, 12, 17, 0.92) 56%, rgba(148, 163, 184, 0.10) 100%)',
        photoRadial: 'radial-gradient(circle at 50% 24%, rgba(148, 163, 184, 0.26) 0%, #070b12 86%)',
        slotBg:
          'linear-gradient(180deg, rgba(20, 25, 34, 0.88) 0%, rgba(8, 11, 16, 0.94) 60%, rgba(148, 163, 184, 0.09) 100%)',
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
        badgeBg: 'rgba(10, 13, 20, 0.90)',
        badgeBorder: trait.badgeBorder || `${accent}88`,
        cardBg: `linear-gradient(105deg, rgba(10, 13, 20, 0.92) 0%, ${accent}20 100%)`,
        photoRadial: `radial-gradient(circle at 50% 24%, ${accent}45 0%, #070b12 86%)`,
        slotBg: `linear-gradient(180deg, ${accent}24 0%, #070b12 65%, ${accent}14 100%)`,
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
            fillOpacity="0.18"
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
  side?: 'left' | 'right';
}

/**
 * VALORANT Agent-Mastery-inspired layered card backdrop:
 * 1) Subtle trait-tinted editorial gradient across the whole card
 * 2) Personality motif (gold brackets, ice facets, crosshair slash, hex grid, clutch beam, or hazard hatch)
 * 3) Slow vertical scrolling stylized trait typography tucked behind the portrait / agent silhouette
 */
export const TraitCardBackdrop: React.FC<TraitCardBackdropProps> = ({
  trait,
  variant = 'banner',
  side = 'left',
}) => {
  const theme = getTraitVisualTheme(trait);

  const isSlot = variant === 'slot';
  const isCompact = variant === 'compact';
  const isModal = variant === 'modal';

  const watermarkLines = isSlot ? [0, 1, 2, 3] : [0, 1, 2];

  return (
    <div className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
      {/* 1. Full-card atmospheric color wash */}
      <div
        className="absolute inset-0"
        style={{ background: isSlot ? theme.slotBg : theme.cardBg }}
      />

      {/* 2. Trait-specific subtle geometric personality motif */}
      {theme.motif === 'crown_rays' && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-[1px]"
            style={{
              background: `linear-gradient(90deg, ${theme.accent} 0%, rgba(251,191,36,0.35) 55%, transparent 100%)`,
            }}
          />
          <div
            className="absolute inset-0 opacity-75"
            style={{
              background:
                'radial-gradient(ellipse at 86% 18%, rgba(251, 191, 36, 0.20) 0%, transparent 58%)',
            }}
          />
          <svg
            className="absolute right-1.5 top-1.5 w-6 h-6 opacity-45"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path d="M12 2H22V12" stroke={theme.accent} strokeWidth="1.5" />
          </svg>
        </>
      )}

      {theme.motif === 'frost_facets' && (
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.14]"
          preserveAspectRatio="none"
          viewBox="0 0 240 120"
          fill="none"
        >
          <path d="M150 0L240 52M185 0L240 32M115 120L215 0M170 120L240 42" stroke={theme.accent} strokeWidth="1" />
          <polygon points="195,8 232,26 218,62 178,42" fill={theme.accent} fillOpacity="0.22" />
        </svg>
      )}

      {theme.motif === 'crosshair_slash' && (
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.16]"
          preserveAspectRatio="none"
          viewBox="0 0 240 120"
          fill="none"
        >
          <path d="M180 0L140 120M196 0L156 120" stroke={theme.accent} strokeWidth="1.5" />
          <path d="M214 14H226V26M226 94V106H214" stroke={theme.accent} strokeWidth="1.4" />
        </svg>
      )}

      {theme.motif === 'hex_mesh' && (
        <svg
          className="absolute right-0 top-0 h-full w-[58%] opacity-[0.14]"
          viewBox="0 0 140 120"
          fill="none"
        >
          <path
            d="M40 10L62 22V46L40 58L18 46V22L40 10ZM84 10L106 22V46L84 58L62 46V22L84 10ZM62 46L84 58V82L62 94L40 82V58L62 46ZM106 46L128 58V82L106 94L84 82V58L106 46Z"
            stroke={theme.accent}
            strokeWidth="1"
          />
        </svg>
      )}

      {theme.motif === 'clutch_beam' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(128deg, transparent 42%, rgba(168,85,247,0.16) 64%, rgba(168,85,247,0.04) 76%, transparent 92%)',
          }}
        />
      )}

      {theme.motif === 'hazard_stripe' && (
        <div
          className="absolute inset-0 opacity-75"
          style={{
            backgroundImage: `repeating-linear-gradient(-45deg, transparent 0px, transparent 10px, ${theme.accent}12 10px, ${theme.accent}12 14px)`,
          }}
        />
      )}

      {/* 3. Animated vertical-scrolling Mastery watermark behind portrait/agent */}
      <div
        className={`absolute inset-y-0 overflow-hidden flex flex-col ${
          isSlot
            ? 'inset-x-0 items-center justify-start opacity-[0.16]'
            : isModal
            ? 'right-2 w-[58%] items-end justify-start opacity-[0.14]'
            : isCompact
            ? 'right-1.5 w-[55%] items-end justify-start opacity-[0.12]'
            : side === 'right'
            ? 'left-2 w-[56%] items-start justify-start opacity-[0.15]'
            : 'right-2 w-[56%] items-end justify-start opacity-[0.16]'
        }`}
      >
        <div
          className={`flex flex-col ${
            isSlot ? 'vct-trait-marquee-y-slow' : 'vct-trait-marquee-y'
          }`}
        >
          {[0, 1].map(copy => (
            <div key={copy} className="flex flex-col shrink-0">
              {watermarkLines.map(idx => {
                const outlined = idx % 2 === 1;
                return (
                  <span
                    key={`${copy}-${idx}`}
                    className={`font-display font-bold uppercase whitespace-nowrap tracking-[0.06em] ${
                      isSlot
                        ? 'text-[22px] md:text-[34px] leading-[0.84]'
                        : isModal
                        ? 'text-[34px] leading-[0.84]'
                        : isCompact
                        ? 'text-[20px] leading-[0.86]'
                        : 'text-[26px] sm:text-[30px] leading-[0.82]'
                    }`}
                    style={
                      outlined
                        ? {
                            color: 'transparent',
                            WebkitTextStroke: `1px ${theme.accent}`,
                          }
                        : {
                            color: theme.accent,
                          }
                    }
                  >
                    {theme.watermark}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legendary hover sheen sweep */}
      {theme.isLegendary && !isCompact && (
        <div className="absolute inset-0 vct-trophy-sheen opacity-60" />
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
        <div
          className="absolute inset-y-0 left-0 w-[3px] z-20"
          style={{ backgroundColor: theme.accent }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(6,10,17,0.92) 0%, rgba(6,10,17,0.78) 62%, rgba(6,10,17,0.45) 100%)',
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
        className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-[2px] border font-mono-vct text-[10px] font-bold uppercase tracking-wider leading-none shrink-0 cursor-help shadow-sm"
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

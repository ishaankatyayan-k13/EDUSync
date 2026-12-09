import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SchoolGateSceneProps {
  schoolName?: string;
}

export const SchoolGateScene: React.FC<SchoolGateSceneProps> = ({
  schoolName = 'EduSync Academy',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [gatesOpen, setGatesOpen] = useState(Boolean(prefersReducedMotion));

  useEffect(() => {
    if (prefersReducedMotion) {
      setGatesOpen(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setGatesOpen(true);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  const handleReplayGates = () => {
    if (prefersReducedMotion) return;
    setGatesOpen(false);
    window.setTimeout(() => setGatesOpen(true), 420);
  };

  const displayArchTitle =
    schoolName.length > 26 ? `${schoolName.slice(0, 25).trim()}…` : schoolName;

  return (
    <div
      className="relative w-full h-full min-h-[340px] sm:min-h-[420px] lg:min-h-screen flex items-center justify-center overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(180deg, #E4ECE5 0%, #F4F0E2 46%, #A6BC8E 46.5%, #7F986B 76%, #D8CCB6 100%)',
      }}
    >
      {/* Atmospheric ambient sunlight wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 78% 18%, rgba(244, 206, 130, 0.34) 0%, rgba(244, 206, 130, 0) 48%)',
        }}
      />

      {/* Responsive 4:3 interactive stage so pillars and 3D swinging gates stay aligned at every viewport size */}
      <div
        onClick={handleReplayGates}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleReplayGates();
          }
        }}
        aria-label="Animated school gates opening to show children playing inside the courtyard. Activate to replay gate animation."
        className="relative w-full max-w-[920px] aspect-[4/3] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2E3A2F]"
      >
        {/* LAYER 1: Sunlit School Courtyard, Building & Children Playing Inside */}
        <svg
          viewBox="0 0 800 600"
          className="absolute inset-0 w-full h-full block"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DDE8E0" />
              <stop offset="55%" stopColor="#F4F1E3" />
              <stop offset="100%" stopColor="#F9F4E4" />
            </linearGradient>
            <linearGradient id="lawnGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9AB283" />
              <stop offset="60%" stopColor="#829B6C" />
              <stop offset="100%" stopColor="#6D855A" />
            </linearGradient>
            <linearGradient id="pathGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EAE0CD" />
              <stop offset="100%" stopColor="#D6C7AF" />
            </linearGradient>
            <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D27858" />
              <stop offset="100%" stopColor="#B15B3E" />
            </linearGradient>
            <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FAF6EB" />
              <stop offset="100%" stopColor="#EAE1CE" />
            </linearGradient>
            <linearGradient id="pillarGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E4D8C3" />
              <stop offset="55%" stopColor="#F4ECE0" />
              <stop offset="100%" stopColor="#D2C2A8" />
            </linearGradient>
          </defs>

          {/* Sky backdrop */}
          <rect x="0" y="0" width="800" height="310" fill="url(#skyGrad)" />

          {/* Warm morning sun */}
          <g transform="translate(650, 92)">
            <motion.circle
              cx="0"
              cy="0"
              r="50"
              fill="#F3CA7A"
              opacity="0.22"
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.12, 1] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <circle cx="0" cy="0" r="30" fill="#F0C16B" />
            <circle cx="-5" cy="-5" r="22" fill="#F8D794" opacity="0.55" />
          </g>

          {/* Drifting clouds */}
          <motion.g
            animate={prefersReducedMotion ? undefined : { x: [-18, 22, -18] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            opacity="0.88"
          >
            <g transform="translate(115, 76)">
              <ellipse cx="0" cy="10" rx="34" ry="12" fill="#FDFCF8" />
              <circle cx="-12" cy="4" r="14" fill="#FDFCF8" />
              <circle cx="8" cy="2" r="17" fill="#FDFCF8" />
              <circle cx="24" cy="8" r="11" fill="#FDFCF8" />
            </g>
          </motion.g>

          <motion.g
            animate={prefersReducedMotion ? undefined : { x: [20, -24, 20] }}
            transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
            opacity="0.82"
          >
            <g transform="translate(470, 62)">
              <ellipse cx="0" cy="9" rx="28" ry="10" fill="#FDFCF8" />
              <circle cx="-9" cy="4" r="12" fill="#FDFCF8" />
              <circle cx="9" cy="3" r="14" fill="#FDFCF8" />
            </g>
          </motion.g>

          {/* Gliding birds */}
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : { x: [-40, 840], y: [0, -14, 4, -8, 0] }
            }
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
          >
            <path
              d="M0 112 Q6 106 12 112 Q18 106 24 112"
              fill="none"
              stroke="#5A6C59"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M34 98 Q39 93 44 98 Q49 93 54 98"
              fill="none"
              stroke="#5A6C59"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Soft distant hills */}
          <path
            d="M0 290 Q170 232 360 278 T800 264 L800 330 L0 330 Z"
            fill="#B7C7A8"
          />
          <path
            d="M0 302 Q240 260 470 294 T800 282 L800 340 L0 340 Z"
            fill="#A1B68E"
          />

          {/* Courtyard Lawn */}
          <rect x="0" y="300" width="800" height="300" fill="url(#lawnGrad)" />

          {/* Sunlit grass highlights */}
          <ellipse cx="220" cy="395" rx="125" ry="26" fill="#A9BF91" opacity="0.45" />
          <ellipse cx="605" cy="415" rx="130" ry="28" fill="#A9BF91" opacity="0.4" />

          {/* Trees framing the school campus (gently swaying) */}
          {/* Left Courtyard Oak Tree */}
          <g transform="translate(132, 240)">
            <rect x="-8" y="42" width="16" height="58" rx="4" fill="#6F5642" />
            <path d="M0 62 L-22 46 M0 56 L20 42" stroke="#6F5642" strokeWidth="5" strokeLinecap="round" />
            <motion.g
              style={{ originX: '0px', originY: '45px' }}
              animate={prefersReducedMotion ? undefined : { rotate: [-1.4, 1.4, -1.4] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="0" cy="18" r="40" fill="#5D754F" />
              <circle cx="-26" cy="28" r="28" fill="#6B835B" />
              <circle cx="28" cy="26" r="28" fill="#6B835B" />
              <circle cx="4" cy="4" r="26" fill="#7C966B" />
            </motion.g>
          </g>

          {/* Right Courtyard Cypress & Olive Trees */}
          <g transform="translate(668, 250)">
            <rect x="-6" y="44" width="12" height="50" rx="3" fill="#6F5642" />
            <motion.g
              style={{ originX: '0px', originY: '45px' }}
              animate={prefersReducedMotion ? undefined : { rotate: [1.3, -1.3, 1.3] }}
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="0" cy="22" r="34" fill="#5A724C" />
              <circle cx="-22" cy="30" r="23" fill="#6E865E" />
              <circle cx="22" cy="28" r="23" fill="#7D966B" />
            </motion.g>
          </g>
          <g transform="translate(612, 268)">
            <rect x="-4" y="34" width="8" height="32" rx="2" fill="#6F5642" />
            <ellipse cx="0" cy="14" rx="16" ry="34" fill="#4E6644" />
            <ellipse cx="3" cy="12" rx="10" ry="26" fill="#627B55" opacity="0.6" />
          </g>

          {/* MAIN SCHOOL BUILDING */}
          <g transform="translate(230, 152)">
            {/* Building drop shadow on lawn */}
            <ellipse cx="170" cy="166" rx="165" ry="12" fill="#566B47" opacity="0.35" />

            {/* Left & Right Wings */}
            <rect x="12" y="64" width="316" height="98" rx="3" fill="url(#wallGrad)" stroke="#D4C5AC" strokeWidth="1.5" />
            {/* Wing Roof */}
            <polygon points="0,66 340,66 318,34 22,34" fill="url(#roofGrad)" />
            <rect x="6" y="64" width="328" height="5" fill="#9A4D33" />

            {/* Center Portico & Clock Tower */}
            <rect x="116" y="44" width="108" height="118" fill="#FDFBF4" stroke="#D4C5AC" strokeWidth="1.5" />
            {/* Gable Roof */}
            <polygon points="106,46 170,6 234,46" fill="url(#roofGrad)" />
            <polygon points="116,46 170,13 224,46" fill="#FAF6EB" />

            {/* Flagpole & Fluttering Pennant */}
            <line x1="170" y1="6" x2="170" y2="-28" stroke="#4D5A4E" strokeWidth="2.2" />
            <circle cx="170" cy="-29" r="2.8" fill="#E3B35C" />
            <motion.path
              d="M170 -26 L198 -20 L170 -14 Z"
              fill="#C96F4F"
              style={{ originX: '170px', originY: '-20px' }}
              animate={prefersReducedMotion ? undefined : { skewY: [-5, 6, -5], scaleX: [1, 0.92, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* School Clock Face */}
            <circle cx="170" cy="34" r="11" fill="#FDFCF8" stroke="#2E3A2F" strokeWidth="2" />
            <line x1="170" y1="34" x2="170" y2="27" stroke="#2E3A2F" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="170" y1="34" x2="164" y2="37" stroke="#C96F4F" strokeWidth="1.6" strokeLinecap="round" />

            {/* Swaying Brass School Bell under Arch */}
            <g transform="translate(170, 56)">
              <motion.g
                style={{ originX: '0px', originY: '0px' }}
                animate={prefersReducedMotion ? undefined : { rotate: [-8, 8, -8] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path d="M-5 8 C-5 2 -3 0 0 0 C3 0 5 2 5 8 L7 11 L-7 11 Z" fill="#DDA94B" />
                <circle cx="0" cy="12" r="2" fill="#A67828" />
              </motion.g>
            </g>

            {/* Left Wing Windows (2 rows) */}
            {[34, 72].map((wx) => (
              <g key={`lw-${wx}`}>
                <path d={`M${wx} 98 L${wx} 82 A10 10 0 0 1 ${wx + 20} 82 L${wx + 20} 98 Z`} fill="#6A8374" stroke="#C8B89E" strokeWidth="1.5" />
                <line x1={wx + 10} y1="72" x2={wx + 10} y2="98" stroke="#FAF6EB" strokeWidth="1.2" />
                <rect x={wx - 2} y="98" width="24" height="3" fill="#D5C5AA" />

                <rect x={wx} y="116" width="20" height="24" rx="2" fill="#6A8374" stroke="#C8B89E" strokeWidth="1.5" />
                <line x1={wx + 10} y1="116" x2={wx + 10} y2="140" stroke="#FAF6EB" strokeWidth="1.2" />
                <line x1={wx} y1="128" x2={wx + 20} y2="128" stroke="#FAF6EB" strokeWidth="1.2" />
              </g>
            ))}

            {/* Right Wing Windows */}
            {[248, 286].map((wx) => (
              <g key={`rw-${wx}`}>
                <path d={`M${wx} 98 L${wx} 82 A10 10 0 0 1 ${wx + 20} 82 L${wx + 20} 98 Z`} fill="#6A8374" stroke="#C8B89E" strokeWidth="1.5" />
                <line x1={wx + 10} y1="72" x2={wx + 10} y2="98" stroke="#FAF6EB" strokeWidth="1.2" />
                <rect x={wx - 2} y="98" width="24" height="3" fill="#D5C5AA" />

                <rect x={wx} y="116" width="20" height="24" rx="2" fill="#6A8374" stroke="#C8B89E" strokeWidth="1.5" />
                <line x1={wx + 10} y1="116" x2={wx + 10} y2="140" stroke="#FAF6EB" strokeWidth="1.2" />
                <line x1={wx} y1="128" x2={wx + 20} y2="128" stroke="#FAF6EB" strokeWidth="1.2" />
              </g>
            ))}

            {/* Center Arched School Entrance & Steps */}
            <path d="M148 160 L148 122 A22 22 0 0 1 192 122 L192 160 Z" fill="#3D4C3E" />
            <path d="M153 160 L153 125 A17 17 0 0 1 187 125 L187 160 Z" fill="#5D4735" />
            <line x1="170" y1="108" x2="170" y2="160" stroke="#3D2E22" strokeWidth="1.6" />
            <rect x="136" y="159" width="68" height="6" rx="1" fill="#DDD0BA" />
            <rect x="130" y="165" width="80" height="6" rx="1" fill="#CFC0A6" />
          </g>

          {/* Stone Walkway leading from Gate to School Steps */}
          <path
            d="M366 322 L434 322 L496 598 L304 598 Z"
            fill="url(#pathGrad)"
          />
          <path
            d="M366 322 L304 598 M434 322 L496 598"
            stroke="#C7B69B"
            strokeWidth="2"
          />
          {/* Subtle paving stones */}
          <g stroke="#CBBBA1" strokeWidth="1.2" opacity="0.6">
            <line x1="358" y1="360" x2="442" y2="360" />
            <line x1="348" y1="406" x2="452" y2="406" />
            <line x1="336" y1="460" x2="464" y2="460" />
            <line x1="322" y1="520" x2="478" y2="520" />
          </g>

          {/* ============================================================== */}
          {/* CHILDREN PLAYING INSIDE THE SCHOOL COURTYARD                   */}
          {/* ============================================================== */}

          {/* 1. LEFT LAWN: Wooden Swing Set with Child Swinging */}
          <g transform="translate(154, 336)">
            {/* Swing A-Frame */}
            <line x1="0" y1="78" x2="18" y2="6" stroke="#7A5B40" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="34" y1="78" x2="18" y2="6" stroke="#7A5B40" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="14" y1="8" x2="72" y2="8" stroke="#684D35" strokeWidth="5" strokeLinecap="round" />
            <line x1="68" y1="6" x2="54" y2="78" stroke="#7A5B40" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="68" y1="6" x2="84" y2="78" stroke="#7A5B40" strokeWidth="4.5" strokeLinecap="round" />

            {/* Swinging Child */}
            <motion.g
              style={{ originX: '44px', originY: '9px' }}
              animate={prefersReducedMotion ? undefined : { rotate: [-20, 20, -20] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              {/* Swing ropes */}
              <line x1="37" y1="9" x2="37" y2="54" stroke="#C5B08B" strokeWidth="1.6" />
              <line x1="51" y1="9" x2="51" y2="54" stroke="#C5B08B" strokeWidth="1.6" />
              {/* Wooden seat */}
              <rect x="33" y="53" width="22" height="4" rx="2" fill="#8C593B" />
              {/* Child on swing */}
              <circle cx="44" cy="30" r="6.5" fill="#E8B894" />
              {/* Hair / ponytail */}
              <path d="M38 28 Q44 20 50 28 Z" fill="#2B2420" />
              <circle cx="37" cy="29" r="3" fill="#C96F4F" />
              {/* Uniform top */}
              <rect x="39" y="37" width="10" height="14" rx="4" fill="#FDFCF8" />
              {/* Uniform skirt / shorts */}
              <path d="M38 49 L50 49 L52 54 L36 54 Z" fill="#2E3A2F" />
              {/* Legs */}
              <line x1="41" y1="54" x2="46" y2="63" stroke="#E8B894" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="47" y1="54" x2="52" y2="62" stroke="#E8B894" strokeWidth="2.6" strokeLinecap="round" />
            </motion.g>
          </g>

          {/* 2. LEFT-CENTER LAWN: Two Children on a Seesaw */}
          <g transform="translate(262, 412)">
            {/* Shadow */}
            <ellipse cx="0" cy="24" rx="48" ry="6" fill="#5D744E" opacity="0.4" />
            {/* Fulcrum */}
            <polygon points="-10,24 10,24 0,6" fill="#7D5D42" />
            {/* Tilting Beam + Both Kids */}
            <motion.g
              style={{ originX: '0px', originY: '8px' }}
              animate={prefersReducedMotion ? undefined : { rotate: [-12, 12, -12] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="-48" y="5" width="96" height="5.5" rx="2.5" fill="#C96F4F" />
              {/* Kid Left */}
              <g transform="translate(-38, -22)">
                <circle cx="0" cy="0" r="6.2" fill="#DDA67E" />
                <path d="M-6 -2 Q0 -9 6 -2 Z" fill="#2A211C" />
                <rect x="-5" y="6" width="10" height="14" rx="3.5" fill="#FDFCF8" />
                <rect x="-5" y="18" width="10" height="7" rx="2" fill="#2E3A2F" />
                {/* Cheerful arm */}
                <line x1="3" y1="10" x2="11" y2="3" stroke="#DDA67E" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="-2" y1="24" x2="5" y2="29" stroke="#DDA67E" strokeWidth="2.6" strokeLinecap="round" />
              </g>
              {/* Kid Right */}
              <g transform="translate(38, -22)">
                <circle cx="0" cy="0" r="6.2" fill="#E8B894" />
                <path d="M-6 -1 Q0 -9 6 -1 Z" fill="#3B2B22" />
                <rect x="-5" y="6" width="10" height="14" rx="3.5" fill="#FDFCF8" />
                <path d="M-6 18 L6 18 L8 25 L-8 25 Z" fill="#2E3A2F" />
                <line x1="-3" y1="10" x2="-11" y2="3" stroke="#E8B894" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="2" y1="24" x2="-5" y2="29" stroke="#E8B894" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            </motion.g>
          </g>

          {/* 3. RIGHT-CENTER LAWN: Two Children Passing a Football */}
          <g transform="translate(546, 392)">
            {/* Shadow under players */}
            <ellipse cx="-38" cy="34" rx="14" ry="4" fill="#5B724C" opacity="0.45" />
            <ellipse cx="44" cy="34" rx="14" ry="4" fill="#5B724C" opacity="0.45" />

            {/* Player Left */}
            <g transform="translate(-38, 0)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { y: [0, -7, 0, 0, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              >
                <circle cx="0" cy="-2" r="6.8" fill="#DDA67E" />
                <path d="M-7 -4 Q0 -11 7 -4 Z" fill="#241E1A" />
                <rect x="-5.5" y="5" width="11" height="15" rx="3.5" fill="#FDFCF8" />
                <path d="M0 5 L0 13" stroke="#C96F4F" strokeWidth="2" />
                <rect x="-5.5" y="19" width="11" height="7" rx="2" fill="#2E3A2F" />
                {/* Arms */}
                <line x1="-5" y1="8" x2="-12" y2="15" stroke="#DDA67E" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="5" y1="8" x2="12" y2="4" stroke="#DDA67E" strokeWidth="2.5" strokeLinecap="round" />
                {/* Legs (kicking stance) */}
                <line x1="-2.5" y1="26" x2="-4" y2="34" stroke="#2E3A2F" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="2.5" y1="26" x2="9" y2="31" stroke="#2E3A2F" strokeWidth="2.8" strokeLinecap="round" />
              </motion.g>
            </g>

            {/* Player Right */}
            <g transform="translate(44, 0)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { y: [0, 0, 0, -7, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              >
                <circle cx="0" cy="-2" r="6.8" fill="#E8B894" />
                <path d="M-7 -4 Q0 -11 7 -4 Z" fill="#3B2B22" />
                <rect x="-5.5" y="5" width="11" height="15" rx="3.5" fill="#FDFCF8" />
                <path d="M0 5 L0 13" stroke="#6B7F5B" strokeWidth="2" />
                <rect x="-5.5" y="19" width="11" height="7" rx="2" fill="#2E3A2F" />
                {/* Arms */}
                <line x1="-5" y1="8" x2="-12" y2="4" stroke="#E8B894" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="5" y1="8" x2="12" y2="15" stroke="#E8B894" strokeWidth="2.5" strokeLinecap="round" />
                {/* Legs */}
                <line x1="-2.5" y1="26" x2="-9" y2="31" stroke="#2E3A2F" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="2.5" y1="26" x2="4" y2="34" stroke="#2E3A2F" strokeWidth="2.8" strokeLinecap="round" />
              </motion.g>
            </g>

            {/* Bouncing Football Arcing Between Them */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? { x: 4, y: 26 }
                  : {
                      x: [-24, 3, 30, 3, -24],
                      y: [28, -4, 28, -2, 28],
                      rotate: [0, 180, 360, 180, 0],
                    }
              }
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="0" cy="0" r="6.5" fill="#FDFCF8" stroke="#2E3A2F" strokeWidth="1.4" />
              <polygon points="0,-3 2.8,-0.8 1.7,2.4 -1.7,2.4 -2.8,-0.8" fill="#2E3A2F" />
            </motion.g>
          </g>

          {/* 4. NEAR PATHWAY RIGHT: Child Jumping Rope */}
          <g transform="translate(466, 354)">
            <ellipse cx="0" cy="30" rx="12" ry="3.5" fill="#5D744E" opacity="0.4" />
            {/* Animated Skipping Rope */}
            <motion.ellipse
              cx="0"
              cy="12"
              rx="17"
              ry="20"
              fill="none"
              stroke="#D99B52"
              strokeWidth="1.6"
              strokeDasharray="3 2"
              style={{ originX: '0px', originY: '12px' }}
              animate={prefersReducedMotion ? undefined : { scaleY: [1, -1, 1] }}
              transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -9, 0] }}
              transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="0" cy="0" r="6" fill="#E8B894" />
              <path d="M-6 -2 Q0 -9 6 -2 Z" fill="#2D231E" />
              <rect x="-5" y="6" width="10" height="12" rx="3" fill="#FDFCF8" />
              <path d="M-6 17 L6 17 L8 23 L-8 23 Z" fill="#2E3A2F" />
              <line x1="-5" y1="10" x2="-14" y2="14" stroke="#E8B894" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="5" y1="10" x2="14" y2="14" stroke="#E8B894" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="-2.5" y1="23" x2="-3.5" y2="29" stroke="#E8B894" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="2.5" y1="23" x2="3.5" y2="29" stroke="#E8B894" strokeWidth="2.4" strokeLinecap="round" />
            </motion.g>
          </g>

          {/* 5. CENTER PATHWAY: Two Cheerful Students Strolling Inside with Backpacks */}
          <g transform="translate(388, 366)">
            {/* Student 1 */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <rect x="-9" y="7" width="6" height="11" rx="2" fill="#C96F4F" />
              <circle cx="0" cy="0" r="5.5" fill="#DDA67E" />
              <path d="M-5.5 -1 Q0 -8 5.5 -1 Z" fill="#241E1A" />
              <rect x="-4.5" y="5.5" width="9" height="12" rx="3" fill="#FDFCF8" />
              <rect x="-4.5" y="16.5" width="9" height="6" rx="1.5" fill="#2E3A2F" />
              <line x1="-2" y1="22.5" x2="-3.5" y2="28" stroke="#2E3A2F" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="2" y1="22.5" x2="3.5" y2="28" stroke="#2E3A2F" strokeWidth="2.4" strokeLinecap="round" />
            </motion.g>

            {/* Student 2 waving hello */}
            <g transform="translate(20, 4)">
              <motion.g
                animate={prefersReducedMotion ? undefined : { y: [0, -3.5, 0] }}
                transition={{ duration: 1.4, delay: 0.35, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect x="4" y="7" width="5.5" height="10" rx="2" fill="#6B7F5B" />
                <circle cx="0" cy="0" r="5.3" fill="#E8B894" />
                <path d="M-5.3 -1 Q0 -8 5.3 -1 Z" fill="#3B2B22" />
                <rect x="-4.3" y="5.5" width="8.6" height="11.5" rx="3" fill="#FDFCF8" />
                <path d="M-5 16 L5 16 L6.5 22 L-6.5 22 Z" fill="#2E3A2F" />
                <motion.line
                  x1="-4"
                  y1="9"
                  x2="-11"
                  y2="2"
                  stroke="#E8B894"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  style={{ originX: '-4px', originY: '9px' }}
                  animate={prefersReducedMotion ? undefined : { rotate: [-12, 16, -12] }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                />
                <line x1="-2" y1="22" x2="-3" y2="27.5" stroke="#2E3A2F" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="2" y1="22" x2="3" y2="27.5" stroke="#2E3A2F" strokeWidth="2.2" strokeLinecap="round" />
              </motion.g>
            </g>
          </g>

          {/* 6. PLAYFUL PAPER AIRPLANE GLIDING ACROSS THE COURTYARD */}
          <motion.g
            animate={
              prefersReducedMotion
                ? { x: 420, y: 278, rotate: -10 }
                : {
                    x: [250, 360, 495, 595],
                    y: [358, 294, 272, 314],
                    rotate: [-22, -10, 6, 18],
                    opacity: [0, 1, 1, 0],
                  }
            }
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.2 }}
          >
            <polygon points="0,0 18,-5 5,3" fill="#FDFCF8" stroke="#9AA89B" strokeWidth="0.9" />
            <polygon points="5,3 18,-5 9,7" fill="#E6E1D3" />
          </motion.g>

          {/* ============================================================== */}
          {/* FOREGROUND CAMPUS WALL, HEDGES & GRAND STONE GATE PILLARS      */}
          {/* ============================================================== */}

          {/* Left Stone Perimeter Wall + Iron Railing */}
          <g>
            {/* Hedges behind wall */}
            <circle cx="38" cy="442" r="24" fill="#526B46" />
            <circle cx="72" cy="444" r="22" fill="#5E7850" />
            <circle cx="106" cy="446" r="20" fill="#526B46" />
            {/* Iron railing bars */}
            {[20, 36, 52, 68, 84, 100, 116].map((x) => (
              <g key={`lf-${x}`}>
                <line x1={x} y1="398" x2={x} y2="462" stroke="#2B372C" strokeWidth="2.6" />
                <polygon points={`${x},391 ${x - 3},399 ${x + 3},399`} fill="#2B372C" />
              </g>
            ))}
            <line x1="0" y1="412" x2="132" y2="412" stroke="#2B372C" strokeWidth="3.2" />
            <line x1="0" y1="454" x2="132" y2="454" stroke="#2B372C" strokeWidth="3.2" />
            {/* Low stone wall */}
            <rect x="0" y="460" width="132" height="90" fill="url(#wallGrad)" stroke="#CBBBA0" strokeWidth="1.5" />
            <rect x="0" y="456" width="136" height="9" fill="#D9C9B2" />
          </g>

          {/* Right Stone Perimeter Wall + Iron Railing */}
          <g>
            <circle cx="694" cy="446" r="20" fill="#526B46" />
            <circle cx="728" cy="444" r="22" fill="#5E7850" />
            <circle cx="762" cy="442" r="24" fill="#526B46" />
            {[684, 700, 716, 732, 748, 764, 780].map((x) => (
              <g key={`rf-${x}`}>
                <line x1={x} y1="398" x2={x} y2="462" stroke="#2B372C" strokeWidth="2.6" />
                <polygon points={`${x},391 ${x - 3},399 ${x + 3},399`} fill="#2B372C" />
              </g>
            ))}
            <line x1="668" y1="412" x2="800" y2="412" stroke="#2B372C" strokeWidth="3.2" />
            <line x1="668" y1="454" x2="800" y2="454" stroke="#2B372C" strokeWidth="3.2" />
            <rect x="668" y="460" width="132" height="90" fill="url(#wallGrad)" stroke="#CBBBA0" strokeWidth="1.5" />
            <rect x="664" y="456" width="136" height="9" fill="#D9C9B2" />
          </g>

          {/* Foreground Ground Apron */}
          <rect x="0" y="548" width="800" height="52" fill="#D7C8B0" />
          <line x1="0" y1="548" x2="800" y2="548" stroke="#BBA98D" strokeWidth="2" />

          {/* Grand Overhead Wrought-Iron School Gate Arch */}
          <g>
            <path
              d="M160 330 Q400 222 640 330"
              fill="none"
              stroke="#243025"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M168 344 Q400 244 632 344"
              fill="none"
              stroke="#243025"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Decorative arch struts */}
            {[230, 290, 350, 450, 510, 570].map((ax, i) => {
              const offsets = [299, 275, 259, 259, 275, 299];
              return (
                <line
                  key={`arch-${ax}`}
                  x1={ax}
                  y1={offsets[i]}
                  x2={ax}
                  y2={offsets[i] + 15}
                  stroke="#243025"
                  strokeWidth="2.4"
                />
              );
            })}

            {/* Heritage School Name Plaque on the Arch */}
            <rect
              x="278"
              y="258"
              width="244"
              height="38"
              rx="19"
              fill="#2E3A2F"
              stroke="#D9C9B2"
              strokeWidth="2.5"
            />
            <text
              x="400"
              y="282"
              textAnchor="middle"
              fill="#F8F6EE"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="600"
              fontSize="16"
              letterSpacing="0.02em"
            >
              {displayArchTitle}
            </text>
          </g>

          {/* LEFT STONE GATE PILLAR (x: 128..180, y: 316..554) */}
          <g>
            <rect x="128" y="324" width="52" height="230" fill="url(#pillarGrad)" stroke="#BCA98B" strokeWidth="1.6" />
            <rect x="122" y="316" width="64" height="14" rx="2" fill="#D9C9B2" stroke="#B7A384" strokeWidth="1.4" />
            <rect x="122" y="542" width="64" height="14" rx="2" fill="#CFC0A6" stroke="#B7A384" strokeWidth="1.4" />
            {/* Inset stone panel */}
            <rect x="138" y="348" width="32" height="176" fill="none" stroke="#CBB99D" strokeWidth="1.5" />
            {/* Pillar Lantern */}
            <rect x="148" y="308" width="12" height="8" fill="#2E3A2F" />
            <rect x="145" y="290" width="18" height="18" rx="3" fill="#F8D98E" stroke="#2E3A2F" strokeWidth="2.2" />
            <polygon points="141,291 154,279 167,291" fill="#2E3A2F" />
          </g>

          {/* RIGHT STONE GATE PILLAR (x: 620..672, y: 316..554) */}
          <g>
            <rect x="620" y="324" width="52" height="230" fill="url(#pillarGrad)" stroke="#BCA98B" strokeWidth="1.6" />
            <rect x="614" y="316" width="64" height="14" rx="2" fill="#D9C9B2" stroke="#B7A384" strokeWidth="1.4" />
            <rect x="614" y="542" width="64" height="14" rx="2" fill="#CFC0A6" stroke="#B7A384" strokeWidth="1.4" />
            <rect x="630" y="348" width="32" height="176" fill="none" stroke="#CBB99D" strokeWidth="1.5" />
            {/* Pillar Lantern */}
            <rect x="640" y="308" width="12" height="8" fill="#2E3A2F" />
            <rect x="637" y="290" width="18" height="18" rx="3" fill="#F8D98E" stroke="#2E3A2F" strokeWidth="2.2" />
            <polygon points="633,291 646,279 659,291" fill="#2E3A2F" />
          </g>
        </svg>

        {/* LAYER 2: 3D SWINGING DOUBLE WROUGHT-IRON SCHOOL GATES */}
        {/* Exact bounding box between Left Pillar inner edge (x=180 -> 22.5%) and Right Pillar inner edge (x=620 -> 77.5%), y=336..548 (56%..91.3%) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute flex"
          style={{
            left: '22.5%',
            width: '55%',
            top: '56%',
            height: '35.4%',
            perspective: '1150px',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Left Gate Wing (hinged on left pillar) */}
          <motion.div
            className="w-1/2 h-full origin-left"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ rotateY: prefersReducedMotion ? 74 : 0 }}
            animate={{ rotateY: gatesOpen ? 74 : 0 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 1.9,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <svg viewBox="0 0 220 212" className="w-full h-full overflow-visible">
              {/* Subtle translucent backing when closed so courtyard reveals dramatically */}
              <path
                d="M0 24 Q110 2 220 20 L220 210 L0 210 Z"
                fill="rgba(46, 58, 47, 0.14)"
              />
              {/* Outer iron frame */}
              <path
                d="M3 24 Q110 2 217 20 L217 208 L3 208 Z"
                fill="none"
                stroke="#222D23"
                strokeWidth="6"
              />
              {/* Horizontal crossbars */}
              <line x1="3" y1="54" x2="217" y2="54" stroke="#222D23" strokeWidth="4.5" />
              <line x1="3" y1="146" x2="217" y2="146" stroke="#222D23" strokeWidth="4.5" />
              {/* Lower solid kickplate */}
              <rect x="4" y="148" width="212" height="58" fill="#2B372C" opacity="0.92" />
              <rect x="16" y="160" width="188" height="34" fill="none" stroke="#6B7F5B" strokeWidth="1.6" opacity="0.6" />
              {/* Vertical wrought-iron bars with spear finials */}
              {[24, 48, 72, 96, 120, 144, 168, 192].map((bx) => (
                <g key={`lg-${bx}`}>
                  <line x1={bx} y1="16" x2={bx} y2="148" stroke="#222D23" strokeWidth="3.6" />
                  <polygon points={`${bx},7 ${bx - 4},18 ${bx + 4},18`} fill="#222D23" />
                </g>
              ))}
              {/* Decorative iron rings & center medallion half */}
              <circle cx="60" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <circle cx="108" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <circle cx="156" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <path
                d="M217 78 A24 24 0 0 0 217 126"
                fill="none"
                stroke="#D9B668"
                strokeWidth="3.5"
              />
              {/* Brass latch handle */}
              <circle cx="204" cy="102" r="5" fill="#E3B962" stroke="#222D23" strokeWidth="1.5" />
              {/* Hinges */}
              <rect x="-3" y="44" width="9" height="14" rx="2" fill="#3B493C" />
              <rect x="-3" y="164" width="9" height="14" rx="2" fill="#3B493C" />
            </svg>
          </motion.div>

          {/* Right Gate Wing (hinged on right pillar) */}
          <motion.div
            className="w-1/2 h-full origin-right"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ rotateY: prefersReducedMotion ? -74 : 0 }}
            animate={{ rotateY: gatesOpen ? -74 : 0 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 1.9,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <svg viewBox="0 0 220 212" className="w-full h-full overflow-visible">
              <path
                d="M0 20 Q110 2 220 24 L220 210 L0 210 Z"
                fill="rgba(46, 58, 47, 0.14)"
              />
              <path
                d="M3 20 Q110 2 217 24 L217 208 L3 208 Z"
                fill="none"
                stroke="#222D23"
                strokeWidth="6"
              />
              <line x1="3" y1="54" x2="217" y2="54" stroke="#222D23" strokeWidth="4.5" />
              <line x1="3" y1="146" x2="217" y2="146" stroke="#222D23" strokeWidth="4.5" />
              <rect x="4" y="148" width="212" height="58" fill="#2B372C" opacity="0.92" />
              <rect x="16" y="160" width="188" height="34" fill="none" stroke="#6B7F5B" strokeWidth="1.6" opacity="0.6" />
              {[28, 52, 76, 100, 124, 148, 172, 196].map((bx) => (
                <g key={`rg-${bx}`}>
                  <line x1={bx} y1="16" x2={bx} y2="148" stroke="#222D23" strokeWidth="3.6" />
                  <polygon points={`${bx},7 ${bx - 4},18 ${bx + 4},18`} fill="#222D23" />
                </g>
              ))}
              <circle cx="64" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <circle cx="112" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <circle cx="160" cy="36" r="9" fill="none" stroke="#222D23" strokeWidth="2.8" />
              <path
                d="M3 78 A24 24 0 0 1 3 126"
                fill="none"
                stroke="#D9B668"
                strokeWidth="3.5"
              />
              {/* Brass latch handle */}
              <circle cx="16" cy="102" r="5" fill="#E3B962" stroke="#222D23" strokeWidth="1.5" />
              {/* Hinges */}
              <rect x="214" y="44" width="9" height="14" rx="2" fill="#3B493C" />
              <rect x="214" y="164" width="9" height="14" rx="2" fill="#3B493C" />
            </svg>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

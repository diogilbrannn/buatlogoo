/**
 * Dynamic SVG Logo Generator Engine
 * Generates custom, premium, minimalist logos based on user inputs.
 */

export interface LogoConfig {
  businessName: string;
  category: string;
  style: 'lettermark' | 'wordmark' | 'combination' | 'abstract' | 'pictorial' | 'emblem';
  color: string;
  iconPreference: string;
  logoBrief?: string;
  generationMode?: 'local' | 'sd';
}

// Collection of minimalist SVG paths and groups for matching icon preferences
const ICONS: Record<string, (color: string) => string> = {
  leaf: (c) => `
    <!-- Minimalist Leaf -->
    <path d="M250 140 C280 180, 290 230, 250 290 C210 230, 220 180, 250 140 Z" fill="${c}" opacity="0.85" />
    <path d="M250 140 C220 190, 220 250, 250 290" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none" />
    <path d="M250 200 C265 210, 270 220, 275 230 M250 225 C235 235, 230 245, 225 255" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" />
    <circle cx="250" cy="120" r="4" fill="${c}" />
  `,
  rocket: (c) => `
    <!-- Minimalist Rocket -->
    <g transform="translate(0, -10)">
      <path d="M250 130 C270 170, 275 220, 270 270 L230 270 C225 220, 230 170, 250 130 Z" fill="${c}" />
      <path d="M225 240 L210 270 C205 280, 215 280, 230 270 Z" fill="${c}" opacity="0.7" />
      <path d="M275 240 L290 270 C295 280, 285 280, 270 270 Z" fill="${c}" opacity="0.7" />
      <circle cx="250" cy="180" r="8" fill="#ffffff" />
      <path d="M245 290 L255 290 L250 310 Z" fill="#ef4444" />
    </g>
  `,
  wolf: (c) => `
    <!-- Origami Wolf Head -->
    <g transform="translate(250, 210) scale(1.15)">
      <!-- Left Ear -->
      <polygon points="0,-70 -35,-45 -10,-35" fill="${c}" opacity="0.9" />
      <!-- Right Ear -->
      <polygon points="0,-70 35,-45 10,-35" fill="${c}" />
      <!-- Forehead -->
      <polygon points="0,-40 -10,-35 -30,0 0,-15" fill="${c}" opacity="0.8" />
      <polygon points="0,-40 10,-35 30,0 0,-15" fill="${c}" opacity="0.95" />
      <!-- Cheeks -->
      <polygon points="-30,0 -12,5 0,-15" fill="${c}" opacity="0.7" />
      <polygon points="30,0 12,5 0,-15" fill="${c}" opacity="0.85" />
      <!-- Snout -->
      <polygon points="0,-15 -12,5 0,35" fill="${c}" opacity="0.9" />
      <polygon points="0,-15 12,5 0,35" fill="${c}" />
      <!-- Nose Tip -->
      <polygon points="0,35 -5,42 0,45" fill="#09090b" />
      <polygon points="0,35 5,42 0,45" fill="#1e293b" />
    </g>
  `,
  book: (c) => `
    <!-- Minimalist Book -->
    <g transform="translate(0, -5)">
      <path d="M250 280 C270 260, 290 265, 310 275 L310 185 C290 175, 270 170, 250 190 Z" fill="${c}" />
      <path d="M250 280 C230 260, 210 265, 190 275 L190 185 C210 175, 230 170, 250 190 Z" fill="${c}" opacity="0.75" />
      <path d="M250 190 L250 285" stroke="#ffffff" stroke-width="3" stroke-linecap="round" />
      <path d="M250 150 L250 165 M242 158 L258 158" stroke="${c}" stroke-width="3" stroke-linecap="round" />
    </g>
  `,
  coffee: (c) => `
    <!-- Minimal Coffee Cup -->
    <g transform="translate(0, -10)">
      <path d="M190 180 L310 180 C310 180, 305 260, 250 260 C195 260, 190 180, 190 180 Z" fill="${c}" />
      <path d="M305 195 C325 195, 325 225, 305 225" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none" />
      <path d="M230 145 Q237 135, 233 125" stroke="${c}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.6" />
      <path d="M250 145 Q257 130, 253 120" stroke="${c}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.8" />
      <path d="M270 145 Q277 135, 273 125" stroke="${c}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.6" />
      <line x1="180" y1="275" x2="320" y2="275" stroke="${c}" stroke-width="6" stroke-linecap="round" />
    </g>
  `,
  restaurant: (c) => `
    <!-- Minimal Fork and Knife -->
    <g transform="translate(0, -10)">
      <!-- Circle Frame background -->
      <circle cx="250" cy="205" r="70" stroke="${c}" stroke-width="2" fill="none" opacity="0.25" stroke-dasharray="4 4" />
      <!-- Fork -->
      <g transform="translate(230, 205) rotate(-15)">
        <path d="M-8,-55 L-8,-30 C-8,-15, 8,-15, 8,-30 L 8,-55" stroke="${c}" stroke-width="4.5" stroke-linecap="round" fill="none" />
        <line x1="-3" y1="-55" x2="-3" y2="-32" stroke="${c}" stroke-width="3" />
        <line x1="3" y1="-55" x2="3" y2="-32" stroke="${c}" stroke-width="3" />
        <line x1="0" y1="-18" x2="0" y2="45" stroke="${c}" stroke-width="5" stroke-linecap="round" />
      </g>
      <!-- Knife -->
      <g transform="translate(270, 205) rotate(15)">
        <path d="M-4,-55 C4,-55, 6,-35, 6,-15 L-4,-15 Z" fill="${c}" />
        <line x1="0" y1="-15" x2="0" y2="45" stroke="${c}" stroke-width="5" stroke-linecap="round" />
      </g>
    </g>
  `,
  fashion: (c) => `
    <!-- Premium Hanger Monogram -->
    <g transform="translate(0, -5)">
      <path d="M250 140 C265 140, 265 165, 250 165 C235 165, 235 180, 250 195 L310 240 C320 247, 315 255, 305 255 L195 255 C185 255, 180 247, 190 240 Z" stroke="${c}" stroke-width="4.5" stroke-linejoin="round" fill="none" />
      <circle cx="250" cy="225" r="10" fill="${c}" opacity="0.2" />
      <line x1="250" y1="195" x2="250" y2="255" stroke="${c}" stroke-width="3" />
    </g>
  `,
  bolt: (c) => `
    <!-- Minimalist Lightning Bolt -->
    <path d="M270 110 L180 220 L240 220 L210 320 L320 190 L260 190 Z" fill="${c}" />
    <path d="M270 110 L180 220 L240 220 L230 250 L285 190 L260 190 Z" fill="#ffffff" opacity="0.2" />
  `,
  mountain: (c) => `
    <!-- Geometric Peaks -->
    <g transform="translate(0, -10)">
      <!-- Back Mountain -->
      <polygon points="250,130 330,260 170,260" fill="${c}" opacity="0.5" />
      <!-- Front Mountain -->
      <polygon points="210,165 290,275 130,275" fill="${c}" />
      <!-- Right Mountain -->
      <polygon points="290,185 360,275 220,275" fill="${c}" opacity="0.8" />
      <!-- Sun -->
      <circle cx="310" cy="140" r="18" stroke="${c}" stroke-width="3" fill="none" />
    </g>
  `,
  cloud: (c) => `
    <!-- Minimalist Cloud -->
    <g transform="translate(0, 10)">
      <path d="M190 230 A 25 25 0 0 1 205 185 A 40 40 0 0 1 275 175 A 30 30 0 0 1 310 230 Z" fill="${c}" opacity="0.9" />
      <path d="M190 230 L310 230" stroke="${c}" stroke-width="5" stroke-linecap="round" />
    </g>
  `,
  globe: (c) => `
    <!-- Technical Wireframe Globe -->
    <g transform="translate(0, -10)">
      <circle cx="250" cy="200" r="60" stroke="${c}" stroke-width="4.5" fill="none" />
      <ellipse cx="250" cy="200" rx="60" ry="22" stroke="${c}" stroke-width="2.5" fill="none" />
      <ellipse cx="250" cy="200" rx="22" ry="60" stroke="${c}" stroke-width="2.5" fill="none" />
      <line x1="190" y1="200" x2="310" y2="200" stroke="${c}" stroke-width="2.5" />
      <line x1="250" y1="140" x2="250" y2="260" stroke="${c}" stroke-width="2.5" />
    </g>
  `,
  crown: (c) => `
    <!-- Elegant Crown -->
    <g transform="translate(0, -10)">
      <path d="M170 250 L190 160 L225 210 L250 150 L275 210 L310 160 L330 250 Z" fill="${c}" />
      <circle cx="190" cy="155" r="4.5" fill="${c}" />
      <circle cx="250" cy="145" r="4.5" fill="${c}" />
      <circle cx="310" cy="155" r="4.5" fill="${c}" />
      <rect x="180" y="258" width="140" height="6" rx="3" fill="${c}" opacity="0.8" />
    </g>
  `,
  heart: (c) => `
    <!-- Geometric Heart -->
    <path d="M250 280 C200 230, 160 190, 160 150 C160 110, 200 90, 250 140 C300 90, 340 110, 340 150 C340 190, 300 230, 250 280 Z" fill="${c}" />
    <path d="M250 140 L250 280" stroke="#ffffff" stroke-width="2.5" opacity="0.3" />
  `,
  shield: (c) => `
    <!-- Premium Crest -->
    <g transform="translate(0, -10)">
      <path d="M190 140 L310 140 L310 200 C310 260, 250 290, 250 290 C250 290, 190 260, 190 200 Z" stroke="${c}" stroke-width="4.5" stroke-linejoin="round" fill="none" />
      <path d="M250 140 L250 288" stroke="${c}" stroke-width="2" opacity="0.5" />
      <polygon points="250,165 275,190 250,215 225,190" fill="${c}" />
    </g>
  `,
  star: (c) => `
    <!-- Minimalist 4-Point Star -->
    <path d="M250 120 Q250 200, 170 200 Q250 200, 250 280 Q250 200, 330 200 Q250 200, 250 120 Z" fill="${c}" />
    <circle cx="250" cy="200" r="6" fill="#ffffff" />
  `,
  abstract: (c) => `
    <!-- Geometric Triquetra / Abstract Intersecting Rings -->
    <g transform="translate(0, -10)">
      <circle cx="230" cy="185" r="45" stroke="${c}" stroke-width="4.5" fill="none" opacity="0.8" />
      <circle cx="270" cy="185" r="45" stroke="${c}" stroke-width="4.5" fill="none" opacity="0.85" />
      <circle cx="250" cy="225" r="45" stroke="${c}" stroke-width="4.5" fill="none" />
      <circle cx="250" cy="198" r="8" fill="${c}" />
    </g>
  `
};

// Autocomplete tags helper to map input preference to existing templates
export function findBestIconTemplate(preference: string, logoBrief?: string): string {
  const pref = ((preference || '') + ' ' + (logoBrief || '')).toLowerCase().trim();
  if (!pref) return 'abstract';

  // Direct matches
  if (ICONS[pref]) return pref;

  // Semantic matches (including Indonesian translation keywords)
  const keywordMappings: Record<string, string[]> = {
    leaf: ['plant', 'nature', 'green', 'tree', 'eco', 'organic', 'farm', 'sprout', 'garden', 'daun'],
    rocket: ['space', 'launch', 'speed', 'tech', 'future', 'fast', 'starship', 'galaxy', 'orbit', 'roket'],
    wolf: ['fox', 'animal', 'dog', 'pack', 'wild', 'hunter', 'alpha', 'beast', 'serigala'],
    book: ['learn', 'education', 'study', 'school', 'read', 'library', 'write', 'knowledge', 'mind', 'buku'],
    coffee: ['cup', 'drink', 'cafe', 'tea', 'brew', 'mug', 'morning', 'caffeine', 'kopi'],
    restaurant: ['food', 'fork', 'spoon', 'chef', 'dine', 'cook', 'kitchen', 'eat', 'plate', 'bistro', 'makanan', 'sendok', 'garpu'],
    fashion: ['wear', 'clothes', 'style', 'hanger', 'boutique', 'apparel', 'tailor', 'chic', 'trend', 'baju', 'pakaian'],
    bolt: ['energy', 'power', 'flash', 'lightning', 'charge', 'electricity', 'voltage', 'spark', 'petir', 'kilat'],
    mountain: ['peak', 'summit', 'climb', 'hill', 'alpine', 'adventure', 'outdoor', 'stone', 'range', 'gunung'],
    cloud: ['sky', 'weather', 'mist', 'fog', 'vapor', 'database', 'host', 'saas', 'awan'],
    globe: ['world', 'earth', 'network', 'connect', 'global', 'map', 'international', 'web', 'dunia'],
    crown: ['king', 'queen', 'royal', 'luxury', 'gold', 'monarch', 'jewel', 'palace', 'vip', 'mahkota'],
    heart: ['love', 'care', 'health', 'pulse', 'charity', 'medical', 'cardio', 'donor', 'cinta', 'hati'],
    shield: ['secure', 'guard', 'protect', 'safety', 'armor', 'defense', 'badge', 'trust', 'perisai', 'tameng'],
    star: ['rank', 'top', 'rating', 'classic', 'sparkle', 'bright', 'award', 'goldstar', 'bintang']
  };

  for (const [key, aliases] of Object.entries(keywordMappings)) {
    if (aliases.some(alias => pref.includes(alias) || alias.includes(pref))) {
      return key;
    }
  }

  return 'abstract'; // Default fallback
}

// Generate stylized single/double character lettermark
function generateLettermarkIcon(name: string, color: string): string {
  const cleanName = name.replace(/[^a-zA-Z0-9]/g, '');
  const letters = cleanName.substring(0, Math.min(2, cleanName.length)).toUpperCase() || 'B';
  const isDouble = letters.length === 2;
  
  return `
    <!-- Monogram Circle Container -->
    <circle cx="250" cy="200" r="65" stroke="${color}" stroke-width="4.5" fill="none" />
    <circle cx="250" cy="200" r="55" fill="${color}" opacity="0.08" />
    <!-- Stylized Initials -->
    <text 
      x="250" 
      y="218" 
      font-family="'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif" 
      font-size="${isDouble ? '60px' : '75px'}" 
      font-weight="800" 
      letter-spacing="${isDouble ? '-2px' : '0px'}"
      fill="${color}" 
      text-anchor="middle"
    >${letters}</text>
    <!-- Geometric Accents -->
    <line x1="225" y1="135" x2="275" y2="135" stroke="${color}" stroke-width="2.5" stroke-linecap="round" opacity="0.3" />
    <line x1="225" y1="265" x2="275" y2="265" stroke="${color}" stroke-width="2.5" stroke-linecap="round" opacity="0.3" />
  `;
}

// Format the brand name layout in clean typography styles
function renderBrandTypography(name: string, color: string, style: string, category: string, yPos: number): string {
  const isUppercase = style === 'lettermark' || style === 'wordmark' || style === 'abstract';
  const displayName = isUppercase ? name.toUpperCase() : name;
  
  // Custom font spacing & size based on style selection
  let tracking = '4px';
  let weight = '600';
  let fontSize = '28px';
  
  if (style === 'wordmark') {
    tracking = '8px';
    weight = '700';
    fontSize = '34px';
  } else if (style === 'emblem') {
    tracking = '3px';
    weight = '500';
    fontSize = '24px';
  }

  // Draw optional visual accent dot at the end
  const nameWidthEstimate = displayName.length * 15;
  const dotX = 250 + (nameWidthEstimate / 2) + 6;

  const subtext = category.toUpperCase();

  return `
    <text 
      x="250" 
      y="${yPos}" 
      font-family="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" 
      font-size="${fontSize}" 
      font-weight="${weight}" 
      letter-spacing="${tracking}" 
      fill="#09090b" 
      text-anchor="middle"
    >
      ${displayName}
    </text>
    
    ${style === 'wordmark' ? `<circle cx="${dotX}" cy="${yPos - 6}" r="4.5" fill="${color}" />` : ''}

    <!-- Minimal Category Subtitle -->
    ${style !== 'emblem' && category ? `
      <text 
        x="250" 
        y="${yPos + 22}" 
        font-family="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" 
        font-size="11px" 
        font-weight="500" 
        letter-spacing="5px" 
        fill="#71717a" 
        text-anchor="middle"
        opacity="0.8"
      >${subtext}</text>
    ` : ''}
  `;
}

/**
 * Builds a clean, minimalist SVG string
 */
export function generateLogoSVG(config: LogoConfig): string {
  const { businessName, category, style, color, iconPreference } = config;
  
  let content = '';

  // Get matching icon path
  const matchedIconKey = findBestIconTemplate(iconPreference, config.logoBrief);
  const renderIcon = ICONS[matchedIconKey] || ICONS.abstract;

  switch (style) {
    case 'lettermark':
      content = `
        ${generateLettermarkIcon(businessName, color)}
        ${renderBrandTypography(businessName, color, style, category, 340)}
      `;
      break;

    case 'wordmark':
      // Wordmarks rely strictly on typography and maybe a clean simple background accent shape
      content = `
        <!-- Custom clean typographic backing -->
        <path d="M150 200 L350 200" stroke="${color}" stroke-width="1.5" stroke-linecap="round" opacity="0.15" />
        <circle cx="250" cy="200" r="5" fill="${color}" opacity="0.3" />
        ${renderBrandTypography(businessName, color, style, category, 212)}
      `;
      break;

    case 'combination':
      // Icon left, name right
      content = `
        <!-- Combined layout (Icon shifted left, Typography shifted right) -->
        <g transform="translate(-75, 0)">
          <g transform="translate(45, 0) scale(0.75)">
            ${renderIcon(color)}
          </g>
        </g>
        <g transform="translate(70, 0)">
          <!-- Left aligned text simulated in centered viewBox -->
          <text 
            x="220" 
            y="205" 
            font-family="'Plus Jakarta Sans', 'Inter', sans-serif" 
            font-size="30px" 
            font-weight="700" 
            letter-spacing="3px" 
            fill="#09090b" 
            text-anchor="start"
          >${businessName}</text>
          <text 
            x="220" 
            y="225" 
            font-family="'Plus Jakarta Sans', 'Inter', sans-serif" 
            font-size="11px" 
            font-weight="500" 
            letter-spacing="4px" 
            fill="#71717a" 
            text-anchor="start"
          >${category.toUpperCase()}</text>
        </g>
      `;
      break;

    case 'abstract':
      // Abstract Icon above name
      content = `
        <g transform="translate(0, -35) scale(0.95)">
          ${ICONS.abstract(color)}
        </g>
        ${renderBrandTypography(businessName, color, style, category, 335)}
      `;
      break;

    case 'pictorial':
      // Selected matched icon above name
      content = `
        <g transform="translate(0, -35) scale(0.95)">
          ${renderIcon(color)}
        </g>
        ${renderBrandTypography(businessName, color, style, category, 335)}
      `;
      break;

    case 'emblem':
      // Badge frame with text wrapped inside or underneath
      content = `
        <!-- Outer Emblem Ring -->
        <circle cx="250" cy="200" r="110" stroke="${color}" stroke-width="2" fill="none" opacity="0.3" />
        <circle cx="250" cy="200" r="102" stroke="${color}" stroke-width="4.5" fill="none" />
        
        <!-- Inner graphics -->
        <g transform="translate(0, -25) scale(0.7)">
          ${renderIcon(color)}
        </g>

        <!-- Centered Label Plate -->
        <rect x="140" y="250" width="220" height="38" rx="8" fill="#ffffff" stroke="${color}" stroke-width="2.5" />
        <text 
          x="250" 
          y="275" 
          font-family="'Plus Jakarta Sans', 'Inter', sans-serif" 
          font-size="16px" 
          font-weight="700" 
          letter-spacing="4px" 
          fill="#09090b" 
          text-anchor="middle"
        >${businessName.toUpperCase()}</text>
      `;
      break;

    default:
      content = `
        <g transform="translate(0, -35)">
          ${renderIcon(color)}
        </g>
        ${renderBrandTypography(businessName, color, style, category, 340)}
      `;
  }

  // Combine into fully compliant, scalable SVG document
  return `<?xml version="1.0" encoding="utf-8"?>
<svg version="1.1" viewBox="0 0 500 500" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Premium Linear Gradients -->
    <linearGradient id="primary-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color}" />
      <stop offset="100%" stop-color="#09090b" />
    </linearGradient>
    <filter id="soft-shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.04" />
    </filter>
  </defs>
  
  <!-- Outer Wrapper with subtle border for context -->
  <g filter="url(#soft-shadow)">
    ${content}
  </g>
</svg>`;
}

export function getColorNameFromHex(hex: string): string {
  const h = hex.toLowerCase().trim();
  
  if (h === '#09090b') return 'black';
  if (h === '#2563eb') return 'blue';
  if (h === '#10b981') return 'green';
  if (h === '#f59e0b') return 'orange';
  if (h === '#8b5cf6') return 'purple';
  if (h === '#ec4899') return 'pink';

  try {
    const cleanHex = h.replace('#', '');
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    if (r < 40 && g < 40 && b < 40) return 'black';
    if (r > 220 && g > 220 && b > 220) return 'white';
    
    // Check simple custom color ranges
    if (r > 200 && g > 170 && b < 100) return 'yellow';
    if (r > 200 && g > 90 && b < 100) return 'orange';
    if (r > 200 && g < 100 && b < 100) return 'red';
    if (r > 180 && g < 100 && b > 180) return 'pink';
    if (r < 120 && g > 150 && b < 120) return 'green';
    if (r < 100 && g < 150 && b > 180) return 'blue';
    if (r > 120 && g < 80 && b > 150) return 'purple';
    
    if (r > g && r > b) return 'red';
    if (g > r && g > b) return 'green';
    if (b > r && b > g) return 'blue';
  } catch (e) {
    // Ignore error and fallback
  }

  return 'orange';
}

/**
 * Generates prompt preview string to simulate AI activity
 */
export function generatePromptPreview(config: LogoConfig): string {
  const { color, iconPreference, logoBrief } = config;
  
  let promptElements = '';
  
  if (logoBrief) {
    let translated = logoBrief
      .replace(/daun/gi, 'leaf')
      .replace(/kopi|coffee/gi, 'coffee cup')
      .replace(/bintang/gi, 'star')
      .replace(/roket/gi, 'rocket')
      .replace(/serigala/gi, 'wolf')
      .replace(/buku/gi, 'book')
      .replace(/makanan|restoran/gi, 'food')
      .replace(/baju|pakaian/gi, 'fashion hanger')
      .replace(/petir|kilat/gi, 'lightning')
      .replace(/gunung/gi, 'mountain')
      .replace(/awan/gi, 'cloud')
      .replace(/dunia|bumi/gi, 'globe')
      .replace(/mahkota/gi, 'crown')
      .replace(/hati/gi, 'heart')
      .replace(/perisai|tameng/gi, 'shield')
      .replace(/burung/gi, 'bird')
      .replace(/bersayap/gi, 'winged')
      .replace(/sayap/gi, 'wing')
      .replace(/bunga/gi, 'flower')
      .replace(/pohon/gi, 'tree')
      .replace(/kue lapis/gi, 'layered cake')
      .replace(/kue ulang tahun/gi, 'birthday cake')
      .replace(/sepotong|potong/gi, 'a slice of')
      .replace(/kue/gi, 'cake')
      .replace(/roti/gi, 'bread')
      .replace(/donat/gi, 'donut')
      .replace(/ceri/gi, 'cherry')
      .replace(/ayam/gi, 'chicken')
      .replace(/ikan/gi, 'fish')
      .replace(/susu/gi, 'milk')
      .replace(/madu/gi, 'honey')
      .replace(/teh/gi, 'tea')
      .replace(/pisang/gi, 'banana')
      .replace(/jeruk/gi, 'orange')
      .replace(/apel/gi, 'apple')
      .replace(/padi/gi, 'rice paddy')
      .replace(/cangkir|gelas/gi, 'cup')
      .replace(/toko|warung/gi, 'shop')
      .replace(/rumah/gi, 'house')
      .replace(/kucing/gi, 'cat')
      .replace(/anjing/gi, 'dog')
      .replace(/kambing/gi, 'goat')
      .replace(/sapi/gi, 'cow')
      .replace(/tas/gi, 'bag')
      .replace(/sepatu/gi, 'shoes')
      .replace(/gunting/gi, 'scissors')
      .replace(/sisir/gi, 'comb')
      .replace(/jarum/gi, 'needle')
      .replace(/benang/gi, 'thread')
      .replace(/sambal|cabe|cabai/gi, 'chili pepper')
      .replace(/bakso|pentol/gi, 'meatball')
      .replace(/keripik|kripik/gi, 'chip')
      .replace(/lele/gi, 'catfish')
      .replace(/bebek/gi, 'duck')
      .replace(/hijab|kerudung/gi, 'hijab')
      .replace(/jus/gi, 'juice')
      .replace(/bawang/gi, 'garlic')
      .replace(/sate/gi, 'satay')
      .replace(/di\s+atasnya|di\s+atas/gi, 'on top')
      .replace(/di\s+bawahnya|di\s+bawah/gi, 'on the bottom')
      .replace(/di\s+sampingnya|di\s+samping/gi, 'on the side')
      .replace(/di\s+dalamnya|di\s+dalam/gi, 'inside')
      .replace(/dan/gi, 'and')
      .replace(/dengan/gi, 'with')
      .replace(/(yang\s+tengah[- ]tengahnya\s+ada|di\s+tengahnya\s+ada|yang\s+di\s+tengahnya\s+ada)/gi, 'with a')
      .replace(/di\s+tengah/gi, 'in the center')
      .replace(/berberntuk|berbentuk/gi, 'shaped')
      .replace(/bentuk/gi, 'shape')
      .replace(/([a-zA-Z]+)\s+kecil/gi, 'small $1')
      .replace(/([a-zA-Z]+)\s+besar/gi, 'large $1')
      .replace(/kecil/gi, 'small')
      .replace(/besar/gi, 'large')
      .replace(/yang/gi, 'with');

    let formatted = translated.trim();
    
    // Semantic Visual Expansion (maps abstract terms to concrete visual descriptions for Stable Diffusion)
    formatted = formatted
      .replace(/\bserum bottle\b/gi, 'cosmetic dropper bottle')
      .replace(/\bserum bottles\b/gi, 'cosmetic dropper bottle')
      .replace(/\bbottle of serum\b/gi, 'cosmetic dropper bottle')
      .replace(/\bbottle serum\b/gi, 'cosmetic dropper bottle')
      .replace(/\bperfume bottle\b/gi, 'perfume bottle with spray nozzle')
      .replace(/\bpot of cream\b/gi, 'cosmetic cream jar')
      .replace(/\bskincare\b/gi, 'cosmetic dropper bottle and cream jar')
      .replace(/\bcosmetic\b/gi, 'cosmetic dropper bottle')
      .replace(/\btea\b/gi, 'tea cup with tea leaves')
      .replace(/\bhoney\b/gi, 'honey jar with honeycomb')
      .replace(/\bmedicine bottle\b/gi, 'medicine vial bottle')
      .replace(/\bjamu\b/gi, 'traditional herbal medicine bottle')
      .replace(/\bherbal\b/gi, 'herbal dropper bottle and leaves');
    
    // Ensure we don't duplicate 'a' or 'an' prefix
    if (/^(a|an|the)\s+/i.test(formatted)) {
      promptElements = formatted;
    } else {
      promptElements = `a ${formatted}`;
    }
  } else if (iconPreference) {
    promptElements = `a ${iconPreference}`;
  } else {
    promptElements = 'an abstract geometric shape';
  }
    
  const colorName = getColorNameFromHex(color);
  const cleanElements = promptElements.replace(/^(a|an)\s+/i, '');
  if (colorName === 'black') {
    return `(minimalist vector logo:1.3) of a ${cleanElements}, solid black flat 2d silhouette, monochrome, clean sharp contours, simple geometric shape, branding design mark, isolated on a pure white background, high contrast, no gradients, no shadows, no 3d`;
  }
  return `(minimalist vector logo:1.3) of a ${cleanElements}, solid flat 2d ${colorName} color, clean sharp contours, simple geometric shape, branding design mark, isolated on a pure white background, high contrast, no gradients, no shadows, no 3d`;
}

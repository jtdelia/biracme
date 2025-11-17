# AGENTS.md

## Build/Run Commands
- **Local development**: Open `index.html` directly in browser (excluding Firefox) or run `python -m webbrowser index.html`
- **TypeScript development**: `npm run build:bundle` then open `index-ts.html`
- **Local server**: `python -m http.server 8080` then visit `http://localhost:8080`
- **Docker**: `docker-compose up -d` (serves on port 8080)
- **Docker build**: `docker build -t birme-sd-variant .`

## Code Style Guidelines

### TypeScript
- Source files in `src/` directory
- Build output to `dist/` directory
- `src/bundle.ts` - Combined single-file TypeScript implementation
- Build command: `npm run build:bundle`
- Key classes: BFile, BConfig, Birme (must match original JS API)
- Use ES6+ features and strict type checking where possible
- Global instances: `birme`, `config` (exposed on window object)

### JavaScript
- Use ES6 classes for main components (BFile, BConfig, Birme)
- jQuery for DOM manipulation (already included)
- CamelCase for variables and functions
- Use `const`/`let` instead of `var`
- Error handling with try/catch for image processing
- Follow existing naming: `birme`, `config` global instances

### CSS
- Bootstrap 4.6 utility classes preferred
- Custom CSS in `styles.css` for app-specific styles
- Font-face declarations in `meddon.css`
- Use CSS variables for colors (Bootstrap pattern)

### File Organization
- `js/` - JavaScript modules
- `css/` - Stylesheets
- `static/` - Assets (fonts, images)
- Root level - HTML entry point

### Browser Compatibility
- Firefox NOT supported (imageSmoothingQuality API)
- Modern browsers with Canvas API support required
- Test in Chrome/Safari/Edge

### Image Processing
- Support formats: JPG, PNG, WebP
- Quality presets: low, medium, high, hermite, disabled
- Canvas 2D context for image manipulation
- Hermite library for high-quality downscaling
- Preview displays full image with mask overlay (NOT cropped image)
- Mask pattern: `static/images/stripes-light.png` shows crop area
- Focal point determines crop position (fx, fy values 0-1)

## Key Implementation Details

### Preview System
- `preview_one()` draws a striped mask overlay on canvas
- Clear rectangle shows the area that will be kept after cropping
- Does NOT draw the cropped image directly (would cause distortion)
- Mask dimensions match image holder dimensions
- Border overlay optional based on config settings

### Focal Point System
- BFile stores `fx`, `fy` (0-1 range) for focal coordinates
- `focal_x` and `focal_y` getters handle auto_focal vs manual mode
- Config stores focal values as percentage (0-100)
- Getters convert config percentage to decimal for calculations
- Custom focal points set via `is_custom_focal` flag

### Masonry Layout
- Initialize once in Birme constructor
- Call `masonry.appended(domTile)` when adding new tiles
- Call `masonry.layout()` to refresh layout
- Never create new Masonry instances after initialization

### TypeScript Compatibility
- BFile must implement `focal_x` and `focal_y` getters (not just properties)
- Birme must have `mask_pattern: HTMLImageElement` property
- All methods called from HTML inline handlers must be exposed globally
- Window object extensions for global `birme`, `config` instances
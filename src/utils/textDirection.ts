export class TextDirectionUtils {
  // Detect text direction based on content
  static detectDirection(text: string): 'ltr' | 'rtl' {
    if (!text || text.trim().length === 0) return 'ltr';

    // Arabic and Hebrew character ranges
    const rtlRegex = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    const ltrRegex = /[A-Za-z]/;

    const rtlMatches = text.match(rtlRegex);
    const ltrMatches = text.match(ltrRegex);

    const rtlCount = rtlMatches ? rtlMatches.length : 0;
    const ltrCount = ltrMatches ? ltrMatches.length : 0;

    // If there's a significant difference, use the dominant direction
    if (rtlCount > ltrCount * 1.5) return 'rtl';
    if (ltrCount > rtlCount * 1.5) return 'ltr';

    // For mixed content or equal amounts, check the first strong directional character
    const firstStrongChar = text.match(/[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]|[A-Za-z]/);
    if (firstStrongChar) {
      return rtlRegex.test(firstStrongChar[0]) ? 'rtl' : 'ltr';
    }

    return 'ltr'; // Default fallback
  }

  // Get appropriate font family based on direction
  static getFontFamily(direction: 'ltr' | 'rtl' | 'auto', text?: string): string {
    if (direction === 'auto' && text) {
      direction = this.detectDirection(text);
    }

    return direction === 'rtl' 
      ? "'Tajawal', 'Cairo', sans-serif"
      : "inherit";
  }

  // Get text alignment based on direction
  static getTextAlign(direction: 'ltr' | 'rtl' | 'auto', text?: string): 'left' | 'right' | 'start' {
    if (direction === 'auto') {
      return 'start'; // Let the browser decide based on content
    }

    return direction === 'rtl' ? 'right' : 'left';
  }

  // Apply direction to an element
  static applyDirection(element: HTMLElement, direction: 'ltr' | 'rtl' | 'auto', text?: string) {
    if (direction === 'auto') {
      element.dir = 'auto';
      element.style.textAlign = 'start';
      element.style.fontFamily = "'Tajawal', 'Cairo', sans-serif, inherit";
    } else {
      element.dir = direction;
      element.style.textAlign = this.getTextAlign(direction);
      element.style.fontFamily = this.getFontFamily(direction);
    }
  }

  // Check if text contains RTL characters
  static hasRtlCharacters(text: string): boolean {
    const rtlRegex = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
    return rtlRegex.test(text);
  }

  // Check if text contains LTR characters
  static hasLtrCharacters(text: string): boolean {
    const ltrRegex = /[A-Za-z]/;
    return ltrRegex.test(text);
  }

  // Get direction for a specific line of text
  static getLineDirection(line: string): 'ltr' | 'rtl' {
    return this.detectDirection(line);
  }

  // Split text into directional segments
  static splitByDirection(text: string): Array<{ text: string; direction: 'ltr' | 'rtl' }> {
    const segments: Array<{ text: string; direction: 'ltr' | 'rtl' }> = [];
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.trim()) {
        segments.push({
          text: line,
          direction: this.detectDirection(line)
        });
      } else {
        segments.push({
          text: line,
          direction: 'ltr' // Empty lines default to LTR
        });
      }
    }

    return segments;
  }

  // Format text with proper direction markers
  static formatWithDirection(text: string): string {
    const lines = text.split('\n');
    return lines.map(line => {
      if (!line.trim()) return line;
      
      const direction = this.detectDirection(line);
      const marker = direction === 'rtl' ? '\u202B' : '\u202A'; // RLE or LRE
      const pop = '\u202C'; // PDF (Pop Directional Formatting)
      
      return `${marker}${line}${pop}`;
    }).join('\n');
  }
}
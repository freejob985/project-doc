import { toast } from 'react-toastify';

export class ClipboardUtils {
  // Handle image paste from clipboard
  static async handleImagePaste(clipboardData: DataTransfer): Promise<string | null> {
    const items = Array.from(clipboardData.items);
    const imageItem = items.find(item => item.type.startsWith('image/'));
    
    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        return await this.convertImageToBase64(file);
      }
    }
    
    return null;
  }

  // Convert image file to base64
  static async convertImageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        resolve(result);
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }

  // Handle HTML content paste and convert to markdown
  static async handleHtmlPaste(clipboardData: DataTransfer): Promise<string | null> {
    const items = Array.from(clipboardData.items);
    const htmlItem = items.find(item => item.type === 'text/html');
    
    if (htmlItem) {
      const html = await new Promise<string>((resolve) => {
        htmlItem.getAsString(resolve);
      });
      
      return this.convertHtmlToMarkdown(html);
    }
    
    return null;
  }

  // Convert HTML to Markdown
  static convertHtmlToMarkdown(html: string): string {
    // Create a temporary div to parse HTML safely
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    let markdown = html;

    // Convert common HTML elements to Markdown
    markdown = markdown
      // Headers
      .replace(/<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi, (match, level, content) => {
        const hashes = '#'.repeat(parseInt(level));
        return `\n${hashes} ${content.trim()}\n`;
      })
      
      // Text formatting
      .replace(/<(strong|b)[^>]*>(.*?)<\/(strong|b)>/gi, '**$2**')
      .replace(/<(em|i)[^>]*>(.*?)<\/(em|i)>/gi, '*$2*')
      .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
      
      // Links
      .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
      
      // Images
      .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)')
      .replace(/<img[^>]*alt="([^"]*)"[^>]*src="([^"]*)"[^>]*>/gi, '![$1]($2)')
      .replace(/<img[^>]*src="([^"]*)"[^>]*>/gi, '![]($1)')
      
      // Lists
      .replace(/<ul[^>]*>(.*?)<\/ul>/gis, (match, content) => {
        return '\n' + content.replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n') + '\n';
      })
      .replace(/<ol[^>]*>(.*?)<\/ol>/gis, (match, content) => {
        let counter = 1;
        return '\n' + content.replace(/<li[^>]*>(.*?)<\/li>/gi, () => `${counter++}. $1\n`) + '\n';
      })
      
      // Blockquotes
      .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, (match, content) => {
        return '\n> ' + content.replace(/<[^>]*>/g, '').trim() + '\n';
      })
      
      // Code blocks
      .replace(/<pre[^>]*><code[^>]*class="language-(\w+)"[^>]*>(.*?)<\/code><\/pre>/gis, '```$1\n$2\n```\n')
      .replace(/<pre[^>]*><code[^>]*>(.*?)<\/code><\/pre>/gis, '```\n$1\n```\n')
      .replace(/<pre[^>]*>(.*?)<\/pre>/gis, '```\n$1\n```\n')
      
      // Tables
      .replace(/<table[^>]*>(.*?)<\/table>/gis, (match, content) => {
        const rows = content.match(/<tr[^>]*>(.*?)<\/tr>/gi) || [];
        let tableMarkdown = '\n';
        
        rows.forEach((row, index) => {
          const cells = row.match(/<t[hd][^>]*>(.*?)<\/t[hd]>/gi) || [];
          const cellContents = cells.map(cell => 
            cell.replace(/<t[hd][^>]*>(.*?)<\/t[hd]>/gi, '$1').replace(/<[^>]*>/g, '').trim()
          );
          
          tableMarkdown += '| ' + cellContents.join(' | ') + ' |\n';
          
          // Add separator after header row
          if (index === 0) {
            tableMarkdown += '|' + cellContents.map(() => '---').join('|') + '|\n';
          }
        });
        
        return tableMarkdown + '\n';
      })
      
      // Paragraphs
      .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
      
      // Line breaks
      .replace(/<br[^>]*>/gi, '\n')
      
      // Divs (treat as paragraphs)
      .replace(/<div[^>]*>(.*?)<\/div>/gi, '$1\n\n')
      
      // Remove remaining HTML tags
      .replace(/<[^>]*>/g, '')
      
      // Clean up HTML entities
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      
      // Clean up extra whitespace
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      .replace(/^\s+|\s+$/g, '')
      .trim();

    return markdown;
  }

  // Handle rich text paste from various sources
  static async handleRichTextPaste(event: ClipboardEvent): Promise<{
    type: 'image' | 'html' | 'text' | null;
    content: string;
  }> {
    const clipboardData = event.clipboardData;
    if (!clipboardData) return { type: null, content: '' };

    // Check for images first (highest priority)
    const imageContent = await this.handleImagePaste(clipboardData);
    if (imageContent) {
      return { type: 'image', content: `![Pasted Image](${imageContent})` };
    }

    // Check for HTML content
    const htmlContent = await this.handleHtmlPaste(clipboardData);
    if (htmlContent && htmlContent.trim() !== '') {
      return { type: 'html', content: htmlContent };
    }

    // Fallback to plain text
    const textContent = clipboardData.getData('text/plain');
    if (textContent) {
      return { type: 'text', content: textContent };
    }

    return { type: null, content: '' };
  }

  // Copy text to clipboard
  static async copyToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      // Fallback for older browsers
      try {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const result = document.execCommand('copy');
        document.body.removeChild(textArea);
        return result;
      } catch (fallbackError) {
        console.error('Failed to copy to clipboard:', fallbackError);
        return false;
      }
    }
  }

  // Show paste notification
  static showPasteNotification(type: 'image' | 'html' | 'text') {
    const messages = {
      image: 'تم لصق الصورة بنجاح! 🖼️',
      html: 'تم لصق المحتوى مع التنسيق! 📝',
      text: 'تم لصق النص! 📄'
    };

    toast.success(messages[type], {
      position: 'bottom-right',
      autoClose: 2000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  }
}
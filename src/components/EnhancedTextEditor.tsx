import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Bold, 
  Italic, 
  Code, 
  List, 
  ListOrdered, 
  Quote, 
  Heading1, 
  Heading2, 
  Heading3,
  Maximize2, 
  Minimize2,
  Save,
  Link,
  AlignRight,
  AlignLeft,
  Type,
  Zap
} from 'lucide-react';
import { toast } from 'react-toastify';

interface EnhancedTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSave?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export const EnhancedTextEditor: React.FC<EnhancedTextEditorProps> = ({
  value,
  onChange,
  onSave,
  placeholder = "ابدأ الكتابة هنا...",
  autoFocus = true
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [textDirection, setTextDirection] = useState<'ltr' | 'rtl' | 'auto'>('auto');
  const [fontSize, setFontSize] = useState(14);
  const lineHeight = 1.6;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      // Small delay to ensure the component is fully rendered
      setTimeout(() => {
        textareaRef.current?.focus();
        // Move cursor to end
        const length = value.length;
        textareaRef.current?.setSelectionRange(length, length);
      }, 100);
    }
  }, [autoFocus, value.length]);

  // Auto-detect text direction
  const detectDirection = useCallback((text: string): 'ltr' | 'rtl' => {
    const arabicRegex = /[\u0600-\u06FF\u0750-\u077F]/;
    const englishRegex = /[a-zA-Z]/;
    
    const arabicCount = (text.match(arabicRegex) || []).length;
    const englishCount = (text.match(englishRegex) || []).length;
    
    return arabicCount > englishCount ? 'rtl' : 'ltr';
  }, []);

  // Get current text direction
  const getCurrentDirection = useCallback(() => {
    if (textDirection === 'auto') {
      return detectDirection(value);
    }
    return textDirection;
  }, [textDirection, value, detectDirection]);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Save shortcut
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onSave?.();
      return;
    }

    // Tab handling
    if (e.key === 'Tab') {
      e.preventDefault();
      insertText('  ');
      return;
    }

    // Bold shortcut
    if (e.key === 'b' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formatText('**', '**');
      return;
    }

    // Italic shortcut
    if (e.key === 'i' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formatText('*', '*');
      return;
    }

    // Code shortcut
    if (e.key === '`' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formatText('`', '`');
      return;
    }

    // Fullscreen toggle
    if (e.key === 'F11') {
      e.preventDefault();
      setIsFullscreen(!isFullscreen);
      return;
    }
  }, [onSave, isFullscreen]);

  // Insert text at cursor position
  const insertText = useCallback((text: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newValue = value.substring(0, start) + text + value.substring(end);
    onChange(newValue);

    // Restore focus and cursor position
    requestAnimationFrame(() => {
      textarea.focus();
      const newPos = start + text.length;
      textarea.setSelectionRange(newPos, newPos);
    });
  }, [value, onChange]);

  // Format selected text
  const formatText = useCallback((before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    
    const newValue = value.substring(0, start) + before + selectedText + after + value.substring(end);
    onChange(newValue);

    // Restore focus and cursor position
    requestAnimationFrame(() => {
      textarea.focus();
      if (selectedText) {
        // If text was selected, select the formatted text
        textarea.setSelectionRange(start + before.length, start + before.length + selectedText.length);
      } else {
        // If no text was selected, place cursor between the formatting
        const newPos = start + before.length;
        textarea.setSelectionRange(newPos, newPos);
      }
    });
  }, [value, onChange]);

  // Handle paste events for better formatting
  const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    
    // Check for images first
    const imageItem = items.find(item => item.type.startsWith('image/'));
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (file) {
        // Handle image upload
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          const imageMarkdown = `\n![${file.name}](${base64})\n`;
          insertText(imageMarkdown);
          toast.success('تم إدراج الصورة بنجاح!');
        };
        reader.readAsDataURL(file);
        return;
      }
    }

    // Handle HTML content
    const htmlItem = items.find(item => item.type === 'text/html');
    if (htmlItem) {
      e.preventDefault();
      const html = await new Promise<string>((resolve) => {
        htmlItem.getAsString(resolve);
      });
      
      // Simple HTML to Markdown conversion
      let markdown = html
        .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
        .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
        .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
        .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
        .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
        .replace(/<pre[^>]*>(.*?)<\/pre>/gi, '```\n$1\n```')
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1')
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1')
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1')
        .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
        .replace(/<br[^>]*>/gi, '\n')
        .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .trim();

      if (markdown !== html) {
        insertText(markdown);
        toast.success('تم لصق المحتوى مع التنسيق!');
        return;
      }
    }

    // Let default paste behavior handle plain text
  }, [insertText]);

  // Toolbar button component
  const ToolbarButton: React.FC<{
    onClick: () => void;
    icon: React.ReactNode;
    title: string;
    active?: boolean;
    shortcut?: string;
  }> = ({ onClick, icon, title, active = false, shortcut }) => (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={`${title}${shortcut ? ` (${shortcut})` : ''}`}
      className={`p-2.5 rounded-lg transition-all duration-200 ${
        active 
          ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 shadow-sm' 
          : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:shadow-sm'
      }`}
    >
      {icon}
    </button>
  );

  const currentDirection = getCurrentDirection();

  return (
    <div 
      ref={containerRef}
      className={`flex flex-col h-full bg-white dark:bg-gray-900 ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* Enhanced Toolbar */}
      <div className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {/* Text Formatting */}
          <div className="flex items-center gap-1">
            <ToolbarButton
              onClick={() => formatText('**', '**')}
              icon={<Bold className="w-4 h-4" />}
              title="عريض"
              shortcut="Ctrl+B"
            />
            <ToolbarButton
              onClick={() => formatText('*', '*')}
              icon={<Italic className="w-4 h-4" />}
              title="مائل"
              shortcut="Ctrl+I"
            />
            <ToolbarButton
              onClick={() => formatText('`', '`')}
              icon={<Code className="w-4 h-4" />}
              title="كود"
              shortcut="Ctrl+`"
            />
            
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
            
            <ToolbarButton
              onClick={() => formatText('# ', '')}
              icon={<Heading1 className="w-4 h-4" />}
              title="عنوان رئيسي"
            />
            <ToolbarButton
              onClick={() => formatText('## ', '')}
              icon={<Heading2 className="w-4 h-4" />}
              title="عنوان فرعي"
            />
            <ToolbarButton
              onClick={() => formatText('### ', '')}
              icon={<Heading3 className="w-4 h-4" />}
              title="عنوان صغير"
            />
            
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
            
            <ToolbarButton
              onClick={() => formatText('- ', '')}
              icon={<List className="w-4 h-4" />}
              title="قائمة نقطية"
            />
            <ToolbarButton
              onClick={() => formatText('1. ', '')}
              icon={<ListOrdered className="w-4 h-4" />}
              title="قائمة مرقمة"
            />
            <ToolbarButton
              onClick={() => formatText('> ', '')}
              icon={<Quote className="w-4 h-4" />}
              title="اقتباس"
            />
            
            <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
            
            <ToolbarButton
              onClick={() => formatText('```\n', '\n```')}
              icon={<Code className="w-4 h-4" />}
              title="كتلة كود"
            />
            <ToolbarButton
              onClick={() => formatText('[', '](url)')}
              icon={<Link className="w-4 h-4" />}
              title="رابط"
            />
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Direction Toggle */}
            <div className="flex items-center gap-1 bg-white dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setTextDirection('rtl')}
                className={`p-1.5 rounded text-xs transition-colors ${
                  textDirection === 'rtl' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400'
                }`}
                title="من اليمين لليسار"
              >
                <AlignRight className="w-3 h-3" />
              </button>
              <button
                onClick={() => setTextDirection('auto')}
                className={`p-1.5 rounded text-xs transition-colors ${
                  textDirection === 'auto' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400'
                }`}
                title="تلقائي"
              >
                <Type className="w-3 h-3" />
              </button>
              <button
                onClick={() => setTextDirection('ltr')}
                className={`p-1.5 rounded text-xs transition-colors ${
                  textDirection === 'ltr' ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400'
                }`}
                title="من اليسار لليمين"
              >
                <AlignLeft className="w-3 h-3" />
              </button>
            </div>

            {/* Font Size */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFontSize(Math.max(10, fontSize - 1))}
                className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 text-xs"
                title="تصغير الخط"
              >
                -
              </button>
              <span className="text-xs text-gray-600 dark:text-gray-400 min-w-[2rem] text-center">
                {fontSize}px
              </span>
              <button
                onClick={() => setFontSize(Math.min(24, fontSize + 1))}
                className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 text-xs"
                title="تكبير الخط"
              >
                +
              </button>
            </div>

            <div className="w-px h-6 bg-gray-300 dark:bg-gray-600" />

            {/* Fullscreen */}
            <ToolbarButton
              onClick={() => setIsFullscreen(!isFullscreen)}
              icon={isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              title={isFullscreen ? "إغلاق ملء الشاشة" : "ملء الشاشة"}
              shortcut="F11"
            />

            {/* Save */}
            {onSave && (
              <ToolbarButton
                onClick={onSave}
                icon={<Save className="w-4 h-4" />}
                title="حفظ"
                shortcut="Ctrl+Enter"
              />
            )}
          </div>
        </div>
      </div>

      {/* Enhanced Text Area */}
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          dir={currentDirection}
          className={`w-full h-full resize-none border-none outline-none p-6 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 leading-relaxed transition-all duration-200`}
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight,
            fontFamily: currentDirection === 'rtl' 
              ? '"Noto Sans Arabic", "Cairo", "Amiri", system-ui, sans-serif'
              : '"JetBrains Mono", "Fira Code", "Monaco", "Consolas", monospace'
          }}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
        />

        {/* Character Count */}
        <div className="absolute bottom-4 right-4 text-xs text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-800 px-2 py-1 rounded shadow-sm">
          {value.length.toLocaleString()} حرف
        </div>

        {/* Quick Actions Floating Button */}
        <div className="absolute bottom-4 left-4">
          <button
            onClick={() => {
              const textarea = textareaRef.current;
              if (textarea) {
                textarea.focus();
                const length = value.length;
                textarea.setSelectionRange(length, length);
              }
            }}
            className="w-10 h-10 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
            title="التركيز على المحرر"
          >
            <Zap className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-4 py-2 text-xs text-gray-600 dark:text-gray-400">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span>الاتجاه: {currentDirection === 'rtl' ? 'من اليمين لليسار' : 'من اليسار لليمين'}</span>
            <span>الأسطر: {value.split('\n').length}</span>
            <span>الكلمات: {value.trim() ? value.trim().split(/\s+/).length : 0}</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Ctrl+Enter للحفظ</span>
            <span>F11 لملء الشاشة</span>
          </div>
        </div>
      </div>
    </div>
  );
};
import React, { useState, useRef, useCallback } from 'react';
import { 
  Eye, 
  Edit3, 
  Maximize2, 
  Minimize2,
  Images,
  Split
} from 'lucide-react';
import { toast } from 'react-toastify';
import hljs from 'highlight.js';
import 'highlight.js/styles/atom-one-dark.css';
import { ImageGallery } from './ImageGallery';
import { EnhancedTextEditor } from './EnhancedTextEditor';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSave?: () => void;
  placeholder?: string;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value,
  onChange,
  onSave,
  placeholder = "ابدأ الكتابة هنا..."
}) => {
  const [isPreview, setIsPreview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [splitView, setSplitView] = useState(false);
  const [showImageGallery, setShowImageGallery] = useState(false);
  const [images, setImages] = useState<Array<{id: string, src: string, name: string, timestamp: Date}>>([]);
  const previewRef = useRef<HTMLDivElement>(null);

  // Auto-detect text direction
  const detectDirection = useCallback((text: string): 'ltr' | 'rtl' => {
    const arabicRegex = /[\u0600-\u06FF\u0750-\u077F]/;
    const englishRegex = /[a-zA-Z]/;
    
    const arabicCount = (text.match(arabicRegex) || []).length;
    const englishCount = (text.match(englishRegex) || []).length;
    
    return arabicCount > englishCount ? 'rtl' : 'ltr';
  }, []);

  // Handle image upload
  const handleImageUpload = useCallback(async (file: File) => {
    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        
        // Add to images gallery
        const newImage = {
          id: Math.random().toString(36).substr(2, 9),
          src: base64,
          name: file.name,
          timestamp: new Date()
        };
        setImages(prev => [...prev, newImage]);
        
        // Insert image markdown with reference
        const imageMarkdown = `\n![${file.name}](image:${newImage.id})\n`;
        onChange(value + imageMarkdown);
        
        toast.success('تم إدراج الصورة بنجاح!');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('فشل في رفع الصورة');
    }
  }, [value, onChange]);

  // Handle image insertion from gallery
  const handleInsertImage = useCallback((src: string) => {
    const image = images.find(img => img.src === src);
    if (image) {
      const imageMarkdown = `\n![${image.name}](image:${image.id})\n`;
      onChange(value + imageMarkdown);
      toast.success('تم إدراج الصورة!');
    }
  }, [images, value, onChange]);

  // Handle image deletion from gallery
  const handleDeleteImage = useCallback((id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
    // Remove from content
    const imageRef = `image:${id}`;
    const newContent = value.replace(new RegExp(`!\\[[^\\]]*\\]\\(${imageRef}\\)`, 'g'), '');
    onChange(newContent);
    toast.success('تم حذف الصورة!');
  }, [value, onChange]);

  // Convert markdown to HTML with proper RTL/LTR handling
  const renderMarkdown = useCallback((text: string): string => {

    return text
      // Headers with proper direction
      .replace(/^### (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<h3 class="text-lg font-semibold mb-3 text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-1" dir="${dir}">${content}</h3>`;
      })
      .replace(/^## (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<h2 class="text-xl font-semibold mb-4 text-gray-900 dark:text-white border-b-2 border-blue-500 pb-2" dir="${dir}">${content}</h2>`;
      })
      .replace(/^# (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<h1 class="text-2xl font-bold mb-4 text-gray-900 dark:text-white border-b-2 border-blue-600 pb-2" dir="${dir}">${content}</h1>`;
      })
      
      // Code blocks (always LTR)
      .replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
        const language = lang || 'text';
        const codeId = Math.random().toString(36).substr(2, 9);
        const languageNames: { [key: string]: string } = {
          'js': 'JavaScript', 'javascript': 'JavaScript', 'ts': 'TypeScript', 'typescript': 'TypeScript',
          'py': 'Python', 'python': 'Python', 'java': 'Java', 'cpp': 'C++', 'c': 'C', 'cs': 'C#',
          'php': 'PHP', 'html': 'HTML', 'css': 'CSS', 'scss': 'SCSS', 'json': 'JSON', 'xml': 'XML',
          'sql': 'SQL', 'bash': 'Bash', 'sh': 'Shell', 'jsx': 'React JSX', 'tsx': 'React TSX',
          'vue': 'Vue.js', 'go': 'Go', 'rust': 'Rust', 'swift': 'Swift', 'kotlin': 'Kotlin',
          'dart': 'Dart', 'yaml': 'YAML', 'yml': 'YAML', 'md': 'Markdown', 'markdown': 'Markdown'
        };
        const displayName = languageNames[language.toLowerCase()] || language.toUpperCase();
        
        // Highlight the code
        let highlightedCode = code.trim();
        try {
          if (language && language !== 'text' && language !== 'plain') {
            const result = hljs.highlight(highlightedCode, { language: language.toLowerCase() });
            highlightedCode = result.value;
          } else {
            // Try auto-detection
            const result = hljs.highlightAuto(highlightedCode);
            highlightedCode = result.value;
          }
        } catch (error) {
          console.warn('Highlight.js error:', error);
          // Fallback: escape HTML and wrap in <pre><code>
          highlightedCode = code.trim()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        }
        
        return `
          <div class="code-block mb-6 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 bg-white dark:bg-gray-900">
            <div class="code-header bg-gradient-to-r from-gray-50 via-white to-gray-50 dark:from-gray-800 dark:via-gray-850 dark:to-gray-800 px-4 py-2.5 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
              <div class="flex items-center gap-4">
                <div class="flex items-center gap-2">
                  <div class="w-3 h-3 rounded-full bg-red-500 shadow-sm"></div>
                  <div class="w-3 h-3 rounded-full bg-yellow-500 shadow-sm"></div>
                  <div class="w-3 h-3 rounded-full bg-green-500 shadow-sm"></div>
                </div>
                <div class="h-6 w-px bg-gray-300 dark:bg-gray-600"></div>
                <span class="text-xs font-semibold text-gray-700 dark:text-gray-300 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-700">${displayName}</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-center min-w-[60px]">
                  ${code.trim().split('\n').length} lines
                </div>
                <button onclick="copyCodeToClipboard('${codeId}')" class="copy-btn group relative overflow-hidden bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white p-1.5 rounded-md transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm hover:shadow-md" title="نسخ الكود">
                  <div class="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                  <div class="relative flex items-center justify-center">
                    <svg class="w-3.5 h-3.5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"></path>
                    </svg>
                  </div>
                </button>
              </div>
            </div>
            <div class="code-content-wrapper relative">
              <pre class="code-content bg-gradient-to-br from-gray-900 via-slate-900 to-black text-gray-100 p-4 overflow-x-auto font-mono text-sm leading-relaxed m-0 relative" dir="ltr"><code id="${codeId}" class="language-${language} hljs">${highlightedCode}</code></pre>
            </div>
          </div>
        `;
      })
      
      // Inline code (always LTR)
      .replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-sm font-mono text-red-600 dark:text-red-400" dir="ltr">$1</code>')
      
      // Text formatting with direction detection
      .replace(/\*\*([^*]+)\*\*/g, (match, content) => {
        const dir = detectDirection(content);
        return `<strong class="font-bold" dir="${dir}">${content}</strong>`;
      })
      .replace(/\*([^*]+)\*/g, (match, content) => {
        const dir = detectDirection(content);
        return `<em class="italic" dir="${dir}">${content}</em>`;
      })
      
      // Links
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-600 dark:text-blue-400 hover:underline" target="_blank">$1</a>')
      
      // Images with proper styling and click to view
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
        // Check if it's an image reference
        if (src.startsWith('image:')) {
          const imageId = src.replace('image:', '');
          const image = images.find(img => img.id === imageId);
          if (image) {
            return `<div class="image-container my-6 text-center">
              <img src="${image.src}" alt="${alt || image.name}" 
                   class="max-w-full h-auto rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-105 mx-auto" 
                   onclick="openImageModal('${image.src}', '${alt || image.name}')"
                   title="اضغط لعرض الصورة بحجم كامل" />
              <p class="text-sm text-gray-500 dark:text-gray-400 mt-2 font-medium">${alt || image.name}</p>
            </div>`;
          }
        }
        // Regular image URL
        return `<div class="image-container my-6 text-center">
          <img src="${src}" alt="${alt}" 
               class="max-w-full h-auto rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-105 mx-auto" 
               onclick="openImageModal('${src}', '${alt}')"
               title="اضغط لعرض الصورة بحجم كامل" />
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-2 font-medium">${alt}</p>
        </div>`;
      })
      
      // Lists with direction detection
      .replace(/^- (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<li class="mb-1" dir="${dir}">${content}</li>`;
      })
      .replace(/^\d+\. (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<li class="mb-1" dir="${dir}">${content}</li>`;
      })
      
      // Quotes with direction detection
      .replace(/^> (.+)$/gm, (match, content) => {
        const dir = detectDirection(content);
        return `<blockquote class="border-l-4 border-blue-500 pl-4 py-2 my-4 bg-blue-50 dark:bg-blue-900/20 italic" dir="${dir}">${content}</blockquote>`;
      })
      
      // Horizontal rule
      .replace(/^---$/gm, '<hr class="border-t-2 border-gray-300 dark:border-gray-600 my-6" />')
      
      // Paragraphs with direction detection
      .replace(/\n\n/g, '</p><p class="mb-4 leading-relaxed">')
      .replace(/\n/g, '<br>');
  }, [detectDirection, images]);

  // Initialize highlight.js
  React.useEffect(() => {
    // Configure highlight.js
    hljs.configure({
      languages: ['javascript', 'typescript', 'python', 'java', 'cpp', 'c', 'csharp', 'php', 'html', 'css', 'scss', 'json', 'xml', 'sql', 'bash', 'shell', 'jsx', 'tsx', 'vue', 'go', 'rust', 'swift', 'kotlin', 'dart', 'yaml', 'markdown', 'plaintext', 'text'],
      ignoreUnescapedHTML: true,
      throwUnescapedHTML: false
    });
    
    // Register additional languages if needed
    try {
      // This ensures highlight.js is properly initialized
      hljs.highlightAll();
    } catch (error) {
      console.warn('Highlight.js initialization error:', error);
    }
  }, []);

  // Add global functions for image modal and code copying
  React.useEffect(() => {
    // Image modal function
    (window as any).openImageModal = (src: string, alt: string) => {
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4';
      modal.innerHTML = `
        <div class="relative max-w-full max-h-full">
          <img src="${src}" alt="${alt}" class="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
          <button onclick="this.closest('.fixed').remove()" 
                  class="absolute top-4 right-4 w-10 h-10 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded-full flex items-center justify-center transition-all">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
          <div class="absolute bottom-4 left-4 right-4 text-center">
            <p class="text-white bg-black bg-opacity-50 px-4 py-2 rounded-lg backdrop-blur-sm">${alt}</p>
          </div>
        </div>
      `;
      modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
      };
      document.body.appendChild(modal);
    };

    // Code copy function
    (window as any).copyCodeToClipboard = async (codeId: string) => {
      const codeElement = document.getElementById(codeId);
      if (codeElement) {
        try {
          const textContent = codeElement.textContent || codeElement.innerText || '';
          await navigator.clipboard.writeText(textContent);
          
          const btn = codeElement.closest('.code-block')?.querySelector('.copy-btn');
          if (btn) {
            const originalHTML = btn.innerHTML;
            btn.innerHTML = `
              <div class="relative flex items-center gap-2">
                <svg class="w-4 h-4 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                <span>تم النسخ!</span>
              </div>
            `;
            btn.classList.remove('from-blue-500', 'to-blue-600', 'hover:from-blue-600', 'hover:to-blue-700');
            btn.classList.add('from-green-500', 'to-green-600', 'hover:from-green-600', 'hover:to-green-700');
            setTimeout(() => {
              btn.innerHTML = originalHTML;
              btn.classList.add('from-blue-500', 'to-blue-600', 'hover:from-blue-600', 'hover:to-blue-700');
              btn.classList.remove('from-green-500', 'to-green-600', 'hover:from-green-600', 'hover:to-green-700');
            }, 2000);
          }
          
          toast.success('تم نسخ الكود بنجاح! 📋');
        } catch (err) {
          toast.error('فشل في نسخ الكود');
        }
      }
    };
  }, []);

  // Main render function
  return (
    <div className={`flex flex-col h-full ${isFullscreen ? 'fixed inset-0 z-50 bg-white dark:bg-gray-900' : ''}`}>
      {/* View Toggle Bar */}
      <div className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsPreview(false);
                setSplitView(false);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                !isPreview && !splitView
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <Edit3 className="w-4 h-4 inline mr-2" />
              تحرير
            </button>
            <button
              onClick={() => {
                setIsPreview(false);
                setSplitView(true);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                splitView
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <Split className="w-4 h-4 inline mr-2" />
              مقسم
            </button>
            <button
              onClick={() => {
                setIsPreview(true);
                setSplitView(false);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isPreview && !splitView
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <Eye className="w-4 h-4 inline mr-2" />
              معاينة
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImageGallery(true)}
              className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="معرض الصور"
            >
              <Images className="w-4 h-4 inline mr-2" />
              الصور ({images.length})
            </button>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title={isFullscreen ? "إغلاق ملء الشاشة" : "ملء الشاشة"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor */}
        {(!isPreview || splitView) && (
          <div className={`${splitView ? 'w-1/2 border-r border-gray-200 dark:border-gray-700' : 'w-full'}`}>
            <EnhancedTextEditor
              value={value}
              onChange={onChange}
              onSave={onSave}
              placeholder={placeholder}
              autoFocus={true}
            />
          </div>
        )}

        {/* Preview */}
        {(isPreview || splitView) && (
          <div className={`${splitView ? 'w-1/2' : 'w-full'} bg-white dark:bg-gray-900`}>
            <div 
              ref={previewRef}
              className="h-full overflow-y-auto p-6 prose prose-lg max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: `<div dir="auto">${renderMarkdown(value)}</div>` }}
            />
          </div>
        )}
      </div>

      {/* Image Gallery Modal */}
      {showImageGallery && (
        <ImageGallery
          images={images}
          onClose={() => setShowImageGallery(false)}
          onInsertImage={handleInsertImage}
          onDeleteImage={handleDeleteImage}
        />
      )}
    </div>
  );
};
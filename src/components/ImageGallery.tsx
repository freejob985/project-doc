import React from 'react';
import { X, Download, Trash2, Copy, Calendar, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-toastify';

interface ImageGalleryProps {
  images: Array<{
    id: string;
    src: string;
    name: string;
    timestamp: Date;
  }>;
  onClose: () => void;
  onInsertImage: (src: string) => void;
  onDeleteImage: (id: string) => void;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  onClose,
  onInsertImage,
  onDeleteImage
}) => {
  const handleDownload = (src: string, name: string) => {
    const link = document.createElement('a');
    link.href = src;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('تم تحميل الصورة! 📥');
  };

  const handleCopyImage = async (src: string) => {
    try {
      // Convert base64 to blob
      const response = await fetch(src);
      const blob = await response.blob();
      
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      
      toast.success('تم نسخ الصورة إلى الحافظة! 📋');
    } catch (error) {
      // Fallback: copy the base64 string
      try {
        await navigator.clipboard.writeText(src);
        toast.success('تم نسخ رابط الصورة! 🔗');
      } catch (fallbackError) {
        toast.error('فشل في نسخ الصورة');
      }
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">معرض الصور</h2>
                <p className="text-blue-100">
                  {images.length} {images.length === 1 ? 'صورة' : 'صور'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {images.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-6">
                <ImageIcon className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                لا توجد صور
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                ابدأ بلصق صور أو سكرين شوت في المحرر لتظهر هنا
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-h-[60vh] overflow-y-auto">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="group bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                >
                  {/* Image */}
                  <div className="aspect-video bg-gray-200 dark:bg-gray-700 relative overflow-hidden">
                    <img
                      src={image.src}
                      alt={image.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                    
                    {/* Overlay with actions */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-2">
                        <button
                          onClick={() => onInsertImage(image.src)}
                          className="w-10 h-10 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center justify-center transition-colors"
                          title="إدراج في المحرر"
                        >
                          <Copy className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleCopyImage(image.src)}
                          className="w-10 h-10 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center justify-center transition-colors"
                          title="نسخ الصورة"
                        >
                          <Copy className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDownload(image.src, image.name)}
                          className="w-10 h-10 bg-purple-500 hover:bg-purple-600 text-white rounded-lg flex items-center justify-center transition-colors"
                          title="تحميل"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onDeleteImage(image.id)}
                          className="w-10 h-10 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center justify-center transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate mb-2">
                      {image.name}
                    </h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(image.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {images.length > 0 && (
          <div className="bg-gray-50 dark:bg-gray-800 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
              <span>
                المجموع: {images.length} {images.length === 1 ? 'صورة' : 'صور'}
              </span>
              <span>
                اضغط على الصورة لإدراجها في المحرر
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
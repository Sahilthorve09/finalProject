import React, { useState, useRef, useCallback, useEffect } from 'react';
import { api } from '../../utils/api';

const FileUpload = ({
  accept = "*/*",
  multiple = false,
  maxSize = 10 * 1024 * 1024, // 10MB default
  maxFiles = 5,
  onUpload,
  onError,
  uploadUrl,
  disabled = false,
  className = "",
  children,
  showPreview = true,
  allowedTypes = []
}) => {
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const fileInputRef = useRef(null);

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      files.forEach(file => {
        if (file.preview) {
          URL.revokeObjectURL(file.preview);
        }
      });
    };
  }, [files]);

  const validateFile = useCallback((file) => {
    const errors = [];

    // Check file size
    if (file.size > maxSize) {
      errors.push(`File ${file.name} is too large. Maximum size is ${(maxSize / 1024 / 1024).toFixed(1)}MB`);
    }

    // Check file type if allowedTypes is specified
    if (allowedTypes.length > 0) {
      const fileExtension = file.name.split('.').pop().toLowerCase();
      const mimeType = file.type.toLowerCase();
      
      const isAllowed = allowedTypes.some(type => {
        if (type.startsWith('.')) {
          return fileExtension === type.slice(1);
        }
        return mimeType.includes(type);
      });

      if (!isAllowed) {
        errors.push(`File type ${fileExtension} is not allowed`);
      }
    }

    return errors;
  }, [maxSize, allowedTypes]);

  const handleFiles = useCallback((fileList) => {
    const newFiles = Array.from(fileList);

    if (!multiple && newFiles.length > 1) {
      onError && onError('Only one file is allowed');
      return;
    }

    if (files.length + newFiles.length > maxFiles) {
      onError && onError(`Maximum ${maxFiles} files allowed`);
      return;
    }

    // Validate all files
    const allErrors = [];
    newFiles.forEach(file => {
      const errors = validateFile(file);
      allErrors.push(...errors);
    });

    if (allErrors.length > 0) {
      onError && onError(allErrors.join(', '));
      return;
    }

    // Create file objects with preview URLs for images
    const processedFiles = newFiles.map(file => ({
      file,
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }));

    setFiles(prev => multiple ? [...prev, ...processedFiles] : processedFiles);
  }, [files.length, maxFiles, multiple, validateFile, onError]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging && !disabled) {
      setIsDragging(true);
    }
  }, [isDragging, disabled]);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set dragging to false if we're leaving the drop zone entirely
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      handleFiles(droppedFiles);
    }
  }, [disabled, handleFiles]);

  const handleInputChange = useCallback((e) => {
    const selectedFiles = e.target.files;
    if (selectedFiles.length > 0) {
      handleFiles(selectedFiles);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [handleFiles]);

  const removeFile = useCallback((fileId) => {
    setFiles(prev => {
      const newFiles = prev.filter(f => f.id !== fileId);
      // Clean up preview URLs
      const removedFile = prev.find(f => f.id === fileId);
      if (removedFile && removedFile.preview) {
        URL.revokeObjectURL(removedFile.preview);
      }
      return newFiles;
    });
  }, []);

  const uploadFiles = useCallback(async () => {
    if (!uploadUrl || files.length === 0) {
      onError && onError('No files to upload or upload URL not provided');
      return;
    }

    setIsUploading(true);
    const uploadPromises = files.map(async (fileObj) => {
      const formData = new FormData();
      formData.append('file', fileObj.file);

      try {
        setUploadProgress(prev => ({ ...prev, [fileObj.id]: 0 }));
        
        const response = await api.uploadFile(uploadUrl, formData, {
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(prev => ({ ...prev, [fileObj.id]: percentCompleted }));
          }
        });

        return { success: true, file: fileObj, response };
      } catch (error) {
        console.error(`Upload failed for ${fileObj.name}:`, error);
        return { success: false, file: fileObj, error: error.message };
      }
    });

    try {
      const results = await Promise.all(uploadPromises);
      const successful = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);

      if (onUpload) {
        onUpload(successful, failed);
      }

      // Clear files after successful upload
      if (failed.length === 0) {
        setFiles([]);
      } else {
        // Keep only failed files
        setFiles(prev => prev.filter(f => 
          failed.some(failed => failed.file.id === f.id)
        ));
      }
    } catch (error) {
      onError && onError(`Upload failed: ${error.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress({});
    }
  }, [files, uploadUrl, onUpload, onError]);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) return '🖼️';
    if (file.type.startsWith('video/')) return '🎥';
    if (file.type.startsWith('audio/')) return '🎵';
    if (file.type.includes('pdf')) return '📄';
    if (file.type.includes('word') || file.type.includes('document')) return '📝';
    if (file.type.includes('sheet') || file.type.includes('excel')) return '📊';
    if (file.type.includes('presentation') || file.type.includes('powerpoint')) return '📽️';
    return '📎';
  };

  return (
    <div className={`file-upload-container ${className}`}>
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all
          ${isDragging 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          disabled={disabled}
          className="hidden"
        />

        {children || (
          <div>
            <div className="text-4xl mb-4">
              {isDragging ? '⬇️' : '📁'}
            </div>
            <div className="text-lg font-medium text-gray-700 mb-2">
              {isDragging ? 'Drop files here' : 'Upload files'}
            </div>
            <p className="text-sm text-gray-500">
              Click to browse or drag and drop your files here
            </p>
            {allowedTypes.length > 0 && (
              <p className="text-xs text-gray-400 mt-2">
                Allowed: {allowedTypes.join(', ')}
              </p>
            )}
            <p className="text-xs text-gray-400">
              Max size: {(maxSize / 1024 / 1024).toFixed(1)}MB
              {multiple && ` • Max files: ${maxFiles}`}
            </p>
          </div>
        )}
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-700">
              Selected Files ({files.length})
            </h4>
            {uploadUrl && (
              <button
                onClick={uploadFiles}
                disabled={isUploading || disabled}
                className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isUploading ? 'Uploading...' : 'Upload All'}
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {files.map((fileObj) => (
              <div
                key={fileObj.id}
                className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
              >
                {/* File Preview/Icon */}
                <div className="flex-shrink-0">
                  {showPreview && fileObj.preview ? (
                    <img
                      src={fileObj.preview}
                      alt={fileObj.name}
                      className="w-10 h-10 rounded object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 flex items-center justify-center">
                      <span className="text-2xl">{getFileIcon(fileObj)}</span>
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {fileObj.name}
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatFileSize(fileObj.size)}
                  </div>

                  {/* Progress Bar */}
                  {isUploading && uploadProgress[fileObj.id] !== undefined && (
                    <div className="mt-1">
                      <div className="bg-gray-200 rounded-full h-1">
                        <div
                          className="bg-blue-600 h-1 rounded-full transition-all"
                          style={{ width: `${uploadProgress[fileObj.id]}%` }}
                        />
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {uploadProgress[fileObj.id]}%
                      </div>
                    </div>
                  )}
                </div>

                {/* Remove Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(fileObj.id);
                  }}
                  disabled={isUploading}
                  className="flex-shrink-0 p-1 text-red-500 hover:text-red-700 disabled:opacity-50"
                  title="Remove file"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
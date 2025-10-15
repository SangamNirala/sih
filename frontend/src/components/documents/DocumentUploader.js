import React, { useState, useCallback } from 'react';
import { UploadCloud, X, FileText, CheckCircle, AlertCircle } from 'lucide-react';

const DocumentUploader = ({ onUpload, beneficiaryId, documentType }) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadResults, setUploadResults] = useState({});

  // Allowed file types
  const allowedTypes = ['.pdf', '.jpg', '.jpeg', '.png'];
  const maxSize = 5 * 1024 * 1024; // 5MB

  // Validate file
  const validateFile = (file) => {
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(ext)) {
      return {
        valid: false,
        error: `File type not allowed. Allowed: ${allowedTypes.join(', ')}`
      };
    }
    
    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File too large. Maximum: ${(maxSize / (1024 * 1024)).toFixed(1)}MB`
      };
    }
    
    return { valid: true };
  };

  // Handle file selection
  const handleFileSelect = (files) => {
    const fileArray = Array.from(files);
    const validFiles = [];
    
    fileArray.forEach(file => {
      const validation = validateFile(file);
      if (validation.valid) {
        validFiles.push({
          file,
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          size: file.size,
          error: null
        });
      } else {
        validFiles.push({
          file,
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          size: file.size,
          error: validation.error
        });
      }
    });
    
    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  // Handle drag and drop
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, []);

  // Handle file input change
  const handleFileInputChange = (e) => {
    handleFileSelect(e.target.files);
  };

  // Remove file from list
  const removeFile = (fileId) => {
    setSelectedFiles(prev => prev.filter(f => f.id !== fileId));
    setUploadResults(prev => {
      const newResults = { ...prev };
      delete newResults[fileId];
      return newResults;
    });
  };

  // Upload files
  const handleUpload = async () => {
    if (!beneficiaryId || !documentType) {
      alert('Please select beneficiary and document type');
      return;
    }

    const filesToUpload = selectedFiles.filter(f => !f.error && !uploadResults[f.id]);
    
    if (filesToUpload.length === 0) {
      alert('No valid files to upload');
      return;
    }

    setUploading(true);

    for (const fileData of filesToUpload) {
      try {
        const formData = new FormData();
        formData.append('file', fileData.file);
        formData.append('beneficiary_id', beneficiaryId);
        formData.append('document_type', documentType);

        // Track progress
        setUploadProgress(prev => ({ ...prev, [fileData.id]: 0 }));

        // Upload file
        const result = await onUpload(formData, (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(prev => ({ ...prev, [fileData.id]: percent }));
        });

        setUploadResults(prev => ({
          ...prev,
          [fileData.id]: { success: true, data: result }
        }));
      } catch (error) {
        console.error('Upload error:', error);
        let errorMessage = 'Upload failed';
        
        // Handle different error formats
        if (error.response?.data?.detail) {
          const detail = error.response.data.detail;
          
          // If detail is an array of validation errors (Pydantic format)
          if (Array.isArray(detail)) {
            errorMessage = detail.map(err => {
              if (typeof err === 'object' && err.msg) {
                // Extract field name and error message from Pydantic error
                const field = err.loc ? err.loc.filter(l => l !== 'body').join('.') : 'field';
                return `${field}: ${err.msg}`;
              }
              return String(err);
            }).join('; ');
          } 
          // If detail is a single validation error object
          else if (typeof detail === 'object' && detail !== null) {
            if (detail.msg) {
              // Single Pydantic validation error
              const field = detail.loc ? detail.loc.filter(l => l !== 'body').join('.') : 'field';
              errorMessage = `${field}: ${detail.msg}`;
            } else {
              // Try to extract meaningful message from object
              errorMessage = detail.message || detail.error || JSON.stringify(detail);
            }
          } 
          // If detail is a string
          else if (typeof detail === 'string') {
            errorMessage = detail;
          }
          // Fallback for other types
          else {
            errorMessage = String(detail);
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        // Ensure errorMessage is always a string
        if (typeof errorMessage !== 'string') {
          errorMessage = 'Upload failed: ' + String(errorMessage);
        }
        
        setUploadResults(prev => ({
          ...prev,
          [fileData.id]: { 
            success: false, 
            error: errorMessage
          }
        }));
      }
    }

    setUploading(false);
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm text-gray-600">
          Drag and drop files here, or{' '}
          <label className="text-blue-600 hover:text-blue-700 cursor-pointer font-medium">
            browse
            <input
              type="file"
              multiple
              accept={allowedTypes.join(',')}
              onChange={handleFileInputChange}
              className="hidden"
            />
          </label>
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Allowed: {allowedTypes.join(', ')} (Max {(maxSize / (1024 * 1024)).toFixed(1)}MB each)
        </p>
      </div>

      {/* Selected Files List */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">Selected Files ({selectedFiles.length})</h4>
          <div className="space-y-2">
            {selectedFiles.map(fileData => {
              const result = uploadResults[fileData.id];
              const progress = uploadProgress[fileData.id] || 0;

              return (
                <div
                  key={fileData.id}
                  className="flex items-center justify-between p-3 bg-white border rounded-lg"
                >
                  <div className="flex items-center space-x-3 flex-1">
                    <FileText className="h-5 w-5 text-gray-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {fileData.name}
                      </p>
                      <p className="text-xs text-gray-500">{formatFileSize(fileData.size)}</p>
                      
                      {/* Progress bar */}
                      {uploading && progress > 0 && progress < 100 && !result && (
                        <div className="mt-1">
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full transition-all"
                              style={{ width: `${progress}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">{progress}%</p>
                        </div>
                      )}

                      {/* Error message */}
                      {(fileData.error || (result && !result.success)) && (
                        <p className="text-xs text-red-600 mt-1">
                          {(() => {
                            const errorValue = fileData.error || result?.error || 'Upload failed';
                            if (typeof errorValue === 'string') {
                              return errorValue;
                            } else if (typeof errorValue === 'object' && errorValue !== null) {
                              // Handle object errors (e.g., Pydantic validation errors)
                              if (errorValue.msg) {
                                return errorValue.msg;
                              }
                              return JSON.stringify(errorValue);
                            }
                            return String(errorValue);
                          })()}
                        </p>
                      )}
                    </div>

                    {/* Status icon */}
                    <div>
                      {result?.success && (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      )}
                      {(fileData.error || (result && !result.success)) && (
                        <AlertCircle className="h-5 w-5 text-red-600" />
                      )}
                    </div>

                    {/* Remove button */}
                    {!uploading && (
                      <button
                        onClick={() => removeFile(fileData.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Upload Button */}
      {selectedFiles.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={handleUpload}
            disabled={uploading || selectedFiles.every(f => f.error || uploadResults[f.id])}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      )}
    </div>
  );
};

export default DocumentUploader;

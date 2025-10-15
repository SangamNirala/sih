import React, { useState } from 'react';
import { Upload, X, FileText, CheckCircle, AlertCircle } from 'lucide-react';

const DocumentUploadStep = ({ formData, setFormData, errors, setErrors }) => {
  const [dragActive, setDragActive] = useState(false);

  const documentTypes = [
    { key: 'sc_certificate', label: 'SC Certificate', required: true },
    { key: 'income_proof', label: 'Income Proof', required: true },
    { key: 'identity_proof', label: 'Identity Proof (Aadhar/Voter ID)', required: true },
    { key: 'address_proof', label: 'Address Proof', required: false },
    { key: 'photo', label: 'Passport Size Photo', required: true },
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e, docType) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0], docType);
    }
  };

  const handleFileInput = (e, docType) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0], docType);
    }
  };

  const handleFile = (file, docType) => {
    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setErrors(prev => ({
        ...prev,
        [docType]: 'Only PDF, JPG, and PNG files are allowed'
      }));
      return;
    }

    // Validate file size (5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > maxSize) {
      setErrors(prev => ({
        ...prev,
        [docType]: 'File size must be less than 5MB'
      }));
      return;
    }

    // Clear any existing errors
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docType];
      return newErrors;
    });

    // Store file in formData
    setFormData(prev => ({
      ...prev,
      documents: {
        ...prev.documents,
        [docType]: {
          file: file,
          name: file.name,
          size: file.size,
          type: file.type,
          uploaded: true
        }
      }
    }));
  };

  const removeFile = (docType) => {
    setFormData(prev => {
      const newDocuments = { ...prev.documents };
      delete newDocuments[docType];
      return {
        ...prev,
        documents: newDocuments
      };
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      <div className="bg-purple-50 border-l-4 border-purple-600 p-4 mb-6">
        <h3 className="text-lg font-semibold text-purple-900 mb-1">Document Upload</h3>
        <p className="text-sm text-purple-700">
          Please upload required documents (PDF, JPG, or PNG format, max 5MB each)
        </p>
      </div>

      {documentTypes.map((docType) => {
        const uploadedDoc = formData.documents?.[docType.key];
        const hasError = errors[docType.key];

        return (
          <div key={docType.key} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-gray-900">
                {docType.label}
                {docType.required && <span className="text-red-500 ml-1">*</span>}
              </h4>
              {uploadedDoc && (
                <CheckCircle className="h-5 w-5 text-green-500" />
              )}
            </div>

            {!uploadedDoc ? (
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-all ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50'
                    : hasError
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={(e) => handleDrop(e, docType.key)}
              >
                <input
                  type="file"
                  id={`file-${docType.key}`}
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileInput(e, docType.key)}
                />
                <label
                  htmlFor={`file-${docType.key}`}
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="h-10 w-10 text-gray-400 mb-2" />
                  <p className="text-sm font-medium text-gray-700 mb-1">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-gray-500">
                    PDF, JPG, PNG (max 5MB)
                  </p>
                </label>
              </div>
            ) : (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <FileText className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{uploadedDoc.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(uploadedDoc.size)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(docType.key)}
                  className="text-red-600 hover:text-red-800 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            {hasError && (
              <div className="mt-2 flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
                <p className="text-sm text-red-600">
                  {(() => {
                    const errorValue = errors[docType.key];
                    // Safely convert error to string for display
                    if (typeof errorValue === 'string') {
                      return errorValue;
                    } else if (typeof errorValue === 'object' && errorValue !== null) {
                      // Handle Pydantic validation error objects
                      if (errorValue.msg) {
                        return errorValue.msg;
                      }
                      // Fallback to JSON stringification
                      return JSON.stringify(errorValue);
                    }
                    // Fallback for other types
                    return String(errorValue);
                  })()}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Upload Summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">📎 Upload Summary</h4>
        <p className="text-sm text-blue-800 mb-2">
          Uploaded: {Object.keys(formData.documents || {}).length} / {documentTypes.filter(d => d.required).length} required documents
        </p>
        <p className="text-xs text-blue-700">
          Note: Documents will be verified by AI and officers after submission
        </p>
      </div>
    </div>
  );
};

export default DocumentUploadStep;
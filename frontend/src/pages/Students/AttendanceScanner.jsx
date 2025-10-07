import React, { useState, useRef, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const AttendanceScanner = () => {
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Start camera for QR scanning
  const startCamera = async () => {
    try {
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Use back camera on mobile
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);
      // Start QR detection loop
      setTimeout(scanForQR, 1000);
    } catch (err) {
      setError('Camera access denied or not available');
      console.error('Camera error:', err);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  };

  // Simple QR detection using canvas (basic implementation)
  const scanForQR = () => {
    if (!scanning || !videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Get image data for QR detection
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      
      // Simple pattern detection - in a real app, you'd use a QR library like jsQR
      try {
        // For demo purposes, we'll use manual code entry
        // In production, implement proper QR detection here
      } catch (err) {
        console.error('QR scan error:', err);
      }
    }
    
    if (scanning) {
      setTimeout(scanForQR, 500); // Continue scanning every 500ms
    }
  };

  // Mark attendance with scanned/manual code
  const markAttendance = async (qrData) => {
    try {
      setLoading(true);
      setError('');
      setMessage('');
      
      let payload;
      try {
        payload = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
      } catch {
        setError('Invalid QR data. Please scan the QR shown by faculty.');
        return;
      }

      if (!payload?.s || !payload?.c) {
        setError('Invalid QR data. Missing session information.');
        return;
      }

      const body = {
        sessionId: payload.s,
        code: payload.c,
        // Geofence is appended below if available
      };

      // Add geolocation if available
      if (navigator.geolocation) {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000
          });
        });
        body.lat = position.coords.latitude;
        body.lng = position.coords.longitude;
      }

      const response = await api.post(API_ENDPOINTS.ATTENDANCE.SESSIONS_SCAN, body);
      
      if (response.success) {
        setMessage('✅ Attendance marked successfully!');
        setManualCode('');
        stopCamera();
      } else {
        setError(response.message || 'Failed to mark attendance');
      }
    } catch (err) {
      console.error('Attendance error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to mark attendance');
    } finally {
      setLoading(false);
    }
  };

  // Handle manual code submission
  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      markAttendance(manualCode.trim());
    }
  };

  useEffect(() => {
    return () => {
      stopCamera(); // Clean up camera on unmount
    };
  }, []);

  return (
    <div className="p-3 lg:p-6 anim-fade-in">
      <h2 className="text-xl lg:text-2xl font-semibold text-gray-800 mb-4">Mark Attendance</h2>
      
      {error && (
        <div className="mb-4 p-3 rounded bg-red-50 text-red-700 border border-red-200">
          {error}
        </div>
      )}
      
      {message && (
        <div className="mb-4 p-3 rounded bg-green-50 text-green-700 border border-green-200">
          {message}
        </div>
      )}

      <div className="bg-white p-4 lg:p-6 rounded-xl shadow-md border border-gray-200 space-y-6">
        {/* QR Scanner Section */}
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">Scan QR Code</h3>
          
          {!scanning ? (
            <button 
              onClick={startCamera}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              📷 Start Camera Scanner
            </button>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <video 
                  ref={videoRef}
                  className="w-full max-w-md border rounded-lg"
                  autoPlay
                  playsInline
                  muted
                />
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                <div className="absolute inset-0 border-2 border-blue-500 border-dashed rounded-lg pointer-events-none flex items-center justify-center">
                  <div className="bg-blue-500 text-white px-3 py-1 rounded text-sm">
                    Position QR code in frame
                  </div>
                </div>
              </div>
              
              <button 
                onClick={stopCamera}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Stop Camera
              </button>
            </div>
          )}
        </div>

        {/* Manual Code Entry */}
        <div className="border-t pt-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">Or Enter Code Manually</h3>
          
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                QR Data (paste from QR or scan)
              </label>
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Paste QR data (JSON with s and c) or scan the QR..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                disabled={loading}
              />
            </div>
            
            <button 
              type="submit"
              disabled={!manualCode.trim() || loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {loading ? '⏳ Marking...' : '✓ Mark Attendance'}
            </button>
          </form>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-800 mb-2">How to mark attendance:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Scan the QR code shown by your instructor, OR</li>
            <li>• Enter the session code manually</li>
            <li>• Make sure you're within the required location (if geofencing is enabled)</li>
            <li>• Attendance will be marked for the active session</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AttendanceScanner;
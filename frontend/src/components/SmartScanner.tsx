import React, { useRef, useEffect, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, X, Check } from 'lucide-react';

// jscanify relies on global cv
declare const cv: any;

interface SmartScannerProps {
    onCapture: (file: File) => void;
    onClose: () => void;
}

const SmartScanner: React.FC<SmartScannerProps> = ({ onCapture, onClose }) => {
    const webcamRef = useRef<Webcam>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isCvLoaded, setIsCvLoaded] = useState(false);
    const [status, setStatus] = useState<string>("Initializing CV...");
    const [capturedImage, setCapturedImage] = useState<string | null>(null);

    // Stability tracking
    const lastContourRef = useRef<any>(null);
    const stabilityCounterRef = useRef(0);
    const STABILITY_THRESHOLD = 5; // Reduced from 10 for easier capture
    const processingRef = useRef(false);

    useEffect(() => {
        const checkCv = setInterval(() => {
            // @ts-ignore
            if (typeof cv !== 'undefined' && cv.Mat) {
                setIsCvLoaded(true);
                setStatus("Looking for document...");
                clearInterval(checkCv);
            }
        }, 500);
        return () => clearInterval(checkCv);
    }, []);

    const processFrame = useCallback(() => {
        if (!isCvLoaded || !webcamRef.current || !canvasRef.current || processingRef.current) return;

        const video = webcamRef.current.video;
        if (!video || video.readyState !== 4) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Sync canvas size
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        try {
            // Basic implementation using OpenCV directly or jscanify logic
            // Ideally we import jscanify, but for now let's write raw OpenCV.js for max control/compatibility
            // or assume jscanify is available if installed via npm, but import issues can occur with Vite.
            // Let's use specific ROI logic.

            // For this MVP, let's try to detect a quad.
            // @ts-ignore
            const src = cv.imread(video);
            // @ts-ignore
            const dst = new cv.Mat();
            // @ts-ignore
            cv.cvtColor(src, src, cv.COLOR_RGBA2GRAY, 0);
            // @ts-ignore
            cv.GaussianBlur(src, src, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
            // @ts-ignore
            cv.Canny(src, src, 75, 200, 3, false);

            // @ts-ignore
            const contours = new cv.MatVector();
            // @ts-ignore
            const hierarchy = new cv.Mat();
            // @ts-ignore
            cv.findContours(src, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

            let maxArea = 0;
            let maxContour = null;

            // @ts-ignore
            for (let i = 0; i < contours.size(); ++i) {
                const cnt = contours.get(i);
                // @ts-ignore
                const area = cv.contourArea(cnt);
                if (area > 5000) { // Min area
                    // @ts-ignore
                    const peri = cv.arcLength(cnt, true);
                    // @ts-ignore
                    const approx = new cv.Mat();
                    // @ts-ignore
                    cv.approxPolyDP(cnt, approx, 0.04 * peri, true); // Looser approximation (0.02 -> 0.04)
                    if (approx.rows === 4 && area > maxArea) {
                        maxArea = area;
                        maxContour = approx;
                    } else {
                        approx.delete();
                    }
                }
            }

            // Draw
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (maxContour) {
                // Draw contour
                ctx.strokeStyle = '#00FF00';
                ctx.lineWidth = 4;
                ctx.beginPath();
                const data = maxContour.data32S;
                ctx.moveTo(data[0], data[1]);
                ctx.lineTo(data[2], data[3]);
                ctx.lineTo(data[4], data[5]);
                ctx.lineTo(data[6], data[7]);
                ctx.closePath();
                ctx.stroke();

                // Check stability (mock logic: area variance)
                if (lastContourRef.current && Math.abs(maxArea - lastContourRef.current) < (maxArea * 0.1)) { // Increased tolerance 0.05 -> 0.1
                    stabilityCounterRef.current++;
                    if (stabilityCounterRef.current > STABILITY_THRESHOLD) {
                        // CAPTURE!
                        handleCapture();
                    } else {
                        setStatus(`Hold still... ${Math.round((stabilityCounterRef.current / STABILITY_THRESHOLD) * 100)}%`);
                    }
                } else {
                    stabilityCounterRef.current = 0;
                    setStatus("Align document");
                }
                lastContourRef.current = maxArea;
                maxContour.delete();
            } else {
                stabilityCounterRef.current = 0;
                setStatus("Align document inside frame");
            }

            // Cleanup
            src.delete();
            dst.delete();
            contours.delete();
            hierarchy.delete();

        } catch (e) {
            console.error(e);
        }

    }, [isCvLoaded]);

    const handleCapture = useCallback(() => {
        if (!webcamRef.current) return;
        processingRef.current = true;
        const imageSrc = webcamRef.current.getScreenshot();
        if (imageSrc) {
            setCapturedImage(imageSrc);
            setStatus("Captured!");
        }
    }, []);

    const confirmCapture = () => {
        if (capturedImage) {
            // Convert base64 to file
            fetch(capturedImage)
                .then(res => res.blob())
                .then(blob => {
                    const file = new File([blob], "scanned_invoice.jpg", { type: "image/jpeg" });
                    onCapture(file);
                });
        }
    };

    // Loop
    useEffect(() => {
        const interval = setInterval(() => {
            if (!capturedImage) processFrame();
        }, 100);
        return () => clearInterval(interval);
    }, [processFrame, capturedImage]);


    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
            <div className="absolute top-4 right-4 z-10">
                <button onClick={onClose} className="p-2 bg-white/20 rounded-full hover:bg-white/30 text-white">
                    <X className="w-6 h-6" />
                </button>
            </div>

            <div className="flex-1 relative flex items-center justify-center overflow-hidden">
                {!capturedImage ? (
                    <>
                        <Webcam
                            ref={webcamRef}
                            audio={false}
                            screenshotFormat="image/jpeg"
                            className="absolute inset-0 w-full h-full object-cover"
                            videoConstraints={{ facingMode: "environment" }}
                        />
                        <canvas
                            ref={canvasRef}
                            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                        />
                        <div className="absolute bottom-10 left-0 right-0 flex flex-col items-center space-y-4">
                            <div className="inline-block px-4 py-2 bg-black/50 text-white rounded-full backdrop-blur-sm text-lg font-medium">
                                {status}
                            </div>

                            <button
                                onClick={handleCapture}
                                className="w-16 h-16 rounded-full border-4 border-white bg-white/20 flex items-center justify-center hover:bg-white/40 transition-all"
                            >
                                <div className="w-12 h-12 bg-white rounded-full" />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="relative w-full h-full">
                        <img src={capturedImage} alt="Captured" className="w-full h-full object-contain" />
                        <div className="absolute bottom-10 left-0 right-0 flex justify-center space-x-6">
                            <button
                                onClick={() => { setCapturedImage(null); processingRef.current = false; }}
                                className="px-6 py-3 bg-red-600 rounded-full text-white font-bold shadow-lg"
                            >
                                Retake
                            </button>
                            <button
                                onClick={confirmCapture}
                                className="px-6 py-3 bg-green-600 rounded-full text-white font-bold shadow-lg flex items-center"
                            >
                                <Check className="w-5 h-5 mr-2" />
                                Use Photo
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SmartScanner;

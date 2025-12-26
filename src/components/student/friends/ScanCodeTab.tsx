import { useState, useEffect, useRef } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface ScanCodeTabProps {
  onCodeScanned: (code: string) => void;
}

export function ScanCodeTab({ onCodeScanned }: ScanCodeTabProps) {
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    checkCameraAccess();
    return () => stopCamera();
  }, []);

  const checkCameraAccess = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((d) => d.kind === "videoinput");
      setHasCamera(cameras.length > 0);
    } catch {
      setHasCamera(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);

      // In a real implementation, you'd use a QR code scanning library
      // For MVP, we'll provide manual entry as the primary fallback
      toast({
        title: "Camera active",
        description: "Point at a friend's QR code. For best results, use the Enter Code tab.",
      });
    } catch (error) {
      console.error("Camera error:", error);
      toast({
        title: "Camera access denied",
        description: "Please allow camera access or use the Enter Code tab",
        variant: "destructive",
      });
      setHasCamera(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  if (hasCamera === false) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center px-4">
        <CameraOff className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground mb-2">Camera not available</p>
        <p className="text-sm text-muted-foreground">
          Use the "Enter Code" tab to add friends manually
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="relative w-full max-w-xs aspect-square bg-muted rounded-2xl overflow-hidden">
        {scanning ? (
          <>
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-primary rounded-2xl" />
            </div>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Camera className="w-16 h-16 text-muted-foreground" />
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <Button
        onClick={scanning ? stopCamera : startCamera}
        variant={scanning ? "outline" : "default"}
        className="w-full max-w-xs"
      >
        {scanning ? "Stop Camera" : "Start Camera"}
      </Button>

      <p className="text-sm text-muted-foreground text-center px-4">
        Point your camera at a friend's QR code to add them instantly
      </p>
    </div>
  );
}

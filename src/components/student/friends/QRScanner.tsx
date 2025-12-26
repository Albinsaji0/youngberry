import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff } from "lucide-react";

interface QRScannerProps {
  onScan: (code: string) => void;
  onError?: (error: string) => void;
}

export function QRScanner({ onScan, onError }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const startScanning = async () => {
    if (!containerRef.current) return;

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          // Successfully scanned
          onScan(decodedText);
          stopScanning();
        },
        () => {
          // Scan error - ignore, keep scanning
        }
      );

      setIsScanning(true);
      setHasPermission(true);
    } catch (err) {
      console.error("Scanner error:", err);
      setHasPermission(false);
      onError?.("Camera access denied or not available");
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current?.isScanning) {
      await scannerRef.current.stop();
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanning();
    };
  }, []);

  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-6">
        <div className="flex flex-col items-center gap-4">
          <div
            id="qr-reader"
            ref={containerRef}
            className="w-full max-w-[300px] aspect-square rounded-lg overflow-hidden bg-muted"
          >
            {!isScanning && (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
                {hasPermission === false ? (
                  <>
                    <CameraOff className="h-12 w-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Camera access denied. Please enable camera permissions.
                    </p>
                  </>
                ) : (
                  <>
                    <Camera className="h-12 w-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Tap to scan a friend's QR code
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          <Button
            onClick={isScanning ? stopScanning : startScanning}
            variant={isScanning ? "outline" : "default"}
            className="w-full max-w-[300px]"
          >
            {isScanning ? (
              <>
                <CameraOff className="h-4 w-4 mr-2" />
                Stop Scanning
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 mr-2" />
                Start Scanner
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Settings,
  Loader2,
  FileDown,
  Share,
} from "lucide-react";
import { Presentation } from "@/lib/types";

interface PresentationViewerProps {
  presentation: Presentation | null;
  onEdit: () => void;
}

export default function PresentationViewer({ presentation, onEdit }: PresentationViewerProps) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [exportFormat, setExportFormat] = useState<"pptx" | "pdf">("pptx");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (presentation && presentation.slides.length > 0) {
      setCurrentSlideIndex(0);
    }
  }, [presentation]);

  const nextSlide = () => {
    if (presentation && currentSlideIndex < presentation.slides.length - 1) {
      setCurrentSlideIndex(currentSlideIndex + 1);
    }
  };

  const previousSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(currentSlideIndex - 1);
    }
  };

  const goToSlide = (index: number) => {
    setCurrentSlideIndex(index);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleExport = async () => {
    if (!presentation) return;

    setIsExporting(true);
    setExportError(null);

    try {
      const response = await fetch(`/api/download/${exportFormat}?presentationId=${presentation.id}`, {
        method: 'GET',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Export failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${presentation.title}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!presentation) return;

    try {
      const shareUrl = `${window.location.origin}/presentation/${presentation.id}`;

      if (navigator.share) {
        await navigator.share({
          title: presentation.title,
          text: presentation.description || 'Check out this presentation',
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        // Show success message (you could use a toast here)
        alert('Link copied to clipboard!');
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  if (!presentation) {
    return (
      <div className="text-center py-16">
        <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <Eye className="w-12 h-12 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold mb-2">Tidak Ada Presentasi</h3>
        <p className="text-muted-foreground mb-4">
          Buat presentasi terlebih dahulu untuk melihat preview di sini
        </p>
        <Button onClick={onEdit}>Buat Presentasi</Button>
      </div>
    );
  }

  const currentSlide = presentation.slides[currentSlideIndex];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{presentation.title}</h2>
          {presentation.description && (
            <p className="text-muted-foreground">{presentation.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleShare}>
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
          <Button onClick={onEdit} variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Main Preview Area */}
        <div className="lg:col-span-3">
          <Card className="h-[600px] relative overflow-hidden">
            <CardContent className="p-0 h-full">
              {currentSlide && (
                <div
                  className="w-full h-full relative overflow-hidden"
                  style={{
                    backgroundColor: presentation.theme.backgroundColor,
                    fontFamily: presentation.theme.fontFamily,
                  }}
                >
                  {/* Render HTML content */}
                  <div
                    dangerouslySetInnerHTML={{ __html: currentSlide.htmlContent }}
                    className="w-full h-full"
                    style={{
                      color: presentation.theme.textColor,
                    }}
                  />

                  {/* Inject CSS */}
                  <style jsx>{currentSlide.cssContent}</style>

                  {/* Fullscreen Controls Overlay */}
                  {isFullscreen && (
                    <div
                      className="absolute top-4 right-4 flex gap-2"
                      onMouseEnter={() => setShowControls(true)}
                      onMouseLeave={() => setShowControls(false)}
                    >
                      {showControls && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setIsFullscreen(false)}
                          >
                            <Minimize2 className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>

            {/* Slide Navigation Controls */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-4 py-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={previousSlide}
                disabled={currentSlideIndex === 0}
                className="text-white hover:bg-white/20"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <span className="text-white text-sm font-medium mx-2">
                {currentSlideIndex + 1} / {presentation.slides.length}
              </span>

              <Button
                variant="ghost"
                size="sm"
                onClick={nextSlide}
                disabled={currentSlideIndex === presentation.slides.length - 1}
                className="text-white hover:bg-white/20"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>

              <div className="w-px h-4 bg-white/30 mx-2" />

              <Button
                variant="ghost"
                size="sm"
                onClick={toggleFullscreen}
                className="text-white hover:bg-white/20"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Slide Thumbnails */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Slides</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {presentation.slides.map((slide, index) => (
                <div
                  key={slide.id}
                  className={`p-2 rounded-lg border cursor-pointer transition-colors
                    ${index === currentSlideIndex
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                    }`}
                  onClick={() => goToSlide(index)}
                >
                  <div className="text-sm font-medium truncate">{slide.title}</div>
                  <div className="text-xs text-muted-foreground">
                    Slide {index + 1}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Export</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="format">Format</Label>
                <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pptx">PowerPoint (.pptx)</SelectItem>
                    <SelectItem value="pdf">PDF (.pdf)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {exportError && (
                <Alert variant="destructive">
                  <AlertDescription>{exportError}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleExport}
                disabled={isExporting}
                className="w-full"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4 mr-2" />
                    Download {exportFormat.toUpperCase()}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Presentation Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Slide:</span>
                <span>{presentation.slides.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Durasi Estimasi:</span>
                <span>{presentation.metadata.estimatedDuration} menit</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tema:</span>
                <span>{presentation.theme.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dibuat:</span>
                <span>{new Date(presentation.metadata.createdAt).toLocaleDateString()}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}